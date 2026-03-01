/**
 * game-streaming.js
 * 通用流式显示 + 生成控制模块
 * 
 * 功能：
 *   1. StreamJSONParser  — 从流式返回的不完整 JSON 中实时提取字段值
 *   2. GameStreaming      — 流式内容渲染（新故事 / 续写两种模式）
 *   3. GenerationControl  — 生成中提示、计时、重试、取消
 * 
 * 使用方式：
 *   1. 在 HTML 中放置必要的 DOM 元素（见下方模板）
 *   2. 引入本文件
 *   3. 调用 GameStreaming.init({ ... }) 初始化
 *   4. 在 AI 调用前后调用对应方法
 */

// ============================================================
//  1. 流式 JSON 状态机解析器
// ============================================================
function stripThinkingTags(text) {
    if (!text || typeof text !== 'string') return text || '';
    
    // 完整闭合的（DeepSeek / Gemini / Claude 全兼容）
    var thinkPat = new RegExp('<' + 'thi' + 'nk(?:ing)?' + '[\\s\\S]*?' + '</' + 'thi' + 'nk(?:ing)?' + '>', 'gi');
    text = text.replace(thinkPat, '');
    
    // 未闭合的开标签 + 后面所有内容（流式传输中常见）
    var openPat = new RegExp('<' + 'thi' + 'nk(?:ing)?' + '[^>]*>' + '[\\s\\S]*$', 'gi');
    text = text.replace(openPat, '');
    
    // 残留的单独闭合标签
    var closePat = new RegExp('</' + 'thi' + 'nk(?:ing)?' + '>', 'gi');
    text = text.replace(closePat, '');
    
    // Claude 的 antml 标签
    var antlOpen = new RegExp('<' + 'an' + 'tml' + '_[\\w]+' + '[\\s\\S]*?' + '</' + 'an' + 'tml' + '_[\\w]+' + '>', 'gi');
    text = text.replace(antlOpen, '');
    var antlUnclosed = new RegExp('<' + 'an' + 'tml' + '_[\\w]+' + '[^>]*>' + '[\\s\\S]*$', 'gi');
    text = text.replace(antlUnclosed, '');
    
    // Agent 思考泄漏
        text = text.replace(/\[Agent\s*\d*\]\s*\[AgentThink\][\s\S]*?(?=\[Agent|\{|$)/gi, '');
    text = text.replace(/\[Agent[^\]]*\]/gi, '');
    text = text.replace(/AgentThink[\s\S]*?(?=\{|$)/gi, '');

    
    return text.trim();
}

const StreamJSONParser = {
    STATES: {
        SCANNING: 0,
        IN_KEY: 1,
        AFTER_KEY: 2,
        AFTER_COLON: 3,
        IN_STRING: 4,
    },

    /**
     * 从（可能不完整的）文本中提取指定 key 的字符串值
     * @param {string} text  - 流式累积的原始文本
     * @param {string} targetKey - 要提取的 JSON key，默认 'story'
     * @returns {string|null}  提取到的值，未找到返回 null
     */
    extract(text, targetKey = 'story') {
        text = stripThinkingTags(text); 
        let state = this.STATES.SCANNING;
        let currentKey = '';
        let result = '';
        let depth = 0;
        let inString = false;
        let escapeNext = false;
        let found = false;

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];

            switch (state) {
                case this.STATES.SCANNING:
                    if (escapeNext) { escapeNext = false; break; }
                    if (ch === '\\' && inString) { escapeNext = true; break; }
                    if (ch === '"') {
                        if (!inString) {
                            inString = true;
                            currentKey = '';
                            state = this.STATES.IN_KEY;
                        } else {
                            inString = false;
                        }
                        break;
                    }
                    if (!inString) {
                        if (ch === '{') depth++;
                        if (ch === '}') depth--;
                    }
                    break;

                case this.STATES.IN_KEY:
                    if (escapeNext) { currentKey += ch; escapeNext = false; break; }
                    if (ch === '\\') { escapeNext = true; break; }
                    if (ch === '"') {
                        inString = false;
                        state = (currentKey === targetKey)
                            ? this.STATES.AFTER_KEY
                            : this.STATES.SCANNING;
                        break;
                    }
                    currentKey += ch;
                    break;

                case this.STATES.AFTER_KEY:
                    if (ch === ':') {
                        state = this.STATES.AFTER_COLON;
                    } else if (!/\s/.test(ch)) {
                        state = this.STATES.SCANNING;
                    }
                    break;

                case this.STATES.AFTER_COLON:
                    if (ch === '"') {
                        result = '';
                        found = true;
                        state = this.STATES.IN_STRING;
                    } else if (!/\s/.test(ch)) {
                        state = this.STATES.SCANNING;
                        inString = false;
                        i--;
                    }
                    break;

                case this.STATES.IN_STRING:
                    if (escapeNext) {
                        switch (ch) {
                            case 'n': result += '\n'; break;
                            case 'r': result += '\r'; break;
                            case 't': result += '\t'; break;
                            case '"': result += '"'; break;
                            case '\\': result += '\\'; break;
                            case '/': result += '/'; break;
                            case 'u':
                                if (i + 4 < text.length) {
                                    const hex = text.substring(i + 1, i + 5);
                                    const code = parseInt(hex, 16);
                                    if (!isNaN(code)) {
                                        result += String.fromCharCode(code);
                                        i += 4;
                                    } else {
                                        result += '\\u' + hex;
                                        i += 4;
                                    }
                                }
                                break;
                            default: result += ch;
                        }
                        escapeNext = false;
                        break;
                    }
                    if (ch === '\\') { escapeNext = true; break; }
                    if (ch === '"') {
    // 智能引号判断：是字段结束还是内容里的裸引号
    const after = text.substring(i + 1).trimStart();
    if (after.length === 0 ||
        after[0] === ',' ||
        after[0] === '}' ||
        after[0] === ']' ||
        after[0] === ':') {
        return result;  // 真正的结束引号
    } else {
        result += '"';  // 内容里的裸引号，继续读
        break;
    }
}
                    result += ch;
                    break;
            }
        }

        return found ? result : null;
    }
};


// ============================================================
//  2. 流式内容渲染
// ============================================================
const GameStreaming = (() => {
    // --- 内部状态 ---
    let _previousStory = '';
    let _isNewStory = false;
    let _firstContent = false;

    // --- 配置（通过 init 设置） ---
    let _config = {
    storyContentId: 'storyContent',
    streamingContentId: 'streaming-content',


        // 分隔线 HTML
        dividerHtml: '<p class="story-paragraph story-divider">──────────</p>',

        // 文本格式化函数（把纯文本变成 HTML）
        formatText: null,   // function(text) => html，不传则用默认

        // 提取 key（从流式 JSON 中提取哪个字段）
        extractKey: 'story',
    };

    /**
     * 默认的文本格式化：按空行分段
     */
    function _defaultFormatText(text) {
        // 去掉 markdown 标题、** 符号
        text = text.replace(/^#.*$/gm, '');
        text = text.replace(/【请选择】/g, '');
        text = text.replace(/\*\*/g, '');

        let paragraphs = text.split('\n\n').filter(p => p.trim());

        // 如果段落太少但文字很长，按句号拆分
        if (paragraphs.length <= 2) {
            const fullText = paragraphs.join('\n\n');
            if (fullText.length > 200) {
                paragraphs = [];
                let current = '';
                let sentenceCount = 0;
                for (const char of fullText) {
                    current += char;
                    if ('。！？'.includes(char)) {
                        sentenceCount++;
                        if (sentenceCount >= 2 + Math.floor(Math.random() * 2)) {
                            paragraphs.push(current.trim());
                            current = '';
                            sentenceCount = 0;
                        }
                    }
                }
                if (current.trim()) paragraphs.push(current.trim());
            }
        }

        return paragraphs
            .map(p => `<p class="story-paragraph">${p.trim()}</p>`)
            .join('');
    }

    /**
     * 获取格式化函数
     */
    function _fmt(text) {
        return (_config.formatText || _defaultFormatText)(text);
    }

    /**
     * 获取 DOM 元素
     */
    function _getStoryEl() {
        return document.getElementById(_config.storyContentId);
    }
    function _getStreamEl() {
        return document.getElementById(_config.streamingContentId);
    }

    // --- 公开 API ---
    return {
        /** 暴露解析器，方便外部直接用 */
        JSONParser: StreamJSONParser,

        /**
         * 初始化配置
         * @param {Object} config
         */
        init(config = {}) {
            Object.assign(_config, config);
        },

        /**
         * 开始流式显示
         * @param {boolean} isAppend  true=续写模式（保留旧内容），false=新故事模式
         */
        startStreaming(isAppend = false) {
            const storyEl = _getStoryEl();
            if (!storyEl) return;

            _firstContent = false;

            if (isAppend) {
                // 续写：保留旧内容，追加分割线 + 流式占位
                _previousStory = storyEl.innerHTML;
                _isNewStory = false;
                storyEl.innerHTML = _previousStory
                    + _config.dividerHtml
                    + `<div id="${_config.streamingContentId}"></div>`;
            } else {
                // 新故事：先在底部放一个隐藏占位，收到第一块内容时才清屏
                _previousStory = '';
                _isNewStory = true;
                storyEl.innerHTML += `<div id="${_config.streamingContentId}" style="display:none;"></div>`;
            }

            // 显示生成中提示
            GenerationControl.show();
        },

        /**
         * 流式更新（每次 onChunk 调用此方法）
         * @param {string} fullText  到目前为止累积的全部文本
         */
        updateContent(fullText) {
            fullText = stripThinkingTags(fullText);
            const story = StreamJSONParser.extract(fullText, _config.extractKey);
            if (!story || story.length === 0) return;

            let el = _getStreamEl();
            if (!el) return;

            // 新故事模式：第一次收到文字时清掉旧内容
            if (_isNewStory && !_firstContent) {
                _firstContent = true;
                const storyEl = _getStoryEl();
                storyEl.innerHTML = `<div id="${_config.streamingContentId}"></div>`;
                el = _getStreamEl();
            }

            // 可能之前是 display:none
            if (el.style.display === 'none') {
                el.style.display = '';
            }

            el.innerHTML = _fmt(story);

            const _s = _getStoryEl();
const scrollParent = _s ? (_s.closest('#storyArea') || _s.parentElement) : null;
if (scrollParent) scrollParent.scrollTop = scrollParent.scrollHeight;

        },

        /**
         * 流式结束，用最终解析结果替换
         * @param {Object} parsedResult  最终解析好的对象，需包含 story 字段
         */
        finishStreaming(parsedResult) {
            GenerationControl.hide();

            const el = _getStreamEl();
            if (el && parsedResult && parsedResult.story) {
                el.innerHTML = _fmt(parsedResult.story);
                el.removeAttribute('id'); // 移除 id 避免冲突
            }
        },

        /**
         * 获取当前故事容器的完整 innerHTML
         */
        getCurrentHTML() {
            const el = _getStoryEl();
            return el ? el.innerHTML : '';
        },

        /**
         * 直接设置故事内容（非流式场景）
         */
        setContent(html) {
            const el = _getStoryEl();
            if (el) el.innerHTML = html;
        },

        /** 格式化文本（供外部使用） */
        formatText(text) {
            return _fmt(text);
        },
    };
})();


// ============================================================
//  3. 生成控制（loading / timer / retry / cancel）
// ============================================================
const GenerationControl = (() => {
    let _timer = null;
    let _seconds = 0;
    let _currentType = null;

    // --- 配置 ---
    let _config = {
        // DOM 元素 ID
        containerId: 'generating-inline',
        textId: 'generating-text',
        timerId: 'generating-timer',
        retryBtnId: 'btn-retry',
        cancelBtnId: 'btn-cancel',

        // 回调
        onRetry: null,    // function() — 点击重试
        onCancel: null,   // function() — 点击取消

        // 时间阈值（秒）
        showCancelAt: 0,    // 多少秒后显示取消按钮（0=始终显示）
        showHintAt: 60,     // 多少秒显示"请耐心等待"
        showRetryAt: 120,   // 多少秒显示重试按钮
    };

    function _el(id) { return document.getElementById(id); }

    function _tick() {
        const timerEl = _el(_config.timerId);
        if (timerEl) {
            timerEl.textContent = _seconds + '秒';
            _seconds++;
        }

        if (_seconds === _config.showCancelAt && _config.showCancelAt > 0) {
            const cancelBtn = _el(_config.cancelBtnId);
            if (cancelBtn) cancelBtn.style.display = 'inline-block';
        }

        if (_seconds === _config.showHintAt) {
            const textEl = _el(_config.textId);
            if (textEl) textEl.textContent = '生成中...请耐心等待';
        }

        if (_seconds === _config.showRetryAt) {
            const textEl = _el(_config.textId);
            if (textEl) textEl.textContent = '还在生成...可以继续等或取消重试';
            const retryBtn = _el(_config.retryBtnId);
            if (retryBtn) retryBtn.style.display = 'inline-block';
        }
    }

    return {
        /**
         * 初始化配置
         */
        init(config = {}) {
            Object.assign(_config, config);

            // 自动绑定按钮事件
            const retryBtn = _el(_config.retryBtnId);
            const cancelBtn = _el(_config.cancelBtnId);
            if (retryBtn) {
                retryBtn.onclick = () => {
                    if (_config.onRetry) _config.onRetry();
                };
            }
            if (cancelBtn) {
                cancelBtn.onclick = () => {
                    if (_config.onCancel) _config.onCancel();
                };
            }
        },

        /**
         * 显示生成中状态
         * @param {string} type  自定义类型标识（可选）
         */
        show(type = 'story') {
            _currentType = type;
            const container = _el(_config.containerId);
            const textEl = _el(_config.textId);
            const retryBtn = _el(_config.retryBtnId);
            const cancelBtn = _el(_config.cancelBtnId);

            if (container) container.style.display = 'flex';
            if (textEl) textEl.textContent = 'AI正在生成中...';
            if (retryBtn) retryBtn.style.display = 'none';
            if (cancelBtn) {
                cancelBtn.style.display = _config.showCancelAt === 0 ? 'inline-block' : 'none';
                cancelBtn.textContent = '✖️ 取消';
            }

            _seconds = 0;
            _tick();
            _timer = setInterval(_tick, 1000);
        },

        /**
         * 隐藏生成中状态
         */
        hide() {
            const container = _el(_config.containerId);
            if (container) container.style.display = 'none';
            if (_timer) {
                clearInterval(_timer);
                _timer = null;
            }
        },

        /**
         * 显示错误状态
         * @param {string} message
         */
        showError(message) {
            if (_timer) {
                clearInterval(_timer);
                _timer = null;
            }

            const textEl = _el(_config.textId);
            const timerEl = _el(_config.timerId);
            const retryBtn = _el(_config.retryBtnId);
            const cancelBtn = _el(_config.cancelBtnId);

            if (textEl) textEl.textContent = '❌ ' + message;
            if (timerEl) timerEl.textContent = '';
            if (retryBtn) retryBtn.style.display = 'inline-block';
            if (cancelBtn) cancelBtn.textContent = '返回';
        },

        /** 获取当前生成类型 */
        getType() { return _currentType; },

        /** 是否正在生成 */
        isActive() { return _timer !== null; },

        /** 获取已用秒数 */
        getSeconds() { return _seconds; },
    };
})();


// ============================================================
//  全局导出（兼容非模块环境）
// ============================================================
if (typeof window !== 'undefined') {
    window.StreamJSONParser = StreamJSONParser;
    window.GameStreaming = GameStreaming;
    window.GenerationControl = GenerationControl;
}

/**
 * game-common.js
 * 纸鸢物语 - 游戏通用模块 v2.0
 * 
 * 功能：
 * 1. API调用（支持羽翎/自定义API）
 * 2. 先调后扣防吞币
 * 3. 防复读机制
 * 4. 流式/非流式支持
 * 5. 试玩限制+解锁验证
 */

// ==================== API 模块 ====================
const GameAPI = {

    // 获取首页保存的设置
    getSettings() {
        const saved = localStorage.getItem('globalApiSettings');
        if (saved) {
            return JSON.parse(saved);
        }
        return { url: '', key: '', model: '', mode: 'auto' };
    },

    // 检查是否已配置
    isConfigured() {
        const s = this.getSettings();
        return s.url && s.key && s.model;
    },

    // 智能补全URL
    fixUrl(url) {
        if (!url) return '';
        if (!url.endsWith('/chat/completions')) {
            return url.endsWith('/')
                ? url + 'chat/completions'
                : url + '/chat/completions';
        }
        return url;
    },

    // ==================== 核心：通用AI调用 ====================
    async call(messages, options = {}) {
    const {
        stream = false,
        maxTokens = 8192,
        temperature = 0.85,
        onChunk = null,
        antiRepeat = true,
        timeout = 0
    } = options;

    // 1. 获取API配置
    const apiConfig = await this.getAPIConfigWithCarrot();
    // ★ 羽翎用户60秒超时，自定义API不限时
let actualTimeout = timeout;
if (apiConfig.isCarrot) {
    actualTimeout = 60000;
}


    // 2. 防复读
    let finalMessages = [...messages];
    if (antiRepeat && finalMessages.length > 0) {
        const lastIdx = finalMessages.length - 1;
        if (finalMessages[lastIdx].role === 'user') {
            const hint = options.antiRepeatHint ||
                '\n(Note: Avoid repeating previous responses. Move forward naturally.)';
            finalMessages[lastIdx] = {
                role: 'user',
                content: finalMessages[lastIdx].content + hint
            };
        }
    }

    // 3. 构建请求体（不含url/key，后面按api填）
        const requestBody = {
        messages: finalMessages,
        temperature: temperature,
        max_tokens: maxTokens,
        stream: stream,
        _userCode: '',
        _aiMode: 'normal',
        _deductAmount: 1
    };

    if (apiConfig.isCarrot) {
        requestBody._userCode = apiConfig.userCode;
        var aiMode = localStorage.getItem('aiMode') || 'normal';
        requestBody._aiMode = aiMode;
        requestBody._deductAmount = (aiMode === 'premium') ? 3 : 1;
    }



            // ★ 构建要尝试的API列表
    let apiList;
    if (apiConfig.mode === 'carrot_proxy') {
        // 代理模式（恋综等）：只走代理
        apiList = [{
            url: '', key: '', model: '',
            name: '代理模式'
        }];
    } else if (apiConfig.apiList && apiConfig.apiList.length > 0) {
        // 羽翎模式：后端给的API列表（不含备用池）
        apiList = apiConfig.apiList.map(a => ({
    url: a.url || '',
    key: a.key || '',
    model: a.model,
    name: a.name || a.model,
    mode: a.mode || 'direct',
    proxy_id: a.proxy_id || '',
    deduct: a.deduct || 0
}));


        // ★ 最后加一个代理兜底（快爱，不暴露key）
        
    } else {

        // 自有API或旧版后端：只有一个
        apiList = [{
            url: apiConfig.url,
            key: apiConfig.key,
            model: apiConfig.model,
            name: 'default'
        }];
    }

        // ★ 逐个尝试，最多2轮
    let lastError = null;
    const maxRounds = 2;

    for (let round = 0; round < maxRounds; round++) {
    if (round > 0) {
        console.log(`🔁 第${round + 1}轮重试...`);
        await new Promise(r => setTimeout(r, 2000));
    }

    for (let i = 0; i < apiList.length; i++) {

        const api = apiList[i];
        console.log(`🔄 [${i + 1}/${apiList.length}] 尝试: ${api.name}`);
                let mode = api.mode || (api._isProxy ? 'carrot_proxy' : (apiConfig.mode || 'direct'));
        try {
  
            let content = await this._singleCall(
                api, requestBody, stream, onChunk, actualTimeout, mode
            );


                        // ★ 空回复：只重试1次，等2秒防死循环
            if (!content) {
                console.warn(`⚠️ 空回复，等2秒后重试: ${api.name}`);
                try {
                    await new Promise(r => setTimeout(r, 2000));
                                        content = await this._singleCall(
                        api, requestBody, stream, onChunk, actualTimeout, mode
                    );

                } catch (e2) {
                    console.warn(`⚠️ 重试失败: ${e2.message}`);
                }
                if (!content) {
                    console.warn(`⚠️ ${api.name} 空回复，跳过`);
                    continue;
                }
            }


                        // ★ 成功！上报 + 扣费
            console.log(`✅ 成功: ${api.name}`);
            if (apiConfig.isCarrot) {
                if (apiConfig.mode === 'carrot_proxy' || api._isProxy) {
                    console.log('🪶 代理模式，后端已扣费，刷新余额');
                    fetch('/api/user', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ user_code: apiConfig.userCode })
                    }).then(r => r.json()).then(data => {
                        if (data.success) {
                            localStorage.setItem('carrotBalance', data.carrots);
                            console.log(`🪶 当前余额: ${data.carrots}根`);
                        }
                    }).catch(() => {});
                } else {
                    const amount = api.deduct || requestBody._deductAmount;
                    this._reportAndDeduct(apiConfig.userCode, api, true, amount);

                }
            }
            return content;


                        } catch (e) {
            console.warn(`❌ 失败: ${api.name} - ${e.message}`);
            lastError = e;

            // ★ 羽翎模式：主力站（第一个）失败不上报，不冻结，重试
                        if (apiConfig.isCarrot && i === 0) {
                console.warn(`⚠️ 主力站失败，重试: ${api.name}`);
                try {
                    let retryContent = await this._singleCall(
                        api, requestBody, stream, onChunk, actualTimeout, mode
                    );

                                        if (retryContent) {
                        console.log(`✅ 重试成功: ${api.name}`);
                        if (apiConfig.mode === 'carrot_proxy' || api._isProxy) {
                            fetch('/api/user', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ user_code: apiConfig.userCode })
                            }).then(r => r.json()).then(data => {
                                if (data.success) {
                                    localStorage.setItem('carrotBalance', data.carrots);
                                }
                            }).catch(() => {});
                        } else {
                            const amount = api.deduct || requestBody._deductAmount;
                            this._reportAndDeduct(apiConfig.userCode, api, true, amount);

                        }
                        return retryContent;
                    }
                } catch (e2) {
                    console.warn(`⚠️ 重试也失败: ${e2.message}`);
                }
                // 重试也失败，不上报不冻结，继续试备用
            } else if (apiConfig.isCarrot) {
                this._reportFail(api);
            }
            // 继续尝试下一个
        }


            }
    } // ← 关闭 round 循环

    // 两轮都失败
    throw lastError || new Error('所有API均不可用');

},

// ★ 新增：单次API调用（从原call中抽出）
async _singleCall(api, requestBody, stream, onChunk, timeout, mode) {
    const body = { ...requestBody, model: api.model };
    // 🆕 根据模型智能调整 max_tokens
    const m = (api.model || '').toLowerCase();

const isThinkingModel =
    m.includes('think') ||
    /[-/]r1\b/.test(m) ||
    /[-/]o[13]\b/.test(m) ||
    m.includes('reasoner');

if (isThinkingModel) {
    body.max_tokens = Math.max(body.max_tokens || 0, 16384);
    } else if (m.includes('claude') || m.includes('opus') || m.includes('sonnet')) {
        // Claude系列：支持大输出
        body.max_tokens = Math.max(body.max_tokens || 0, 8192);
    } else if (m.includes('gpt-4') || m.includes('deepseek') || m.includes('gemini')) {
        // 主流大模型
        body.max_tokens = Math.max(body.max_tokens || 0, 8192);
    }
   

    const controller = new AbortController();
    const timeoutId = timeout > 0 ? setTimeout(() => controller.abort(), timeout) : null;

    const fetchOptions = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: controller.signal
    };

    let response;
    try {
        // ★ 服务器代理模式（快爱等）
        if (mode === 'server_proxy' && api.proxy_id) {
            const proxyBody = {
                user_code: requestBody._userCode,
                proxy_id: api.proxy_id,
                messages: requestBody.messages,
                temperature: requestBody.temperature,
                max_tokens: body.max_tokens,
                stream: requestBody.stream
            };
            response = await fetch('/api/proxy_chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(proxyBody),
                signal: controller.signal
            });
        } else if (mode === 'carrot_proxy') {    // ← 这里要 } else if
            const proxyBody = {
                user_code: requestBody._userCode,
                game_id: window.GAME_ID || 'default',
                messages: requestBody.messages,
                temperature: requestBody.temperature,
                max_tokens: requestBody.max_tokens,
                stream: requestBody.stream,
                ai_mode: requestBody._aiMode || 'normal'
            };
            response = await fetch('/api/chat/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(proxyBody),
                signal: controller.signal
            });
        } else {
            // 统一走后端代理
            response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    api_url: api.url,
                    api_key: api.key,
                    ...body
                }),
                signal: controller.signal
            });
        }

        clearTimeout(timeoutId);
    } catch (e) {
        clearTimeout(timeoutId);
        if (e.name === 'AbortError') throw new Error('TIMEOUT');
        throw e;
    }

    if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error('HTTP ' + response.status + ': ' + errText.substring(0, 100));
    }

    let content = '';
    if (stream && onChunk) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;
                    try {
                        const parsed = JSON.parse(data);
                        const delta = parsed.choices?.[0]?.delta?.content || '';
                        if (delta) {
    content += delta;
    // 流式清理thinking标签再回调
    var display = content;
    var sThk = new RegExp('\x3cthi' + 'nk(?:ing)?\x3e[\\s\\S]*?\x3c/thi' + 'nk(?:ing)?\x3e', 'gi');
    display = display.replace(sThk, '');
    // 未闭合的thinking暂时隐藏
    var sOpen = new RegExp('\x3cthi' + 'nk(?:ing)?[^\x3e]*\x3e[\\s\\S]*$', 'gi');
    display = display.replace(sOpen, '');
    display = display.trim();
    if (display.length > 0) {
        onChunk(display);
    }
}

                    } catch (e) { }
                }
            }
        }
    } else {
        const result = await response.json();
        content = result.choices?.[0]?.message?.content || '';
    }

        // 清理思考标签等无效内容
    if (content) {
        // 用拆分写法构建正则，避免被网页解析
        var thkPat = new RegExp('\x3cthi' + 'nk(?:ing)?\x3e[\\s\\S]*?\x3c/thi' + 'nk(?:ing)?\x3e', 'gi');
        content = content.replace(thkPat, '');
        // 未闭合的thinking（流式截断）
        var openPat = new RegExp('\x3cthi' + 'nk(?:ing)?[^\x3e]*\x3e[\\s\\S]*$', 'gi');
        content = content.replace(openPat, '');
        // antml 标签
        var antlPat = new RegExp('\x3can' + 'tml_[\\w]+[^\x3e]*\x3e[\\s\\S]*?\x3c/an' + 'tml_[\\w]+\x3e', 'gi');
        content = content.replace(antlPat, '');
        var antlOpen = new RegExp('\x3can' + 'tml_[\\w]+[^\x3e]*\x3e[\\s\\S]*$', 'gi');
        content = content.replace(antlOpen, '');
        // output/response/result 标签（只去标签保留内容）
        var wrapPat = new RegExp('\x3c/?(output|response|result|answer)\x3e', 'gi');
        content = content.replace(wrapPat, '');
                // AgentThink 标签
        content = content.replace(/\[Agent\s*\d*\]\s*\[AgentThink\][\s\S]*?(?=\[Agent|\{|$)/gi, '');
        content = content.replace(/\[Agent[^\]]*\]/gi, '');
        content = content.replace(/AgentThink[\s\S]*?(?=\{|$)/gi, '');


        content = content.trim();

                // 完全没内容才算空回复，有内容就返回
        if (content.length === 0) {
            console.warn('⚠️ 回复为空');
            return '';
        }

    }

    return content;
},



// ★ 新增：成功后上报+扣费
_reportAndDeduct(userCode, api, success, amount) {
    amount = amount || 1;
    const body = {
        user_code: userCode,
        amount: amount,
        request_id: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        api_success: true
    };

    // ★ 代理API传proxy_id，直连API传url+model
    if (api.proxy_id) {
        body.proxy_id = api.proxy_id;
    } else {
        body.api_url = api.url;
        body.api_model = api.model;
    }

    fetch('/api/deduct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }).then(r => r.json()).then(data => {
        if (data.success) {
            localStorage.setItem('carrotBalance', data.carrots);
            console.log(`🪶 羽翎-${amount}，剩余${data.carrots}根`);
        }
    }).catch(e => console.warn('扣费失败:', e));
},

// ★ 新增：上报失败
_reportFail(api) {
    const body = {};
    if (api.proxy_id) {
        body.proxy_id = api.proxy_id;
    } else {
        body.api_url = api.url;
        body.api_model = api.model;
    }

    fetch('/api/report_fail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }).catch(() => {});
},



    // ==================== 羽翎配置获取（只检查余额）====================
    async getAPIConfigWithCarrot() {
    const settings = this.getSettings();
    const hasOwnAPI = settings.url && settings.key && settings.model;

    if (hasOwnAPI) {
        return {
            url: this.fixUrl(settings.url),
            key: settings.key,
            model: settings.model,
            mode: settings.mode || 'auto',
            isCarrot: false,
            apiList: null       // 自有API不需要列表
        };
    }

    const userCode = localStorage.getItem('userCode');
    if (!userCode) {
        throw new Error('NO_CONFIG');
    }

           var aiMode = localStorage.getItem('aiMode') || 'normal';

    // 代理模式：只查余额，不拿key
    const response = await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_code: userCode })
    });
    const data = await response.json();
    if (!data.success || data.carrots < 1) {
        throw new Error('NO_CARROTS');
    }
    return {
        url: '', key: '', model: '',
        mode: 'carrot_proxy',
        isCarrot: true,
        userCode: userCode,
        remaining: data.carrots,
        apiList: null
    };

},


    // ==================== 羽翎扣费 ====================
    async deductCarrot(userCode, amount = 1) {
        if (!userCode) {
            userCode = localStorage.getItem('userCode');
        }
        if (!userCode) return;

        try {
            const response = await fetch('/api/deduct', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_code: userCode,
                    amount: amount,
                    request_id: Date.now() + '_' + Math.random().toString(36).substr(2, 9)
                })
            });
            const data = await response.json();

            if (data.success) {
                localStorage.setItem('carrotBalance', data.carrots);
                console.log(`🪶 羽翎-${amount}，剩余${data.carrots}根`);
            }
        } catch (e) {
            console.error('扣羽翎失败:', e);
        }
    },

    // ==================== 错误处理 ====================
    handleError(error) {
        if (error.message === 'NO_CONFIG') {
            if (confirm('请先配置API或购买羽翎，是否前往设置页？')) {
                window.location.href = '../index.html#settings';
            }
            return;
        }
        if (error.message === 'NO_CARROTS') {
            if (confirm('🪶 羽翎用完啦！是否去充值？')) {
                window.location.href = '../index.html#purchase';
            }
            return;
        }
        if (error.message === 'TIMEOUT') {
            alert('⏱️ 请求超时，请重试');
            return;
        }
        console.error('API Error:', error);
        alert('请求失败: ' + error.message);
    },

    // ==================== 智能摘要压缩 ====================
    async compressSmart(storyHistory, options = {}) {
        const {
            characters = [],
            gameName = '游戏',
            gameContext = '',
            maxLength = 500,
            keepRecent = 6
        } = options;

        if (!storyHistory || storyHistory.length <= keepRecent) {
            return null;
        }

        const oldHistory = storyHistory.slice(0, -keepRecent);
        const recentHistory = storyHistory.slice(-keepRecent);

        if (oldHistory.length === 0) return null;

        let charactersText = '';
        if (characters.length > 0) {
            charactersText = '【主要角色】\n' + characters.map(c =>
                `- ${c.name}（${c.role || '角色'}）`
            ).join('\n');
        }

        const historyText = oldHistory.map(h => {
            if (h.isCompressed) return `【摘要】${h.summary}`;
            const content = h.summary || h.story?.substring(0, 200) || '';
            return content;
        }).join('\n\n');

        const compressPrompt = `你是${gameName}的剧情摘要助手。请将以下历史剧情压缩成${maxLength}字以内的摘要。

${charactersText}
${gameContext ? `【背景】${gameContext}` : ''}

【压缩要求】
1. 保留角色真实名字
2. 记录关键事件和关系变化
3. 控制在${maxLength}字以内

【历史剧情】
${historyText}

直接输出摘要：`;

        try {
            const content = await this.call(
                [{ role: 'user', content: compressPrompt }],
                { stream: false, maxTokens: 800, temperature: 0.7, antiRepeat: false }
            );

            if (content) {
                return {
                    compressed: [{
                        summary: content.substring(0, maxLength),
                        isCompressed: true
                    }],
                    recent: recentHistory
                };
            }
        } catch (e) {
            console.error('压缩失败:', e);
        }

        return null;
    },

    // ==================== 状态检查 ====================
    checkCanPlay() {
        if (this.isConfigured()) {
            return { canPlay: true, mode: 'api' };
        }
        const userCode = localStorage.getItem('userCode');
        const carrots = parseInt(localStorage.getItem('carrotBalance') || 0);
        if (userCode && carrots > 0) {
            return { canPlay: true, mode: 'carrot', carrots: carrots };
        }
        return { canPlay: false };
    },

    getStatusDisplay() {
        if (this.isConfigured()) {
            return { text: '✅ API已配置', color: 'green' };
        }
        const carrots = parseInt(localStorage.getItem('carrotBalance') || 0);
        if (carrots > 0) {
            return { text: `🪶 羽翎模式（剩余${carrots}根）`, color: 'orange' };
        }
        return { text: '❌ 未配置', color: 'red' };
    },

    // ==================== 游戏专用 AI 调用（提示词在后端）====================
    async gameChat(gameId, promptType, gameState, options = {}) {
        const {
            conversationHistory = [],
            userMessage = '',
            stream = false,
            maxTokens,
            temperature,
            onChunk = null,
            antiRepeat = true,
            timeout = 0,
            promptParams = {}
        } = options;

        // 1. 获取API配置
        const apiConfig = await this.getAPIConfigWithCarrot();
        let actualTimeout = timeout;
        if (apiConfig.isCarrot) {
            actualTimeout = 60000;
        }

        // 2. 防复读处理
        let finalUserMessage = userMessage;
        if (antiRepeat && finalUserMessage) {
            const hint = options.antiRepeatHint ||
                '\n(Note: Avoid repeating previous responses. Move forward naturally.)';
            finalUserMessage = finalUserMessage + hint;
        }

        // 3. 过滤 conversation_history 中的 system 消息
        const filteredHistory = conversationHistory.filter(m => m.role !== 'system');

        // 4. 构建请求体
        const requestBody = {
            game_id: gameId,
            prompt_type: promptType,
            game_state: gameState,
            prompt_params: promptParams,
            conversation_history: filteredHistory,
            user_message: finalUserMessage,
            stream: stream,
            max_tokens: maxTokens,
            temperature: temperature
        };

        // 5. 根据模式添加认证信息
        if (apiConfig.isCarrot) {
            requestBody.user_code = apiConfig.userCode;
            requestBody.ai_mode = localStorage.getItem('aiMode') || 'normal';
        } else {
            requestBody.api_url = this.fixUrl(apiConfig.url);
            requestBody.api_key = apiConfig.key;
            requestBody.model = apiConfig.model;
        }

        // 6. 发送请求
        const controller = new AbortController();
        const timeoutId = actualTimeout > 0 ? setTimeout(() => controller.abort(), actualTimeout) : null;

        let response;
        try {
            response = await fetch('/api/game/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
                signal: controller.signal
            });
            clearTimeout(timeoutId);
        } catch (e) {
            clearTimeout(timeoutId);
            if (e.name === 'AbortError') throw new Error('TIMEOUT');
            throw e;
        }

        if (!response.ok) {
            const errText = await response.text().catch(() => '');
            // 余额不足特殊处理
            if (errText.includes('余额不足')) throw new Error('NO_CARROTS');
            throw new Error('HTTP ' + response.status + ': ' + errText.substring(0, 200));
        }

        // 7. 处理响应
        let content = '';
        if (stream && onChunk) {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;
                        try {
                            const parsed = JSON.parse(data);
                            const delta = parsed.choices?.[0]?.delta?.content || '';
                            if (delta) {
                                content += delta;
                                var display = content;
                                var sThk = new RegExp('\x3cthi' + 'nk(?:ing)?\x3e[\\s\\S]*?\x3c/thi' + 'nk(?:ing)?\x3e', 'gi');
                                display = display.replace(sThk, '');
                                var sOpen = new RegExp('\x3cthi' + 'nk(?:ing)?[^\x3e]*\x3e[\\s\\S]*$', 'gi');
                                display = display.replace(sOpen, '');
                                display = display.trim();
                                if (display.length > 0) {
                                    onChunk(display);
                                }
                            }
                        } catch (e) { }
                    }
                }
            }
        } else {
            const result = await response.json();
            content = result.choices?.[0]?.message?.content || '';
        }

        // 8. 清理 thinking 标签
        if (content) {
            var thkPat = new RegExp('\x3cthi' + 'nk(?:ing)?\x3e[\\s\\S]*?\x3c/thi' + 'nk(?:ing)?\x3e', 'gi');
            content = content.replace(thkPat, '');
            var openPat = new RegExp('\x3cthi' + 'nk(?:ing)?[^\x3e]*\x3e[\\s\\S]*$', 'gi');
            content = content.replace(openPat, '');
            var antlPat = new RegExp('\x3can' + 'tml_[\\w]+[^\x3e]*\x3e[\\s\\S]*?\x3c/an' + 'tml_[\\w]+\x3e', 'gi');
            content = content.replace(antlPat, '');
            var antlOpen = new RegExp('\x3can' + 'tml_[\\w]+[^\x3e]*\x3e[\\s\\S]*$', 'gi');
            content = content.replace(antlOpen, '');
            var wrapPat = new RegExp('\x3c/?(output|response|result|answer)\x3e', 'gi');
            content = content.replace(wrapPat, '');
            content = content.replace(/\[Agent\s*\d*\]\s*\[AgentThink\][\s\S]*?(?=\[Agent|\{|$)/gi, '');
            content = content.replace(/\[Agent[^\]]*\]/gi, '');
            content = content.replace(/AgentThink[\s\S]*?(?=\{|$)/gi, '');
            content = content.trim();
        }

        // 9. 成功后刷新余额（平台 API 用户）
        if (apiConfig.isCarrot && content) {
            fetch('/api/user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_code: apiConfig.userCode })
            }).then(r => r.json()).then(data => {
                if (data.success) {
                    localStorage.setItem('carrotBalance', data.carrots);
                }
            }).catch(() => {});
        }

        return content;
    }
};


// ==================== VIP 验证模块 ====================
const GameVip = {

    config: {
        gameId: '',
        maxFree: 3
    },

    count: 0,

    init(options) {
        this.config = { ...this.config, ...options };
        this.count = 0;

        // 从后端同步解锁状态
        const userCode = localStorage.getItem('userCode');
        if (userCode && this.config.gameId) {
            fetch('/api/vip/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_code: userCode, game_id: this.config.gameId })
            })
            .then(r => r.json())
            .then(data => {
                if (data.unlocked) {
                    localStorage.setItem('game_' + this.config.gameId + '_unlocked', 'true');
                } else {
                    localStorage.removeItem('game_' + this.config.gameId + '_unlocked');
                }
            })
            .catch(() => {});
        }
    },

    isUnlocked() {
        return localStorage.getItem('game_' + this.config.gameId + '_unlocked') === 'true';
    },

    check() {
        if (this.isUnlocked()) return true;
        this.count++;
        if (this.count > this.config.maxFree) {
            this.showUnlockModal();
            return false;
        }
        return true;
    },

    async unlock(code) {
        const userCode = localStorage.getItem('userCode');
        if (!userCode) return false;

        try {
            const resp = await fetch('/api/vip/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_code: userCode,
                    game_id: this.config.gameId,
                    code: code.trim()
                })
            });
            const data = await resp.json();
            if (data.success) {
                // 缓存所有已解锁的游戏到 localStorage
                (data.unlocked_games || []).forEach(gid => {
                    localStorage.setItem('game_' + gid + '_unlocked', 'true');
                });
                return true;
            }
            this._lastError = data.error || '激活码无效';
            return false;
        } catch (e) {
            this._lastError = '网络错误，请重试';
            return false;
        }
    },

    showUnlockModal() {
        if (document.getElementById('gameUnlockModal')) {
            document.getElementById('gameUnlockModal').style.display = 'flex';
            return;
        }

        const hasUserCode = !!localStorage.getItem('userCode');

        const modal = document.createElement('div');
        modal.id = 'gameUnlockModal';
        modal.innerHTML = `
            <div style="
                position: fixed; top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0,0,0,0.8); display: flex;
                align-items: center; justify-content: center; z-index: 99999;
            ">
                <div style="
                    background: linear-gradient(135deg, #fff0f5, #ffe4e1);
                    border-radius: 20px; padding: 30px; max-width: 320px;
                    width: 90%; text-align: center;
                ">
                    <div style="font-size: 50px; margin-bottom: 15px;">🪁</div>
                    <h3 style="color: #ff69b4; margin-bottom: 10px;">试玩结束啦~</h3>
                    <p style="color: #666; font-size: 13px; margin-bottom: 20px;">
                        输入激活码解锁完整版
                    </p>
                    ${!hasUserCode ? `
                    <input type="text" id="unlockUserCodeInput" placeholder="请输入羽翎码" style="
                        width: 100%; padding: 12px; border: 2px solid #ddd;
                        border-radius: 10px; font-size: 14px; text-align: center;
                        margin-bottom: 10px; box-sizing: border-box;
                    ">
                    ` : ''}
                    <input type="text" id="unlockCodeInput" placeholder="请输入激活码" style="
                        width: 100%; padding: 12px; border: 2px solid #ffb6c1;
                        border-radius: 10px; font-size: 14px; text-align: center;
                        margin-bottom: 15px; box-sizing: border-box;
                    ">
                    <button onclick="GameVip.tryUnlock()" id="unlockSubmitBtn" style="
                        width: 100%; padding: 12px; background: #ff69b4;
                        color: white; border: none; border-radius: 10px;
                        font-size: 15px; cursor: pointer; margin-bottom: 10px;
                    ">✨ 解锁游戏</button>
                    <a href="/index.html#purchase" style="
                        display: block; color: #ff69b4; font-size: 12px;
                    ">💰 没有激活码？点击购买</a>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    },

    async tryUnlock() {
        // 如果用户还没有 userCode，从输入框获取
        if (!localStorage.getItem('userCode')) {
            const userCodeInput = document.getElementById('unlockUserCodeInput');
            if (userCodeInput && userCodeInput.value.trim()) {
                localStorage.setItem('userCode', userCodeInput.value.trim());
            } else {
                alert('请先输入羽翎码');
                return;
            }
        }

        const code = document.getElementById('unlockCodeInput').value;
        if (!code.trim()) {
            alert('请输入激活码');
            return;
        }

        const btn = document.getElementById('unlockSubmitBtn');
        if (btn) { btn.disabled = true; btn.textContent = '验证中...'; }

        const success = await this.unlock(code);

        if (btn) { btn.disabled = false; btn.textContent = '✨ 解锁游戏'; }

        if (success) {
            alert('🎉 解锁成功！');
            document.getElementById('gameUnlockModal').style.display = 'none';
            if (typeof this.onUnlockSuccess === 'function') {
                this.onUnlockSuccess();
            }
        } else {
            alert('❌ ' + (this._lastError || '激活码错误'));
        }
    },

    reset() {
        this.count = 0;
        localStorage.removeItem('game_' + this.config.gameId + '_unlocked');
    }
};


// ==================== 导出到全局 ====================
window.GameAPI = GameAPI;
window.GameVip = GameVip;

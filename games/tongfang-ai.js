// ==================== 流式 AI 调用（后端提示词） ====================
    async function callAIStreaming(userMessage) {
            const nonSystem = gameState.conversationHistory.filter(m => m.role !== 'system');
            if (nonSystem.length > 80 && !gameState._isCompressing) {
                await compressHistory();
            }

            gameState._abortController = new AbortController();
            let accumulatedText = '';

        try {
            const content = await GameAPI.gameChat('tongfang', 'story', gameState, {
                conversationHistory: gameState.conversationHistory,
                userMessage: userMessage,
                stream: true,
                temperature: 0.85,
                maxTokens: 4096,
                antiRepeat: true,
                timeout: 180000,
                onChunk: (chunk) => {
                    if (typeof chunk === 'string') {
                        if (chunk.length > accumulatedText.length && chunk.startsWith(accumulatedText.substring(0, 20))) {
                            accumulatedText = chunk;
                        } else {
                            accumulatedText += chunk;
                        }
                    }
                    accumulatedText = stripThinkingTags(accumulatedText);
                    // 第一个chunk到达时：隐藏动画、清空占位、滚动到顶部
                   GameStreaming.updateContent(accumulatedText);

                    if (accumulatedText.length > 0) {
                        const story = StreamJSONParser.extract(accumulatedText, 'story');
                        if (story && story.length > 20) {
                            const genEl = document.getElementById('generating-inline');
                            if (genEl) genEl.style.display = 'none';
                        }
                    }

                }
            });

                               gameState._abortController = null;

        // 检测回复是否被截断
        const finalText = content || accumulatedText;
        console.log('【AI原始回复-流式】', finalText);
        if (isResponseTruncated(finalText)) {
            console.warn('[AI] 回复疑似被截断，长度:', finalText.length);
            // 标记截断，让调用方知道
            gameState._lastResponseTruncated = true;
        } else {
            gameState._lastResponseTruncated = false;
        }

        // 每次AI成功回复后自动存档
        autoSave();
        return finalText;


        } catch (error) {
            gameState._abortController = null;
            if (error.name === 'AbortError') {
                throw new Error('USER_CANCELLED');
            }
            GameAPI.handleError(error);
            throw error;
        }
    }


async function callAI(userMessage) {
            const nonSystem = gameState.conversationHistory.filter(m => m.role !== 'system');
            if (nonSystem.length > 80 && !gameState._isCompressing) {
                await compressHistory();
            }

            const isBackground = gameState._isBackgroundTask;
            const cancelBtn = document.getElementById('cancelGenBtn');

            if (!isBackground) {
                gameState._abortController = new AbortController();
                if (cancelBtn) cancelBtn.style.display = 'inline-block';
            }

            try {
                const content = await GameAPI.gameChat('tongfang', 'story', gameState, {
                    conversationHistory: gameState.conversationHistory,
                    userMessage: userMessage,
                    stream: false,
                    temperature: 0.85,
                    maxTokens: 4096,
                    antiRepeat: true,
                    timeout: 180000
                });
                console.log('【AI原始回复-普通】', content);

                if (!isBackground) {
                    if (cancelBtn) cancelBtn.style.display = 'none';
                    gameState._abortController = null;
                }
                return content;
            } catch (error) {
                if (!isBackground) {
                    if (cancelBtn) cancelBtn.style.display = 'none';
                    gameState._abortController = null;
                }
                if (error.name === 'AbortError') {
                    throw new Error('USER_CANCELLED');
                }
                GameAPI.handleError(error);
                throw error;
            }
        }

 function cancelGeneration() {
                // 确保隐藏所有生成提示
                const genEl = document.getElementById('generating-inline');
                if (genEl) genEl.style.display = 'none';
                GenerationControl.hide();

                if (gameState._abortController) {
                    gameState._abortController.abort();
                    gameState._abortController = null;
                }

                if (gameState._pendingActionRefund) {
                    gameState.actionPoints = Math.min(gameState.maxActionPoints, gameState.actionPoints + 1);
                    gameState._pendingActionRefund = false;
                    updateDrawerActionPoints();
                }

                showLoading(false);
                clearInterval(_storyLoadingTimer);
                _storyLoadingTimer = null;

                const storyEl = document.getElementById('storyContent');
                if (storyEl) {
                    storyEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:20px;">已取消生成，行动点已退还。</p>';
                }

                const cancelBtn = document.getElementById('cancelGenBtn');
                if (cancelBtn) cancelBtn.style.display = 'none';
            }

async function compressHistory() {
                if (gameState._isCompressing) return;
                gameState._isCompressing = true;

                try {
                    const system = gameState.conversationHistory.filter(m => m.role === 'system');
                    const nonSystem = gameState.conversationHistory.filter(m => m.role !== 'system');

                    // 保留最近50条完整对话不压缩
                    const keepCount = 50;
                    const toCompress = nonSystem.slice(0, -keepCount);
                    const toKeep = nonSystem.slice(-keepCount);

                    if (toCompress.length < 5) {
                        console.log('对话不足30条，暂不压缩');
                        gameState._isCompressing = false;
                        return;
                    }

                    // 提取要压缩的内容
                    const compressText = toCompress.map(m => {
                        const role = m.role === 'user' ? '【玩家行动】' : '【剧情结果】';
                        const content = m.content.length > 300 ? m.content.slice(0, 300) + '...' : m.content;
                        return `${role}${content}`;
                    }).join('\n');

                    let summary = '';

                    try {
                        // 使用后端 compress 提示词
                        summary = await GameAPI.gameChat('tongfang', 'compress', gameState, {
                            stream: false,
                            temperature: 0.3,
                            promptParams: { compressText: compressText }
                        });

                        console.info('[压缩] AI智能摘要成功，摘要长度:', summary.length);
                    } catch (compressError) {
                        console.error('[压缩] AI摘要失败，降级为简单裁剪:', compressError);
                        // 降级：直接保留system + 最近50条
                        gameState.conversationHistory = [
                            ...system,
                            ...toKeep
                        ];
                        gameState._isCompressing = false;
                        return;
                    }

                    // 更新system prompt里的剧情回顾
                    const oldSystem = system.length > 0 ? system[0].content : '';
                    let newSystemContent = oldSystem;
                    const summaryTag = '\n\n【剧情回顾】\n';
                    const summaryIndex = newSystemContent.indexOf(summaryTag);
                    if (summaryIndex !== -1) {
                        newSystemContent = newSystemContent.slice(0, summaryIndex);
                    }
                    newSystemContent += summaryTag + summary;

                    // 重建历史：system + 摘要消息 + 最近50条
                    gameState.conversationHistory = [
                        { role: 'system', content: newSystemContent },
                        { role: 'assistant', content: '【剧情回顾】\n' + summary },
                        ...toKeep
                    ];

                    console.log('[压缩] 完成。压缩了', toCompress.length, '条，保留', toKeep.length, '条，当前总计:', gameState.conversationHistory.length);

                    // 压缩后自动存档
                    autoSave();

                } catch (e) {
                    console.error('[压缩] 意外错误:', e);
                } finally {
                    gameState._isCompressing = false;
                }
            }



function parseAIResponse(response) {
                return safeJSONParse(response);
            }

function safeJSONParse(str) {
    if (!str || typeof str !== 'string') return null;
    try {
        let s = String(str).trim();
        s = stripThinkingTags(s);

        // 去掉 ```json 包裹
        if (s.startsWith('```')) {
            s = s.replace(/^```json/i, '').replace(/^```/, '').trim();
        }
        if (s.endsWith('```')) {
            s = s.slice(0, -3).trim();
        }

        // ★ 预处理函数（把JSON字符串值里的真实换行替换掉）
        // ★ 预处理函数（修复换行+未转义引号+控制字符）
function fixNewlines(text) {
    var result = '';
    var inStr = false, esc = false;
    for (var i = 0; i < text.length; i++) {
        var c = text[i];
        if (esc) { result += c; esc = false; continue; }
        if (c === '\\') { result += c; esc = true; continue; }

        if (c === '"') {
            if (!inStr) {
                inStr = true;
                result += c;
            } else {
                // 判断这个引号是JSON结构引号还是文本内的对话引号
                var j = i + 1;
                while (j < text.length && (text[j] === ' ' || text[j] === '\n' || text[j] === '\r' || text[j] === '\t')) j++;
                var next = j < text.length ? text[j] : '';

                if (next === ',' || next === '}' || next === ']' || next === ':' || next === '"' || next === '') {
                    // JSON结构引号（后面跟 , } ] : " 或结尾）
                    inStr = false;
                    result += c;
                } else {
                    // 文本内的对话引号，转义它
                    result += '\\"';
                }
            }
            continue;
        }

        if (inStr) {
            var code = c.charCodeAt(0);
            if (c === '\n') { result += '\\n'; continue; }
            if (c === '\r') { continue; }
            if (c === '\t') { result += '\\t'; continue; }
            // 其他控制字符
            if (code < 0x20) { result += '\\u' + ('0000' + code.toString(16)).slice(-4); continue; }
        }

        result += c;
    }
    return result;
}

        // 预处理
        s = fixNewlines(s);

        // 直接尝试
        try { return JSON.parse(s); } catch(e1) {
            console.warn('[JSON解析] 直接解析失败:', e1.message);
        }

        // 状态机提取 {...}
        const firstBrace = s.indexOf('{');
        if (firstBrace !== -1) {
            let depth = 0, inString = false, escapeNext = false, endIndex = -1;
            for (let i = firstBrace; i < s.length; i++) {
                const ch = s[i];
                if (escapeNext) { escapeNext = false; continue; }
                if (ch === '\\') { escapeNext = true; continue; }
                if (ch === '"') { inString = !inString; }
                if (inString) continue;
                if (ch === '{') depth++;
                if (ch === '}') { depth--; if (depth === 0) { endIndex = i; break; } }
            }
            if (endIndex !== -1) {
                let jsonStr = s.slice(firstBrace, endIndex + 1);

                // ★ 再次预处理提取出的JSON
                jsonStr = fixNewlines(jsonStr);

                try { return JSON.parse(jsonStr); } catch (e) {
                    console.warn('[JSON解析] 提取到JSON但解析失败');
                    console.warn('[JSON解析] 错误:', e.message);
                    console.warn('[JSON解析] 提取内容(前800字):', jsonStr.substring(0, 800));
                    console.warn('[JSON解析] 原文(前300字):', s.substring(0, 300));

                    // 修复1：暴力替换所有字符串值内的换行
                    try {
                        var fixed = jsonStr
                            .replace(/\r\n/g, '\\n')
                            .replace(/\r/g, '\\n')
                            .replace(/\n/g, '\\n')
                            .replace(/\t/g, '\\t');
                        var result = JSON.parse(fixed);
                        console.info('[JSON解析] 暴力替换换行后成功');
                        return result;
                    } catch(e2) {}

                    // 修复2：去掉尾部多余逗号
                    try {
                        var fixed2 = jsonStr.replace(/,\s*([}\]])/g, '\$1');
                        fixed2 = fixNewlines(fixed2);
                        var result2 = JSON.parse(fixed2);
                        console.info('[JSON解析] 修复尾逗号后解析成功');
                        return result2;
                    } catch(e3) {}

                    // 修复3：逐字段提取关键内容
                    try {
                        console.warn('[JSON解析] 尝试逐字段提取...');
                        var storyMatch = jsonStr.match(/"story"\s*:\s*"([\s\S]*?)(?:"\s*,\s*"(?:triggered|current|guidance|customLocations|titleConfig))/);
                        var nameMatch = jsonStr.match(/"playerName"\s*:\s*"([^"]*?)"/);
                        var masterMatch = jsonStr.match(/"master"\s*:\s*"([^"]*?)"/);
                        if (storyMatch) {
                            console.info('[JSON解析] 逐字段提取到story，长度:', storyMatch[1].length);
                            // 构建最小可用结果
                            return {
                                story: storyMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'),
                                playerName: nameMatch ? nameMatch[1] : null,
                                master: masterMatch ? masterMatch[1] : null,
                                _partialParse: true
                            };
                        }
                    } catch(e4) {
                        console.warn('[JSON解析] 逐字段提取也失败');
                    }
                }
            } else {
                console.warn('[JSON解析] JSON未闭合，depth残留:', depth);

                // 尝试补全截断的JSON
                if (depth > 0 && depth <= 3) {
                    let truncated = s.slice(firstBrace);
                    if (inString) truncated += '"';
                    for (let d = 0; d < depth; d++) truncated += '}';
                    truncated = fixNewlines(truncated);
                    try {
                        var result3 = JSON.parse(truncated);
                        console.info('[JSON解析] 补全截断JSON成功');
                        return result3;
                    } catch(e5) {}
                }
            }
        } else {
            console.warn('[JSON解析] 未找到{');
        }
        return null;
    } catch (e) {
        console.error('[JSON解析] 意外错误:', e);
        return null;
    }
}


                function syncStateFromAI(data, rawText) {
                    const story = (data?.story || rawText || '').toString();
                    const config = getTitleConfig();
                    const levels = config.levels;

                        // 1. 身份同步（支持晋升、降级、横移）
    if (data?.identityChange) {
        const newId = data.identityChange;
        const newIdx = levels.indexOf(newId);
        const oldId = gameState.identity;
        
                if (newIdx >= 0) {
            // 在等级链中找到了，正常晋升/降级
            const oldLevel = gameState.identityLevel || 0;
            if (newIdx !== oldLevel) {
                gameState.identityLevel = newIdx;
                gameState.identity = newId;
                updatePosition();
                const verb = newIdx > oldLevel ? '晋升' : '变更';
                addRumor(`🎉 你从「${oldId}」${verb}为「${newId}」！`);
                addMemory('身份变更', `从${oldId}变为${newId}`, 'promotion');
            }

        } else {
            // 不在当前等级链中（比如进宫了，身份完全变了）
            // 直接覆盖身份
            gameState.identity = newId;
            addRumor(`你的身份变更为「${newId}」！`);
            addMemory('身份变更', `从${oldId}变为${newId}`, 'promotion');
        }
    }
    
    // 1.5 ★ 主人变更同步 ★
    if (data?.newMaster) {
        const oldMaster = gameState.master;
        // 旧主人取消标记
        gameState.npcs.forEach(n => { if (n.isMaster) n.isMaster = false; });
        // 新主人标记
        const newMasterNpc = gameState.npcs.find(n => n.name === data.newMaster);
        if (newMasterNpc) {
            newMasterNpc.isMaster = true;
            gameState.master = data.newMaster;
            addRumor(`你的主人从${oldMaster}变为${data.newMaster}`);
        }
    }
    
    // 1.6 ★ 正室变更同步 ★  
    if (data?.newWife) {
        const config = getTitleConfig();
        const oldWife = gameState.npcs.find(n => {
            const r = n.role || '';
            return r.includes('夫人') || r.includes('正室') || r.includes(config.wife);
        });
        if (oldWife && data.newWife.name && data.newWife.name !== oldWife.name) {
            oldWife.role = oldWife.role.replace('正室', '前正室').replace('夫人', '前夫人');
        }
    }


                                                            // 2. 怀孕同步（流产标记优先）
                    const _hasMiscarriage = data?.miscarriage === true || data?.pregnant === false || data?.isPregnant === false;
                    if (!_hasMiscarriage && (data?.pregnant === true || data?.isPregnant === true)) {

                        if (!gameState.isPregnant) {
                            // 产后冷却期内不能怀孕
                            if (gameState._postBirthCooldown && gameState._postBirthCooldown > 0) {
                                console.warn('[同步] 产后冷却期内，忽略AI的怀孕标记');
                            } else {
                                gameState.isPregnant = true;
                                gameState.pregnantMonth = data?.pregnantMonth || 1;
                                addRumor(`${gameState.playerName}有了身孕...`);
                                addMemory('有孕', '你发现自己有了身孕...', 'child');
                            }
                        }
                    }


                                        const pregPatterns = ['有了身孕', '怀了身孕', '有喜了', '珠胎暗结', '诊出喜脉', '已有身孕', '有孕在身', '脉象是喜脉'];
                    for (const p of pregPatterns) {
                        if (story.includes(p) && !gameState.isPregnant) {
                            // 产后冷却期内不能怀孕
                            if (gameState._postBirthCooldown && gameState._postBirthCooldown > 0) {
                                console.warn('[同步] 产后冷却期内，忽略文本怀孕检测');
                                break;
                            }
                            const beforeText = story.substring(Math.max(0, story.indexOf(p) - 15), story.indexOf(p));
                            const isSomeoneElse = gameState.npcs.some(n => beforeText.includes(n.name));
                            if (!isSomeoneElse) {
                                gameState.isPregnant = true;
                                gameState.pregnantMonth = 1;
                                addRumor(`${gameState.playerName}似乎有了身孕...`);
                                addMemory('有孕', '你发现自己有了身孕...', 'child');
                                break;
                            }
                        }
                    }


                    if (gameState.isPregnant && data?.pregnantMonth) {
                        const m = parseInt(data.pregnantMonth);
                        if (m > gameState.pregnantMonth) gameState.pregnantMonth = m;
                    }

                        // 2.5 ★★★ 流产/小产同步（新增） ★★★
    const miscarriagePatterns = [
        '流产', '小产', '滑胎', '落胎', '胎儿不保', '没保住',
        '孩子没了', '胎已落', '胎儿已', '不幸流', '失了胎儿',
        '堕胎', '打掉了', '胎死腹中', '死胎'
    ];
    
    if (gameState.isPregnant) {
        // AI明确标记流产
        if (data?.miscarriage === true || data?.pregnant === false || data?.isPregnant === false) {
            console.info('[同步] AI标记流产/取消怀孕');
            gameState.isPregnant = false;
            gameState.pregnantMonth = 0;
            gameState._pendingBirth = false;
            addRumor(`${gameState.playerName}不幸小产了...`);
            addMemory('小产', '你失去了腹中的孩子...', 'child');
        }
        
        // 从故事文本检测流产
        for (const p of miscarriagePatterns) {
            if (story.includes(p)) {
                // 确认是玩家自己流产，不是别人
                const beforeText = story.substring(
                    Math.max(0, story.indexOf(p) - 20), 
                    story.indexOf(p)
                );
                const isSomeoneElse = gameState.npcs.some(n => beforeText.includes(n.name));
                if (!isSomeoneElse) {
                    console.info('[同步] 从文本检测到流产:', p);
                    gameState.isPregnant = false;
                    gameState.pregnantMonth = 0;
                    gameState._pendingBirth = false;
                    if (!gameState.rumors.some(r => r.includes('小产') || r.includes('流产'))) {
                        addRumor(`${gameState.playerName}不幸小产了...`);
                    }
                    addMemory('小产', '你失去了腹中的孩子...', 'child');
                    break;
                }
            }
        }
    }


                                                // 3. 生产同步（记录生父）
    const birthPatterns = ['诞下', '生下了', '降生', '呱呱坠地', '母子平安', '母女平安', '产下'];
    if (gameState.isPregnant && birthPatterns.some(p => story.includes(p))) {
        // 确认是玩家生的不是别人
        const firstMatch = birthPatterns.find(p => story.includes(p));
        const beforeText = story.substring(
            Math.max(0, story.indexOf(firstMatch) - 30),
            story.indexOf(firstMatch)
        );
        const isSomeoneElse = gameState.npcs.some(n => 
            beforeText.includes(n.name) && !n.isMaster
        );
        
        if (!isSomeoneElse) {
            // ★ 只有怀孕8个月以上才允许生产，防止AI乱写导致1月就生
            if (gameState.pregnantMonth >= 8) {
                gameState.pregnantMonth = 10;
                gameState._pendingBirth = true;
                gameState._birthFather = gameState.lastBedPartner || gameState.master;
            } else {
                console.warn('[同步] AI写了生产但才怀孕' + gameState.pregnantMonth + '月，忽略');
            }
        }
    }



                    // 4. AI用了新称呼（比如"贵妃"等不在levels里的）
                    if (data?.newIdentity && !levels.includes(data.newIdentity)) {
                        const upgradeKw = ['晋升', '抬为', '封为', '升为', '册封'];
                        if (upgradeKw.some(k => story.includes(k))) {
                            const newIdx = Math.min((gameState.identityLevel || 0) + 1, levels.length - 1);
                            levels[newIdx] = data.newIdentity;
                            gameState.titleConfig.levels = levels;
                            gameState.identityLevel = newIdx;
                            gameState.identity = data.newIdentity;
                            updatePosition();
                        }
                    }

                    // 封号同步
                    if (data?.honorTitle && !gameState.honorTitle) {
                        gameState.honorTitle = data.honorTitle;
                        addRumor(`✦ ${master?.name || '主人'}赐你封号「${data.honorTitle}」！`);
                        addMemory('获赐封号', `获得封号「${data.honorTitle}」`, 'promotion');
                        gameState.prestige = clamp(gameState.prestige + 15, -500, 500);
                    }


                    // 5. NPC身份变化和状态同步
if (data?.npcChanges) {
    data.npcChanges.forEach(c => {
        const npc = gameState.npcs.find(n => n.name === c.name);
        if (!npc) return;
        if (npc.isDead) return;
        if (c.role && c.role !== npc.role) npc.role = c.role;
        if (c.personality) npc.personality = c.personality;
        if (c.appearance) npc.appearance = c.appearance;
        // ★ 修复：同步NPC状态，确保状态随剧情更新
        if (c.status) npc.status = c.status;
    });
}


                        // 6.5 ★ AI明确标记的死亡/离府
    if (data?.npcDead) {
        const deadList = Array.isArray(data.npcDead) ? data.npcDead : [data.npcDead];
        deadList.forEach(name => {
            const npc = gameState.npcs.find(n => n.name === name);
            if (npc && !npc.isDead) {
                npc.isDead = true;
                npc.faction = null;
                npc.jealousy = 0;
                cleanDeadNpcFromHistory(npc.name);
                console.log('[AI标记死亡] ' + name);
            }
        });
    }
    if (data?.npcRemoved) {
        const removedList = Array.isArray(data.npcRemoved) ? data.npcRemoved : [data.npcRemoved];
        removedList.forEach(name => {
            const npc = gameState.npcs.find(n => n.name === name);
            if (npc && !npc.isDead) {
                npc.isDead = true;
                npc.faction = null;
                cleanDeadNpcFromHistory(npc.name);
                console.log('[AI标记离府] ' + name);
            }
        });
    }

                                        // 6. 新NPC加入
                    if (data?.newNpc) {
                        const npcs = Array.isArray(data.newNpc) ? data.newNpc : [data.newNpc];
                        npcs.forEach(n => {
                            if (n && n.name) {
                                addNewNpc(n);
                            }
                        });
                    }

                    // 7. npcChanges里出现的陌生名字也当新NPC加
                    if (data?.npcChanges) {
                        data.npcChanges.forEach(c => {
                                                                   var _cleanName = (c.name || '').trim();
                    var _existsAlready = gameState.npcs.some(n => {
                        var a = (n.name || '').trim();
                        var b = _cleanName;
                        return a === b || a.includes(b) || b.includes(a);
                    });
                    if (_cleanName && !_existsAlready) {

    const _role = c.role || '未知';
    // ★ 不自动添加角色为"未知"的NPC，防止AI乱创建路人
    if (_role === '未知' || _role === '') {
        console.warn('[同步] 忽略AI创建的未知角色：' + c.name);
    } else if (gameState.removedNpcs && gameState.removedNpcs.includes(c.name)) {
        console.warn('[同步] 忽略已删除角色：' + c.name);
    } else {
        const _maleRoles = /长随|小厮|管事|老爷|少爷|公子|大夫|太医|先生|师傅|掌柜|门房|马夫|车夫|护卫|侍卫|幕僚|长史|账房|伙计|家丁|书童|随从/;
               addNewNpc({
            name: c.name,
            role: _role,
            gender: c.gender || (_maleRoles.test(_role) ? '男' : '女'),
            personality: c.personality || '',
            status: c.status || '刚出现',
            category: c.category || null
        });

    }
}


                        });
                    }
                                        // 同步NPC目标
                    if (data?.npcChanges) {
                        data.npcChanges.forEach(function(c) {
                            if (c.currentGoal) {
                                var npc = gameState.npcs.find(function(n) { return n.name === c.name; });
                                if (npc) npc.currentGoal = c.currentGoal;
                            }
                        });
                    }

                    purgeDeadNpcs();

                // 同步完成后刷新显示
                    try { updateAllDisplays(); } catch(e) {}
                }

function buildActionPrompt(actionType, target) {
    const master = gameState.npcs.find(n => n.isMaster);
    const actionDescriptions = {
        'serve': `侍奉主人${target}`,
        'greeting': `给${target}请安`,
        'social': `与${target}社交交谈`,
        'gift': `送礼给${target}（消耗10两银子）`,
        'bribe': `贿赂${target}（消耗20两银子）`,
        'cook_gift': `亲手做了${target}（厨艺${gameState.skills.cooking}影响品质）`,
        'study': `学习${target === 'beauty' ? '妆容打扮（提升容貌）' :
            target === 'scheme' ? '察言观色（提升心计）' :
            target === 'bed' ? '闺房之术（提升侍寝技巧）' :
            target === 'music' ? '琴艺' :
            target === 'painting' ? '书画' :
            target === 'needlework' ? '女红' :
            target === 'cooking' ? '厨艺' :
            target === 'medicine' ? '医术' : '技艺'}`,
        'accuse': `向主人告${target}的状，揭发其行为`,
        'approach': `刻意接近${target}，制造独处机会`,
        'spy': `打探${target === 'mansion' ? '府中动向' : target === 'master' ? '主人喜好' : target === 'secret' ? '他人秘密' : target + '的底细'}`,
        'secret': `私会${target}（极高风险）`,
        'recruit': `拉拢${target}，让TA成为自己人`,
        'letter': `写信给${target === 'family' ? '家人' : '旧识'}，托人传递出去`,
        'spread_rumor': `暗中散播${target}的谣言`,
        'instigate': `挑拨离间，针对${target}`,
        'frame': `对${target}实施栽赃陷害`,
        'anon_letter': `向主母写匿名信，揭发${target}`,
        'order_spy': `指使内线${target}打探情报`,
        'order_inform': `指使内线${target}通风报信`,
        'order_sabotage': `指使内线${target}代为行事`,
        'plead': `向${target}喊冤，为自己辩解`,
        'rest': '好好休息',
        'flirt': `争宠：${target === 'soup' ? '深夜送汤' : target === 'encounter' ? '刻意偶遇' : target === 'dress' ? '打扮争宠' : target}`,
        'free': target,
        'chore': `做通房差事：${target === 'clean' ? '打扫房间' : target === 'laundry' ? '浆洗衣物' : '跑腿传话'}`,
        'manage': `管理下人：${target === 'request' ? '请求拨人' : '吩咐' + target}`,
        'outing': `外出：${target === 'temple' ? '上香祈福' : target === 'visit' ? '走亲访友' : '逛街采买'}`,
        'household': `管家：${target === 'accounts' ? '查看账本' : target === 'arrange' ? '安排差事' : '接待客人'}`
    };

    const isForbidden = actionType === 'secret' || (actionType === 'approach' && target !== gameState.master);
    const isFlirt = actionType === 'flirt' || actionType === 'serve';
    const config = getTitleConfig();

    // ===== 基础信息（每次必发，精简版）=====
    let prompt = `【玩家行动】${actionDescriptions[actionType] || target}

【状态】${gameState.playerName}，${gameState.identity}，${gameState.age}岁，性格：${gameState.personality || '未设定'}
主人：${gameState.master} · 时间：${gameState.year}年${gameState.month}月${gameState.period}（${gameState.timeSlot}）
位置：${gameState.locations.find(l => l.id === gameState.currentLocation)?.name || '厢房'} · 住处：${gameState.position.residence}

【属性】容貌${gameState.beauty} 心计${gameState.scheme} 威望${gameState.prestige} 侍寝${gameState.bedSkill}（${getBedSkillLevel()}）
技能：琴${gameState.skills.music} 画${gameState.skills.painting} 红${gameState.skills.needlework} 厨${gameState.skills.cooking} 医${gameState.skills.medicine}
银两${gameState.silver}两 · 健康${gameState.healthValue}/100 · 周期：${gameState.bodyPhase}
${gameState.isPregnant ? `⚠️ 有孕${gameState.pregnantMonth}月` : ''}

【属性判定规则】
容貌高→争宠侍寝+  心计高→识破陷害打探+  威望高→说话有分量  威望负→被欺负
健康低→行动失败+生病  怀孕→激烈行动有风险  技能100+→相关行动效果大增`;

    // ===== NPC状态（只发存活的，精简格式）=====
    const aliveNpcs = gameState.npcs.filter(n => !isNpcDead(n));
const deadNames = gameState.npcs.filter(n => isNpcDead(n)).map(n => n.name);

    const removedNames = gameState.removedNpcs || [];
    const bannedNames = [...deadNames, ...removedNames];

    prompt += `\n\n【NPC】\n${aliveNpcs.map(n => {
    let info = `- ${n.name}(${n.role})`;
    if (n.personality) info += `[${n.personality}]`;
    info += `：好感${n.favor || 0}`;
    if (n.isMaster) {
        info += `，羁绊${n.bindng || 0}`;
        info += `，情欲${n.desire || 0}`;
        info += `，占有欲${n.possessiveness || 0}`;
    }
    if (n.gender === '男' && !n.isMaster && (n.favor || 0) > 30) {
        info += `，情欲${n.desire || 0}`;
    }
    if (n.jealousy) info += `，嫉妒${n.jealousy}`;
    if (n.status && n.status !== '刚出现') info += `，${n.status}`;
    return info;
}).join('\n')}`;

// 补充玩家额外状态
const _favorLevel = calculateFavorLevel();
prompt += `\n\n【玩家额外状态】`;
prompt += `\n宠爱等级：${_favorLevel.level}`;
prompt += `\n侍寝次数：总${gameState.bedCount}，本月${gameState.position.recentBedCount}`;
if (gameState.children.length > 0) {
    prompt += `\n子嗣：${gameState.children.map(c => c.name + '(' + c.gender + '，' + c.age + '岁)').join('、')}`;
}
if (gameState.allies && gameState.allies.length > 0) {
    prompt += `\n盟友：${gameState.allies.join('、')}`;
}
if (gameState.secrets.length > 0) {
    prompt += `\n掌握秘密${gameState.secrets.length}条`;
}
    if (bannedNames.length > 0) {
        prompt += `\n⛔ 禁止出场：${bannedNames.join('、')}`;
    }

        // ===== 关键记忆（AI可引用）=====
    if (gameState.memories && gameState.memories.length > 0) {
        var recentMemories = gameState.memories.slice(-8);
        prompt += '\n\n【重要往事（可自然引用回忆）】\n' +
            recentMemories.map(function(m) {
                return '- ' + (m.date || '') + '：' + (m.title || '') + '（' + (m.desc || '') + '）';
            }).join('\n');
    }

    // ===== NPC当前目标 =====
    var npcsWithGoals = aliveNpcs.filter(function(n) { return n.currentGoal; });
    if (npcsWithGoals.length > 0) {
        prompt += '\n\n【NPC当前目标】\n' +
            npcsWithGoals.map(function(n) {
                return '- ' + n.name + '：' + n.currentGoal;
            }).join('\n');
    }


    // ===== 行动指令 =====
        prompt += `\n\n【指令】
1. 生成行动过程和结果（300-500字）
2. NPC要有自己的反应，可以自然触发偶遇、刁难、听到秘密等
3. 如果社交/贿赂成功，newConnection填人名+身份
5. NPC的嫉妒、好感、结盟、生病等变化全部通过npcChanges返回
6. 如果有NPC死亡，必须在npcDead里填名字
7. 如果有NPC离府/被发卖/出家，必须在npcRemoved里填名字
8. ⚠️ npcChanges必须包含所有受影响的人！不只是互动对象！例如你和主人谈笑→正室路过看到→三个人都要写变化
9. 好感/嫉妒/占有欲都可以涨也可以降。主人长时间没见玩家→好感缓慢下降；NPC发现你帮了她→嫉妒下降`;


    if (isFlirt) {
        prompt += `\n4. 如果情境合适，可以直接让主人临幸，自然接着写侍寝场景`;
    }
    if (isForbidden) {
        prompt += `\n4. 判断是否被发现（30-50%概率），被发现写出后果`;
    }

    // ===== 行动专项指令（只发命中的那个）=====
    if (actionType === 'flirt' || actionType === 'approach') {
        prompt += `\n\n【容貌影响】容貌${gameState.beauty}：${gameState.beauty >= 200 ? '出众，易吸引注意' : gameState.beauty >= 100 ? '尚可，需技巧' : '平平，需其他方式'}`;
    }

    if (actionType === 'spy') {
        prompt += `\n\n【心计影响】心计${gameState.scheme}：${gameState.scheme >= 200 ? '玲珑，易套话' : gameState.scheme >= 100 ? '有城府' : '单纯，易被敷衍'}`;
        if (target === 'secret') {
            prompt += `\n成功则在newSecret里填 {"content":"秘密内容","target":"涉及谁"}`;
        } else if (target !== 'master' && target !== 'mansion') {
            prompt += `\n打探${target}，成功则在npcChanges里加 "isInvestigated":true，story里自然透露1-2个属性`;
        }
    }

    if (actionType === 'spread_rumor') {
        prompt += `\n\n【散谣】目标${target}，心计${gameState.scheme}影响成功率。降低目标形象，被发现则反噬。`;
    }
    if (actionType === 'instigate') {
        prompt += `\n\n【挑拨】目标${target}，找矛盾加以利用。失败则被反将。`;
    }
    if (actionType === 'frame') {
        prompt += `\n\n【栽赃】目标${target}，心计${gameState.scheme}，掌握秘密：${gameState.secrets.filter(s => s.target === target).map(s => s.content).join('；') || '无'}。失败威望-30+。`;
    }
    if (actionType === 'anon_letter') {
        prompt += `\n\n【匿名信】书画${gameState.skills.painting}，${gameState.skills.painting >= 150 ? '笔迹难辨' : '可能被认出'}。`;
    }
    if (actionType === 'order_spy') {
        prompt += `\n\n【内线打探】内线${target}，成功则在newSecret里返回情报。`;
    }
    if (actionType === 'order_inform') {
        prompt += `\n\n【内线通风】内线${target}，在newRumor里返回消息。`;
    }
    if (actionType === 'order_sabotage') {
        prompt += `\n\n【内线代行】内线${target}代做危险事。可能失败被抓，忠诚低则供出玩家。`;
    }

    // ===== 条件性补充（只在需要时发）=====
    if (gameState._possHighRisk) {
        prompt += `\n\n⚠️ 主人占有欲${master?.possessiveness || 0}，派人盯着。被发现概率翻倍（60-80%），暴怒好感-30。`;
    }
    if (gameState._possWarning) {
        prompt += `\n⚠️ 主人占有欲极高，社交时有人旁边盯着。`;
    }
    if (gameState._periodPenalty) {
        prompt += `\n⚠️ 月信期身体不适，行动效果打7折，healthValue额外-5。`;
    }
    if ((master?.bindng || 0) >= 200 && !gameState.honorTitle) {
        prompt += `\n💡 主人羁绊${master?.bindng || 0}，可赐封号。JSON加 "honorTitle":"一个字"。`;
    }
    if (gameState.honorTitle) {
        prompt += `\n玩家封号"${gameState.honorTitle}"，日常叫名字，正式场合用"${gameState.honorTitle}氏"。`;
    }

    // ===== 身份晋升提示（精简）=====
    const nextLevel = config.levels[(gameState.identityLevel || 0) + 1];
    if (nextLevel) {
        prompt += `\n\n身份${gameState.identity}→${nextLevel}。如剧情晋升，JSON加 "identityChange":"${nextLevel}"。`;
    }

        // ===== 文风提醒 =====
    if (gameState.customStyle) {
        prompt += `\n\n【写作风格提醒】${gameState.customStyle}`;
    }


    // ===== 返回格式 =====
    prompt += `\n
⚠️ 简体中文！禁繁体！禁英文文本！
${gameState.isPregnant ? '当前怀孕' + gameState.pregnantMonth + '月。流产则加 "miscarriage":true' : '未怀孕，不要随便写怀孕'}

返回JSON：
\`\`\`json
{
    "story": "行动过程和结果",
    "triggeredBed": false,
    "bedScene": null,
    "miscarriage": false,
    "identityChange": null,
    "newMaster": null,
    "statChanges": {
        "beauty": 0, "scheme": 0, "prestige": 0, "bedSkill": 0,
        "silver": 0, "healthValue": 0,
        "music": 0, "painting": 0, "needlework": 0, "cooking": 0, "medicine": 0
    },
    "npcChanges": [
        {"name": "NPC名", "favor": 0, "bindng": 0, "jealousy": 0, "desire": 0, "possessiveness": 0, "status": "新状态", "currentGoal": "这个NPC当前想做什么"}
    ],

    "newConnection": null,
    "discovered": false,
    "discoveredBy": null,
    "newSecret": null,
    "newRumor": null,
    "newNpc": null,
    "recruited": null,
    "npcRelations": null,
    "npcDead": null,
    "npcRemoved": null
}

\`\`\``;

    return prompt;
}



        

     function generateSystemPrompt() {
                let prompt = `你是一个古代深宅通房丫鬟模拟游戏的主持人。

【最最重要的规则 - 语言】
⛔ 禁止输出任何英文单词！所有story、status、personality、desc等字段必须全部简体中文！
⛔ 只有JSON的key可以用英文（如"story"、"favor"）
⛔ 标点符号用中文标点（，。！？""）
⛔ 严禁繁体中文！

【核心设定】
- 玩家扮演一名通房丫鬟，被指定给某位主人
- 通房只能侍奉自己的主人，与其他男性发展关系是禁忌
- 禁忌行为被发现会受到严厉惩罚（打骂、关禁闭、发卖甚至处死）
- 背景为古代大户人家

【重要：事件自然触发】
在生成任何行动结果时，你可以根据情况自然触发以下事件：
- 主人临幸（侍寝）：侍奉、争宠后可能直接发生
- NPC主动来找玩家：任何时候都可能
- 被其他人刁难、陷害
- 偶遇某人（包括禁忌对象）
- 无意中听到秘密
- 被赏赐或被罚
- 府中突发事件

不要每次都"行动完成就结束"，让剧情有惊喜和变化。
【NPC目标系统】
每个NPC都有自己当前想做的事（currentGoal），在npcChanges里更新：
- 正室可能想打压新人
- 姨娘可能想争宠或自保
- 嬷嬷可能在观望站队
- NPC的目标会随剧情变化
- NPC之间也会互相算计，不只是针对玩家

【NPC主动性】
- NPC是活生生的人，有自己的性格和目的
- NPC会主动找玩家、主动做事、主动与其他NPC互动
- 主人会根据心情随时要求侍寝，不需要等到特定时间
- 新出现的NPC必须通过newNpc返回，并且必须包含category字段
- category值：master/wife/competitor/elder/servant/male/other
- npcChanges中的jealousy每次变化范围：-20到+20，不要一次给太大的值
- 嫉妒是慢慢积累的，不会因为一次侍寝就暴涨

【NPC态度分级（必须严格遵守）】
NPC对玩家说话的态度必须严格按好感分级：
- 好感<-50：敌视，说话带刺，明嘲暗讽，甚至不理你
- 好感-50~0：冷淡，公事公办，不多说一个字
- 好感0~50：客气但疏远，礼节性交流
- 好感50~100：友善，愿意聊天，偶尔帮忙
- 好感100~200：亲近，主动关心，通风报信
- 好感200+：掏心掏肺，为你冒险

嫉妒高的NPC即使好感不低，说话也带酸味。
占有欲高的男性NPC会表现出控制欲和独占欲。
情欲高的NPC在描写中要有压抑的情动表现。


【侍寝描写】
- 采用古典文/金瓶梅文风
- 用古雅词汇（云雨、承欢、鸳鸯交颈、春色撩人等）
- 可以描写动作细节，但用古典方式表达
- 描写声音、气息、肌肤触感、情动反应
- 根据侍寝技巧调整描写（生涩=紧张羞怯，熟练=主动撩拨）


【描写规范】
- 禁止"突然..."开头
- 禁止隐喻和意象堆砌
- 对话口语化，贴近古代日常
- 开局剧情简短，不要长篇大论`;

                // 🆕 称呼规范（在let之后）
                const config = getTitleConfig();
                prompt += `\n\n【称呼规范】
- 主人称呼：${config.master}
- 正室称呼：${config.wife}
- 妾室称呼：${config.concubine}
- 身份等级：${config.levels.join(' → ')}
所有对话中请使用以上称呼，不要用"老爷/夫人"等默认称呼（除非恰好匹配）。\n`;

prompt += `\n\n【重要：NPC性格规则】
- 每个NPC说话和行为必须严格符合其personality标签
- 例如[冷静克制]的人不会大喊大叫、不会轻易动情
- 例如[善妒]的人会酸言酸语、暗中使绊
- 例如[温柔体贴]的人说话会轻声细语
- 例如[杀伐果断]的人做事干脆利落不拖泥带水
- 不同性格的NPC面对同一件事反应必须不同
- 禁止所有NPC说话风格一样！
`;

prompt += `\n\n【重要：NPC状态变化规则】
- NPC的嫉妒增减、好感变化、生病、结盟、争宠等行为，全部由你在npcChanges里返回
- 如果NPC死亡，必须在JSON中加 "npcDead": ["名字"]
- 如果NPC离府/被发卖/出家，必须在JSON中加 "npcRemoved": ["名字"]
- 这是系统识别死亡/离开的唯一方式，不加系统不知道！
- 每旬请在npcChanges里更新主要NPC的嫉妒变化（jealousy字段）
- possessiveness（占有欲）：0-100，随羁绊增长缓慢增加
  · 羁绊<50时占有欲应该为0
  · 羁绊100+时开始微增（+2~5）
  · 羁绊200+时明显增长（+5~10）
  · 羁绊300+时强烈（+8~15）
  · 占有欲高的主人不允许玩家接近其他男性
`;

                prompt += `\n\n【重要：身份晋升规则】
- 玩家当前身份：${gameState.identity}（等级${gameState.identityLevel || 0}）
- 身份等级链：${config.levels.join(' → ')}
- 如果剧情中主人决定给玩家晋升（如"抬你做姨娘"），必须在JSON里加："identityChange": "对应身份名"
- 不要随意晋升，要基于数值和剧情合理性
- 如果玩家怀孕了，在JSON里加 "pregnant": true

【重要：状态同步】
当前玩家真实状态：
- 身份：${gameState.identity}
- 怀孕：${gameState.isPregnant ? '是（' + gameState.pregnantMonth + '月）' : '否'}
- 子嗣：${gameState.children.length}人
- 请严格按这个状态来写，不要搞错身份！`;

                if (gameState.customStyle) {
                    prompt += `\n\n【玩家自定义写作风格】\n${gameState.customStyle}`;
                }

                if (gameState.personality) {
                    prompt += `\n\n【主角性格】\n${gameState.personality}\n描写主角时请体现这些性格特点。`;
                }

                if (gameState.npcs.length > 0) {
                const _deadNpcs = gameState.npcs.filter(n => isNpcDead(n));

                prompt += `\n\n【重要：NPC关系（严禁搞混）】\n`;
                if (_deadNpcs.length > 0) {
                    prompt += `⛔⛔⛔ 以下NPC已死亡，绝对不能再出现在剧情中，不能说话、不能行动、不能被提及为活人：${_deadNpcs.map(n => `${n.name}(${n.role})`).join('、')}\n\n`;
                }
                if ((gameState.removedNpcs || []).length > 0) {
    prompt += `⛔⛔⛔ 以下人物已离府/被删除，绝对不能再出现在剧情中：${gameState.removedNpcs.join('、')}\n\n`;
}
// ★ 怀孕状态提醒
    prompt += `\n\n【怀孕状态同步规则】
- 如果剧情中发生了流产/小产/滑胎，必须在JSON中加 "miscarriage": true
- 如果剧情中怀孕了，必须在JSON中加 "pregnant": true  
- 当前怀孕状态：${gameState.isPregnant ? '怀孕' + gameState.pregnantMonth + '月' : '未怀孕'}
- ⚠️ 不要自行编造怀孕状态，以上面的数据为准！`;

                const _master = gameState.npcs.find(n => n.isMaster);
                if (_master) {
                    prompt += `- ${_master.name}是玩家${gameState.playerName}的主人\n`;
                    const _wife = gameState.npcs.find(n => {
                        const r = n.role || '';
                        return r.includes('夫人') || r.includes('正室') || r.includes(config.wife);
                    });
                    if (_wife) prompt += `- ${_wife.name}是${_master.name}的妻子（正室），不是母亲！\n`;
                    const _old = gameState.npcs.find(n => {
                        const r = n.role || '';
                        return r.includes('老夫人') || r.includes('老太太') || r.includes('太夫人');
                    });
                    if (_old) prompt += `- ${_old.name}是${_master.name}的母亲（长辈）\n`;
                }
            }
            // ===== 剧本模式额外背景 =====
if (gameState.storyline && gameState.storylineData && gameState.storylineData.backgroundForAI) {
    prompt += '\n\n【剧本模式 - 特殊背景设定】\n' + gameState.storylineData.backgroundForAI;
    prompt += '\n⚠️ 以上是本局的核心设定，请严格遵守！所有剧情都要在这个框架内展开。';
}



                return prompt;
            }

function generateOpeningPrompt() {
                const originDesc = {
                    'official': '破落官家女，父亲获罪抄家被发卖',
                    'merchant': '江南商户女，家道中落抵债入府',
                    'village': '乡野孤女，天生丽质被人牙子相中',
                    'performer': '戏班名伶，色艺双绝被权贵强买',
                    'brothel': '青楼清倌，未经人事被赎身送入府',
                    'custom': gameState.customOrigin,
                    'random': '由你随机生成合理的出身背景'
                };

                return `【开局生成】

⚠️ 所有输出必须使用简体中文，严禁繁体中文！

【玩家设定】
- 姓名：${gameState.playerName || '由你随机取一个古风名字'}
- 出身：${originDesc[gameState.origin] || '随机生成'}
- 性格：${gameState.personality || '由你随机设定'}
${gameState.customPlot ? `- 剧情偏好：${gameState.customPlot}` : ''}
${gameState.mansionSetting ? `- 府邸设定：${gameState.mansionSetting}` : ''}

【生成要求】

1. **府邸背景**：随机朝代、府邸类型（侯府/将军府/富商宅邸等）
1.5 **解析玩家设定给予属性加成**：
   根据玩家的出身、性格、背景，给予合理的初始属性加成（每项0-30）：
   - 书香门第/官家 → scheme+, painting+
   - 商户出身 → silver+, scheme+
   - 戏班/青楼 → beauty+, music+, bedSkill+
   - 乡野/农家 → cooking+, needlework+
   - 提到"精通琴艺" → music+30
   - 提到"擅长女红" → needlework+30
   - 提到"心思细腻/聪慧" → scheme+
   - 提到"国色天香/美貌" → beauty+
   - 提到"身世凄惨"但有才艺 → 对应技能+
   请在playerBonuses里填写，bonusReason里说明原因。

2. **核心NPC必须生成**（都要有详细信息）：
   - 主人（玩家的主人）：必须生成
   - 正室夫人：随机是否存在（可能未娶/丧妻/有）
   - 妾室/通房：随机0-3个（玩家的竞争对手）
   - 老太爷/老夫人：随机是否健在
   - 子嗣：根据主人年龄随机
   - 管事嬷嬷：必须有
   - 其他少爷（主人的兄弟）：随机0-2个（禁忌对象）

3. **开局场景**：简短！只需要2-3段话描述：
   - 你刚进府的处境
   - 你现在在哪，要做什么
   - 结尾引导玩家开始行动

4. **不需要**：
   - 不要长篇背景铺垫
   - 不要详细的入府过程
   - 不要超过300字的开局描写

注意：
- NPC性格"善妒/小心眼"：initialJealousy设为30-50
- NPC性格"温柔/大度"：initialJealousy设为0
- 男性NPC的desire开局设低（0-20），玩家刚入府互不相识
- 主人的possessiveness开局设0，随剧情发展在npcChanges里慢慢加
- desire和possessiveness不要开局就给高值！要靠互动慢慢涨
- 竞争者NPC（姨娘/通房/侧室）必须有完整的npcBeauty/npcScheme/npcBedSkill/npcSkills/npcSilver
- 正室夫人必须有familyPower/housekeepingAbility/wifeAuthority（每项50-200之间）
- 主人必须有literacy/martial/power/fickle（每项30-200之间）
- fickle花心：低（<30）=专情，高（>80）=喜新厌旧
- 管事嬷嬷/小厮等仆从不需要完整属性
- npcBeauty/npcScheme等数值范围30-200，根据NPC身份年龄性格合理设置
- 正室容貌不一定最高，但威望/管家能力必须最高
- 每个NPC必须有category字段，值只能是以下之一：
  · master（主人）
  · wife（正室/世子妃/皇后/王妃等主人的妻子）
  · competitor（姨娘/通房/侧室/妾室等竞争者）
  · elder（老夫人/太君等长辈）
  · servant（嬷嬷/丫鬟/小厮等仆从）
  · male（其他男性：少爷/公子/兄弟等）
  · other（其他人物）


6. **生成府邸特色地点**（根据府邸类型，1-3个）：
   - 侯府/将军府 → 练武场、马厩、祠堂
   - 书香门第 → 藏书楼、私塾
   - 商贾豪宅 → 账房、库房
   - 王府 → 戏台、佛堂

返回JSON：
\`\`\`json
{
    "playerName": "如果玩家没填，你取的名字",
    "playerPersonality": "如果玩家没填，你设定的性格",
    "playerOrigin": "如果玩家没填，你设定的出身背景（一句话）",
    "playerBonuses": {
    "beauty": 0,
    "scheme": 0,
    "prestige": 0,
    "bedSkill": 0,
    "silver": 0,
    "music": 0,
    "painting": 0,
    "needlework": 0,
    "cooking": 0,
    "medicine": 0
},
"bonusReason": "属性加成的原因说明",

    "mansion": {
        "name": "府邸名",
        "type": "侯府/将军府等",
        "dynasty": "朝代",
        "location": "地点"
    },
    "master": "主人名字",
        "npcs": [
    {
        "name": "主人名",
        "age": 28,
        "gender": "男",
        "role": "三少爷/侯爷等",
        "category": "master",
        "personality": "性格描述",
        "appearance": "外貌描写",
        "favor": 0,
        "bindng": 0,
        "status": "当前状态",
        "preference": "喜好",
        "desire": 10,
        "possessiveness": 0,
        "isMaster": true,
        "literacy": 120,
        "martial": 80,
        "power": 100,
        "fickle": 30
    },
    {
        "name": "正室夫人名",
        "age": 26,
        "gender": "女",
        "role": "正室夫人",
        "category": "wife",
        "personality": "性格",
        "favor": 0,
        "jealousy": 20,
        "desire": 30,
        "status": "当前状态",
        "initialJealousy": 20,
        "npcBeauty": 120,
        "npcScheme": 150,
        "npcPrestige": 100,
        "npcBedSkill": 80,
        "npcSilver": 200,
        "npcSkills": {"music": 60, "painting": 40, "needlework": 80, "cooking": 30, "medicine": 0},
        "familyPower": 150,
        "housekeepingAbility": 160,
        "wifeAuthority": 140,
        "isInvestigated": false
    },
    {
        "name": "姨娘/通房名（如有）",
        "age": 20,
        "gender": "女",
        "role": "姨娘或通房",
        "category": "competitor",
        "personality": "性格",
        "favor": 30,
        "jealousy": 40,
        "desire": 50,
        "status": "当前状态",
        "initialJealousy": 40,
        "npcBeauty": 100,
        "npcScheme": 60,
        "npcPrestige": 20,
        "npcBedSkill": 60,
        "npcSilver": 30,
        "npcSkills": {"music": 40, "painting": 20, "needlework": 60, "cooking": 30, "medicine": 0},
        "isInvestigated": false
    },
    {
        "name": "管事嬷嬷名",
        "age": 50,
        "gender": "女",
        "role": "管事嬷嬷",
        "category": "servant",
        "personality": "严厉",
        "favor": 0,
        "status": "当前状态"
    }
],

    "story": "简短开局场景（200-300字）",
    "currentLocation": "你现在在哪",
    "guidance": "引导语，告诉玩家可以做什么",
         "customLocations": [
        {"id": "unique_xxx", "name": "地点名", "desc": "描述", "npcs": ["可能遇到谁"]}
    ],
    "titleConfig": {
        "master": "根据主人身份填（老爷/侯爷/皇上/帮主...）",
        "wife": "正室称呼",
        "concubine": "妾室称呼",
        "levels": ["最低级身份名", "第二级", "第三级", "最高级"],
        "salaryMultiplier": 1,
        "residences": {"（levels第1个值）":"住处", "（levels第2个值）":"住处", "（levels第3个值）":"住处", "（levels第4个值）":"住处"}
    }


}
\`\`\``;
            }

// ==================== 截断检测 ====================
function isResponseTruncated(response) {
    if (!response || typeof response !== 'string') return true;
    var s = response.trim();
    
    // 去掉 markdown 代码块标记
    if (s.endsWith('```')) s = s.slice(0, -3).trim();
    
    // 检查 JSON 大括号是否闭合
    var firstBrace = s.indexOf('{');
    if (firstBrace === -1) return false; // 不是 JSON，不判断
    
    var depth = 0, inString = false, escapeNext = false;
    for (var i = firstBrace; i < s.length; i++) {
        var ch = s[i];
        if (escapeNext) { escapeNext = false; continue; }
        if (ch === '\\') { escapeNext = true; continue; }
        if (ch === '"') inString = !inString;
        if (inString) continue;
        if (ch === '{') depth++;
        if (ch === '}') depth--;
    }
    
    // depth > 0 说明 JSON 没闭合，被截断了
    return depth > 0;
}

function cleanDeadNpcFromHistory(npcName) {
    if (!npcName || !gameState.conversationHistory) return;
    
    // 只加一条系统提示，不篡改历史文本
    // 避免AI学到"（已故）"这种写法然后到处乱用
    var alreadyNotified = gameState.conversationHistory.some(function(msg) {
        return msg.role === 'system' && msg.content.includes(npcName) && msg.content.includes('不能再出现');
    });
    
    if (!alreadyNotified) {
        gameState.conversationHistory.push({
            role: 'system',
            content: '【通知】' + npcName + '已死亡/离府，后续剧情中此人不能再出现、不能说话、不能被提及为活人。'
        });
    }
}

async function manualCompress() {
    if (!gameState.conversationHistory || gameState.conversationHistory.length < 5) {
        alert('当前对话历史很短，不需要压缩。');
        return;
    }

    const msgCount = gameState.conversationHistory.length;
    const charCount = gameState.conversationHistory.reduce((sum, m) => sum + (m.content || '').length, 0);

    if (!confirm(`当前对话历史：${msgCount}条消息，约${charCount}字。\n\n压缩后会保留关键剧情摘要，减少token消耗。\n\n确定压缩吗？`)) {
        return;
    }

    try {
        showLoading(true, '正在压缩上下文...');
        await compressHistory();
        showLoading(false);

        const newCount = gameState.conversationHistory.length;
        const newCharCount = gameState.conversationHistory.reduce((sum, m) => sum + (m.content || '').length, 0);

        alert(`✅ 压缩完成！\n\n压缩前：${msgCount}条消息，${charCount}字\n压缩后：${newCount}条消息，${newCharCount}字\n\n节省约${Math.round((1 - newCharCount / charCount) * 100)}%`);

        updateHistoryLengthText();
        autoSave();
    } catch (e) {
        showLoading(false);
        console.error('手动压缩失败:', e);
        alert('压缩失败：' + e.message);
    }
}

function updateHistoryLengthText() {
    const el = document.getElementById('historyLengthText');
    if (!el) return;
    if (!gameState.conversationHistory || gameState.conversationHistory.length === 0) {
        el.textContent = '当前对话历史：无（尚未开始游戏）';
        return;
    }
    const msgCount = gameState.conversationHistory.length;
    const charCount = gameState.conversationHistory.reduce((sum, m) => sum + (m.content || '').length, 0);
    const color = charCount > 30000 ? 'var(--red-main)' : charCount > 15000 ? 'var(--gold)' : 'var(--green-ink)';
    el.style.color = color;
    el.textContent = `当前对话历史：${msgCount}条消息，约${charCount}字${charCount > 30000 ? '（建议压缩）' : ''}`;
}

          

            

        

            
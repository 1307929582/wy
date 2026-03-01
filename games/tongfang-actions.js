// ========================================
// 📁 tongfang-actions.js
// 📌 通房丫鬟模拟器 - 行动/互动/开局系统
// ========================================

async function generateOpening() {
                const systemPrompt = generateSystemPrompt();
                const openingPrompt = generateOpeningPrompt();

                gameState.conversationHistory = [
                    { role: 'system', content: systemPrompt }
                ];

                // 开始流式显示
                GameStreaming.startStreaming(false);

                try {
                    const response = await callAIStreaming(openingPrompt);
                    const data = parseAIResponse(response);

                    if (data) {
                        if (!gameState.playerName && data.playerName) {
                            gameState.playerName = data.playerName;
                        }
                        if (!gameState.personality && data.playerPersonality) {
                            gameState.personality = data.playerPersonality;
                        }

                        if (data.mansion) gameState.mansion = data.mansion;
                        if (data.master) gameState.master = data.master;
                
                        if (data.npcs) {
                            gameState.npcs = data.npcs;
                            // 限制开局初始值，避免一开局就极端
                            const masterNpc = gameState.npcs.find(n => n.isMaster);
                            if (masterNpc) {
                                masterNpc.desire = Math.min(masterNpc.desire || 50, 40);
                                masterNpc.possessiveness = Math.min(masterNpc.possessiveness || 30, 35);
                            }
                        };

                        // 初始化主人的favorMap
                        initMasterFavorMap();

                        if (data.customLocations && data.customLocations.length > 0) {
                            gameState.locations = [
                                ...gameState.locations,
                                ...data.customLocations
                            ];
                        }
                        if (data.titleConfig) {
                            gameState.titleConfig = data.titleConfig;
                        }
                        if (gameState.titleConfig) {
                            const oldLevel = gameState.identityLevel || 0;
                            const newLevels = gameState.titleConfig.levels;
                            if (newLevels && newLevels[oldLevel]) {
                                gameState.identity = newLevels[oldLevel];
                                addRumor(`你的称谓变更为「${gameState.identity}」`);
                            }
                        }

                        if (data.playerBonuses) {
                            applyPlayerBonuses(data.playerBonuses);
                        }

                        let storyHtml = data.story || '';

                        if (data.playerBonuses && data.bonusReason) {
                            const bonusTexts = [];
                            if (data.playerBonuses.beauty) bonusTexts.push(`容貌+${data.playerBonuses.beauty}`);
                            if (data.playerBonuses.scheme) bonusTexts.push(`心计+${data.playerBonuses.scheme}`);
                            if (data.playerBonuses.silver) bonusTexts.push(`银两+${data.playerBonuses.silver}`);
                            if (data.playerBonuses.music) bonusTexts.push(`琴艺+${data.playerBonuses.music}`);
                            if (data.playerBonuses.painting) bonusTexts.push(`书画+${data.playerBonuses.painting}`);
                            if (data.playerBonuses.needlework) bonusTexts.push(`女红+${data.playerBonuses.needlework}`);
                            if (data.playerBonuses.cooking) bonusTexts.push(`厨艺+${data.playerBonuses.cooking}`);
                            if (data.playerBonuses.medicine) bonusTexts.push(`医术+${data.playerBonuses.medicine}`);
                            if (data.playerBonuses.bedSkill) bonusTexts.push(`侍寝技巧+${data.playerBonuses.bedSkill}`);

                            if (bonusTexts.length > 0) {
                                storyHtml += `
        <div style="background:var(--gold-light);border:1px solid var(--gold);border-radius:8px;padding:10px 12px;margin:12px 0;">
            <div style="font-size:12px;color:var(--gold);margin-bottom:6px;">📜 出身加成</div>
            <div style="font-size:13px;color:var(--text-main);">${data.bonusReason}</div>
            <div style="font-size:12px;color:var(--green-ink);margin-top:6px;">${bonusTexts.join('、')}</div>
        </div>
    `;
                            }
                        }

                        if (data.guidance) {
                            storyHtml += `
    <div class="guide-box">
        <div class="guide-title">💡 接下来...</div>
        <ul>
            <li>${data.guidance}</li>
            <li>点击下方【今日行动】开始探索</li>
            <li>可以先去【关系】面板看看府中有谁</li>
        </ul>
    </div>
`;
                        }

                        GenerationControl.hide();
                        displayStory(storyHtml);
                    } else {
                        GenerationControl.hide();
                        displayStory(response);
                    }

                    gameState.conversationHistory.push({
                        role: 'assistant',
                        content: response
                    });

                } catch (error) {
                    if (error.message === 'USER_CANCELLED') return;
                    console.error('开局生成失败:', error);
                    GenerationControl.showError('生成失败，请检查API设置');
                }
            }

// ==================== 开局 ====================
async function startGame() {
    if (gameState.storyline && _selectedStoryline) {
        confirmStartStoryline();
        return;
    }
    const status = GameAPI.checkCanPlay();
    if (!status.canPlay) {
        if (confirm('还没有配置API或羽翎，是否前往首页设置？')) {
            window.location.href = '../index.html#settings';
        }
        return;
    }

    gameState.playerName     = document.getElementById('playerNameInput').value.trim();
    gameState.origin         = gameState.origin || 'random';
    gameState.customOrigin   = document.getElementById('customOriginText')?.value || '';
    gameState.customPlot     = document.getElementById('customPlotInput')?.value || '';
    gameState.customStyle    = document.getElementById('customStyleInput')?.value || '';
    gameState.personality    = document.getElementById('personalityInput')?.value || '';
    gameState.mansionSetting = document.getElementById('mansionSettingInput')?.value || '';

    if (gameState.origin && gameState.origin !== 'random' && gameState.origin !== 'custom') {
        applyOriginBonus();
    }

    showPage('gamePage');
    await generateOpening();
    generateMonthlyTask().catch(e => console.error('任务生成失败:', e));
    autoSave();
    updateAllDisplays();

}

function applyOriginBonus() {
    switch (gameState.origin) {
        case 'official':  gameState.scheme   += 20; break;
        case 'merchant':  gameState.silver   += 30; break;
        case 'village':   gameState.beauty   += 30; break;
        case 'performer': gameState.beauty   += 10; gameState.scheme += 10; break;
        case 'brothel':   gameState.bedSkill += 20; break;
    }
}

function selectOrigin(element, origin) {
    document.querySelectorAll('.origin-card').forEach(card => card.classList.remove('selected'));
    element.classList.add('selected');
    gameState.origin = origin;
    const customInput = document.getElementById('customOriginInput');
    customInput.classList.toggle('show', origin === 'custom');
}

async function generateRandomSetting(type) {
    const status = GameAPI.checkCanPlay();
    if (!status.canPlay) { alert('请先配置API或羽翎'); return; }
    showLoading(true, '正在生成...');

    let prompt = '', targetId = '';
    if (type === 'origin') {
        prompt = '请随机生成一个古代女子的凄惨或离奇身世背景（50字以内）。直接输出内容。';
        targetId = 'customOriginText';
        selectOrigin(document.querySelector('.origin-card:last-child'), 'custom');
    } else if (type === 'mansion') {
        prompt = '请随机生成一个古代宅斗游戏的府邸背景设定（80字以内），包括朝代、府邸类型、主人信息。直接输出内容。';
        targetId = 'mansionSettingInput';
    } else if (type === 'plot') {
        prompt = '请随机推荐一个古代宅斗剧情方向（50字以内），包括剧情类型、主要冲突。直接输出内容。';
        targetId = 'customPlotInput';
    }

    try {
        const result = await callAI(prompt);
        const el = document.getElementById(targetId);
        if (el) el.value = result.trim();
    } catch (e) { console.error(e); alert('生成失败'); }
    showLoading(false);
}

function clearSetting(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.value = '';
}

async function generateAllRandom() {
    const status = GameAPI.checkCanPlay();
    if (!status.canPlay) { alert('请先配置API或羽翎'); return; }
    if (!confirm('将自动生成所有设定，已填写的内容会被覆盖，确定吗？')) return;

    showLoading(true, '正在生成设定...');
    try {
        const mansionResult = await callAI('请随机生成一个古代宅斗游戏的府邸背景设定（80字以内），包括朝代、府邸类型、主人信息、府中情况。直接输出，不要解释。');
        document.getElementById('mansionSettingInput').value = mansionResult.trim();
        const plotResult = await callAI('请随机推荐一个古代宅斗剧情方向（50字以内），包括剧情类型、男主类型、主要冲突。直接输出，不要解释。');
        document.getElementById('customPlotInput').value = plotResult.trim();
    } catch (error) { console.error('生成失败:', error); alert('生成失败，请检查API设置'); }
    showLoading(false);
}

// ==================== 行动弹窗 ====================
function openActionModal(actionType) {
    if (gameState.actionPoints <= 0) { alert('行动点已用完，请结束本旬'); return; }

    const master = gameState.npcs.find(n => n.isMaster);
    const poss = master ? (master.possessiveness || 0) : 0;

    if (poss >= 70) {
        const restrictedActions = ['secret', 'approach'];
        if (restrictedActions.includes(actionType)) {
            const otherMen = gameState.npcs.filter(n => n.gender === '男' && !n.isMaster);
            if (otherMen.length > 0) {
                const override = confirm(
                    master.name + '占有欲极强（' + getPossessivenessName(poss) + '）\n\n' +
                    '他不允许你和其他男人走近。\n' +
                    (poss >= 90 ? '他派了人盯着你，被发现的概率翻倍！' : '被发现后果会很严重。') +
                    '\n\n确定要冒险吗？'
                );
                if (!override) return;
                gameState._possHighRisk = true;
            }
        }
        if (actionType === 'social' && poss >= 85) gameState._possWarning = true;
    }

    const actionInfo = {
        'serve':     { title:'侍奉',  icon:'tea' },
        'social':    { title:'社交',  icon:'fan' },
        'study':     { title:'学习',  icon:'book' },
        'approach':  { title:'接近',  icon:'approach' },
        'spy':       { title:'打探',  icon:'eye' },
        'secret':    { title:'私会',  icon:'secret' },
        'rest':      { title:'休息',  icon:'rest' },
        'flirt':     { title:'争宠',  icon:'heart' },
        'shop':      { title:'采买',  icon:'shop' },
        'free':      { title:'自由',  icon:'free' },
        'chore':     { title:'做活',  icon:'tea' },
        'manage':    { title:'管人',  icon:'person' },
        'outing':    { title:'外出',  icon:'location' },
        'household': { title:'管家',  icon:'book' },
        'letter':    { title:'写信',  icon:'book' },
        'contest':   { title:'比试',  icon:'fan' }
    };

    const info = actionInfo[actionType] || { title: actionType, icon: 'free' };
    document.getElementById('actionModalTitle').innerHTML =
        '<svg><use href="#icon-' + info.icon + '"/></svg>' + info.title;
    document.getElementById('actionModalContent').innerHTML = generateActionContent(actionType);
    openModal('actionModal');
}

// ==================== 行动内容生成 ====================
function generateActionContent(actionType) {
    let html = '';
    switch (actionType) {
        case 'serve': {
            const master = gameState.npcs.find(n => n.name === gameState.master);
                        const config = getTitleConfig();
            // ★ 动态查找当前主人的正室（支持换府）
            const madame = gameState.npcs.find(function(n) {
                if (!n || n.isMaster) return false;
                var r = n.role || '';
                // 排除"前夫人"、"故夫人"
                if (r.includes('前') || r.includes('故')) return false;
                return r.includes('夫人') || r.includes('正室') || 
                       r.includes('皇后') || r.includes('正妃') ||
                       r.includes(config.wife);
            });
            const oldLady = gameState.npcs.find(function(n) {
                var r = n.role || '';
                return r.includes('老夫人') || r.includes('老太太') || 
                       r.includes('太后') || r.includes('太妃');
            });

            if (!master) { html = '<p style="color:var(--text-light);text-align:center;padding:20px;">尚未指定主人</p>'; break; }

            html += '<div class="action-option" onclick="executeAction(\'serve\',\'' + master.name + '\')">' +
                '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>侍奉' + master.name + '</div>' +
                '<div class="action-option-desc">' + (master.status || '等待侍奉') + '</div></div>';

            if (madame) {
                html += '<div class="action-option" onclick="executeAction(\'greeting\',\'' + madame.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-person"/></svg>给' + madame.name + '请安</div>' +
                    '<div class="action-option-desc">晨间请安是规矩 ' + (gameState.dailyGreeting ? '（今日已请安）' : '') + '</div></div>';
            }
            if (oldLady) {
                html += '<div class="action-option" onclick="executeAction(\'greeting\',\'' + oldLady.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-person"/></svg>给' + oldLady.name + '请安</div>' +
                    '<div class="action-option-desc">向长辈请安</div></div>';
            }

            if (gameState.skills.cooking >= 50) {
                html += '<div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">亲手烹饪</div>';
                [master, madame].filter(Boolean).forEach(function(npc) {
                    html += '<div class="action-option" onclick="executeAction(\'cook_gift\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>亲手做羹汤送' + npc.name + '</div>' +
                        '<div class="action-option-desc">厨艺' + gameState.skills.cooking + '</div></div>';
                });
            }

            const hasGrievance = gameState.npcs.some(n => (n.jealousy || 0) >= 100 && n.gender === '女');
            const hasBadRumor = gameState.rumors.some(r => r.includes('冤枉') || r.includes('栽赃'));
            if (hasGrievance || hasBadRumor) {
                html += '<div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">申诉</div>';
                if (hasBadRumor) {
                    html += '<div class="action-option" onclick="executeAction(\'plead\',\'' + master.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-book"/></svg>向' + master.name + '喊冤</div>' +
                        '<div class="action-option-desc">为自己辩解，请求主人明察</div></div>';
                }
                if (hasGrievance) {
                    const jealousOne = gameState.npcs.find(n => (n.jealousy || 0) >= 100 && n.gender === '女');
                    if (jealousOne) {
                        html += '<div class="action-option danger" onclick="executeAction(\'accuse\',\'' + jealousOne.name + '\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-warning"/></svg>告' + jealousOne.name + '的状</div>' +
                            '<div class="action-option-desc">向主人揭发TA的行为</div>' +
                            '<div class="action-option-risk">需要证据，否则可能反噬</div></div>';
                    }
                }
            }
            break;
        }

        case 'social': {
            if (gameState.npcs.length === 0) { html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可社交的对象</p>'; break; }

            html += '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">普通交谈</div>';
            gameState.npcs.forEach(function(npc) {
                html += '<div class="action-option" onclick="executeAction(\'social\',\'' + npc.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-person"/></svg>与' + npc.name + '交谈</div>' +
                    '<div class="action-option-desc">' + npc.role + '</div></div>';
            });

            if (gameState.silver >= 10) {
                html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">送礼（消耗银两）</div>';
                gameState.npcs.forEach(function(npc) {
                    html += '<div class="action-option" onclick="executeAction(\'gift\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-gift"/></svg>送礼给' + npc.name + '</div>' +
                        '<div class="action-option-desc">' + npc.role + '</div>' +
                        '<div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗10两，大幅提升好感</div></div>';
                });
            }

            var servants = gameState.npcs.filter(function(n) {
                var r = n.role || '';
                return r.includes('嬷嬷') || r.includes('丫鬟') || r.includes('小厮') || r.includes('婆子');
            });
            if (gameState.silver >= 20 && servants.length > 0) {
                html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">贿赂（消耗银两）</div>';
                servants.forEach(function(npc) {
                    html += '<div class="action-option" onclick="executeAction(\'bribe\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-silver"/></svg>贿赂' + npc.name + '</div>' +
                        '<div class="action-option-desc">让TA帮你办事、通风报信</div>' +
                        '<div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗20两，获得人脉</div></div>';
                });
            }

            var recruitableNpcs = gameState.npcs.filter(function(n) {
                return (n.favor || 0) >= 100 && !n.isMaster && !(gameState.recruitedNpcs || []).includes(n.name);
            });
            if (recruitableNpcs.length > 0) {
                html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">拉拢（好感≥100）</div>';
                recruitableNpcs.forEach(function(npc) {
                    html += '<div class="action-option" onclick="executeAction(\'recruit\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-connection"/></svg>拉拢' + npc.name + '</div>' +
                        '<div class="action-option-desc">' + npc.role + ' · 好感' + npc.favor + '</div>' +
                        '<div style="font-size:11px;color:var(--green-ink);margin-top:4px;">让TA成为你的人</div></div>';
                });
            }

            var allianceCandidates = gameState.npcs.filter(function(n) {
                return n.gender === '女' && !n.isMaster && (n.favor || 0) >= 80 &&
                    (n.jealousy || 0) < 100 && !(gameState.allies || []).includes(n.name);
            });
            if (allianceCandidates.length > 0 && (gameState.allies || []).length < 1) {
                html += '<div style="font-size:12px;color:#9C27B0;margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed #9C27B0;">结盟</div>';
                allianceCandidates.forEach(function(npc) {
                    html += '<div class="action-option" onclick="proposeAlliance(\'' + npc.name + '\')" style="border-color:#9C27B0;">' +
                        '<div class="action-option-title" style="color:#9C27B0;"><svg><use href="#icon-connection"/></svg>向' + npc.name + '提议结盟</div>' +
                        '<div class="action-option-desc">' + npc.role + ' · 好感' + npc.favor + '</div></div>';
                });
            }

            if ((gameState.allies || []).length > 0) {
                html += '<div style="font-size:12px;color:#9C27B0;margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed #9C27B0;">当前盟友</div>';
                gameState.allies.forEach(function(name) {
                    var npc = gameState.npcs.find(function(n) { return n.name === name; });
                    if (!npc) return;
                    var stability = 100 - Math.max(0, (npc.jealousy || 0) - 50);
                    html += '<div style="padding:10px;background:rgba(156,39,176,0.05);border:1px solid rgba(156,39,176,0.2);border-radius:8px;margin-bottom:8px;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                        '<span style="font-size:13px;color:var(--text-main);">🤝 ' + name + '（' + npc.role + '）</span>' +
                        '<span style="font-size:11px;color:' + (stability > 60 ? 'var(--green-ink)' : 'var(--red-main)') + ';">稳固度' + stability + '%</span></div>' +
                        '<div style="height:4px;background:rgba(156,39,176,0.1);border-radius:2px;margin-top:6px;">' +
                        '<div style="height:100%;width:' + stability + '%;background:#9C27B0;border-radius:2px;"></div></div>' +
                        ((npc.jealousy || 0) >= 100 ? '<div style="font-size:10px;color:var(--red-main);margin-top:4px;">嫉妒过高，联盟即将破裂！</div>' : '') +
                        '</div>';
                });
            }

            if ((gameState.recruitedNpcs || []).length > 0) {
                html += '<div style="font-size:12px;color:var(--green-ink);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed var(--green-ink);">指使内线</div>';
                gameState.recruitedNpcs.forEach(function(name) {
                    var npc = gameState.npcs.find(function(n) { return n.name === name; });
                    if (!npc) return;
                    html += '<div class="action-option" onclick="executeAction(\'order_spy\',\'' + name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-eye"/></svg>让' + name + '打探消息</div></div>';
                    html += '<div class="action-option" onclick="executeAction(\'order_inform\',\'' + name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-rumor"/></svg>让' + name + '通风报信</div></div>';
                    if (gameState.npcs.filter(function(n) { return n.gender === '女' && !n.isMaster && n.name !== name; }).length > 0 && gameState.scheme >= 100) {
                        html += '<div class="action-option danger" onclick="executeAction(\'order_sabotage\',\'' + name + '\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-secret"/></svg>让' + name + '代为行事</div>' +
                            '<div class="action-option-risk">内线忠诚度会下降</div></div>';
                    }
                });
            }

            html += '<div style="font-size:12px;color:var(--red-main);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed var(--red-main);">暗中手段</div>';
            if (gameState.scheme >= 60) {
                var femaleRivals = gameState.npcs.filter(function(n) {
                    return n.gender === '女' && !n.isMaster && (n.jealousy || 0) > 0;
                });
                femaleRivals.forEach(function(npc) {
                    html += '<div class="action-option danger" onclick="executeAction(\'spread_rumor\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-rumor"/></svg>散播' + npc.name + '的谣言</div>' +
                        '<div class="action-option-desc">暗中败坏她的名声</div>' +
                        '<div class="action-option-risk">需心计≥60，被发现会反噬</div></div>';
                });
            }
            if (gameState.scheme >= 120) {
                gameState.npcs.filter(function(n) { return n.gender === '女' && !n.isMaster; }).forEach(function(npc) {
                    html += '<div class="action-option danger" onclick="executeAction(\'instigate\',\'' + npc.name + '\')">' +
                        '<div class="action-option-title"><svg><use href="#icon-secret"/></svg>挑拨' + npc.name + '</div>' +
                        '<div class="action-option-desc">让她和别人反目</div>' +
                        '<div class="action-option-risk">需心计≥120</div></div>';
                });
            }
            if (gameState.scheme >= 150 && gameState.secrets.length > 0) {
                html += '<div class="action-option danger" onclick="executeAction(\'frame\',\'target\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-warning"/></svg>栽赃陷害</div>' +
                    '<div class="action-option-desc">需要心计≥150+掌握秘密</div>' +
                    '<div class="action-option-risk">极高风险</div></div>';
            }
            if (gameState.skills.painting >= 80 && gameState.secrets.length > 0) {
                html += '<div class="action-option danger" onclick="executeAction(\'anon_letter\',\'wife\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-book"/></svg>送匿名信给主母</div>' +
                    '<div class="action-option-desc">需书画≥80</div></div>';
            }
            break;
        }

        case 'study': {
            html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">基础属性</div>';
            [
                { key: 'beauty',  skillKey: 'beauty',   name: '妆容打扮', icon: 'flower', desc: '提升容貌' },
                { key: 'scheme',  skillKey: 'scheme',   name: '察言观色', icon: 'eye',    desc: '提升心计' },
                { key: 'bed',     skillKey: 'bedSkill', name: '闺房之术', icon: 'heart',  desc: '提升侍寝技巧' },
            ].forEach(function(item) {
                var info = getSkillLevel(item.skillKey);
                var t = hasTeacher(item.skillKey);
                html += '<div class="action-option" onclick="executeAction(\'study\',\'' + item.key + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-' + item.icon + '"/></svg>' + item.name + '</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">' +
                    '<span style="font-size:12px;color:var(--text-light);">' + item.desc + '</span>' +
                    '<span style="font-size:11px;color:var(--red-main);">' + info.level.name + '（' + info.value + '）</span></div>' +
                    '<div style="height:4px;background:rgba(47,79,79,0.1);border-radius:2px;margin-top:6px;overflow:hidden;">' +
                    '<div style="height:100%;width:' + info.progress + '%;background:var(--green-ink);border-radius:2px;"></div></div>' +
                    '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-light);margin-top:3px;">' +
                    '<span>每次约+' + info.config.expPerAction + (t ? '（有加成x1.5）' : '') + '</span>' +
                    (info.nextLevel ? '<span>→ ' + info.nextLevel.name + '</span>' : '<span style="color:var(--gold);">MAX</span>') +
                    '</div></div>';
            });

            html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">才艺技能</div>';
            [
                { key: 'music',       icon: 'fan',  name: '研习琴艺' },
                { key: 'painting',    icon: 'book', name: '练习书画' },
                { key: 'needlework',  icon: 'gift', name: '钻研女红' },
                { key: 'cooking',     icon: 'tea',  name: '学习厨艺' },
                { key: 'medicine',    icon: 'rest', name: '研读医书' },
            ].forEach(function(item) {
                var info = getSkillLevel(item.key);
                var t = hasTeacher(item.key);
                html += '<div class="action-option" onclick="executeAction(\'study\',\'' + item.key + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-' + item.icon + '"/></svg>' + item.name + '</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">' +
                    '<span style="font-size:12px;color:var(--text-light);">' +
                    (info.nextLevel ? info.nextLevel.name + '（差' + (info.nextLevel.threshold - info.value) + '点）' : '已达最高') +
                    '</span><span style="font-size:11px;color:var(--red-main);">' + info.level.name + '（' + info.value + '）</span></div>' +
                    '<div style="height:4px;background:rgba(47,79,79,0.1);border-radius:2px;margin-top:6px;overflow:hidden;">' +
                    '<div style="height:100%;width:' + (info.value / 5) + '%;background:var(--green-ink);border-radius:2px;"></div></div>' +
                    '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-light);margin-top:3px;">' +
                    '<span>每次约+' + info.config.expPerAction + (t ? '（师傅x1.5）' : '') + '</span>' +
                    (info.nextLevel ? '<span>→ ' + info.nextLevel.name + '（差' + (info.nextLevel.threshold - info.value) + '）</span>' : '<span style="color:var(--gold);">MAX</span>') +
                    '</div></div>';
            });

            html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">技能制品</div>';
            if ((gameState.skills.needlework || 0) >= 150) {
                html += '<div class="action-option" onclick="craftItem(\'needlework\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-gift"/></svg>制作香囊荷包</div>' +
                    '<div class="action-option-desc">用女红技能制作，可送人+好感</div></div>';
            }
            if ((gameState.skills.cooking || 0) >= 150) {
                html += '<div class="action-option" onclick="craftItem(\'cooking\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>做精致糕点</div>' +
                    '<div class="action-option-desc">用厨艺制作，可送人+好感</div></div>';
            }
            if ((gameState.skills.painting || 0) >= 150) {
                html += '<div class="action-option" onclick="craftItem(\'painting\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-book"/></svg>画一幅画</div>' +
                    '<div class="action-option-desc">用书画技能创作，可送人+大量好感</div></div>';
            }
            break;
        }

        case 'approach':
            if (gameState.npcs.length === 0) { html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可接近的对象</p>'; break; }
            gameState.npcs.filter(function(n) { return n.gender === '男'; }).forEach(function(npc) {
                var isDanger = npc.name !== gameState.master;
                html += '<div class="action-option ' + (isDanger ? 'danger' : '') + '" onclick="executeAction(\'approach\',\'' + npc.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-approach"/></svg>接近' + npc.name + '</div>' +
                    '<div class="action-option-desc">' + npc.role + ' · ' + (npc.status || '') + '</div>' +
                    (isDanger ? '<div class="action-option-risk">非你主人，可能被发现</div>' : '') + '</div>';
            });
            break;

        case 'spy': {
            var hasServantConn = gameState.connections.some(function(c) {
                return c.includes('丫鬟') || c.includes('婆子') || c.includes('小厮');
            });
            html = '<div class="action-option" onclick="executeAction(\'spy\',\'mansion\')">' +
                '<div class="action-option-title"><svg><use href="#icon-intel"/></svg>打探府中动向</div>' +
                '<div class="action-option-desc">了解各院近况和传闻</div>' +
                (hasServantConn ? '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">有人脉，消息更准确</div>' : '') + '</div>' +
                '<div class="action-option" onclick="executeAction(\'spy\',\'master\')">' +
                '<div class="action-option-title"><svg><use href="#icon-person"/></svg>打探主人喜好</div>' +
                '<div class="action-option-desc">了解主人的喜好和习惯（可能发现偏好）</div></div>' +
                '<div class="action-option" onclick="executeAction(\'spy\',\'npc\')">' +
                '<div class="action-option-title"><svg><use href="#icon-eye"/></svg>打探竞争者属性</div>' +
                '<div class="action-option-desc">查看对手的真实数据</div>' +
                (hasServantConn ? '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">有人脉，成功率更高</div>' : '') + '</div>' +
                '<div class="action-option" onclick="executeAction(\'spy\',\'secret\')">' +
                '<div class="action-option-title"><svg><use href="#icon-eye"/></svg>打探他人秘密</div>' +
                '<div class="action-option-desc">获取可能有用的把柄</div></div>';
            break;
        }

        case 'secret': {
            var otherMen = gameState.npcs.filter(function(n) {
                return n.gender === '男' && n.name !== gameState.master;
            });
            if (otherMen.length === 0) { html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可私会的对象</p>'; break; }
            html = '<p style="color:var(--red-main);font-size:12px;margin-bottom:15px;text-align:center;">私会风险极高，被发现可能被惩罚甚至处死</p>';
            otherMen.forEach(function(npc) {
                html += '<div class="action-option danger" onclick="executeAction(\'secret\',\'' + npc.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-secret"/></svg>私会' + npc.name + '</div>' +
                    '<div class="action-option-desc">' + npc.role + '</div>' +
                    '<div class="action-option-risk">极高风险</div></div>';
            });
            break;
        }

        case 'rest':
            html = '<div class="action-option" onclick="executeAction(\'rest\',\'normal\')">' +
                '<div class="action-option-title"><svg><use href="#icon-rest"/></svg>好好休息</div>' +
                '<div class="action-option-desc">恢复身体健康</div></div>';
               
            break;

        case 'flirt':
            html = '<div class="action-option" onclick="executeAction(\'flirt\',\'soup\')">' +
                '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>深夜送汤</div>' +
                '<div class="action-option-desc">亲手熬制补汤，深夜送去书房</div></div>' +
                '<div class="action-option" onclick="executeAction(\'flirt\',\'encounter\')">' +
                '<div class="action-option-title"><svg><use href="#icon-approach"/></svg>刻意偶遇</div>' +
                '<div class="action-option-desc">在他必经之路上制造偶遇</div></div>' +
                '<div class="action-option" onclick="executeAction(\'flirt\',\'dress\')">' +
                '<div class="action-option-title"><svg><use href="#icon-flower"/></svg>打扮争宠</div>' +
                '<div class="action-option-desc">精心装扮，在众人面前展现魅力</div></div>';
            break;

        // ==================== 才艺比试（新增）====================
        case 'contest': {
            var config = getTitleConfig();
            var rivals = gameState.npcs.filter(function(n) {
                if (n.gender !== '女' || n.isMaster) return false;
                var r = n.role || '';
                return r.includes('姨娘') || r.includes('通房') ||
                    r.includes('侍妾') || config.levels.some(function(l) { return r.includes(l); });
            });

            if (rivals.length === 0) {
                html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无竞争对手</p>';
                break;
            }

            html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">选择比试科目，和府中妾室一较高下</div>';

            var contestSkills = [
                { key: 'music',      name: '琴艺比试', icon: 'fan',  require: 30 },
                { key: 'painting',   name: '书画比试', icon: 'book', require: 30 },
                { key: 'cooking',    name: '厨艺比试', icon: 'tea',  require: 30 },
                { key: 'needlework', name: '女红比试', icon: 'gift', require: 30 },
            ];

            contestSkills.forEach(function(s) {
                var myVal = gameState.skills[s.key] || 0;
                var locked = myVal < s.require;
                var topRival = rivals.reduce(function(best, c) {
                    var cVal = (c.skills && c.skills[s.key]) || 0;
                    return cVal > (best ? (best.skills && best.skills[s.key] || 0) : 0) ? c : best;
                }, null);
                var rivalVal = topRival ? ((topRival.skills && topRival.skills[s.key]) || 0) : '?';
                var hasData = topRival && topRival.discoveredByPlayer;

                html += '<div class="action-option' + (locked ? '' : '') + '"' +
                    (locked ? ' style="opacity:0.5;cursor:not-allowed;"' : ' onclick="executeContest(\'' + s.key + '\',\'' + s.name + '\')"') + '>' +
                    '<div class="action-option-title"><svg><use href="#icon-' + s.icon + '"/></svg>' + s.name + '</div>' +
                    '<div style="display:flex;justify-content:space-between;font-size:11px;margin-top:4px;">' +
                    '<span style="color:var(--green-ink);">你：' + myVal + (locked ? '（需≥' + s.require + '）' : '') + '</span>' +
                    '<span style="color:var(--text-light);">对手：' + (hasData ? rivalVal : '未打探') + '</span>' +
                    '</div></div>';
            });
            break;
        }

        case 'free':
            gameState.npcs.slice(0, 8).forEach(function(npc) {
                html += '<div class="action-option" onclick="openFreeDialogueWith(\'' + npc.name + '\')">' +
                    '<div class="action-option-title"><svg><use href="#icon-person"/></svg>找' + npc.name + '说话</div>' +
                    '<div class="action-option-desc">' + npc.role + '</div></div>';
            });
            html += '<div style="font-size:11px;color:var(--gold);margin:15px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">自由行动</div>' +
                '<textarea class="text-area" id="freeActionInput" placeholder="输入你想做的事情..."></textarea>' +
                '<button class="btn btn-primary" style="width:100%;margin-top:15px;" onclick="executeFreeAction()">' +
                '<svg><use href="#icon-play"/></svg>执行行动</button>';
            break;
        case 'chore':
    html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">' +
        '通房丫鬟的日常差事，做好了能提升威望</div>' +
        '<div class="action-option" onclick="executeAction(\'chore\', \'clean\')">' +
        '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>打扫房间</div>' +
        '<div class="action-option-desc">整理主人的起居</div></div>' +
        '<div class="action-option" onclick="executeAction(\'chore\', \'laundry\')">' +
        '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>浆洗衣物</div>' +
        '<div class="action-option-desc">清洗主人的衣物</div></div>' +
        '<div class="action-option" onclick="executeAction(\'chore\', \'errand\')">' +
        '<div class="action-option-title"><svg><use href="#icon-location"/></svg>跑腿传话</div>' +
        '<div class="action-option-desc">帮忙传递消息</div></div>';
    break;

case 'manage': {
    var myServants = gameState.npcs.filter(function(n) {
        var role = n.role || '';
        return role.includes('丫鬟') && !role.includes('管事');
    });
    html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">管理你院子里的丫鬟下人</div>';
    if (myServants.length > 0) {
        myServants.forEach(function(servant) {
            html += '<div class="action-option" onclick="executeAction(\'manage\', \'' + servant.name + '\')">' +
                '<div class="action-option-title"><svg><use href="#icon-person"/></svg>吩咐' + servant.name + '</div>' +
                '<div class="action-option-desc">' + (servant.status || '待命中') + '</div></div>';
        });
    } else {
        html += '<div class="action-option" onclick="executeAction(\'manage\', \'request\')">' +
            '<div class="action-option-title"><svg><use href="#icon-person"/></svg>请求拨人</div>' +
            '<div class="action-option-desc">向主人申请丫鬟伺候</div></div>';
    }
    break;
}

case 'outing':
    html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">姨娘以上可以外出，但需谨慎行事</div>' +
        '<div class="action-option" onclick="executeAction(\'outing\', \'temple\')">' +
        '<div class="action-option-title"><svg><use href="#icon-location"/></svg>上香祈福</div>' +
        '<div class="action-option-desc">去寺庙烧香，可能遇到各色人等</div></div>' +
        '<div class="action-option" onclick="executeAction(\'outing\', \'visit\')">' +
        '<div class="action-option-title"><svg><use href="#icon-person"/></svg>走亲访友</div>' +
        '<div class="action-option-desc">拜访娘家或闺中密友</div></div>' +
        '<div class="action-option" onclick="executeAction(\'outing\', \'shopping\')">' +
        '<div class="action-option-title"><svg><use href="#icon-shop"/></svg>逛街采买</div>' +
        '<div class="action-option-desc">亲自去街市，省去中间人</div></div>';
    break;

case 'household':
    html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">侧室以上有权参与管理家务</div>' +
        '<div class="action-option" onclick="executeAction(\'household\', \'accounts\')">' +
        '<div class="action-option-title"><svg><use href="#icon-book"/></svg>查看账本</div>' +
        '<div class="action-option-desc">了解府中收支，可能发现猫腻</div></div>' +
        '<div class="action-option" onclick="executeAction(\'household\', \'arrange\')">' +
        '<div class="action-option-title"><svg><use href="#icon-person"/></svg>安排差事</div>' +
        '<div class="action-option-desc">调配府中人手</div></div>' +
        '<div class="action-option" onclick="executeAction(\'household\', \'guest\')">' +
        '<div class="action-option-title"><svg><use href="#icon-fan"/></svg>接待客人</div>' +
        '<div class="action-option-desc">招待来访的客人</div></div>';
    break;


        case 'letter':
            html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">托人传信给外面的人</div>' +
                '<div class="action-option" onclick="executeAction(\'letter\',\'family\')">' +
                '<div class="action-option-title"><svg><use href="#icon-book"/></svg>给家人写信</div>' +
                '<div class="action-option-desc">询问家中近况，可能获得消息或援助</div></div>' +
                '<div class="action-option" onclick="executeAction(\'letter\',\'friend\')">' +
                '<div class="action-option-title"><svg><use href="#icon-person"/></svg>给旧识写信</div>' +
                '<div class="action-option-desc">联系旧日相识，可能获得人脉</div></div>';
            if ((gameState.recruitedNpcs || []).length > 0) {
                html += '<div style="font-size:11px;color:var(--green-ink);margin-top:10px;padding:8px;background:rgba(47,79,79,0.1);border-radius:6px;">' +
                    '你有' + gameState.recruitedNpcs.length + '个可靠的人帮你传信</div>';
            }
            break;

        default:
            html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可用行动</p>';
    }
    return html;
}

// ==================== 执行行动 ====================
async function executeAction(actionType, target) {
    if (!GameVip.check()) return;
    closeModal('actionModal');

       gameState._periodPenalty = false;


    if (gameState.isPregnant && gameState.pregnantMonth >= 5) {
        var riskyActions = ['secret', 'approach', 'spy'];
        if (riskyActions.includes(actionType)) {
            if (!confirm('你身怀六甲，此举恐有风险。确定要继续吗？')) return;
        }
    }

    if (actionType === 'greeting' && gameState.dailyGreeting) { alert('今日已请安，明日再来'); return; }
    if (actionType === 'gift' && gameState.silver < 10) { alert('银两不足！送礼需要10两'); return; }
    if (actionType === 'gift') { gameState.silver -= 10; gameState.monthExpense = (gameState.monthExpense || 0) + 10; }
    if (actionType === 'bribe' && gameState.silver < 20) { alert('银两不足！贿赂需要20两'); return; }
    if (actionType === 'bribe') { gameState.silver -= 20; gameState.monthExpense = (gameState.monthExpense || 0) + 20; }

    gameState.actionPoints--;
    gameState._pendingActionRefund = true;
    updateActionPoints();
    gameState.selectedActions.push({ type: actionType, target: target });
    await generateActionResult(actionType, target);
}

function executeFreeAction() {
    var input = document.getElementById('freeActionInput').value.trim();
    if (!input) { alert('请输入你想做的事情'); return; }
    executeAction('free', input);
}

// ==================== 生成行动结果 ====================
async function generateActionResult(actionType, target) {
    closeDrawer();

    if (actionType === 'greeting') { await handleGreetingAction(target); return; }
    if (actionType === 'study')    { await handleStudyAction(target);    return; }
    if (actionType === 'spy' && target === 'npc') { await handleSpyNpcAction(); return; }
    if (actionType === 'spy' && target === 'master') { await handleSpyMasterAction(); return; }

    gameState._possHighRisk = false;
    gameState._possWarning  = false;

    var actionPrompt = buildActionPrompt(actionType, target);
document.getElementById('storyContent').innerHTML = '';
document.getElementById('storyArea').scrollTop = 0;
GameStreaming.startStreaming(false);

    try {
        gameState.conversationHistory.push({ role: 'user', content: actionPrompt });
                var response = await callAIStreaming(actionPrompt);
        
        // ★ 检测截断：如果回复被截断，退还行动点并提示重试
        if (gameState._lastResponseTruncated) {
            console.warn('[行动] 回复被截断，退还行动点');
            gameState.actionPoints = Math.min(gameState.maxActionPoints, gameState.actionPoints + 1);
            gameState._pendingActionRefund = false;
            GenerationControl.hide();
            
            // 尝试从截断的回复中抢救故事文本
            var partialData = parseAIResponse(response);
            var partialStory = (partialData && partialData.story) || '';
            
            // 如果流式显示已经有内容，保留它，在后面追加提示
            var storyEl = document.getElementById('storyContent');
            var existingContent = storyEl ? storyEl.innerHTML : '';
            
            var retryHtml = '<div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);' +
                'border-radius:10px;padding:15px;margin-top:20px;text-align:center;">' +
                '<div style="font-size:14px;color:var(--red-main);margin-bottom:8px;">⚠️ 生成被截断了</div>' +
                '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">AI回复不完整，行动点已退还</div>' +
                '<div style="display:flex;gap:10px;justify-content:center;">' +
                '<button onclick="retryLastAction()" style="padding:10px 25px;background:var(--green-ink);' +
                'color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">↻ 重新生成</button>' +
                '<button onclick="displayNewTurn();updateAllDisplays();" style="padding:10px 25px;' +
                'background:transparent;border:1px solid var(--text-light);border-radius:8px;' +
                'font-size:13px;cursor:pointer;font-family:inherit;color:var(--text-main);">跳过</button>' +
                '</div></div>';
            
            if (existingContent && existingContent.trim().length > 50) {
                // 流式已显示了部分内容，追加提示
                storyEl.innerHTML = existingContent + retryHtml;
            } else if (partialStory.length > 30) {
                // 解析出了部分故事
                storyEl.innerHTML = formatStory(partialStory) + retryHtml;
            } else {
                storyEl.innerHTML = retryHtml;
            }
            
            // ★ 不要把截断的回复存进对话历史！
            // 移除刚才 push 的 user message
            var lastIdx = gameState.conversationHistory.length - 1;
            if (gameState.conversationHistory[lastIdx] &&
                gameState.conversationHistory[lastIdx].role === 'user') {
                gameState.conversationHistory.pop();
            }
            
            // 保存重试信息
            gameState._lastActionType = actionType;
            gameState._lastActionTarget = target;
            
            updateAllDisplays();
            return;
        }
        
        gameState._pendingActionRefund = false;
        var data = parseAIResponse(response);

        if (data) {
            syncStateFromAI(data, response);
            var fullStory = data.story || response;


            if (data.triggeredBed && data.bedScene) {
    // 不直接追加bedScene，只放进卡片里
    gameState.isVirgin = false;
    gameState.bedCount++;
    gameState.lastBedPartner = gameState.master;
    gameState.position.recentBedCount++;
    gameState.bedSkill = Math.min(500, gameState.bedSkill + Math.floor(Math.random() * 5) + 1);
    const master = gameState.npcs.find(n => n.isMaster);
    if (master) {
        const skillBonus = Math.floor(gameState.bedSkill / 50);
        master.favor = clamp((master.favor || 0) + skillBonus, -100, 500);
        master.bindng = clamp((master.bindng || 0) + 5 + Math.floor(Math.random() * 10), 0, 500);
    }
    if (gameState.bodyPhase === '受孕期' && !gameState.isPregnant) {
        const chance = 20 * (gameState.healthValue / 100);
        if (Math.random() * 100 < chance) {
            gameState.isPregnant = true;
            gameState.pregnantMonth = 1;
            addRumor(`${gameState.playerName}似乎有了身孕...`);
        }
    }

    const isVirginNight = gameState.bedCount === 1;
    const bedCardStyle = [
        'margin-top:20px',
        'background:linear-gradient(135deg,#FFF5F7 0%,#FDF0F5 100%)',
        'border:1px solid rgba(217,83,79,0.25)',
        'border-left:3px solid var(--red-main)',
        'border-radius:0 10px 10px 0',
        'padding:16px 18px'
    ].join(';');

    const bedHeaderStyle = [
        'display:flex',
        'align-items:center',
        'gap:6px',
        'margin-bottom:12px',
        'padding-bottom:10px',
        'border-bottom:1px solid rgba(217,83,79,0.15)'
    ].join(';');

    const bedBodyStyle = [
        'font-size:14px',
        'color:var(--text-main)',
        'line-height:2',
        'letter-spacing:0.5px'
    ].join(';');

    const bedSceneHtml = (data.bedScene || '')
        .split('\n')
        .filter(p => p.trim())
        .map(p => '<p style="margin-bottom:8px;text-indent:2em;">' + p + '</p>')
        .join('');

    fullStory += '<div style="' + bedCardStyle + '">'
        + '<div style="' + bedHeaderStyle + '">'
        + '<span style="font-size:13px;color:var(--red-main);letter-spacing:2px;">🌙 '
        + (isVirginNight ? '初承雨露' : '云雨记')
        + '</span>'
        + '<span style="margin-left:auto;font-size:10px;color:var(--text-light);">'
        + gameState.year + '年' + gameState.month + '月' + gameState.period
        + '</span>'
        + '</div>'
        + '<div style="' + bedBodyStyle + '">'
        + bedSceneHtml
        + '</div>'
        + '</div>';
}


            GenerationControl.hide();
            displayStory(fullStory);
            applyRewards(data);

            if (actionType === 'greeting') {
                gameState.dailyGreeting = true;
                gameState.greetingStreak++;
                if (gameState.greetingStreak >= 10) { gameState.prestige += 5; showFloatNumber(5); }
            }
        } else {
            GenerationControl.hide();
            displayStory(response);
        }

        gameState.conversationHistory.push({ role: 'assistant', content: response });
    } catch (error) {
        gameState._pendingActionRefund = false;
        if (error.message === 'USER_CANCELLED') return;
        console.error('行动执行失败:', error);
        GenerationControl.hide();
        var storyEl = document.getElementById('storyContent');
        if (storyEl && (!storyEl.innerHTML || storyEl.innerHTML.trim() === '')) {
            storyEl.innerHTML = '<div style="text-align:center;padding:30px;">' +
                '<div style="font-size:24px;margin-bottom:10px;">⚠️</div>' +
                '<div style="font-size:14px;color:var(--text-main);margin-bottom:10px;">生成失败</div>' +
                '<button onclick="displayNewTurn();updateAllDisplays();" ' +
                'style="padding:10px 25px;background:var(--green-ink);color:white;border:none;' +
                'border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">返回当前旬</button></div>';
        }
    }

    updateAllDisplays();
    autoSave();
}

// ==================== 打探主人偏好（本地显示）====================
async function handleSpyMasterAction() {
    var master = gameState.npcs.find(function(n) { return n.isMaster; });
    if (!master) return;

    var successRate = calculateSchemeSuccess(gameState.scheme, 50, 60);
    var success = Math.random() * 100 < successRate;

    gameState._pendingActionRefund = false;

    if (success && master.preferences && master.preferences.length > 0) {
        var undiscovered = master.preferences.filter(function(p) { return !p.discovered; });
        if (undiscovered.length > 0) {
            var revealed = undiscovered[Math.floor(Math.random() * undiscovered.length)];
            revealed.discovered = true;
            showToast('发现主人偏好：' + revealed.type, 'gold');
            addMemory('发现偏好', '你了解到主人' + revealed.type, 'normal');

            displayStory('<p>你留心观察主人的一举一动，渐渐发现了一些他的喜好...</p>' +
                '<div style="background:var(--gold-light);border:1px solid var(--gold);border-radius:8px;padding:12px;margin-top:12px;">' +
                '<div style="font-size:12px;color:var(--gold);margin-bottom:6px;">发现主人偏好</div>' +
                '<div style="font-size:14px;color:var(--text-main);">✓ ' + revealed.type + '</div>' +
                '<div style="font-size:11px;color:var(--text-light);margin-top:6px;">这个偏好会在争宠和侍寝时自动加分</div></div>');
        } else {
            displayStory('<p>你四处打探，却没有发现什么新的信息。主人的偏好你都已经掌握了。</p>');
        }
    } else if (success) {
        displayStory('<p>你留意观察，了解了一些主人的日常习惯和喜好。</p>');
    } else {
        displayStory('<p>你想打探主人的喜好，却没找到什么有用的信息。</p>');
    }

    updateAllDisplays();
    autoSave();
}

// ==================== 打探竞争者属性（本地显示）====================
async function handleSpyNpcAction() {
    var config = getTitleConfig();
        var rivals = gameState.npcs.filter(function(n) {
        if (n.isMaster) return false;
        if (n.name === gameState.playerName) return false;
        return true;
    });


    if (rivals.length === 0) {
        displayStory('<p>府中暂无竞争对手，无需打探。</p>');
        gameState._pendingActionRefund = false;
        return;
    }

    // 选择打探目标
    var html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">打探谁的情报？</div>';
    rivals.forEach(function(npc) {
        var alreadyDiscovered = npc.discoveredByPlayer;
        html += '<div class="action-option" onclick="executeSpyOnNpc(\'' + npc.name + '\')">' +
            '<div class="action-option-title"><svg><use href="#icon-eye"/></svg>打探' + npc.name + '</div>' +
            '<div class="action-option-desc">' + npc.role +
            (alreadyDiscovered ? ' · 已有情报，可更新' : ' · 尚未打探') + '</div></div>';
    });

    document.getElementById('actionModalTitle').innerHTML = '<svg><use href="#icon-eye"/></svg>打探竞争者';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');

    // 退还行动点（打探目标选择不消耗行动点，执行时才消耗）
    gameState.actionPoints++;
    gameState._pendingActionRefund = false;
    updateDrawerActionPoints();
}

async function executeSpyOnNpc(npcName) {
    closeModal('actionModal');
    if (gameState.actionPoints <= 0) { alert('行动点已用完'); return; }

    gameState.actionPoints--;
    gameState._pendingActionRefund = true;
    updateActionPoints();

    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    if (!npc) return;

    var defenderScheme = npc.scheme || 50;
    var successRate = calculateSchemeSuccess(gameState.scheme, defenderScheme, 50);
    var success = Math.random() * 100 < successRate;

    gameState._pendingActionRefund = false;

    if (success) {
        npc.discoveredByPlayer = true;

        var html = '<div style="background:rgba(46,125,50,0.1);border:1px solid #2E7D32;border-radius:10px;padding:15px;margin-bottom:15px;">' +
            '<div style="font-size:14px;color:#2E7D32;font-weight:bold;margin-bottom:10px;">打探成功！' + npcName + '的情报</div>';

        var attrs = [
    { name: '容貌', val: npc.npcBeauty || npc.beauty || 0, color: '#E91E63' },
    { name: '心计', val: npc.npcScheme || npc.scheme || 0, color: 'var(--green-ink)' },
    { name: '侍寝技巧', val: npc.npcBedSkill || npc.bedSkill || 0, color: '#9C27B0' }
];


        attrs.forEach(function(a) {
            html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
                '<span style="font-size:12px;color:var(--text-light);width:60px;">' + a.name + '</span>' +
                '<div style="flex:1;height:6px;background:rgba(47,79,79,0.1);border-radius:3px;">' +
                '<div style="height:100%;width:' + (a.val / 5) + '%;background:' + a.color + ';border-radius:3px;"></div></div>' +
                '<span style="font-size:12px;color:var(--text-main);">' + a.val + '</span></div>';
        });

        var displaySkills = npc.npcSkills || npc.skills;
if (displaySkills) {
    html += '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(47,79,79,0.1);">' +
        '<div style="font-size:11px;color:var(--text-light);margin-bottom:6px;">才艺技能</div>';
    Object.entries(displaySkills).forEach(function(entry) {

                var k = entry[0], v = entry[1];
                var skillName = SKILL_CONFIG[k] ? SKILL_CONFIG[k].name : k;
                html += '<div style="display:flex;justify-content:space-between;font-size:11px;padding:2px 0;">' +
                    '<span style="color:var(--text-light);">' + skillName + '</span>' +
                    '<span style="color:var(--text-main);">' + v + '</span></div>';
            });
            html += '</div>';
        }

        var npcSilver = npc.npcSilver || npc.silver || 0;
html += '<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(47,79,79,0.1);">' +
    '<span style="color:var(--text-light);">银两</span>' +
    '<span style="color:var(--gold);">' + npcSilver + '两（' +
    (npcSilver < 10 ? '拮据' : npcSilver < 30 ? '一般' : '宽裕') + '）</span></div>';


        if (npc.actionLog && npc.actionLog.length > 0) {
            html += '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(47,79,79,0.1);">' +
                '<div style="font-size:11px;color:var(--text-light);margin-bottom:4px;">近期行动</div>' +
                '<div style="font-size:11px;color:var(--text-main);">' + npc.actionLog[0].desc + '</div></div>';
        }

        html += '</div>';

        // 和玩家的竞争力比较
var allCandidates = calculateBedScores(null);
var myScoreObj = allCandidates.find(function(c) { return c.isPlayer; });
var npcScoreObj = allCandidates.find(function(c) { return c.name === npcName; });
var myScore = myScoreObj ? myScoreObj.score : 0;
var npcScoreVal = npcScoreObj ? npcScoreObj.score : 0;
var comparison = npcScoreVal > myScore * 1.2 ? '她目前比你有优势' :
    npcScoreVal > myScore * 0.8 ? '你们势均力敌' : '你目前占优势';

html += '<div style="background:var(--bg-cream);border-radius:8px;padding:10px;font-size:12px;">' +
    '<div style="color:var(--gold);margin-bottom:4px;">竞争分析</div>' +
    '<div style="color:var(--text-main);">' + comparison + '</div>' +
    '<div style="color:var(--text-light);margin-top:4px;">翻牌得分：她约' + npcScoreVal + '分 / 你约' + myScore + '分</div></div>';


        displayStory(html);
        addRumor('你打探到了' + npcName + '的一些底细');

    } else {
        // 失败时可能被发现
        var beingNoticed = Math.random() < 0.3 && npc.scheme > gameState.scheme;
        if (beingNoticed) {
            npc.jealousy = clamp((npc.jealousy || 0) + 10, 0, 500);
            addRumor(npcName + '似乎察觉到了你在打探她');
        }
        displayStory('<p>你想打探' + npcName + '的情报，但她心思缜密，没让你得逞。</p>' +
            (beingNoticed ? '<p style="color:var(--red-main);">她似乎察觉到了你的意图，嫉妒+10。</p>' : ''));
    }

    updateAllDisplays();
    autoSave();
}

// ==================== 才艺比试执行（新增）====================
async function executeContest(skillKey, skillName) {
    closeModal('actionModal');

    if (gameState.actionPoints <= 0) { alert('行动点已用完'); return; }

    gameState.actionPoints--;
    gameState._pendingActionRefund = true;
    updateActionPoints();
    closeDrawer();

    var myVal = gameState.skills[skillKey] || 0;
    var config = getTitleConfig();
    var competitors = gameState.npcs.filter(function(n) {
        if (n.gender !== '女' || n.isMaster) return false;
        var role = n.role || '';
        return role.includes('姨娘') || role.includes('通房') ||
            role.includes('侍妾') || config.levels.some(function(l) { return role.includes(l); });
    });

    if (competitors.length === 0) {
        gameState._pendingActionRefund = false;
        displayStory('<p>没有竞争对手，你独自练习了一番，技艺又有长进。</p>');
        gameState.skills[skillKey] = clamp(myVal + 5, 0, 500);
        updateAllDisplays();
        return;
    }

    // 本地PK计算
    var results = competitors.map(function(c) {
        var cVal = (c.skills && c.skills[skillKey]) || 0;
        var cScore = cVal + Math.floor(Math.random() * 20) - 10;
        return { name: c.name, role: c.role, val: cVal, score: Math.max(0, cScore), npc: c };
    });

    var myScore = myVal + Math.floor(Math.random() * 20) - 10;
    myScore = Math.max(0, myScore);

    var allScores = [
        { name: gameState.playerName, score: myScore, isPlayer: true }
    ].concat(results.map(function(r) {
        return { name: r.name, score: r.score, isPlayer: false, role: r.role };
    })).sort(function(a, b) { return b.score - a.score; });

    var myRank = allScores.findIndex(function(s) { return s.isPlayer; }) + 1;
    var won = myRank === 1;

    // 数值变化（本地计算）
    if (won) {
        gameState.prestige = clamp(gameState.prestige + 10, -500, 500);
        showFloatNumber(10);
        var masterNpc = gameState.npcs.find(function(n) { return n.isMaster; });
        if (masterNpc) {
            masterNpc.favor = clamp((masterNpc.favor || 0) + 5, -100, 500);
            if (!masterNpc.favorMap) masterNpc.favorMap = {};
            masterNpc.favorMap[gameState.playerName] = masterNpc.favor;
        }
        results.forEach(function(r) {
            r.npc.jealousy = clamp((r.npc.jealousy || 0) + 8, 0, 500);
        });
    } else {
        // 输了也有小收获
        gameState.skills[skillKey] = clamp(myVal + 3, 0, 500);
    }

    // AI生成描写
    var displayName = skillName || (SKILL_CONFIG[skillKey] ? SKILL_CONFIG[skillKey].name : skillKey);
    var prompt = '【才艺比试】\n' +
        '科目：' + displayName + '\n' +
        '参与者和得分：\n' +
        allScores.map(function(s, i) {
            return '第' + (i + 1) + '名：' + s.name + '（' + (s.isPlayer ? '你' : s.role) + '）' + s.score + '分';
        }).join('\n') + '\n\n' +
        '你的最终排名：第' + myRank + '名，' + (won ? '获胜' : '未获第一') + '\n\n' +
        '请生成比试场景（300-400字）：\n' +
        '- 描写各人的表现过程\n' +
        '- 主人的反应和关注\n' +
        '- 获胜者的高光时刻\n' +
        '- 其他人的情绪变化\n\n' +
        '只输出故事文字，不要JSON。';

    GameStreaming.startStreaming(false);
    try {
        var response = await callAIStreaming(prompt);
        gameState._pendingActionRefund = false;
        GenerationControl.hide();

        // 显示排名结果
        var resultHtml = '<div style="background:' +
            (won ? 'rgba(46,125,50,0.1)' : 'rgba(47,79,79,0.1)') +
            ';border:1px solid ' + (won ? '#2E7D32' : 'rgba(47,79,79,0.3)') +
            ';border-radius:10px;padding:12px;margin-bottom:15px;">' +
            '<div style="font-size:16px;font-weight:bold;color:' +
            (won ? '#2E7D32' : 'var(--text-main)') + ';margin-bottom:8px;">' +
            (won ? '🏆 你获得了第一名！' : '第' + myRank + '名') + '</div>';

        allScores.forEach(function(s, i) {
            resultHtml += '<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0;' +
                'color:' + (s.isPlayer ? 'var(--green-ink)' : 'var(--text-light)') + ';">' +
                '<span>' + (i + 1) + '. ' + s.name + (s.isPlayer ? '（你）' : '') + '</span>' +
                '<span>' + s.score + '分</span></div>';
        });
        resultHtml += '</div>';

        resultHtml += formatStory(response);

        if (won) {
            resultHtml += '<div style="background:var(--gold-light);border:1px solid var(--gold);' +
                'border-radius:8px;padding:10px;margin-top:12px;font-size:12px;">' +
                '🎉 获胜奖励：威望+10，主人好感+5' +
                (results.length > 0 ? '，竞争者嫉妒+8' : '') + '</div>';
        }

        document.getElementById('storyContent').innerHTML = resultHtml;
        document.getElementById('storyArea').scrollTop = 0;

        addRumor(won ?
            gameState.playerName + '在' + displayName + '比试中技压群芳！' :
            '府中举行了' + displayName + '比试，各人一较高下'
        );

        if (won) addMemory(displayName + '夺魁', '你在比试中获得第一名', 'normal');

    } catch (e) {
        gameState._pendingActionRefund = false;
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('<p>比试结束，你排名第' + myRank + '名。</p>');
    }

    updateAllDisplays();
    autoSave();
}

// ==================== 学习行动 ====================
async function handleStudyAction(target) {
    var skillMap = {
        'beauty': 'beauty', 'scheme': 'scheme', 'bed': 'bedSkill',
        'music': 'music', 'painting': 'painting', 'needlework': 'needlework',
        'cooking': 'cooking', 'medicine': 'medicine'
    };
    var skillKey = skillMap[target];

    if (!skillKey) {
    var actionPrompt = buildActionPrompt('study', target);
    document.getElementById('storyContent').innerHTML = '';
    document.getElementById('storyArea').scrollTop = 0;
    GameStreaming.startStreaming(false);

        try {
            gameState.conversationHistory.push({ role: 'user', content: actionPrompt });
            var response = await callAIStreaming(actionPrompt);
            gameState._pendingActionRefund = false;
            GenerationControl.hide();
            var data = parseAIResponse(response);
            if (data) { displayStory(data.story || response); applyRewards(data); }
            else displayStory(response);
            gameState.conversationHistory.push({ role: 'assistant', content: response });
        } catch (e) {
            gameState._pendingActionRefund = false;
            if (e.message === 'USER_CANCELLED') return;
            GenerationControl.showError('生成失败');
        }
        updateAllDisplays(); autoSave(); return;
    }

    var config = SKILL_CONFIG[skillKey];
    var result = learnSkill(skillKey, 1);
    gameState._pendingActionRefund = false;

    var prompt = '【学习场景】\n' +
        gameState.playerName + '花时间学习' + config.name + '。\n' +
        '当前等级：' + result.skillInfo.level.name + '（' + result.skillInfo.value + '）\n' +
        (hasTeacher(skillKey) ? '有人指点，学习效率更高' : '自学中') + '\n' +
        '获得经验：+' + result.gained + '\n' +
        (result.leveledUp ? '升级！' + result.oldLevel.name + ' → ' + result.newLevel.name : '') + '\n' +
        (result.leveledUp && result.newLevel.desc ? '解锁：' + result.newLevel.desc : '') + '\n' +
        '请用100-150字描写学习过程。只输出描写文字，不要JSON。';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();

        var html = formatStory(response);
        html += '<div style="background:linear-gradient(135deg,rgba(46,125,50,0.1),var(--white-jade));' +
            'border:1px solid #2E7D32;border-radius:10px;padding:12px;margin-top:15px;">' +
            '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">' +
            '<span style="font-size:14px;color:var(--green-ink);font-weight:bold;">' + config.name + '</span>' +
            '<span style="font-size:12px;color:#2E7D32;">+' + result.gained + '</span>' +
            (result.hadTeacher ? '<span style="font-size:10px;color:var(--gold);background:var(--gold-light);padding:2px 6px;border-radius:8px;">有人指点 x1.5</span>' : '') +
            '</div>';

                if (result.leveledUp) {
            html += '<div style="background:var(--gold-light);border:1px solid var(--gold);border-radius:8px;padding:10px;margin-bottom:8px;">' +
                '<div style="font-size:13px;color:var(--gold);font-weight:bold;">技能突破！</div>' +
                '<div style="font-size:14px;color:var(--text-main);margin:6px 0;">' + result.oldLevel.name +
                ' → <strong style="color:var(--red-main);">' + result.newLevel.name + '</strong></div>' +
                (result.newLevel.desc ? '<div style="font-size:12px;color:var(--green-ink);">解锁：' + result.newLevel.desc + '</div>' : '') +
                '</div>';
        }

        var info = result.skillInfo;
        html += '<div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-light);margin-bottom:3px;">' +
            '<span>' + info.level.name + '</span>' +
            '<span>' + info.value + (info.nextLevel ? '/' + info.nextLevel.threshold : '/MAX') + '</span></div>' +
            '<div style="height:8px;background:rgba(47,79,79,0.1);border-radius:4px;overflow:hidden;">' +
            '<div style="height:100%;width:' + info.progress + '%;background:linear-gradient(90deg,var(--green-ink),var(--green-light));border-radius:4px;"></div></div>' +
            (info.nextLevel ?
                '<div style="font-size:10px;color:var(--text-light);margin-top:4px;">下一级：' + info.nextLevel.name + '（还差' + (info.nextLevel.threshold - info.value) + '点）</div>' :
                '<div style="font-size:10px;color:var(--gold);margin-top:4px;">已达最高境界</div>') +
            '</div></div>';

        document.getElementById('storyContent').innerHTML = html;
        document.getElementById('storyArea').scrollTop = 0;
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        document.getElementById('storyContent').innerHTML = '<p>你花了一段时间练习' + config.name + '。</p>' +
            '<div style="padding:10px;background:var(--bg-cream);border-radius:8px;margin-top:10px;">' +
            config.name + ' +' + result.gained +
            (result.leveledUp ? '<br><strong style="color:var(--red-main);">升级：' + result.newLevel.name + '</strong>' : '') +
            '</div>';
    }
    updateAllDisplays();
    autoSave();
}

// ==================== 请安行动 ====================
async function handleGreetingAction(targetName) {
    var npc = gameState.npcs.find(function(n) { return n.name === targetName; });
    if (!npc) return;

    gameState._pendingActionRefund = false;
    // 清屏+滚动到顶部
document.getElementById('storyContent').innerHTML = '';
document.getElementById('storyArea').scrollTop = 0;

    gameState.dailyGreeting = true;
    gameState.greetingStreak = (gameState.greetingStreak || 0) + 1;

    var prestigeGain = 2, favorGain = 1, extraReward = '';
    if (gameState.greetingStreak >= 30) { prestigeGain += 10; extraReward = '连续请安30天！威望+10'; }
    else if (gameState.greetingStreak >= 10) { prestigeGain += 5; extraReward = '连续请安10天！威望+5'; }
    else if (gameState.greetingStreak >= 5)  { prestigeGain += 2; extraReward = '连续请安5天！威望+2'; }

    gameState.prestige = clamp(gameState.prestige + prestigeGain, -500, 500);
    npc.favor = clamp((npc.favor || 0) + favorGain, -100, 500);
    if ((npc.jealousy || 0) > 0) npc.jealousy = Math.max(0, npc.jealousy - 2);

    var prompt = '【请安场景】' + gameState.playerName + '给' + targetName + '（' + npc.role + '）请安。\n' +
        '连续请安' + gameState.greetingStreak + '天，' + targetName + '好感' + (npc.favor || 0) + '，性格' + (npc.personality || '未知') + '。\n' +
        '其他在场的人：' + (gameState.npcs.filter(function(n) { return n.gender === '女' && !n.isMaster; }).slice(0, 3).map(function(n) { return n.name + '(' + n.role + ')'; }).join('、') || '无') + '\n' +
        '请用80-150字描写请安场景。' + (gameState.greetingStreak >= 10 ? targetName + '注意到你天天来，可能夸你或给小赏赐。' : '') + '\n' +
        '只输出描写文字，不要JSON。';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();

        var html = formatStory(response);
        html += '<div style="background:linear-gradient(135deg,rgba(46,125,50,0.1),var(--white-jade));' +
            'border:1px solid #2E7D32;border-radius:10px;padding:12px;margin-top:15px;">' +
            '<div style="font-size:13px;color:#2E7D32;margin-bottom:8px;">请安记录</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;">' +
            '<span>威望</span><span style="color:var(--green-ink);">+' + prestigeGain + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;">' +
            '<span>' + targetName + '好感</span><span style="color:var(--green-ink);">+' + favorGain + '</span></div>' +
            '<div style="margin-top:8px;padding:6px 10px;background:var(--gold-light);border-radius:6px;font-size:11px;color:var(--gold);">' +
            '连续请安：' + gameState.greetingStreak + '天' +
            (extraReward ? '<br><span style="color:var(--red-main);">' + extraReward + '</span>' : '') +
            '</div></div>';

        document.getElementById('storyContent').innerHTML = html;
        document.getElementById('storyArea').scrollTop = 0;
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        document.getElementById('storyContent').innerHTML = '<p>你恭敬地给' + targetName + '请了安。</p>' +
            '<div style="padding:10px;background:var(--bg-cream);border-radius:8px;margin-top:10px;font-size:12px;">' +
            '威望+' + prestigeGain + '，连续请安' + gameState.greetingStreak + '天</div>';
    }

    showFloatNumber(prestigeGain);
    updateAllDisplays();
    autoSave();
}

// ==================== 自由对话 ====================
async function openFreeDialogueWith(npcName) {
    closeModal('actionModal');
    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    if (!npc) return;

    var html = '<div style="font-size:13px;color:var(--text-main);margin-bottom:10px;">你想对<strong>' + npcName + '</strong>（' + npc.role + '）说什么？</div>' +
        '<textarea class="text-area" id="dialogueInput" placeholder="直接输入你想说的话..."></textarea>' +
        '<button class="btn btn-primary" style="width:100%;margin-top:15px;" onclick="executeFreeDialogue(\'' + npcName + '\')">' +
        '<svg><use href="#icon-play"/></svg>说出来</button>';

    document.getElementById('actionModalTitle').innerHTML = '<svg><use href="#icon-person"/></svg>对' + npcName + '说话';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');
}

async function executeFreeDialogue(npcName) {
    var input = document.getElementById('dialogueInput').value.trim();
    if (!input) { alert('请输入你想说的话'); return; }

    closeModal('actionModal');
    gameState.actionPoints--;
    gameState._pendingActionRefund = true;
    updateActionPoints();
    closeDrawer();

    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    var prompt = '【自由对话】\n' +
        gameState.playerName + '对' + npcName + '（' + (npc ? npc.role : '') + '）说："' + input + '"\n' +
        'NPC信息：性格' + (npc ? npc.personality || '未知' : '未知') + '，好感' + (npc ? npc.favor || 0 : 0) + '，当前状态' + (npc ? npc.status || '未知' : '未知') + '\n' +
        '请生成对话场景（200-400字），' + npcName + '的反应要符合TA的性格。\n' +
        '返回JSON：\n```json\n{"story":"对话场景","statDirection":{},"npcChanges":[{"name":"' + npcName + '","favorDirection":"up/none","status":"新状态"}],"newRumor":null}\n```';

    document.getElementById('storyContent').innerHTML = '';
GameStreaming.startStreaming(false);
document.getElementById('storyArea').scrollTop = 0;


    try {
        var response = await callAIStreaming(prompt);
        gameState._pendingActionRefund = false;
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) { syncStateFromAI(data, response); displayStory(data.story || response); applyRewards(data); }
        else displayStory(response);
        gameState.conversationHistory.push({ role: 'assistant', content: response });
    } catch (e) {
        gameState._pendingActionRefund = false;
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你和对方聊了几句...');
    }
    updateAllDisplays();
    updateDrawerActionPoints();
    autoSave();
}

// ==================== 技能制品 ====================
function craftItem(skillType) {
    if (gameState._craftedThisTurn) { alert('本旬已制作过物品，下旬再来'); return; }

    var itemName, itemIcon, itemDesc, itemId, favorBonus;
    if (skillType === 'needlework') {
        var lv1 = gameState.skills.needlework || 0;
        itemName = lv1 >= 250 ? '锦绣荷包' : '手缝香囊';
        itemIcon = lv1 >= 250 ? '👛' : '🎀';
        favorBonus = lv1 >= 250 ? 25 : 15;
    } else if (skillType === 'cooking') {
        var lv2 = gameState.skills.cooking || 0;
        itemName = lv2 >= 250 ? '精致糕点' : '手作点心';
        itemIcon = lv2 >= 250 ? '🍡' : '🥮';
        favorBonus = lv2 >= 250 ? 25 : 15;
    } else if (skillType === 'painting') {
        var lv3 = gameState.skills.painting || 0;
        itemName = lv3 >= 250 ? '丹青佳作' : '亲笔书画';
        itemIcon = lv3 >= 250 ? '🖼️' : '📜';
        favorBonus = lv3 >= 250 ? 35 : 20;
    } else { return; }

    itemDesc = '亲手制作，可送人+好感' + favorBonus;
    itemId = 'craft_' + skillType + '_' + Date.now();
    addItemToInventory(itemId, 1, { name: itemName, icon: itemIcon, desc: itemDesc, type: 'gift', effect: { favor: favorBonus } });
    ITEM_DATABASE[itemId] = { name: itemName, icon: itemIcon, type: 'gift', desc: itemDesc, price: 0, effect: { favor: favorBonus } };
    gameState._craftedThisTurn = true;
    closeModal('actionModal');
    alert('制作成功！\n\n' + itemIcon + ' ' + itemName + '\n（在物品栏查看）');
    updateAllDisplays();
}

// ==================== 物品使用弹窗 ====================
function openUseItemModal(itemId) {
    var item = gameState.items.find(function(i) { return i.id === itemId; });
    var itemData = ITEM_DATABASE[itemId];
var inventoryItem = gameState.items.find(function(i) { return i.id === itemId; });
if (!itemData && !inventoryItem) return;
if (!itemData) itemData = inventoryItem;
if (!itemData.effect && inventoryItem && inventoryItem.effect) {
    itemData.effect = inventoryItem.effect;
}
if (!itemData.effect) {
    // 根据名字猜测效果
    var name = itemData.name || '';
    if (/香料|香/.test(name)) itemData.effect = { beauty: 10 };
    else if (/补品|补/.test(name)) itemData.effect = { healthValue: 15 };
    else if (/药/.test(name)) itemData.effect = { healthValue: 10 };
}

    if (itemId === 'silver_needle') { openSilverNeedleModal(); return; }
    if (itemId === 'antidote')      { openAntidoteModal();     return; }
    if (itemId === 'fertility')     { openFertilityModal();    return; }

    if (!itemData.type && (item.desc || item.name)) {
        var checkText = (item.name || '') + (item.desc || '');
        if (/装备|佩戴|穿|戴上|首饰|衣|裙|袍|簪|钗/.test(checkText)) itemData.type = 'equip';
        else if (/送|赠|礼/.test(checkText)) itemData.type = 'gift';
        else if (/毒|春|害|落胎/.test(checkText)) itemData.type = 'danger';
        else itemData.type = 'use';
    }

    var html = '<div style="text-align:center;margin-bottom:15px;">' +
        '<div style="font-size:32px;">' + (itemData.icon || '📦') + '</div>' +
        '<div style="font-size:16px;margin-top:5px;">' + itemData.name + '</div>' +
        '<div style="font-size:12px;color:var(--text-light);">' + (itemData.desc || '') + '</div></div>';

    if (itemData.type === 'equip') {
        html += '<div class="action-option" onclick="equipItem(\'' + itemId + '\')">' +
            '<div class="action-option-title">装备</div>' +
            '<div class="action-option-desc">装备后获得属性加成</div></div>';
    } else if (itemData.type === 'use' || itemData.type === 'learn') {
        html += '<div class="action-option" onclick="useItemOnSelf(\'' + itemId + '\')">' +
            '<div class="action-option-title">对自己使用</div>' +
            '<div class="action-option-desc">获得效果</div></div>';
    } else if (itemData.type === 'gift') {
        html += '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">送给谁？</div>';
        gameState.npcs.forEach(function(npc) {
            html += '<div class="action-option" onclick="giveItemToNpc(\'' + itemId + '\',\'' + npc.name + '\')">' +
                '<div class="action-option-title">送给' + npc.name + '</div>' +
                '<div class="action-option-desc">' + npc.role + '</div></div>';
        });
    } else if (itemData.type === 'danger') {
        html += '<div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);border-radius:8px;padding:10px;margin-bottom:15px;font-size:12px;color:var(--red-main);">危险物品，使用需谨慎！</div>' +
            '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">对谁使用？</div>';
        gameState.npcs.filter(function(n) { return n.gender === '女' && !n.isMaster; }).forEach(function(npc) {
            html += '<div class="action-option danger" onclick="useDangerItemOnNpc(\'' + itemId + '\',\'' + npc.name + '\')">' +
                '<div class="action-option-title">对' + npc.name + '使用</div>' +
                '<div class="action-option-desc">' + npc.role + '</div>' +
                '<div class="action-option-risk">极高风险</div></div>';
        });
    }

    document.getElementById('actionModalTitle').innerHTML = '使用物品';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');
}

function openSilverNeedleModal() {
    var html = '<div style="font-size:13px;color:var(--text-main);margin-bottom:15px;">用银针检验食物或饮品是否有毒</div>';
    [
        { id: 'food_master',    name: '主人送来的食物' },
        { id: 'food_wife',      name: '主母赐下的点心' },
        { id: 'drink_daily',    name: '今日的茶水' },
        { id: 'medicine_given', name: '别人送来的药' },
    ].forEach(function(t) {
        html += '<div class="action-option" onclick="useSilverNeedle(\'' + t.id + '\',\'' + t.name + '\')">' +
            '<div class="action-option-title"><svg><use href="#icon-eye"/></svg>检验：' + t.name + '</div></div>';
    });
    document.getElementById('actionModalTitle').innerHTML = '银针试毒';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');
}

function openAntidoteModal() {
    var isPoisoned = (gameState.conditions || []).some(function(c) { return c.type === '慢性中毒'; });
    var html = '<div style="text-align:center;padding:10px 0;">' +
        '<div style="font-size:13px;color:var(--text-main);margin-bottom:15px;">解毒丸可解除毒素，恢复身体</div>' +
        '<div style="background:var(--bg-cream);border-radius:8px;padding:12px;margin-bottom:15px;text-align:left;">' +
        '<div style="font-size:12px;color:var(--text-light);margin-bottom:8px;">当前状态</div>' +
        '<div style="font-size:13px;color:' + (isPoisoned ? 'var(--red-main)' : 'var(--green-ink)') + ';">' + (isPoisoned ? '中毒中，需要解毒' : '暂无中毒症状') + '</div>' +
        '<div style="font-size:12px;color:var(--text-light);margin-top:4px;">健康值：' + gameState.healthValue + '/100</div></div>' +
        (isPoisoned ? '<button onclick="useAntidote(\'cure\')" style="width:100%;padding:12px;background:var(--green-ink);color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;margin-bottom:10px;">立即解毒（消除中毒状态，健康+30）</button>' : '') +
        '<button onclick="useAntidote(\'prevent\')" style="width:100%;padding:12px;background:var(--white-jade);border:1px solid var(--green-ink);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;margin-bottom:10px;">预防性服用（健康+15，本旬免疫轻微下毒）</button>' +
        '<button onclick="useAntidote(\'give\')" style="width:100%;padding:12px;background:var(--white-jade);border:1px solid var(--gold);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">偷偷给别人服下</button></div>';
    document.getElementById('actionModalTitle').innerHTML = '使用解毒丸';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');
}

function openFertilityModal() {
    var html = '<div style="text-align:center;padding:15px 0;">' +
        '<div style="font-size:32px;margin-bottom:10px;">💊</div>' +
        '<div style="font-size:16px;">送子药</div>' +
        '<div style="font-size:12px;color:var(--text-light);margin:10px 0;">服用后本月受孕概率x2</div>' +
        '<div style="font-size:11px;color:var(--red-main);margin-bottom:20px;">月信期不可服用</div>' +
        (gameState.bodyPhase === '月信期' ?
            '<button disabled style="width:100%;padding:12px;background:#f5f5f5;border:1px solid #ddd;border-radius:8px;font-size:13px;cursor:not-allowed;">月信期不可服用</button>' :
            '<button onclick="useFertilityDrug();closeModal(\'actionModal\')" style="width:100%;padding:12px;background:var(--red-main);color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">立即服用</button>') +
        '</div>';
    document.getElementById('actionModalTitle').innerHTML = '使用物品';
    document.getElementById('actionModalContent').innerHTML = html;
    openModal('actionModal');
}

function useFertilityDrug() {
    var item = gameState.items.find(function(i) { return i.id === 'fertility'; });
    if (!item) return;
    removeItemFromInventory('fertility', 1);
    gameState._fertilityBoost = true;
    gameState._fertilityBoostMonth = gameState.month;
    alert('送子药已服下，本月受孕概率大增。');
    updateItemPanel();
    autoSave();
}

// ==================== 物品操作 ====================
function equipItem(itemId) {
    var inventoryItem = gameState.items.find(function(i) { return i.id === itemId; });
    var itemData = ITEM_DATABASE[itemId] || inventoryItem;
    if (!itemData) return;

    var combined = (itemData.name || '') + (itemData.desc || '') + itemId;
    var slot = null;
    if (/衣|裙|袍|氅|披|裳|袄|褂|衫|锦|绸|罗衫|华服|霞帔|比甲|dress/i.test(combined)) slot = 'dress';
    else if (/鞋|靴|履|屐|shoes/i.test(combined)) slot = 'shoes';
    else if (/簪|钗|冠|步摇|发饰|头饰|凤冠|花钿|headwear/i.test(combined)) slot = 'headwear';
    else slot = 'jewelry';

    var oldEquip = gameState.equipped[slot];
    if (oldEquip) {
        addItemToInventory(oldEquip, 1);
        var oldData = ITEM_DATABASE[oldEquip];
        if (oldData && oldData.effect) {
            Object.keys(oldData.effect).forEach(function(key) {
                if (key in gameState && typeof gameState[key] === 'number') gameState[key] -= oldData.effect[key];
                else if (gameState.skills && key in gameState.skills) gameState.skills[key] -= oldData.effect[key];
            });
        }
    }

    gameState.equipped[slot] = itemId;
    removeItemFromInventory(itemId, 1);
    var effect = (ITEM_DATABASE[itemId] && ITEM_DATABASE[itemId].effect) || itemData.effect;
    if (effect) {
        Object.keys(effect).forEach(function(key) {
            if (key in gameState && typeof gameState[key] === 'number') gameState[key] += effect[key];
            else if (gameState.skills && key in gameState.skills) gameState.skills[key] += effect[key];
        });
    }

    var slotNames = { headwear: '头饰位', jewelry: '首饰位', dress: '衣裳位', shoes: '鞋履位' };
    closeModal('actionModal');
    updateItemPanel();
    updateAllDisplays();
    alert('已装备 ' + itemData.name + '（' + slotNames[slot] + '）');
}

function useItemOnSelf(itemId) {
    var itemData = ITEM_DATABASE[itemId];
    var inventoryItem = gameState.items.find(function(i) { return i.id === itemId; });
    if (!itemData && !inventoryItem) return;
    if (!itemData) itemData = inventoryItem;
    if (!itemData.effect && inventoryItem && inventoryItem.effect) {
        itemData.effect = inventoryItem.effect;
    }
    if (!itemData.effect) {
        var name = itemData.name || '';
        if (/香料|香|脂粉/.test(name)) itemData.effect = { beauty: 10 };
        else if (/补品|补药|人参/.test(name)) itemData.effect = { healthValue: 15 };
        else if (/药|丸/.test(name)) itemData.effect = { healthValue: 10 };
        else if (/琴谱|曲谱/.test(name)) itemData.effect = { music: 10 };
        else if (/食谱|菜谱/.test(name)) itemData.effect = { cooking: 10 };
        else { itemData.effect = { beauty: 5 }; } // 兜底
    }
    removeItemFromInventory(itemId, 1);
    if (itemData.effect) applyStatChanges(itemData.effect);
    closeModal('actionModal');
    updateItemPanel();


    var effectTexts = [];
    if (itemData.effect) {
        if (itemData.effect.beauty)      effectTexts.push('容貌+' + itemData.effect.beauty);
        if (itemData.effect.healthValue) effectTexts.push('健康+' + itemData.effect.healthValue);
        if (itemData.effect.bedSkill)    effectTexts.push('侍寝技巧+' + itemData.effect.bedSkill);
        if (itemData.effect.music)       effectTexts.push('琴艺+' + itemData.effect.music);
        if (itemData.effect.cooking)     effectTexts.push('厨艺+' + itemData.effect.cooking);
    }
    alert('使用了 ' + itemData.name + '\n\n' + (effectTexts.length > 0 ? effectTexts.join('、') : '使用完毕'));
    autoSave();
}

function giveItemToNpc(itemId, npcName) {
    closeModal('actionModal');
    var itemData = ITEM_DATABASE[itemId] || gameState.items.find(function(i) { return i.id === itemId; });
    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    if (!itemData || !npc) return;
    removeItemFromInventory(itemId, 1);
    var favorGain = (itemData.effect && itemData.effect.favor) || 15;
    var oldFavor = npc.favor || 0;
    npc.favor = clamp(oldFavor + favorGain, -100, 500);
    if (npc.isMaster) {
    var _deadRe = /死|亡|殁|殉|过世|去世|身故|不在了|已故|处死|赐死|发卖|离府|出家/;
    gameState.npcs.forEach(function(n) {
        if (n.gender === '女' && !n.isMaster && n.role && 
            (n.role.includes('姨娘') || n.role.includes('通房')) &&
            !_deadRe.test(n.status || '')) {
            n.jealousy = clamp((n.jealousy || 0) + 3, 0, 500);
        }
    });
}

    if (npc.role && (npc.role.includes('夫人') || npc.role.includes('正室'))) {
        npc.jealousy = Math.max(0, (npc.jealousy || 0) - 10);
    }
    showFloatNumber(favorGain);
    alert('送了 ' + itemData.name + ' 给 ' + npcName + '\n\n好感 ' + oldFavor + ' → ' + npc.favor + '（+' + favorGain + '）');
    updateItemPanel();
    updateAllDisplays();
    autoSave();
}

async function giveItemWithTrick(giftId, npcName, dangerItemId) {
    if (!confirm('确定要在礼物里暗加' + (ITEM_DATABASE[dangerItemId] ? ITEM_DATABASE[dangerItemId].name : '东西') + '吗？\n被发现后果极其严重！')) return;
    closeModal('actionModal');
    removeItemFromInventory(giftId, 1);
    removeItemFromInventory(dangerItemId, 1);

    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    var dangerData = ITEM_DATABASE[dangerItemId] || {};
    var giftData = ITEM_DATABASE[giftId] || gameState.items.find(function(i) { return i.id === giftId; }) || {};

    var detectChance = 40 - gameState.scheme / 5;
    if ((npc && npc.jealousy || 0) > 100) detectChance += 10;
    detectChance = Math.max(10, Math.min(70, detectChance));
    var detected = Math.random() * 100 < detectChance;

    var prompt = '【暗中做手脚】\n' +
        gameState.playerName + '送了' + (giftData.name || '礼物') + '给' + npcName + '，暗中加了' + (dangerData.name || '东西') + '。\n' +
        '被发现：' + (detected ? '是' : '否') + '，玩家心计：' + gameState.scheme + '\n' +
        '请生成过程（200-300字）。\n' +
        '返回JSON：\n```json\n{"story":"过程描写","statDirection":{"prestige":"' + (detected ? 'down' : 'none') + '"},' +
        '"npcChanges":[{"name":"' + npcName + '","favorDirection":"' + (detected ? 'down' : 'up') + '","jealousy":' + (detected ? 30 : 0) + ',"status":"' + (detected ? '怒不可遏' : '不知情') + '"}],' +
        '"newRumor":' + (detected ? '"有人发现' + gameState.playerName + '在礼物里做了手脚"' : 'null') + '}\n```';

    
        GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) { syncStateFromAI(data, response); displayStory(data.story || response); applyRewards(data); }
        else displayStory(response);
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('事情暂时过去了...');
    }
    updateAllDisplays();
    autoSave();
}

async function useDangerItemOnNpc(itemId, npcName) {
    if (!confirm('确定要对' + npcName + '使用？\n\n被发现后果极其严重！')) return;
    closeModal('actionModal');
    var itemData = ITEM_DATABASE[itemId];
    removeItemFromInventory(itemId, 1);

    if (itemId === 'aphrodisiac') {
        var targetNpc = gameState.npcs.find(function(n) { return n.name === npcName; });
        if (targetNpc) {
            targetNpc.desire = clamp((targetNpc.desire || 0) + 40, 0, 100);
            if (targetNpc.isMaster) { gameState._aphrodisiacUsed = true; addRumor('主人今夜异常热情...'); }
        }
    }

    // 下毒时给目标NPC添加慢性中毒condition
    if (itemId === 'poison_slow') {
        var poisonTarget = gameState.npcs.find(function(n) { return n.name === npcName; });
        if (poisonTarget) {
            if (!poisonTarget.conditions) poisonTarget.conditions = [];
            poisonTarget.conditions.push({
                type: '慢性中毒', severity: 1, duration: 0,
                source: '人为', visible: false,
                desc: '无明显症状'
            });
        }
    }

    var prompt = '【使用危险物品】\n' +
        '玩家对' + npcName + '使用了' + itemData.name + '。\n' +
        '物品效果：' + itemData.desc + '，玩家心计：' + gameState.scheme + '\n' +
        '返回JSON：\n```json\n{"story":"过程描写（200-300字）","statDirection":{},"npcChanges":[{"name":"' + npcName + '"}]}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            displayStory(data.story || response);
            if (data.npcChanges) applyNpcChanges(data.npcChanges);
        } else { displayStory(response); }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你试图行动，但没有成功...');
    }
    updateAllDisplays();
}

function useAntidote(mode) {
    var item = gameState.items.find(function(i) { return i.id === 'antidote'; });
    if (!item) return;
    removeItemFromInventory('antidote', 1);
    closeModal('actionModal');

    if (mode === 'cure') {
        gameState.conditions = (gameState.conditions || []).filter(function(c) { return c.type !== '慢性中毒'; });
        gameState.healthValue = clamp(gameState.healthValue + 30, 0, 100);
        updateHealthStatus();
        displayStory('<p>你将解毒丸含入口中，苦涩的药力在体内蔓延，渐渐将那股阴毒之气化去。</p><p style="color:var(--green-ink);">中毒解除，健康+30。</p>');
        addRumor(gameState.playerName + '服下了解毒丸，气色好转');
    } else if (mode === 'prevent') {
        gameState._antidoteProtected = true;
        gameState._antidoteProtectTurn = gameState.year + '_' + gameState.month + '_' + gameState.period;
        gameState.healthValue = clamp(gameState.healthValue + 15, 0, 100);
        updateHealthStatus();
        displayStory('<p>你将解毒丸研成细末混入茶水，虽无大碍，却能使体内毒素难以侵袭。</p><p style="color:var(--green-ink);">健康+15，本旬对轻微毒素免疫。</p>');
    } else if (mode === 'give') {
        var sickNpcs = gameState.npcs.filter(function(n) {
            return (n.conditions && n.conditions.length > 0) || (n.status || '').includes('病');
        });
        var html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">给谁服下？</div>';
        if (sickNpcs.length > 0) {
            sickNpcs.forEach(function(npc) {
                html += '<div class="action-option" onclick="giveAntidoteToNpc(\'' + npc.name + '\')">' +
                    '<div class="action-option-title">' + npc.name + '（' + npc.role + '）</div>' +
                    '<div class="action-option-desc">' + (npc.status || '身体不适') + '</div>' +
                    '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">给她服下，好感大增</div></div>';
            });
        } else {
            html += '<p style="color:var(--text-light);text-align:center;padding:20px;">目前没有人生病或中毒</p>';
        }
        document.getElementById('actionModalTitle').innerHTML = '给谁服下';
        document.getElementById('actionModalContent').innerHTML = html;
        openModal('actionModal');
        addItemToInventory('antidote', 1);
        return;
    }

    updateAllDisplays();
    autoSave();
}

function giveAntidoteToNpc(npcName) {
    closeModal('actionModal');
    removeItemFromInventory('antidote', 1);
    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    if (npc) {
        npc.conditions = (npc.conditions || []).filter(function(c) { return c.type !== '慢性中毒'; });
        npc.status = '病愈，心存感激';
        npc.favor = clamp((npc.favor || 0) + 25, -100, 500);
        npc.jealousy = Math.max(0, (npc.jealousy || 0) - 20);
        showFloatNumber(25);
    }
    displayStory('<p>你趁人不备，将解毒丸悄悄研入' + npcName + '的药碗之中。</p>' +
        '<p>不过两日，' + npcName + '便大好了起来，神情之中带着几分感激。</p>' +
        '<p style="color:var(--green-ink);">' + npcName + '好感+25，嫉妒-20。</p>');
    addRumor(npcName + '病愈了，据说是有人暗中相助');
    updateAllDisplays();
    autoSave();
}

// ==================== 银针试毒 ====================
function useSilverNeedle(targetId, targetName) {
    var item = gameState.items.find(function(i) { return i.id === 'silver_needle'; });
    if (!item) return;
    closeModal('actionModal');

    var medicine = gameState.skills.medicine || 0;
    var accuracy = Math.min(95, 50 + medicine / 5);
    var jealousNpcs = gameState.npcs.filter(function(n) {
        return n.gender === '女' && !n.isMaster && (n.jealousy || 0) >= 100;
    });
    var poisonChance = jealousNpcs.length > 0 ? 25 : 5;
    var isActuallyPoisoned = Math.random() * 100 < poisonChance;
    var detectionCorrect = Math.random() * 100 < accuracy;
    var detectedPoisoned = detectionCorrect ? isActuallyPoisoned : !isActuallyPoisoned;

    if (detectedPoisoned || Math.random() < 0.5) removeItemFromInventory('silver_needle', 1);

    var resultHtml = '';
    if (detectedPoisoned && isActuallyPoisoned) {
        var poisoner = jealousNpcs[0];
        resultHtml = '<div style="background:rgba(217,83,79,0.1);border:2px solid var(--red-main);border-radius:10px;padding:15px;text-align:center;margin-bottom:15px;">' +
            '<div style="font-size:18px;color:var(--red-main);font-weight:bold;margin-bottom:10px;">银针变色！</div>' +
            '<div style="font-size:14px;color:var(--text-main);">' + targetName + '中有毒！</div></div>' +
            '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">你该怎么做？</div>' +
            (poisoner ? '<div class="action-option danger" onclick="reportPoison(\'' + poisoner.name + '\')">' +
                '<div class="action-option-title">向主人揭发' + poisoner.name + '</div></div>' : '') +
            '<div class="action-option" onclick="savePoison()">' +
            '<div class="action-option-title">保留证据，暗中调查</div></div>' +
            '<div class="action-option" onclick="ignorePoison()">' +
            '<div class="action-option-title">假装不知，引蛇出洞</div></div>';

        if (poisoner) {
            gameState.secrets.push({
                content: poisoner.name + '曾在' + targetName + '中下毒',
                target: poisoner.name,
                date: gameState.year + '年' + gameState.month + '月',
                isEvidence: true
            });
        }
        addRumor('你用银针检出' + targetName + '有毒！');
    } else {
        resultHtml = '<div style="background:rgba(46,125,50,0.1);border:2px solid #2E7D32;border-radius:10px;padding:15px;text-align:center;">' +
            '<div style="font-size:18px;color:#2E7D32;font-weight:bold;margin-bottom:10px;">银针无变化</div>' +
            '<div style="font-size:14px;color:var(--text-main);">' + targetName + ((!detectionCorrect && isActuallyPoisoned) ? '看起来安全...' : '安全，无毒') + '</div>' +
            (!detectionCorrect && isActuallyPoisoned ? '<div style="font-size:12px;color:var(--red-main);margin-top:8px;">（实际上有毒，但医术不足未能检出）</div>' : '') +
            '</div>' +
            '<button onclick="closeModal(\'actionModal\')" style="width:100%;margin-top:15px;padding:12px;background:var(--green-ink);color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">好的</button>';

        if (!detectionCorrect && isActuallyPoisoned && Math.random() < 0.5) {
            gameState.healthValue = clamp(gameState.healthValue - 15, 0, 100);
            updateHealthStatus();
        }
    }

    document.getElementById('actionModalTitle').innerHTML = '银针试毒结果';
    document.getElementById('actionModalContent').innerHTML = resultHtml;
    openModal('actionModal');
    updateAllDisplays();
}

async function reportPoison(poisonerName) {
    closeModal('actionModal');
    var master = gameState.npcs.find(function(n) { return n.isMaster; });
    var poisoner = gameState.npcs.find(function(n) { return n.name === poisonerName; });
    var prompt = '【举报下毒】\n' +
        gameState.playerName + '用银针检出了毒，向' + (master ? master.name : '主人') + '揭发' + poisonerName + '下毒一事。\n' +
        '证据：银针变色（确凿物证），' + poisonerName + '嫉妒值：' + (poisoner ? poisoner.jealousy || 0 : 0) + '，玩家威望：' + gameState.prestige + '\n' +
        '请生成举报场景（300-400字）。\n' +
        '返回JSON：\n```json\n{"story":"举报场景","statDirection":{"prestige":"up"},' +
        '"npcChanges":[{"name":"' + poisonerName + '","favorDirection":"down","jealousy":-50,"status":"被惩罚"},' +
        '{"name":"' + (master ? master.name : '') + '","favorDirection":"up"}],' +
        '"newRumor":"' + poisonerName + '下毒一事败露"}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) { displayStory(data.story || response); applyRewards(data); }
        else displayStory(response);
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你鼓起勇气说出了真相...');
    }
    updateAllDisplays();
    autoSave();
}

function savePoison() {
    closeModal('actionModal');
    addRumor('你保留了毒物证据，等待时机');
    displayStory('<p>你悄悄将那含毒的食物妥善保存，心中已有了盘算。</p>');
}

function ignorePoison() {
    closeModal('actionModal');
    addRumor('你假装不知，继续观察');
    displayStory('<p>你若无其事地将食物搁置一旁，暗中留意着屋内每个人的神情。</p>');
}


// ==================== 地点系统 ====================
function openLocationModal() {
    if (gameState.actionPoints <= 0) { alert('行动点已用完'); return; }

    var html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:12px;text-align:center;">前往不同地点可能遇到不同的人</div>';
    gameState.locations.forEach(function(loc) {
        var isCurrent = loc.id === gameState.currentLocation;
        var possibleNpcs = getPossibleNpcsAtLocation(loc);
        var npcHint = possibleNpcs.length > 0 ? '可能遇到：' + possibleNpcs.slice(0, 2).map(function(n) { return n.name; }).join('、') : '';

        html += '<div class="location-item ' + (isCurrent ? 'current' : '') + '"' +
            (isCurrent ? ' style="cursor:default;"' : ' onclick="gotoLocation(\'' + loc.id + '\')"') + '>' +
            '<div><div class="location-name">' + loc.name + '</div>' +
            '<div style="font-size:11px;color:var(--text-light);">' + loc.desc + '</div>' +
            (npcHint ? '<div style="font-size:10px;color:var(--gold);margin-top:4px;">' + npcHint + '</div>' : '') +
            '</div>' +
            (isCurrent ? '<span class="location-badge">当前位置</span>' : '') +
            '</div>';
    });

    document.getElementById('locationList').innerHTML = html;
    openModal('locationModal');
}

function getPossibleNpcsAtLocation(location) {
    var npcs = [];
    location.npcs.forEach(function(type) {
        if (type === 'master') { var m = gameState.npcs.find(function(n) { return n.isMaster; }); if (m) npcs.push(m); }
        else if (type === 'wife') { var w = gameState.npcs.find(function(n) { return (n.role || '').includes('夫人'); }); if (w) npcs.push(w); }
        else if (type === 'male') { npcs = npcs.concat(gameState.npcs.filter(function(n) { return n.gender === '男' && !n.isMaster; })); }
        else if (type === 'servant') { npcs = npcs.concat(gameState.npcs.filter(function(n) { return (n.role || '').includes('嬷嬷') || (n.role || '').includes('丫鬟'); })); }
        else if (type === 'any') { npcs = npcs.concat(gameState.npcs.slice(0, 3)); }
    });
    return npcs;
}

async function gotoLocation(locationId) {
    closeModal('locationModal');
    var location = gameState.locations.find(function(l) { return l.id === locationId; });
    if (!location) return;
    gameState.currentLocation = locationId;
    gameState.actionPoints--;
    gameState._pendingActionRefund = true;
    closeDrawer();

    if (locationId === 'backgate') { openBackgateModal(); return; }

    var possibleNpcs = getPossibleNpcsAtLocation(location);
    var encounterChance = Math.random();

    var prompt = '【前往地点】\n' +
        '玩家' + gameState.playerName + '前往' + location.name + '。\n' +
        '地点描述：' + location.desc + '，当前时段：' + gameState.timeSlot + '\n' +
        (possibleNpcs.length > 0 ? '可能在此的人：' + possibleNpcs.map(function(n) { return n.name + '(' + n.role + ')'; }).join('、') : '此处通常无人') + '\n\n' +
        '请生成：1.前往途中和到达后的场景（100-200字）2.' +
        (encounterChance < 0.5 ? '遇到一个可能在此的人' : encounterChance < 0.7 ? '可能遇到新面孔' : '没有特别遇到谁') + '\n\n' +
        '返回JSON：\n```json\n{"story":"场景描述","encountered":null,' +
        '"npcChanges":[{"name":"NPC名","favorDirection":"up/none","status":"新状态"}],' +
        '"newNpc":null,"discovered":{"type":"rumor/secret/none","content":"发现的内容"}}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        gameState._pendingActionRefund = false;
        var data = parseAIResponse(response);
        if (data) {
            GenerationControl.hide();
            syncStateFromAI(data, response);
            displayStory(data.story || response);
            applyRewards(data);
            if (data.discovered && data.discovered.type !== 'none' && data.discovered.content) {
                if (data.discovered.type === 'rumor') addRumor(data.discovered.content);
                else if (data.discovered.type === 'secret') {
                    if (!gameState.secrets.some(function(s) { return s.content === data.discovered.content; })) {
                        gameState.secrets.push({ content: data.discovered.content, date: gameState.year + '年' + gameState.month + '月', target: data.encountered || '未知' });
                    }
                }
            }
        } else { GenerationControl.hide(); displayStory(response); }
        gameState.conversationHistory.push({ role: 'assistant', content: response });
    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你来到了' + location.name + '，四处看了看...');
    }
    updateAllDisplays();
    updateDrawerActionPoints();
}

// ==================== 后门 ====================
function openBackgateModal() {
    var html = '<div style="font-size:12px;color:var(--text-light);margin-bottom:15px;text-align:center;">后门是与外界联系的通道，但要小心行事</div>' +
        '<div class="action-option" onclick="backgateAction(\'message\')">' +
        '<div class="action-option-title"><svg><use href="#icon-book"/></svg>收取消息</div>' +
        '<div class="action-option-desc">看看有没有家人来信或外面的消息</div></div>';
    if (gameState.silver >= 5) {
        html += '<div class="action-option" onclick="backgateAction(\'bribe\')">' +
            '<div class="action-option-title"><svg><use href="#icon-silver"/></svg>打点门房</div>' +
            '<div class="action-option-desc">花5两银子，让门房帮你留意消息</div>' +
            '<div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗5两，可能获得人脉</div></div>';
    }
    html += '<div class="action-option danger" onclick="backgateAction(\'sneak\')">' +
        '<div class="action-option-title"><svg><use href="#icon-secret"/></svg>偷偷溜出</div>' +
        '<div class="action-option-desc">趁人不注意溜出府去</div>' +
        '<div class="action-option-risk">极高风险，被发现会严厉惩罚</div></div>' +
        '<div style="margin-top:15px;text-align:center;">' +
        '<button class="btn btn-secondary" onclick="closeBackgate()" style="padding:10px 30px;">返回</button></div>';

    document.getElementById('backgateContent').innerHTML = html;
    openModal('backgateModal');
}

async function backgateAction(action) {
    closeModal('backgateModal');
    var actionDesc = '';
    if (action === 'message') actionDesc = '查看是否有消息';
    else if (action === 'bribe') { actionDesc = '打点门房'; gameState.silver -= 5; gameState.monthExpense = (gameState.monthExpense || 0) + 5; }
    else if (action === 'sneak') actionDesc = '偷偷溜出府邸';

    var prompt = '【后门行动】\n' +
        '玩家' + gameState.playerName + '来到后门，' + actionDesc + '。\n' +
        '身份：' + gameState.identity + '，心计：' + gameState.scheme + '，威望：' + gameState.prestige + '\n' +
        (action === 'sneak' ? '【高风险】偷偷溜出府邸，有50%概率被发现。被发现后果严重。\n' : '') +
        '请生成过程和结果（200-300字）。\n' +
        '返回JSON：\n```json\n{"story":"过程描述","success":true,"discovered":false,' +
        '"statDirection":{"prestige":"none"},"newConnection":null,"newRumor":null}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        gameState._pendingActionRefund = false;
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            displayStory(data.story || response);
            if (data.statDirection) applyStatDirection(data.statDirection);
            if (data.discovered && action === 'sneak') {
                gameState.prestige -= 20;
                addRumor(gameState.playerName + '偷偷溜出府被发现了！');
                showFloatNumber(-20);
            }
            if (data.newConnection && !gameState.connections.includes(data.newConnection)) {
                gameState.connections.push(data.newConnection);
            }
            if (data.newRumor) addRumor(data.newRumor);
        } else { displayStory(response); }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你在后门转了转，没什么特别的事...');
    }
    updateAllDisplays();
}

// ==================== 商店 ====================
function openBuyItemModal() {
    var defaultItems = ['jewelry', 'headwear_basic', 'dress', 'shoes_basic', 'tonic', 'gift_normal', 'perfume', 'book_bed', 'silver_needle', 'antidote', 'fertility'];
    var randomItems = gameState.shopRandomItems || [];

    var html = '<div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;color:var(--text-main);">' +
        '托人采买须知：<br>· 你不能亲自外出，需托小厮代买<br>· 可能被吃回扣（价格略高）<br>· 买私密物品有泄露风险</div>' +
        '<div class="shop-money">你的银两：<span style="color:var(--gold)">' + gameState.silver + '两</span></div>';

    if (randomItems.length > 0) {
        html += '<div style="font-size:12px;color:var(--gold);margin:10px 0;padding-bottom:8px;border-bottom:1px dashed var(--gold);">新到好货（限时）</div><div class="shop-grid">';
        randomItems.forEach(function(item) { html += generateShopItemHtml(item); });
        html += '</div>';
    }

    html += '<div style="text-align:center;margin:15px 0;"><button onclick="refreshShopItems()" style="padding:8px 20px;background:var(--gold-light);border:1px solid var(--gold);border-radius:20px;font-size:12px;cursor:pointer;">刷新商品（消耗1两）</button></div>';
    html += '<div style="font-size:12px;color:var(--text-light);margin:10px 0;padding-bottom:8px;border-bottom:1px dashed rgba(47,79,79,0.2);">常规商品</div><div class="shop-grid">';
    defaultItems.forEach(function(itemId) {
        var item = ITEM_DATABASE[itemId];
        if (item) html += generateShopItemHtml(Object.assign({}, item, { id: itemId }));
    });
    html += '</div>';

    document.getElementById('shopItems').innerHTML = html;
    openModal('buyItemModal');
}

function generateShopItemHtml(item) {
    var realPrice = item.price + Math.floor(item.price * 0.1);
    var canAfford = gameState.silver >= realPrice;
    var isPrivate = ['avoid_child', 'book_bed', 'aphrodisiac', 'poison_slow', 'poison_baby'].includes(item.id);
    var isDanger = item.type === 'danger';

    return '<div class="shop-item ' + (!canAfford ? 'disabled' : '') + '">' +
        '<div class="shop-item-icon">' + (item.icon || '📦') + '</div>' +
        '<div class="shop-item-name">' + item.name + '</div>' +
        '<div class="shop-item-desc">' + item.desc + '</div>' +
        '<div class="shop-item-price">' + realPrice + '两</div>' +
        (isPrivate ? '<div style="font-size:10px;color:var(--red-main);margin-bottom:5px;">私密</div>' : '') +
        (isDanger ? '<div style="font-size:10px;color:var(--red-main);margin-bottom:5px;">危险品</div>' : '') +
        '<button class="shop-buy-btn"' + (!canAfford ? ' disabled' : '') +
        ' onclick="buyItem(\'' + item.id + '\',\'' + item.name + '\',' + realPrice + ',\'' + (item.icon || '') + '\',\'' + item.desc + '\',' + isPrivate + ')">购买</button></div>';
}

async function refreshShopItems() {
    if (gameState.silver < 1) { alert('银两不足'); return; }
    gameState.silver -= 1;
    gameState.monthExpense = (gameState.monthExpense || 0) + 1;
    showLoading(true, '打探新货...');

    var prompt = '【随机生成商品】\n请生成2-3个古代背景的商品。\n' +
        '必须是古代真实存在的物品，禁止现代物品。\n' +
        '类别：首饰/衣裳/头饰/补品/药材/技能书/香料/文房四宝\n' +
        '返回JSON：\n```json\n{"items":[{"id":"unique_xxx","name":"古风名","icon":"emoji","type":"equip/use/learn/gift","desc":"效果（20字内）","price":50,"effect":{"beauty":10}}]}\n```';

    try {
        var response = await callAI(prompt);
        var data = parseAIResponse(response);
        if (data && data.items) { gameState.shopRandomItems = data.items; openBuyItemModal(); }
    } catch (error) { console.error('刷新商品失败:', error); }
    showLoading(false);
}

function buyItem(id, name, price, icon, desc, isPrivate) {
    if (gameState.silver < price) { alert('银两不足'); return; }
    gameState.silver -= price;
    gameState.monthExpense = (gameState.monthExpense || 0) + price;
    if (isPrivate && Math.random() < 0.2) {
        addRumor('有人暗中议论：' + gameState.playerName + '托人买了' + name + '...');
        alert('购买成功！\n' + name + ' x1\n\n但似乎走漏了风声...');
    } else {
        alert('购买成功！\n' + name + ' x1');
    }
    var existing = gameState.items.find(function(i) { return i.id === id; });
    if (existing) existing.count++;
    else gameState.items.push({ id: id, name: name, icon: icon, desc: desc, count: 1 });
    closeModal('buyItemModal');
    updateAllDisplays();
}

// ==================== NPC管理 ====================
function openEditNpcModal(npcName) {
    var npc = gameState.npcs.find(function(n) { return n.name === npcName; });
    if (!npc) return;

    document.getElementById('editNpcOriginalName').value = npc.name;
    document.getElementById('editNpcName').value        = npc.name || '';
    document.getElementById('editNpcAge').value         = npc.age || '';
    document.getElementById('editNpcGender').value      = npc.gender || '男';
    document.getElementById('editNpcRole').value        = npc.role || '';
    document.getElementById('editNpcPersonality').value = npc.personality || '';
    document.getElementById('editNpcAppearance').value  = npc.appearance || '';
    document.getElementById('editNpcStatus').value      = npc.status || '';
    document.getElementById('editNpcIsMaster').checked  = npc.isMaster || false;

    document.getElementById('npcEditModalTitle').innerHTML = '<svg><use href="#icon-person"/></svg>编辑：' + npc.name;
    openModal('npcEditModal');
}

function saveNpcEdit() {
    var originalName = document.getElementById('editNpcOriginalName').value;
    var npc = gameState.npcs.find(function(n) { return n.name === originalName; });
    if (!npc) return;

    var newName = document.getElementById('editNpcName').value.trim();
    if (!newName) { alert('请输入姓名'); return; }

    npc.name        = newName;
    npc.age         = parseInt(document.getElementById('editNpcAge').value) || npc.age;
    npc.gender      = document.getElementById('editNpcGender').value;
    npc.role        = document.getElementById('editNpcRole').value;
    npc.personality = document.getElementById('editNpcPersonality').value;
    npc.appearance  = document.getElementById('editNpcAppearance').value;
    npc.status      = document.getElementById('editNpcStatus').value;

    var isMaster = document.getElementById('editNpcIsMaster').checked;
    if (isMaster) {
        gameState.npcs.forEach(function(n) { n.isMaster = false; });
        npc.isMaster = true;
        gameState.master = npc.name;
    } else if (npc.isMaster) {
        npc.isMaster = false;
        gameState.master = '';
    }

    closeModal('npcEditModal');
    updateRelationPanel();
    if (gameState.currentPanel === 'character') updateCharacterPanel();
    alert('保存成功！');
}

function deleteNpc(npcName) {
    if (!confirm('确定要删除「' + npcName + '」吗？\n删除后此人将不再出现在剧情中。')) return;
        var index = gameState.npcs.findIndex(function(n) { 
        return n.name === npcName || n.name.trim() === npcName.trim(); 
    });
    if (index < 0) {
        // 再试模糊匹配
        index = gameState.npcs.findIndex(function(n) {
            return n.name.includes(npcName) || npcName.includes(n.name);
        });
    }
    if (index < 0) { alert('找不到该人物：' + npcName); return; }


    gameState.npcs.splice(index, 1);

    // 1. 清理所有引用
    if (gameState.master === npcName) gameState.master = '';
    gameState.allies = (gameState.allies || []).filter(function(n) { return n !== npcName; });
    gameState.recruitedNpcs = (gameState.recruitedNpcs || []).filter(function(n) { return n !== npcName; });
    gameState.connections = (gameState.connections || []).filter(function(c) { return !c.includes(npcName); });

    // 清理npcAlliances
    if (gameState.npcAlliances) {
        gameState.npcAlliances = gameState.npcAlliances.filter(function(a) {
            return a.members ? !a.members.includes(npcName) : true;
        });
    }

    // 清理调查
    if (gameState.investigations) {
        gameState.investigations = gameState.investigations.filter(function(i) { return i.target !== npcName; });
    }

    // 清理秘密中涉及此人的
    if (gameState.secrets) {
        gameState.secrets = gameState.secrets.filter(function(s) { return s.target !== npcName; });
    }

    // 2. 加入黑名单，防止AI重新生成
    if (!gameState.removedNpcs) gameState.removedNpcs = [];
    if (!gameState.removedNpcs.includes(npcName)) {
        gameState.removedNpcs.push(npcName);
    }

    // 3. 往对话历史注入禁令，让AI知道此人已不存在
    gameState.conversationHistory.push({
        role: 'system',
        content: '【重要通知】「' + npcName + '」已离开府邸（被发卖/离府/死亡），从此刻起绝对不能再出现在任何剧情中。不能说话、不能被提及为活人、不能参与任何事件。如同此人从未存在。'
    });

    updateRelationPanel();
    autoSave();
}


function openAddNpcModal() {
    document.getElementById('addNpcName').value        = '';
    document.getElementById('addNpcAge').value         = '25';
    document.getElementById('addNpcGender').value      = '女';
    document.getElementById('addNpcRole').value        = '';
    document.getElementById('addNpcPersonality').value = '';
    document.getElementById('addNpcAppearance').value  = '';
    openModal('npcAddModal');
}

function saveNewNpc() {
    var name = document.getElementById('addNpcName').value.trim();
    if (!name) { alert('请输入姓名'); return; }
    if (gameState.npcs.find(function(n) { return n.name === name; })) { alert('已存在同名人物'); return; }

    var gender = document.getElementById('addNpcGender').value;
    var personalityStr = (document.getElementById('addNpcPersonality').value || '').toLowerCase();
    var defaultJealousy = 0;
    if (gender === '女') {
        if (personalityStr.includes('妒') || personalityStr.includes('狠') || personalityStr.includes('刻薄')) {
            defaultJealousy = 30 + Math.floor(Math.random() * 30);
        } else if (personalityStr.includes('温柔') || personalityStr.includes('大度')) {
            defaultJealousy = 0;
        } else {
            defaultJealousy = Math.floor(Math.random() * 20);
        }
    }

    var newNpc = {
        name: name,
        age: parseInt(document.getElementById('addNpcAge').value) || 25,
        gender: gender,
        role: document.getElementById('addNpcRole').value || '未知',
        personality: document.getElementById('addNpcPersonality').value || '',
        appearance: document.getElementById('addNpcAppearance').value || '',
        favor: 0, bindng: 0, jealousy: defaultJealousy,
                   desire: (function() {
    var age = parseInt(document.getElementById('addNpcAge').value) || 25;
    var role = document.getElementById('addNpcRole').value || '';
    if (age >= 50) return 0;
    if (/老夫人|太夫人|嬷嬷|婆子|大夫|太医|先生|管家/.test(role)) return 0;
    if (/小厮|书童|长随|家丁|马夫|车夫|门房|伙计|账房|管事/.test(role)) return 0;
    if (/兄|弟|叔|伯|舅|姑父|妹夫|父|爹|公公/.test(role)) return 0;
    if (gender === '女') return 0;
    return 20;
})(),

        possessiveness: 0,

        recentBedCount: 0,
        status: '刚出现在府中',
        isMaster: false, isTemporary: false,
        relations: {}, faction: null,
        beauty: 0, scheme: 0, prestige: 0, bedSkill: 0,
        skills: { music: 0, painting: 0, needlework: 0, cooking: 0, medicine: 0 },
        silver: 0, items: [],
        equipped: { headwear: null, jewelry: null, dress: null, shoes: null },
        healthValue: 80, conditions: [],
        aggressiveness: 50, actionLog: [],
        schedule: { '早': 'main', '日': 'garden', '晚': 'room' },
        discoveredByPlayer: false, _flirtBonus: 0
    };

    gameState.npcs.push(newNpc);
    closeModal('npcAddModal');
    updateRelationPanel();
    alert('「' + name + '」已添加！');
}

// ==================== NPC攻击处理 ====================
async function handleNpcAttack() {
    var a = gameState.npcAction;
    if (!a) return;
     if (a._cachedHtml) {
        document.getElementById('storyContent').innerHTML = a._cachedHtml;
        document.getElementById('storyArea').scrollTop = 0;
        return;
    }

    var actionDescMap = {
        'poison_food': '在你的食物里做了手脚',
        'frame': '在你房间里放了不该有的东西',
        'steal_item': '偷走了你的物品',
        'spread_rumor': '到处散播你的坏话',
        'block_bed': '想方设法阻止你侍寝',
        'report_to_wife': '去主母那里告你的状',
        'verbal_attack': '当众言语羞辱你',
        'block_path': '在路上拦住刁难你',
        'sabotage': '破坏了你的东西',
        'cold_shoulder': '故意冷落排挤你',
        'sarcasm': '阴阳怪气地讽刺你',
        'compete_favor': '在主人面前卖力表现'
    };

    var detected = gameState.scheme >= (a.severity === 'high' ? 120 : a.severity === 'medium' ? 80 : 40);
    var hasInformant = (gameState.recruitedNpcs || []).length > 0;
    var informant = hasInformant ? gameState.recruitedNpcs[0] : null;

    var prompt = '【NPC主动攻击事件】\n' +
        a.actor + '（' + a.actorRole + '）嫉妒值' + a.jealousy + '，' + (actionDescMap[a.action] || '对玩家采取了行动') + '。\n' +
        '严重程度：' + a.severity + '，玩家心计：' + gameState.scheme + '（' + (detected ? '成功察觉' : '未察觉') + '）\n' +
        (informant ? '玩家有内线' + informant + '，可能提前通风报信' : '玩家没有内线') + '\n' +
        '请生成事件场景（200-300字）和3-4个应对选项。\n' +
        '返回JSON：\n```json\n{"story":"事件描写","detected":' + detected + ',' +
        '"detectedBy":' + (informant ? '"' + informant + '通风报信"' : 'null') + ',' +
        '"choices":[' +
        '{"id":"confront","text":"当面质问","hint":"需要证据和威望"},' +
        '{"id":"investigate","text":"暗中调查","hint":"收集证据再反击"},' +
        '{"id":"endure","text":"隐忍不发","hint":"对方会更嚣张"},' +
        '{"id":"report","text":"告诉主人","hint":"没证据可能被视为搬弄是非"}]}\n```';

    // 清屏 + 流式显示到主屏幕
    document.getElementById('storyContent').innerHTML = '';
    document.getElementById('storyArea').scrollTop = 0;
    GameStreaming.startStreaming(false);

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            var html = formatStory(data.story || '');

            html += data.detected ?
                '<div style="background:rgba(46,125,50,0.1);border:1px solid #2E7D32;border-radius:8px;padding:10px;margin:15px 0;font-size:12px;color:#2E7D32;">你察觉到了异常' + (data.detectedBy ? '（' + data.detectedBy + '）' : '') + '</div>' :
                '<div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);border-radius:8px;padding:10px;margin:15px 0;font-size:12px;color:var(--red-main);">你没有察觉到异常...</div>';

            html += '<div style="font-size:12px;color:var(--gold);margin-bottom:10px;">你打算怎么做？</div>';

            (data.choices || []).forEach(function(c) {
                html += '<div class="action-option" onclick="resolveNpcAttack(\'' + c.id + '\',\'' + c.text.replace(/'/g, "\\'") + '\')">' +
                    '<div class="action-option-title">' + c.text + '</div>' +
                    '<div class="action-option-desc">' + (c.hint || '') + '</div></div>';
            });
            a._cachedHtml = html;
            document.getElementById('storyContent').innerHTML = html;
            document.getElementById('storyArea').scrollTop = 0;
            gameState._lastStoryTime = Date.now();
        } else {
            // 解析失败，显示原文+返回
            displayStory(response);
            markNpcActionHandled();
            document.getElementById('storyContent').innerHTML += returnToTurnHtml();
        }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') {
            displayNewTurn();
            updateAllDisplays();
            return;
        }
        GenerationControl.hide();
        displayNewTurn();
        updateAllDisplays();
    }
}

async function resolveNpcAttack(choiceId, choiceText) {
    var a = gameState.npcAction;
    if (!a) return;

    var masterNpc = gameState.npcs.find(function(n) { return n.isMaster; });
    var prompt = '【应对NPC攻击的结果】\n' +
        a.actor + '对你' + a.action + '，你选择了：' + choiceText + '\n' +
        '玩家心计：' + gameState.scheme + '，威望：' + gameState.prestige + '，主人好感：' + (masterNpc ? masterNpc.favor || 0 : 0) + '\n' +
        '请生成结果（200-300字）。\n' +
        '返回JSON：\n```json\n{"story":"结果描写","statDirection":{"prestige":"none"},' +
        '"npcChanges":[{"name":"' + a.actor + '","favorDirection":"none","jealousy":0}],' +
        '"newRumor":null,"startInvestigation":false}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            syncStateFromAI(data, response);
            displayStory(data.story || response);
            addCausality(a.actor + '攻击你', choiceText);
            applyRewards(data);

            if (a.action === 'poison_food') {
                var protected_ = gameState._antidoteProtected &&
                    gameState._antidoteProtectTurn === gameState.year + '_' + gameState.month + '_' + gameState.period;
                if (!protected_ && Math.random() < 0.5) {
                    if (!gameState.conditions) gameState.conditions = [];
                    gameState.conditions.push({
                        type: '慢性中毒', severity: 1, duration: 0,
                        source: a.actor, visible: false, desc: '无明显症状'
                    });
                    addRumor(gameState.playerName + '近来身体不适，不知何故');
                }
            }

            if (data.startInvestigation) {
                if (!gameState.investigations) gameState.investigations = [];
                gameState.investigations.push({
                    target: a.actor, reason: a.action, clues: 1, cluesNeeded: 3,
                    startDate: gameState.year + '年' + gameState.month + '月'
                });
                addRumor('你开始暗中调查' + a.actor + '...');
            }
        } else { displayStory(response); }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('事情暂时过去了...');
    }
     if (gameState.npcAction) gameState.npcAction._cachedHtml = null;
      gameState.npcAction.handled = true;
    document.getElementById('storyContent').innerHTML += returnToTurnHtml();
    gameState._lastStoryTime = Date.now();
    updateAllDisplays();
    autoSave();

}

// ==================== 调查系统 ====================
async function investigateTarget(targetName) {
    if (gameState.actionPoints <= 0) { alert('行动点已用完'); return; }
    var inv = gameState.investigations.find(function(i) { return i.target === targetName; });
    if (!inv) { alert('没有进行中的调查'); return; }

    gameState.actionPoints--;
    updateDrawerActionPoints();
    closeDrawer();

    var hasInformant = (gameState.recruitedNpcs || []).some(function(name) {
        var npc = gameState.npcs.find(function(n) { return n.name === name; });
        return npc && npc.gender === '女';
    });
    var successRate = calculateSchemeSuccess(gameState.scheme, 50, 40 + (hasInformant ? 20 : 0));
    var success = Math.random() * 100 < successRate;

    var prompt = '【调查行动】' + gameState.playerName + '暗中调查' + targetName + '。\n' +
        '调查原因：' + inv.reason + '，已有线索：' + inv.clues + '/' + inv.cluesNeeded + '\n' +
        '本次判定：' + (success ? '成功，发现新线索' : '失败，没有收获') + '\n' +
        '请生成调查场景（150-250字）。\n' +
        '返回JSON：\n```json\n{"story":"调查场景","clueContent":' + (success ? '"发现的线索内容"' : 'null') + ',' +
        '"almostCaught":false,"npcChanges":[]}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            displayStory(data.story || response);
            if (success) {
                inv.clues++;
                if (!inv.clueDetails) inv.clueDetails = [];
                inv.clueDetails.push(data.clueContent || '一条线索');
                addRumor('你对' + targetName + '的调查有了新进展（' + inv.clues + '/' + inv.cluesNeeded + '）');
                if (inv.clues >= inv.cluesNeeded) addRumor('你已掌握' + targetName + '的确凿证据！可以揭发了！');
            }
            if (data.npcChanges) applyNpcChanges(data.npcChanges);
        } else { displayStory(response); if (success) inv.clues++; }
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你四处打探了一番...');
        if (success) inv.clues++;
    }
    updateAllDisplays();
    autoSave();
}

async function exposeTarget(targetName) {
    var inv = gameState.investigations.find(function(i) { return i.target === targetName; });
    if (!inv || inv.clues < inv.cluesNeeded) { alert('证据不足，还不能揭发'); return; }
    if (!confirm('确定要向主人揭发' + targetName + '吗？\n\n你已掌握' + inv.clues + '条证据。')) return;

    var successRate = calculateSchemeSuccess(gameState.scheme, 40, 50 + gameState.prestige / 10);
    var success = Math.random() * 100 < successRate;

    var prompt = '【揭发行动】' + gameState.playerName + '向主人揭发' + targetName + '。\n' +
        '证据：' + (inv.clueDetails || []).join('；') + '\n' +
        '揭发判定：' + (success ? '成功' : '失败') + '\n' +
        '返回JSON：\n```json\n{"story":"揭发场景",' +
        '"statDirection":{"prestige":"' + (success ? 'up' : 'down') + '"},' +
        '"npcChanges":[{"name":"' + targetName + '","favorDirection":"' + (success ? 'down' : 'none') + '",' +
        '"jealousy":' + (success ? -80 : 30) + ',"status":"' + (success ? '被惩罚' : '怀恨在心') + '"}],' +
        '"newRumor":"' + (success ? targetName + '被主人惩罚了' : '揭发未成') + '"}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) { syncStateFromAI(data, response); displayStory(data.story || response); applyRewards(data); }
        else displayStory(response);
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('事情闹了一场...');
    }

    gameState.investigations = gameState.investigations.filter(function(i) { return i.target !== targetName; });
    updateAllDisplays();
    autoSave();
}

// ==================== 与孩子互动 ====================
async function interactWithChild(childName, action) {
    var child = gameState.children.find(function(c) { return c.name === childName; });
    if (!child) return;

    var actionDesc = action === 'play' ? '陪伴孩子玩耍' :
        action === 'teach' ? '教导孩子功课' :
        action === 'train_wen' ? '培养文才' : '培养武艺';

    var prompt = '【与孩子互动】' + actionDesc + '\n' +
        '孩子：' + child.name + '（' + (child.gender === '男' ? '儿子' : '女儿') + '，' + child.age + '岁），健康：' + child.health + '\n' +
        '请生成互动场景（200-300字）。\n' +
        '返回JSON：\n```json\n{"story":"互动场景","childGrowth":{"aspect":"聪慧/活泼/乖巧","desc":"孩子的表现",' +
        '"direction":' + (action.startsWith('train_') ? '"' + (action === 'train_wen' ? '文' : '武') + '"' : 'null') + '},' +
        '"statDirection":{"prestige":"none"}}\n```';

    GameStreaming.startStreaming(false);
    document.getElementById('storyArea').scrollTop = 0;

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            displayStory(data.story || response);
            if (data.childGrowth) {
    child.personality = data.childGrowth.aspect;
    if (data.childGrowth.direction) child.direction = data.childGrowth.direction;
    if (action === 'teach' || action === 'train_wen') updateChildGrowth(childName, 'wen', 8);
    if (action === 'train_wu') updateChildGrowth(childName, 'wu', 8);
    if (action === 'play') updateChildGrowth(childName, 'health', 5);
}

        } else { displayStory(response); }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('你陪' + child.name + '度过了温馨的时光...');
    }
    updateAllDisplays();
    autoSave();
}

// ==================== 发卖事件处理 ====================
async function resolveSellEvent(choice, sellName) {
    var master = gameState.npcs.find(function(n) { return n.isMaster; });

    switch (choice) {
        case 'ignore':
            displayStory('<p>你移开视线，装作没有看见。</p><p>哭声渐远，院门关上，府里又恢复了平静。</p>');
            break;
        case 'buy':
            gameState.silver -= 30;
            gameState.monthExpense = (gameState.monthExpense || 0) + 30;
            var savedNpc = {
                name: sellName, gender: '女', role: '你救下的丫鬟',
                favor: 80, bindng: 0, jealousy: 0, desire: 20,
                possessiveness: 0, recentBedCount: 0,
                status: '被你赎回，感激涕零', isMaster: false,
                beauty: 0, scheme: 0, skills: { music: 0, painting: 0, needlework: 0, cooking: 0, medicine: 0 },
                silver: 0, conditions: [], aggressiveness: 30, actionLog: [],
                schedule: { '早': 'main', '日': 'garden', '晚': 'room' },
                discoveredByPlayer: true, _flirtBonus: 0
            };
            gameState.npcs.push(savedNpc);
            if (!gameState.recruitedNpcs) gameState.recruitedNpcs = [];
            gameState.recruitedNpcs.push(sellName);
            addRumor(gameState.playerName + '花钱赎回了' + sellName);
            addMemory('赎人义举', '你花30两赎回了' + sellName, 'normal');
            displayStory('<p>你取出三十两银子，递到人牙子手中。</p>' +
                '<p>' + sellName + '扑到你脚下，哭道："姐姐大恩大德，此生必报！"</p>' +
                '<p style="color:var(--green-ink);">银两-30，' + sellName + '回来了，好感80。</p>');
            break;
        case 'plead': {
            var success = Math.random() * 100 < Math.min(75, gameState.prestige / 2 + 20);
            if (success && master) {
                var savedNpc2 = {
                    name: sellName, gender: '女', role: '留下来的丫鬟',
                    favor: 60, bindng: 0, jealousy: 0, desire: 20,
                    possessiveness: 0, recentBedCount: 0,
                    status: '承你的情留了下来', isMaster: false,
                    beauty: 0, scheme: 0, skills: { music: 0, painting: 0, needlework: 0, cooking: 0, medicine: 0 },
                    silver: 0, conditions: [], aggressiveness: 30, actionLog: [],
                    schedule: { '早': 'main', '日': 'garden', '晚': 'room' },
                    discoveredByPlayer: true, _flirtBonus: 0
                };
                gameState.npcs.push(savedNpc2);
                master.favor = clamp((master.favor || 0) + 3, -100, 500);
                addRumor(gameState.playerName + '替' + sellName + '求情，主人开恩留下了她');
                displayStory('<p>你寻了个机会，轻声替' + sellName + '说了几句话。</p>' +
                    '<p>' + master.name + '沉吟片刻，挥了挥手："留下吧。"</p>' +
                    '<p style="color:var(--green-ink);">' + sellName + '留下了，好感60。</p>');
            } else {
                displayStory('<p>你鼓起勇气替她说了几句，' + (master ? master.name : '主人') + '却只淡淡道："已经决定了。"</p>');
            }
            break;
        }
        case 'push':
            gameState.prestige -= 5;
            showFloatNumber(-5);
            addRumor('有人说' + gameState.playerName + '在' + sellName + '被卖一事上做了手脚');
            displayStory('<p>你不动声色地说了几句不该说的话，推波助澜。</p>' +
                '<p style="color:var(--red-main);">威望-5，有人看出你的心思了。</p>');
            break;
    }
        document.getElementById('storyContent').innerHTML += returnToTurnHtml();
    gameState._lastStoryTime = Date.now();

    updateAllDisplays();
    autoSave();
}

// ==================== 抽屉行动更新（8级位分）====================
function updateDrawerActions() {
    var config = getTitleConfig();
    var levels = config.levels;
    var identity = gameState.identity;
    var levelIndex = gameState.identityLevel || 3;
    var actionGrid = document.querySelector('#drawerActionArea .action-grid');

    // 基础行动（所有等级都有）
    var html = '<button class="action-btn" onclick="openActionModal(\'serve\')">' +
        '<svg><use href="#icon-tea"/></svg><span>侍奉</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'social\')">' +
        '<svg><use href="#icon-fan"/></svg><span>社交</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'study\')">' +
        '<svg><use href="#icon-book"/></svg><span>学习</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'spy\')">' +
        '<svg><use href="#icon-eye"/></svg><span>打探</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'rest\')">' +
        '<svg><use href="#icon-rest"/></svg><span>休息</span></button>' +
        '<button class="action-btn" onclick="openLocationModal()">' +
        '<svg><use href="#icon-location"/></svg><span>去往</span></button>';

    // 等级0-2：做活
    if (levelIndex <= 2) {
        html += '<button class="action-btn" onclick="openActionModal(\'chore\')">' +
            '<svg><use href="#icon-tea"/></svg><span>做活</span></button>';
    }

    // 等级3（通房）开始有争宠、接近、私会
    if (levelIndex >= 3 && levelIndex <= 5) {
        html += '<button class="action-btn" onclick="openActionModal(\'approach\')">' +
            '<svg><use href="#icon-approach"/></svg><span>接近</span></button>' +
            '<button class="action-btn" onclick="openActionModal(\'flirt\')">' +
            '<svg><use href="#icon-heart"/></svg><span>争宠</span></button>' +
            '<button class="action-btn danger" onclick="openActionModal(\'secret\')">' +
            '<svg><use href="#icon-secret"/></svg><span>私会</span></button>';
    }

    // 等级4（侍妾）开始可以管人
    if (levelIndex >= 4) {
        html += '<button class="action-btn" onclick="openActionModal(\'manage\')">' +
            '<svg><use href="#icon-person"/></svg><span>管人</span></button>';
    }

    // 等级5（姨娘）开始可以外出和比试
    if (levelIndex >= 5) {
        html += '<button class="action-btn" onclick="openActionModal(\'outing\')">' +
            '<svg><use href="#icon-location"/></svg><span>外出</span></button>' +
            '<button class="action-btn" onclick="openActionModal(\'contest\')">' +
            '<svg><use href="#icon-fan"/></svg><span>比试</span></button>';
    }

    // 等级6（侧室）开始可以管家
    if (levelIndex >= 6) {
        html += '<button class="action-btn" onclick="openActionModal(\'household\')">' +
            '<svg><use href="#icon-book"/></svg><span>管家</span></button>';
    }

    // 通用行动
    html += '<button class="action-btn" onclick="openBuyItemModal()">' +
        '<svg><use href="#icon-shop"/></svg><span>采买</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'letter\')">' +
        '<svg><use href="#icon-book"/></svg><span>写信</span></button>' +
        '<button class="action-btn" onclick="openActionModal(\'free\')">' +
        '<svg><use href="#icon-free"/></svg><span>自由</span></button>';
        // ===== 剧本专属行动适配 =====
    if (gameState.storyline && gameState.storylineData) {
        var sd = STORYLINES[gameState.storyline];
        if (sd && sd.customActions) {
            var ca = sd.customActions;

            // 隐藏不合适的行动
            if (ca.hide) {
                ca.hide.forEach(function(actionId) {
                    var regex = new RegExp(
                        '<button[^>]*openActionModal\\(\\\'' + actionId + '\\\'\\)[^>]*>[\\s\\S]*?<\\/button>',
                        'g'
                    );
                    html = html.replace(regex, '');
                });
            }

            // 重命名
            if (ca.labels) {
                Object.keys(ca.labels).forEach(function(actionId) {
                    var label = ca.labels[actionId];
                    var regex = new RegExp(
                        '(<button[^>]*openActionModal\\(\\\'' + actionId + '\\\'\\)[^>]*>)[\\s\\S]*?(<\\/button>)'
                    );
                    html = html.replace(regex, '$1<svg><use href="#icon-' + label.icon + '"/></svg><span>' + label.title + '</span>$2');
                });
            }

            // 添加专属行动
            if (ca.extra) {
                ca.extra.forEach(function(ex) {
                    html += '<button class="action-btn" onclick="' + ex.action + '">' +
                        '<svg><use href="#icon-' + ex.icon + '"/></svg>' +
                        '<span>' + ex.title + '</span></button>';
                });
            }
        }
    }


    actionGrid.innerHTML = html;

}


                        // 使用秘密
                        async function useSecret(index, action) {
                                const secret = gameState.secrets[index];
                                if (!secret) return;

                                const actionNames = { 'threaten': '威胁', 'expose': '告发', 'trade': '交易' };
                                const actionDescs = {
                                    'threaten': '威胁对方就范，让她给你好处或停手',
                                    'expose': '将秘密告诉某人，让当事人倒霉',
                                    'trade': '用秘密换取好处或对方的秘密'
                                };

                                // 三个动作都先选对象
                                const targets = action === 'expose'
                                    ? gameState.npcs  // 告发：可以告诉任何人
                                    : gameState.npcs.filter(n => n.name !== secret.target); // 威胁/交易：排除当事人自己

                                let html = `
<div style="font-size:13px;color:var(--text-light);margin-bottom:12px;">
    ${actionDescs[action]}，选择对象：
</div>
<div style="background:var(--bg-cream);border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;">
    📜 ${secret.content}<br>
    <span style="color:var(--text-light);">涉及：${secret.target}</span>
</div>`;

                                targets.forEach(npc => {
                                    let hint = '';
                                    if (action === 'threaten') {
                                        hint = npc.name === secret.target ? '直接威胁当事人' : `借${npc.name}之手施压`;
                                    } else if (action === 'expose') {
                                        hint = npc.isMaster ? '告诉主人，效果最强' : `告诉${npc.name}，让她知道此事`;
                                    } else {
                                        hint = npc.isMaster ? '换赏赐或好感' : (npc.jealousy || 0) > 50 ? '对方嫉妒高，很乐意' : '换好感或对方秘密';
                                    }

                                    html += `
<div class="action-option" onclick="executeSecretAction(${index}, '${action}', '${npc.name}')">
    <div class="action-option-title">${npc.name}（${npc.role}）</div>
    <div class="action-option-desc">${hint}</div>
</div>`;
                                });

                                document.getElementById('actionModalTitle').innerHTML = `🔒 ${actionNames[action]}`;
                                document.getElementById('actionModalContent').innerHTML = html;
                                openModal('actionModal');
                            }
    async function executeSecretAction(secretIndex, action, targetName) {
        closeModal('actionModal');
         showGameView(); 
        const secret = gameState.secrets[secretIndex];
        if (!secret) return;

        const target = gameState.npcs.find(n => n.name === targetName);
        if (!target) return;

        const actionNames = { 'threaten': '威胁', 'expose': '告发', 'trade': '交易' };

        const prompt = `【使用秘密：${actionNames[action]}】

玩家对${targetName}（${target.role}）使用秘密。

秘密内容：${secret.content}
涉及人物：${secret.target}
使用方式：${actionNames[action]}
对象：${targetName}，性格${target.personality || '未知'}，好感${target.favor || 0}

玩家属性：
- 心计：${gameState.scheme}（${gameState.scheme >= 200 ? '高，容易成功' : gameState.scheme >= 100 ? '中等' : '低，可能弄巧成拙'}）
- 威望：${gameState.prestige}

${action === 'threaten' ? `威胁：让${targetName}就范，给好处或停止针对玩家` : ''}
${action === 'expose' ? `告发：把秘密告诉${targetName}，让${secret.target}倒霉` : ''}
${action === 'trade' ? `交易：用秘密换取${targetName}的好处或对方的秘密` : ''}

请生成过程（300-400字），包括结果和后续影响。

返回JSON：
\`\`\`json
{
    "story": "过程描写",
    "success": true,
    "statChanges": {"prestige": 0, "silver": 0},
    "npcChanges": [
        {"name": "${targetName}", "favor": 0, "jealousy": 0},
        {"name": "${secret.target}", "favor": 0, "jealousy": 0}
    ],
    "newRumor": null,
    "newSecret": null,
    "consequence": null
}
\`\`\``;

        document.getElementById('storyContent').innerHTML = '';
        GameStreaming.startStreaming(false);

        try {
            const response = await callAIStreaming(prompt);
            GenerationControl.hide();
            const data = parseAIResponse(response);
            if (data) {
                displayStory(data.story || response);
                applyRewards(data);
                if (data.consequence) {
                    gameState.upcomingEvents.push({ time: '近日', desc: data.consequence });
                }
                addCausality('使用秘密：' + actionNames[action], targetName);
            } else {
                displayStory(response);
            }
            gameState.secrets.splice(secretIndex, 1);
        } catch (e) {
            if (e.message === 'USER_CANCELLED') return;
            GenerationControl.hide();
            displayStory('事情暂时过去了...');
            gameState.secrets.splice(secretIndex, 1);
        }

        updateAllDisplays();
        autoSave();
    }

    
    

    // ==================== 重试上次行动 ====================
async function retryLastAction() {
    var actionType = gameState._lastActionType;
    var target = gameState._lastActionTarget;
    if (!actionType) {
        alert('没有可重试的行动');
        return;
    }
    // 清除重试标记
    gameState._lastActionType = null;
    gameState._lastActionTarget = null;
    // 重新执行（executeAction 会重新扣行动点）
    await executeAction(actionType, target);
}

// ==================== 流产系统 ====================
async function attemptMiscarriage(method) {
    if (!gameState.isPregnant) { alert('你目前没有怀孕'); return; }
    
    var monthsPregnant = gameState.pregnantMonth || 1;
    var methodName = method === 'herb' ? '服用落胎药' : '假装意外小产';
    
    if (method === 'herb') {
        if (!confirm('确定要服落胎药吗？\n\n怀孕' + monthsPregnant + '月\n健康会大幅下降（-30~-50）\n' +
            (monthsPregnant >= 6 ? '⚠️ 月份较大，有生命危险！' : '会伤身体'))) return;
    } else {
        if (gameState.scheme < 80) { alert('心计不足80，无法伪装意外'); return; }
        if (!confirm('确定要假装意外小产吗？\n\n心计' + gameState.scheme + '，' +
            (gameState.scheme >= 150 ? '把握较大' : '可能被识破'))) return;
    }
    
    closeModal('actionModal');
    
    // ★ 立即更新状态（不依赖AI）
    gameState.isPregnant = false;
    gameState.pregnantMonth = 0;
    gameState._pendingBirth = false;
    
    // 健康惩罚
    var healthLoss = method === 'herb' ? (20 + monthsPregnant * 5) : (10 + monthsPregnant * 3);
    gameState.healthValue = Math.max(5, gameState.healthValue - healthLoss);
    updateHealthStatus();
    
    // AI生成场景
    var prompt = '【流产事件】\n' +
        gameState.playerName + '怀孕' + monthsPregnant + '月，选择了' + methodName + '。\n' +
        '方式：' + (method === 'herb' ? '偷偷服下落胎药' : '故意摔倒/受凉伪装意外') + '\n' +
        '心计：' + gameState.scheme + '，健康损失：' + healthLoss + '\n' +
        (method === 'accident' ? '成功伪装概率：' + Math.min(90, gameState.scheme / 2) + '%\n' : '') +
        '请生成流产场景（200-400字），描写过程、痛苦、周围人的反应。\n\n' +
        '⚠️ 流产已经确定发生了，不要写成"没有流掉"！\n\n' +
        '返回JSON：\n```json\n{\n' +
        '  "story": "流产场景描写",\n' +
        '  "miscarriage": true,\n' +
        '  "discovered": ' + (method === 'accident' ? 'false' : 'true') + ',\n' +
        '  "npcChanges": [{"name":"NPC名","favor":0,"status":"反应"}],\n' +
        '  "newRumor": "相关传闻"\n}\n```';
    
    gameState.actionPoints--;
    updateActionPoints();
    closeDrawer();
    
    document.getElementById('storyContent').innerHTML = '';
    GameStreaming.startStreaming(false);
    
    try {
        gameState.conversationHistory.push({ role: 'user', content: prompt });
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        if (data) {
            // 强制确保状态正确（不管AI回什么）
            gameState.isPregnant = false;
            gameState.pregnantMonth = 0;
            
            syncStateFromAI(data, response);
            displayStory(data.story || response);
            applyRewards(data);
            
            // 再次强制（防止syncStateFromAI误恢复）
            gameState.isPregnant = false;
            gameState.pregnantMonth = 0;
        } else {
            displayStory(response);
        }
        gameState.conversationHistory.push({ role: 'assistant', content: response });
        
        // 注入历史，让AI记住
        gameState.conversationHistory.push({
            role: 'system',
            content: '【状态更新】' + gameState.playerName + '已经流产，当前未怀孕。后续剧情不要再提她怀孕。'
        });
        
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('<p>一阵剧痛袭来...你失去了腹中的孩子。</p>' +
            '<p style="color:var(--red-main);">健康-' + healthLoss + '</p>');
    }
    
    addRumor(gameState.playerName + '不幸小产了...');
    addMemory('小产', '怀孕' + monthsPregnant + '月时小产', 'child');
    
    updateAllDisplays();
    autoSave();
}
async function refuseBed() {
    var master = gameState.npcs.find(function(n) { return n.isMaster; });
    if (!master) return;
    
    var reason = gameState.isPregnant ? '以身孕不适为由' : '装病推辞';
    var riskLevel = gameState.isPregnant && gameState.pregnantMonth >= 5 ? '低' : '高';
    
    if (!confirm('确定要推辞侍寝吗？\n\n方式：' + reason + '\n风险：' + riskLevel + 
        '\n\n可能后果：\n· 主人不高兴（好感-5~-20）\n· 被怀疑装病\n' +
        (gameState.isPregnant ? '· 怀孕期间推辞比较合理' : '· 非孕期推辞风险较高'))) {
        return;
    }
    
    // 根据情况计算后果
    var favorLoss = gameState.isPregnant ? -3 : -15;
    var bindngLoss = gameState.isPregnant ? 0 : -5;
    
    master.favor = clamp((master.favor || 0) + favorLoss, -100, 500);
    master.bindng = clamp((master.bindng || 0) + bindngLoss, 0, 500);
    if (master.favorMap) {
        master.favorMap[gameState.playerName] = clamp(
            (master.favorMap[gameState.playerName] || 0) + favorLoss, 0, 500
        );
    }
    
    var storyText = '';
    if (gameState.isPregnant) {
        storyText = '<p>你轻抚着微微隆起的小腹，柔声道："爷，今夜妾身身子有些不适..."</p>' +
            '<p>' + master.name + '看了你一眼，点点头："既如此，好生歇着吧。"</p>' +
            '<p style="color:var(--text-light);font-size:12px;">主人好感' + favorLoss + '</p>';
    } else {
        storyText = '<p>你咳了两声，做出病恹恹的样子："爷恕罪，妾身今日身子不爽利..."</p>' +
            '<p>' + master.name + '皱了皱眉，' + 
            ((master.favor || 0) >= 150 ? '虽然有些失望，但还是体贴道："那就好好休息。"' :
            '面色微沉："哦？那便算了。"说罢转身离去。') + '</p>' +
            '<p style="color:var(--red-main);font-size:12px;">主人好感' + favorLoss + '，羁绊' + bindngLoss + '</p>';
        
        // 非孕期推辞可能被怀疑
        if (Math.random() < 0.3) {
            addRumor(gameState.playerName + '推辞侍寝，有人说她是装病');
            storyText += '<p style="color:var(--red-main);font-size:11px;">⚠️ 有人在背后议论你装病</p>';
        }
    }
    
    displayStory(storyText);
    
    // 不计入侍寝，直接进下一旬
    document.getElementById('storyContent').innerHTML += 
        '<button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;margin-top:15px;">进入下一旬 →</button>';
    
    updateAllDisplays();
    autoSave();
}


 async function handleReviewChoice(choiceId, choiceText) {
        closeModal('actionModal');

        const prompt = `【考核结果】
${gameState.playerName}选择了：${choiceText}

请生成结果（100-200字）。

返回JSON：
\`\`\`json
{
    "story": "结果",
    "statChanges": {"prestige": ${choiceId === 'strict' ? 10 : choiceId === 'favor' ? -5 : 0}},
    "npcChanges": []
}
\`\`\``;

        GameStreaming.startStreaming(false);

        try {
            const response = await callAIStreaming(prompt);
            GenerationControl.hide();
            const data = parseAIResponse(response);
            if (data) {
                displayStory(data.story || response);
                applyRewards(data);
            } else {
                displayStory(response);
            }
        } catch (e) {
            if (e.message === 'USER_CANCELLED') return;
            GenerationControl.hide();
            displayStory('考核顺利完成。');
            if (choiceId === 'strict') gameState.prestige += 10;
        }

        updateAllDisplays();
        autoSave();
    }
async function triggerPlayerEnding(endingId) {
    var endings = checkPlayerEndings();
    var ending = endings.find(function(e) { return e.id === endingId; });
    if (!ending) { alert('找不到该结局'); return; }
    if (!ending.isUnlocked) { alert('该结局条件尚未达成'); return; }

    if (!confirm('确定选择「' + ending.title + '」作为你的结局吗？\n\n这将结束本局游戏。')) return;

    closeModal('destinyModal');
    GenerationControl.show('正在书写结局...');

    var master = gameState.npcs.find(function(n) { return n.isMaster; });

    var prompt = '【生成结局】\n\n' +
        '玩家选择了结局：' + ending.title + '\n' +
        '结局类型：' + ending.category + '\n' +
        '结局简述：' + ending.desc + '\n\n' +
        '玩家信息：\n' +
        '- 姓名：' + gameState.playerName + '，身份：' + gameState.identity + '\n' +
        '- 年龄：' + gameState.age + '岁\n' +
        '- 主人：' + (master ? master.name : '无') + '，好感' + (master ? master.favor : 0) + '，羁绊' + (master ? master.bindng : 0) + '\n' +
        '- 子嗣：' + gameState.children.length + '人\n' +
        '- 银两：' + gameState.silver + '两\n' +
        '- 在府' + gameState.year + '年\n\n' +
        '请根据以上信息，写一段完整的结局故事（400-600字）。\n' +
        '要有仪式感，要回顾这些年的经历，要有感人的细节。\n\n' +
        '返回JSON：\n```json\n{\n' +
        '    "story": "结局故事全文"\n' +
        '}\n```';

    try {
        var response = await callAIStreaming(prompt);
        GenerationControl.hide();
        var data = parseAIResponse(response);
        var storyText = data ? (data.story || response) : response;

        showEnding({
            type: ending.category,
            title: ending.title,
            desc: storyText,
            isAuto: false
        });

    } catch (e) {
        GenerationControl.hide();
        if (e.message === 'USER_CANCELLED') return;
        console.error('结局生成失败:', e);

        showEnding({
            type: ending.category,
            title: ending.title,
            desc: ending.desc,
            isAuto: false
        });
    }
}

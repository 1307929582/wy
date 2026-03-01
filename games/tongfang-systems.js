function addItemToInventory(itemId, count = 1, itemInfo = null) {
            const existing = gameState.items.find(i => i.id === itemId);
            if (existing) {
                existing.count += count;
            } else {
                const itemData = ITEM_DATABASE[itemId] || itemInfo || {};
                gameState.items.push({
                    id: itemId,
                    name: itemData.name || itemId,
                    icon: itemData.icon || '📦',
                    desc: itemData.desc || '',
                    count: count
                });
            }
            console.log('物品添加:', itemId, count); // 调试用
        }

function addRumor(text) {
                if (!text) return;
                // 去重：完全相同的不加
                if (gameState.rumors.includes(text)) return;
                // 相似去重：前20个字相同的不加
                const prefix = text.substring(0, 20);
                if (gameState.rumors.some(r => r.substring(0, 20) === prefix)) return;

                gameState.rumors.unshift(text);
                if (gameState.rumors.length > 15) gameState.rumors.pop();
            }

function removeItemFromInventory(itemId, count = 1) {
        const item = gameState.items.find(i => i.id === itemId);
        if (item) {
            item.count -= count;
            if (item.count <= 0) {
                gameState.items = gameState.items.filter(i => i.id !== itemId);
            }
        }
    }


   






async function sellCraftItem(itemId, basePrice) {
            const item = gameState.items.find(i => i.id === itemId);
            if (!item) return;
            closeModal('actionModal');

            // 心计影响价格和被发现概率
            const schemeBonus = Math.floor(gameState.scheme / 50);
            const finalPrice = basePrice + schemeBonus;
            const detectChance = Math.max(5, 30 - Math.floor(gameState.scheme / 10));
            const detected = Math.random() * 100 < detectChance;

            removeItemFromInventory(itemId, 1);

            if (detected) {
                // 被发现
                gameState.prestige = clamp(gameState.prestige - 10, -500, 500);
                addRumor(`${gameState.playerName}私带东西出府被发现了！`);
                displayStory(`
            <p>事情没有你想得那么顺利。</p>
            <p>管事的眼尖，在后门发现了你托人带出去的东西，当场没收，还狠狠训斥了你一番。</p>
            <p style="color:var(--red-main);font-size:12px;">东西被没收，威望-10。</p>
        `);
            } else {
                // 成功卖出
                gameState.silver += finalPrice;
                showFloatNumber(finalPrice);

                // 名气积累
                const skillType = itemId.includes('nw') ? '女红' :
                    itemId.includes('paint') ? '书画' : '厨艺';
                if (!gameState._craftSellCount) gameState._craftSellCount = {};
                gameState._craftSellCount[skillType] = (gameState._craftSellCount[skillType] || 0) + 1;

                // 卖了3次同类型触发名气事件
                if (gameState._craftSellCount[skillType] === 3) {
                    addRumor(`外面有人在打听${gameState.playerName}做的${skillType}作品，颇有名气`);
                    gameState.prestige = clamp(gameState.prestige + 5, -500, 500);
                }

                displayStory(`
            <p>你托心腹悄悄将东西带出府去，没过两日便传来消息：卖出去了。</p>
            <p>那沉甸甸的银钱偷偷塞到你手里，你心里不由得踏实了几分。</p>
            <p style="color:var(--green-ink);font-size:12px;">
                卖出${item.name}，得银${finalPrice}两
                ${schemeBonus > 0 ? `（心计加成+${schemeBonus}两）` : ''}
            </p>
        `);
            }
            updateAllDisplays();
            autoSave();
        }


 async function handleBirthEvent() {
            document.getElementById('storyContent').innerHTML = '';
            gameState._isBedPhase = false;

                GameStreaming.startStreaming(false);

                const birthPrompt = `【生产事件】
玩家${gameState.playerName}即将生产！

当前状态：
- 身份：${gameState.identity}
- 健康：${gameState.healthValue}
- 与主人关系：好感${gameState.npcs.find(n => n.isMaster)?.favor || 0}
- 正室态度：${(findWife()?.jealousy || 0) > 100 ? '嫉妒敌视' : '尚可'}
${gameState.pregnantTwins ? '⚠️ 这是双胞胎！请生成两个孩子！' : ''}

请生成生产场景和结果（400-600字），包括：
1. 生产过程（顺产/难产）
2. 是男是女
3. 孩子取名
4. 府中各人的反应
5. 是否发生意外（正室抱走孩子、孩子体弱等）
返回JSON：
\`\`\`json
{
    "story": "生产场景描写",
    "children": [
        {
            "name": "孩子名字",
            "gender": "男/女",
            "father": "${gameState.lastBedPartner || gameState.master}",
            "health": "健康/体弱",
            "takenBy": null
        }${gameState.pregnantTwins ? `,
        {
            "name": "第二个孩子名字",
            "gender": "男/女",
            "father": "${gameState.lastBedPartner || gameState.master}",
            "health": "健康/体弱",
            "takenBy": null
        }` : ''}
    ],
    "difficulty": "顺产/难产",
    "statChanges": {
        "prestige": 0,
        "healthValue": -20
    },
    "identityChange": null,
    "npcChanges": [
        {"name": "NPC名", "favor": 0, "jealousy": 0}
    ],
    "event": null
}
\`\`\``;

                try {
                    const response = await callAIStreaming(birthPrompt);
                    GenerationControl.hide();
                    const data = parseAIResponse(response);

                    if (data) {
                        displayStory(data.story || response);

                                            const childrenToAdd = [];
                        if (data.children && Array.isArray(data.children)) {
                            childrenToAdd.push(...data.children);
                        } else if (data.child) {
                            childrenToAdd.push(data.child);
                        }

                                                if (childrenToAdd.length > 0) {
                            childrenToAdd.forEach((childData, idx) => {
                                const aiName = childData.name || '小宝';
                                const inputName = prompt(
                                    `🎉 恭喜！你生下了${childrenToAdd.length > 1 ? '第' + (idx+1) + '个' : '一个'}${childData.gender === '男' ? '儿子' : '女儿'}！\n\n请为孩子取名（AI建议：${aiName}）：`,
                                    aiName
                                );
                                const finalName = (inputName && inputName.trim()) ? inputName.trim() : aiName;
                                const child = {
                                    name: finalName,

                                    gender: childData.gender,
                                    father: childData.father || gameState.master,
                                    age: 0,
                                    health: childData.health || '健康',
                                    takenBy: childData.takenBy,
                                    born: `${gameState.year}年${gameState.month}月`
                                };
                                gameState.children.push(child);

                                if (child.gender === '男') {
                                    gameState.prestige += 30;
                                    addRumor(`${gameState.playerName}诞下麟儿${child.name}，府中大喜！`);
                                } else {
                                    gameState.prestige += 10;
                                    addRumor(`${gameState.playerName}诞下千金${child.name}。`);
                                }

                                if (child.takenBy) {
                                    addRumor(`${child.name}被${child.takenBy}抱去抚养...`);
                                    child.status = `养在${child.takenBy}名下`;
                                }
                            });

                            const isTwins = childrenToAdd.length >= 2;
                            addMemory(isTwins ? '喜得双生' : '喜得贵子',
                                isTwins ? `你诞下了双生子：${childrenToAdd.map(c => c.name).join('和')}。`
                                    : `你诞下了${childrenToAdd[0].gender === '男' ? '麟儿' : '千金'}${childrenToAdd[0].name}。`,
                                'child');

                            gameState.isPregnant = false;
                            gameState.pregnantMonth = 0;
                            gameState._postBirthCooldown = 9; // ★ 产后9旬（3个月）冷却

                            const hasSon = childrenToAdd.some(c => c.gender === '男');
                            if (hasSon) {
                                const config = getTitleConfig();
                                const levels = config.levels;
                                if (gameState.identityLevel === 0) {
                                    gameState.identityLevel = 1;
                                    gameState.identity = levels[1];
                                    addRumor(`${gameState.playerName}母凭子贵，被抬为${levels[1]}！`);
                                }
                            }
                        }


                        if (data.statChanges) applyStatChanges(data.statChanges);
                        if (data.npcChanges) applyNpcChanges(data.npcChanges);
                        if (data.identityChange) {
                            gameState.identity = data.identityChange;
                        }

                        if (data.event) {
                            gameState.upcomingEvents.push({
                                time: '近日',
                                desc: data.event
                            });
                        }

                    } else {
                        displayStory(response);
                    }

                } catch (error) {
                    GenerationControl.hide();
                    if (error.message === 'USER_CANCELLED') {
                        // 取消不处理生产，保持怀孕状态
                        displayStory('<p style="color:var(--text-light);text-align:center;">已取消，可在下一旬继续。</p>');
                        updateAllDisplays();
                        return;
                    }
                    console.error('生产事件生成失败:', error);
                    

                                        const _gender = Math.random() > 0.5 ? '男' : '女';
                    const _surname = (gameState.master || '').substring(0, 1) || '萧';
                    const _suggest = _surname + (_gender === '男' ? '承安' : '婉仪');
                    const _input = prompt(`🎉 你生下了${_gender === '男' ? '儿子' : '女儿'}！\n请取名：`, _suggest);
                    const defaultChild = {
                        name: (_input && _input.trim()) ? _input.trim() : _suggest,
                        gender: _gender,

                        father: gameState._birthFather || gameState.master,

                        age: 0,
                        health: '健康',
                        born: `${gameState.year}年${gameState.month}月`
                    };
                    gameState.children.push(defaultChild);
                    gameState.isPregnant = false;
                    gameState.pregnantMonth = 0;
                     gameState._postBirthCooldown = 9; // ★ 产后冷却
                    displayStory('你顺利生下了孩子...');
                }

                autoSave();
                gameState.pregnantTwins = false;
                updateAllDisplays();
            }


function updateChildGrowth(childName, aspect, value) {
        const child = gameState.children.find(c => c.name === childName);
        if (!child) return;
        if (!child.growth) child.growth = { wen: 0, wu: 0, health: 50 };
        if (aspect === 'wen') child.growth.wen = Math.min(100, (child.growth.wen || 0) + value);
        if (aspect === 'wu') child.growth.wu = Math.min(100, (child.growth.wu || 0) + value);
        if (aspect === 'health') child.growth.health = clamp((child.growth.health || 50) + value, 0, 100);
    }

function checkChildMilestone() {
        gameState.children.forEach(child => {
            if (child.takenBy) return;
            if (child.age === 6 && !child._enlightened) {
                child._enlightened = true;
                gameState.turnEvent = {
                    type: 'opportunity',
                    source: child.name,
                    title: `${child.name}到了启蒙年纪`,
                    desc: `该为${child.name}选择人生方向了`,
                    detail: `${child.name}已经6岁，是时候决定培养方向`,
                    isChildEvent: true,
                    childName: child.name
                };
            }
            // 10岁检查成长结果
            if (child.age === 10 && !child._growthChecked) {
                child._growthChecked = true;
                const g = child.growth || { wen: 0, wu: 0, health: 50 };
                let achievement = '';
                if (g.wen >= 60) achievement = '文才出众';
                else if (g.wu >= 60) achievement = '习武有成';
                else if (g.health >= 80) achievement = '身强体健';
                else achievement = '平平无奇';
                child.achievement = achievement;
                addRumor(`${child.name}已十岁，${achievement}，府中都在夸`);
                if (achievement !== '平平无奇') gameState.prestige += 10;
            }
        });
    }

function checkChildTaken() {
    const wife = findWife();
    if (!wife) return;

    // ★ 冷却期：上次抢孩子后6旬内不再触发
    if (gameState._childTakenCooldown && gameState._childTakenCooldown > 0) {
        gameState._childTakenCooldown--;
        return;
    }

    const wifeFavor = wife.favor || 0;
    const wifeJealousy = wife.jealousy || 0;

    gameState.children.forEach(child => {
        if (child.takenBy) return;
        if (child.age < 1) return;

        // ★ 降低概率：原来15/5太高了
        const isSon = child.gender === '男';
        const baseChance = isSon ? 5 : 2;
        const jealousyBonus = Math.floor(wifeJealousy / 50);  // 原来/20，改为/50
        const totalChance = baseChance + jealousyBonus;

        // ★ 好感高时不会抢
        if (wifeFavor >= 80) return;

        if (Math.random() * 100 < totalChance) {
            child.takenBy = wife.name;
            child.status = `被${wife.name}抱去抚养`;

            // ★ 触发后进入6旬冷却
            gameState._childTakenCooldown = 6;

            gameState.turnEvent = {
                type: 'danger',
                source: wife.name,
                title: `${wife.name}抱走了${child.name}`,
                desc: `${child.name}被强行抱走，以后养在${wife.name}名下`,
                detail: `${wife.name}以"妾室所出子嗣应由正室教养"为由，将${child.name}带走`,
                isChildTaken: true,
                childName: child.name,
                wifeName: wife.name
            };
            addRumor(`${wife.name}将${gameState.playerName}的孩子${child.name}抱去抚养了`);
        }
    });
}

async function tryGetChildBack(childName) {
        const child = gameState.children.find(c => c.name === childName);
        if (!child || !child.takenBy) return;

        const master = gameState.npcs.find(n => n.isMaster);
        const wife = gameState.npcs.find(n => n.name === child.takenBy);

        // 要回孩子的方式
        let html = `
    <div style="font-size:13px;color:var(--text-main);margin-bottom:15px;line-height:1.6;">
        ${child.name}被养在${child.takenBy}名下，你想把孩子要回来。
    </div>`;

        // 求主人
        if ((master?.favor || 0) >= 150) {
            html += `
        <div class="action-option" onclick="resolveGetChild('ask_master','${childName}')">
            <div class="action-option-title">
                <svg><use href="#icon-person"/></svg>
                求${master?.name}出面
            </div>
            <div class="action-option-desc">请主人做主，让孩子回到你身边</div>
            <div style="font-size:10px;color:var(--gold);margin-top:4px;">
                需要好感≥150（当前${master?.favor || 0}）
            </div>
        </div>`;
        }

        // 哭求正室
        if ((wife?.favor || 0) >= 50) {
            html += `
        <div class="action-option" onclick="resolveGetChild('beg_wife','${childName}')">
            <div class="action-option-title">
                <svg><use href="#icon-tea"/></svg>
                亲自去求${child.takenBy}
            </div>
            <div class="action-option-desc">低声下气去求她，答应她的条件</div>
            <div style="font-size:10px;color:var(--gold);margin-top:4px;">
                需要好感≥50（当前${wife?.favor || 0}）
            </div>
        </div>`;
        }

        // 用把柄要挟
        const wifeSecret = gameState.secrets.find(s => s.target === child.takenBy);
        if (wifeSecret) {
            html += `
        <div class="action-option danger" onclick="resolveGetChild('threaten','${childName}')">
            <div class="action-option-title">
                <svg><use href="#icon-secret"/></svg>
                用把柄要挟${child.takenBy}
            </div>
            <div class="action-option-desc">以你掌握的秘密逼她还孩子</div>
            <div style="font-size:10px;color:var(--red-main);margin-top:4px;">
                ⚠️ 高风险，被反咬后果严重
            </div>
        </div>`;
        }

        // 暂时接受
        html += `
    <div class="action-option" onclick="closeModal('actionModal')">
        <div class="action-option-title">暂时接受</div>
        <div class="action-option-desc">先忍下来，等待时机</div>
    </div>`;

        document.getElementById('actionModalTitle').innerHTML = `👶 要回${childName}`;
        document.getElementById('actionModalContent').innerHTML = html;
        openModal('actionModal');
    }
async function resolveGetChild(method, childName) {
        closeModal('actionModal');
        const child = gameState.children.find(c => c.name === childName);
        if (!child) return;

        const master = gameState.npcs.find(n => n.isMaster);
        const wife = gameState.npcs.find(n => n.name === child.takenBy);

        const methodDesc = {
            'ask_master': `求${master?.name}出面做主`,
            'beg_wife': `亲自去求${child.takenBy}`,
            'threaten': `用把柄要挟${child.takenBy}`
        };

        const successRates = {
            'ask_master': Math.min(80, (master?.favor || 0) / 3),
            'beg_wife': Math.min(70, (wife?.favor || 0) / 2),
            'threaten': Math.min(75, gameState.scheme / 3)
        };

        const success = Math.random() * 100 < (successRates[method] || 50);

        const prompt = `【要回孩子】
${gameState.playerName}试图要回被${child.takenBy}抱走的孩子${childName}。
方式：${methodDesc[method]}
结果：${success ? '成功' : '失败'}

相关信息：
- 主人好感：${master?.favor || 0}
- ${child.takenBy}好感：${wife?.favor || 0}
- 玩家心计：${gameState.scheme}

请生成过程（300-400字）。

返回JSON：
\`\`\`json
{
    "story": "过程描写",
    "success": ${success},
    "statChanges": {"prestige": ${success ? 5 : -5}},
    "npcChanges": [
        {"name": "${child.takenBy}", "favor": ${success ? -10 : 5}, "jealousy": ${success ? 10 : -5}}
    ],
    "newRumor": null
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
                if (success || data.success) {
                    child.takenBy = null;
                    child.status = '重回你身边';
                    addRumor(`${childName}回到${gameState.playerName}身边了`);
                    addMemory('要回孩子', `历经波折，${childName}终于回到你身边`, 'child');
                }
            } else {
                displayStory(response);
            }
        } catch (e) {
            if (e.message === 'USER_CANCELLED') return;
            GenerationControl.hide();
            displayStory('事情暂时没有结果...');
        }
        updateAllDisplays();
        autoSave();
    }

function addSecret(content, target, level = 'hearsay') {
                // 去重
                if (gameState.secrets.some(s => s.content === content)) return;

                gameState.secrets.push({
                    content,
                    target: target || '未知',
                    date: `${gameState.year}年${gameState.month}月`,
                    level: level, // hearsay / evidence
                    expiresIn: level === 'hearsay' ? 3 : null, // 道听途说3旬过期
                    used: false
                });
            }


 async function upgradeSecret(index) {
    const secret = gameState.secrets[index];
    if (!secret || secret.level === 'evidence') return;

    if (gameState.actionPoints <= 0) {
        alert('需要消耗1个行动点来收集实证');
        return;
    }

    gameState.actionPoints--;
    updateDrawerActionPoints();

    const target = gameState.npcs.find(n => n.name === secret.target);

    const prompt = `【调查取证】
${gameState.playerName}试图为一个秘密寻找实证。

秘密内容：${secret.content}
涉及人物：${secret.target}（${target ? target.role + '，性格' + (target.personality || '未知') : '信息不详'}）
玩家心计：${gameState.scheme}

请生成调查过程（200-300字）：
- 去哪里找证据（翻东西、跟踪、收买下人等）
- 遇到什么困难或惊险
- 有没有差点被人发现

成功率参考：${Math.min(85, 30 + gameState.scheme / 4)}%

返回JSON：
\`\`\`json
{
    "story": "调查过程描写",
    "success": true,
    "discovered": false,
    "statChanges": {"scheme": 2},
    "npcChanges": [],
    "newRumor": null
}
\`\`\``;

    showGameView();
    document.getElementById('storyContent').innerHTML = '';
    GameStreaming.startStreaming(false);

    try {
        const response = await callAIStreaming(prompt);
        GenerationControl.hide();
        const data = parseAIResponse(response);

        if (data) {
            displayStory(data.story || response);
            applyRewards(data);

            if (data.success) {
                secret.level = 'evidence';
                secret.expiresIn = null;
                addRumor(`你找到了${secret.target}的确凿证据`);
                addMemory('取证成功', `找到了关于${secret.target}的实证`, 'secret');
            }

            if (data.discovered) {
                addRumor(`你打探${secret.target}的事似乎被人察觉了`);
                gameState.prestige = clamp(gameState.prestige - 5, -500, 500);
            }
        } else {
            displayStory(response);
        }
    } catch (e) {
        if (e.message === 'USER_CANCELLED') return;
        GenerationControl.hide();
        displayStory('<p>调查暂时没有进展...</p>');
    }

    updateAllDisplays();
    autoSave();
}


function checkSecretsExpiry() {
                gameState.secrets = gameState.secrets.filter(s => {
                    if (s.expiresIn === null || s.expiresIn === undefined) return true;
                    s.expiresIn--;
                    if (s.expiresIn <= 0) {
                        addRumor(`关于${s.target}的一个消息已经过时，无法再利用了`);
                        return false;
                    }
                    return true;
                });
            }



function chooseFaction(faction) {
            const factionNames = { wife: '夫人派', elder: '长辈派' };
            if (!confirm(`确定投靠${factionNames[faction]}吗？\n\n同派系的人会对你更友善，对立派系会更警惕你。\n一旦选择不可更改！`)) return;

            gameState.playerFaction = faction;

            // 同派系好感+15
            gameState.npcs.forEach(npc => {
                if (npc.faction === faction) {
                    npc.favor = clamp((npc.favor || 0) + 15, -100, 500);
                } else if (npc.faction && npc.faction !== faction) {
                    npc.jealousy = clamp((npc.jealousy || 0) + 10, 0, 500);
                }
            });

            addRumor(`你投靠了${factionNames[faction]}，府中格局悄然变化...`);
            addMemory('选择阵营', `你加入了${factionNames[faction]}`, 'normal');
            updateInfoPanel();
            updateAllDisplays();
            autoSave();
        }

async function proposeAlliance(npcName) {
            closeModal('actionModal');

            if ((gameState.allies || []).length >= 1) {
                alert('你已有一位盟友，最多只能结盟1人');
                return;
            }

            const npc = gameState.npcs.find(n => n.name === npcName);
            if (!npc) return;

            gameState.actionPoints--;
            updateDrawerActionPoints();
            closeDrawer();

            const acceptChance = Math.min(80, (npc.favor || 0) / 3 + 20 - (npc.jealousy || 0) / 5);
            const accepted = Math.random() * 100 < acceptChance;

            const prompt = `【提议结盟】
${gameState.playerName}向${npcName}（${npc.role}）提议结盟，共同应对内宅争斗。

${npcName}信息：
- 性格：${npc.personality || '未知'}
- 对玩家好感：${npc.favor || 0}
- 嫉妒：${npc.jealousy || 0}

判定结果：${accepted ? '接受' : '拒绝'}

请生成对话场景（200-300字），展现${npcName}的性格。
${accepted ? '她同意了，但可能提出条件。' : '她婉拒或犹豫，说明理由。'}

返回JSON：
\`\`\`json
{
    "story": "对话场景",
    "accepted": ${accepted},
    "npcChanges": [{"name": "${npcName}", "favor": ${accepted ? 10 : -5}}]
}
\`\`\``;

            GameStreaming.startStreaming(false);

            try {
                const response = await callAIStreaming(prompt);
                GenerationControl.hide();
                const data = parseAIResponse(response);

                if (data) {
                    displayStory(data.story || response);
                    if (data.npcChanges) applyNpcChanges(data.npcChanges);

                    if (accepted || data.accepted) {
                        if (!gameState.allies) gameState.allies = [];
                        gameState.allies.push(npcName);
                        addRumor(`🤝 你和${npcName}结为盟友！`);
                        addMemory('结盟', `你与${npcName}结为盟友`, 'normal');
                        addCausality('向' + npcName + '提议结盟', '结盟成功');

                    }
                } else {
                    displayStory(response);
                }
            } catch (e) {
                if (e.message === 'USER_CANCELLED') return;
                GenerationControl.hide();
                displayStory('你和她聊了一会儿...');
            }

            updateAllDisplays();
            autoSave();
        }

async function dismantleAlliance(name1, name2) {
            if (gameState.actionPoints <= 0) {
                alert('行动点已用完');
                return;
            }

            const methods = [];
            if (gameState.scheme >= 100) methods.push({ id: 'instigate', text: '挑拨离间', desc: '让她们互相猜疑', rate: 50 + gameState.scheme / 10 });
            if (gameState.secrets.some(s => s.target === name1 || s.target === name2)) methods.push({ id: 'secret', text: '用秘密拆散', desc: '把一方的秘密告诉另一方', rate: 70 });
            if (gameState.silver >= 30) methods.push({ id: 'bribe', text: '利益诱惑', desc: '花30两拉拢其中一方', rate: 40 + gameState.silver / 10 });

            if (methods.length === 0) {
                alert('你没有足够的手段瓦解联盟。\n需要：心计≥100 或 掌握她们的秘密 或 银两≥30');
                return;
            }

            let choiceHtml = `<div style="font-size:13px;color:var(--text-main);margin-bottom:15px;">选择瓦解${name1}和${name2}联盟的方式：</div>`;
            methods.forEach(m => {
                choiceHtml += `
            <div class="action-option" onclick="executeDismantleAlliance('${name1}', '${name2}', '${m.id}', ${m.rate})">
                <div class="action-option-title">${m.text}</div>
                <div class="action-option-desc">${m.desc}</div>
                <div style="font-size:10px;color:var(--gold);margin-top:4px;">成功率约${Math.min(90, Math.floor(m.rate))}%</div>
            </div>
        `;
            });

            document.getElementById('actionModalTitle').innerHTML = `💔 瓦解联盟`;
            document.getElementById('actionModalContent').innerHTML = choiceHtml;
            openModal('actionModal');
        }

async function executeDismantleAlliance(name1, name2, method, rate) {
            closeModal('actionModal');

            gameState.actionPoints--;
            updateDrawerActionPoints();
            closeDrawer();

            if (method === 'bribe') gameState.silver -= 30;

            const success = Math.random() * 100 < Math.min(90, rate);

            const prompt = `【瓦解NPC联盟】
${gameState.playerName}试图瓦解${name1}和${name2}的联盟。
方式：${method === 'instigate' ? '挑拨离间' : method === 'secret' ? '用秘密拆散' : '利益诱惑'}
结果：${success ? '成功' : '失败'}

请生成过程（200-300字）。

返回JSON：
\`\`\`json
{
    "story": "过程描写",
    "success": ${success},
    "npcChanges": [
        {"name": "${name1}", "favor": ${success ? -5 : 0}},
        {"name": "${name2}", "favor": ${success ? -5 : 0}}
    ],
    "newRumor": ${success ? '"' + name1 + '和' + name2 + '闹翻了"' : 'null'},
    "statChanges": {"prestige": ${success ? 5 : -5}, "scheme": ${success ? 3 : 0}}
}
\`\`\``;

            GameStreaming.startStreaming(false);
            try {
                const response = await callAIStreaming(prompt);
                GenerationControl.hide();
                const data = parseAIResponse(response);
                if (data) {
                    syncStateFromAI(data, response);
                    displayStory(data.story || response);
                    applyRewards(data);

                    if (success) {
                        gameState.npcAlliances = (gameState.npcAlliances || []).filter(a =>
                            !((a[0] === name1 && a[1] === name2) || (a[0] === name2 && a[1] === name1))
                        );
                        // 双方关系恶化
                        const nA = gameState.npcs.find(n => n.name === name1);
                        const nB = gameState.npcs.find(n => n.name === name2);
                        if (nA?.relations) nA.relations[name2] = clamp((nA.relations[name2] || 0) - 40, -100, 100);
                        if (nB?.relations) nB.relations[name1] = clamp((nB.relations[name1] || 0) - 40, -100, 100);
                    }
                } else {
                    displayStory(response);
                }
            } catch (e) {
                if (e.message === 'USER_CANCELLED') return;
                GenerationControl.hide();
                displayStory('尝试过后...');
            }

            updateAllDisplays();
            autoSave();
        }

function addCausality(cause, effect) {
        if (!cause || !effect) return;
        if (!gameState.causality) gameState.causality = [];
        gameState.causality.unshift({
            cause: cause.substring(0, 30),
            effect: effect.substring(0, 30),
            date: `${gameState.year}年${gameState.month}月${gameState.period}`
        });
        if (gameState.causality.length > 10) gameState.causality.pop();
    }

function addMemory(title, content, type = 'normal') {
        const memory = {
            title: title,
            content: content,
            type: type, // normal/bed/promotion/child/secret/ending
            date: `${gameState.year}年${gameState.month}月${gameState.period}`,
            timestamp: Date.now()
        };
        gameState.memories.unshift(memory);
        if (gameState.memories.length > 30) gameState.memories.pop();
    }



        
async function bedPillowtalk(type) {
                        const master = gameState.npcs.find(n => n.isMaster);
                        if (!master) return;

                        const masterFavor = master.favor || 0;

                        if (type === 'ask_feeling' && masterFavor < 150) {
                            alert('好感不足150，现在撒娇可能讨嫌');
                            return;
                        }
                        if (type === 'report_rival' && gameState.secrets.length === 0) {
                            alert('你没有任何证据，贸然告状可能反噬');
                            return;
                        }

                        const typeDesc = {
                            'ask_preference': '趁着温存，轻声问他喜欢什么样的',
                            'ask_feeling': '娇声撒娇，让他多陪陪你',
                            'report_rival': '趁此机会，把掌握的事情告诉他'
                        };

                        const prompt = `【枕边悄悄话】
${gameState.playerName}侍寝后，趁着温存说了几句悄悄话：${typeDesc[type]}

主人${master.name}信息：
- 好感：${masterFavor}
- 羁绊：${master.bindng || 0}
- 性格：${master.personality || '未知'}
- 已知偏好：${(gameState.masterPreferences || []).join('、') || '未知'}

${type === 'ask_preference' ? `
请在story里自然透露主人的一个偏好（如"喜欢会弹琴的"、"喜欢温柔体贴的"、"不喜欢浓妆的"）
在preferenceHint字段填这个偏好描述（10字以内）` : ''}

${type === 'report_rival' ? `
玩家掌握的秘密：${gameState.secrets.slice(0, 2).map(s => s.content).join('；')}
主人的反应取决于他的性格和对当事人的好感` : ''}

请生成枕边话场景（150-250字）。

返回JSON：
\`\`\`json
{
    "story": "场景描写",
    "preferenceHint": ${type === 'ask_preference' ? '"偏好描述"' : 'null'},
    "statChanges": {"prestige": 0},
    "npcChanges": [{"name": "${master.name}", "favor": ${type === 'ask_feeling' ? 5 : 3}, "bindng": 2}],
    "reward": null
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
                                if (data.preferenceHint) {
                                    unlockMasterPreference(data.preferenceHint);
                                }
                            } else {
                                displayStory(response);
                            }
                                                } catch (e) {
    if (e.message === 'USER_CANCELLED') {
        showBedStep2();  // 重新显示选项，不让玩家卡住
        return;
    }
    GenerationControl.hide();
    console.error('枕边话失败:', e);
}

                                                updateAllDisplays();
                        autoSave();

                        // 追加"继续"按钮，引导进入避子汤环节
                        const storyEl = document.getElementById('storyContent');
                        if (storyEl) {
                            storyEl.innerHTML += `
                                <button class="btn btn-primary" onclick="showBedStep3()" style="width:100%;margin-top:15px;">
                                    继续 →
                                </button>`;
                        }
                    }

async function avoidChildChoice(choice) {
    const master = gameState.npcs.find(n => n.isMaster);
    const wife = findWife();

    switch (choice) {
        case 'drink':
            gameState.lastUsedAvoidChild = true;
            if (wife) wife.favor = clamp((wife.favor || 0) + 5, -100, 500);
            showFloatNumber(5);
            await finishBedAndStartNewTurn();
            break;

        case 'discard':
            var successRate = Math.min(85, 30 + gameState.scheme / 3);
            var success = Math.random() * 100 < successRate;

            if (success) {
                gameState.lastUsedAvoidChild = false;
                addRumor('你悄悄把避子汤倒掉了，无人察觉');
                displayStory('<p>你装作仰头喝下，趁嬷嬷不注意，将那碗药悄悄泼在了枕下。冷香散尽，无人知晓。</p><p style="color:var(--green-ink);font-size:12px;">成功倒掉，月信期可能有孕。</p>');
            } else {
                gameState.lastUsedAvoidChild = true;
                if (wife) {
                    wife.jealousy = clamp((wife.jealousy || 0) + 30, 0, 500);
                    wife.favor = clamp((wife.favor || 0) - 20, -100, 500);
                }
                gameState.prestige -= 10;
                addRumor(gameState.playerName + '偷倒避子汤被发现了！');
                displayStory('<p>你手法生疏，那嬷嬷眼尖，一眼便瞧出了端倪。消息传到' + (wife ? wife.name : '主母') + '耳中，她面色铁青，只冷冷说了句："好大的胆子。"</p><p style="color:var(--red-main);font-size:12px;">被发现！威望-10，' + (wife ? wife.name : '主母') + '嫉妒+30，好感-20。</p>');
            }

            // ★★★ 修复：用按钮代替setTimeout，彻底消除竞态 ★★★
            var storyEl1 = document.getElementById('storyContent');
            if (storyEl1) {
                storyEl1.innerHTML += '<button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;margin-top:15px;">进入下一旬 →</button>';
            }
            // ★ 不要在这里autoSave，让finishBedAndStartNewTurn里去存
            return;  // ★ 直接return，不走底下的autoSave

        case 'ask_master':
            var mFavor = master ? (master.favor || 0) : 0;
            var masterHelp = Math.random() * 100 < Math.min(80, mFavor / 3);

            if (masterHelp && master) {
                gameState.lastUsedAvoidChild = false;
                if (wife) wife.jealousy = clamp((wife.jealousy || 0) + 40, 0, 500);
                master.bindng = clamp((master.bindng || 0) + 5, 0, 500);
                addRumor(master.name + '拦下了' + (wife ? wife.name : '主母') + '送来的避子汤');
                displayStory('<p>你轻声向他开口，他沉默片刻，抬手挥退了那嬷嬷："不必了。"</p><p>那嬷嬷脸色难看地退了出去，想必' + (wife ? wife.name : '主母') + '明日就会知道这件事了。</p><p style="color:var(--green-ink);font-size:12px;">主人帮了你，羁绊+5，但' + (wife ? wife.name : '主母') + '嫉妒+40。</p>');
            } else {
                gameState.lastUsedAvoidChild = true;
                displayStory('<p>你鼓起勇气向他说起，他却只是淡淡瞥了你一眼："喝了吧。"</p><p>那嬷嬷得意地候在一旁，你只得端起那碗汤，一饮而尽。</p><p style="color:var(--text-light);font-size:12px;">主人没有帮你。</p>');
            }

            // ★★★ 修复：同上，用按钮代替setTimeout ★★★
            var storyEl2 = document.getElementById('storyContent');
            if (storyEl2) {
                storyEl2.innerHTML += '<button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;margin-top:15px;">进入下一旬 →</button>';
            }
            return;  // ★ 直接return

        case 'self_drink':
            removeItemFromInventory('avoid_child', 1);
            gameState.lastUsedAvoidChild = true;
            displayStory('<p>你悄悄取出自备的避子汤，一口喝尽，苦涩的药味在口中散开。</p>');

            // ★★★ 修复：同上 ★★★
            var storyEl3 = document.getElementById('storyContent');
            if (storyEl3) {
                storyEl3.innerHTML += '<button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;margin-top:15px;">进入下一旬 →</button>';
            }
            return;  // ★ 直接return

        case 'none':
        default:
            gameState.lastUsedAvoidChild = false;
            await finishBedAndStartNewTurn();
            break;
    }

    updateAllDisplays();
    autoSave();
}


async function finishBedAndStartNewTurn() {
    try {
        // 清除生成状态
        GenerationControl.hide();
        gameState._isBedPhase = false;
        gameState._isEndingTurn = false;  // ★ 补上这行
        const genEl = document.getElementById('generating-inline');
        if (genEl) genEl.style.display = 'none';

        const wasPlayer = window._bedData?.bedChoice === gameState.playerName;
        if (wasPlayer) {
            checkPregnancy();
            addMemory('侍寝之夜', `${gameState.period}，${gameState.master}翻了你的牌子。`, 'bed');
            if (gameState.isPregnant && gameState.pregnantMonth === 1) {
                addRumor(`${gameState.playerName}似乎有了身孕...`);
            }
        }

        window._bedData = null;
        gameState.dailyGreeting = false;
        gameState.actionPoints = gameState.maxActionPoints;
        gameState.selectedActions = [];
        gameState.currentLocation = 'room';

        // 等后台任务完成
        if (gameState._backgroundTask) {
            try { await gameState._backgroundTask; } catch (e) { }
            gameState._backgroundTask = null;
        }

        document.getElementById('storyContent').innerHTML = '';

        displayNewTurn();
        updateAllDisplays();

        if (gameState._pendingReview) {
            gameState._pendingReview = false;
            triggerReviewAsManager();
        }

        autoSave();
        const endTurnBtn = document.getElementById('drawerEndTurnBtn');
        if (endTurnBtn) endTurnBtn.disabled = false;

        } catch (e) {
        console.error('[finishBed] 出错:', e);
        gameState._isBedPhase = false;
        gameState._isEndingTurn = false;
        gameState._pendingBirth = false;        // ★ 新增
        window._bedData = null;                  // ★ 新增
        gameState.actionPoints = gameState.maxActionPoints || 3;
        displayNewTurn();
        updateAllDisplays();
        autoSave();                              // ★ 新增：存干净档
    }

}

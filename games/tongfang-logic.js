function purgeDeadNpcs() {
    var removedNames = [];
    gameState.npcs = gameState.npcs.filter(function(npc) {
        if (npc.isDead || DEAD_RE.test(npc.status || '')) {
            removedNames.push(npc.name);
            return false;
        }
        return true;
    });

    removedNames.forEach(function(name) {
        // 清理所有引用
        if (gameState.master === name) gameState.master = '';
        gameState.allies = (gameState.allies || []).filter(function(n) { return n !== name; });
        gameState.recruitedNpcs = (gameState.recruitedNpcs || []).filter(function(n) { return n !== name; });
        gameState.connections = (gameState.connections || []).filter(function(c) { return !c.includes(name); });
        if (gameState.npcAlliances) {
            gameState.npcAlliances = gameState.npcAlliances.filter(function(a) {
                return !a.includes(name);
            });
        }
        if (gameState.investigations) {
            gameState.investigations = gameState.investigations.filter(function(i) { return i.target !== name; });
        }
        if (gameState.secrets) {
            gameState.secrets = gameState.secrets.filter(function(s) { return s.target !== name; });
        }

        // 加入黑名单
        if (!gameState.removedNpcs) gameState.removedNpcs = [];
        if (!gameState.removedNpcs.includes(name)) {
            gameState.removedNpcs.push(name);
        }

        // 通知AI这个人不存在了
        cleanDeadNpcFromHistory(name);
        console.log('[清除] 已删除NPC:', name);
    });
}

function findWife() {
    const elderRoles = /老夫人|太夫人|老太太|太太君|太君|老太君|婆母|姑母/;
    const deadRe = DEAD_RE;
    var config;
    try { config = getTitleConfig(); } catch(e) { config = { wife: '夫人' }; }
    
    return gameState.npcs.find(function(n) {
        var r = n.role || '';
        if (n.isMaster) return false;
        if (deadRe.test(n.status || '')) return false;
        if (elderRoles.test(r)) return false;
        // 排除"前夫人"
        if (/^前|^故/.test(r)) return false;
        return r.includes('夫人') || r.includes('正室') || 
               r.includes('皇后') || r.includes('正妃') ||
               r.includes(config.wife);
    });
}


// ==================== 宠爱等级系统 ====================
           function calculateFavorLevel() {
                const master = gameState.npcs.find(n => n.isMaster);
                if (!master) return { level: '平常', score: 0, next: null, progress: 0, color: 'var(--text-light)' };

                const favor = master.favor || 0;
                const bindng = master.bindng || 0;
                const recentBed = gameState.position.recentBedCount || 0;
                const equipBonus = (gameState.equipped?.headwear ? 5 : 0) + (gameState.equipped?.jewelry ? 5 : 0) + (gameState.equipped?.dress ? 10 : 0) + (gameState.equipped?.shoes ? 3 : 0);

                const score = Math.floor(favor * 0.3 + bindng * 0.3 + recentBed * 20 + equipBonus);

                const levels = [
                    { threshold: -50, name: '失宠', desc: '被冷落，份例可能被克扣', color: '#999' },
                    { threshold: 0, name: '平常', desc: '不好不坏，普通待遇', color: 'var(--text-light)' },
                    { threshold: 100, name: '得宠', desc: '经常被翻牌，有额外赏赐', color: 'var(--gold)' },
                    { threshold: 250, name: '专宠', desc: '独占恩宠，所有人都嫉妒你', color: 'var(--red-main)' },
                ];

                let current = levels[1]; // 默认平常
                let next = levels[2];
                for (let i = levels.length - 1; i >= 0; i--) {
                    if (score >= levels[i].threshold) {
                        current = levels[i];
                        next = levels[i + 1] || null;
                        break;
                    }
                }

                let progress = 100;
               if (next) {
                   const range = next.threshold - current.threshold;
                   const cur = score - current.threshold;
                   progress = Math.max(0, Math.min(100, Math.floor((cur / range) * 100)));
               }

                gameState.favorLevel = current.name;
                return { level: current.name, score, next, progress, current, color: current.color };
            }

function getNpcFavorLevel(npcName) {
                const master = gameState.npcs.find(n => n.isMaster);
                if (!master) return { level: '平常', color: 'var(--text-light)' };

                const masterFavor = master.favorMap ? (master.favorMap[npcName] || 0) : 0;
                const npc = gameState.npcs.find(n => n.name === npcName);
                const recentBed = npc ? (npc.recentBedCount || 0) : 0;
                const score = Math.floor(masterFavor * 0.5 + recentBed * 20);

                if (score < -20) return { level: '失宠', color: '#999' };
                if (score < 80) return { level: '平常', color: 'var(--text-light)' };
                if (score < 180) return { level: '得宠', color: 'var(--gold)' };
                return { level: '专宠', color: 'var(--red-main)' };
            }

function getPreferenceBonus(actionType) {
                    const prefs = gameState.masterPreferences || [];
                    const master = gameState.npcs.find(n => n.isMaster);
                    if (!master || prefs.length === 0) return 0;

                    let bonus = 0;
                    prefs.forEach(pref => {
                        // 才艺偏好
                        if (pref.includes('琴') && actionType === 'music') bonus += 20;
                        if (pref.includes('书画') && actionType === 'painting') bonus += 20;
                        if (pref.includes('厨艺') && (actionType === 'soup' || actionType === 'cook_gift')) bonus += 20;
                        // 性格偏好
                        if (pref.includes('温柔') && (gameState.personality || '').includes('温柔')) bonus += 15;
                        if (pref.includes('聪慧') && gameState.scheme >= 100) bonus += 15;
                        // 行为偏好
                        if (pref.includes('主动') && actionType === 'flirt') bonus += 15;
                        if (pref.includes('体贴') && actionType === 'serve') bonus += 15;
                    });
                    return bonus;
                }

 function unlockMasterPreference(hint) {
                    if (!gameState.masterPreferenceHints) gameState.masterPreferenceHints = [];
                    if (!gameState.masterPreferences) gameState.masterPreferences = [];

                    // 不重复添加
                    if (gameState.masterPreferenceHints.includes(hint)) return;
                    gameState.masterPreferenceHints.push(hint);

                    // 集齐3条线索解锁一个偏好
                    if (gameState.masterPreferenceHints.length % 3 === 0) {
                        const newPref = hint;
                        if (!gameState.masterPreferences.includes(newPref)) {
                            gameState.masterPreferences.push(newPref);
                            addRumor(`💡 你对${gameState.master}的了解加深了：他${newPref}`);
                            addMemory('了解偏好', `发现主人偏好：${newPref}`, 'normal');
                        }
                    }
                }

function getMentalStateDesc() {
                    const state = gameState._mentalState || '平和';
                    const val = gameState._mentalValue || 100;
                    const color = val >= 75 ? 'var(--green-ink)' :
                        val >= 50 ? 'var(--gold)' :
                            val >= 25 ? 'var(--red-main)' : '#c00';
                    const desc = {
                        '平和': '心情舒畅，精力充沛',
                        '忧郁': '心情低落，做事提不起劲',
                        '抑郁': '郁郁寡欢，行动效率-20%',
                        '崩溃': '心如死灰，行动效率-50%，可能触发坏结局'
                    };
                    return { state, val, color, desc: desc[state] };
                }

// ==================== 情欲等级名称 ====================
            function getDesireLevelName(value) {
                if (value <= 20) return '心如止水';
                if (value <= 40) return '略有春意';
                if (value <= 60) return '春心萌动';
                if (value <= 80) return '情动难抑';
                return '春心荡漾';
            }

            // ==================== 占有欲等级名称 ====================
            function getPossessivenessName(value) {
                if (value <= 20) return '无甚牵挂';
                if (value <= 40) return '略有在意';
                if (value <= 60) return '颇为在意';
                if (value <= 80) return '占有极强';
                return '视若禁脔';
            }

function getSkillLevel(skillKey) {
                    const config = SKILL_CONFIG[skillKey];
                    if (!config) return null;

                    let value = 0;
                    if (['beauty', 'scheme', 'bedSkill'].includes(skillKey)) {
                        value = gameState[skillKey] || 0;
                    } else {
                        value = gameState.skills[skillKey] || 0;
                    }

                    let currentLevel = config.levels[0];
                    let nextLevel = config.levels[1] || null;

                    for (let i = config.levels.length - 1; i >= 0; i--) {
                        if (value >= config.levels[i].threshold) {
                            currentLevel = config.levels[i];
                            nextLevel = config.levels[i + 1] || null;
                            break;
                        }
                    }

                    let progress = 100;
                    if (nextLevel) {
                        const range = nextLevel.threshold - currentLevel.threshold;
                        const cur = value - currentLevel.threshold;
                        progress = Math.min(100, Math.floor((cur / range) * 100));
                    }

                    return { config, value, level: currentLevel, nextLevel, progress, maxed: !nextLevel };
                }
function hasTeacher(skillKey) {
                    const recruited = gameState.recruitedNpcs || [];
                    if (['needlework', 'cooking'].includes(skillKey)) {
                        return gameState.npcs.some(n => (n.role || '').includes('嬷嬷') && recruited.includes(n.name));
                    }
                    if (['painting', 'music'].includes(skillKey)) {
                        const master = gameState.npcs.find(n => n.isMaster);
                        return master && (master.favor || 0) >= 100;
                    }
                    if (skillKey === 'medicine') {
                        return gameState.items.some(i => (i.name || '').includes('医'));
                    }
                    if (skillKey === 'bedSkill') {
                        return gameState.items.some(i => i.id === 'book_bed');
                    }
                    return false;
                }

function learnSkill(skillKey, bonusMultiplier) {
                    bonusMultiplier = bonusMultiplier || 1;
                    const config = SKILL_CONFIG[skillKey];
                    if (!config) return { gained: 0 };

                    const before = getSkillLevel(skillKey);

                    const base = config.expPerAction || 10;
                    const randomBonus = Math.floor(base * (0.1 + Math.random() * 0.2));
                    let gained = Math.floor((base + randomBonus) * bonusMultiplier);

                    if (hasTeacher(skillKey)) {
                        gained = Math.floor(gained * 1.5);
                    }

                    if (['beauty', 'scheme', 'bedSkill'].includes(skillKey)) {
                        gameState[skillKey] = clamp((gameState[skillKey] || 0) + gained, 0, 500);
                    } else {
                        gameState.skills[skillKey] = clamp((gameState.skills[skillKey] || 0) + gained, 0, 500);
                    }

                    const after = getSkillLevel(skillKey);
                    const leveledUp = (before.level.threshold !== after.level.threshold);

                    return {
                        gained,
                        leveledUp,
                        oldLevel: before.level,
                        newLevel: after.level,
                        skillInfo: after,
                        hadTeacher: hasTeacher(skillKey),
                    };
                }
function generateNpcAttack() {
                const config = getTitleConfig();
                 const _deadRe = DEAD_RE;
                const jealousNpcs = gameState.npcs.filter(n => {
                    if (n.gender !== '女' || n.isMaster) return false;
                    if (isNpcDead(n)) return false;
                    const role = n.role || '';
                    const isChild = role.includes('之子') || role.includes('之女') || role.includes('少爷') || role.includes('小姐');
                    const isElder = role.includes('老夫人') || role.includes('老太太') || role.includes('太夫人') || role.includes('母亲') || (n.age && n.age >= 50);
                    return !isChild && !isElder && (n.jealousy || 0) >= 50;
                });


                if (jealousNpcs.length === 0) return null;

                for (const npc of jealousNpcs) {
                    const j = npc.jealousy || 0;
                    let chance = 0;
                    let severity = 'low';

                    if (j >= 200) { chance = 80; severity = 'high'; }
                    else if (j >= 150) { chance = 50; severity = 'high'; }
                    else if (j >= 100) { chance = 30; severity = 'medium'; }
                    else if (j >= 50) { chance = 10; severity = 'low'; }

                    // 好感高会降低攻击概率
                    const favor = npc.favor || 0;
                    if (favor >= 100) chance = Math.floor(chance * 0.3);
                    else if (favor >= 50) chance = Math.floor(chance * 0.6);

                    // 是盟友不攻击
                    if ((gameState.allies || []).includes(npc.name)) continue;

                    // 有联盟的NPC攻击概率翻倍
                    if (gameState.npcAlliances && gameState.npcAlliances.some(a => a[0] === npc.name || a[1] === npc.name)) {
                        chance = Math.min(95, chance * 2);
                        severity = severity === 'low' ? 'medium' : severity === 'medium' ? 'high' : 'high';
                    }


                    if (Math.random() * 100 < chance) {
                        const actionPools = {
                            low: ['cold_shoulder', 'sarcasm', 'compete_favor'],
                            medium: ['verbal_attack', 'spread_rumor', 'block_path', 'sabotage', 'report_to_wife'],
                            high: ['poison_food', 'frame', 'steal_item', 'spread_rumor', 'block_bed', 'report_to_wife'],
                        };
                        const pool = actionPools[severity];
                        const action = pool[Math.floor(Math.random() * pool.length)];

                        return {
                            actor: npc.name,
                            actorRole: npc.role,
                            action: action,
                            jealousy: j,
                            favor: favor,
                            severity: severity,
                        };
                    }
                }
                return null;
            }

function generateCompetitorActions() {
    // 已改为统一由AI生成NPC动态，避免双重来源
    return [];
}



function getMasterTitle(npc) {
        const config = getTitleConfig();
        return config.master || '老爷';
    }

function getWifeTitle() {
        const config = getTitleConfig();
        return config.wife || '夫人';
    }

    function getConcubineTitle() {
        const config = getTitleConfig();
        return config.concubine || '姨娘';
    }
    


    function applyRewards(data) {
            if (data.statChanges) {
                applyStatChanges(data.statChanges);
            }

            if (data.npcChanges) {
                applyNpcChanges(data.npcChanges);
            }

            if (data.reward) {
                if (data.reward.silver) {
                    gameState.silver += data.reward.silver;
                    showFloatNumber(data.reward.silver);
                }
                if (data.reward.prestige) {
                    gameState.prestige = clamp(gameState.prestige + data.reward.prestige, -500, 500);
                    showFloatNumber(data.reward.prestige);
                }
                if (data.reward.newConnection) {
                    if (!gameState.connections.includes(data.reward.newConnection)) {
                        gameState.connections.push(data.reward.newConnection);
                    }
                }
                if (data.reward.newSecret) {
    addSecret(data.reward.newSecret, data.reward.secretTarget || '未知', 'hearsay');
}

                if (data.reward.newItem) {
                    const item = data.reward.newItem;
                    addItemToInventory(item.id || 'reward_' + Date.now(), item.count || 1, item);
                }
            }

            if (data.newItem) {
                const item = data.newItem;
                addItemToInventory(item.id || 'item_' + Date.now(), item.count || 1, item);
            }

            if (data.newRumor) {
                addRumor(data.newRumor);
            }

            if (data.newSecret) {
    let content, target;
    if (typeof data.newSecret === 'string') {
        content = data.newSecret;
        target = '未知';
    } else {
        content = data.newSecret.content || JSON.stringify(data.newSecret);
        target = data.newSecret.target || '未知';
    }
    if (content && content !== 'undefined') {
        addSecret(content, target, 'hearsay');
    }
}


            if (data.newConnection) {
                if (!gameState.connections.includes(data.newConnection)) {
                    gameState.connections.push(data.newConnection);
                }
            }

             if (data.newNpc) {
                const _npc = data.newNpc;
                if (Array.isArray(_npc)) {
                    _npc.forEach(n => addNewNpc(n));
                } else {
                    addNewNpc(_npc);
                }
            }
            // AI在story里提到了新人物但没放newNpc，尝试从npcChanges里补
            if (data.npcChanges) {
                data.npcChanges.forEach(c => {
                    if (c.name && !gameState.npcs.find(n => n.name === c.name) && c.name !== gameState.playerName) {
                        if (c.role || c.gender || c.age) {
                            addNewNpc(c);
                        }
                    }
                });
            }


            if (data.story && (data.story.includes('栽赃') || data.story.includes('告状') || data.story.includes('冤枉'))) {
                gameState.upcomingEvents.push({
                    time: '下旬',
                    desc: '你需要想办法自证清白...'
                });
            }

            if (data.recruited) {
                if (!gameState.recruitedNpcs) gameState.recruitedNpcs = [];
                if (!gameState.recruitedNpcs.includes(data.recruited)) {
                    gameState.recruitedNpcs.push(data.recruited);
                    addRumor(`${data.recruited}现在是你的人了`);
                }
            }

                // ========== 【在此处插入代码】开始 ==========
        // 处理 NPC 之间的关系变化（AI返回）
        if (data.npcRelations) {
            data.npcRelations.forEach(rel => {
                // source 是谁（比如 "正室夫人"）
                const sourceNpc = gameState.npcs.find(n => n.name === rel.source);
                if (sourceNpc) {
                    if (!sourceNpc.relations) sourceNpc.relations = {};
                    // target 是对谁（比如 "二姨娘"）
                    const targetName = rel.target;
                    const changeVal = rel.change || 0;

                    // 原有关系值
                    const oldVal = sourceNpc.relations[targetName] || 0;
                    // 更新并限制在 -100 到 100 之间
                    sourceNpc.relations[targetName] = Math.max(-100, Math.min(100, oldVal + changeVal));

                    // 可选：加一条控制台日志方便调试
                    console.log(`关系更新: ${rel.source} 对 ${rel.target} 变化 ${changeVal} -> 现值 ${sourceNpc.relations[targetName]}`);
                }
            });
        }
        // ========== 【在此处插入代码】结束 ==========


                        // 修复：如果AI在返回中标记怀孕，同步状态
        if (data.pregnant === true && !gameState.isPregnant) {
            gameState.isPregnant = true;
            gameState.pregnantMonth = 1;
            addRumor(`${gameState.playerName}似乎有了身孕...`);
            addMemory('有孕', '你发现自己有了身孕...', 'child');
        }

        }
async function triggerMonthlyReview() {
            if (gameState.period !== '下旬') return;
            if (gameState.month % 3 !== 0) return;

            const config = getTitleConfig();
            const levels = config.levels;
            const levelIndex = levels.indexOf(gameState.identity);

            // 🆕 高等级（第3级以上）→ 你考核别人
            if (levelIndex >= 2) {
                return await triggerReviewAsManager();
            }

            // 低等级 → 被考核
            const master = gameState.npcs.find(n => n.isMaster);
            const wife = findWife();

            let score = 0;
            score += Math.min(30, gameState.prestige);
            score += gameState.dailyGreeting ? 10 : -10;
            score += Math.min(20, gameState.position.recentBedCount * 5);
            score += gameState.currentTask?.completed ? 20 : 0;
            if (wife && (wife.favor || 0) > 50) score += 10;
            if (wife && (wife.jealousy || 0) > 100) score -= 20;

            gameState.monthlyScore = score;

            let result = '', reward = {};
            if (score >= 60) { result = '优异'; reward = { silver: 10, prestige: 10 }; }
            else if (score >= 30) { result = '合格'; reward = { silver: 3 }; }
            else if (score >= 0) { result = '平平'; reward = {}; }
            else { result = '不佳'; reward = { prestige: -10 }; }

            if (reward.silver) gameState.silver += reward.silver;
            if (reward.prestige) gameState.prestige = clamp(gameState.prestige + reward.prestige, -500, 500);

            addRumor(`📊 季度考核：${result}${reward.silver ? `，赏银${reward.silver}两` : ''}${reward.prestige < 0 ? `，威望${reward.prestige}` : ''}`);
            addMemory('季度考核', `评价：${result}（${score}分）`, 'normal');
            return { score, result, reward };
        }
async function triggerReviewAsManager() {
            // 你是高位，考核别的姨娘/通房
            const config = getTitleConfig();
            const subordinates = gameState.npcs.filter(n => {
                const role = n.role || '';
                return n.gender === '女' && !n.isMaster &&
                    (role.includes(config.concubine) || role.includes('姨娘') || role.includes('通房') || role.includes('丫鬟'));
            });

            if (subordinates.length === 0) return;

            const prompt = `【季度考核 - 你是考核者】

${gameState.playerName}（${gameState.identity}）作为高位者，主持季度考核。

被考核的人：
${subordinates.map(n => `- ${n.name}（${n.role}）：近期侍寝${n.recentBedCount || 0}次，嫉妒${n.jealousy || 0}`).join('\n')}

请生成考核场景（200-300字），包括：
1. 你如何考核下面的人
2. 谁表现好谁表现差
3. 你可以选择赏罚

返回JSON：
\`\`\`json
{
    "story": "考核场景",
    "choices": [
        {"id": "strict", "text": "严格考核，罚表现差的", "hint": "提升威望，但可能得罪人"},
        {"id": "lenient", "text": "宽大为怀，都给过", "hint": "好人缘，但威望不变"},
        {"id": "favor", "text": "给自己人开后门", "hint": "拉拢的人好感+，但可能被举报"}
    ]
}
\`\`\``;

            try {
                const response = await callAI(prompt);
                const data = parseAIResponse(response);

                if (data) {
                    let html = `
                <div style="font-size:14px;line-height:1.8;color:var(--text-main);margin-bottom:15px;">
                    ${data.story || ''}
                </div>
            `;

                    (data.choices || []).forEach(c => {
                        html += `
                    <div class="action-option" onclick="handleReviewChoice('${c.id}', '${c.text}')">
                        <div class="action-option-title">${c.text}</div>
                        <div class="action-option-desc">${c.hint || ''}</div>
                    </div>
                `;
                    });

                    document.getElementById('actionModalTitle').innerHTML = `📊 季度考核`;
                    document.getElementById('actionModalContent').innerHTML = html;
                    openModal('actionModal');
                }
            } catch (e) {
                console.error('考核失败:', e);
            }

            addMemory('主持考核', `你作为${gameState.identity}主持季度考核`, 'normal');
        }
function checkEnding() {
        // ===== 只处理自动触发的坏结局 =====
        const master = gameState.npcs.find(n => n.isMaster);
        const masterFavor = master ? (master.favor || 0) : 0;

        // 威望过低预警
        if (gameState.prestige <= -50 && gameState.prestige > -150) {
            if (!gameState._warned_prestige) {
                gameState._warned_prestige = true;
                addRumor('⚠️ 你在府中的处境岌岌可危...');
                setTimeout(() => {
                    alert('⚠️ 威望过低（' + gameState.prestige + '），降到-150会被发卖！\n\n建议：每旬给主母请安，多做正事。');
                }, 500);
            }
        } else if (gameState.prestige > -50) {
            gameState._warned_prestige = false;
        }

        // 健康过低预警
        if (gameState.healthValue <= 30 && gameState.healthValue > 0) {
            if (!gameState._warned_health) {
                gameState._warned_health = true;
                addRumor('⚠️ 你的身体越来越差...');
                setTimeout(() => {
                    alert('⚠️ 健康过低（' + gameState.healthValue + '），归零会病死！\n\n建议：选择【休息】或用补品。');
                }, 500);
            }
        } else if (gameState.healthValue > 30) {
            gameState._warned_health = false;
        }

        // ===== 坏结局：自动触发 =====

        // 被发卖
        if (gameState.prestige <= -150) {
            return {
                type: '悲剧结局', title: '惨遭发卖',
                desc: '你在内宅斗争中彻底失败，成为了牺牲品。一个清晨，管事嬷嬷冷冷地通知你收拾东西，人牙子已在门外等候。马车驶离府邸的那一刻，你回望那扇朱门，泪流满面。',
                isAuto: true
            };
        }

        // 病死
        if (gameState.healthValue <= 0) {
            return {
                type: '悲剧结局', title: '香消玉殒',
                desc: '长期的操劳与忧思，终于压垮了你单薄的身体。那一夜，你在病榻上望着窗外的月光，想起了许多往事。天亮时分，丫鬟发现你已经安静地闭上了眼睛，面容竟带着一丝解脱的笑意。',
                isAuto: true
            };
        }

        // 被毒死
        if (gameState._isPoisoned && gameState.healthValue <= 15) {
            return {
                type: '悲剧结局', title: '毒发身亡',
                desc: '体内的毒素日积月累，终于在某个深夜爆发。你捂着胸口倒在地上，脑海中闪过无数往事。待人发现时，已是天明——人们只说你是病重不治，却无人知晓背后的真相。',
                isAuto: true
            };
        }

        // 被打死（私通被发现）
        const forbiddenLover = gameState.npcs.find(n =>
            n.gender === '男' && !n.isMaster && (n.bindng || 0) >= 300
        );
        if (forbiddenLover && gameState.rumors.some(r => r.includes('私通') || r.includes(forbiddenLover.name + '私'))) {
            if (Math.random() < 0.3) {
                return {
                    type: '悲剧结局', title: '私情败露',
                    desc: `你与${forbiddenLover.name}的私情终究纸包不住火。那一日，府中大乱，你被五花大绑拖到了后院。主人的眼神冰冷如铁，你知道，一切都结束了。`,
                    isAuto: true
                };
            }
        }

        // 精神崩溃投井（新增）
        if (gameState._mentalState === '崩溃' && gameState.prestige <= -80) {
            return {
                type: '悲剧结局', title: '投井自尽',
                desc: '走投无路，心灰意冷。那一夜月色极好，你站在井边望了很久，最终闭上眼睛，纵身一跃。府中人说你是失足，只有你自己知道那一刻的决绝。',
                isAuto: true
            };
        }

        return null;
    }

function checkPlayerEndings() {
        const master = gameState.npcs.find(n => n.isMaster);
        const masterFavor = master ? (master.favor || 0) : 0;
        const masterBindng = master ? (master.bindng || 0) : 0;
        const config = getTitleConfig();
        const achieved = gameState.achievedEndings || [];

        const mainWife = findWife();

        const _wifeStatus = (mainWife?.status || '').toLowerCase();
        const wifeGone = !mainWife || /死|亡|殁|过世|去世|已故|处死|赐死|病故|和离|休弃|废|出家|远嫁|发卖|离府|不在/.test(_wifeStatus);


        const forbiddenLover = gameState.npcs.find(n =>
            n.gender === '男' && !n.isMaster && (n.bindng || 0) >= 300
        );

        const allEndings = [
            // ===== 好结局 =====
            {
                id: '凤冠霞帔',
                category: '好结局',
                title: '凤冠霞帔',
                desc: '历经风雨，他终于排除万难，将你扶为正室。那一日凤冠加身，霞帔披肩，你站在喜堂之上，往事历历在目。',
                conditions: [
                    { text: '主人羁绊≥450', done: masterBindng >= 450 },
                    { text: '主人好感≥400', done: masterFavor >= 400 },
                    { text: '正室不在', done: wifeGone },
                    { text: '身份需是侧室以上', done: (gameState.identityLevel || 0) >= 2 },
                ]
            },
            {
                id: '白首之约',
                category: '好结局',
                title: '白首之约',
                desc: '虽然名分上只是侧室，但你知道，在他心中你才是最重要的那个人。执子之手，与子偕老，不过如此。',
                conditions: [
                    { text: '主人羁绊≥400', done: masterBindng >= 400 },
                    { text: '主人好感≥350', done: masterFavor >= 350 },
                    { text: '有子嗣', done: gameState.children.length > 0 },
                ]
            },
            {
                id: '红颜知己',
                category: '好结局',
                title: '红颜知己',
                desc: '你并未获得名分上的胜利，却成为了他生命中无可替代的存在。知己难求，此生足矣。',
                conditions: [
                    { text: '主人羁绊≥350', done: masterBindng >= 350 },
                    { text: '主人好感≥300', done: masterFavor >= 300 },
                ]
            },
            {
                id: '归隐田园',
                category: '好结局',
                title: '归隐田园',
                desc: '你看透了深宅的虚伪与算计，说服他放下一切，携手归隐。从此青山绿水，粗茶淡饭，反而得了真自在。',
                conditions: [
                    { text: '银两≥200', done: gameState.silver >= 200 },
                    { text: '主人好感≥200', done: masterFavor >= 200 },
                    { text: '主人羁绊≥300', done: masterBindng >= 300 },
                ]
            },
            {
                id: '商海弄潮',
                category: '好结局',
                title: '商海弄潮',
                desc: '你用多年积累的银两和人脉，开辟出一条属于自己的路。商场如战场，但你早已历练出来了。',
                conditions: [
                    { text: '银两≥500', done: gameState.silver >= 500 },
                    { text: '心计≥200', done: gameState.scheme >= 200 },
                    { text: '人脉≥5', done: gameState.connections.length >= 5 },
                ]
            },

            // ===== 中性结局 =====
            {
                id: '平淡一生',
                category: '中性结局',
                title: '平淡一生',
                desc: '不争不抢，在这深宅里平淡度日。没有大富大贵，也没有大起大落，就这样老去，也未尝不是一种幸福。',
                conditions: [
                    { text: '游戏年份≥8年', done: gameState.year >= 8 },
                    { text: '身份姨娘以上', done: (gameState.identityLevel || 0) >= 1 },
                ]
            },
            {
                id: '出家为尼',
                category: '中性结局',
                title: '青灯古佛',
                desc: '看破红尘，遁入空门。从此晨钟暮鼓，再无争斗，心倒清净了。',
                conditions: [
                    { text: '随时可选', done: true },
                ]
            },
            {
                id: '远嫁他乡',
                category: '中性结局',
                title: '远嫁他乡',
                desc: '通过人脉辗转，你被安排嫁往他处。虽是另一个笼子，但总算是换了个地方。',
                conditions: [
                    { text: '人脉≥3', done: gameState.connections.length >= 3 },
                    { text: '威望≥30', done: gameState.prestige >= 30 },
                ]
            },
            {
                id: '自立门户',
                category: '中性结局',
                title: '自立门户',
                desc: '你用攒下的银两和子嗣作为筹码，争取到了独自抚养孩子的权利，就此自立。',
                conditions: [
                    { text: '银两≥300', done: gameState.silver >= 300 },
                    { text: '心计≥200', done: gameState.scheme >= 200 },
                    { text: '有子嗣', done: gameState.children.length > 0 },
                ]
            },
            {
                id: '成为管家',
                category: '中性结局',
                title: '执掌中馈',
                desc: '你没有得到爱情，却得到了权力。整个府邸的钥匙攥在你手中，这也是一种胜利。',
                conditions: [
                    { text: '威望≥200', done: gameState.prestige >= 200 },
                    { text: '身份侧室以上', done: (gameState.identityLevel || 0) >= 2 },
                    { text: '心计≥150', done: gameState.scheme >= 150 },
                ]
            },

            // ===== 隐藏结局 =====
            {
                id: '私奔',
                category: '隐藏结局',
                title: '月黑风高夜',
                desc: '？？？',
                            hint: '与某个禁忌之人的羁绊到达极致...',
                conditions: [
                    { text: '某外男羁绊≥400', done: forbiddenLover && (forbiddenLover.bindng || 0) >= 400 },
                    { text: '银两≥100', done: gameState.silver >= 100 },
                ]
            },
            {
                id: '幕后操控者',
                category: '隐藏结局',
                title: '？？？',
                desc: '？？？',
                hint: '掌控一切，却从不站在台前...',
                conditions: [
                    { text: '心计≥400', done: gameState.scheme >= 400 },
                    { text: '已拉拢NPC≥3人', done: (gameState.recruitedNpcs || []).length >= 3 },
                    { text: '威望≥300', done: gameState.prestige >= 300 },
                ]
            },
            {
                id: '杀掉所有对手',
                category: '隐藏结局',
                title: '？？？',
                desc: '？？？',
                hint: '当府中再无竞争者时...',
                conditions: [
                    {
                        text: '竞争对手全部消失', done: gameState.npcs.filter(n => {
                            const r = n.role || '';
                            return n.gender === '女' && !n.isMaster &&
                                (r.includes('姨娘') || r.includes('通房') || r.includes('侧室') || r.includes('妾'));
                        }).length === 0
                    },
                    { text: '曾使用过危险物品', done: gameState._usedDangerItem === true },
                ]
            },
        ];

        // 计算每个结局的解锁状态
        return allEndings.map(ending => {
            const unlockedConditions = ending.conditions.filter(c => c.done).length;
            const totalConditions = ending.conditions.length;
            const isUnlocked = unlockedConditions === totalConditions;
            const progress = Math.floor((unlockedConditions / totalConditions) * 100);
            return {
                ...ending,
                isUnlocked,
                progress,
                unlockedConditions,
                totalConditions
            };
        });
    }

 function getTitleConfig() {
            // 优先用AI生成的配置
            if (gameState.titleConfig) return gameState.titleConfig;

            // 兜底默认（只在AI还没返回时用）
            return {
                master: '老爷',
                wife: '夫人',
                concubine: '姨娘',
                levels: ['通房丫鬟', '姨娘', '侧室', '平妻'],
                salaryMultiplier: 1,
                residences: { '通房丫鬟': '主院厢房', '姨娘': '偏院小居', '侧室': '独立院落', '平妻': '正院东厢' }
            };
        }



        function getBedSkillLevel() {
                const info = getSkillLevel('bedSkill');
                return info ? info.level.name : '生涩笨拙';
            }

 function getNpcFavor(name) {
            const npc = gameState.npcs.find(n => n.name === name);
            return npc ? npc.favor || 0 : 0;
        }

function checkUpcomingEvents() {
        if (!gameState.upcomingEvents || gameState.upcomingEvents.length === 0) return;

        // 简单处理：每旬有30%概率触发一个事件
        const triggeredIndex = gameState.upcomingEvents.findIndex(e => {
            if (e.time === '本旬' || e.time === '今日') return true;
            if (e.time === '下旬' && Math.random() < 0.5) {
                e.time = '本旬'; // 推进时间
                return false;
            }
            return Math.random() < 0.3;
        });

        if (triggeredIndex >= 0) {
            const event = gameState.upcomingEvents.splice(triggeredIndex, 1)[0];

            // 把事件加入机会卡片
            gameState.currentOpportunity = {
                title: '事件发生',
                desc: event.desc,
                type: '事件'
            };
        }
    }

async function generateMonthlyTask() {
        const prompt = `【生成本月任务】

玩家状态：
- ${gameState.playerName}，${gameState.identity}，${gameState.age}岁
- 威望：${gameState.prestige}（上限500）
- 主人好感：${gameState.npcs.find(n => n.isMaster)?.favor || 0}（上限500）
- 侍寝次数：${gameState.bedCount}
- 当前问题：${gameState.prestige < 0 ? '威望太低' : gameState.npcs.some(n => n.jealousy > 100) ? '有人嫉妒你' : '暂无'}

⚠️ 重要限制：
- 当前身份是「${gameState.identity}」，任务目标必须符合这个身份
- 所有属性上限500，不要设超过500的目标
- 目标要具体可执行，不要太宏大

请生成一个适合当前阶段的小任务。

返回JSON：
\`\`\`json
{
    "title": "任务标题（4-8字）",
    "description": "任务描述（怎么做、为什么）",
    "target": "目标（如：威望达到20/主人好感达到50）",
    "reward": "完成可能获得什么"
}
\`\`\``;

        try {
            const response = await callAI(prompt);
            const data = parseAIResponse(response);

            if (data) {
                gameState.currentTask = data;
            }
        } catch (error) {
            console.error('生成任务失败:', error);
            // 默认任务
            gameState.currentTask = {
                title: '站稳脚跟',
                description: '在府中立足，不要惹麻烦',
                target: '威望保持正数',
                reward: '安稳度日'
            };
        }
    }

function simulateWorld() {
    // ★ 精简版：只做必要的数据维护，不再本地干预AI剧情

    // 1. 兜底：老存档补isDead标记
    gameState.npcs.forEach(npc => {
        if (!npc.isDead && DEAD_RE.test(npc.status || '')) {
            npc.isDead = true;
            npc.faction = null;
            npc.jealousy = 0;
        }
    });

    // 2. 同步玩家好感到favorMap
    syncPlayerFavorToMap();

    // 3. 清理死人联盟
    if (gameState.npcAlliances) {
        gameState.npcAlliances = gameState.npcAlliances.filter(a => {
            const nA = gameState.npcs.find(n => n.name === a[0]);
            const nB = gameState.npcs.find(n => n.name === a[1]);
            return nA && nB && !isNpcDead(nA) && !isNpcDead(nB);
        });
    }

    // 4. 清理死人盟友
    if (gameState.allies && gameState.allies.length > 0) {
        gameState.allies = gameState.allies.filter(allyName => {
            const ally = gameState.npcs.find(n => n.name === allyName);
            return ally && !isNpcDead(ally);
        });
    }

    // 5. 清理临时NPC
    gameState.npcs = gameState.npcs.filter(npc => {
        if (npc.isTemporary) {
            npc.stayTime = (npc.stayTime || 0) + 1;
            if (npc.stayTime > 3) {
                addRumor(`${npc.name}（${npc.role}）离开了府邸`);
                cleanDeadNpcFromHistory(npc.name);
                return false;
            }
        }
        return true;
    });
}


async function endTurn() {
    if (gameState._isEndingTurn) {
        console.warn('[endTurn] 阻止重复调用');
        return;
    }
    gameState._isEndingTurn = true;

    const endTurnBtn = document.getElementById('drawerEndTurnBtn');
    if (endTurnBtn) endTurnBtn.disabled = true;


        closeDrawer();
        GenerationControl.show('正在推演本旬...');
        if (gameState.turnEvent) {
    if (gameState.turnEvent.handled) {
        gameState.turnEvent = null;
    } else if (!gameState.turnEvent._preserved) {
        addRumor(`你没有理会「${gameState.turnEvent.title}」这件事...`);
        gameState.turnEvent = null;
    } else {
        gameState.turnEvent._preserved = false;
    }
}

if (gameState.npcAction && gameState.npcAction.handled) {
    gameState.npcAction = null;
}


        // 第一步：本地计算
        advanceTime();
        simulateWorld();
        updatePosition();

       if (gameState.period === '上旬' && gameState._lastSalaryMonth !== gameState.month) {
         gameState.silver += gameState.position.salary;
         gameState._lastSalaryMonth = gameState.month;
         addRumor(`本月月例已发：+${gameState.position.salary}两银子`);
         showFloatNumber(gameState.position.salary);
     }


        const ending = checkEnding();
        if (ending) { showEnding(ending); gameState._isEndingTurn = false; if (endTurnBtn) endTurnBtn.disabled = false; return; }
        checkTaskCompletion();

        const statusChange = checkPromotion();
        const skillTriggers = checkSkillTrigger();
        skillTriggers.forEach(t => { t.effect(); addMemory(`技能精进：${t.skill}`, t.desc, 'normal'); });
        if (skillTriggers.length > 0) {
            setTimeout(() => { alert(`🎯 技能突破！\n\n${skillTriggers.map(t => `${t.skill}：${t.desc}`).join('\n')}`); }, 300);
        }
        if (statusChange) {
            const msg = statusChange.type === 'promotion'
                ? `🎉 恭喜！你从「${statusChange.from}」晋升为「${statusChange.to}」！`
                : `😢 你从「${statusChange.from}」降为「${statusChange.to}」...`;
            addRumor(msg);
            addMemory(statusChange.type === 'promotion' ? '身份晋升' : '身份降级', msg, 'promotion');
        }

        // 第三步：生产
        try {
            if (gameState._pendingBirth) {
                gameState._pendingBirth = false;
                await handleBirthEvent();
                await new Promise(r => setTimeout(r, 2000));
            }
        } catch (e) {
            console.error('[endTurn] 生产失败:', e); GenerationControl.hide();
            if (gameState.isPregnant && gameState.pregnantMonth >= 10) {
                gameState.isPregnant = false; gameState.pregnantMonth = 0;
                const _cGender = Math.random() > 0.5 ? '男' : '女';
                const _surname = (gameState.master || '').substring(0, 1) || '萧';
                const _namePool2 = _cGender === '男' ? ['承安','承泽','文昭','子铭'] : ['婉仪','若兰','思瑶','静怡'];
                const _usedNames2 = gameState.children.map(c => c.name);
                let _cName = _surname + _namePool2.find(n => !_usedNames2.includes(_surname + n)) || _surname + '宝' + gameState.children.length;
                gameState.children.push({ name: _cName, gender: _cGender, father: gameState._birthFather || gameState.master, age: 0, health: '健康', born: `${gameState.year}年${gameState.month}月` });
                addRumor('你顺利生下了孩子。');
            }
        }

                // 月信期直接跳过，完全不弹争宠窗
          if (gameState.bodyPhase === '月信期') {
    gameState.dailyGreeting = false;
    gameState.actionPoints = gameState.maxActionPoints;
    gameState.selectedActions = [];
    gameState.currentLocation = 'room';
    gameState._craftedThisTurn = false;

   

    try { await generateBackgroundData(); } catch(e) { console.error('后台任务失败:', e); }
    if (gameState._pendingReview) { gameState._pendingReview = false; triggerReviewAsManager(); }
    updateAllDisplays();
    updateDrawerActionPoints();
    autoSave();

    // 隐藏生成提示
    GenerationControl.hide();

    displayNewTurn();
    const periodCard = `<div style="background:linear-gradient(135deg,rgba(47,79,79,0.05),var(--white-jade));
        border:1px solid rgba(47,79,79,0.15);border-left:3px solid var(--green-ink);
        border-radius:0 10px 10px 0;padding:14px 16px;margin-bottom:15px;">
        <div style="font-size:13px;color:var(--green-ink);font-weight:bold;margin-bottom:8px;">🌙 今夜免于侍寝</div>
        <div style="font-size:12px;color:var(--text-light);line-height:1.8;">
            你正值<span style="color:var(--red-main);">月信期</span>，嬷嬷传话今晚不必侍寝。<br>
            你独自歇下，听着隔院隐约传来的丝竹声，心绪难平。
        </div>
    </div>`;
    const storyEl = document.getElementById('storyContent');
    if (endTurnBtn) endTurnBtn.disabled = false;
    storyEl.innerHTML = periodCard;
    gameState._isEndingTurn = false;
    return;
}

     // 第四步：侍寝前争宠
     GenerationControl.hide();
     let preBedChoice = null;
     try {
         preBedChoice = await showPreBedCompetition();
     } catch (e) { console.error('[endTurn] 争宠失败:', e); preBedChoice = { choice: 'none', bonus: 0 }; }
     window._lastPreBedChoice = preBedChoice;

     // 月信期跳过侍寝（保留作为兜底）
          if (preBedChoice?.choice === 'period_skip') {
         gameState.dailyGreeting = false;
         gameState.actionPoints = gameState.maxActionPoints;
         gameState.selectedActions = [];
         gameState.currentLocation = 'room';
         gameState._craftedThisTurn = false;

         try { await generateBackgroundData(); } catch(e) { console.error('后台任务失败:', e); }
         if (gameState._pendingReview) { gameState._pendingReview = false; triggerReviewAsManager(); }

         GenerationControl.hide();

         // ★ 1. 清屏
         var storyEl = document.getElementById('storyContent');
         if (storyEl) storyEl.innerHTML = '';

         // ★ 2. 月信期卡片（代替侍寝结果，放最上面）
         var periodTip = '';

         // 主人来访判定
         var masterForVisit = gameState.npcs.find(function(n) { return n.isMaster; });
         if (masterForVisit) {
             var mFavor = masterForVisit.favor || 0;
             var mBindng = masterForVisit.bindng || 0;
             var visitChance = 0;
             if (mBindng >= 300) visitChance = 60;
             else if (mBindng >= 200) visitChance = 40;
             else if (mFavor >= 200) visitChance = 25;
             else if (mFavor >= 100) visitChance = 10;

             if (Math.random() * 100 < visitChance) {
                 var visitBindng = Math.floor(5 + Math.random() * 10);
                 var visitFavor = Math.floor(3 + Math.random() * 8);
                 masterForVisit.bindng = Math.min(500, (masterForVisit.bindng || 0) + visitBindng);
                 masterForVisit.favor = Math.min(500, (masterForVisit.favor || 0) + visitFavor);

                 periodTip = '<div style="background:linear-gradient(135deg,rgba(201,168,108,0.1),var(--white-jade));' +
                     'border:1px solid var(--gold);border-left:3px solid var(--gold);' +
                     'border-radius:0 10px 10px 0;padding:14px 16px;margin-bottom:15px;">' +
                     '<div style="font-size:13px;color:var(--gold);font-weight:bold;margin-bottom:8px;">🌙 月信期 · 他来了</div>' +
                     '<div style="font-size:12px;color:var(--text-main);line-height:1.8;">' +
                     '你正值<span style="color:var(--red-main);">月信期</span>，本该独自歇下。<br><br>' +
                     '可入夜后不久，门外传来脚步声——<span style="color:var(--gold);font-weight:bold;">' + masterForVisit.name + '</span>来了。<br><br>' +
                     (mBindng >= 300
                         ? '他没有多说什么，只是坐在床边，替你掖了掖被角。"身子不舒服就别起来了。"语气淡淡的，手却很轻。你心头一暖，假装闭眼，其实睫毛微微颤动。他在床边坐了很久，直到你真的睡着。'
                         : mBindng >= 200
                         ? '他让人送来一碗红枣姜汤，看你喝了才走。临走时回头看了你一眼，欲言又止。月光下他的背影有些踌躇，你抱着被子，心跳得厉害。'
                         : '"听说你身体不适。"他站在门口没进来，语气公事公办，但眼神在你身上停了一会。留下一盒燕窝就走了。你打开盒子，里面还塞了一张字条。') +
                     '</div>' +
                     '<div style="display:flex;gap:15px;margin-top:12px;font-size:11px;">' +
                     '<span style="color:var(--gold);">💕 羁绊+' + visitBindng + '</span>' +
                     '<span style="color:var(--red-main);">❤️ 好感+' + visitFavor + '</span>' +
                     '</div></div>';
             }
         }

         if (!periodTip) {
             periodTip = '<div style="background:linear-gradient(135deg,rgba(47,79,79,0.05),var(--white-jade));' +
                 'border:1px solid rgba(47,79,79,0.15);border-left:3px solid var(--green-ink);' +
                 'border-radius:0 10px 10px 0;padding:14px 16px;margin-bottom:15px;">' +
                 '<div style="font-size:13px;color:var(--green-ink);font-weight:bold;margin-bottom:8px;">🌙 今夜免于侍寝</div>' +
                 '<div style="font-size:12px;color:var(--text-light);line-height:1.8;">' +
                 '你正值<span style="color:var(--red-main);">月信期</span>，嬷嬷传话今晚不必侍寝。<br>' +
                 '你独自歇下，听着隔院隐约传来的丝竹声，心绪难平。</div></div>';
         }

         // ★ 先写月信期卡片
         if (storyEl) storyEl.innerHTML = periodTip;

         // ★ 3. 调displayNewTurn追加事件+新旬提示（和安全期一样）
         displayNewTurn();

         updateAllDisplays();
         updateDrawerActionPoints();
         autoSave();
         gameState._isEndingTurn = false;
         if (endTurnBtn) endTurnBtn.disabled = false;
         return;
     }

        // 第五步：侍寝
        let bedData = null;
        try {
            bedData = await generateBedStoryComplete(preBedChoice);
        } catch (e) {
            console.error('[endTurn] 侍寝失败:', e); GenerationControl.hide();
       
            bedData = { bedChoice: '独寝', story: '今夜主人独自休息。', reactions: [] };
        }

        // 第六步：显示结果
        try {
            showBedResultScreen(bedData);
        } catch (e) {
            console.error('[endTurn] 显示结果失败:', e);
            gameState._isBedPhase = false; 
            gameState._isEndingTurn = false;  // ← 加这行
    if (endTurnBtn) endTurnBtn.disabled = false;  // ← 加这行
        
            gameState.dailyGreeting = false; gameState.actionPoints = gameState.maxActionPoints;
            gameState.selectedActions = []; gameState.currentLocation = 'room';
            displayNewTurn(); updateAllDisplays(); updateDrawerActionPoints();
        }

       // 背景任务延迟启动，等侍寝流式完成后再跑
gameState._backgroundTask = generateBackgroundData();
// ★ 修复：不在侍寝阶段自动存档，避免存入 _isBedPhase=true 的脏状态
// autoSave 改到 finishBedAndStartNewTurn 里执行
gameState._isEndingTurn = false;
if (endTurnBtn) endTurnBtn.disabled = false;





    }

// ==================== 翻牌子本地公式计算 ====================
    function calculateBedScores(preBedChoice) {
        const master = gameState.npcs.find(n => n.isMaster);
        if (!master) return [];

        const config = getTitleConfig();
        const preBedBonus = preBedChoice ? (preBedChoice.bonus || 0) : 0;

        // 装扮加成
        const equipBonus = (gameState.equipped?.headwear ? 5 : 0) +
            (gameState.equipped?.jewelry ? 5 : 0) +
            (gameState.equipped?.dress ? 10 : 0) +
            (gameState.equipped?.shoes ? 3 : 0);

        // 主人偏好加成
        function getPreferenceBonus(candidateName, isPlayer) {
            if (!master.preference) return 0;
            let bonus = 0;
            const pref = master.preference;
            if (isPlayer) {
                if (pref.includes('温柔') && (gameState.personality || '').includes('温柔')) bonus += 15;
                if (pref.includes('才艺') && (gameState.skills.music > 100 || gameState.skills.painting > 100)) bonus += 10;
                if (pref.includes('聪慧') && gameState.scheme > 100) bonus += 10;
            }
            return bonus;
        }

        // 花心惩罚：花心高=喜新厌旧，近期侍寝多次要惩罚
        const fickle = master.fickle || 30;
        const ficklePenaltyRate = fickle / 100;

        // 构建候选人列表
        const candidates = [];

        // 玩家
        const playerRecentBed = gameState.position.recentBedCount || 0;
        const playerFavor = (master.favorMap && master.favorMap[gameState.playerName] !== undefined)
            ? master.favorMap[gameState.playerName] : (master.favor || 0);

        const playerScore = Math.floor(
            playerFavor * 0.35 +
            gameState.beauty * 0.25 +
            gameState.bedSkill * 0.15 +
            equipBonus +
            preBedBonus +
            getPreferenceBonus(gameState.playerName, true) -
            playerRecentBed * 15 * ficklePenaltyRate +
            (Math.random() * 20 - 10)
        );

        candidates.push({
            name: gameState.playerName,
            role: gameState.identity,
            score: Math.max(0, playerScore),
            favor: playerFavor,
            beauty: gameState.beauty,
            bedSkill: gameState.bedSkill,
            recentBed: playerRecentBed,
            equipBonus: equipBonus,
            preBedBonus: preBedBonus,
            isPlayer: true,
            isInvestigated: true
        });

        // 竞争者NPC
        gameState.npcs.forEach(n => {
            if (n.gender !== '女' || n.isMaster) return;
            const role = n.role || '';
            const isChild = role.includes('之子') || role.includes('之女') ||
                role.includes('少爷') || role.includes('小姐');
                        if (isChild) return;
            if (isElderOrOldServant(n)) return;
            if (isNpcDead(n)) return;


            const isCompetitor = role.includes('姨娘') || role.includes('通房') ||
                role.includes('侧室') || role.includes('妾') ||
                role.includes('夫人') || role.includes('正室') ||
                role.includes(config.concubine) ||
                config.levels.some(l => role.includes(l));

            if (!isCompetitor) return;

            const npcFavor = (master.favorMap && master.favorMap[n.name] !== undefined)
                ? master.favorMap[n.name] : 30;
            const npcBeauty = n.npcBeauty || 80;
            const npcBedSkill = n.npcBedSkill || 50;
            const npcRecentBed = n.recentBedCount || 0;
            const npcEquipBonus = n.npcEquipped ? 15 : 0;

            // 正室用不同权重（威望/管家能力更重要）
            let npcScore;
            const isWife = role.includes('夫人') || role.includes('正室');
            if (isWife) {
                npcScore = Math.floor(
                    npcFavor * 0.2 +
                    (n.wifeAuthority || 0) * 0.3 +
                    npcBeauty * 0.15 +
                    npcBedSkill * 0.1 -
                    npcRecentBed * 15 * ficklePenaltyRate +
                    (Math.random() * 20 - 10)
                );
            } else {
                npcScore = Math.floor(
                    npcFavor * 0.35 +
                    npcBeauty * 0.25 +
                    npcBedSkill * 0.15 +
                    npcEquipBonus -
                    npcRecentBed * 15 * ficklePenaltyRate +
                    (Math.random() * 20 - 10)
                );
            }

            candidates.push({
                name: n.name,
                role: n.role,
                score: Math.max(0, npcScore),
                favor: npcFavor,
                beauty: npcBeauty,
                bedSkill: npcBedSkill,
                recentBed: npcRecentBed,
                isPlayer: false,
                isInvestigated: n.isInvestigated || false,
                isWife: isWife
            });
        });

        // 主人情欲低可能独寝
        const desire = master.desire || 50;
        if (desire < 35) {
            candidates.push({
                name: '独寝',
                role: '今夜独寝',
                score: Math.floor(60 - desire + (Math.random() * 20)),
                isPlayer: false,
                isAlone: true
            });
        }

        // 按分数排序
        candidates.sort((a, b) => b.score - a.score);
        return candidates;
    }


async function generateBackgroundData() {
            if (gameState._isAbandoned) return;
            gameState._isBackgroundTask = true;
            try {
                const master = gameState.npcs.find(n => n.isMaster);

                // 1. 主人日记
                if (gameState.period === '下旬' && Math.random() < 0.4) {
                    await generateMasterDiary();
                }

                // 2. 节日事件或普通旬事件
                const festival = checkFestival();
                if (festival && festival.type === 'major') {
                    gameState.turnEvent = await generateFestivalEvent(festival);
                } else if (Math.random() < 0.4) {
                    gameState.turnEvent = await generateTurnEvent();
                }

                // 3. 即将发生的事件
                checkUpcomingEvents();

                // 4. 季度考核
                if (gameState.period === '下旬' && gameState.month % 3 === 0) {
                    const config = getTitleConfig();
                    const levels = config.levels;
                    const levelIndex = levels.indexOf(gameState.identity);
                    if (levelIndex >= 2) {
                        gameState._pendingReview = true;
                    } else {
                        await triggerMonthlyReview();
                    }
                }

                // 5. 主人主动来找玩家
                if (master) {
                    await checkMasterActiveVisit(master);
                }

                // 6. 派系事件（每季度下旬触发）
                if (gameState.period === '下旬' && gameState.month % 3 === 0 && gameState.playerFaction) {
                    await triggerFactionEvent();
                }

                                // 7. 结局前置剧情检测
                checkEndingPrelude();

                // 8. 好感里程碑事件
if (!gameState.turnEvent) {
    const fm = checkFavorMilestone();
    if (fm) {
        gameState.turnEvent = {
            type: 'opportunity',
            source: gameState.master,
            title: fm.title,
            desc: fm.desc,
            detail: fm.hint,
            isPrelude: true,
            preludeId: 'favor_' + fm.id
        };
    }
}


           



            } catch (e) {
                console.error('后台生成失败:', e);
            }
            gameState._isBackgroundTask = false;
        }


async function triggerFactionEvent() {
        if (gameState.turnEvent) return; // 已有事件不叠加

        const faction = gameState.playerFaction;
        const factionNpcs = gameState.npcs.filter(n => n.faction === faction && !n.isMaster);
        if (factionNpcs.length === 0) return;

        const requester = factionNpcs[Math.floor(Math.random() * factionNpcs.length)];
        const oppFaction = faction === 'wife' ? 'elder' : 'wife';
        const oppNpcs = gameState.npcs.filter(n => n.faction === oppFaction);

        const tasks = [
            {
                title: `${requester.name}有请`,
                desc: `${requester.name}让你帮她传一个话`,
                detail: `${requester.name}想让你替她去${oppNpcs[0]?.name || '某人'}面前说几句好话，或者打探一些消息`,
                reward: { favor: 15, silver: 5 },
                risk: `对立派系好感-10`
            },
            {
                title: `派系考验`,
                desc: `你的盟友需要你表态`,
                detail: `${requester.name}要你在一件事上公开站队，这会让对立方记恨`,
                reward: { prestige: 10, favor: 20 },
                risk: `对立派系嫉妒+15`
            },
            {
                title: `盟友请托`,
                desc: `${requester.name}拜托你办一件事`,
                detail: `${requester.name}需要你帮她从${gameState.master}那里探个口风`,
                reward: { silver: 15, scheme: 5 },
                risk: `主人知道可能不高兴`
            }
        ];

        const task = tasks[Math.floor(Math.random() * tasks.length)];

        gameState.turnEvent = {
            type: 'opportunity',
            source: requester.name,
            title: task.title,
            desc: task.desc,
            detail: task.detail,
            isFactionEvent: true,
            factionReward: task.reward,
            factionRisk: task.risk,
            requesterName: requester.name
        };
    }

function checkPregnancy() {
            if (gameState.lastUsedAvoidChild) {
                gameState.lastUsedAvoidChild = false;
                return;
            }
            if (gameState.isPregnant) return;
             if (gameState._postBirthCooldown && gameState._postBirthCooldown > 0) {
        console.log('[怀孕] 产后冷却期，剩余', gameState._postBirthCooldown, '旬');
        return;
    }

            const bedPhase = gameState._bedBodyPhase || gameState.bodyPhase;
            if (bedPhase !== '受孕期') return;

            const master = gameState.npcs.find(n => n.isMaster);
            let chance = 20;
        chance *= (gameState.healthValue / 100);

        // 送子药加成
        if (gameState._fertilityBoost && gameState._fertilityBoostMonth === gameState.month) {
            chance *= 2;
            gameState._fertilityBoost = false; // 用完一次
            addRumor(`你服用了送子药，受孕机会大增`);
        }

            if (gameState.bedSkill >= 200) chance *= 0.7;
            if (gameState.age <= 25) chance *= 1.1;
            else if (gameState.age >= 35) chance *= 0.6;
            else if (gameState.age >= 30) chance *= 0.8;
            const desire = master?.desire || 50;
            if (desire >= 80) chance *= 1.5;
            else if (desire >= 60) chance *= 1.2;
            chance = Math.max(5, Math.min(60, chance));

            if (Math.random() * 100 < chance) {
                gameState.isPregnant = true;
                gameState.pregnantMonth = 1;
                 gameState._birthFather = gameState.lastBedPartner || gameState.master;
                if (Math.random() < 0.05) {
                    gameState.pregnantTwins = true;
                }
                setTimeout(() => {
                    alert('💫 你感觉身体有些异样...\n\n似乎有了身孕！');
                    addMemory('有孕', '你发现自己有了身孕...', 'child');
                    addRumor(`${gameState.playerName}似乎有了身孕...`);
                }, 500);
            }
            gameState._bedBodyPhase = null;
        }

function addNewNpc(npcData) {
    if (gameState.npcs.length >= 20) {
        console.log('NPC数量已达上限');
        return false;
    }
    if (!npcData || !npcData.name) {
        console.log('NPC数据无效');
        return false;
    }
    if (gameState.npcs.find(n => n.name === npcData.name)) {
        console.log('NPC已存在:', npcData.name);
        return false;
    }

    // 根据role自动推断性别（AI经常不返回gender字段）
    if (!npcData.gender) {
        const roleAndName = (npcData.role || '') + (npcData.name || '');
        if (/长随|小厮|管事|老爷|少爷|公子|大夫|太医|先生|师傅|掌柜|门房|马夫|车夫|护卫|侍卫|幕僚|长史|账房|伙计|家丁|书童|随从/.test(roleAndName)) {
            npcData.gender = '男';
        }
    }

    const role = npcData.role || '';

        const isChild = role.includes('之子') || role.includes('之女') || role.includes('所出') || role.includes('少爷') || role.includes('小姐') || role.includes('公子');
        if (isChild && gameState.year > 1 && !npcData.source) {
            npcData.isTemporary = true;
        }

        const newNpc = {
            name: npcData.name || '无名氏',
            age: npcData.age || 20,
            gender: npcData.gender || '女',
            role: npcData.role || '未知',
            category: npcData.category || null, 
            personality: npcData.personality || '',
            appearance: npcData.appearance || '',
            favor: npcData.favor || 0,
            bindng: 0,
            jealousy: npcData.initialJealousy || 0,
            desire: npcData.gender === '男' ? (npcData.desire || 0) : 0,
            possessiveness: npcData.gender === '男' && npcData.isMaster ? (npcData.possessiveness || 0) : 0,

            recentBedCount: 0,
            status: npcData.status || '刚出现在府中',
            isMaster: false,
            isTemporary: npcData.isTemporary || false,

            // ===== 完整属性（竞争者NPC使用）=====
            npcBeauty: npcData.npcBeauty || 0,
            npcScheme: npcData.npcScheme || 0,
            npcPrestige: npcData.npcPrestige || 0,
            npcBedSkill: npcData.npcBedSkill || 0,
            npcSkills: {
                music: npcData.npcSkills?.music || 0,
                painting: npcData.npcSkills?.painting || 0,
                needlework: npcData.npcSkills?.needlework || 0,
                cooking: npcData.npcSkills?.cooking || 0,
                medicine: npcData.npcSkills?.medicine || 0,
            },
            npcSilver: npcData.npcSilver || 0,
            npcEquipped: npcData.npcEquipped || null,

            // ===== 正室专属属性 =====
            familyPower: npcData.familyPower || 0,
            housekeepingAbility: npcData.housekeepingAbility || 0,
            wifeAuthority: npcData.wifeAuthority || 0,

            // ===== 主人专属属性（isMaster=true时使用）=====
            literacy: npcData.literacy || 0,
            martial: npcData.martial || 0,
            power: npcData.power || 0,
            fickle: npcData.fickle || 0,

            // ===== 打探解锁状态 =====
            isInvestigated: npcData.isInvestigated || false,

            relations: {},
            faction: npcData.faction || null


        };

                // 长辈不参与竞争
    if (/老夫人|太夫人|老太太|太太君|太君|老太君|婆母|姑母/.test(newNpc.role || '')) {
        newNpc.faction = 'elder';
        newNpc.jealousy = 0;
        newNpc.desire = 0;
    }

            gameState.npcs.push(newNpc);
    addRumor(`府中来了新面孔：${newNpc.name}（${newNpc.role}）`);
    purgeDeadNpcs();
    try { updateRelationPanel(); } catch(e) {}
    return true;
}


function checkPromotion() {
        const config = getTitleConfig();
        const levels = config.levels;
        const master = gameState.npcs.find(n => n.isMaster);
        const mf = master ? (master.favor || 0) : 0;
        const mb = master ? (master.bindng || 0) : 0;
        const cl = gameState.identityLevel || 0;
        let nl = cl, promoted = false, demoted = false;

        if (cl === 0) {
            if (gameState.children.length > 0) { nl = 1; promoted = true; }
            else if (mb >= 150 && mf >= 200 && gameState.prestige >= 30) { nl = 1; promoted = true; }
            else if (mf >= 300 && mb >= 100) { nl = 1; promoted = true; }
            else if (gameState.bedCount >= 30 && mf >= 150) { nl = 1; promoted = true; }
        } else if (cl === 1) {
            if (gameState.children.length >= 2) { nl = 2; promoted = true; }
            else if (mb >= 250 && mf >= 300 && gameState.prestige >= 60) { nl = 2; promoted = true; }
            else if (gameState.children.some(c => c.gender === '男') && mf >= 250 && mb >= 200) { nl = 2; promoted = true; }
        } else if (cl === 2) {
            if (mb >= 350 && mf >= 350 && gameState.prestige >= 150) { nl = 3; promoted = true; }
            else if (gameState.children.length >= 3 && mb >= 300 && mf >= 300) { nl = 3; promoted = true; }
        }

        if (!promoted && (cl === 1 || cl === 2)) {
            if (mf < 20 && gameState.prestige < -20) { nl = cl - 1; demoted = true; }
        }

        if (promoted || demoted) {
            const old = gameState.identity;
            gameState.identityLevel = nl;
            gameState.identity = levels[nl] || gameState.identity;
            updatePosition();
            return { type: promoted ? 'promotion' : 'demotion', from: old, to: gameState.identity };
        }
        return null;
    }

        

function checkFestival() {
            const month = gameState.month;
            const period = gameState.period;

            const festivals = {
                '1-上旬': {
                    name: '春节',
                    desc: '阖府团圆，拜年领赏',
                    type: 'major',
                    events: ['给长辈拜年', '领压岁钱', '团圆宴']
                },
                '1-中旬': {
                    name: '元宵节',
                    desc: '花灯如昼，或有良机',
                    type: 'major',
                    events: ['赏花灯', '猜灯谜', '偶遇机会']
                },
                '3-上旬': {
                    name: '上巳节',
                    desc: '踏青游春，曲水流觞',
                    type: 'minor',
                    events: ['踏青', '随主外出']
                },
                '5-上旬': {
                    name: '端午节',
                    desc: '龙舟竞渡，粽香四溢',
                    type: 'minor',
                    events: ['包粽子', '赛龙舟', '佩香囊']
                },
                '7-上旬': {
                    name: '七夕节',
                    desc: '牛郎织女，有情人相会',
                    type: 'major',
                    events: ['乞巧', '私会机会', '主人可能格外温柔']
                },
                '8-中旬': {
                    name: '中秋节',
                    desc: '月圆人团圆，赏月分月饼',
                    type: 'major',
                    events: ['赏月宴', '表演才艺', '争奇斗艳']
                },
                '9-上旬': {
                    name: '重阳节',
                    desc: '登高望远，敬老祈福',
                    type: 'minor',
                    events: ['登高', '给长辈请安']
                },
                '12-下旬': {
                    name: '除夕',
                    desc: '辞旧迎新，守岁领红包',
                    type: 'major',
                    events: ['守岁', '领赏', '新年心愿']
                }
            };

            const key = `${month}-${period}`;
            return festivals[key] || null;
        }
function advanceTime() {
                    


 if (!gameState.dailyGreeting) {
            gameState.greetingStreak = 0;
        }
        if (gameState.period === '上旬') {
            gameState.period = '中旬';
        } else if (gameState.period === '中旬') {
            gameState.period = '下旬';
        } else {
            gameState.period = '上旬';
            gameState.month++;
            updateBodyPhase();

                        if (gameState.isPregnant) {
                gameState.pregnantMonth++;
                if (gameState.pregnantMonth >= 10 && !gameState._pendingBirth) {
                    gameState._pendingBirth = true;
                }
                // 防止卡死：超过12月强制生产
                if (gameState.pregnantMonth >= 12) {
                    gameState.isPregnant = false;
                    gameState.pregnantMonth = 0;
                    gameState._pendingBirth = false;
                                        const childGender = Math.random() > 0.5 ? '男' : '女';
                    const masterSurname = (gameState.master || '').substring(0, 1) || '萧';
                    const namePool = childGender === '男'
                        ? ['承睿','承瑞','承远','承安','承泽','承轩','文昭','文渊','文彦','子铭','子恒','子轩']
                        : ['婉清','婉柔','婉仪','若兰','若云','若溪','思瑶','思妍','思蕊','静怡','静雅','静宜'];
                    const usedNames = gameState.children.map(c => c.name);
                    let childName;
                    for (const n of namePool) {
                        const fullName = masterSurname + n;
                        if (!usedNames.includes(fullName)) { childName = fullName; break; }
                    }
                    if (!childName) childName = masterSurname + namePool[Math.floor(Math.random() * namePool.length)] + (gameState.children.length + 1);
                                        gameState.children.push({
                        name: childName, gender: childGender,
                        father: gameState._birthFather || gameState.lastBedPartner || gameState.master,
                        age: 0, health: '健康',

                        born: `${gameState.year}年${gameState.month}月`
                    });
                    addRumor(`你顺利生下了${childGender === '男' ? '一个儿子' : '一个女儿'}！`);
                    addMemory('生产', `你生下了${childName}`, 'child');
                    gameState._birthFather = null;
    gameState._postBirthCooldown = 9;
                }
            }



            generateMonthlyTask().catch(e => console.error('任务生成失败:', e));

            if (gameState.period === '上旬') {
                gameState.position.recentBedCount = 0;
                gameState.npcs.forEach(npc => {
                    npc.recentBedCount = 0;
                });
            }

            if (gameState.month > 12) {
                gameState.month = 1;
                gameState.year++;
                gameState.age++;
                gameState.npcs.forEach(function(npc) {
    if (npc.age) npc.age++;
});
                checkWorldChange().catch(e => console.error('世界变化检测失败:', e));

                gameState.children.forEach(child => {
                    child.age = (child.age || 0) + 1;
                    if (child.health === '体弱' && Math.random() < 0.2) {
                        gameState.upcomingEvents.push({ time: '本旬', desc: `${child.name}身体不适，需要照看` });
                    }
                    if (child.age === 3 && !child.takenBy) {
                        addRumor(`${child.name}已经3岁了，开始牙牙学语。`);
                    }
                    if (child.age === 6 && !child.takenBy) {
                        gameState.upcomingEvents.push({ time: '近日', desc: `该考虑${child.name}的启蒙教育了` });
                    }
                });
            }
        }

        const weathers = ['晴朗', '多云', '微雨', '阴沉', '和风', '寒冷'];
        gameState._craftedThisTurn = false;
        gameState.weather = weathers[Math.floor(Math.random() * weathers.length)];
        gameState.festival = checkFestival();

        if (gameState.period === '上旬') {
            const seasonEvents = {
                3: { season: '春', event: '🌸 春暖花开，府中踏青赏花' },
                6: { season: '夏', event: '☀️ 盛夏纳凉，后院搭凉棚' },
                9: { season: '秋', event: '🍂 金秋时节，府中赏桂' },
                12: { season: '冬', event: '❄️ 寒冬围炉，府中备冬' }
            };
            const se = seasonEvents[gameState.month];
            if (se) {
                addRumor(se.event);
                if (se.season === '冬' && gameState.healthValue < 60) {
                    gameState.healthValue = Math.max(0, gameState.healthValue - 5);
                    updateHealthStatus();
                    addRumor(`天寒地冻，你的身体受了些影响`);
                }
                if (se.season === '春') {
                    gameState.healthValue = Math.min(100, gameState.healthValue + 3);
                    updateHealthStatus();
                }
            }
        }
        if (gameState._postBirthCooldown && gameState._postBirthCooldown > 0) {
            gameState._postBirthCooldown--;
            if (gameState._postBirthCooldown <= 0) {
                gameState._postBirthCooldown = 0;
                addRumor('你的身体已经恢复，可以再次受孕了');
            }
        }
        updateBodyPhase();
        updateMentalState();
        checkChildMilestone();
        checkSecretsExpiry();
        purgeDeadNpcs();




              gameState.npcs = gameState.npcs.filter(npc => {
            if (npc.isTemporary) {
                npc.stayTime = (npc.stayTime || 0) + 1;
                if (npc.stayTime > 3) {
                    addRumor(`${npc.name}（${npc.role}）离开了府邸`);
                    cleanDeadNpcFromHistory(npc.name);
                    return false;
                }
            }
            return true;
        });
    }

function updateBodyPhase() {
                // 怀孕期间没有月信
                if (gameState.isPregnant) {
                    gameState.bodyPhase = '孕期';
                    return;
                }

                const phaseMap = {
                    '上旬': ['月信期', '安全期', '受孕期', '安全期', '受孕期'],
                    '中旬': ['月信期', '安全期', '受孕期', '受孕期', '安全期'],
                    '下旬': ['安全期', '受孕期', '安全期', '受孕期', '受孕期']
                };
                const monthIndex = (gameState.month - 1) % 5;
                gameState.bodyPhase = phaseMap[gameState.period]?.[monthIndex] || '安全期';
            }

function saveSlot(index) {
    var saves = JSON.parse(localStorage.getItem('tongroomSaves') || '[]');
    var storyEl = document.getElementById('storyContent');
    gameState._savedStoryHTML = storyEl ? storyEl.innerHTML : '';
    
    // ★★★ 修复：存一份干净的副本，不把侍寝/结算中间态存进去 ★★★
    var cleanState = JSON.parse(JSON.stringify(gameState));
    cleanState._isBedPhase = false;
    cleanState._isEndingTurn = false;
    cleanState._pendingBirth = false;
    cleanState.isGenerating = false;
    cleanState._pendingActionRefund = false;
    
    saves[index] = {
        info: (gameState.mansion.name || '') + gameState.year + '年' + gameState.month + '月',
        time: new Date().toLocaleString(),
        state: JSON.stringify(cleanState)   // ← 用干净副本
    };
    localStorage.setItem('tongroomSaves', JSON.stringify(saves));
    updateSaveModal();
    alert('保存成功！');
}


function loadSlot(index) {
    var saves = JSON.parse(localStorage.getItem('tongroomSaves') || '[]');
    var save = saves[index];
    if (save) {
        if (gameState._backgroundTask) {
            try { gameState._backgroundTask = null; } catch(e) {}
        }
        if (_autoSaveTimer) { clearTimeout(_autoSaveTimer); _autoSaveTimer = null; }
        if (_loadingTimer) { clearInterval(_loadingTimer); _loadingTimer = null; }
        if (_storyLoadingTimer) { clearInterval(_storyLoadingTimer); _storyLoadingTimer = null; }
        gameState._isAbandoned = true;
        
        gameState = JSON.parse(save.state);
        gameState._isAbandoned = false;
        
        // ★★★ 修复：彻底清除所有可能残留的中间状态 ★★★
        gameState._isBedPhase = false;
        gameState._isEndingTurn = false;
        gameState._pendingBirth = false;
        gameState._pendingActionRefund = false;
        gameState.isGenerating = false;
        
        // ★★★ 核心修复：检测存档HTML是否包含侍寝流程按钮 ★★★
        // 如果包含，丢弃它！因为这些按钮会重新把标记设回true
        // 这就是"你之前改了标记但还是不好使"的根本原因
        if (gameState._savedStoryHTML) {
            var bedKeywords = [
                'finishBedAndStartNewTurn', 
                'showBedStep', 
                'avoidChildChoice',
                'showBedStoryDetail', 
                'bedPillowtalk',
                'refuseBed',
                'showBedStep2',
                'showBedStep3'
            ];
            var hasBedHTML = bedKeywords.some(function(keyword) { 
                return gameState._savedStoryHTML.includes(keyword); 
            });
            if (hasBedHTML) {
                console.warn('[loadSlot] 存档包含侍寝流程HTML，已丢弃，将显示新旬');
                gameState._savedStoryHTML = '';  // ← 丢弃含有炸弹的HTML
            }
        }

        // 读档时清洗已死NPC的历史记录
        if (gameState.conversationHistory) {
            gameState.npcs.forEach(function(n) {
                if (DEAD_RE.test(n.status || '')) {
                    cleanDeadNpcFromHistory(n.name);
                }
            });
        }

        closeModal('saveModal');
        showPage('gamePage');
        showGameView();
        updateAllDisplays();

        // 恢复存档时的剧情HTML，或显示新旬
        var storyEl = document.getElementById('storyContent');
        if (gameState._savedStoryHTML && storyEl) {
            storyEl.innerHTML = gameState._savedStoryHTML;
        } else {
            displayNewTurn();  // ← 侍寝HTML被丢弃后走这条路
        }

        alert('读取成功！');
    }
}


function loadGame() {
            const saves = JSON.parse(localStorage.getItem('tongroomSaves') || '[]');
            if (saves.some(s => s)) {
                openModal('saveModal');
            } else {
                alert('暂无存档');
            }
        }

function autoSave() {
    if (_autoSaveTimer) clearTimeout(_autoSaveTimer);
    _autoSaveTimer = setTimeout(function() {
        try {
            var storyEl = document.getElementById('storyContent');
            var storyHTML = storyEl ? storyEl.innerHTML : '';
            
            // ★★★ 修复：自动存档也用干净副本 ★★★
            var cleanState = JSON.parse(JSON.stringify(gameState));
            cleanState._savedStoryHTML = storyHTML;
            cleanState._isBedPhase = false;
            cleanState._isEndingTurn = false;
            cleanState._pendingBirth = false;
            cleanState.isGenerating = false;
            cleanState._pendingActionRefund = false;
            
            var saves = JSON.parse(localStorage.getItem('tongroomSaves') || '[]');
            saves[4] = {
                info: '【自动】' + (cleanState.mansion.name || '') + cleanState.year + '年' + cleanState.month + '月',
                time: new Date().toLocaleString(),
                state: JSON.stringify(cleanState)   // ← 用干净副本
            };
            localStorage.setItem('tongroomSaves', JSON.stringify(saves));
            console.log('✅ 自动存档（已清洁）');
        } catch (e) {
            console.error('自动存档失败:', e);
        }
    }, 2000);
}



function updateHealthStatus() {
            if (gameState.healthValue >= 80) gameState.health = '气血充盈';
            else if (gameState.healthValue >= 60) gameState.health = '气血平和';
            else if (gameState.healthValue >= 40) gameState.health = '偶有小恙';
            else gameState.health = '体弱多病';
        }

async function checkWorldChange() {
        // 10%概率发生大变化
       
        if (Math.random() > 0.08) return; // 8%概率

       const prompt = `【世界变化检测】

当前状态：
- 时间：${gameState.year}年
- 府邸：${gameState.mansion.name}（${gameState.mansion.type}）
- 主人：${gameState.master}（${gameState.npcs.find(n => n.isMaster)?.role}）
- 已过${gameState.year}年

请判断是否发生重大变化（选一个或无）：
1. 主人升官 → 提升职位（如知县→知府，千户→指挥使）
2. 主人失势 → 降级/获罪
3. 无变化（最常见）

⚠️ 升官后请提供新的职位名称和府邸类型

返回JSON：
\`\`\`json
{
    "hasChange": false,
    "changeType": null,
    "newRole": null,
    "description": null,
    "newMansion": {"name": "新府邸名", "type": "新类型"},
    "consequences": [],
    "titleConfig": {
        "master": "升官后的新称呼",
        "wife": "正室新称呼",
        "concubine": "妾室新称呼",
        "levels": ["新的四级身份"],
        "salaryMultiplier": 1,
        "residences": {"身份":"住处"}
    }

}
\`\`\``;

        try {
            const response = await callAI(prompt);
            const data = parseAIResponse(response);

            if (data && data.hasChange) {
                gameState.worldEvents.push({
                    year: gameState.year,
                    type: data.changeType,
                    desc: data.description
                });

                // 处理变化后果
                handleWorldChange(data);
            }
        } catch (error) {
            console.error('世界变化检测失败:', error);
        }
    }

async function handleWorldChange(data) {
            const master = gameState.npcs.find(n => n.isMaster);

            switch (data.changeType) {
                case '主人升官':
                    addRumor(`大喜！${gameState.master}升官了！`);
                    // 升官后：NPC全员威望小幅提升，主人情欲+
                    const masterU = gameState.npcs.find(n => n.isMaster);
                    if (masterU) {
                        masterU.desire = clamp((masterU.desire || 50) + 20, 0, 100);
                        masterU.possessiveness = clamp((masterU.possessiveness || 20) + 10, 0, 100);
                    }
                    gameState.prestige += 10;
                    showFloatNumber(10);


                    // 更新主人身份
                    if (master && data.newRole) {
                        master.role = data.newRole;
                    }

                    // 更新府邸
                    if (data.newMansion) {
                        gameState.mansion.name = data.newMansion.name || gameState.mansion.name;
                        gameState.mansion.type = data.newMansion.type || gameState.mansion.type;
                    }

                    // 清除缓存的称呼配置，下次会重新推断
                    if (data.titleConfig) {
                        gameState.titleConfig = data.titleConfig;
                    } else {
                        gameState.titleConfig = null;
                    }
                    if (gameState.titleConfig) {
                        const oldLevel = gameState.identityLevel || 0;
                        const newLevels = gameState.titleConfig.levels;
                        if (newLevels && newLevels[oldLevel]) {
                            const oldId = gameState.identity;
                            gameState.identity = newLevels[oldLevel];
                            addRumor(`你的称谓变更为「${gameState.identity}」`);
                        }
                    }



                    // 月例涨50%
                    gameState.position.salary = Math.ceil(gameState.position.salary * 1.5);

                    // 全府赏银
                    gameState.silver += 20;
                    addRumor(`府中大赏，你得了20两银子`);

                    // 可能新增NPC
                    gameState.upcomingEvents.push({
                        time: '近日',
                        desc: '府邸扩大，可能会有新的丫鬟仆从加入'
                    });

                    addMemory('主人升官', `${gameState.master}高升为${data.newRole || '更高职位'}！`, 'normal');
                    updatePosition();
                    break;

                case '主人失势':
                    addRumor(`${gameState.master}获罪，府中大乱...`);
                    // 失势后：所有人人心惶惶，嫉妒下降，各自自保
                    gameState.npcs.forEach(n => {
                        n.jealousy = Math.max(0, (n.jealousy || 0) - 20);
                        if (n.isMaster) {
                            n.desire = clamp((n.desire || 50) - 20, 0, 100);
                        }
                    });
                    gameState.prestige -= 10;
                    showFloatNumber(-10);


                    if (master && data.newRole) {
                        master.role = data.newRole;
                    }

                    if (data.titleConfig) {
                        gameState.titleConfig = data.titleConfig;
                    } else {
                        gameState.titleConfig = null;
                    }
                    if (gameState.titleConfig) {
                        const oldLevel = gameState.identityLevel || 0;
                        const newLevels = gameState.titleConfig.levels;
                        if (newLevels && newLevels[oldLevel]) {
                            const oldId = gameState.identity;
                            gameState.identity = newLevels[oldLevel];
                            addRumor(`你的称谓变更为「${gameState.identity}」`);
                        }
                    }



                    // 月例减半
                    gameState.position.salary = Math.max(1, Math.ceil(gameState.position.salary * 0.5));

                    // 可能被抄家
                    if (data.consequences && data.consequences.includes('抄家')) {
                        gameState.silver = Math.ceil(gameState.silver * 0.1);
                        addRumor(`府中被抄，银两几乎散尽`);
                    }

                    addMemory('主人失势', `${gameState.master}遭遇变故...`, 'normal');
                    updatePosition();
                    break;

                case '玩家被送人':
                    gameState.upcomingEvents.push({
                        time: '本旬',
                        desc: '你将被送往别处...'
                    });
                    addMemory('命运转折', '你将被送往别处...', 'normal');
                    break;
            }

            updateAllDisplays();
        }

function checkSkillTrigger() {
        const triggers = [];
        const s = gameState.skills;

        // 琴艺≥200：可在宴会上表演
        if ((s.music || 0) >= 200 && !gameState._skillTriggered_music200) {
            gameState._skillTriggered_music200 = true;
            triggers.push({
                skill: '琴艺',
                desc: '你的琴艺已足以在宴会上表演',
                effect: () => { gameState.prestige += 10; addRumor(`${gameState.playerName}琴艺出众，府中传开`); }
            });
        }

        // 医术≥150：可以调理身体
        if ((s.medicine || 0) >= 150 && !gameState._skillTriggered_med150) {
            gameState._skillTriggered_med150 = true;
            triggers.push({
                skill: '医术',
                desc: '你已能为自己调理身体',
                effect: () => { gameState.healthValue = Math.min(100, gameState.healthValue + 10); updateHealthStatus(); addRumor(`${gameState.playerName}略通医理`); }
            });
        }

        // 女红≥200：可以制作衣物
        if ((s.needlework || 0) >= 200 && !gameState._skillTriggered_nw200) {
            gameState._skillTriggered_nw200 = true;
            triggers.push({
                skill: '女红',
                desc: '你的女红已可制作精美衣物',
                effect: () => {
                    addItemToInventory('handmade_' + Date.now(), 1, { name: '亲手缝制的香囊', icon: '🎀', desc: '可送人+好感' });
                    addRumor(`${gameState.playerName}女红了得，做了个精美香囊`);
                }
            });
        }

        // 厨艺≥200：做菜加成翻倍
        if ((s.cooking || 0) >= 200 && !gameState._skillTriggered_cook200) {
            gameState._skillTriggered_cook200 = true;
            triggers.push({
                skill: '厨艺',
                desc: '你的厨艺已炉火纯青',
                effect: () => { addRumor(`${gameState.playerName}厨艺精湛，做的菜色香味俱全`); }
            });
        }

        // 书画≥200：可以赠送作品
        if ((s.painting || 0) >= 200 && !gameState._skillTriggered_paint200) {
            gameState._skillTriggered_paint200 = true;
            triggers.push({
                skill: '书画',
                desc: '你的书画已可裱起赠人',
                effect: () => {
                    addItemToInventory('painting_' + Date.now(), 1, { name: '亲笔书画', icon: '🖼️', desc: '可送人+大量好感' });
                    addRumor(`${gameState.playerName}书画颇有造诣`);
                }
            });
        }

        return triggers;
    }

function initMasterFavorMap() {
        const master = gameState.npcs.find(n => n.isMaster);
        if (!master) return;
        if (!master.favorMap) master.favorMap = {};

        const config = getTitleConfig();

        gameState.npcs.forEach(n => {
            if (n.name === master.name) return; // 跳过自己
            if (n.gender !== '女') return; // 只记录女性

            if (master.favorMap[n.name] !== undefined) return; // 已有则不覆盖

            const role = n.role || '';
            if ((role.includes('夫人') || role.includes('正室')) && 
    !/老夫人|太夫人|老太太|太太君|太君|老太君|婆母|姑母/.test(role)) {
    // 正室好感最高
    master.favorMap[n.name] = 100 + Math.floor(Math.random() * 50);
}
 else if (role.includes('姨娘') || role.includes('侧室') || role.includes(config.concubine)) {
                // 妾室随机
                master.favorMap[n.name] = 30 + Math.floor(Math.random() * 60);
            } else if (role.includes('通房')) {
                // 通房较低
                master.favorMap[n.name] = 10 + Math.floor(Math.random() * 40);
            } else {
                // 其他女性（丫鬟嬷嬷等）不参与
            }
        });

        // 玩家初始值 = 主人对玩家的好感
        master.favorMap[gameState.playerName] = master.favor || 0;
    }

function syncPlayerFavorToMap() {
        const master = gameState.npcs.find(n => n.isMaster);
        if (!master || !master.favorMap) return;
        master.favorMap[gameState.playerName] = master.favor || 0;
    }

function checkEndingPrelude() {
            const master = gameState.npcs.find(n => n.isMaster);
            if (!master) return;

            const favor = (master.favorMap?.[gameState.playerName]) || (master.favor || 0);
            const bindng = master.bindng || 0;

            const preludes = [
                {
                    id: 'prelude_favor250',
                    threshold: () => favor >= 250 && !gameState._preludes?.includes('prelude_favor250'),
                    event: {
                        type: 'opportunity',
                        source: master.name,
                        title: '他说了一句话',
                        desc: `${master.name}今日说了让你心跳加速的话...`,
                        detail: `好感到达250，主人开始有意无意地表达更深的情意`,
                        isPrelude: true,
                        preludeId: 'prelude_favor250'
                    }
                },
                {
                    id: 'prelude_bindng300',
                    threshold: () => bindng >= 300 && !gameState._preludes?.includes('prelude_bindng300'),
                    event: {
                        type: 'opportunity',
                        source: master.name,
                        title: '他似乎在考虑什么',
                        desc: `你发现${master.name}看你的眼神变了...`,
                        detail: `羁绊到达300，主人开始认真考虑你的位置`,
                        isPrelude: true,
                        preludeId: 'prelude_bindng300'
                    }
                },
                {
                    id: 'prelude_child_promotion',
                    threshold: () => gameState.children.length > 0 && (gameState.identityLevel || 0) === 0 && !gameState._preludes?.includes('prelude_child_promotion'),
                    event: {
                        type: 'opportunity',
                        source: master.name,
                        title: '名分的问题',
                        desc: `你有了孩子，名分的事不能再拖了`,
                        detail: `有了子嗣，府中开始议论你的名分问题`,
                        isPrelude: true,
                        preludeId: 'prelude_child_promotion'
                    }
                }
            ];

            for (const prelude of preludes) {
                if (prelude.threshold() && !gameState.turnEvent) {
                    if (!gameState._preludes) gameState._preludes = [];
                    gameState._preludes.push(prelude.id);
                    gameState.turnEvent = prelude.event;
                    break;
                }
            }
        }

function updateMentalState() {
    // 简化：精神状态不再由本地硬编码控制，交给AI通过剧情自然表现
    // 只保留基础正值，防止崩溃结局误触发
    if (gameState._mentalValue === undefined) gameState._mentalValue = 100;
    if (gameState._mentalValue < 50) gameState._mentalValue = 50;
    gameState._mentalState = '平和';
    gameState._mentalPenalty = 0;
}

function updatePosition() {
                const config = getTitleConfig();
                const allLevels = config.levels;
                const level = gameState.identityLevel || 0;
                const safeLevel = Math.max(0, Math.min(level, allLevels.length - 1));
                gameState.identityLevel = safeLevel;

                const expectedIdentity = allLevels[safeLevel];
                if (expectedIdentity) {
                    const isInLevels = allLevels.includes(gameState.identity);
                    if (!isInLevels) {
                        gameState.identity = expectedIdentity;
                    }
                }

                const baseSalary = [1, 5, 10, 20];
                gameState.position.salary = Math.ceil(
                    (baseSalary[safeLevel] || 1) * (config.salaryMultiplier || 1)
                );

                gameState.position.residence = config.residences[gameState.identity]
                    || config.residences[allLevels[safeLevel]]
                    || config.residences[allLevels[0]]
                    || '厢房';

                // ★ 剧本模式用dutyConfig，不走默认逻辑
if (gameState.storyline && gameState._storylineDuty) {
    gameState.position.duty = gameState._storylineDuty;
} else if (safeLevel >= 3) gameState.position.duty = '当家主母';
else if (safeLevel >= 2) gameState.position.duty = '管事娘子';
else if (safeLevel >= 1) gameState.position.duty = '闲居养尊';
else if (gameState.prestige >= 100) gameState.position.duty = '管事丫鬟';
else if (gameState.prestige >= 50) gameState.position.duty = '一等丫鬟';
else if (gameState.prestige >= 20) gameState.position.duty = '二等丫鬟';
else gameState.position.duty = '粗使丫鬟';



                if (gameState.prestige >= 300) gameState.reputation = '内宅楷模';
                else if (gameState.prestige >= 200) gameState.reputation = '颇有威名';
                else if (gameState.prestige >= 100) gameState.reputation = '小有名气';
                else if (gameState.prestige >= 50) gameState.reputation = '略有口碑';
                else if (gameState.prestige <= -50) gameState.reputation = '名声狼藉';
                else gameState.reputation = '默默无闻';

                // 占有欲高→主人会给额外赏赐（体现在月例上）
              const master = gameState.npcs.find(n => n.isMaster);
              if (master && (master.possessiveness || 0) >= 70) {
                  const bonus = Math.floor((master.possessiveness - 70) / 10) + 1; // 70占有→+1，80→+2，90→+3
                  gameState.position.salary += bonus;
                  if (!gameState._possessionBonusNotified) {
                      gameState._possessionBonusNotified = true;
                      addRumor(`${master.name}独占心思，额外赏你每月多${bonus}两月例`);
                  }
              }

            }
function applyPlayerBonuses(bonuses) {
        if (!bonuses) return;

        // 基础属性
        if (bonuses.beauty) gameState.beauty = clamp(gameState.beauty + bonuses.beauty, 0, 500);
        if (bonuses.scheme) gameState.scheme = clamp(gameState.scheme + bonuses.scheme, 0, 500);
        if (bonuses.prestige) gameState.prestige = clamp(gameState.prestige + bonuses.prestige, 0, 500);
        if (bonuses.bedSkill) gameState.bedSkill = clamp(gameState.bedSkill + bonuses.bedSkill, 0, 500);
        if (bonuses.silver) gameState.silver = Math.max(0, gameState.silver + bonuses.silver);

        // 技能
        if (bonuses.music) gameState.skills.music = clamp(gameState.skills.music + bonuses.music, 0, 500);
        if (bonuses.painting) gameState.skills.painting = clamp(gameState.skills.painting + bonuses.painting, 0, 500);
        if (bonuses.needlework) gameState.skills.needlework = clamp(gameState.skills.needlework + bonuses.needlework, 0, 500);
        if (bonuses.cooking) gameState.skills.cooking = clamp(gameState.skills.cooking + bonuses.cooking, 0, 500);
        if (bonuses.medicine) gameState.skills.medicine = clamp(gameState.skills.medicine + bonuses.medicine, 0, 500);

        console.log('已应用属性加成:', bonuses);
    }
function applyNpcChanges(changes) {
    changes.forEach(change => {
        const npc = gameState.npcs.find(n => n.name === change.name);
        if (!npc) return;
        if (isNpcDead(npc)) return;

        // ★ 修复：处理 favorDirection 字符串格式
        if (change.favorDirection && change.favor === undefined) {
            if (change.favorDirection === 'up') change.favor = 5 + Math.floor(Math.random() * 10);
            else if (change.favorDirection === 'down') change.favor = -(5 + Math.floor(Math.random() * 10));
            else change.favor = 0;
        }
        // ★ 修复：处理 bindngDirection 字符串格式
        if (change.bindngDirection && change.bindng === undefined) {
            if (change.bindngDirection === 'up') change.bindng = 3 + Math.floor(Math.random() * 8);
            else if (change.bindngDirection === 'down') change.bindng = -(3 + Math.floor(Math.random() * 5));
            else change.bindng = 0;
        }

        if (change.favor !== undefined) {

            npc.favor = clamp((npc.favor || 0) + change.favor, -100, 500);
        }
        // 记录主人好感变化到旬报
        if (npc.isMaster && change.favor) {
            if (!gameState._turnStatChanges) gameState._turnStatChanges = {};
            gameState._turnStatChanges['masterFavor'] =
                (gameState._turnStatChanges['masterFavor'] || 0) + change.favor;
        }
        if (npc.isMaster && change.bindng) {
            if (!gameState._turnStatChanges) gameState._turnStatChanges = {};
            gameState._turnStatChanges['masterBindng'] =
                (gameState._turnStatChanges['masterBindng'] || 0) + change.bindng;
        }

        if (change.bindng !== undefined) {
            npc.bindng = clamp((npc.bindng || 0) + change.bindng, 0, 500);
        }
        if (change.jealousy !== undefined) {
    // ★ 限制单次嫉妒变化不超过±30
    var jChange = Math.max(-30, Math.min(30, change.jealousy));
    npc.jealousy = clamp((npc.jealousy || 0) + jChange, 0, 500);
}

        if (change.status) {
            npc.status = change.status;
        }
        if (change.possessiveness !== undefined) {
    npc.possessiveness = clamp((npc.possessiveness || 0) + change.possessiveness, 0, 100);
}

    });
}

function applyStatChanges(changes) {
            if (changes.beauty) {
                gameState.beauty = clamp(gameState.beauty + changes.beauty, 0, 500);
                showFloatNumber(changes.beauty);
            }
            // 记录本旬变化（用于旬报）
            if (!gameState._turnStatChanges) gameState._turnStatChanges = {};
            const trackKeys = ['beauty', 'scheme', 'prestige', 'bedSkill', 'silver', 'healthValue'];
            trackKeys.forEach(key => {
                if (changes[key] && changes[key] !== 0) {
                    gameState._turnStatChanges[key] = (gameState._turnStatChanges[key] || 0) + changes[key];
                }
            });

            if (changes.scheme) {
                gameState.scheme = clamp(gameState.scheme + changes.scheme, 0, 500);
                showFloatNumber(changes.scheme);
            }
            if (changes.prestige) {
                gameState.prestige = clamp(gameState.prestige + changes.prestige, -500, 500);
                showFloatNumber(changes.prestige);
            }

            if (changes.bedSkill) {
                gameState.bedSkill = clamp(gameState.bedSkill + changes.bedSkill, 0, 500);
                showFloatNumber(changes.bedSkill);
            }
            if (changes.silver) {
                gameState.silver = Math.max(0, gameState.silver + changes.silver);
                showFloatNumber(changes.silver);
            }
            if (changes.healthValue) {
                gameState.healthValue = clamp(gameState.healthValue + changes.healthValue, 0, 100);
                updateHealthStatus();
            }
            // 技能更新
            if (changes.music) {
                gameState.skills.music = clamp(gameState.skills.music + changes.music, 0, 500);
            }
            if (changes.painting) {
                gameState.skills.painting = clamp(gameState.skills.painting + changes.painting, 0, 500);
            }
            if (changes.needlework) {
                gameState.skills.needlework = clamp(gameState.skills.needlework + changes.needlework, 0, 500);
            }
            if (changes.cooking) {
                gameState.skills.cooking = clamp(gameState.skills.cooking + changes.cooking, 0, 500);
            }
            if (changes.medicine) {
                gameState.skills.medicine = clamp(gameState.skills.medicine + changes.medicine, 0, 500);
            }

        }
  function getRelationTag(favor) {
            if (favor >= 400) return '情深意重';
            if (favor >= 300) return '心意相通';
            if (favor >= 200) return '情愫暗生';
            if (favor >= 100) return '颇有好感';
            if (favor >= 50) return '略有好感';
            if (favor <= -50) return '心生厌恶';
            return '初识';
        }

        async function generateTurnEvent() {
                const master = gameState.npcs.find(n => n.isMaster);
                const jealousNpc = gameState.npcs.find(n => (n.jealousy || 0) >= 100 && !gameState.jealousyTriggered[n.name]);

                const prompt = `【生成本旬事件】

当前状态：
- 玩家：${gameState.playerName}，${gameState.identity}
- 时间：${gameState.year}年${gameState.month}月${gameState.period}
- 主人：${master?.name}，好感${master?.favor || 0}
- 最近侍寝：${gameState.position.recentBedCount}次

${jealousNpc ? `⚠️ ${jealousNpc.name}(${jealousNpc.role})嫉妒值${jealousNpc.jealousy}，很可能发难！` : ''}

NPC状态：
${gameState.npcs.filter(n => !isNpcDead(n)).slice(0, 5).map(n => `- ${n.name}(${n.role})：好感${n.favor || 0}，嫉妒${n.jealousy || 0}`).join('\n')}

NPC主动行为（根据性格和嫉妒判断她们本旬会不会主动做什么）：
${gameState.npcs.filter(n => !isNpcDead(n) && !n.isMaster).slice(0, 6).map(n => {
    var j = n.jealousy || 0;
    var f = n.favor || 0;
    var hint = j >= 150 ? '很可能暗中使绊' : j >= 100 ? '可能找茬' : j >= 50 && f < 30 ? '心有不满' : f >= 100 ? '可能帮忙通风报信' : '按兵不动';
    return '- ' + n.name + '(' + n.role + ')[' + (n.personality || '') + ']嫉妒' + j + '好感' + f + (n.currentGoal ? '，目标：' + n.currentGoal : '') + ' → ' + hint;
}).join('\n')}

⚠️ NPC是活人！嫉妒高但性格胆小的人只会暗暗生气不会动手。性格阴狠的人即使嫉妒不高也可能搞事。请根据性格判断。
NPC之间也会互相搞事，不只是针对玩家！

请判断本旬是否发生事件（${jealousNpc ? '90%概率有事件' : '50%概率有事件'}）：

可能的事件：
- 主人召见/要求侍寝（好事）
- 有人刁难/陷害（坏事，嫉妒高时必发）
- 有人拉拢/示好（好事）
- 下人来报信（中立）
- 府中来客/有事（中立）
- 无事发生
- 收到匿名信（暗战开端）
- 食物/饮品有异味（被下毒嫌疑）
- 被栽赃（有人在你房里放了东西）
- 有人向主人告你的状


返回JSON：
\`\`\`json
{
    "hasEvent": true,
    "event": {
        "type": "danger/opportunity/neutral",
        "source": "谁引发的",
        "title": "6字内标题",
        "desc": "20字内描述",
        "detail": "详细情况"
    },
    "dynamics": [
        {"name": "NPC名", "text": "本旬动态"}
    ]
}
\`\`\`


无事发生时 hasEvent 设为 false。

同时为以下NPC各生成一条本旬动态（10-20字，符合性格）：
${gameState.npcs.filter(n => !n.isMaster && !isNpcDead(n) && !(n.role || '').includes('之子') && !(n.role || '').includes('之女')).map(n => `- ${n.name}（${n.role}）嫉妒${n.jealousy || 0}`).join('\n')}`;


                try {
                    const response = await callAI(prompt);
                    const data = parseAIResponse(response);

                                    if (data) {
                        // 处理NPC动态
                        if (data.dynamics && Array.isArray(data.dynamics)) {
                            if (!gameState.npcActionLog) gameState.npcActionLog = [];
                            const period = `${gameState.year}年${gameState.month}月${gameState.period}`;
                            data.dynamics.forEach(d => {
                                if (!d.name || !d.text) return;
                                const npc = gameState.npcs.find(n => n.name === d.name);
                                if (npc) npc.status = d.text;
                                gameState.npcActionLog.unshift({
                                    period,
                                    text: `${d.name}：${d.text}`,
                                    npcName: d.name
                                });
                            });
                            if (gameState.npcActionLog.length > 50) {
                                gameState.npcActionLog = gameState.npcActionLog.slice(0, 50);
                            }
                        }
                        // 处理旬事件
                        if (data.hasEvent && data.event) {
                            if (jealousNpc && data.event.source === jealousNpc.name) {
                                gameState.jealousyTriggered[jealousNpc.name] = true;
                            }
                            return data.event;
                        }
                    }
                    return null;

                 
                } catch (error) {
                    console.error('生成事件失败:', error);
                    return null;
                }
            }
    function checkTaskCompletion() {
        if (!gameState.currentTask || gameState.currentTask.completed) return;

        const task = gameState.currentTask;
        const target = (task.target || '').toLowerCase();
        let completed = false;

        // 解析目标类型
        const master = gameState.npcs.find(n => n.isMaster);

        // 威望类
        const prestigeMatch = target.match(/威望[^\d]*(\d+)/);
        if (prestigeMatch && gameState.prestige >= parseInt(prestigeMatch[1])) completed = true;

        // 好感类
        const favorMatch = target.match(/好感[^\d]*(\d+)/);
        if (favorMatch && master && (master.favor || 0) >= parseInt(favorMatch[1])) completed = true;

        // 侍寝类
        const bedMatch = target.match(/侍寝[^\d]*(\d+)/);
        if (bedMatch && gameState.bedCount >= parseInt(bedMatch[1])) completed = true;

        // 银两类
        const silverMatch = target.match(/银[两两][^\d]*(\d+)/);
        if (silverMatch && gameState.silver >= parseInt(silverMatch[1])) completed = true;

        // 羁绊类
        const bindMatch = target.match(/羁绊[^\d]*(\d+)/);
        if (bindMatch && master && (master.bindng || 0) >= parseInt(bindMatch[1])) completed = true;

        // 技能类
        const skillMap = { '琴': 'music', '书画': 'painting', '女红': 'needlework', '厨': 'cooking', '医': 'medicine' };
        for (const [key, skill] of Object.entries(skillMap)) {
            const re = new RegExp(key + '[^\\d]*(\\d+)');
            const m = target.match(re);
            if (m && (gameState.skills[skill] || 0) >= parseInt(m[1])) completed = true;
        }

        // 子嗣类
        if (target.includes('生子') || target.includes('子嗣')) {
            if (gameState.children.length > 0) completed = true;
        }

        // 容貌类
        const beautyMatch = target.match(/容貌[^\d]*(\d+)/);
        if (beautyMatch && gameState.beauty >= parseInt(beautyMatch[1])) completed = true;

        // 心计类
        const schemeMatch = target.match(/心计[^\d]*(\d+)/);
        if (schemeMatch && gameState.scheme >= parseInt(schemeMatch[1])) completed = true;

        if (completed) {
            task.completed = true;

            // 发放奖励
            let rewardText = '🎉 任务完成！';
            const rewards = [];

            // 基础奖励
            gameState.silver += 5;
            gameState.prestige += 3;
            rewards.push('银两+5', '威望+3');

            // 随机属性加成（和描述一致）
            const randomAttrs = ['beauty', 'scheme', 'bedSkill', 'music', 'painting', 'needlework', 'cooking', 'medicine'];
            const randomAttrNames = { beauty: '容貌', scheme: '心计', bedSkill: '侍寝技巧', music: '琴艺', painting: '书画', needlework: '女红', cooking: '厨艺', medicine: '医术' };
            const bonusAttr = randomAttrs[Math.floor(Math.random() * randomAttrs.length)];
            const bonusVal = Math.floor(Math.random() * 10) + 5;
            if (['beauty', 'scheme', 'bedSkill'].includes(bonusAttr)) {
                gameState[bonusAttr] = clamp(gameState[bonusAttr] + bonusVal, 0, 500);
            } else {
                gameState.skills[bonusAttr] = clamp((gameState.skills[bonusAttr] || 0) + bonusVal, 0, 500);
            }
            rewards.push(`${randomAttrNames[bonusAttr]}+${bonusVal}`);

            // 随机给一件小物品
            if (Math.random() < 0.4) {
                const rewardItems = [
                    { id: 'tonic', name: '补品', icon: '🍵', desc: '恢复健康' },
                    { id: 'gift_normal', name: '精致礼物', icon: '🎁', desc: '可送人' },
                    { id: 'perfume', name: '香料', icon: '🌸', desc: '提升魅力' }
                ];
                const ri = rewardItems[Math.floor(Math.random() * rewardItems.length)];
                addItemToInventory('task_reward_' + Date.now(), 1, ri);
                rewards.push(ri.name + '×1');
            }



            addRumor(`📋 完成任务「${task.title}」，获得奖励！`);

            // 好看的自定义弹窗
            setTimeout(() => {
                const taskHtml = `
        <div style="text-align:center;padding:10px 0;">
            <div style="font-size:40px;margin-bottom:10px;">🎉</div>
            <div style="font-size:18px;color:var(--text-main);font-weight:bold;margin-bottom:5px;">任务完成！</div>
            <div style="font-size:13px;color:var(--text-light);margin-bottom:15px;">${task.title}</div>
            
            <div style="background:linear-gradient(135deg,rgba(46,125,50,0.1),var(--white-jade));border:1px solid #2E7D32;border-radius:10px;padding:15px;margin-bottom:15px;text-align:left;">
                <div style="font-size:12px;color:#2E7D32;margin-bottom:8px;">🎁 获得奖励</div>
                ${rewards.map(r => `<div style="font-size:13px;color:var(--text-main);padding:4px 0;display:flex;align-items:center;gap:6px;">
                    <span style="color:var(--gold);">✦</span> ${r}
                </div>`).join('')}
            </div>
            
            <div style="font-size:11px;color:var(--text-light);">下月将生成新任务</div>
        </div>
    `;
                document.getElementById('actionModalTitle').innerHTML = `🏆 任务完成`;
                document.getElementById('actionModalContent').innerHTML = taskHtml;
                openModal('actionModal');
            }, 300);



        }
    }
async function generateMasterDiary() {
        const master = gameState.npcs.find(n => n.isMaster);
        if (!master) return;

        // 羁绊不够，不生成
        if ((master.bindng || 0) < 200) return;

        const prompt = `【主人日记】
以${master.name}的第一人称视角，写一篇关于${gameState.playerName}的日记。

主人信息：
- 姓名：${master.name}
- 性格：${master.personality || '未知'}
- 对玩家好感：${master.favor || 0}
- 对玩家羁绊：${master.bindng || 0}

玩家信息：
- 姓名：${gameState.playerName}
- 身份：${gameState.identity}
- 最近侍寝：${gameState.position.recentBedCount}次
- 容貌：${gameState.beauty}
- 侍寝技巧：${getBedSkillLevel()}

当前时间：${gameState.year}年${gameState.month}月${gameState.period}

【要求】
1. 用古代男子的口吻，写日记/内心独白
2. 根据好感度调整态度：
   - 好感<100：冷淡、审视
   - 好感100-200：有些兴趣
   - 好感200-300：暗生情愫
   - 好感>300：情深意重
3. 可以写：对玩家的印象、最近的相处、内心想法
4. 150-250字
5. 要有文学性，符合古代文人风格

返回JSON：
\`\`\`json
{
    "content": "日记内容",
    "mood": "书写时的心情（思念/烦躁/欢喜/平淡等）"
}
\`\`\``;

        try {
            const response = await callAI(prompt);
            const data = parseAIResponse(response);

            if (data && data.content) {
                // 添加到日记列表（最多保留10篇）
                gameState.masterDiary.unshift({
                    date: `${gameState.year}年${gameState.month}月${gameState.period}`,
                    content: data.content,
                    mood: data.mood || '平淡',
                    favor: master.favor || 0
                });

                if (gameState.masterDiary.length > 10) {
                    gameState.masterDiary.pop();
                }
            }
        } catch (error) {
            console.error('生成日记失败:', error);
        }
    }
async function triggerFavorEvent(milestone) {
            const master = gameState.npcs.find(n => n.isMaster);

            const prompt = `【好感阶段事件】${milestone.title}

主人${master.name}对${gameState.playerName}的好感达到${master.favor}。
阶段：${milestone.title}（${milestone.desc}）

请生成一个专属剧情（300-500字）：
- 展现主人对玩家态度的变化
- 可以是一个温暖的小细节
- 也可以是一次特殊的互动
- 要让玩家感受到关系的推进

返回JSON：
\`\`\`json
{
    "story": "剧情内容",
    "statChanges": {"bedSkill": 0},
    "npcChanges": [{"name": "${master.name}", "bindng": 10}],
    "specialItem": null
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
                    addMemory(milestone.title, milestone.desc, 'normal');

                    if (data.specialItem) {
                        addItemToInventory(
                            'gift_from_master_' + Date.now(), 1,
                            { name: data.specialItem, icon: '💎', desc: '主人赠送的礼物' }
                        );
                        addRumor(`${master.name}赏赐了${gameState.playerName}一件礼物`);
                    }
                } else {
                    displayStory(response);
                }
            } catch (e) {
                if (e.message === 'USER_CANCELLED') return;
                console.error('好感事件失败:', e);
                GenerationControl.hide();
            }

            updateAllDisplays();
        }
function checkFavorMilestone() {
            const master = gameState.npcs.find(n => n.isMaster);
            if (!master) return null;

            // 优先用favorMap里的数据
            const favor = (master.favorMap && master.favorMap[gameState.playerName] !== undefined)
                ? master.favorMap[gameState.playerName]
                : (master.favor || 0);

            const achieved = gameState._favorMilestones || [];

            const milestones = [
                {
                    threshold: 80,
                    id: 'f80',
                    title: '初入眼帘',
                    desc: '他开始有意无意地注意你...',
                    hint: '主人对你产生了兴趣'
                },
                {
                    threshold: 150,
                    id: 'f150',
                    title: '有所不同',
                    desc: '你发现他看你的眼神不一样了...',
                    hint: '主人对你的态度明显改变'
                },
                {
                    threshold: 250,
                    id: 'f250',
                    title: '情愫暗生',
                    desc: '他似乎有些离不开你了...',
                    hint: '主人开始依赖你'
                },
                {
                    threshold: 350,
                    id: 'f350',
                    title: '情深意重',
                    desc: '他待你已与旁人大不相同...',
                    hint: '主人对你情意深厚'
                },
                {
                    threshold: 450,
                    id: 'f450',
                    title: '此生唯你',
                    desc: '他悄悄说了一句让你心颤的话...',
                    hint: '主人对你一往情深'
                }
            ];

            for (const m of milestones) {
                if (favor >= m.threshold && !achieved.includes(m.id)) {
                    if (!gameState._favorMilestones) gameState._favorMilestones = [];
                    gameState._favorMilestones.push(m.id);
                    return m;
                }
            }
            return null;
        }

        
    async function generateFestivalEvent(festival) {
            const prompt = `【节日事件】${festival.name}

节日描述：${festival.desc}
可能的活动：${festival.events.join('、')}

玩家状态：
- ${gameState.playerName}，${gameState.identity}
- 容貌：${gameState.beauty}
- 才艺：琴${gameState.skills.music} 书画${gameState.skills.painting}

府中情况：
- 主人：${gameState.master}
- 其他妾室：${gameState.npcs.filter(n => n.role?.includes('姨娘')).map(n => n.name).join('、') || '无'}

请生成节日事件，这是表现机会也是危机：
- 表现好可能被赏赐、被注意
- 表现差可能丢人、被嘲笑
- 可能有人趁机陷害

返回JSON：
\`\`\`json
{
    "type": "opportunity",
    "source": "${festival.name}",
    "title": "${festival.name}",
    "desc": "节日活动描述",
    "detail": "详细场景设定",
    "festivalType": "${festival.type}",
    "possibleOutcomes": ["好结果", "坏结果"]
}
\`\`\``;

            try {
                const response = await callAI(prompt);
                const data = parseAIResponse(response);
                return data?.event || data;
            } catch (error) {
                console.error('节日事件生成失败:', error);
                return {
                    type: 'opportunity',
                    source: festival.name,
                    title: festival.name,
                    desc: festival.desc,
                    detail: festival.events[0]
                };
            }
        }
async function checkMasterActiveVisit(master) {
    const desire = master.desire || 0;
    const favor = master.favor || 0;
    const bindng = master.bindng || 0;

    let visitChance = 0;
    let visitReason = '';

    if (desire >= 80) { visitChance = 60; visitReason = 'desire_high'; }
    else if (desire >= 60) { visitChance = 35; visitReason = 'desire_medium'; }
    else if (bindng >= 200 && favor >= 150) { visitChance = 25; visitReason = 'bindng_high'; }
    else if (favor >= 200) { visitChance = 20; visitReason = 'favor_high'; }
    else { visitChance = 8; visitReason = 'random'; }

    if (gameState.bodyPhase === '月信期') visitChance = Math.floor(visitChance * 0.3);
    if (gameState.turnEvent) return;
    if (Math.random() * 100 >= visitChance) return;

    const visitTypes = {
        desire_high: { title: `${master.name}来了`, desc: `他今夜突然来到你房中...`, type: 'opportunity', detail: '主人情欲高涨，主动前来', masterDesire: desire },
        desire_medium: { title: `${master.name}来找你`, desc: `他今日心情似乎不错`, type: 'opportunity', detail: '主人主动来访，可能小坐', masterDesire: desire },
        bindng_high: { title: `${master.name}想见你`, desc: `他差人来说，让你去书房一趟`, type: 'opportunity', detail: '主人思念你，专程来找', masterDesire: desire },
        favor_high: { title: `${master.name}派人来说`, desc: `他让你去正院陪他用晚饭`, type: 'opportunity', detail: '主人特意召你共进晚饭', masterDesire: desire },
        random: { title: `意外来访`, desc: `${master.name}路过你院子，进来坐了坐`, type: 'neutral', detail: '主人路过，停留片刻', masterDesire: desire }
    };

    gameState.turnEvent = {
        ...visitTypes[visitReason],
        source: master.name,
        isMasterVisit: true,
        festivalType: 'normal'
    };
}
function calculateSchemeSuccess(playerScheme, defenderScheme, baseRate) {
    // playerScheme: 玩家心计
    // defenderScheme: 对手心计（NPC的npcScheme或0）
    // baseRate: 基础成功率
    if (baseRate === undefined) {
        // 兼容旧的单参数调用
        baseRate = playerScheme;
        playerScheme = gameState.scheme;
        defenderScheme = 0;
    }
    const schemeBonus = (playerScheme - defenderScheme) / 5;
    const mentalPenalty = (gameState._mentalPenalty || 0) * 100;
    const rate = Math.min(95, Math.max(10, baseRate + schemeBonus - mentalPenalty));
    return rate;  // ← 返回数字（成功率），不是boolean
}

async function fastForward() {
        if (!gameState.isPregnant) { alert('当前没有怀孕'); return; }
        if (!confirm(`将快进${10 - gameState.pregnantMonth}个月到生产，期间事件简略处理。\n确定吗？`)) return;

        showLoading(true, '月份流转中...');
        const monthsToSkip = 10 - gameState.pregnantMonth;

        for (let i = 0; i < monthsToSkip; i++) {
            for (let j = 0; j < 3; j++) {
                if (gameState.period === '上旬') gameState.period = '中旬';
                else if (gameState.period === '中旬') gameState.period = '下旬';
                else {
                    gameState.period = '上旬';
                    gameState.month++;
                    gameState.silver += gameState.position.salary;
                                    if (gameState.month > 12) {
                        gameState.month = 1;
                        gameState.year++;
                        gameState.age++;
                        gameState.npcs.forEach(function(npc) { if (npc.age) npc.age++; });

                        gameState.children.forEach(child => {
                            child.age = (child.age || 0) + 1;
                        });
                    }

                }
                simulateWorld();
            }
            gameState.pregnantMonth++;
            gameState.healthValue = Math.min(100, gameState.healthValue + 2);
            updateHealthStatus();
            if (Math.random() < 0.3) {
                const msgs = ['日子一天天过去，你安心养胎...', '主人送来了安胎补品', '你感觉胎儿在动了'];
                addRumor(msgs[Math.floor(Math.random() * msgs.length)]);
            }
        }

        showLoading(false);
        await handleBirthEvent();
        gameState.actionPoints = gameState.maxActionPoints;
        displayNewTurn();
        updateAllDisplays();
        autoSave();
    }

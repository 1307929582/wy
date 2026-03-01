
async function doUnifiedInteraction(type, targetId, actionId, actionName) {
        if (!GameVip.check()) {
            return;
        }
        if (type === 'husband') type = 'partner';

        if (ACTION_POINTS < 1) {
            showToast('行动力不足！');
            return;
        }
       

        if (type === 'tonight' && (G.rel.extra_intimacy_count || 0) >= 2) {
            showToast('本月已经主动制造过2次特殊时刻了~');
            return;
        }

        if (!useActionPoint(1)) return;

        const prompt = buildPrompt('interaction', { type, targetId, actionId, actionName });

        if (!prompt) {
            ACTION_POINTS += 1;
            updateStatusBar();
            return;
        }

        const g = gc();
const loadingTexts = {
    partner: `和${g.partnerShort}互动中...`,
    tonight: '夜幕降临...',
    in_laws: `和${g.inLawsTitle}互动中...`,
    parents: `和${g.parentsTitle}互动中...`,
    child: `和${(GAME_STATE.family?.children || [])[targetId]?.name || '孩子'}互动中...`,
    neighbor: '串门中...'
};


        const result = await callAISimple(prompt, loadingTexts[type] || '互动中...');

        if (!result) {
            ACTION_POINTS += 1;
            updateStatusBar();
            return;
        }

        applyInteractionResult(type, targetId, result);
        showInteractionResultModal(type, targetId, result);

        updateStatusBar();
        saveGameState(true); 
        checkAchievements();
    }
function applyInteractionResult(type, targetId, result) {
        // 魅力加成：魅力高，效果更好
        const charm = GAME_STATE.you?.charm || 50;
        const charmBonus = Math.floor((charm - 50) / 20); // 魅力70=+1, 魅力90=+2

        if (charmBonus > 0) {
            if (result.love_change && result.love_change > 0) {
                result.love_change += charmBonus;
            }
            if (result.harmony_change && result.harmony_change > 0) {
                result.harmony_change += charmBonus;
            }
            if (result.favor_change && result.favor_change > 0) {
                result.favor_change += charmBonus;
            }
        }
        // 通用：感情值
        if (result.love_change && GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.max(0, Math.min(100,
                (GAME_STATE.relationship.love_value || 50) + result.love_change
            ));
        }
        if (result.harmony_change && GAME_STATE.relationship) {
            GAME_STATE.relationship.harmony_value = Math.max(0, Math.min(100,
                (GAME_STATE.relationship.harmony_value || 50) + result.harmony_change
            ));
        }

        // 心情
        if (result.mood_change && GAME_STATE.you) {
            GAME_STATE.you.mood_value = Math.max(0, Math.min(100,
                (GAME_STATE.you.mood_value || 50) + result.mood_change
            ));
        }

        // 今晚特殊处理
        if (type === 'tonight' && result.success) {
            GAME_STATE.relationship.intimacy_this_month = (GAME_STATE.relationship.intimacy_this_month || 0) + 1;
            GAME_STATE.relationship.extra_intimacy_count = (GAME_STATE.relationship.extra_intimacy_count || 0) + 1;

            // ✅ 怀孕判定：使用统一守门函数
            if (canGetPregnantNow()) {
                const isMale = GAME_STATE?.player_gender === 'male';
                const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;

                const strategy = GAME_STATE.you?.birth_strategy || 'natural';
                let chance = result.pregnant_chance || 15;

                // 策略影响
                if (strategy === 'avoid') chance *= 0.2;
                if (strategy === 'trying') chance *= 3;

                // 生理期影响
                if (femalePerson.cycle?.phase === '排卵期') chance *= 2;
                if (femalePerson.cycle?.phase === '安全期') chance *= 0.3;
                if (femalePerson.cycle?.phase === '月事期') chance *= 0.1;

                // 年龄影响
                const femaleAge = femalePerson.age || 25;
                if (femaleAge >= 35) chance *= 0.7;
                if (femaleAge >= 40) chance *= 0.4;

                if (Math.random() * 100 < chance) {
                    femalePerson.pregnancy_status = '刚怀上';
                    femalePerson.pregnancy_month = 1;
                    console.log('🤰 怀孕了！');
                }
            } else {
                console.log('🛡️ 守门函数阻止：当前不能怀孕');
            }
        }


        // 家人关系
        if (result.relationship_change) {
            if (type === 'in_laws' && GAME_STATE.family?.in_laws) {
                GAME_STATE.family.in_laws.relationship = Math.max(0, Math.min(100,
                    (GAME_STATE.family.in_laws.relationship || 50) + result.relationship_change
                ));
            } else if (type === 'parents' && GAME_STATE.family?.parents) {
                GAME_STATE.family.parents.relationship = Math.max(0, Math.min(100,
                    (GAME_STATE.family.parents.relationship || 50) + result.relationship_change
                ));
            } else if (type === 'child' && GAME_STATE.family?.children?.[targetId]) {
                GAME_STATE.family.children[targetId].relationship_with_parents = Math.max(0, Math.min(100,
                    (GAME_STATE.family.children[targetId].relationship_with_parents || 50) + result.relationship_change
                ));
            }
        }

        // 邻居好感
        if (type === 'neighbor' && result.favor_change && GAME_STATE.neighbors?.[targetId]) {
            GAME_STATE.neighbors[targetId].favorability = Math.max(0, Math.min(100,
                (GAME_STATE.neighbors[targetId].favorability || 50) + result.favor_change
            ));
        }

        // 花钱 - 加上限保护
if (result.money_spent && GAME_STATE.game_info) {
    const maxSpend = Math.max((GAME_STATE.game_info.savings || 0) * 0.3, 100);
    const actualSpend = Math.min(Math.abs(result.money_spent), maxSpend);
    GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - actualSpend);
}


                // 收钱/钱变化
        if (result.money_change && GAME_STATE.game_info) {
            if ((type === 'partner' || type === 'husband') && result.money_change > 0) {
                // 管配偶要钱 → 进私房钱
                GAME_STATE.you.private_money = (GAME_STATE.you.private_money || 0) + result.money_change;
            } else {
                GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + result.money_change);
            }
        }
        if (result.money_gained && GAME_STATE.game_info) {
            if ((type === 'partner' || type === 'husband') && result.money_gained > 0) {
                GAME_STATE.you.private_money = (GAME_STATE.you.private_money || 0) + result.money_gained;
            } else {
                GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + result.money_gained);
            }
        }
        if (result.money_received && GAME_STATE.game_info) {
            if ((type === 'partner' || type === 'husband') && result.money_received > 0) {
                GAME_STATE.you.private_money = (GAME_STATE.you.private_money || 0) + result.money_received;
            } else {
                GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + result.money_received);
            }
        }


        // 收到礼物
        if (result.gift_received && result.gift_received.name) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push(result.gift_received);
        }

        // 八卦
        if (result.gossip_heard && GAME_STATE.gossip) {
            GAME_STATE.gossip.unshift(result.gossip_heard);
            if (GAME_STATE.gossip.length > 5) GAME_STATE.gossip = GAME_STATE.gossip.slice(0, 5);
        }
    }function showInteractionResultModal(type, targetId, result) {
        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

        // 数值变化
        let changes = [];
        if (result.love_change) changes.push(`💕 感情 ${result.love_change > 0 ? '+' : ''}${result.love_change}`);
        if (result.harmony_change) changes.push(`🤝 默契 ${result.harmony_change > 0 ? '+' : ''}${result.harmony_change}`);
        if (result.relationship_change) changes.push(`💕 关系 ${result.relationship_change > 0 ? '+' : ''}${result.relationship_change}`);
        if (result.favor_change) changes.push(`👍 好感 ${result.favor_change > 0 ? '+' : ''}${result.favor_change}`);
        if (result.mood_change) changes.push(`😊 心情 ${result.mood_change > 0 ? '+' : ''}${result.mood_change}`);
        if (result.money_spent) changes.push(`💰 花费 ${result.money_spent}元`);
        if (result.money_change > 0) changes.push(`💰 收入 +${result.money_change}元`);
        if (result.money_change < 0) changes.push(`💰 支出 ${result.money_change}元`);
        if (result.money_gained) changes.push(`💰 收到 +${result.money_gained}元`);
        if (result.money_received) changes.push(`💰 收到 +${result.money_received}元`);


        if (changes.length > 0) {
            content += `<div style="margin-top:10px;font-size:11px;color:#888;">${changes.join(' · ')}</div>`;
        }

        // 孩子反应
        if (result.child_reaction) {
            const child = G.children[targetId];
            content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;">
            <span style="color:#c08030;">${child?.gender === '男' ? '👦' : '👧'} ${child?.name || '孩子'}：</span>${result.child_reaction}
        </div>`;
        }

        // 礼物
        if (result.gift_received) {
            content += `<div style="margin-top:8px;font-size:11px;color:var(--success-color);">🎁 收到：${result.gift_received.name || result.gift_received}</div>`;
        }

        // 八卦
        if (result.gossip_heard) {
            content += `<div style="margin-top:8px;font-size:11px;color:#a08050;">👂 听说：${result.gossip_heard}</div>`;
        }

        // 感受
        if (result.your_feeling) {
            content += `<div style="margin-top:10px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;
        }

        showSimpleModal(result.title || '互动', content);
    }
     async function doUnifiedActivity(type, params = {}) {
        if (!GameVip.check()) {
            return;
        }
        const { name, cost = 0, actionCost = 1, icon = '📍' } = params;

        // 检查行动力
        if (ACTION_POINTS < actionCost) {
            showToast(`行动力不足！需要${actionCost}点`);
            return;
        }

        // 检查金钱
        if (cost > 0 && G.savings < cost) {
            showToast(`钱不够！需要${cost}元`);
            return;
        }

        // 扣除资源
        ACTION_POINTS -= actionCost;
        if (cost > 0) {
            GAME_STATE.game_info.savings -= cost;
            // 记账
            if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
            if (!GAME_STATE.ledger.expense) GAME_STATE.ledger.expense = [];
            GAME_STATE.ledger.expense.push({ item: name, amount: cost });
        }
        updateStatusBar();

        // 构建prompt
        const prompt = buildActivityPromptNew({ type, ...params });
        if (!prompt) {
            ACTION_POINTS += actionCost;
            if (cost > 0) GAME_STATE.game_info.savings += cost;
            updateStatusBar();
            return;
        }

        // 调用AI
        const result = await callAISimple(prompt, `${icon} ${name}...`);

        if (!result) {
            // 失败退还
            ACTION_POINTS += actionCost;
            if (cost > 0) GAME_STATE.game_info.savings += cost;
            updateStatusBar();
            return;
        }

        // 应用效果
        applyActivityResult(type, result, params);

        // 显示结果
        showActivityResultModal(type, result, params);

        updateStatusBar();
        saveGameState();
    }
function applyActivityResult(type, result, params) {
        // 心情
        if (result.mood_change) {
            GAME_STATE.you.mood_value = Math.max(0, Math.min(100,
                (GAME_STATE.you.mood_value || 50) + result.mood_change
            ));
        }

        // 感情（娱乐双人活动）
        if (result.love_change && GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.max(0, Math.min(100,
                (GAME_STATE.relationship.love_value || 50) + result.love_change
            ));
        }

       

        // 赚钱（副业）
        if (params.earnedMoney && !params.isCaught) {
            // 已在doSideJob里加过了，这里不重复
        }

                // 购买的物品进背包（逛一逛/赶集买的东西）
        if (result.purchased_items && Array.isArray(result.purchased_items)) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            result.purchased_items.forEach(item => {
                if (item && item.name) {
                    GAME_STATE.backpack.push({
                        name: item.name,
                        icon: item.icon || '📦',
                        description: `在${params.name || '外面'}买的`,
                        purchase_price: item.price || 0,
                        type: 'daily',
                        acquired_month: GAME_STATE.game_info?.month || 1,
                        acquired_year: GAME_STATE.game_info?.year || 1985
                    });
                }
            });
        }

        // 花钱保护（防止AI乱扣钱）
        if (result.money_spent && !params.cost && GAME_STATE.game_info) {
            const maxSpend = Math.max(Math.floor((GAME_STATE.game_info.savings || 0) * 0.3), 50);
            const actualSpend = Math.min(Math.abs(result.money_spent), maxSpend);
            GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - actualSpend);
        }


        // 获得物品
        if (result.item_got && typeof result.item_got === 'object' && result.item_got.name) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push(result.item_got);
        }
        if (result.gift_received && typeof result.gift_received === 'object' && result.gift_received.name) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push(result.gift_received);
        }

        // 八卦
        if (result.gossip_heard && GAME_STATE.gossip) {
            GAME_STATE.gossip.unshift(result.gossip_heard);
            if (GAME_STATE.gossip.length > 5) GAME_STATE.gossip = GAME_STATE.gossip.slice(0, 5);
        }

        // 技能
        if (result.skill_gained) {
            addSkill(result.skill_gained, params.name);
        }

        // 家人关系（旅行）
        if (result.relationship_change && params.familyType) {
            const familyKey = params.familyType;
            if (GAME_STATE.family?.[familyKey]) {
                GAME_STATE.family[familyKey].relationship = Math.max(0, Math.min(100,
                    (GAME_STATE.family[familyKey].relationship || 50) + result.relationship_change
                ));
            }
        }
    }
    function showActivityResultModal(type, result, params) {
        let content = '';

        // 旅行有特殊格式
        if (type === 'travel' && result.journey) {
            content = `
            <div style="margin-bottom:10px;">
                <div style="font-size:11px;color:var(--title-color);margin-bottom:4px;">🚶 路上</div>
                <div style="font-size:12px;line-height:1.8;">${formatContent(result.journey)}</div>
            </div>
            <div style="margin-bottom:10px;">
                <div style="font-size:11px;color:var(--title-color);margin-bottom:4px;">📍 到了</div>
                <div style="font-size:12px;line-height:1.8;">${formatContent(result.arrival)}</div>
            </div>
            <div>
                <div style="font-size:11px;color:var(--title-color);margin-bottom:4px;">📖 发生的事</div>
                <div style="font-size:12px;line-height:1.8;">${formatContent(result.event)}</div>
            </div>
        `;
        } else {
            content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        }

        // 副业特殊显示
        if (type === 'sidejob') {
            if (params.isCaught) {
                content += `<div style="margin-top:10px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">⚠️ 被抓了！罚款 ${Math.abs(params.earnedMoney)} 元</div>`;
            } else {
                content += `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">💰 赚了 ${params.earnedMoney} 元</div>`;
            }
        }

        // 效果汇总
        let extras = [];
        if (params.cost > 0) extras.push(`💰 花费：${params.cost}元`);
        if (result.money_spent) extras.push(`💰 额外花费：${result.money_spent}元`);
        if (result.mood_change) extras.push(`😊 心情 +${result.mood_change}`);
        if (result.love_change) extras.push(`💕 感情 +${result.love_change}`);
        if (result.item_got?.name) extras.push(`🎁 获得：${result.item_got.name}`);
                if (result.purchased_items?.length > 0) {
            result.purchased_items.forEach(item => {
                if (item?.name) extras.push(`🛒 买了：${item.icon || '📦'} ${item.name}${item.price ? '（' + item.price + '元）' : ''}`);
            });
        }

        if (result.gift_received?.name) extras.push(`🎁 收到：${result.gift_received.name}`);
        if (result.gossip_heard) extras.push(`👂 听说：${result.gossip_heard}`);
        if (result.skill_gained) extras.push(`✨ 技能：${typeof result.skill_gained === 'object' ? result.skill_gained.name : result.skill_gained}`);
        if (result.encounter) extras.push(`👀 ${result.encounter}`);

        if (extras.length > 0) {
            content += `<div style="margin-top:12px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;line-height:1.8;">${extras.join('<br>')}</div>`;
        }

        if (result.your_feeling) {
            content += `<div style="margin-top:10px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;
        }

        // 地点探索有继续逛的选项
        if (type === 'location') {
            const footer = ACTION_POINTS > 0
                ? `<button class="btn secondary" onclick="closeModal('event-modal')">继续逛</button><button class="btn" onclick="closeModal('event-modal');switchPage('home');">回家</button>`
                : `<button class="btn" onclick="closeModal('event-modal');switchPage('home');">回家</button>`;
            showSimpleModal(`📍 ${result.title || params.name}`, content, footer);
        } else {
            showSimpleModal(`${params.icon || '📍'} ${result.title || params.name}`, content);
        }
    }
function openCustomInput(type, extraData) {
            if (ACTION_POINTS < 1) {
                showToast('行动力不足！');
                return;
            }

            const g = gc();

            // 今晚互动特殊检查
            if (type === 'tonight') {
                const rel = GAME_STATE.relationship;
                if ((rel.extra_intimacy_count || 0) >= 2) {
                    showToast('本月已经主动制造过2次特殊时刻了~');
                    return;
                }
            }

            const config = {
                partner: {  // 改名：husband -> partner
                    title: `✏️ 和${g.partnerPetName}互动`,
                    hint: `你想和${g.partnerShort}做什么/说什么？`,
                    placeholder: `例如：跟${g.partnerShort}商量买电视的事、让${g.partnerShort}帮我捶背...`
                },
                tonight: {
                    title: '🌙 今晚你想...',
                    hint: `今晚你想怎么和${g.partnerShort}相处？`,
                    placeholder: `例如：给${g.partnerShort}唱首歌、穿上新衣服、说说心里话...`
                },
                neighbor: {
                    title: `🏘️ 和${extraData?.neighborName || '邻居'}互动`,
                    hint: `你想和${extraData?.neighborName || '邻居'}做什么/说什么？`,
                    placeholder: '例如：送点糖给她、借点酱油、打听隔壁的事...'
                },
                sidejob: {
                    title: '💼 自定义副业',
                    hint: '你想干点什么副业赚钱？',
                    placeholder: '例如：去河边卖冰棍、帮人写信、倒卖鸡蛋...'
                },
                travel: {
                    title: '🚂 自定义出行',
                    hint: '你想去哪里？',
                    placeholder: `例如：去县城赶集、去省城看病、回${g.parentsTitle}...`
                },
                location: {
                    title: '📍 自定义外出',
                    hint: '你想去哪/想干什么？',
                    placeholder: '例如：去河边洗衣服、偷偷去照相馆...'
                },
                child: {
                    title: `👶 和${extraData?.childName || '孩子'}互动`,
                    hint: `你想和${extraData?.childName || '孩子'}做什么/说什么？`,
                    placeholder: '例如：带他去公园玩、给他讲道理、问问学校的事...'
                },
                in_laws: {
                    title: `👴👵 和${g.inLawsTitle}互动`,
                    hint: `你想和${g.fatherInLaw}${g.motherInLaw}做什么/说什么？`,
                    placeholder: `例如：帮${g.motherInLaw}做饭、和${g.fatherInLaw}聊天...`
                },
                parents: {
                    title: `👨‍👩‍👧 和${g.parentsTitle}互动`,
                    hint: '你想和爸妈做什么/说什么？',
                    placeholder: `例如：回${g.parentsTitle}帮忙、给爸妈带东西...`
                }
            };

            // 兼容旧的 'husband' 类型
            if (type === 'husband') type = 'partner';

            const cfg = config[type] || config.location;

            document.getElementById('custom-interact-title').textContent = cfg.title;
            document.getElementById('custom-interact-hint').textContent = cfg.hint;
            document.getElementById('custom-interact-input').placeholder = cfg.placeholder;
            document.getElementById('custom-interact-input').value = '';

            CUSTOM_INTERACT_TYPE = type;
            if (extraData?.childIdx !== undefined) {
                CUSTOM_INTERACT_CHILD_IDX = extraData.childIdx;
            }
            if (extraData?.neighborIdx !== undefined) {
                CUSTOM_INTERACT_NEIGHBOR_IDX = extraData.neighborIdx;
            }

            openModal('custom-interact-modal');
        }

async function submitCustomInteract() {
        const input = document.getElementById('custom-interact-input').value.trim();
        if (!input) {
            showToast('请输入内容');
            return;
        }

        closeModal('custom-interact-modal');

        const type = CUSTOM_INTERACT_TYPE;
        let targetId = null;
        let actionName = input;

        // 如果是孩子互动
        if (type === 'child' && typeof CUSTOM_INTERACT_CHILD_IDX !== 'undefined') {
            targetId = CUSTOM_INTERACT_CHILD_IDX;
        }

        // 根据类型调用不同的处理
        switch (type) {
            case 'husband':
                await doUnifiedInteraction('husband', null, 'custom', input);
                break;
            case 'tonight':
                await doUnifiedInteraction('tonight', null, 'custom', input);
                break;
            case 'child':
                await doUnifiedInteraction('child', targetId, 'custom', input);
                break;
            case 'in_laws':
                await doUnifiedInteraction('in_laws', null, 'custom', input);
                break;
            case 'parents':
                await doUnifiedInteraction('parents', null, 'custom', input);
                break;
            case 'neighbor':
                await doUnifiedInteraction('neighbor', CUSTOM_INTERACT_NEIGHBOR_IDX || 0, 'custom', input);
                break;
            case 'location':
                await doUnifiedActivity('location', { name: input, cost: 0, actionCost: 1, icon: '📍' });
                break;
            case 'sidejob':
                await doCustomSideJob(input);
                break;
            case 'travel':
                await doCustomTravel(input);
                break;
            default:
                await doUnifiedActivity('location', { name: input, cost: 0, actionCost: 1, icon: '📍' });
        }
    }
 async function doCustomSideJob(jobName) {
        if (!useActionPoint(1)) return;

        const year = G.year;

        // 本地计算收入
        let earnedMoney = Math.floor(Math.random() * 20) + 5;
        let isCaught = false;

        if (year < 1978 && Math.random() < 0.15) {
            isCaught = true;
            earnedMoney = -Math.floor(Math.random() * 30 + 20);
        }

        GAME_STATE.game_info.savings = Math.max(0, G.savings + earnedMoney);

        await doUnifiedActivity('sidejob', {
            name: jobName,
            cost: 0,
            actionCost: 0, // 已经扣过了
            icon: '💼',
            risk: '中',
            earnedMoney: earnedMoney,
            isCaught: isCaught
        });
    }
async function doCustomTravel(destination) {
        await doUnifiedActivity('travel', {
            name: destination,
            cost: 10,
            actionCost: 2,
            icon: '🚂',
            transport: '汽车',
            time: '几小时'
        });
    }
    function openLocationModal(locIdx) {
        const locations = GAME_STATE.random_locations || GAME_STATE.available_locations || [];
        const loc = locations[locIdx];
        if (!loc) return;

        if (ACTION_POINTS < (loc.cost || 1)) {
            showToast('行动力不足！');
            return;
        }

        const funcs = loc.functions || ['explore'];

        let buttons = '';

        // 逛一逛（所有地点都有）
        buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');goToLocation('${escapeHtml(loc.name)}', ${loc.cost || 1})">🚶 逛一逛</button>`;
        const locNameLower = (loc.name || '').toLowerCase();
    if (/商店|百货|供销|超市|商场|市场|商贸/.test(locNameLower)) {
        if (!funcs.includes('shop_daily')) funcs.push('shop_daily');
        if (!funcs.includes('shop_furniture')) funcs.push('shop_furniture');
        if (!funcs.includes('shop_clothing')) funcs.push('shop_clothing');
    }
        // 买日用品
        if (funcs.includes('shop_daily')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('general')">🛒 买东西</button>`;
        }

        // 买大件
        if (funcs.includes('shop_furniture')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('furniture')">🛋️ 买大件</button>`;
        }

        // 买衣服
        if (funcs.includes('shop_clothing')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('clothing')">👗 买衣服</button>`;
        }

        // 娱乐
        if (funcs.includes('entertainment')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openEntertainmentModal()">🎭 找乐子</button>`;
        }

        // 看病
        if (funcs.includes('hospital')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');goToHospital()">🏥 看病</button>`;
        }

        // 出远门
        if (funcs.includes('travel')) {
            buttons += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openTravelModal()">🚂 出远门</button>`;
        }

        document.getElementById('event-modal-title').textContent = loc.icon + ' ' + loc.name;
        document.getElementById('event-modal-body').innerHTML = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">${loc.icon}</div>
            <div style="font-size:11px;color:#888;margin-top:8px;">消耗 ${loc.cost || 1} 行动力</div>
        </div>
        ${buttons}
    `;
        document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">不去了</button>`;
        openModal('event-modal');
    }
   async function goToLocation(locationName, actionCost) {
        if (!useActionPoint(actionCost || 1)) return;

        await doUnifiedActivity('location', {
            name: locationName,
            cost: 0,
            actionCost: 0,
            icon: '📍'
        });
    }
    function openTravelModal() {
        if (!GAME_STATE.random_travel_destinations || GAME_STATE.random_travel_destinations.length === 0) {
            generateAndOpen('travel', openTravelModal);
            return;
        }

        const destinations = getOptions('travel');
        const savings = GAME_STATE.game_info?.savings || 0;
        const loc = GAME_STATE.game_info?.location;

        let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">📍 当前位置</div>
            <div style="font-size:13px;font-weight:bold;color:var(--title);margin-top:4px;">
                ${loc?.province || ''} ${loc?.city || ''}
            </div>
        </div>
        <div style="font-size:10px;color:#888;margin-bottom:10px;">
            💰 存款：${savings}元 | ⚡ 行动力：${ACTION_POINTS}/${GAME_CONFIG.MAX_ACTION_POINTS}
        </div>
    `;

        destinations.forEach((dest, idx) => {
            const canAfford = savings >= (dest.cost || 0);
            const actualActionCost = Math.min(dest.actionCost || 2, 2);
const hasEnergy = ACTION_POINTS >= actualActionCost;
            const canGo = canAfford && hasEnergy;

            html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${canGo ? 'white' : '#fafafa'};border:1.5px solid ${canGo ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canGo ? 'opacity:0.6;' : ''}">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${dest.icon || '🚂'}</span>
                        <span style="font-weight:bold;color:var(--text);">${dest.name}</span>
                    </div>
                    ${dest.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${dest.desc}</div>` : ''}
                    ${dest.transport ? `<div style="font-size:9px;color:#666;margin-top:2px;">🚌 ${dest.transport} · ${dest.time || ''}</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:12px;font-weight:bold;color:${canAfford ? '#c08030' : 'var(--danger)'};">${dest.cost || 0}元</div>
                    <div style="font-size:9px;color:${hasEnergy ? '#888' : 'var(--danger)'};">-${Math.min(dest.actionCost || 2, 2)}⚡</div>
                    ${canGo ? `<button class="btn small" style="margin-top:4px;" onclick="startTravel('${dest.id}')">出发</button>` : `<div style="font-size:9px;color:#999;margin-top:4px;">${!canAfford ? '钱不够' : '行动力不足'}</div>`}
                </div>
            </div>
        `;
        });

        document.getElementById('event-modal-title').innerHTML = '🚂 出远门 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_travel_destinations=[];openTravelModal();" title="刷新">🔄</span>';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">不去了</button>`;
        openModal('event-modal');
    }

  async function startTravel(destId) {
    const destinations = getOptions('travel');
    const dest = destinations.find(d => d.id === destId);
    if (!dest) return;

    await doUnifiedActivity('travel', {
        name: dest.name,
        cost: dest.cost,
        actionCost: Math.min(dest.actionCost || 2, 2),
        icon: dest.icon,
        transport: dest.transport,
        time: dest.time,
        familyType: dest.id === 'parents_home' ? 'parents' : (dest.id === 'in_laws_home' ? 'in_laws' : null)
    });
}

    function openEntertainmentModal() {
                if (!GAME_STATE.random_entertainment || GAME_STATE.random_entertainment.length === 0) {
                    generateAndOpen('entertainment', openEntertainmentModal);
                    return;
                }

                const options = getOptions('entertainment');
                const savings = GAME_STATE.game_info?.savings || 0;
                const year = GAME_STATE.game_info?.year || 1985;

                let html = `<div style="font-size:11px;color:#888;margin-bottom:12px;text-align:center;">${year < 1980 ? '那个年代娱乐不多，但也有乐子' : '改革开放了，娱乐多起来了'}</div>`;

                options.forEach((opt, idx) => {
                    const optCost = parseInt(opt.cost) || 0;
const canAfford = savings >= optCost;
                    html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${canAfford ? 'white' : '#fafafa'};border:1.5px solid ${canAfford ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canAfford ? 'opacity:0.6;' : ''}">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${opt.icon || '🎭'}</span>
                        <span style="font-weight:bold;color:var(--text);">${opt.name}</span>
                        ${opt.couple ? '<span style="font-size:9px;background:#fff0f5;color:#a05080;padding:1px 4px;border-radius:4px;">双人</span>' : ''}
                    </div>
                    ${opt.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${opt.desc}</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:12px;font-weight:bold;color:${canAfford ? '#c08030' : 'var(--danger)'};">${(opt.cost || 0) > 0 ? opt.cost + '元' : '免费'}</div>
                    ${canAfford ? `<button class="btn small" style="margin-top:4px;" onclick="doEntertainment('${opt.id}')">去玩</button>` : `<div style="font-size:9px;color:#999;margin-top:4px;">钱不够</div>`}
                </div>
            </div>
        `;
                });

                document.getElementById('event-modal-title').innerHTML = '🎭 找点乐子 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_entertainment=[];openEntertainmentModal();" title="刷新">🔄</span>';
                document.getElementById('event-modal-body').innerHTML = html;
                document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
                openModal('event-modal');
            }
async function doEntertainment(optId) {
        const options = getOptions('entertainment');
        const opt = options.find(o => o.id === optId);
        if (!opt) return;

        closeModal('event-modal');

        await doUnifiedActivity('entertainment', {
            name: opt.name,
            cost: opt.cost,
            actionCost: 1,
            icon: opt.icon,
            desc: opt.desc,
            isCouple: opt.couple,
            moodBoost: opt.mood
        });
    }
    function openNeighborInteractModal(neighborIdx) {
            const neighbor = GAME_STATE.neighbors[neighborIdx];
            if (!neighbor) return;

            const interactions = GAME_STATE.random_neighbor_interactions?.find(
                n => n.neighbor_index === neighborIdx
            )?.interactions || [
                    { id: 'visit', name: '串门', icon: '🚪' },
                    { id: 'chat', name: '聊天', icon: '💬' }
                ];

            let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:30px;">👤</div>
            <div style="font-size:14px;font-weight:bold;color:var(--title);margin-top:8px;">${neighbor.name}</div>
            <div style="font-size:11px;color:#888;">${neighbor.relation || '邻居'} · 好感${neighbor.favorability || 50}</div>
        </div>
        <div class="action-grid" style="grid-template-columns: repeat(3, 1fr);">
    ${interactions.slice(0, 2).map(action => `
        <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doNeighborInteraction(${neighborIdx}, '${action.id}', '${escapeHtml(action.name)}')">
            <div class="action-icon">${action.icon}</div>
            <div class="action-name">${action.name}</div>
        </div>
    `).join('')}
    <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="closeModal('event-modal');openCustomInput('neighbor', {neighborIdx: ${neighborIdx}, neighborName: '${escapeHtml(neighbor.name)}'})">
        <div class="action-icon">✏️</div>
        <div class="action-name">自定义</div>
    </div>
</div>

    `;

            document.getElementById('event-modal-title').textContent = '🏘️ ' + neighbor.name;
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = '<button class="btn secondary" onclick="closeModal(\'event-modal\')">算了</button>';
            openModal('event-modal');
        }

async function doNeighborInteraction(neighborIdx, actionId, actionName) {
        closeModal('event-modal');
        await doUnifiedInteraction('neighbor', neighborIdx, actionId, actionName);
    }
async function interactWithFriend(idx) {
            const f = (GAME_STATE.friends || [])[idx];
            if (!f) return;
            if (!useActionPoint(1)) return;

            const prompt = `玩家去找闺蜜/朋友"${f.name}"（${f.relation || '朋友'}，好感${f.favorability || 50}）。生成一个闺蜜互动剧情（80-100字），第二人称视角，可以聊八卦、诉苦、逛街等。返回JSON：{"title":"标题","content":"剧情...","gossip_heard":"听到的八卦或null","mood_change":数字,"favor_change":数字,"your_feeling":"感受"}`;

            const result = await callAISimple(prompt, `和${f.name}聊天中...`);

            if (result) {
                // 更新好感度
                if (result.favor_change) {
                    GAME_STATE.friends[idx].favorability = Math.max(0, Math.min(100, (f.favorability || 50) + result.favor_change));
                }
                // 更新心情
                if (result.mood_change) {
                    GAME_STATE.you.mood_value = Math.max(0, Math.min(100, (GAME_STATE.you.mood_value || 50) + result.mood_change));
                }
                // 添加八卦
                if (result.gossip_heard && GAME_STATE.gossip) {
                    GAME_STATE.gossip.unshift(result.gossip_heard);
                    if (GAME_STATE.gossip.length > 5) GAME_STATE.gossip = GAME_STATE.gossip.slice(0, 5);
                }

                saveGameState();
                updateStatusBar();

                let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
                if (result.gossip_heard) {
                    content += `<div style="margin-top:10px;padding:8px;background:#fff8f0;border-radius:8px;font-size:11px;">👂 听说：${result.gossip_heard}</div>`;
                }
                let changes = [];
                if (result.mood_change) changes.push(`😊 心情 +${result.mood_change}`);
                if (result.favor_change) changes.push(`💕 好感 +${result.favor_change}`);
                if (changes.length > 0) {
                    content += `<div style="margin-top:8px;font-size:11px;color:#888;">${changes.join(' · ')}</div>`;
                }

                showSimpleModal(`👩‍❤️‍👩 ${result.title || '和' + f.name + '聊天'}`, content);
            } else {
                ACTION_POINTS += 1;
                updateStatusBar();
            }
        }
function openLearnModal() {
        if (!GAME_STATE.random_learn_options || GAME_STATE.random_learn_options.length === 0) {
            generateAndOpen('learn', openLearnModal);
            return;
        }

        const options = getOptions('learn');
        const savings = GAME_STATE.game_info?.savings || 0;
        const year = GAME_STATE.game_info?.year || 1985;

        let html = `<div style="font-size:11px;color:#888;margin-bottom:12px;text-align:center;">${year < 1980 ? '知识改变命运' : '活到老学到老'}</div>`;

        options.forEach(opt => {
    const cost = parseInt(opt.cost) || 0;  // ✅ 强制转数字
    const canAfford = savings >= cost;
    const hasEnergy = ACTION_POINTS >= 1;
    const canDo = canAfford && hasEnergy;

    html += `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${canDo ? 'white' : '#fafafa'};border:1.5px solid ${canDo ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canDo ? 'opacity:0.6;' : ''}">
            <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:20px;">${opt.icon}</span>
                    <span style="font-weight:bold;color:var(--text);">${opt.name}</span>
                    ${opt.currentLevel ? `<span style="font-size:9px;background:#e8f0ff;color:#6080c0;padding:1px 4px;border-radius:4px;">Lv${opt.currentLevel}</span>` : ''}
                </div>
                ${opt.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${opt.desc}</div>` : ''}
                ${opt.skill ? `<div style="font-size:10px;color:var(--success);margin-top:2px;">✨ 可学技能：${opt.skill}</div>` : ''}
                ${opt.time ? `<div style="font-size:10px;color:#666;margin-top:2px;">⏰ ${opt.time}</div>` : ''}
            </div>
            <div style="text-align:right;">
                <div style="font-size:12px;font-weight:bold;color:${canAfford ? '#c08030' : 'var(--danger)'};">${cost > 0 ? cost + '元' : '免费'}</div>
                ${canDo ? `<button class="btn small" style="margin-top:4px;" onclick="startLearning('${opt.id}')">去学</button>` : `<div style="font-size:9px;color:#999;margin-top:4px;">${!canAfford ? '钱不够' : '行动力不足'}</div>`}
            </div>
        </div>
    `;
});


        document.getElementById('event-modal-title').innerHTML = '📚 提升自己 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_learn_options=[];openLearnModal();" title="刷新课程">🔄</span>';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
        openModal('event-modal');
    }
async function startLearning(optId) {
    const options = getOptions('learn');
    const opt = options.find(o => o.id === optId);
    if (!opt) return;
    const cost = parseInt(opt.cost) || 0;  // ✅ 强制转数字
    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast('钱不够！'); return; }
    if (!useActionPoint(1)) return;

    closeModal('event-modal');
    if (cost > 0) GAME_STATE.game_info.savings -= cost;

    const currentLevel = opt.currentLevel || 0;
    const successRate = 70 - currentLevel * 10;
    const isSuccess = Math.random() * 100 < successRate;
    if (isSuccess) addSkill(opt.skill, opt.name);

    updateStatusBar();

    const prompt = `玩家去${opt.name}。学习内容：${opt.desc}，当前等级：${currentLevel}，学习结果：${isSuccess ? '有进步，技能提升' : '学了但还没完全掌握'}。生成学习剧情（80-100字），第二人称视角。返回JSON：{"title":"${opt.name}","content":"学习过程描写...","teacher_comment":"老师/师傅的评价","your_feeling":"感受"}`;

    const result = await callAISimple(prompt, `${opt.icon} 学习${opt.name}中...`);

    if (result) {
        saveGameState();
        let extraInfo = cost > 0 ? `<div>💰 学费：${cost}元</div>` : '';
        extraInfo += isSuccess ? `<div style="color:var(--success);">✨ ${opt.skill}技能提升！</div>` : `<div style="color:#888;">📖 还需要继续练习</div>`;
        if (result.teacher_comment) extraInfo += `<div>👨‍🏫 "${result.teacher_comment}"</div>`;

        showSimpleModal(`${opt.icon} ${result.title || opt.name}`,
            `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
            <div style="margin-top:12px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;line-height:1.8;">${extraInfo}</div>
            ${result.your_feeling ? `<div style="margin-top:10px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>` : ''}`
        );
    } else {
        ACTION_POINTS += 1;
        if (cost > 0) GAME_STATE.game_info.savings += cost;
        updateStatusBar();
    }
}

    async function interactWithFamily(familyType, action) {
        const actionNames = {
            'talk': '聊天',
            'help': '帮忙',
            'visit': '去看望',
            'call': '打电话',
            'letter': '写信',
            'money': '寄钱'
        };
        await doUnifiedInteraction(familyType, null, action, actionNames[action] || action);
    }
    function openCustomChildInteract(childIdx, childName) {
        openCustomInput('child', { childIdx, childName });
    }
    function updateHistoryCount() {
        const countEl = document.getElementById('history-count');
        const warningEl = document.getElementById('history-warning');
        if (countEl) {
            countEl.textContent = MESSAGES.length;
        }
        if (warningEl) {
            warningEl.style.display = MESSAGES.length > 30 ? 'inline' : 'none';
        }
    }
// ========================================
// 🎣 进山下河 + 🏹打猎 + 💊采草药
// ========================================

function openWildernessModal() {
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }
    const year = GAME_STATE.game_info?.year || 1985;
    const month = GAME_STATE.game_info?.month || 6;
    const skills = GAME_STATE.you?.skills || [];
    const hasHerbSkill = skills.some(s => (s.name || '').includes('草药') || (s.name || '').includes('中药'));
    const hasHuntTool = (GAME_STATE.backpack || []).some(i => {
        const n = (typeof i === 'string' ? i : i?.name || '').toLowerCase();
        return n.includes('弹弓') || n.includes('猎枪') || n.includes('套子');
    });
    const gunBanned = year >= 1996;

    // 季节影响
    const season = month >= 3 && month <= 5 ? 'spring' : (month >= 6 && month <= 8 ? 'summer' : (month >= 9 && month <= 11 ? 'autumn' : 'winter'));
    const seasonName = { spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' }[season];
    const seasonTip = {
        spring: '野菜多，蘑菇少',
        summer: '鱼虾肥，蛇也多',
        autumn: '蘑菇多，药材好',
        winter: '猎物多，但冷'
    }[season];

    let html = `
        <div style="text-align:center;margin-bottom:10px;">
            <div style="font-size:11px;color:#888;">${seasonName} · ${seasonTip}</div>
        </div>

        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('mushroom')">
            🍄 上山采蘑菇 <span style="font-size:9px;color:#888;">秋天收获多</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('wood')">
            🪵 砍柴 <span style="font-size:9px;color:#888;">盖房可以用</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('fish')">
            🐟 下河摸鱼 <span style="font-size:9px;color:#888;">夏天鱼多</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('wildveg')">
            🌿 挖野菜 <span style="font-size:9px;color:#888;">春天最多</span>
        </button>
        ${hasHerbSkill ? `
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('herb')">
            💊 采药材 <span style="font-size:9px;color:#4a7c4a;">有草药技能</span>
        </button>` : `
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doWilderness('learnherb')">
            🌿 跟老人学认药 <span style="font-size:9px;color:#888;">可获得草药技能</span>
        </button>`}
        <button class="btn secondary" style="width:100%;margin-bottom:8px;${gunBanned ? 'opacity:0.5;' : ''}" onclick="${gunBanned ? "showToast('1996年后禁枪了，不能打猎')" : "closeModal('event-modal');doWilderness('hunt')"}">
            🏹 打猎 <span style="font-size:9px;color:#888;">${hasHuntTool ? '有工具' : '下套子'}${gunBanned ? ' ⚠️禁枪' : ''}</span>
        </button>
    `;

    showSimpleModal('🌲 进山下河', html, `<button class="btn secondary" onclick="closeModal('event-modal')">不去了</button>`);
}

async function doWilderness(type) {
    if (!useActionPoint(1)) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const month = GAME_STATE.game_info?.month || 6;
    const season = month >= 3 && month <= 5 ? 'spring' : (month >= 6 && month <= 8 ? 'summer' : (month >= 9 && month <= 11 ? 'autumn' : 'winter'));
    const skills = GAME_STATE.you?.skills || [];
    const hasHerbSkill = skills.some(s => (s.name || '').includes('草药'));

    if (type === 'learnherb') {
        // 学认药材
        if (Math.random() < 0.7) {
            addSkill('草药知识', '跟村里老人学的');
            showToast('跟老人学了一些草药知识！', 'success');
        } else {
            GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 3);
            showToast('老人今天不在家，改天再来');
        }
        saveGameState();
        return;
    }

    const typeConfig = {
        mushroom: { name: '采蘑菇', icon: '🍄', seasonBonus: season === 'autumn' ? 2 : 1 },
        wood: { name: '砍柴', icon: '🪵', seasonBonus: 1 },
        fish: { name: '摸鱼', icon: '🐟', seasonBonus: season === 'summer' ? 2 : (season === 'winter' ? 0.3 : 1) },
        wildveg: { name: '挖野菜', icon: '🌿', seasonBonus: season === 'spring' ? 2 : (season === 'winter' ? 0.2 : 1) },
        herb: { name: '采药材', icon: '💊', seasonBonus: season === 'autumn' ? 2 : 1 },
        hunt: { name: '打猎', icon: '🏹', seasonBonus: season === 'winter' ? 2 : 1 }
    };

    const cfg = typeConfig[type] || typeConfig.mushroom;
        // 技能加成计算
    const huntSkill = skills.find(s => /打猎|捕猎|狩猎/.test(s.name || ''));
    const fishSkill = skills.find(s => /捕鱼|摸鱼|钓鱼/.test(s.name || ''));
    const gatherSkill = skills.find(s => /采集|采蘑菇/.test(s.name || ''));
    const herbSkillLevel = (skills.find(s => (s.name || '').includes('草药'))?.level || 0);

    // 工具检查
    const backpackItems = (GAME_STATE.backpack || []).map(i => (typeof i === 'string' ? i : i?.name || ''));
    const hasGun = backpackItems.some(n => /猎枪|鸟铳/.test(n));
    const hasSlingshot = backpackItems.some(n => /弹弓/.test(n));
    const hasTrap = backpackItems.some(n => /套子|夹子|陷阱/.test(n));
    const hasFishingRod = backpackItems.some(n => /鱼竿|渔网/.test(n));

    // 收获倍率
    let harvestMultiplier = cfg.seasonBonus;
    if (type === 'hunt') {
        if (huntSkill) harvestMultiplier *= (1 + huntSkill.level * 0.2);
        if (hasGun) harvestMultiplier *= 2;
        else if (hasSlingshot) harvestMultiplier *= 1.3;
        else if (hasTrap) harvestMultiplier *= 1.2;
    } else if (type === 'fish') {
        if (fishSkill) harvestMultiplier *= (1 + fishSkill.level * 0.2);
        if (hasFishingRod) harvestMultiplier *= 1.5;
    } else if (type === 'mushroom' || type === 'wildveg') {
        if (gatherSkill) harvestMultiplier *= (1 + gatherSkill.level * 0.15);
    } else if (type === 'herb') {
        harvestMultiplier *= (1 + herbSkillLevel * 0.2);
    }

    // 风险降低（技能高了不容易出事）
    const totalOutdoorSkill = (huntSkill?.level || 0) + (fishSkill?.level || 0) + (gatherSkill?.level || 0);
    const riskReduction = Math.min(totalOutdoorSkill * 5, 30); // 最多降30%风险

    const skillDesc = [];
    if (huntSkill) skillDesc.push(`打猎Lv${huntSkill.level}`);
    if (fishSkill) skillDesc.push(`捕鱼Lv${fishSkill.level}`);
    if (gatherSkill) skillDesc.push(`采集Lv${gatherSkill.level}`);
    if (herbSkillLevel > 0) skillDesc.push(`草药Lv${herbSkillLevel}`);
    const toolDesc = [];
    if (hasGun) toolDesc.push('有猎枪');
    if (hasSlingshot) toolDesc.push('有弹弓');
    if (hasTrap) toolDesc.push('有套子');
    if (hasFishingRod) toolDesc.push('有鱼竿');

        const prompt = `玩家在${year}年${month}月去${cfg.name}。
季节：${cfg.seasonBonus > 1 ? '当季收获多' : cfg.seasonBonus < 1 ? '不是好时候' : '正常'}。
技能：${skillDesc.length > 0 ? skillDesc.join('、') : '无'}
工具：${toolDesc.length > 0 ? toolDesc.join('、') : '空手'}
收获倍率：${harvestMultiplier.toFixed(1)}倍（技能+工具+季节综合）
${type === 'herb' ? `草药知识Lv${herbSkillLevel}，能认出更珍贵的药材` : ''}
${type === 'hunt' ? `${hasGun ? '有猎枪可以打大猎物' : hasSlingshot ? '有弹弓打小猎物' : '只能下套子等'}` : ''}
${type === 'fish' ? `${hasFishingRod ? '有鱼竿，效率高' : '徒手摸鱼'}` : ''}

收获要匹配倍率：倍率>${1.5 ? '给好收获' : (harvestMultiplier < 0.5 ? '收获很少' : '正常收获')}。
风险降低${riskReduction}%（老手不容易出事）。

生成劳动过程剧情（80-120字），第二人称视角，有五感描写。

返回JSON：{
  "title":"标题",
  "content":"剧情",
  "harvest":[{"name":"收获物名","icon":"emoji","value":估价,"type":"food/herb/material/animal"}],
  "risk_event":"受伤描述或null",
  "health_change":0或负数,
  "mood_change":5,
  "skill_up":"可能提升的技能名或null",
  "your_feeling":"感受"
}`;


    const result = await callAISimple(prompt, `${cfg.icon} ${cfg.name}中...`);

    if (result) {
        if (result.health_change) {
            GAME_STATE.you.health_value = Math.max(0, (GAME_STATE.you.health_value || 80) + result.health_change);
        }
        if (result.mood_change) {
            GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + result.mood_change);
        }
        if (result.skill_up) addSkill(result.skill_up, cfg.name);
        // 自动学对应技能
        if (type === 'hunt') addSkill('打猎', '打猎经验');
        else if (type === 'fish') addSkill('捕鱼', '摸鱼经验');
        else if (type === 'mushroom' || type === 'wildveg') addSkill('采集', '采集经验');

        // 收获进背包
        const harvests = result.harvest || [];
        if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
        harvests.forEach(h => {
            GAME_STATE.backpack.push({
                name: h.name, icon: h.icon || cfg.icon,
                description: `${cfg.name}得来的`,
                purchase_price: h.value || 5,
                type: h.type || 'food',
                acquired_month: month,
                acquired_year: year
            });
        });

        updateStatusBar(); saveGameState();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

        if (harvests.length > 0) {
            content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;">`;
            content += `🎒 收获：<br>`;
            harvests.forEach(h => {
                content += `${h.icon || '📦'} ${h.name}（约${h.value || '?'}元）<br>`;
            });
            content += `</div>`;

            // 弹窗问怎么处理
            content += `<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">
                <button class="btn small" onclick="eatHarvest();closeModal('event-modal');">🍳 今晚加餐</button>
                <button class="btn small secondary" onclick="closeModal('event-modal')">📦 放背包</button>
            </div>`;
        }

        if (result.risk_event) {
            content += `<div style="margin-top:8px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">⚠️ ${result.risk_event}${result.health_change ? `（健康${result.health_change}）` : ''}</div>`;
        }

        document.getElementById('event-modal-title').textContent = `${cfg.icon} ${result.title || cfg.name}`;
        document.getElementById('event-modal-body').innerHTML = content;
        document.getElementById('event-modal-footer').innerHTML = '';
        openModal('event-modal');
    } else {
        ACTION_POINTS += 1; updateStatusBar();
    }
}

function eatHarvest() {
    const backpack = GAME_STATE.backpack || [];
    const month = GAME_STATE.game_info?.month;
    const year = GAME_STATE.game_info?.year;
    for (let i = backpack.length - 1; i >= 0; i--) {
        if ((backpack[i]?.type === 'food' || backpack[i]?.type === 'animal')
            && backpack[i]?.acquired_month === month
            && backpack[i]?.acquired_year === year) {
            backpack.splice(i, 1);
        }
    }
    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 8);
    if (!GAME_STATE.harvest_meal_savings) GAME_STATE.harvest_meal_savings = 0;
    GAME_STATE.harvest_meal_savings += 10;
    saveGameState();
    showToast('🍳 晚上加了顿好菜！全家开心，心情+8', 'success');
}


// ========================================
// 🏪 赶集（农村线）
// ========================================

function openMarketFairModal() {
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }
    const year = GAME_STATE.game_info?.year || 1985;
    const hasStuffToSell = (GAME_STATE.backpack || []).some(i => i && (i.type === 'food' || i.type === 'herb' || i.type === 'handcraft'));

    let html = `
        <div style="text-align:center;font-size:40px;margin-bottom:8px;">🏪</div>
        <div style="font-size:11px;color:#888;text-align:center;margin-bottom:15px;">集市上人山人海，吆喝声此起彼伏——</div>

        ${hasStuffToSell ? `
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');sellAtFair()">
            🥚 卖东西 <span style="font-size:9px;color:#4a7c4a;">背包里有可卖的</span>
        </button>` : ''}
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');buyAtFair()">
            🛒 买东西 <span style="font-size:9px;color:#888;">种类比供销社多</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');eatAtFair()">
            🍢 吃小吃 <span style="font-size:9px;color:#888;">花小钱心情大+</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');watchAtFair()">
            🎪 看热闹 <span style="font-size:9px;color:#888;">耍猴/唱戏/算命</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');wanderAtFair()">
            👀 随便逛逛 <span style="font-size:9px;color:#888;">可能碰到人/捡到漏</span>
        </button>
    `;

    showSimpleModal('🏪 赶集', html, `<button class="btn secondary" onclick="closeModal('event-modal')">不去了</button>`);
}

function sellAtFair() {
    if (!useActionPoint(1)) return;
    const backpack = GAME_STATE.backpack || [];
    const sellable = backpack.filter(i => i && (i.type === 'food' || i.type === 'herb' || i.type === 'handcraft' || i.type === 'animal' || i.type === 'material'));

    if (sellable.length === 0) { showToast('背包里没有可卖的东西'); ACTION_POINTS += 1; updateStatusBar(); return; }

    let html = `<div style="font-size:11px;color:#888;margin-bottom:10px;">选要卖什么：</div>`;
    sellable.forEach((item, i) => {
        const realIdx = backpack.indexOf(item);
        const price = item.purchase_price || 5;
                const bizSkill = (GAME_STATE.you?.skills || []).find(s => (s.name || '').includes('经商') || (s.name || '').includes('生意'));
        const bizBonus = bizSkill ? bizSkill.level * 0.1 : 0;
        const sellPrice = Math.floor(price * (0.8 + Math.random() * 0.6 + bizBonus));

        html += `<button class="btn secondary" style="width:100%;margin-bottom:6px;" onclick="closeModal('event-modal');doSellAtFair(${realIdx},${sellPrice})">
            ${item.icon || '📦'} ${item.name} <span style="font-size:10px;color:#4a7c4a;">约${sellPrice}元</span>
        </button>`;
    });

    showSimpleModal('🥚 卖东西', html, `<button class="btn secondary" onclick="closeModal('event-modal')">不卖了</button>`);
}

function doSellAtFair(itemIdx, price) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;
    GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + price;
    GAME_STATE.backpack.splice(itemIdx, 1);
    updateStatusBar(); saveGameState();
    showToast(`卖了${item.name}，得${price}元 ✓`, 'success');
}

async function buyAtFair() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const locCity = GAME_STATE.game_info?.location?.city || '';

    const prompt = `${year}年${locCity}农村集市上卖的东西（6-8种），比供销社便宜或种类多。
返回JSON：{"fair_items":[{"name":"商品名","icon":"emoji","price":价格,"type":"food/daily/tool/seed","desc":"描述10字"}]}`;

    const result = await callAISimple(prompt, '🛒 看看集上有啥...');
    if (result && result.fair_items) {
        const savings = GAME_STATE.game_info?.savings || 0;
        let html = `<div style="font-size:11px;color:#888;margin-bottom:8px;">💰 你有${savings}元</div>`;
        result.fair_items.forEach((item, idx) => {
            const canBuy = savings >= item.price;
            html += `<div style="padding:8px;background:${canBuy ? 'white' : '#fafafa'};border:1px solid var(--border);border-radius:8px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;${!canBuy ? 'opacity:0.5;' : ''}">
                <div>
                    <span style="font-size:16px;">${item.icon}</span>
                    <span style="font-weight:bold;margin-left:4px;">${item.name}</span>
                    <span style="font-size:10px;color:#888;margin-left:4px;">${item.desc || ''}</span>
                </div>
                <div>
                    <span style="font-size:11px;color:var(--danger);">${item.price}元</span>
                    ${canBuy ? `<button class="btn small" style="margin-left:6px;" onclick="buyFairItem('${escapeHtml(item.name)}','${item.icon}',${item.price},'${item.type}')">买</button>` : ''}
                </div>
            </div>`;
        });
        showSimpleModal('🛒 买东西', html);
    } else { ACTION_POINTS += 1; updateStatusBar(); }
}

function buyFairItem(name, icon, price, type) {
    if ((GAME_STATE.game_info?.savings || 0) < price) { showToast('钱不够！'); return; }
    GAME_STATE.game_info.savings -= price;
    if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
    GAME_STATE.backpack.push({
        name, icon, description: '赶集买的', type: type || 'daily',
        purchase_price: price,
        acquired_month: GAME_STATE.game_info?.month || 1,
        acquired_year: GAME_STATE.game_info?.year || 1985
    });
    updateStatusBar(); saveGameState();
    showToast(`买了${name}，花${price}元 ✓`, 'success');
}

function eatAtFair() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const cost = year < 1980 ? 1 : (year < 1990 ? 3 : 8);
    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast('兜里没钱...'); ACTION_POINTS += 1; updateStatusBar(); return; }

    GAME_STATE.game_info.savings -= cost;
    const snacks = ['糖葫芦', '烧饼', '豆腐脑', '煎饼果子', '油条', '糖人', '爆米花', '烤红薯'];
    const snack = snacks[Math.floor(Math.random() * snacks.length)];

    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 10);

    // 给孩子带
    const children = GAME_STATE.family?.children || [];
    if (children.length > 0) {
        const childSnacks = ['糖葫芦', '糖人', '爆米花'];
        const cs = childSnacks[Math.floor(Math.random() * childSnacks.length)];
        children.forEach(c => {
            if (!c.relationship_with_player) c.relationship_with_player = 50;
            c.relationship_with_player = Math.min(100, c.relationship_with_player + 3);
        });
        showToast(`吃了${snack}🤤 还给孩子带了${cs}！心情+10，亲子+3`, 'success');
    } else {
        showToast(`吃了${snack}🤤 真好吃！心情+10，花了${cost}元`, 'success');
    }
    updateStatusBar(); saveGameState();
}

async function watchAtFair() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const shows = year < 1970 ? ['耍猴的', '唱大鼓', '拉洋片', '算命先生']
        : year < 1990 ? ['唱二人转', '耍杂技', '卖大力丸的', '算命先生']
        : ['套圈', '射击', '唱歌的', '算命先生'];
    const show = shows[Math.floor(Math.random() * shows.length)];

    if (show === '算命先生') {
        const fortunes = ['今年有贵人相助', '近期小心破财', '家中将有喜事', '出门注意安全', '下半年运势大好', '有一笔意外之财'];
        const fortune = fortunes[Math.floor(Math.random() * fortunes.length)];
        const cost = year < 1980 ? 1 : (year < 1990 ? 2 : 5);
        GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - cost);
        GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 5);
        updateStatusBar(); saveGameState();
        showSimpleModal('🔮 算命先生', `<div style="text-align:center;font-size:40px;margin-bottom:10px;">🔮</div>
            <div style="line-height:1.9;font-size:12px;">算命先生摸了摸胡子，掐指一算：<br><br><em>"${fortune}"</em><br><br>信不信由你~</div>
            <div style="margin-top:8px;font-size:11px;color:#888;">💰 花了${cost}元 · 😊 心情+5</div>`);
    } else {
        GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 8);
        updateStatusBar(); saveGameState();
        showToast(`看了${show}，真热闹！心情+8`, 'success');
    }
}

async function wanderAtFair() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;

    const prompt = `${year}年农村赶集，玩家随便逛逛，遇到一件有意思的事。
可能：碰到远房亲戚/碰到骗子/淘到好东西/看到吵架/有人找你帮忙。
生成剧情（80-100字），第二人称视角。
返回JSON：{"title":"标题","content":"剧情","event_type":"encounter/scam/treasure/fight/help","money_change":0,"item_got":{"name":"物品名","icon":"emoji"}或null,"mood_change":5,"your_feeling":"感受"}`;

    const result = await callAISimple(prompt, '👀 逛逛看...');
    if (result) {
        if (result.money_change) GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + result.money_change);
        if (result.mood_change) GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + result.mood_change);
        if (result.item_got && result.item_got.name) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push({
                name: result.item_got.name, icon: result.item_got.icon || '📦',
                description: '赶集淘到的',
                acquired_month: GAME_STATE.game_info?.month, acquired_year: year
            });
        }
        updateStatusBar(); saveGameState();
        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        let extras = [];
        if (result.money_change > 0) extras.push(`💰 +${result.money_change}元`);
        if (result.money_change < 0) extras.push(`💰 ${result.money_change}元`);
        if (result.item_got?.name) extras.push(`🎁 ${result.item_got.name}`);
        if (result.mood_change) extras.push(`😊 心情${result.mood_change > 0 ? '+' : ''}${result.mood_change}`);
        if (extras.length) content += `<div style="margin-top:8px;font-size:11px;color:#888;">${extras.join(' · ')}</div>`;
        showSimpleModal(`🏪 ${result.title || '赶集'}`, content);
    } else { ACTION_POINTS += 1; updateStatusBar(); }
}

// ========================================
// ♻️ 废品站淘宝（城市线）
// ========================================

function openJunkYardModal() {
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }
    const year = GAME_STATE.game_info?.year || 1985;
    const isCulturalRev = year >= 1966 && year <= 1976;
    const skills = GAME_STATE.you?.skills || [];
    const hasAppraisal = skills.some(s => (s.name || '').includes('鉴赏') || (s.name || '').includes('古玩') || (s.name || '').includes('眼力'));

    let html = `
        <div style="text-align:center;font-size:40px;margin-bottom:8px;">♻️</div>
        <div style="font-size:11px;color:#888;text-align:center;margin-bottom:15px;">一堆破烂里翻翻看，说不定有宝贝...</div>
        ${isCulturalRev ? `<div style="padding:8px;background:#fff8f0;border-radius:8px;margin-bottom:10px;font-size:10px;color:#a08050;">💡 文革时期：被抄家的"四旧"可能流到废品站</div>` : ''}
        ${hasAppraisal ? `<div style="padding:6px;background:#e8f5e8;border-radius:6px;margin-bottom:10px;font-size:10px;color:#4a7c4a;">✨ 有鉴赏技能，识别珍品概率+</div>` : ''}

        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doJunkYard(1)">
            🔍 花1元翻翻 <span style="font-size:9px;color:#888;">碰碰运气</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doJunkYard(3)">
            🔍 花3元仔细翻 <span style="font-size:9px;color:#888;">范围更大</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doJunkYard(5)">
            🔍 花5元深度淘 <span style="font-size:9px;color:#888;">最大概率找到好东西</span>
        </button>
    `;

    showSimpleModal('♻️ 废品站', html, `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`);
}

function doJunkYard(cost) {
    if (!useActionPoint(1)) return;
    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast('钱不够！'); ACTION_POINTS += 1; updateStatusBar(); return; }
    GAME_STATE.game_info.savings -= cost;

    const year = GAME_STATE.game_info?.year || 1985;
    const isCulturalRev = year >= 1966 && year <= 1976;
    const skills = GAME_STATE.you?.skills || [];
    const hasAppraisal = skills.some(s => (s.name || '').includes('鉴赏') || (s.name || '').includes('古玩') || (s.name || '').includes('眼力'));
    const repairSkill = skills.some(s => (s.name || '').includes('修理'));

    // 概率计算（大幅提高）
    const treasureBase = cost === 5 ? 10 : (cost === 3 ? 5 : 2);
    const treasureBonus = (isCulturalRev ? 10 : 0) + (hasAppraisal ? 10 : 0);
    const usefulBase = cost === 5 ? 45 : (cost === 3 ? 35 : 25);
    const roll = Math.random() * 100;

    let foundItems = [];
    let foundType = 'junk';
    let message = '';

    // 花5块可能翻到2样东西
    const findCount = cost === 5 ? (Math.random() < 0.4 ? 2 : 1) : 1;

    for (let i = 0; i < findCount; i++) {
        const thisRoll = i === 0 ? roll : Math.random() * 100;

        if (thisRoll < treasureBase + treasureBonus) {
            // 宝贝！
            foundType = 'treasure';
            const treasures = [
                { name: '青花瓷碗', icon: '🏺', value: year < 1980 ? 50 : 500, desc: '看着像老物件', fixable: false },
                { name: '银元两枚', icon: '🪙', value: year < 1980 ? 30 : 200, desc: '袁大头', fixable: false },
                { name: '古书一本', icon: '📜', value: year < 1980 ? 20 : 300, desc: '线装本', fixable: false },
                { name: '老邮票一页', icon: '📮', value: year < 1980 ? 10 : 800, desc: '品相还行', fixable: false },
                { name: '玉佩', icon: '💎', value: year < 1980 ? 40 : 600, desc: '不知道真假', fixable: false },
                { name: '旧怀表', icon: '⌚', value: year < 1980 ? 60 : 400, desc: '不走了但做工精细', fixable: true }
            ];
            const t = treasures[Math.floor(Math.random() * treasures.length)];

            if (hasAppraisal) {
                t.identified = true;
                message = `你眼睛一亮——这个${t.name}不一般！凭你的眼力，这东西值大钱！`;
            } else {
                t.identified = false;
                t.display_value = Math.floor(t.value * 0.3);
                message = `翻到一个${t.name}，看着挺老，也不知道值不值钱。`;
            }
            foundItems.push(t);

        } else if (thisRoll < treasureBase + treasureBonus + usefulBase) {
            // 有用的东西
            if (foundType !== 'treasure') foundType = 'useful';
            const usefuls = [
                { name: '旧收音机', icon: '📻', value: 15, desc: '修修可能能用', fixable: true },
                { name: '旧座钟', icon: '🕰️', value: 20, desc: '不走了但外壳完好', fixable: true },
                { name: '旧手电筒', icon: '🔦', value: 5, desc: '换个电池试试', fixable: true },
                { name: '破自行车零件', icon: '🔩', value: 8, desc: '修车能用上', fixable: true },
                { name: '一摞旧书', icon: '📚', value: 5, desc: '有几本不错的', fixable: false },
                { name: '半卷布头', icon: '🧵', value: 8, desc: '颜色还行，做手工用', fixable: false },
                { name: '旧铝锅', icon: '🍳', value: 3, desc: '有个小洞，补补能用', fixable: true },
                { name: '搪瓷缸子', icon: '🥤', value: 2, desc: '就是旧了点', fixable: false },
                { name: '旧暖瓶', icon: '🫗', value: 5, desc: '外壳还行，换个内胆', fixable: true },
                { name: '废铜丝一捆', icon: '🔌', value: 6, desc: '卖废品也值点钱', fixable: false }
            ];
            const u = usefuls[Math.floor(Math.random() * usefuls.length)];
            if (i === 0) message = `翻了一会儿，找到个${u.name}，${u.desc}。`;
            else message += `还翻到个${u.name}！`;
            foundItems.push(u);

        } else {
            // 垃圾（但不是完全没收获）
            if (foundItems.length === 0) {
                if (foundType !== 'treasure' && foundType !== 'useful') foundType = 'junk';
                // 垃圾也能翻到一点小东西
                if (Math.random() < 0.5) {
                    const scraps = [
                        { name: '旧报纸一摞', icon: '📰', value: 1, desc: '可以糊墙/垫桌子', fixable: false },
                        { name: '玻璃瓶几个', icon: '🫙', value: 1, desc: '装东西用', fixable: false },
                        { name: '废铁一块', icon: '⚙️', value: 2, desc: '卖废铁', fixable: false }
                    ];
                    const s = scraps[Math.floor(Math.random() * scraps.length)];
                    foundItems.push(s);
                    foundType = 'scrap';
                    message = `翻了半天，就找到个${s.name}，聊胜于无吧。`;
                } else {
                    message = '翻了半天全是破铜烂铁旧报纸，什么都没找到...';
                }
            }
        }
    }

    // 物品进背包
    foundItems.forEach(item => {
        if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
        GAME_STATE.backpack.push({
            name: item.name,
            icon: item.icon,
            description: item.desc + (item.identified === false ? '（不确定价值）' : '') + (item.fixable ? '（可以修）' : ''),
            purchase_price: item.identified === false ? (item.display_value || item.value) : item.value,
            type: item.fixable ? 'fixable' : 'junk_find',
            acquired_month: GAME_STATE.game_info?.month,
            acquired_year: year,
            is_fixable: item.fixable || false
        });
    });

    // 心情变化
    const moodChange = foundType === 'treasure' ? 15 : (foundType === 'useful' ? 8 : (foundType === 'scrap' ? 0 : -3));
    GAME_STATE.you.mood_value = Math.min(100, Math.max(0, (GAME_STATE.you.mood_value || 50) + moodChange));

    // 翻废品有概率学到鉴赏技能
    if (Math.random() < 0.15) addSkill('鉴赏', '在废品站练的眼力');
    if (foundType === 'treasure') GAME_STATE.found_junk_treasure = true;

    updateStatusBar(); saveGameState();

    // 显示结果
    let icon = foundType === 'treasure' ? '💎' : (foundType === 'useful' ? '📦' : (foundType === 'scrap' ? '🗑️' : '😔'));

    let resultHtml = `<div style="line-height:1.9;font-size:12px;">${message}</div>`;

    if (foundItems.length > 0) {
        resultHtml += `<div style="margin-top:10px;padding:10px;background:${foundType === 'treasure' ? '#fff8e0;border:1px solid #e0d080' : '#f0f8f0;border:1px solid #c0d8c0'};border-radius:8px;font-size:11px;">`;
        resultHtml += `🎒 翻到了：<br>`;
        foundItems.forEach(item => {
            resultHtml += `${item.icon} <strong>${item.name}</strong>`;
            if (item.identified) {
                resultHtml += ` <span style="color:#4a7c4a;">（值${item.value}元！）</span>`;
            } else if (item.identified === false) {
                resultHtml += ` <span style="color:#888;">（价值未知）</span>`;
            } else {
                resultHtml += ` <span style="color:#888;">（约${item.value}元）</span>`;
            }
            if (item.fixable) {
                resultHtml += ` <span style="color:var(--title);">🔧可修</span>`;
            }
            resultHtml += `<br>`;
        });
        resultHtml += `</div>`;

        // 提示联动
        const hasFixable = foundItems.some(i => i.fixable);
        if (hasFixable && repairSkill) {
            resultHtml += `<div style="margin-top:8px;padding:8px;background:#e8f0ff;border-radius:6px;font-size:10px;color:#5070a0;">
                💡 你有修理技能！回"我"页面点"🔧修东西"可以修好它，值更多钱
            </div>`;
        } else if (hasFixable) {
            resultHtml += `<div style="margin-top:8px;padding:8px;background:#fff8f0;border-radius:6px;font-size:10px;color:#a08050;">
                💡 这些东西修好了能值更多钱。学点修理技能吧~
            </div>`;
        }

        if (foundType === 'treasure' && !hasAppraisal) {
            resultHtml += `<div style="margin-top:8px;padding:8px;background:#fff8f0;border-radius:6px;font-size:10px;color:#a08050;">
                💡 有"鉴赏"技能就能看出值多少钱，多来废品站翻翻就能学会
            </div>`;
        }
    }

    resultHtml += `<div style="margin-top:8px;font-size:10px;color:#888;">💰 花了${cost}元</div>`;

    showSimpleModal(`${icon} 废品站淘宝`, resultHtml);
}

// ========================================
// 🥒 做吃的
// ========================================

function openCookingModal() {
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }
    const month = GAME_STATE.game_info?.month || 6;
    const year = GAME_STATE.game_info?.year || 1985;
    const season = month >= 3 && month <= 5 ? 'spring' : (month >= 6 && month <= 8 ? 'summer' : (month >= 9 && month <= 11 ? 'autumn' : 'winter'));
    const skills = GAME_STATE.you?.skills || [];
    const cookLevel = (skills.find(s => (s.name || '').includes('厨艺') || (s.name || '').includes('做饭') || (s.name || '').includes('烹饪'))?.level || 0);

    const recipes = {
        spring: [
            { id: 'sauce', name: '做大酱', icon: '🫙', cost: 3, desc: '春天做酱正当时' },
            { id: 'salted_egg', name: '腌咸鸭蛋', icon: '🥚', cost: 5, desc: '用泥巴裹着腌' },
            { id: 'tofu', name: '做豆腐', icon: '🧈', cost: 2, desc: '自己点卤' }
        ],
        summer: [
            { id: 'dried_veg', name: '晒干菜', icon: '🥬', cost: 1, desc: '晒好冬天吃' },
            { id: 'pickle_cucumber', name: '腌黄瓜', icon: '🥒', cost: 2, desc: '又脆又好吃' },
            { id: 'watermelon_sauce', name: '做西瓜酱', icon: '🍉', cost: 3, desc: '夏天特色' }
        ],
        autumn: [
            { id: 'sauerkraut', name: '腌酸菜', icon: '🥬', cost: 5, desc: '冬天的命根子' },
            { id: 'chili_sauce', name: '做辣椒酱', icon: '🌶️', cost: 3, desc: '配什么都香' },
            { id: 'dried_persimmon', name: '晒柿饼', icon: '🍊', cost: 2, desc: '又甜又糯' }
        ],
        winter: [
            { id: 'sausage', name: '灌香肠', icon: '🌭', cost: 15, desc: '要买肉灌' },
            { id: 'cured_meat', name: '做腊肉', icon: '🥓', cost: 12, desc: '挂屋檐下风干' },
            { id: 'dumplings', name: '包饺子', icon: '🥟', cost: 5, desc: '全家一起包' }
        ]
    };

    const r = recipes[season] || recipes.winter;
    const savings = GAME_STATE.game_info?.savings || 0;

    let html = `
        <div style="text-align:center;margin-bottom:10px;">
            <div style="font-size:11px;color:#888;">厨艺等级：Lv${cookLevel}${cookLevel >= 3 ? '（做出来的东西品质好）' : ''}</div>
        </div>
    `;

    r.forEach(recipe => {
        const canAfford = savings >= recipe.cost;
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;${!canAfford ? 'opacity:0.5;' : ''}" onclick="${canAfford ? `closeModal('event-modal');doCooking('${recipe.id}','${escapeHtml(recipe.name)}','${recipe.icon}',${recipe.cost})` : "showToast('钱不够买原料！')"}">
            ${recipe.icon} ${recipe.name} <span style="font-size:9px;color:#888;">${recipe.cost}元 · ${recipe.desc}</span>
        </button>`;
    });

    showSimpleModal('🥒 做吃的', html, `<button class="btn secondary" onclick="closeModal('event-modal')">不做了</button>`);
}

function doCooking(id, name, icon, cost) {
    if (!useActionPoint(1)) return;
    GAME_STATE.game_info.savings -= cost;

    const skills = GAME_STATE.you?.skills || [];
    const cookLevel = (skills.find(s => (s.name || '').includes('厨艺') || (s.name || '').includes('做饭'))?.level || 0);
    const quality = cookLevel >= 3 ? '上品' : (cookLevel >= 1 ? '还行' : '一般');

    if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
    GAME_STATE.backpack.push({
        name: `${name}（${quality}）`, icon: icon,
        description: `自己做的${name}`,
        type: 'food', purchase_price: cost * (quality === '上品' ? 3 : 2),
        acquired_month: GAME_STATE.game_info?.month,
        acquired_year: GAME_STATE.game_info?.year,
        is_homemade: true,
        shelf_life: 6 // 自制食品保质6个月
    });

    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 5);
    addSkill('厨艺', '做吃的');

    // 给邻居送→好感+8
    const neighbors = GAME_STATE.neighbors || [];

    updateStatusBar(); saveGameState();

    let content = `<div style="line-height:1.9;font-size:12px;">忙活了一下午，${name}做好了！${quality === '上品' ? '手艺越来越好，做出来的品质一流！' : '虽然不算精品，但也算有模有样。'}</div>`;
    content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;">📦 获得：${name}（${quality}）<br>💰 花了${cost}元原料费<br>✨ 厨艺经验+</div>`;

    if (neighbors.length > 0) {
        content += `<div style="margin-top:10px;display:flex;gap:6px;">
            <button class="btn small" onclick="giveHomemadeToNeighbor();closeModal('event-modal');">🎁 给邻居送点</button>
            <button class="btn small secondary" onclick="closeModal('event-modal')">自己留着</button>
        </div>`;
    }

    showSimpleModal(`${icon} ${name}做好了！`, content);
}

function giveHomemadeToNeighbor() {
    const neighbors = GAME_STATE.neighbors || [];
    if (neighbors.length === 0) return;
    neighbors.forEach(n => {
        n.favorability = Math.min(100, (n.favorability || 50) + 8);
    });
    saveGameState();
    showToast('给邻居们都送了点，好感都+8！', 'success');
}

// ========================================
// 🧶 做手工
// ========================================

function openHandcraftModal() {
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }
    const year = GAME_STATE.game_info?.year || 1985;
    const month = GAME_STATE.game_info?.month || 6;
    const g = gc();
    const savings = GAME_STATE.game_info?.savings || 0;
    const isRural = ['农村', '乡镇'].includes(GAME_STATE.game_info?.location?.type);
    const isWinter = month >= 11 || month <= 2;

    let html = ``;

    // 织毛衣
    const yarnCost = year < 1980 ? 5 : (year < 1990 ? 10 : 20);
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;${savings < yarnCost ? 'opacity:0.5;' : ''}" onclick="${savings >= yarnCost ? `closeModal('event-modal');doHandcraft('sweater',${yarnCost})` : "showToast('买不起毛线')"}">
        🧶 织毛衣 <span style="font-size:9px;color:#888;">${yarnCost}元毛线${isWinter ? ' · ❄️冬天正好！' : ''}</span>
    </button>`;

    // 纳鞋底
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doHandcraft('shoes',0)">
        👟 纳鞋底 <span style="font-size:9px;color:#888;">免费，但费时间</span>
    </button>`;

    // 绣花
    const needleSkill = (GAME_STATE.you?.skills || []).some(s => (s.name || '').includes('刺绣') || (s.name || '').includes('绣花'));
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doHandcraft('embroidery',2)">
        🧵 绣花 <span style="font-size:9px;color:#888;">2元材料${needleSkill ? ' · ✨有技能加成' : ''}</span>
    </button>`;

    // 农村特色
    if (isRural) {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doHandcraft('basket',0)">
            🪺 编筐 <span style="font-size:9px;color:#888;">免费，自用或卖</span>
        </button>`;
    }

    // 布偶
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doHandcraft('doll',3)">
        🎎 做布偶 <span style="font-size:9px;color:#888;">3元布料，给孩子或卖</span>
    </button>`;

    showSimpleModal('🧶 做手工', html, `<button class="btn secondary" onclick="closeModal('event-modal')">不做了</button>`);
}

function doHandcraft(type, cost) {
    if (!useActionPoint(1)) return;
    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast('材料费不够！'); ACTION_POINTS += 1; updateStatusBar(); return; }
    GAME_STATE.game_info.savings -= cost;

    const g = gc();
    const year = GAME_STATE.game_info?.year || 1985;
    const month = GAME_STATE.game_info?.month || 6;
    const isWinter = month >= 11 || month <= 2;

    const configs = {
        sweater: { name: '毛衣', icon: '🧶', skill: '编织', sellPrice: cost * 2,
            giftOptions: [
                { target: 'partner', label: `🎁 送给${g.partnerPetName}`, effect: '感情+8' },
                { target: 'child', label: '🎁 给孩子穿', effect: '亲子+5' }
            ]
        },
        shoes: { name: '布鞋', icon: '👟', skill: '针线', sellPrice: year < 1980 ? 5 : 10, giftOptions: [] },
        embroidery: { name: '绣品', icon: '🧵', skill: '刺绣', sellPrice: year < 1980 ? 8 : 20, giftOptions: [] },
        basket: { name: '竹筐', icon: '🪺', skill: '编织', sellPrice: year < 1980 ? 3 : 8, giftOptions: [] },
        doll: { name: '布偶', icon: '🎎', skill: '针线', sellPrice: year < 1980 ? 5 : 15,
            giftOptions: [{ target: 'child', label: '🎁 给孩子玩', effect: '亲子+8' }]
        }
    };

    const cfg = configs[type] || configs.shoes;

    if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
    GAME_STATE.backpack.push({
        name: cfg.name, icon: cfg.icon, description: '自己做的',
        type: 'handcraft', purchase_price: cfg.sellPrice,
        acquired_month: month, acquired_year: year
    });

    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 5);
    addSkill(cfg.skill, '做手工');
    updateStatusBar(); saveGameState();

    let content = `<div style="font-size:12px;line-height:1.8;">花了一下午功夫，${cfg.name}做好了！</div>`;
    content += `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;">📦 获得：${cfg.icon} ${cfg.name}<br>✨ ${cfg.skill}经验+</div>`;

    // 送人选项
    if (cfg.giftOptions.length > 0 || true) {
        content += `<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;">`;
        cfg.giftOptions.forEach(opt => {
            content += `<button class="btn small" onclick="giftHandcraft('${type}','${opt.target}');closeModal('event-modal');">${opt.label}</button>`;
        });
        content += `<button class="btn small secondary" onclick="closeModal('event-modal')">放背包</button>`;
        content += `</div>`;
    }

    showSimpleModal(`${cfg.icon} ${cfg.name}做好了！`, content);
}

function giftHandcraft(type, target) {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    // 移除最后加入的手工品
    const backpack = GAME_STATE.backpack || [];
    for (let i = backpack.length - 1; i >= 0; i--) {
        if (backpack[i]?.type === 'handcraft') { backpack.splice(i, 1); break; }
    }

    if (target === 'partner') {
        if (GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 8);
        }
        showToast(`送给${g.partnerPetName}，感情+8！`, 'success');
    } else if (target === 'child') {
        const children = GAME_STATE.family?.children || [];
        children.forEach(c => {
            if (!c.relationship_with_player) c.relationship_with_player = 50;
            c.relationship_with_player = Math.min(100, c.relationship_with_player + (type === 'doll' ? 8 : 5));
        });
        showToast(`给孩子了，亲子关系+！`, 'success');
    }
    saveGameState();
}
// ========================================
// 🔧 修东西
// ========================================

function doRepairStuff() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const skills = GAME_STATE.you?.skills || [];
    const repairLevel = (skills.find(s => (s.name || '').includes('修理') || (s.name || '').includes('木工') || (s.name || '').includes('电工'))?.level || 0);

    // 检查背包里有没有可修的东西（放宽检测）
    const backpack = GAME_STATE.backpack || [];
    const fixable = backpack.filter(item => {
        if (!item || typeof item === 'string') return false;
        const n = (item.name || '');
        const d = (item.description || '');
        // 名字或描述里含这些关键词都算可修
        return /旧|坏|破|裂|松|掉|烂|修|废品|零件/.test(n + d) || item.is_fixable;
    });

    // 不管有没有可修物品，都弹窗
    let html = `<div style="text-align:center;font-size:40px;margin-bottom:8px;">🔧</div>
        <div style="font-size:11px;color:#888;text-align:center;margin-bottom:12px;">修理技能 Lv${repairLevel}${repairLevel >= 3 ? '（成功率高）' : ''}</div>`;

    if (fixable.length > 0) {
        html += `<div style="font-size:10px;color:var(--title);font-weight:bold;margin-bottom:8px;">📦 背包里可以修的：</div>`;
        fixable.forEach(item => {
            const realIdx = backpack.indexOf(item);
            const oldPrice = item.purchase_price || 10;
            const isElectronic = /收音机|电视|手表|钟|风扇|录音/.test(item.name);
            const newPrice = Math.floor(oldPrice * (isElectronic ? 5 : 3));
            html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');repairBackpackItem(${realIdx})">
                ${item.icon || '📦'} ${item.name}
                <span style="font-size:9px;color:#4a7c4a;margin-left:4px;">修好值${newPrice}元</span>
            </button>`;
        });
        html += `<div style="margin-top:10px;border-top:1px dashed var(--border);padding-top:10px;"></div>`;
    }

    // 修家里东西选项
    const things = year < 1980
        ? ['板凳腿松了', '门闩坏了', '水缸裂了缝', '灶台漏风', '窗户关不严']
        : year < 1990
            ? ['自行车链条掉了', '椅子腿断了', '水龙头滴水', '门锁生锈了']
            : ['水管漏水', '插座松了', '柜子门掉了', '自行车胎破了'];

    html += `<div style="font-size:10px;color:var(--title);font-weight:bold;margin-bottom:8px;">🏠 修家里的东西：</div>`;
    things.forEach(thing => {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:6px;" onclick="closeModal('event-modal');repairHouseStuff('${escapeHtml(thing)}')">
            🔧 ${thing}
        </button>`;
    });

    showSimpleModal('🔧 修什么？', html, `<button class="btn secondary" onclick="closeModal('event-modal');ACTION_POINTS+=1;updateStatusBar();">不修了</button>`);
}


function repairBackpackItem(itemIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;

    const skills = GAME_STATE.you?.skills || [];
    const repairLevel = (skills.find(s => (s.name || '').includes('修理') || (s.name || '').includes('木工') || (s.name || '').includes('电工'))?.level || 0);
    const year = GAME_STATE.game_info?.year || 1985;

    // 成功率 = 基础40% + 修理等级*10%
    const successRate = Math.min(0.4 + repairLevel * 0.1, 0.95);
    const success = Math.random() < successRate;

    if (success) {
        // 修好了！物品升级
        const oldName = item.name;
        const oldPrice = item.purchase_price || 10;

        // 去掉"旧""坏""破"字
        item.name = item.name.replace(/旧|坏|破/g, '').trim();
        if (item.name === oldName) item.name = item.name + '（修好的）';
        item.description = '自己修好的，' + (item.description || '');

        // 价值翻倍甚至更多
        const isElectronic = /收音机|电视|手表|钟|风扇|录音/.test(item.name);
        item.purchase_price = Math.floor(oldPrice * (isElectronic ? 5 : 3));

        // 如果是收音机，可以装家里
        if (item.name.includes('收音机')) {
            item.can_install = true;
        }

        addSkill('修理', '修东西');
        GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 8);
        updateStatusBar(); saveGameState();

        let content = `<div style="line-height:1.9;font-size:12px;">你捣鼓了半天，拆了装、装了拆...终于修好了！</div>`;
        content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;">
            ✅ ${oldName} → <strong>${item.name}</strong><br>
            💰 估值：${oldPrice}元 → <strong>${item.purchase_price}元</strong>！
        </div>`;

        if (item.can_install) {
            content += `<div style="margin-top:10px;display:flex;gap:6px;">
                <button class="btn small" onclick="installRepairedItem(${itemIdx});closeModal('event-modal');">🏠 装家里用</button>
                <button class="btn small secondary" onclick="closeModal('event-modal')">先放着</button>
            </div>`;
        }

        showSimpleModal('🔧 修好了！', content);
    } else {
        addSkill('修理', '修东西失败也是经验');
        GAME_STATE.you.mood_value = Math.max(0, (GAME_STATE.you.mood_value || 50) - 3);

        // 10%概率修坏了
        if (Math.random() < 0.1) {
            GAME_STATE.backpack.splice(itemIdx, 1);
            updateStatusBar(); saveGameState();
            showToast(`🔧 没修好，反而修坏了...${item.name}报废了😭`);
        } else {
            updateStatusBar(); saveGameState();
            showToast(`🔧 没修好，下次再试试...修理经验+`);
        }
    }
}

function installRepairedItem(itemIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;

    if (!GAME_STATE.home) GAME_STATE.home = {};
    if (!GAME_STATE.home.appliances) GAME_STATE.home.appliances = [];

    GAME_STATE.home.appliances.push(item.name);
    GAME_STATE.backpack.splice(itemIdx, 1);
    saveGameState();
    showToast(`🏠 ${item.name}装好了，以后可以用了！`, 'success');
}

function repairHouseStuff(thingName) {
    const year = GAME_STATE.game_info?.year || 1985;
    const skills = GAME_STATE.you?.skills || [];
    const repairLevel = (skills.find(s => (s.name || '').includes('修理') || (s.name || '').includes('木工') || (s.name || '').includes('电工'))?.level || 0);

    const thing = thingName || '家里的东西';
    const success = Math.random() < (0.5 + repairLevel * 0.1);

    if (success) {
        GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 5);
        addSkill('修理', '修东西');

        let extras = ['✅ 修好了！', '🔧 修理经验+'];
        if (Math.random() < 0.3 && GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 3);
            extras.push('💕 感情+3');
        }
        if (Math.random() < 0.2) {
            const savedMoney = year < 1980 ? 2 : (year < 1990 ? 5 : 15);
            GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + savedMoney;
            extras.push(`💰 省了${savedMoney}元`);
        }

        updateStatusBar(); saveGameState();

        showSimpleModal('🔧 修好了！',
            `<div style="line-height:1.9;font-size:12px;">${thing}——你三下五除二就给修好了！${repairLevel >= 3 ? '老手艺人了，轻轻松松。' : '虽然费了点劲，但总算弄好了。'}</div>
            <div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;">${extras.join('<br>')}</div>`
        );
    } else {
        GAME_STATE.you.mood_value = Math.max(0, (GAME_STATE.you.mood_value || 50) - 3);
        if (Math.random() < 0.5) addSkill('修理', '失败也是经验');
        updateStatusBar(); saveGameState();

        showSimpleModal('🔧 没修好...',
            `<div style="line-height:1.9;font-size:12px;">${thing}——捣鼓了半天也没弄好，还把手划了一下。</div>
            <div style="margin-top:10px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">❌ 没修好<br>😤 心情-3<br>🔧 但积累了点经验</div>`
        );
    }
}


// ========================================
// 📖 读书看报
// ========================================

function doReadBooks() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const isMale = GAME_STATE?.player_gender === 'male';
    const isCulturalRev = year >= 1966 && year <= 1976;

    let options = [];

    if (isCulturalRev) {
        options = [
            { id: 'redbook', name: '学红宝书', icon: '📕', desc: '政治安全', effect: { mood: 2 }, skill: null },
            { id: 'tech', name: '看技术手册', icon: '📘', desc: '偷偷学点本事', effect: { mood: 3 }, skill: '技术' },
            { id: 'secret', name: '偷看禁书', icon: '📖', desc: '危险但有意思', effect: { mood: 10 }, skill: '见识', risk: true }
        ];
    } else if (year < 1980) {
        options = [
            { id: 'newspaper', name: '看报纸', icon: '📰', desc: '了解国家大事', effect: { mood: 3 }, skill: '见识' },
            { id: 'tech', name: '看技术书', icon: '📘', desc: '提升专业知识', effect: { mood: 3 }, skill: '技术' },
            { id: 'novel', name: '看小说', icon: '📖', desc: '消遣娱乐', effect: { mood: 8 }, skill: null }
        ];
    } else {
        options = [
            { id: 'newspaper', name: '看报纸杂志', icon: '📰', desc: '了解时事', effect: { mood: 3 }, skill: '见识' },
            { id: 'tech', name: '看专业书', icon: '📘', desc: '提升技能', effect: { mood: 3 }, skill: '技术' },
            { id: 'novel', name: '看武侠/言情', icon: '📖', desc: '金庸古龙琼瑶', effect: { mood: 10 }, skill: null },
            { id: 'business', name: '看生意经', icon: '💼', desc: '学做生意', effect: { mood: 3 }, skill: '经商' }
        ];
    }

    let html = `<div style="text-align:center;font-size:40px;margin-bottom:8px;">📖</div>`;
    options.forEach(opt => {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;${opt.risk ? 'color:var(--danger);border-color:var(--danger);' : ''}" onclick="closeModal('event-modal');doReadChoice('${opt.id}','${escapeHtml(opt.name)}',${opt.effect.mood},'${opt.skill || ''}',${opt.risk || false})">
            ${opt.icon} ${opt.name}
            <span style="font-size:9px;color:#888;margin-left:4px;">${opt.desc}</span>
            ${opt.risk ? '<span style="font-size:9px;color:var(--danger);"> ⚠️</span>' : ''}
        </button>`;
    });

    showSimpleModal('📖 读点什么', html, `<button class="btn secondary" onclick="closeModal('event-modal');ACTION_POINTS+=1;updateStatusBar();">不看了</button>`);
}

function doReadChoice(id, name, moodBoost, skill, isRisky) {
    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + moodBoost);

    if (isRisky) {
        // 偷看禁书
        const neighbors = GAME_STATE.neighbors || [];
        const avgFavor = neighbors.length > 0 ? neighbors.reduce((s, n) => s + (n.favorability || 50), 0) / neighbors.length : 50;
        const caughtChance = avgFavor < 30 ? 20 : (avgFavor < 50 ? 10 : 5);

        if (Math.random() * 100 < caughtChance) {
            GAME_STATE.you.mood_value = Math.max(0, (GAME_STATE.you.mood_value || 50) - 15);
            const fine = Math.floor(Math.random() * 20) + 10;
            GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - fine);
            if (GAME_STATE.relationship) {
                GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) - 5);
            }
            updateStatusBar(); saveGameState();
            showSimpleModal('😰 被发现了！', `<div style="line-height:1.9;font-size:12px;">你正看得入迷，突然门被推开——居委会的人来了。书被没收了，还要写检讨。</div>
                <div style="margin-top:8px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">📖 书被没收 · 💰 罚款${fine}元 · 💔 感情-5</div>`);
            return;
        }
        if (skill) addSkill(skill, '偷看禁书');
    } else {
        if (skill) addSkill(skill, name);
    }
        // 书法和画画作品可以卖
    if (id === 'calligraphy' || id === 'draw') {
        const artLevel = (GAME_STATE.you?.skills || []).find(s => (s.name || '').includes(id === 'calligraphy' ? '书法' : '绘画'))?.level || 1;
        if (artLevel >= 2) {
            const artValue = artLevel * (year < 1980 ? 5 : (year < 1990 ? 15 : 30));
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push({
                name: id === 'calligraphy' ? `书法作品` : `画作`,
                icon: id === 'calligraphy' ? '🖌️' : '🎨',
                description: `自己${id === 'calligraphy' ? '写' : '画'}的`,
                type: 'handcraft',
                purchase_price: artValue,
                acquired_month: GAME_STATE.game_info?.month,
                acquired_year: year
            });
        }
    }


    updateStatusBar(); saveGameState();

            // 读报有概率解锁新地点
        if ((id === 'newspaper' || id === 'business') && Math.random() < 0.2) {
            const year = GAME_STATE.game_info?.year || 1985;
            const possiblePlaces = [
                { year: 1978, name: '安徽凤阳', type: '农村', relation: '报纸上看到的：包产到户', distance: '远', cost: 15, specialties: ['花生', '红薯'] },
                { year: 1979, name: '广东珠海', type: '大城市', relation: '报纸上看到的：经济特区', distance: '远', cost: 30, specialties: ['海鲜', '电器'] },
                { year: 1984, name: '江苏华西村', type: '农村', relation: '报纸上看到的：天下第一村', distance: '中', cost: 10, specialties: ['钢材', '纺织品'] },
                { year: 1988, name: '海南海口', type: '大城市', relation: '报纸上看到的：建省办大特区', distance: '远', cost: 40, specialties: ['椰子', '热带水果'] },
                { year: 1992, name: '广东顺德', type: '县城', relation: '报纸上看到的：家电之都', distance: '远', cost: 25, specialties: ['电风扇', '微波炉'] },
                { year: 1994, name: '浙江温州', type: '城市', relation: '报纸上看到的：温州模式', distance: '中', cost: 18, specialties: ['皮鞋', '打火机', '眼镜'] }
            ];
            const available = possiblePlaces.filter(p => year >= p.year);
            if (available.length > 0) {
                const pick = available[Math.floor(Math.random() * available.length)];
                unlockNewPlace(pick.name, pick.type, pick.relation, pick.distance, pick.cost, pick.specialties);
            }
        }


    if (id === 'novel') {
        const novels = GAME_STATE.game_info?.year < 1980
            ? ['《红岩》', '《林海雪原》', '《青春之歌》']
            : GAME_STATE.game_info?.year < 1990
                ? ['《射雕英雄传》', '《天龙八部》', '《平凡的世界》']
                : ['《白鹿原》', '《活着》', '《废都》'];
        const novel = novels[Math.floor(Math.random() * novels.length)];
        showToast(`📖 看了${novel}，看得入迷！心情+${moodBoost}`, 'success');
    } else {
        showToast(`📖 ${name}，心情+${moodBoost}${skill ? '，' + skill + '经验+' : ''}`, 'success');
    }
}

// ========================================
// 🏋️ 锻炼身体
// ========================================

function doExercise() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const isMale = GAME_STATE?.player_gender === 'male';

    let options = [];

    if (year < 1980) {
        options = [
            { id: 'radio', name: '做广播体操', icon: '📻', desc: '天天做操身体好', health: 5, mood: 3 },
            { id: 'taichi', name: '打太极拳', icon: '🥋', desc: '跟着老人学', health: 5, mood: 5, skill: '太极' },
            { id: 'run', name: '跑步', icon: '🏃', desc: '在操场跑几圈', health: 8, mood: 3 }
        ];
    } else {
        options = [
            { id: 'radio', name: '做广播体操', icon: '📻', desc: '经典不过时', health: 5, mood: 3 },
            { id: 'taichi', name: '打太极拳', icon: '🥋', desc: '强身健体', health: 5, mood: 5, skill: '太极' },
            { id: 'run', name: '跑步', icon: '🏃', desc: '晨跑或夜跑', health: 8, mood: 3 },
            { id: 'badminton', name: '打羽毛球', icon: '🏸', desc: '找人对打', health: 8, mood: 8, social: true }
        ];
    }

    let html = `<div style="text-align:center;font-size:40px;margin-bottom:8px;">🏋️</div>`;
    options.forEach(opt => {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doExerciseChoice('${opt.id}','${escapeHtml(opt.name)}',${opt.health},${opt.mood},'${opt.skill || ''}',${opt.social || false})">
            ${opt.icon} ${opt.name}
            <span style="font-size:9px;color:#888;margin-left:4px;">${opt.desc}</span>
        </button>`;
    });

    showSimpleModal('🏋️ 锻炼身体', html, `<button class="btn secondary" onclick="closeModal('event-modal');ACTION_POINTS+=1;updateStatusBar();">不练了</button>`);
}

function doExerciseChoice(id, name, healthBoost, moodBoost, skill, isSocial) {
    GAME_STATE.you.health_value = Math.min(100, (GAME_STATE.you.health_value || 80) + healthBoost);
    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + moodBoost);

    if (skill) addSkill(skill, name);

    // 社交运动可能碰到人
    if (isSocial && Math.random() < 0.3) {
        const neighbors = GAME_STATE.neighbors || [];
        if (neighbors.length > 0) {
            const n = neighbors[Math.floor(Math.random() * neighbors.length)];
            n.favorability = Math.min(100, (n.favorability || 50) + 3);
            showToast(`${name}时碰到${n.name}，一起运动！好感+3`, 'success');
        } else {
            showToast(`${name}，健康+${healthBoost}，心情+${moodBoost}`, 'success');
        }
    } else {
        showToast(`${name}，健康+${healthBoost}，心情+${moodBoost}${skill ? '，' + skill + '+' : ''}`, 'success');
    }

    // 长期锻炼效果
    GAME_STATE.you.exercise_count = (GAME_STATE.you.exercise_count || 0) + 1;
    if (GAME_STATE.you.exercise_count % 5 === 0) {
        GAME_STATE.you.charm = Math.min(100, (GAME_STATE.you.charm || 50) + 2);
        showToast('💪 坚持锻炼，气色越来越好！魅力+2', 'success');
    }

    updateStatusBar(); saveGameState();
}

// ========================================
// 🎵 文艺活动
// ========================================

function doArtActivity() {
    if (!useActionPoint(1)) return;
    const year = GAME_STATE.game_info?.year || 1985;
    const isMale = GAME_STATE?.player_gender === 'male';
    const isCulturalRev = year >= 1966 && year <= 1976;

    let options = [];

    // 基础选项（全年代）
    options.push({ id: 'calligraphy', name: '练毛笔字', icon: '🖌️', desc: '心静如水', mood: 8, skill: '书法', cost: 0 });

    if (isCulturalRev) {
        options.push({ id: 'model_opera', name: '学样板戏', icon: '🎭', desc: '政治正确', mood: 5, skill: null, cost: 0 });
    } else {
        options.push({ id: 'erhu', name: `${isMale ? '拉二胡' : '弹琵琶'}`, icon: '🎻', desc: year < 1980 ? '自娱自乐' : '陶冶情操', mood: 8, skill: isMale ? '二胡' : '琵琶', cost: 0 });
    }

    options.push({ id: 'harmonica', name: '吹口琴', icon: '🎵', desc: '简单好学', mood: 8, skill: '口琴', cost: 0 });

    if (year >= 1980) {
        options.push({ id: 'sing', name: '唱歌', icon: '🎤', desc: year < 1990 ? '唱邓丽君' : '唱流行歌', mood: 10, skill: null, cost: 0 });
    }

    if (year >= 1985) {
        options.push({ id: 'dance', name: '跳交谊舞', icon: '💃', desc: '单位联欢必备', mood: 10, skill: '舞蹈', cost: 0, couple: true });
    }

    options.push({ id: 'draw', name: '画画', icon: '🎨', desc: '画花鸟/素描', mood: 8, skill: '绘画', cost: year < 1980 ? 1 : 3 });

    let html = `<div style="text-align:center;font-size:40px;margin-bottom:8px;">🎵</div>`;
    const savings = GAME_STATE.game_info?.savings || 0;

    options.forEach(opt => {
        const optCost = parseInt(opt.cost) || 0;
const canAfford = savings >= optCost;
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;${!canAfford ? 'opacity:0.5;' : ''}" onclick="${canAfford ? `closeModal('event-modal');doArtChoice('${opt.id}','${escapeHtml(opt.name)}',${opt.mood},'${opt.skill || ''}',${opt.cost || 0},${opt.couple || false})` : "showToast('材料费不够')"}">
            ${opt.icon} ${opt.name}
            <span style="font-size:9px;color:#888;margin-left:4px;">${opt.desc}${opt.cost > 0 ? ` · ${opt.cost}元` : ''}</span>
        </button>`;
    });

    showSimpleModal('🎵 文艺活动', html, `<button class="btn secondary" onclick="closeModal('event-modal');ACTION_POINTS+=1;updateStatusBar();">不玩了</button>`);
}

function doArtChoice(id, name, moodBoost, skill, cost, isCouple) {
    if (cost > 0) {
        GAME_STATE.game_info.savings -= cost;
    }

    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + moodBoost);
    GAME_STATE.you.charm = Math.min(100, (GAME_STATE.you.charm || 50) + 2);

    if (skill) addSkill(skill, name);

    // 夫妻一起的活动
    if (isCouple && GAME_STATE.relationship) {
        GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 5);
        const g = gc();
        showToast(`🎵 和${g.partnerPetName}一起${name}，感情+5！心情+${moodBoost}，魅力+2`, 'success');
    } else {
        showToast(`🎵 ${name}，心情+${moodBoost}，魅力+2${skill ? '，' + skill + '经验+' : ''}`, 'success');
    }

    updateStatusBar(); saveGameState();
}

// ========================================
// 🛒 购物中心（统一购物入口）
// ========================================

function openShoppingHub() {
    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;
    const isRural = ['农村', '乡镇'].includes(GAME_STATE.game_info?.location?.type);
    const tickets = GAME_STATE.game_info?.ticket_inventory || {};
    const ticketStr = Object.entries(tickets).filter(([k,v]) => v > 0).map(([k,v]) => `${k}${v}`).join(' · ');

    let html = `
        <div style="text-align:center;font-size:40px;margin-bottom:8px;">${isRural ? '🏪' : '🏬'}</div>
        <div style="padding:8px;background:#f8f8f8;border-radius:6px;margin-bottom:12px;font-size:11px;">
            💰 存款：${savings}元
            ${year < 1985 && ticketStr ? `<br>🎫 ${ticketStr}` : ''}
        </div>

        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('general')">
            🛒 日用品 <span style="font-size:9px;color:#888;">油盐酱醋、食品、日常</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('furniture')">
            🛋️ 大件家电 <span style="font-size:9px;color:#888;">家具、电器</span>
        </button>
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openShop('clothing')">
            👗 买衣服 <span style="font-size:9px;color:#888;">穿戴打扮</span>
        </button>
        ${isRural ? `
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openMarketFairModal()">
            🏪 赶集买 <span style="font-size:9px;color:#888;">集市上种类更多</span>
        </button>` : ''}
        ${year < 1985 ? `
        <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');openBlackMarketModal()">
            🌑 黑市买 <span style="font-size:9px;color:#888;">有票买不到的东西</span>
        </button>` : ''}
    `;

    showSimpleModal(`🛒 ${isRural ? '供销社' : '百货商店'}`, html, `<button class="btn secondary" onclick="closeModal('event-modal')">不买了</button>`);
}
// ========================================
// 🗺️ 已知地点 / 地图系统
// ========================================

function openKnownPlacesModal() {
    const places = GAME_STATE.known_places || [];
    const savings = GAME_STATE.game_info?.savings || 0;
    const year = GAME_STATE.game_info?.year || 1985;
    const currentCity = `${GAME_STATE.game_info?.location?.province || ''}${GAME_STATE.game_info?.location?.city || ''}`;

    let html = `
        <div style="padding:8px;background:#f8f8f8;border-radius:6px;margin-bottom:12px;font-size:11px;">
            📍 当前：${currentCity} · 💰 ${savings}元 · ⚡ ${ACTION_POINTS}行动力
        </div>
    `;

    if (places.length <= 1) {
        html += `<div style="text-align:center;padding:20px;color:#ccc;font-size:11px;">
            还没有认识别的地方<br>
            <span style="font-size:10px;">多读报、和邻居聊天、做生意就会解锁新地点~</span>
        </div>`;
    } else {
        // 按距离排序：本地 > 近 > 中 > 远
        const distOrder = { '本地': 0, '近': 1, '中': 2, '远': 3 };
        const sorted = [...places].sort((a, b) => (distOrder[a.distance] || 9) - (distOrder[b.distance] || 9));

        sorted.forEach((place, idx) => {
            const realIdx = places.indexOf(place);
            if (place.is_home) return; // 跳过当前所在地

            const canAfford = savings >= place.travel_cost;
            const canGo = canAfford && ACTION_POINTS >= 1;
            const distColor = { '近': '#4a7c4a', '中': '#c08030', '远': '#a05050' }[place.distance] || '#888';
            const distIcon = { '近': '🚲', '中': '🚌', '远': '🚂' }[place.distance] || '🚶';

            html += `
            <div style="padding:12px;background:${canGo ? 'white' : '#fafafa'};border:1.5px solid ${canGo ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canGo ? 'opacity:0.6;' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div style="flex:1;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                            <span style="font-size:14px;">${distIcon}</span>
                            <span style="font-weight:bold;color:var(--text);">${place.name}</span>
                            <span style="font-size:9px;padding:1px 4px;border-radius:4px;background:#f0f0f0;color:${distColor};">${place.distance}</span>
                            ${place.visit_count > 0 ? `<span style="font-size:9px;color:#888;">去过${place.visit_count}次</span>` : `<span style="font-size:9px;color:var(--title);">🆕 没去过</span>`}
                        </div>
                        <div style="font-size:10px;color:#888;margin-top:4px;">
                            ${place.relation}
                            ${place.contacts?.length > 0 ? ' · 👥 ' + place.contacts.join('、') : ''}
                        </div>
                        ${place.specialties?.length > 0 ? `<div style="font-size:9px;color:#4a7c4a;margin-top:2px;">🎁 特产：${place.specialties.join('、')}</div>` : ''}
                    </div>
                    <div style="text-align:right;margin-left:8px;">
                        <div style="font-size:11px;color:${canAfford ? '#c08030' : 'var(--danger)'};">${place.travel_cost}元</div>
                        ${canGo
                            ? `<button class="btn small" style="margin-top:4px;" onclick="closeModal('event-modal');travelToPlace(${realIdx})">前往</button>`
                            : `<div style="font-size:9px;color:#999;margin-top:4px;">${!canAfford ? '钱不够' : '行动力不足'}</div>`
                        }
                    </div>
                </div>
            </div>`;
        });
    }

    // 底部提示
    html += `
    <div style="margin-top:12px;padding:10px;background:#fff8f0;border-radius:8px;font-size:10px;color:#a08050;line-height:1.8;">
        💡 解锁新地点的方式：<br>
        · 📖 读报看新闻 · 💬 和邻居聊天<br>
        · 💼 做生意进货 · 📻 听广播<br>
        · 🗓️ 时代大事件自动解锁
    </div>`;

    showSimpleModal('🗺️ 我知道的地方', html, `<button class="btn secondary" onclick="closeModal('event-modal')">关闭</button>`);
}

async function travelToPlace(placeIdx) {
    const places = GAME_STATE.known_places || [];
    const place = places[placeIdx];
    if (!place) return;
    if (!useActionPoint(1)) return;

    const savings = GAME_STATE.game_info?.savings || 0;
    if (savings < place.travel_cost) {
        showToast('钱不够！');
        ACTION_POINTS += 1; updateStatusBar();
        return;
    }

    // 扣车费
    GAME_STATE.game_info.savings -= place.travel_cost;
    place.visit_count = (place.visit_count || 0) + 1;
    place.last_visit = `${GAME_STATE.game_info?.year || 1985}年${GAME_STATE.game_info?.month || 1}月`;

    updateStatusBar(); saveGameState();

    // 如果没有特产信息，先调AI生成
    if (!place.specialties || place.specialties.length === 0) {
        const year = GAME_STATE.game_info?.year || 1985;
        const prompt = `${year}年，${place.name}（${place.type || '城市'}）的当地特产是什么？列出3-5个。
返回JSON：{"specialties":["特产1","特产2","特产3"]}`;
        const specResult = await callAISimple(prompt, '了解当地特产...');
        if (specResult?.specialties) {
            place.specialties = specResult.specialties;
            saveGameState();
        }
    }

    showPlaceActionsModal(placeIdx);
}

function showPlaceActionsModal(placeIdx) {
    const place = GAME_STATE.known_places[placeIdx];
    if (!place) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;
    const g = gc();
    const hasContacts = place.contacts && place.contacts.length > 0;
    const hasSpecialties = place.specialties && place.specialties.length > 0;

    let html = `
        <div style="text-align:center;margin-bottom:12px;">
            <div style="font-size:11px;color:#888;">你到了</div>
            <div style="font-size:16px;font-weight:bold;color:var(--title);margin-top:4px;">📍 ${place.name}</div>
            <div style="font-size:10px;color:#888;margin-top:4px;">${place.relation} · 第${place.visit_count}次来</div>
        </div>

        <div style="padding:8px;background:#f8f8f8;border-radius:6px;margin-bottom:12px;font-size:11px;">
            💰 剩余：${savings}元 · ⚡ ${ACTION_POINTS}行动力
        </div>
    `;

    // 买特产
    if (hasSpecialties) {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');buySpecialties(${placeIdx})">
            🛒 买当地特产
            <span style="font-size:9px;color:#888;margin-left:4px;">${place.specialties.join('、')}</span>
        </button>`;
    }

    // 找商机
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');findLocalBusiness(${placeIdx})">
        💼 找商机 <span style="font-size:9px;color:#888;">看看有什么生意做</span>
    </button>`;

    // 见当地的人
    if (hasContacts) {
        html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');visitLocalContacts(${placeIdx})">
            👥 ${place.contacts.join('、')}
            <span style="font-size:9px;color:#888;margin-left:4px;">去看看</span>
        </button>`;
    }

    // 逛一逛
    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');explorePlace(${placeIdx})">
        👀 逛一逛 <span style="font-size:9px;color:#888;">看看当地风土人情</span>
    </button>`;

    // 回家
    html += `<div style="margin-top:12px;border-top:1px dashed var(--border);padding-top:12px;">
        <button class="btn" style="width:100%;" onclick="closeModal('event-modal')">🏠 回家</button>
    </div>`;

    showSimpleModal(`📍 ${place.name}`, html);
}

// ========================================
// 买特产
// ========================================
async function buySpecialties(placeIdx) {
    const place = GAME_STATE.known_places[placeIdx];
    if (!place) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;

    const prompt = `${year}年，玩家在${place.name}买当地特产。当地特产有：${(place.specialties || []).join('、')}。
生成可以买的特产清单（4-6个），价格要便宜（因为是产地），带回去卖能赚差价。

返回JSON：{"items":[
    {"name":"特产名","icon":"emoji","local_price":当地价格,"home_price":带回家能卖的价格,"desc":"描述10字"}
]}`;

    const result = await callAISimple(prompt, `🛒 看看${place.name}有啥好东西...`);

    if (result?.items) {
        let html = `<div style="font-size:11px;color:#888;margin-bottom:8px;">💰 你有${savings}元 · 在产地买更便宜！</div>`;

        result.items.forEach((item, idx) => {
            const canBuy = savings >= item.local_price;
            const profit = (item.home_price || item.local_price) - item.local_price;

            html += `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:${canBuy ? 'white' : '#fafafa'};border:1px solid var(--border);border-radius:8px;margin-bottom:6px;${!canBuy ? 'opacity:0.5;' : ''}">
                <div>
                    <span style="font-size:16px;">${item.icon || '🎁'}</span>
                    <span style="font-weight:bold;margin-left:4px;">${item.name}</span>
                    <div style="font-size:10px;color:#888;margin-top:2px;">${item.desc || ''}</div>
                    ${profit > 0 ? `<div style="font-size:9px;color:#4a7c4a;">📈 带回去能卖${item.home_price}元（赚${profit}元）</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <span style="font-size:12px;font-weight:bold;color:#c08030;">${item.local_price}元</span>
                    ${canBuy ? `<br><button class="btn small" onclick="doBuySpecialty('${escapeHtml(item.name)}','${item.icon || '🎁'}',${item.local_price},${item.home_price || item.local_price},'${escapeHtml(place.name)}')">买</button>` : ''}
                </div>
            </div>`;
        });

        html += `<div style="margin-top:10px;">
            <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">← 返回${place.name}</button>
        </div>`;

        showSimpleModal(`🛒 ${place.name}特产`, html);
    } else {
        showToast('没找到什么好东西');
        showPlaceActionsModal(placeIdx);
    }
}

function doBuySpecialty(name, icon, price, homePrice, placeName) {
    if ((GAME_STATE.game_info?.savings || 0) < price) { showToast('钱不够！'); return; }

    GAME_STATE.game_info.savings -= price;
    if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
    GAME_STATE.backpack.push({
        name: name,
        icon: icon,
        description: `从${placeName}带回来的特产`,
        purchase_price: homePrice, // 用回家后能卖的价格作为估值
        type: 'specialty',
        origin: placeName,
        local_price: price,
        acquired_month: GAME_STATE.game_info?.month || 1,
        acquired_year: GAME_STATE.game_info?.year || 1985
    });

    updateStatusBar(); saveGameState();
    showToast(`买了${name}（${price}元），带回去能卖${homePrice}元！`, 'success');
}

// ========================================
// 找商机
// ========================================
async function findLocalBusiness(placeIdx) {
    const place = GAME_STATE.known_places[placeIdx];
    if (!place) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;
    const homeCity = `${GAME_STATE.game_info?.location?.province || ''}${GAME_STATE.game_info?.location?.city || ''}`;

    const prompt = `${year}年，玩家从${homeCity}来到${place.name}（${place.type || '城市'}）找商机。
这里有什么东西便宜，带回${homeCity}能赚差价？

生成3-4个商机。
返回JSON：{"opportunities":[
    {"name":"商机名","icon":"emoji","capital":需要本金,"profit_min":最低利润,"profit_max":最高利润,"goods":"进什么货","desc":"描述20字","risk":"低/中/高"}
]}`;

    const result = await callAISimple(prompt, `💼 在${place.name}找商机...`);

    if (result?.opportunities) {
        let html = `<div style="font-size:11px;color:#888;margin-bottom:10px;">💰 可用本金：${savings}元</div>`;

        result.opportunities.forEach((opp, idx) => {
            const canDo = savings >= opp.capital;
            const riskColor = { '高': '#a05050', '中': '#c08030', '低': '#4a7c4a' }[opp.risk] || '#888';

            html += `<div style="padding:12px;background:${canDo ? 'white' : '#fafafa'};border:1.5px solid var(--border);border-radius:10px;margin-bottom:8px;${!canDo ? 'opacity:0.6;' : ''}">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
                    <span style="font-size:18px;">${opp.icon || '💼'}</span>
                    <span style="font-weight:bold;">${opp.name}</span>
                    <span style="font-size:9px;padding:1px 4px;border-radius:4px;background:#f8f8f8;color:${riskColor};">${opp.risk}风险</span>
                </div>
                <div style="font-size:10px;color:#888;">${opp.desc}</div>
                <div style="font-size:10px;margin-top:4px;">
                    <span style="color:#888;">💰 本金${opp.capital}元</span>
                    <span style="color:#4a7c4a;margin-left:8px;">📈 利润${opp.profit_min}-${opp.profit_max}元</span>
                </div>
                ${canDo ? `<button class="btn small" style="margin-top:8px;" onclick="doLocalBusiness(${placeIdx},${idx},${opp.capital},${opp.profit_min},${opp.profit_max},'${opp.risk}','${escapeHtml(opp.name)}')">做这单</button>` : ''}
            </div>`;
        });

        // 保存商机数据供复用
        place.last_opportunities = result.opportunities;
        saveGameState();

        html += `<div style="margin-top:10px;">
            <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">← 返回${place.name}</button>
        </div>`;

        showSimpleModal(`💼 ${place.name}商机`, html);
    } else {
        showToast('没找到什么商机');
        showPlaceActionsModal(placeIdx);
    }
}

function doLocalBusiness(placeIdx, oppIdx, capital, profitMin, profitMax, risk, name) {
    const savings = GAME_STATE.game_info?.savings || 0;
    if (savings < capital) { showToast('本金不够！'); return; }

    closeModal('event-modal');

    GAME_STATE.game_info.savings -= capital;

    // 经商技能加成
    const bizSkill = (GAME_STATE.you?.skills || []).find(s =>
        (s.name || '').includes('经商') || (s.name || '').includes('生意'));
    const bizBonus = bizSkill ? bizSkill.level * 0.1 : 0;

    // 计算利润
    let profit = Math.floor(Math.random() * (profitMax - profitMin + 1) + profitMin);
    profit = Math.floor(profit * (1 + bizBonus));

    // 风险判定
    const riskRate = { '高': 25, '中': 10, '低': 3 }[risk] || 10;
    const isFailed = Math.random() * 100 < riskRate;

    if (isFailed) {
        const loss = Math.floor(capital * (0.3 + Math.random() * 0.3));
        GAME_STATE.game_info.savings = Math.max(0, GAME_STATE.game_info.savings);
        updateStatusBar(); saveGameState();

        showSimpleModal('😰 亏了',
            `<div style="line-height:1.9;font-size:12px;">「${name}」这单没做成，货砸手里了...</div>
            <div style="margin-top:10px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">
                💰 本金${capital}元<br>📉 亏损${loss}元<br>回本${capital - loss}元
            </div>
            <div style="margin-top:10px;">
                <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">继续</button>
            </div>`
        );
        // 退回部分本金
        GAME_STATE.game_info.savings += (capital - loss);
        updateStatusBar(); saveGameState();
    } else {
        GAME_STATE.game_info.savings += capital + profit;
        if (bizSkill) addSkill('经商', '做生意');
        else if (Math.random() < 0.3) addSkill('经商', '第一次做生意');

        updateStatusBar(); saveGameState();

        showSimpleModal('💰 赚了！',
            `<div style="line-height:1.9;font-size:12px;">「${name}」这单做成了！进的${GAME_STATE.known_places[placeIdx]?.name}货带回去很好卖。</div>
            <div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">
                💰 本金${capital}元<br>📈 利润+${profit}元${bizBonus > 0 ? `（经商技能加成${Math.floor(bizBonus * 100)}%）` : ''}<br>到手${capital + profit}元
            </div>
            <div style="margin-top:10px;">
                <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">继续</button>
            </div>`
        );
    }
}

// ========================================
// 见当地的人
// ========================================
async function visitLocalContacts(placeIdx) {
    const place = GAME_STATE.known_places[placeIdx];
    if (!place) return;

    const g = gc();
    const year = GAME_STATE.game_info?.year || 1985;
    const contactDesc = (place.contacts || []).join('、');

    const prompt = `${year}年，玩家去${place.name}看望${contactDesc}。
生成探望剧情（80-120字），第二人称视角，描写见面场景、聊了什么、吃了什么。
温馨感人，有年代生活细节。

返回JSON：{
    "title":"标题",
    "content":"剧情",
    "gift_from_them":{"name":"他们送你的东西","icon":"emoji"}或null,
    "relationship_change":5,
    "mood_change":8,
    "money_spent":花了多少钱(请客吃饭等),
    "your_feeling":"感受"
}`;

    const result = await callAISimple(prompt, `👥 去看${contactDesc}...`);

    if (result) {
        if (result.mood_change) GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + result.mood_change);
        if (result.money_spent) GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - Math.abs(result.money_spent));

        // 更新亲戚关系
        if (result.relationship_change) {
            const isInLaws = place.relation?.includes('公婆') || place.relation?.includes('岳父母');
            const isParents = place.relation?.includes('娘家') || place.relation?.includes('父母');
            if (isInLaws && GAME_STATE.family?.in_laws) {
                GAME_STATE.family.in_laws.relationship = Math.min(100, (GAME_STATE.family.in_laws.relationship || 50) + result.relationship_change);
            }
            if (isParents && GAME_STATE.family?.parents) {
                GAME_STATE.family.parents.relationship = Math.min(100, (GAME_STATE.family.parents.relationship || 50) + result.relationship_change);
            }
        }

        // 收到礼物
        if (result.gift_from_them?.name) {
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push({
                name: result.gift_from_them.name,
                icon: result.gift_from_them.icon || '🎁',
                description: `${contactDesc}给的`,
                type: 'gift',
                acquired_month: GAME_STATE.game_info?.month,
                acquired_year: year
            });
        }

        updateStatusBar(); saveGameState();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

        let extras = [];
        if (result.mood_change) extras.push(`😊 心情+${result.mood_change}`);
        if (result.relationship_change) extras.push(`❤️ 关系+${result.relationship_change}`);
        if (result.money_spent) extras.push(`💰 花了${result.money_spent}元`);
        if (result.gift_from_them?.name) extras.push(`🎁 收到：${result.gift_from_them.name}`);
        if (extras.length) content += `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;">${extras.join('<br>')}</div>`;

        if (result.your_feeling) content += `<div style="margin-top:6px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;

        content += `<div style="margin-top:10px;">
            <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">← 返回${place.name}</button>
        </div>`;

        showSimpleModal(`👥 ${result.title || '探望亲人'}`, content);
    } else {
        showPlaceActionsModal(placeIdx);
    }
}

// ========================================
// 逛一逛当地
// ========================================
async function explorePlace(placeIdx) {
    const place = GAME_STATE.known_places[placeIdx];
    if (!place) return;

    const year = GAME_STATE.game_info?.year || 1985;

    const prompt = `${year}年，玩家第${place.visit_count}次来到${place.name}（${place.type || '城市'}）逛一逛。
生成当地游览剧情（100-150字），第二人称视角。
描写当地风土人情、街头景象、吃了什么看了什么。要有年代感和地方特色。
可能认识新朋友、听到有用信息。

返回JSON：{
    "title":"标题",
    "content":"剧情",
    "mood_change":8,
    "money_spent":花了多少(小吃门票等),
    "new_info":"听到的有用信息(可能解锁新地点)或null",
    "new_place":{"name":"新地点名","type":"类型","relation":"怎么知道的","distance":"远/中/近","cost":车费,"specialties":["特产1"]}或null,
    "new_contact":{"name":"认识的人名","relation":"怎么认识的"}或null,
    "your_feeling":"感受"
}`;

    const result = await callAISimple(prompt, `👀 在${place.name}逛逛...`);

    if (result) {
        if (result.mood_change) GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + result.mood_change);
        if (result.money_spent) GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - Math.min(Math.abs(result.money_spent), 50));

        // 解锁新地点！
        if (result.new_place?.name) {
            const existing = (GAME_STATE.known_places || []).find(p => p.name === result.new_place.name);
            if (!existing) {
                GAME_STATE.known_places.push({
                    name: result.new_place.name,
                    type: result.new_place.type || '未知',
                    relation: result.new_place.relation || `在${place.name}听说的`,
                    unlocked_by: `在${place.name}逛街时`,
                    visit_count: 0,
                    contacts: [],
                    specialties: result.new_place.specialties || [],
                    distance: result.new_place.distance || '远',
                    travel_cost: result.new_place.cost || 20
                });
            }
        }

        // 认识新朋友
        if (result.new_contact?.name) {
            if (!place.contacts) place.contacts = [];
            if (!place.contacts.includes(result.new_contact.name)) {
                place.contacts.push(result.new_contact.name);
            }
        }

        updateStatusBar(); saveGameState();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

        let extras = [];
        if (result.mood_change) extras.push(`😊 心情+${result.mood_change}`);
        if (result.money_spent) extras.push(`💰 花了${result.money_spent}元`);
        if (result.new_place?.name) extras.push(`🗺️ 解锁新地点：${result.new_place.name}！`);
        if (result.new_contact?.name) extras.push(`👤 认识了：${result.new_contact.name}`);
        if (extras.length) content += `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;">${extras.join('<br>')}</div>`;

        if (result.new_info) content += `<div style="margin-top:6px;padding:8px;background:#fff8f0;border-radius:6px;font-size:10px;color:#a08050;">💡 ${result.new_info}</div>`;

        if (result.your_feeling) content += `<div style="margin-top:6px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;

        content += `<div style="margin-top:10px;">
            <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');showPlaceActionsModal(${placeIdx})">← 返回${place.name}</button>
        </div>`;

        showSimpleModal(`👀 ${result.title || place.name}`, content);
    } else {
        showPlaceActionsModal(placeIdx);
    }
}

// ========================================
// 解锁新地点（供其他系统调用）
// ========================================
function unlockNewPlace(name, type, relation, distance, cost, specialties) {
    if (!GAME_STATE.known_places) GAME_STATE.known_places = [];
    const existing = GAME_STATE.known_places.find(p => p.name === name);
    if (existing) return false;

    GAME_STATE.known_places.push({
        name, type,
        relation: relation || '听说的',
        unlocked_by: '游戏中',
        visit_count: 0,
        contacts: [],
        specialties: specialties || [],
        distance: distance || '远',
        travel_cost: cost || 20
    });

    saveGameState();
    showToast(`🗺️ 解锁新地点：${name}`, 'success');
    return true;
}

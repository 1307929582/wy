
function openShop(shopType) {
            // 如果没有商品数据，先调AI生成
        if (shopType === 'general' && (!GAME_STATE.shop_items || GAME_STATE.shop_items.length === 0)) {
            generateAndOpen('shop_general', openShop, 'general');
            return;
        }
        if (shopType === 'furniture' && (!GAME_STATE.furniture_items || GAME_STATE.furniture_items.length === 0)) {
            generateAndOpen('shop_furniture', openShop, 'furniture');
            return;
        }
        if (shopType === 'clothing' && (!GAME_STATE.random_clothing || GAME_STATE.random_clothing.length === 0)) {
            generateAndOpen('shop_clothing', openShop, 'clothing');
            return;
        }

        const year = GAME_STATE.game_info?.year || 1985;
        const savings = GAME_STATE.game_info?.savings || 0;
        const tickets = GAME_STATE.game_info?.ticket_inventory || {};

        // 商店配置
        const shopConfig = {
            general: {
                name: year < 1980 ? '供销社' : (year < 1995 ? '百货商店' : '超市'),
                icon: '🛒',
                items: GAME_STATE.shop_items || [],
                emptyText: '货架上空空如也'
            },
            furniture: {
                name: year < 1980 ? '木匠铺' : '家具店',
                icon: '🛋️',
                items: GAME_STATE.furniture_items || [],
                emptyText: '今天没什么好货'
            },
            clothing: {
                name: year < 1980 ? '布店' : '服装店',
                icon: '👗',
                items: getOptions('clothing'),
                emptyText: '没有合适的衣服'
            }
        };

        const config = shopConfig[shopType];
        if (!config) return;

        let html = `<div style="font-size:11px;color:#888;margin-bottom:10px;text-align:center;">${config.name}今日有货</div>`;

        if (config.items.length === 0) {
            html += `<div style="text-align:center;padding:20px;color:#ccc;">${config.emptyText}<br><span style="font-size:10px;">(下个月再来看看吧)</span></div>`;
        } else {
            html += `<div style="display:flex;flex-direction:column;gap:8px;">`;
            config.items.forEach((item, idx) => {
                const canAfford = savings >= item.price;
                const noTicketRegions = ['香港', '澳门', '台湾'];
                const locationCity = GAME_STATE.game_info?.location?.city || '';
                const regionNeedsTicket = !noTicketRegions.some(r => locationCity.includes(r));
                const needsTicket = shopType === 'general' && item.tickets_needed && year < 1980 && regionNeedsTicket;
                const hasTicket = !needsTicket || (tickets[item.tickets_needed] && tickets[item.tickets_needed] >= (item.ticket_amount || 1));
                const canBuy = canAfford && hasTicket;

                html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:white;border:1px solid var(--border);border-radius:8px;${!canBuy ? 'opacity:0.6;' : 'cursor:pointer;'}" ${canBuy ? `onclick="buyItem('${shopType}', ${idx})"` : ''}>
                <div style="flex:1;">
                    <div style="font-weight:bold;color:var(--text);">${item.name}</div>
                    <div style="font-size:10px;color:#888;">${item.desc || item.description || ''}</div>
                    ${needsTicket ? `<div style="font-size:9px;color:${hasTicket ? '#c08030' : 'var(--danger)'};margin-top:2px;">需${item.tickets_needed} ${item.ticket_amount || 1}张</div>` : ''}
                    ${item.charm ? `<div style="font-size:9px;color:var(--success);">✨ +${item.charm}魅力</div>` : ''}
                    ${item.function ? `<div style="font-size:9px;color:var(--success);">✨ ${item.function}</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-weight:bold;color:${canAfford ? '#c08030' : 'var(--danger)'};">${item.price}元</div>
                    ${canBuy ? `<div style="font-size:10px;color:var(--accent);">购买</div>` : `<div style="font-size:9px;color:#999;">${!canAfford ? '钱不够' : '没票'}</div>`}
                </div>
            </div>`;
            });
            html += `</div>`;
        }

        document.getElementById('location-modal-title').innerHTML = `${config.icon} ${config.name} <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="if('${shopType}'==='general')GAME_STATE.shop_items=[];if('${shopType}'==='furniture')GAME_STATE.furniture_items=[];if('${shopType}'==='clothing')GAME_STATE.random_clothing=[];openShop('${shopType}');" title="刷新货品">🔄</span>`;
        document.getElementById('location-modal-body').innerHTML = html;
        document.getElementById('location-modal-footer').innerHTML = `<button class="btn" onclick="closeModal('location-modal')">离开</button>`;
        openModal('location-modal');

    }
function buyItem(shopType, index) {
        const year = GAME_STATE.game_info?.year || 1985;
        const info = GAME_STATE.game_info;

        let items, item;

        if (shopType === 'general') {
            items = GAME_STATE.shop_items;
            item = items[index];
        } else if (shopType === 'furniture') {
            items = GAME_STATE.furniture_items;
            item = items[index];
        } else if (shopType === 'clothing') {
            items = getOptions('clothing');
            item = items[index];
        }

        if (!item) return;

        // 检查钱
        if ((info.savings || 0) < item.price) {
            showToast('钱不够！');
            return;
        }

        // 检查票（1980年前，港澳台除外）
        const noTicketRegions = ['香港', '澳门', '台湾'];
        const locationCity = GAME_STATE.game_info?.location?.city || '';
        const regionNeedsTicket = !noTicketRegions.some(r => locationCity.includes(r));

        if (shopType === 'general' && year < 1980 && item.tickets_needed && regionNeedsTicket) {

            const ticketInventory = info.ticket_inventory || {};
            const ticketNeeded = item.ticket_amount || 1;
            if (!ticketInventory[item.tickets_needed] || ticketInventory[item.tickets_needed] < ticketNeeded) {
                showToast(`${item.tickets_needed}不够！`);
                return;
            }
            ticketInventory[item.tickets_needed] -= ticketNeeded;
        }

        // 扣钱
        GAME_STATE.game_info.savings -= item.price;

        // 记录账本
        if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
        if (!GAME_STATE.ledger.expense) GAME_STATE.ledger.expense = [];
        GAME_STATE.ledger.expense.push({ item: `购买${item.name}`, amount: item.price });

        // 根据类型处理购买结果
        if (shopType === 'general') {
            // 加到背包
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push({
    name: item.name,
    icon: item.type === 'food' ? '🍞' : '📦',
    description: item.desc || '买来的东西',
    purchase_price: item.price,
    acquired_month: GAME_STATE.game_info?.month || 1,
    acquired_year: GAME_STATE.game_info?.year || 1985
});

            GAME_STATE.shop_items.splice(index, 1);

        } else if (shopType === 'furniture') {
            // 加到家里
            if (!GAME_STATE.home.appliances) GAME_STATE.home.appliances = [];
            GAME_STATE.home.appliances.push(item.name);
            GAME_STATE.furniture_items.splice(index, 1);

        } else if (shopType === 'clothing') {
            // 加到衣柜
            if (!GAME_STATE.wardrobe) GAME_STATE.wardrobe = [];
            GAME_STATE.wardrobe.push({
                name: item.name,
                icon: item.icon,
                charm: item.charm,
                type: item.type
            });
        }

        saveGameState();
        updateStatusBar();
        openShop(shopType); // 刷新商店
        showToast(`成功购买了 ${item.name}！`);
    }
function getBigItemGoal(year, ownedItems) {
            const owned = ownedItems || [];

            // 各年代的大件清单
            const eraItems = {
                1950: [
                    { name: '收音机', price: 80, icon: '📻' },
                    { name: '手表', price: 120, icon: '⌚' },
                    { name: '自行车', price: 150, icon: '🚲' }
                ],
                1960: [
                    { name: '缝纫机', price: 120, icon: '🧵' },
                    { name: '收音机', price: 80, icon: '📻' },
                    { name: '手表', price: 100, icon: '⌚' },
                    { name: '自行车', price: 150, icon: '🚲' }
                ],
                1970: [
                    { name: '缝纫机', price: 150, icon: '🧵' },
                    { name: '手表', price: 120, icon: '⌚' },
                    { name: '自行车', price: 180, icon: '🚲' },
                    { name: '收音机', price: 100, icon: '📻' }
                ],
                1980: [
                    { name: '电视机', price: 400, icon: '📺' },
                    { name: '洗衣机', price: 350, icon: '🧺' },
                    { name: '电冰箱', price: 800, icon: '❄️' },
                    { name: '录音机', price: 200, icon: '📼' }
                ],
                1990: [
                    { name: '彩电', price: 1500, icon: '📺' },
                    { name: '空调', price: 2000, icon: '❄️' },
                    { name: '录像机', price: 1000, icon: '📼' },
                    { name: '摩托车', price: 3000, icon: '🏍️' }
                ]
            };

            // 确定年代
            let era = 1950;
            if (year >= 1990) era = 1990;
            else if (year >= 1980) era = 1980;
            else if (year >= 1970) era = 1970;
            else if (year >= 1960) era = 1960;

            // 找到第一个没有的大件
            const items = eraItems[era] || eraItems[1980];
            for (const item of items) {
                const hasItem = owned.some(o =>
                    o.toLowerCase().includes(item.name.toLowerCase()) ||
                    item.name.toLowerCase().includes(o.toLowerCase())
                );
                if (!hasItem) {
                    return item;
                }
            }

            // 都有了，返回null
            return null;
        }
 async function buyBigItem(itemName, price) {
            const savings = GAME_STATE.game_info?.savings || 0;

            if (savings < price) {
                showToast('钱不够！');
                return;
            }

            // 扣钱
            GAME_STATE.game_info.savings -= price;

            // 添加到家电列表
            if (!GAME_STATE.home) GAME_STATE.home = {};
            if (!GAME_STATE.home.appliances) GAME_STATE.home.appliances = [];
            GAME_STATE.home.appliances.push(itemName);

            // 记录账本
            if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
            if (!GAME_STATE.ledger.expense) GAME_STATE.ledger.expense = [];
            GAME_STATE.ledger.expense.push({ item: `购买${itemName}`, amount: price });

            updateStatusBar();
            saveGameState();

            // 显示庆祝弹窗
            document.getElementById('event-modal-title').textContent = '🎉 大件到手！';
            document.getElementById('event-modal-body').innerHTML = `
        <div style="text-align:center;">
            <div style="font-size:60px;margin-bottom:15px;">${getBigItemIcon(itemName)}</div>
            <div style="font-size:16px;font-weight:bold;color:var(--title-color);margin-bottom:8px;">
                终于买到${itemName}了！
            </div>
            <div style="font-size:12px;color:#888;line-height:1.8;">
                花了 ${price} 元<br>
                这可是攒了好久的钱啊！
            </div>
        </div>
    `;
            document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn glow" onclick="closeModal('event-modal');renderPage('assets');">太开心了！</button>
    `;
            openModal('event-modal');

            // 检查成就
            checkAchievements();
        }

        // 获取大件图标
        function getBigItemIcon(itemName) {
            const icons = {
                '收音机': '📻', '手表': '⌚', '自行车': '🚲', '缝纫机': '🧵',
                '电视机': '📺', '洗衣机': '🧺', '电冰箱': '❄️', '录音机': '📼',
                '彩电': '📺', '空调': '❄️', '录像机': '📼', '摩托车': '🏍️'
            };
            return icons[itemName] || '📦';
        }

function openItemActions(itemIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;

    const g = gc();
    const year = GAME_STATE.game_info?.year || 1985;
    const children = GAME_STATE.family?.children || [];
    const hasChildren = children.length > 0;

    // 获取物品信息
    let itemName = '未知物品';
    let itemIcon = '📦';
    let itemDesc = '';

    if (typeof item === 'string') {
        itemName = item;
    } else if (item && typeof item === 'object') {
        itemName = item.name || item.item || item.title || '未知物品';
        itemIcon = isEmoji(item.icon) ? item.icon : '📦';
        itemDesc = item.description || item.desc || '';
    }

    // 估算卖价（黑市卖掉）
    const isFood = /糖|饼|果|肉|蛋|鱼|米|面|油|菜|奶/.test(itemName);
    const isValuable = /表|机|收音|书|药|布|绸|丝|金|银|玉/.test(itemName);
    let estimatedPrice = isValuable ? (year < 1980 ? 15 : 30) : (isFood ? (year < 1980 ? 3 : 8) : (year < 1980 ? 5 : 12));
    // 黑市买的东西原价卖
    if (item.purchase_price) estimatedPrice = Math.floor(item.purchase_price * 0.7);

    // 判断是否过期
    const isExpired = item.expired;
    const monthsOwned = item.acquired_month ? (() => {
        const curMonth = GAME_STATE.game_info?.month || 1;
        const curYear = GAME_STATE.game_info?.year || 1985;
        const acqMonth = item.acquired_month;
        const acqYear = item.acquired_year || curYear;
        return (curYear - acqYear) * 12 + (curMonth - acqMonth);
    })() : 0;

    let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">${itemIcon}</div>
            <div style="font-size:14px;font-weight:bold;margin-top:8px;">${itemName}</div>
            <div style="font-size:11px;color:#888;margin-top:4px;">${itemDesc}</div>
            ${isExpired ? '<div style="font-size:10px;color:var(--danger);margin-top:4px;">⚠️ 已变质</div>' : ''}
            ${isFood && monthsOwned >= 2 ? '<div style="font-size:10px;color:#c08030;margin-top:4px;">⏰ 快要过期了</div>' : ''}
        </div>
        
        <div style="display:flex;flex-direction:column;gap:8px;">
            ${!isExpired ? `<button class="btn secondary" onclick="useItem(${itemIdx})">
                🎯 自己使用
            </button>` : ''}
            <button class="btn secondary" onclick="giveItemTo(${itemIdx}, 'husband')">
                💝 送给${g.partnerPetName}
            </button>
            <button class="btn secondary" onclick="giveItemTo(${itemIdx}, 'neighbor')">
                🏘️ 送给邻居
            </button>
            <button class="btn secondary" onclick="giveItemTo(${itemIdx}, 'family')">
                👨‍👩‍👧 送给亲戚
            </button>
            ${hasChildren ? `<button class="btn secondary" onclick="giveItemToChild(${itemIdx})">
                👶 给孩子
            </button>` : ''}
            ${!isExpired && year < 2000 ? `<button class="btn secondary" onclick="sellItemAtBlackMarket(${itemIdx})">
                ${year < 1978 ? '🌑 拿去黑市卖' : (year < 1992 ? '💼 拿去倒卖' : '💰 拿去卖掉')}
                <span style="font-size:10px;color:#888;">（约${estimatedPrice}元）</span>
            </button>` : ''}
            <button class="btn secondary" onclick="customUseItem(${itemIdx})">
                ✏️ 自定义用途
            </button>
            <button class="btn secondary" style="color:var(--danger-color);" onclick="discardItem(${itemIdx})">
                🗑️ 扔掉
            </button>
        </div>
    `;

    document.getElementById('event-modal-title').textContent = '📦 物品操作';
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">取消</button>`;
    openModal('event-modal');
}
// ========================================
// 背包物品 → 黑市卖掉
// ========================================
async function sellItemAtBlackMarket(itemIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;
    closeModal('event-modal');

    const year = GAME_STATE.game_info?.year || 1985;
    const itemName = typeof item === 'string' ? item : (item.name || '物品');
    const isFood = /糖|饼|果|肉|蛋|鱼|米|面|油|菜|奶/.test(itemName);
    const isValuable = /表|机|收音|书|药|布|绸|丝|金|银|玉|照片/.test(itemName);
    const isExpired = item.expired;

    // 估价
    let basePrice;
    if (item.purchase_price) {
        basePrice = item.purchase_price;
    } else if (isValuable) {
        basePrice = year < 1980 ? 20 : (year < 1990 ? 40 : 80);
    } else if (isFood) {
        basePrice = year < 1980 ? 5 : (year < 1990 ? 10 : 20);
    } else {
        basePrice = year < 1980 ? 8 : (year < 1990 ? 15 : 30);
    }

    // 过期食物大幅贬值
    if (isExpired) basePrice = Math.max(1, Math.floor(basePrice * 0.2));

    // 黑市溢价/折扣（随机浮动）
    const multiplier = 0.5 + Math.random() * 0.8; // 0.5~1.3倍
    let sellPrice = Math.max(1, Math.floor(basePrice * multiplier));
            // 经商技能加成
        const bizSkill = (GAME_STATE.you?.skills || []).find(s => (s.name || '').includes('经商') || (s.name || '').includes('生意'));
        if (bizSkill) {
            sellPrice = Math.floor(sellPrice * (1 + bizSkill.level * 0.15));
        }


    // 困难时期食物溢价
    if (isFood && year >= 1959 && year <= 1962) {
        sellPrice = Math.floor(sellPrice * 2);
    }

    // 被抓风险（1978年前）
    let isCaught = false;
    if (year < 1978) {
        const riskRate = year >= 1966 ? 20 : 10;
        if (Math.random() * 100 < riskRate) {
            isCaught = true;
        }
    }

    if (isCaught) {
        // 被抓：物品没收 + 罚款
        const fine = Math.floor(Math.random() * 20) + 10;
        GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - fine);
        GAME_STATE.backpack.splice(itemIdx, 1);
        if (GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) - 3);
        }
        updateStatusBar();
        saveGameState();
        showSimpleModal('😰 被抓了！',
            `<div style="line-height:1.9;font-size:12px;">你拿着${itemName}去黑市想卖掉，结果被民兵逮了个正着。东西被没收不说，还罚了${fine}元。</div>
            <div style="margin-top:10px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">
                🚫 ${itemName}被没收<br>💰 罚款${fine}元<br>💔 感情-3
            </div>`
        );
    } else {
        // 成功卖出
        GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + sellPrice;
        GAME_STATE.backpack.splice(itemIdx, 1);
        updateStatusBar();
        saveGameState();
        showToast(`卖了${itemName}，得${sellPrice}元 ✓`, 'success');
    }

    renderPage('assets');
}

// ========================================
// 背包物品 → 给孩子
// ========================================
async function giveItemToChild(itemIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;
    const children = GAME_STATE.family?.children || [];
    if (children.length === 0) { showToast('还没有孩子呢'); return; }

    closeModal('event-modal');

    const itemName = typeof item === 'string' ? item : (item.name || '物品');

    // 选孩子
    if (children.length === 1) {
        doGiveToChild(itemIdx, 0);
    } else {
        let html = `<div style="font-size:11px;color:#888;margin-bottom:10px;">把「${itemName}」给哪个孩子？</div>`;
        children.forEach((child, idx) => {
            html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="closeModal('event-modal');doGiveToChild(${itemIdx},${idx})">
                ${child.gender === '女' ? '👧' : '👦'} ${child.name}（${child.age}）
            </button>`;
        });
        showSimpleModal('👶 给孩子', html, `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`);
    }
}

async function doGiveToChild(itemIdx, childIdx) {
    const item = GAME_STATE.backpack[itemIdx];
    if (!item) return;
    const child = GAME_STATE.family?.children?.[childIdx];
    if (!child) return;

    const itemName = typeof item === 'string' ? item : (item.name || '物品');
    const isFood = /糖|饼|果|肉|蛋|零食/.test(itemName);
    const isToy = /玩具|娃娃|弹珠|皮球|积木/.test(itemName);
    const isBook = /书|本|笔/.test(itemName);

    // 移除物品
    GAME_STATE.backpack.splice(itemIdx, 1);

    // 效果
    let moodBoost = 5;
    let childEffect = '';

    if (isFood) {
        moodBoost = 8;
        childEffect = '开心地吃了起来';
    } else if (isToy) {
        moodBoost = 12;
        childEffect = '高兴得不得了';
    } else if (isBook) {
        moodBoost = 6;
        childEffect = '认真地翻了起来';
        // 可能提升智力
        if (!child.intelligence) child.intelligence = 50;
        child.intelligence = Math.min(100, child.intelligence + 2);
    } else {
        childEffect = '收下了';
    }

    GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 3);

    // 亲子关系提升
    if (!child.relationship_with_player) child.relationship_with_player = 50;
    child.relationship_with_player = Math.min(100, child.relationship_with_player + 5);

    updateStatusBar();
    saveGameState();
    showToast(`给了${child.name}${itemName}，${child.name}${childEffect}！亲密+5`, 'success');
    renderPage('assets');
}

async function useItem(itemIdx) {
            const item = GAME_STATE.backpack[itemIdx];
            if (!item) return;
            closeModal('event-modal');

            const itemName = item.name.toLowerCase();
            let effectType = 'other', moodChange = 0, charmChange = 0, healthEffect = false;

            if (itemName.includes('糖') || itemName.includes('饼') || itemName.includes('果') || itemName.includes('肉')) {
                effectType = 'food'; moodChange = Math.floor(Math.random() * 10) + 5;
            } else if (itemName.includes('膏') || itemName.includes('粉') || itemName.includes('口红')) {
                effectType = 'cosmetic'; charmChange = Math.floor(Math.random() * 5) + 3; moodChange = Math.floor(Math.random() * 5) + 2;
            } else if (itemName.includes('药') || itemName.includes('丸')) {
                effectType = 'medicine'; healthEffect = true; moodChange = 3;
            } else {
                moodChange = Math.floor(Math.random() * 5) + 1;
            }

            if (moodChange) GAME_STATE.you.mood_value = Math.max(0, Math.min(100, (GAME_STATE.you.mood_value || 50) + moodChange));
            if (charmChange) GAME_STATE.you.charm = Math.max(0, Math.min(100, (GAME_STATE.you.charm || 50) + charmChange));
            if (healthEffect && GAME_STATE.you.health_detail?.diseases?.length > 0 && Math.random() < 0.5) {
                GAME_STATE.you.health_detail.diseases.pop();
                if (GAME_STATE.you.health_detail.diseases.length === 0) GAME_STATE.you.health = '健康';
            }

            GAME_STATE.backpack.splice(itemIdx, 1);

            let effects = '';
           if (moodChange > 0) effects += '心情+' + moodChange;
           if (charmChange > 0) effects += (effects ? '，' : '') + '魅力+' + charmChange;
           if (healthEffect) effects += (effects ? '，' : '') + '有助健康';

           const prompt = buildPrompt('event', {
               type: 'use_item',
               extra: { item, effectType, effects }
           });

            const result = await callAISimple(prompt, '使用物品中...');

            if (result) {
                saveGameState();
                let extra = '<div style="margin-top:10px;font-size:11px;">';
                if (moodChange > 0) extra += `<div style="color:var(--success);">😊 心情 +${moodChange}</div>`;
                if (charmChange > 0) extra += `<div style="color:var(--title);">✨ 魅力 +${charmChange}</div>`;
                if (healthEffect) extra += `<div style="color:#6a9a6a;">💊 有助于健康</div>`;
                extra += '</div>';
                showEventModal(result.title, result.content + extra, null, null, null, null, result.your_feeling);
            }
        }

async function giveItemTo(itemIdx, target) {
            const item = GAME_STATE.backpack[itemIdx];
            if (!item) return;
            closeModal('event-modal');
            if (!useActionPoint(1)) return;

            const g = gc();
            const targetNames = { 'husband': g.partnerPetName, 'neighbor': '邻居', 'family': '亲戚' };
            GAME_STATE.backpack.splice(itemIdx, 1);

            const prompt = buildPrompt('event', {
                type: 'gift',
                extra: { item, target }
            });

            const result = await callAISimple(prompt, `送${item.name}给${targetNames[target]}...`);

            if (result) {
                if (target === 'husband' && result.favor_change) GAME_STATE.relationship.love_value = Math.max(0, Math.min(100, (GAME_STATE.relationship.love_value || 50) + result.favor_change));
                else if (target === 'neighbor' && GAME_STATE.neighbors?.length > 0) {
                    const idx = Math.floor(Math.random() * GAME_STATE.neighbors.length);
                    GAME_STATE.neighbors[idx].favorability = Math.max(0, Math.min(100, (GAME_STATE.neighbors[idx].favorability || 50) + (result.favor_change || 5)));
                } else if (target === 'family' && GAME_STATE.family?.parents) {
                    GAME_STATE.family.parents.relationship = Math.max(0, Math.min(100, (GAME_STATE.family.parents.relationship || 50) + (result.favor_change || 5)));
                }
                saveGameState();
                updateStatusBar();

                let extraInfo = result.reaction ? `<div style="margin-top:10px;padding:8px;background:#fff8f0;border-radius:8px;font-size:11px;color:#c08030;">💬 ${result.reaction}</div>` : '';
                showEventModal(result.title, result.content + extraInfo, result.favor_change, null, null, null, result.your_feeling);
            } else {
                GAME_STATE.backpack.splice(itemIdx, 0, item);
                ACTION_POINTS = Math.min(ACTION_POINTS + 1, GAME_CONFIG.MAX_ACTION_POINTS);
                updateStatusBar();
                saveGameState();
            }
        }
function discardItem(itemIdx) {
        const item = GAME_STATE.backpack[itemIdx];
        if (!item) return;

        if (confirm(`确定要扔掉"${item.name}"吗？这个操作无法撤销！`)) {
            GAME_STATE.backpack.splice(itemIdx, 1);
            saveGameState();
            closeModal('event-modal');
            renderPage('assets');
            showToast(`扔掉了${item.name}`);
        }
    }
async function customUseItem(itemIdx) {
        const item = GAME_STATE.backpack[itemIdx];
        if (!item) return;

        closeModal('event-modal');

        const itemName = typeof item === 'string' ? item : (item.name || '物品');
        const input = prompt(`你想用「${itemName}」做什么？\n\n例如：拿去卖钱、改成别的东西、送给特定的人...`);

        if (!input || input.trim() === '') {
            openItemActions(itemIdx);
            return;
        }

        if (!useActionPoint(1)) {
            openItemActions(itemIdx);
            return;
        }

        // 从背包移除
        GAME_STATE.backpack.splice(itemIdx, 1);

        const prompt_text = `玩家想用物品「${itemName}」做这件事："${input}"。
生成结果剧情（60-80字），第二人称视角。

返回JSON：{
    "title": "标题",
    "content": "剧情",
    "success": true/false,
    "result": "结果描述",
    "money_change": 获得/花费的钱（可正可负可0）,
    "item_got": {"name":"获得的新物品","icon":"emoji"} 或 null,
    "your_feeling": "感受"
}`;

        const result = await callAISimple(prompt_text, `用${itemName}...`);

        if (result) {
            // 应用效果
            if (result.money_change) {
                GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + result.money_change);
            }
            if (result.item_got && result.item_got.name) {
                GAME_STATE.backpack.push(result.item_got);
            }

            saveGameState();
            updateStatusBar();

            let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

            if (result.result) {
                content += `<div style="margin-top:10px;padding:8px;background:#f8f8f8;border-radius:8px;font-size:11px;">✨ ${result.result}</div>`;
            }

            let changes = [];
            if (result.money_change > 0) changes.push(`💰 +${result.money_change}元`);
            if (result.money_change < 0) changes.push(`💰 ${result.money_change}元`);
            if (result.item_got?.name) changes.push(`🎁 获得：${result.item_got.name}`);

            if (changes.length > 0) {
                content += `<div style="margin-top:8px;font-size:11px;color:#888;">${changes.join(' · ')}</div>`;
            }

            if (result.your_feeling) {
                content += `<div style="margin-top:8px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;
            }

            showSimpleModal(result.title || `用${itemName}`, content);
        } else {
            // AI失败，放回物品
            GAME_STATE.backpack.splice(itemIdx, 0, item);
            ACTION_POINTS += 1;
            updateStatusBar();
        }
    }
function openWardrobeModal() {
        const wardrobe = GAME_STATE.wardrobe || [];
        const currentOutfit = GAME_STATE.you?.current_outfit || null;
        const charm = GAME_STATE.you?.charm || 50;

        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">${currentOutfit?.icon || '👩'}</div>
            <div style="font-size:12px;color:var(--title-color);margin-top:4px;">
                当前：${currentOutfit?.name || '普通衣服'}
            </div>
            <div style="font-size:11px;color:#888;">✨ 魅力值：${charm}</div>
        </div>
    `;

        if (wardrobe.length === 0) {
            html += `
            <div style="text-align:center;padding:20px;color:#ccc;">
                衣柜空空的<br>
                <span style="font-size:10px;">去买点衣服或者自己做吧</span>
            </div>
        `;
        } else {
            html += `<div style="display:flex;flex-direction:column;gap:8px;">`;
            wardrobe.forEach((item, idx) => {
                const isWearing = currentOutfit?.name === item.name;
                html += `
                <div style="display:flex;align-items:center;padding:10px;background:${isWearing ? '#fff0f5' : 'white'};border:1.5px solid ${isWearing ? 'var(--highlight-color)' : 'var(--border-color)'};border-radius:8px;">
                    <span style="font-size:24px;margin-right:10px;">${item.icon}</span>
                    <div style="flex:1;">
                        <div style="font-size:12px;font-weight:bold;">${item.name}</div>
                        <div style="font-size:10px;color:#888;">✨ +${item.charm}魅力 · ${item.type}</div>
                    </div>
                    ${isWearing ? `
                        <span style="font-size:10px;color:var(--highlight-color);">穿着中</span>
                    ` : `
                        <button class="btn small secondary" onclick="wearClothing(${idx})">换上</button>
                    `}
                </div>
            `;
            });
            html += `</div>`;
        }

        html += `
        <div style="margin-top:15px;display:flex;gap:8px;">
            <button class="btn secondary" style="flex:1;" onclick="closeModal('event-modal');openShop('clothing')">🛒 买衣服</button>
            <button class="btn secondary" style="flex:1;" onclick="closeModal('event-modal');openMakeClothingModal()">🧵 做衣服</button>
        </div>
    `;

        document.getElementById('event-modal-title').textContent = '👗 我的衣柜';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">关闭</button>
    `;
        openModal('event-modal');
    }
function wearClothing(idx) {
        const wardrobe = GAME_STATE.wardrobe || [];
        const item = wardrobe[idx];
        if (!item) return;

        // 脱下旧衣服的魅力
        if (GAME_STATE.you.current_outfit) {
            GAME_STATE.you.charm = (GAME_STATE.you.charm || 50) - (GAME_STATE.you.current_outfit.charm || 0);
        }

        // 穿上新衣服
        GAME_STATE.you.current_outfit = item;
        GAME_STATE.you.charm = (GAME_STATE.you.charm || 50) + (item.charm || 0);

        saveGameState();
        showToast(`换上了${item.name}，魅力+${item.charm}`);
        openWardrobeModal(); // 刷新显示
    }
function buyClothing(idx) {
        const clothes = getOptions('clothing');
        const item = clothes[idx];
        if (!item) return;

        const savings = GAME_STATE.game_info?.savings || 0;
        const tickets = GAME_STATE.game_info?.ticket_inventory || {};

        if (savings < item.price) {
            showToast('钱不够！');
            return;
        }

        if (item.needTicket && (!tickets['布票'] || tickets['布票'] < 2)) {
            showToast('布票不够！');
            return;
        }

        // 扣钱
        GAME_STATE.game_info.savings -= item.price;

        // 扣布票
        if (item.needTicket) {
            GAME_STATE.game_info.ticket_inventory['布票'] -= 2;
        }

        // 加入衣柜
        if (!GAME_STATE.wardrobe) GAME_STATE.wardrobe = [];
        GAME_STATE.wardrobe.push({
            name: item.name,
            icon: item.icon,
            charm: item.charm,
            type: item.type
        });

        // 记录账本
        if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
        if (!GAME_STATE.ledger.expense) GAME_STATE.ledger.expense = [];
        GAME_STATE.ledger.expense.push({ item: `买${item.name}`, amount: item.price });

        updateStatusBar();
        saveGameState();

        showToast(`买到了${item.name}！`);
        openShop('clothing'); // 刷新
    }
function openMakeClothingModal() {
            const noTicketRegions = ['香港', '澳门', '台湾'];
            const locationCity = GAME_STATE.game_info?.location?.city || '';
            const regionNeedsTicket = !noTicketRegions.some(r => locationCity.includes(r));

            const savings = GAME_STATE.game_info?.savings || 0;
            const skills = GAME_STATE.you?.skills || [];
            // 🆕 模糊匹配裁缝技能
            const tailorLevel = skills.find(s => isTailorSkill(s.name))?.level || 0;
            const tickets = GAME_STATE.game_info?.ticket_inventory || {};
            const year = GAME_STATE.game_info?.year || 1985;

            if (tailorLevel < 1) {
                document.getElementById('event-modal-title').textContent = '🧵 做衣服';
                document.getElementById('event-modal-body').innerHTML = `
        <div style="text-align:center;padding:20px;">
            <div style="font-size:40px;margin-bottom:10px;">🧵</div>
            <div style="font-size:12px;color:#666;">你还不会裁缝</div>
            <div style="font-size:11px;color:#888;margin-top:8px;">先去学习裁缝技能吧</div>
        </div>
    `;
                document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn secondary" onclick="closeModal('event-modal')">知道了</button>
        <button class="btn" onclick="closeModal('event-modal');openLearnModal()">去学习</button>
    `;
                openModal('event-modal');
                return;
            }

            // 🆕 修复：给AI生成的衣服补充 canMake 等字段，没有衣服数据就用默认列表
            let clothes = getOptions('clothing').map(c => ({
                ...c,
                canMake: true,
                makePrice: c.makePrice || Math.floor((c.price || 10) * 0.4),
                makeDiscount: c.makeDiscount || Math.max(0.5, 1 - tailorLevel * 0.05)
            }));
            if (clothes.length === 0) {
                clothes = getDefaultMakeableClothing(year, tailorLevel);
            }

            let html = `
    <div style="font-size:11px;color:#888;margin-bottom:12px;text-align:center;">
        裁缝等级：Lv${tailorLevel} · 自己做更省钱
    </div>
`;

            if (clothes.length === 0) {
                html += `<div style="text-align:center;padding:20px;color:#ccc;">没有可以做的衣服</div>`;
            } else {
                clothes.forEach((item, idx) => {
                    const actualPrice = Math.floor(item.makePrice * item.makeDiscount);
                    const canAfford = savings >= actualPrice;
                    const hasTicket = !item.needTicket || !regionNeedsTicket || (tickets['布票'] && tickets['布票'] >= 1);
                    const canMake = canAfford && hasTicket;

                    html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:white;border:1px solid var(--border-color);border-radius:8px;margin-bottom:6px;${!canMake ? 'opacity:0.6;' : ''}">
                <div style="display:flex;align-items:center;gap:8px;">
                    <span style="font-size:22px;">${item.icon || '👕'}</span>
                    <div>
                        <div style="font-size:12px;font-weight:bold;">${item.name}</div>
                        <div style="font-size:10px;color:#888;">✨ +${item.charm || 0}魅力</div>
                        ${item.needTicket && regionNeedsTicket ? `<div style="font-size:9px;color:#c08030;">需布票1张</div>` : ''}
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:12px;font-weight:bold;color:${canAfford ? 'var(--success-color)' : 'var(--danger-color)'};">
                        ${actualPrice}元
                        ${item.makeDiscount < 1 ? `<span style="font-size:9px;text-decoration:line-through;color:#999;">${item.makePrice}</span>` : ''}
                    </div>
                    <div style="font-size:9px;color:#888;">省${(item.price || 0) - actualPrice}元</div>
                    ${canMake ? `
                        <button class="btn small" onclick="makeClothingFromList(${idx})">做</button>
                    ` : ''}
                </div>
            </div>
        `;
                });
            }

            document.getElementById('event-modal-title').textContent = '🧵 做衣服';
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = `
    <button class="btn secondary" onclick="closeModal('event-modal')">不做了</button>
`;
            openModal('event-modal');
        }
 async function makeClothingFromList(idx) {
        const skills = GAME_STATE.you?.skills || [];
        const tailorLevel = skills.find(s => isTailorSkill(s.name))?.level || 0;

        const year = GAME_STATE.game_info?.year || 1985;

        let clothes = getOptions('clothing').map(c => ({
            ...c,
            canMake: true,
            makePrice: c.makePrice || Math.floor((c.price || 10) * 0.4),
            makeDiscount: c.makeDiscount || Math.max(0.5, 1 - tailorLevel * 0.05)
        }));
        if (clothes.length === 0) {
            clothes = getDefaultMakeableClothing(year, tailorLevel);
        }

        const item = clothes[idx];
        if (!item) return;

        const actualPrice = Math.floor(item.makePrice * item.makeDiscount);
        if ((GAME_STATE.game_info?.savings || 0) < actualPrice) { showToast('布料钱不够！'); return; }
        if (!useActionPoint(1)) return;

        closeModal('event-modal');

        GAME_STATE.game_info.savings -= actualPrice;

        const noTicketRegions = ['香港', '澳门', '台湾'];
        const locationCity = GAME_STATE.game_info?.location?.city || '';
        const regionNeedsTicket = !noTicketRegions.some(r => locationCity.includes(r));

        if (item.needTicket && regionNeedsTicket && GAME_STATE.game_info?.ticket_inventory?.['布票']) {
            GAME_STATE.game_info.ticket_inventory['布票'] -= 1;
        }

        if (!GAME_STATE.wardrobe) GAME_STATE.wardrobe = [];
        GAME_STATE.wardrobe.push({
            name: item.name,
            icon: item.icon || '👕',
            charm: item.charm || 0,
            type: item.type || '日常',
            homemade: true
        });

        if (Math.random() < 0.3) addSkill('裁缝', '做衣服');

        updateStatusBar();
        saveGameState();
        showToast(`做好了${item.name}！省了${(item.price || 0) - actualPrice}元`);
    }
async function makeClothing(idx) {
            const clothes = getOptions('clothing').filter(c => c.canMake);
            const item = clothes[idx];
            if (!item) return;

            const actualPrice = Math.floor(item.makePrice * item.makeDiscount);
            if ((GAME_STATE.game_info?.savings || 0) < actualPrice) { showToast('布料钱不够！'); return; }
            if (!useActionPoint(1)) return;

            closeModal('event-modal');

            GAME_STATE.game_info.savings -= actualPrice;
            const noTicketRegions = ['香港', '澳门', '台湾'];
         const locationCity = GAME_STATE.game_info?.location?.city || '';
         const regionNeedsTicket = !noTicketRegions.some(r => locationCity.includes(r));

         if (item.needTicket && regionNeedsTicket && GAME_STATE.game_info?.ticket_inventory?.['布票']) {
             GAME_STATE.game_info.ticket_inventory['布票'] -= 1;
         }


            if (!GAME_STATE.wardrobe) GAME_STATE.wardrobe = [];
            GAME_STATE.wardrobe.push({ name: item.name, icon: item.icon, charm: item.charm, type: item.type, homemade: true });

            if (Math.random() < 0.3) addSkill('裁缝', '做衣服');

            updateStatusBar();
            saveGameState();
            showToast(`做好了${item.name}！省了${item.price - actualPrice}元`);
        }
        function getDefaultMakeableClothing(year, tailorLevel) {
        const base = [
            { name: '粗布衣裳', icon: '👕', price: 8, charm: 2, type: '日常', makePrice: 3, makeDiscount: 1, canMake: true, needTicket: year < 1985 },
            { name: '碎花布衫', icon: '👚', price: 12, charm: 5, type: '日常', makePrice: 5, makeDiscount: 1, canMake: true, needTicket: year < 1985 },
        ];

        if (tailorLevel >= 3) {
            base.push(
                { name: '的确良衬衫', icon: '👔', price: 20, charm: 8, type: '时髦', makePrice: 8, makeDiscount: 0.9, canMake: true, needTicket: year < 1985 }
            );
        }

        if (tailorLevel >= 5) {
            base.push(
                { name: '呢子大衣', icon: '🧥', price: 50, charm: 12, type: '正装', makePrice: 20, makeDiscount: 0.8, canMake: true, needTicket: year < 1985 },
                { name: '旗袍', icon: '👗', price: 40, charm: 15, type: '时髦', makePrice: 15, makeDiscount: 0.8, canMake: true, needTicket: year < 1985 }
            );
        }

        if (tailorLevel >= 8) {
            base.push(
                { name: '精工绣花裙', icon: '💃', price: 80, charm: 20, type: '时髦', makePrice: 30, makeDiscount: 0.7, canMake: true }
            );
        }

        return base;
    }
     
async function openSideJobModal() {
                    if (ACTION_POINTS < 1) {
                        showToast('行动力不足！');
                        return;
                    }

                    // 如果已有缓存且不为空，直接显示
                    if (GAME_STATE.random_sidejobs && GAME_STATE.random_sidejobs.length > 0) {
                        showSideJobOptions();
                        return;
                    }

                    // 调AI生成副业选项
                    const year = GAME_STATE.game_info?.year || 1985;
                    const loc = GAME_STATE.game_info?.location || {};
                    const locationType = loc.type || '城市';
                    const isRural = locationType === '农村' || locationType === '乡镇';
                    const cityName = `${loc.province || ''}${loc.city || ''}${loc.district || ''}`;
                    const skills = GAME_STATE.you?.skills || [];
                    const skillNames = skills.map(s => s.name || s).join('、') || '无';

                    const prompt = `生成${year}年${cityName}（${locationType}）能做的副业（4-6个）。

玩家技能：${skillNames}
地点特色：要结合${loc.city || '当地'}的地方特色

要求：
1. 符合年代：${year < 1978 ? '要小心，可能被当成投机倒把' : year < 1990 ? '改革开放了，可以做点小生意' : '市场经济，选择很多'}
2. 符合地点：${isRural ? '农村特色，比如采山货、赶集卖东西' : '城市特色，比如摆摊、跑腿、手工活'}
3. 收入要合理：${year < 1980 ? '5-30元' : year < 1990 ? '10-50元' : '20-200元'}

返回JSON：{"random_sidejobs":[
    {"id":"标识","name":"副业名","icon":"emoji","income":"收入范围如10-30元","risk":"低/中/高","desc":"描述"}
]}`;

                    const result = await callAISimple(prompt, '🔍 看看能干点啥...');

                    if (result && result.random_sidejobs) {
                        GAME_STATE.random_sidejobs = result.random_sidejobs;
                        saveGameState();
                        showSideJobOptions();
                    } else {
                        // AI失败，用默认选项
                        GAME_STATE.random_sidejobs = getDefaultSideJobs();
                        showSideJobOptions();
                    }
                }

                // 显示副业选项
                function showSideJobOptions() {
                    const jobs = GAME_STATE.random_sidejobs || [];
                    const year = GAME_STATE.game_info?.year || 1985;
                    const locationCity = GAME_STATE.game_info?.location?.city || '';
                    const isHKMTW = ['香港', '澳门', '台湾'].some(r => locationCity.includes(r));

                    let html = `<div style="font-size:11px;color:#888;margin-bottom:12px;text-align:center;">选一个副业干干</div>`;

                    jobs.forEach((job, idx) => {
                        const riskColor = { '高': '#a05050', '中': '#c08030', '低': '#4a7c4a' }[job.risk] || '#888';
                        const showRiskWarning = job.risk === '高' && year < 1978 && !isHKMTW;

                        html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:white;border:1.5px solid var(--border);border-radius:10px;margin-bottom:8px;cursor:pointer;" onclick="selectSideJob(${idx})">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${job.icon || '💼'}</span>
                        <span style="font-weight:bold;color:var(--text);">${job.name}</span>
                        <span style="font-size:9px;padding:1px 4px;border-radius:4px;background:#f8f8f8;color:${riskColor};">${job.risk}风险</span>
                    </div>
                    ${job.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${job.desc}</div>` : ''}
                    ${showRiskWarning ? `<div style="font-size:9px;color:#a05050;margin-top:2px;">⚠️ 小心被抓</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:12px;font-weight:bold;color:var(--success);">${job.income || '?元'}</div>
                    <div style="font-size:10px;color:var(--accent);">去干 →</div>
                </div>
            </div>
        `;
                    });

                    document.getElementById('event-modal-title').innerHTML = `💼 接私活 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_sidejobs=[];openSideJobModal();" title="换一批">🔄</span>`;
                    document.getElementById('event-modal-body').innerHTML = html;
                    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
                    openModal('event-modal');
                }

                // 默认副业选项
                function getDefaultSideJobs() {
                    const year = GAME_STATE.game_info?.year || 1985;
                    const locationType = GAME_STATE.game_info?.location?.type || '城市';
                    const isRural = locationType === '农村' || locationType === '乡镇';

                    if (isRural) {
                        return [
                            { id: 'gather', name: '采山货', icon: '🍄', income: '5-15元', risk: '低', desc: '上山采蘑菇、挖野菜' },
                            { id: 'handcraft', name: '编筐子', icon: '🧺', income: '3-10元', risk: '低', desc: '编竹筐柳条筐拿去卖' },
                            { id: 'market', name: '赶集卖货', icon: '🛒', income: '10-30元', risk: '中', desc: '把家里的东西拿去集上卖' }
                        ];
                    } else {
                        return [
                            { id: 'tailor', name: '帮人做衣服', icon: '🧵', income: '5-20元', risk: '低', desc: '接点裁缝活' },
                            { id: 'stall', name: '摆地摊', icon: '🛍️', income: '10-40元', risk: '中', desc: '卖点小东西' },
                            { id: 'errands', name: '跑腿代买', icon: '🏃', income: '5-15元', risk: '低', desc: '帮人跑腿办事' }
                        ];
                    }
                }

                async function selectSideJob(jobIdx) {
                        const jobs = GAME_STATE.random_sidejobs || [];
                        const job = jobs[jobIdx];
                        if (!job) return;

                        closeModal('event-modal');

                        if (!useActionPoint(1)) return;

                        const year = GAME_STATE.game_info?.year || 1985;
                        const locationCity = GAME_STATE.game_info?.location?.city || '';
                        const isHKMTW = ['香港', '澳门', '台湾'].some(r => locationCity.includes(r));

                        // 解析收入范围
                        let minIncome = 5, maxIncome = 20;
                        const incomeMatch = (job.income || '').match(/(\d+)-(\d+)/);
                        if (incomeMatch) {
                            minIncome = parseInt(incomeMatch[1]);
                            maxIncome = parseInt(incomeMatch[2]);
                        }

                        // 🆕 修复：技能加成（原来有语法错误）
                        const skills = GAME_STATE.you?.skills || [];
                        let skillBonus = 1.0;
                        const jobNameLower = (job.name || '').toLowerCase();

                        // 裁缝技能加成
                        if (jobNameLower.includes('衣') || jobNameLower.includes('裁') || jobNameLower.includes('缝')) {
                            const tailorSkill = skills.find(s => isTailorSkill(s.name));
                            if (tailorSkill) {
                                skillBonus += (tailorSkill.level || 1) * 0.15;
                            }
                        }

                        // 厨艺技能加成
                        if (jobNameLower.includes('做饭') || jobNameLower.includes('厨') || jobNameLower.includes('吃')) {
                            const cookSkill = skills.find(s => s.name === '厨艺' || (s.name && s.name.includes('厨')));
                            if (cookSkill) {
                                skillBonus += (cookSkill.level || 1) * 0.15;
                            }
                        }

                        // 编织技能加成
                        if (jobNameLower.includes('编') || jobNameLower.includes('织') || jobNameLower.includes('毛衣')) {
                            const knitSkill = skills.find(s => s.name && s.name.includes('编织'));
                            if (knitSkill) {
                                skillBonus += (knitSkill.level || 1) * 0.15;
                            }
                        }

                        // 计算收入
                        let earnedMoney = Math.floor((Math.random() * (maxIncome - minIncome + 1) + minIncome) * skillBonus);

                        // 被抓判定（港澳台不会被抓）
                        let isCaught = false;
                        if (year < 1978 && !isHKMTW) {
                            const riskRate = { '高': 0.3, '中': 0.15, '低': 0.05 }[job.risk] || 0.15;
                            if (Math.random() < riskRate) {
                                isCaught = true;
                                earnedMoney = -Math.floor(Math.random() * 30 + 20);
                            }
                        }

                        // 更新存款
                        GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) + earnedMoney);

                        // 调AI生成剧情
                        const prompt = `玩家做副业"${job.name}"。年份：${year}年，风险：${job.risk}。
结果：${isCaught ? '被抓了，罚款' + Math.abs(earnedMoney) + '元' : '顺利完成，赚了' + earnedMoney + '元'}。
生成副业剧情（80-100字），第二人称视角。
返回JSON：{"title":"${job.name}","content":"剧情...","skill_gained":"学到的技能或null","your_feeling":"感受"}`;

                        const result = await callAISimple(prompt, `${job.icon} 干活中...`);

                        if (result) {
                            if (result.skill_gained) addSkill(result.skill_gained, job.name);
                            updateStatusBar();
                            saveGameState();

                            const extraInfo = isCaught
                                ? `<div style="margin-top:10px;padding:8px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">⚠️ 被抓了！罚款 ${Math.abs(earnedMoney)} 元</div>`
                                : `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">💰 赚了 ${earnedMoney} 元</div>`;

                            const hideAmount = Math.floor(earnedMoney / 3);
                            const footerHtml = !isCaught && earnedMoney > 3 ? `
<button class="btn secondary" onclick="hidePartAsSavings(${hideAmount});closeModal('event-modal');">🤫 藏${hideAmount}元</button>
<button class="btn" onclick="closeModal('event-modal')">👍 好的</button>
` : `<button class="btn" onclick="closeModal('event-modal')">好的</button>`;

                            showSimpleModal(result.title || job.name,
                                `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>${extraInfo}`,
                                footerHtml
                            );
                        } else {
                            // AI失败，退还
                            ACTION_POINTS += 1;
                            GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - earnedMoney);
                            updateStatusBar();
                        }
                    }
function openJobModal() {
        if (!GAME_STATE.random_job_opportunities || GAME_STATE.random_job_opportunities.length === 0) {
            generateAndOpen('job', openJobModal);
            return;
        }

        const you = GAME_STATE.you || {};
        const currentJob = you.job || '无业';
        const currentSalary = you.salary || 0;
        const workYears = you.work_years || 0;
        const jobLevel = you.job_level || 1;
        const jobs = getOptions('job');
        const savings = GAME_STATE.game_info?.savings || 0;

        // 判断是否可以升职
        const hasJob = currentJob && !currentJob.includes('无业') && !currentJob.includes('家庭主妇') && !currentJob.includes('下岗');
        const canApplyPromotion = hasJob && workYears >= 3 && jobLevel < 8;

        let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">当前工作</div>
            <div style="font-size:13px;font-weight:bold;color:var(--title);margin-top:4px;">
                💼 ${currentJob} · ${currentSalary}元/月
            </div>
            ${hasJob ? `
                <div style="font-size:10px;color:#888;margin-top:4px;">
                    📊 等级：${jobLevel}级 · 工龄：${workYears}年
                </div>
            ` : ''}
        </div>
        
        <!-- 升职按钮 -->
        ${hasJob ? `
        <div style="margin-bottom:12px;">
            <button class="btn ${canApplyPromotion ? '' : 'secondary'}" 
                    style="width:100%;${!canApplyPromotion ? 'opacity:0.6;' : ''}" 
                    onclick="closeModal('event-modal');applyPromotion()"
                    ${!canApplyPromotion ? 'disabled' : ''}>
                📈 申请晋升
                ${workYears < 3 ? `<span style="font-size:10px;color:#999;">（需工龄满3年，当前${workYears}年）</span>` :
                    jobLevel >= 8 ? `<span style="font-size:10px;color:#999;">（已是最高级）</span>` :
                        `<span style="font-size:10px;">（${jobLevel}级 → ${jobLevel + 1}级）</span>`}
            </button>
        </div>
        ` : ''}
    `;

        if (jobs.length === 0) {

                html += `<div style="text-align:center;padding:20px;color:#ccc;"><div style="font-size:24px;margin-bottom:8px;">🔍</div><div style="font-size:11px;">暂时没有合适的工作机会</div></div>`;
            } else {
                html += `<div style="font-size:11px;color:#888;margin-bottom:10px;">可选工作机会</div>`;
                jobs.forEach((job, idx) => {
                    const salaryUp = (job.salary || 0) > currentSalary;
                    html += `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:white;border:1.5px solid var(--border);border-radius:10px;margin-bottom:8px;">
                    <div style="flex:1;">
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="font-size:20px;">${job.icon || '💼'}</span>
                            <span style="font-weight:bold;color:var(--text);">${job.name}</span>
                            ${salaryUp ? '<span style="font-size:9px;background:#e8f5e8;color:#4a7c4a;padding:1px 4px;border-radius:4px;">涨薪</span>' : ''}
                        </div>
                        ${job.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${job.desc}</div>` : ''}
                        ${job.entry_method ? `<div style="font-size:9px;color:#6080a0;margin-top:2px;">📋 ${job.entry_method}</div>` : ''}
                        ${job.requirement ? `<div style="font-size:9px;color:#c08030;margin-top:2px;">⚠️ ${job.requirement}</div>` : ''}
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:12px;font-weight:bold;color:var(--success);">${job.salary || '?'}元/月</div>
                        <button class="btn small" style="margin-top:4px;" onclick="applyJob(${idx})">应聘</button>
                    </div>
                </div>
            `;
                });
            }

            document.getElementById('event-modal-title').innerHTML = '💼 找工作 / 换工作 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_job_opportunities=[];openJobModal();" title="刷新机会">🔄</span>';
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
            openModal('event-modal');
        }

async function applyJob(jobIdx) {
            const jobs = GAME_STATE.random_job_opportunities || [];
            const job = jobs[jobIdx];
            if (!job) return;
            if (!useActionPoint(1)) return;

            closeModal('event-modal');

            const skills = GAME_STATE.you?.skills || [];
            let successRate = 50;

         // 子女顶替特殊判定
         if (job.entry_method && job.entry_method.includes('子女顶替')) {
             // 检查父母是否有相关工作
             const fatherJob = GAME_STATE.family?.parents?.father?.job || '';
             const motherJob = GAME_STATE.family?.parents?.mother?.job || '';
             const hasParentConnection = fatherJob.includes(job.name.substring(0, 2)) || motherJob.includes(job.name.substring(0, 2));

             if (hasParentConnection) {
                 successRate += 40; // 有关系成功率高
             } else {
                 successRate -= 30; // 没关系很难
             }
         }

         // 毕业分配成功率高
         if (job.entry_method && job.entry_method.includes('毕业分配')) {
             const year = GAME_STATE.game_info?.year || 1985;
             if (year >= 1952 && year <= 1996) {
                 successRate += 30;
             }
         }

            if (job.requirement) {
                const hasSkill = skills.some(s => job.requirement.includes(s.name));
                if (hasSkill) successRate += 30;
            }
            successRate += Math.min((GAME_STATE.you?.work_years || 0) * 3, 20);
                    // 技能匹配加成
        const playerSkills = skills.map(s => s.name || '');
        const jobNameLower = (job.name || '').toLowerCase();
        let skillBonus = 0;
        playerSkills.forEach(skillName => {
            if (!skillName) return;
            const sn = skillName.toLowerCase();
            if (jobNameLower.includes('修') && sn.includes('修理')) skillBonus += 15;
            if (jobNameLower.includes('厨') && sn.includes('厨艺')) skillBonus += 15;
            if ((jobNameLower.includes('裁') || jobNameLower.includes('缝')) && (sn.includes('裁缝') || sn.includes('针线'))) skillBonus += 15;
            if ((jobNameLower.includes('教') || jobNameLower.includes('老师')) && sn.includes('技术')) skillBonus += 10;
            if (jobNameLower.includes('会计') && sn.includes('经商')) skillBonus += 15;
            if ((jobNameLower.includes('管') || jobNameLower.includes('主任')) && sn.includes('管理')) skillBonus += 15;
            if (jobNameLower.includes('医') && sn.includes('草药')) skillBonus += 10;
            if (jobNameLower.includes('画') && sn.includes('绘画')) skillBonus += 15;
            // 通用：每个技能+2%
            skillBonus += 2;
        });
        successRate += Math.min(skillBonus, 40); // 最多加40%


            const isSuccess = Math.random() * 100 < successRate;

            const prompt = buildPrompt('event', {
             type: 'job_change',
             extra: { isSuccess, newJob: job }
         });

            const result = await callAISimple(prompt, '面试中...');

            if (result) {
                if (isSuccess) {
    GAME_STATE.you.previous_job = GAME_STATE.you.job;
    GAME_STATE.you.job = job.name;
    GAME_STATE.you.salary = parseInt(job.salary) || 0;  // 确保是数字
    GAME_STATE.you.work_years = 0;
    GAME_STATE.you.job_level = 1;  // 新工作从1级开始
}

                saveGameState();
                updateStatusBar();

                let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
                if (result.interviewer_words) content += `<div style="margin-top:10px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;">👔 "${result.interviewer_words}"</div>`;
                if (isSuccess) content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">🎉 新工作：${job.name}<br>💰 月薪：${job.salary}元</div>`;

                showSimpleModal(result.title || (isSuccess ? '🎉 应聘成功' : '😔 应聘失败'), content);
            } else {
                ACTION_POINTS += 1;
                updateStatusBar();
            }
        }
async function applyPromotion() {
                const you = GAME_STATE.you;
                if (!you.job_level) you.job_level = 1;
                if (!you.work_years) you.work_years = 0;
                if (you.work_years < 3) { showToast('工龄不够，至少需要3年'); return; }
                if (you.job_level >= 8) { showToast('已经是最高级别了！'); return; }

                const year = GAME_STATE.game_info?.year || 1985;
                let successRate = 30 + Math.min(you.work_years * 5, 25) + (you.skills?.length || 0) * 3;
                if (year < 1978) successRate = Math.floor(successRate * 0.7 + Math.random() * 20);
                else successRate = Math.min(successRate, 85);

                const isSuccess = Math.random() * 100 < successRate;
                let salaryIncrease = 0;
                if (isSuccess) {
                    you.job_level += 1;
                    salaryIncrease = Math.floor(Math.random() * 10) + 8;
                    you.salary = (you.salary || 0) + salaryIncrease;
                }

                const prompt = buildPrompt('event', {
                   type: 'promotion',
                   extra: { isSuccess, newLevel: you.job_level, salaryIncrease }
               });

                const result = await callAISimple(prompt, '申请晋升中...');

                if (result) {
                    updateStatusBar();
                    saveGameState();
                    let extraInfo = isSuccess
                        ? `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">🎉 晋升成功！<br>📈 现在是 ${you.job_level} 级<br>💰 月工资 +${salaryIncrease}元，现在 ${you.salary}元/月</div>`
                        : `<div style="margin-top:10px;padding:8px;background:#f5f5f5;border-radius:8px;font-size:11px;color:#888;">😔 这次没成功，继续努力吧</div>`;
                    showEventModal(result.title, result.content + extraInfo, null, null, null, null, result.your_feeling);
                } else if (isSuccess) {
                    you.job_level -= 1;
                    you.salary = Math.max(0, (you.salary || 0) - salaryIncrease);
                }
            }
async function helpPartnerFindJob() {
                                    const g = gc();
                                    if (!useActionPoint(1)) return;

                                    const partner = GAME_STATE?.player_gender === 'male' ? GAME_STATE.wife : GAME_STATE.husband;
                                    const year = GAME_STATE.game_info?.year || 1985;

                                    let successRate = 40;
                                    if (partner?.work_years && partner.work_years > 0) successRate += partner.work_years * 5;
                                    if (year >= 1990) successRate -= 10;
                                    successRate = Math.min(successRate, 70);

                                    const isSuccess = Math.random() * 100 < successRate;

                                    let newJob = '临时工';
                                    let newSalary = 50;
                                    if (isSuccess) {
                                        const jobs = ['工厂工人', '仓库管理', '门卫', '销售员', '服务员'];
                                        newJob = jobs[Math.floor(Math.random() * jobs.length)];
                                        newSalary = Math.floor(Math.random() * 50) + 60;
                                        if (year >= 1990) newSalary += 50;
                                    }

                                    const prompt = `玩家帮${g.partnerRole}找工作。${g.partnerRole}：${partner?.name}，原职业：${partner?.previous_job || partner?.job || '无'}，结果：${isSuccess ? `找到工作「${newJob}」，月薪${newSalary}元` : '这次没找到合适的'}。生成找工作剧情（80-100字），第二人称视角。返回JSON：{"title":"帮${g.partnerShort}找工作","content":"剧情","your_feeling":"感受"}`;

                                    const result = await callAISimple(prompt, `帮${g.partnerShort}找工作...`);

                                    if (result) {
                                        if (isSuccess) {
                                            if (GAME_STATE.player_gender === 'male') {
                                                GAME_STATE.wife.job = newJob;
                                                GAME_STATE.wife.salary = newSalary;
                                                GAME_STATE.wife.laid_off = false;
                                            } else {
                                                GAME_STATE.husband.job = newJob;
                                                GAME_STATE.husband.salary = newSalary;
                                                GAME_STATE.husband.laid_off = false;
                                            }
                                        }
                                        saveGameState();
                                        updateStatusBar();

                                        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
                                        if (isSuccess) {
                                            content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">🎉 找到工作了！<br>💼 ${newJob}<br>💰 月薪 ${newSalary}元</div>`;
                                        } else {
                                            content += `<div style="margin-top:10px;padding:10px;background:#f5f5f5;border-radius:8px;font-size:11px;color:#888;">😔 这次没找到合适的，下次再试试</div>`;
                                        }

                                        showSimpleModal(result.title || `帮${g.partnerShort}找工作`, content);
                                    } else {
                                        ACTION_POINTS += 1;
                                        updateStatusBar();
                                    }
                                }
async function helpPartnerPromote() {
        const g = gc();
        const isMale = GAME_STATE?.player_gender === 'male';
        const partner = isMale ? GAME_STATE.wife : GAME_STATE.husband;

        if (!partner.job_level) partner.job_level = 1;
        if (!partner.work_years) partner.work_years = 0;

        if (partner.work_years < 3) {
            showToast(`${g.partnerShort}工龄不够，至少需要3年`);
            return;
        }
        if (partner.job_level >= 8) {
            showToast(`${g.partnerShort}已经是最高级别了！`);
            return;
        }
        if (!useActionPoint(1)) return;

        const year = GAME_STATE.game_info?.year || 1985;
        let successRate = 30 + Math.min(partner.work_years * 5, 25);

        // 你的魅力影响
        const charm = GAME_STATE.you?.charm || 50;
        if (charm >= 70) successRate += 10;

        // 成分影响
        if (year < 1978 && partner.family_background?.class_status) {
            const badClass = ['地主', '富农', '资本家'].includes(partner.family_background.class_status);
            if (badClass) successRate *= 0.7;
        }

        successRate = Math.min(successRate, 85);
        const isSuccess = Math.random() * 100 < successRate;

        let salaryIncrease = 0;
        if (isSuccess) {
            partner.job_level += 1;
            salaryIncrease = Math.floor(Math.random() * 10) + 8;
            partner.salary = (partner.salary || 0) + salaryIncrease;
        }

        const prompt = `玩家帮${g.partnerRole}${partner.name}申请晋升。${g.partnerShort}当前职业：${partner.job}，${partner.job_level - 1}级，工龄${partner.work_years}年。结果：${isSuccess ? `晋升成功到${partner.job_level}级，涨薪${salaryIncrease}元` : '这次没成功'}。生成申请晋升剧情（80-100字），第二人称视角，描写你怎么帮${g.partnerShort}的。返回JSON：{"title":"${isSuccess ? '帮${g.partnerShort}升职成功' : '升职失败'}","content":"剧情","partner_reaction":"${g.partnerShort}的反应","your_feeling":"感受"}`;

        const result = await callAISimple(prompt, `帮${g.partnerShort}申请晋升...`);

        if (result) {
            updateStatusBar();
            saveGameState();

            let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
            if (result.partner_reaction) {
                content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;"><span style="color:#c08030;">${g.partnerEmoji} ${partner.name}：</span>"${result.partner_reaction}"</div>`;
            }

            if (isSuccess) {
                content += `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">🎉 晋升成功！<br>📈 现在是 ${partner.job_level} 级<br>💰 月工资 +${salaryIncrease}元，现在 ${partner.salary}元/月</div>`;
                GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 5);
            } else {
                content += `<div style="margin-top:10px;padding:8px;background:#f5f5f5;border-radius:8px;font-size:11px;color:#888;">😔 这次没成功，继续努力吧</div>`;
            }

            showEventModal(result.title, content, null, null, null, null, result.your_feeling);
        } else {
            if (isSuccess) {
                partner.job_level -= 1;
                partner.salary = Math.max(0, (partner.salary || 0) - salaryIncrease);
            }
            ACTION_POINTS += 1;
            updateStatusBar();
        }
    }
function openInvestModal() {
            const year = GAME_STATE.game_info?.year || 1985;
            if (year < 1990) {
                showToast('这个年代还没有投资理财的概念~');
                return;
            }

            if (!GAME_STATE.random_invest_options || GAME_STATE.random_invest_options.length === 0) {
                generateAndOpen('invest', openInvestModal);
                return;
            }

            const savings = GAME_STATE.game_info?.savings || 0;
            const options = getOptions('invest');

            let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">可投资金额</div>
            <div style="font-size:16px;font-weight:bold;color:var(--title);margin-top:4px;">💰 ${savings}元</div>
        </div>
        <div style="font-size:11px;color:#888;margin-bottom:10px;">选择投资方式</div>
    `;

            options.forEach((opt, idx) => {
                const riskColor = { '高': '#a05050', '低': '#4a7c4a', '无': '#888' }[opt.risk] || '#888';
                const riskBg = { '高': '#f5e8e8', '低': '#e8f5e8', '无': '#f8f8f8' }[opt.risk] || '#f8f8f8';

                html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:white;border:1.5px solid var(--border);border-radius:10px;margin-bottom:8px;">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${opt.icon}</span>
                        <span style="font-weight:bold;color:var(--text);">${opt.name}</span>
                        <span style="font-size:9px;padding:1px 4px;border-radius:4px;background:${riskBg};color:${riskColor};">${opt.risk}风险</span>
                    </div>
                    ${opt.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${opt.desc}</div>` : ''}
                    ${opt.return_rate ? `<div style="font-size:10px;color:#c08030;margin-top:2px;">收益：${opt.return_rate}</div>` : ''}
                </div>
                <button class="btn small" onclick="doInvest('${opt.id}', ${idx})">投资</button>
            </div>
        `;
            });

            document.getElementById('event-modal-title').innerHTML = '💹 投资理财 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_invest_options=[];openInvestModal();" title="刷新选项">🔄</span>';
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
            openModal('event-modal');
        }
async function doInvest(investId, idx) {
            const savings = GAME_STATE.game_info?.savings || 0;
            const options = GAME_STATE.random_invest_options || [];
            const opt = options[idx] || { id: investId, name: investId, risk: '中' };

            const amount = prompt(`你想投资多少钱？\n当前存款：${savings}元`, Math.floor(savings / 2));
            if (!amount || isNaN(amount) || parseInt(amount) <= 0) { showToast('取消投资'); return; }

            const investAmount = Math.min(parseInt(amount), savings);
            if (investAmount > savings) { showToast('钱不够！'); return; }

            closeModal('event-modal');

            let returnRate = 0, isLoss = false;
            if (opt.risk === '无' || investId === 'deposit') returnRate = 0.1 / 12;
            else if (opt.risk === '低' || investId === 'bond') returnRate = 0.12 / 12;
            else {
                if (Math.random() < 0.3) { returnRate = -(Math.random() * 0.5); isLoss = true; }
                else if (Math.random() < 0.2) returnRate = Math.random() * 1 + 0.5;
                else returnRate = (Math.random() - 0.3) * 0.3;
            }

            const returnAmount = Math.floor(investAmount * returnRate);
            const finalAmount = investAmount + returnAmount;

            GAME_STATE.game_info.savings = savings - investAmount + finalAmount;
            if (!GAME_STATE.investments) GAME_STATE.investments = [];
            GAME_STATE.investments.push({ type: opt.name, amount: investAmount, return: returnAmount, date: GAME_STATE.game_info?.date });

            saveGameState();
            updateStatusBar();

            showSimpleModal(returnAmount >= 0 ? '💰 投资有收益' : '😰 投资亏了',
                `<div style="text-align:center;margin-bottom:15px;"><div style="font-size:40px;">${returnAmount >= 0 ? '📈' : '📉'}</div></div>
            <div style="font-size:12px;line-height:1.8;text-align:center;">投资 <strong>${opt.name}</strong><br>本金：${investAmount}元<br>${returnAmount >= 0 ? '收益' : '亏损'}：<span style="color:${returnAmount >= 0 ? 'var(--success)' : 'var(--danger)'};">${returnAmount >= 0 ? '+' : ''}${returnAmount}元</span><br>到手：${finalAmount}元</div>`
            );
        }
function openFarmModal() {
            const locationType = GAME_STATE.game_info?.location?.type || '城市';
            const isRural = locationType === '农村' || locationType === '乡镇';

            if (!isRural) {
                showToast('城里没地方种菜养鸡啊~');
                return;
            }

            if (!GAME_STATE.random_farm_options || GAME_STATE.random_farm_options.length === 0) {
                generateAndOpen('farm', openFarmModal);
                return;
            }

            const options = getOptions('farm');
            const savings = GAME_STATE.game_info?.savings || 0;
            const currentFarm = GAME_STATE.farm_activities || [];

            let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">当前在做</div>
            <div style="font-size:12px;color:var(--text);margin-top:4px;">
                ${currentFarm.length > 0 ? currentFarm.map(f => f.name).join('、') : '还没开始养殖种菜'}
            </div>
        </div>
        <div style="font-size:11px;color:#888;margin-bottom:10px;">选择要做的</div>
    `;

            options.forEach((opt, idx) => {
                const isActive = currentFarm.some(f => f.id === opt.id);
                const canAfford = savings >= opt.cost;
                const income = opt.income_min && opt.income_max ? `${opt.income_min}-${opt.income_max}元/月` : (opt.yearly_income ? `年底${opt.yearly_income}元` : '');

                html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${isActive ? '#f0fff0' : 'white'};border:1.5px solid ${isActive ? 'var(--success)' : 'var(--border)'};border-radius:10px;margin-bottom:8px;">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${opt.icon}</span>
                        <span style="font-weight:bold;color:var(--text);">${opt.name}</span>
                        ${isActive ? '<span style="font-size:9px;background:#e8f5e8;color:#4a7c4a;padding:1px 4px;border-radius:4px;">进行中</span>' : ''}
                    </div>
                    ${income ? `<div style="font-size:10px;color:#888;margin-top:4px;">💰 ${income}</div>` : ''}
                    ${opt.time ? `<div style="font-size:10px;color:#666;margin-top:2px;">⏰ ${opt.time}</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:11px;color:${canAfford ? '#c08030' : 'var(--danger)'};">成本${opt.cost}元</div>
                    ${isActive ? `
                        <button class="btn small secondary" style="margin-top:4px;" onclick="stopFarm('${opt.id}')">停止</button>
                    ` : (canAfford ? `
                        <button class="btn small" style="margin-top:4px;" onclick="startFarm(${idx})">开始</button>
                    ` : `<div style="font-size:9px;color:#999;margin-top:4px;">钱不够</div>`)}
                </div>
            </div>
        `;
            });

            document.getElementById('event-modal-title').innerHTML = '🌾 种菜养殖 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_farm_options=[];openFarmModal();" title="刷新项目">🔄</span>';
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">关闭</button>`;
            openModal('event-modal');
        }
function startFarm(optIdx) {
            const options = GAME_STATE.random_farm_options || [
                { id: 'chicken', name: '养鸡', icon: '🐔', cost: 10, income_min: 5, income_max: 15 },
                { id: 'vegetable', name: '种菜卖', icon: '🥬', cost: 5, income_min: 10, income_max: 20 },
                { id: 'pig', name: '养猪', icon: '🐷', cost: 50, income_min: 0, income_max: 0, yearly_income: 250 }
            ];

            const opt = options[optIdx];
            if (!opt) return;
            if ((GAME_STATE.game_info?.savings || 0) < opt.cost) { showToast('钱不够！'); return; }

            GAME_STATE.game_info.savings -= opt.cost;
            if (!GAME_STATE.farm_activities) GAME_STATE.farm_activities = [];
            if (!GAME_STATE.farm_activities.some(f => f.id === opt.id)) {
                GAME_STATE.farm_activities.push({
                    id: opt.id, name: opt.name, icon: opt.icon,
                    income_min: opt.income_min || 5, income_max: opt.income_max || 15,
                    yearly_income: opt.yearly_income || 0, start_date: GAME_STATE.game_info?.date
                });
            }

            saveGameState();
            updateStatusBar();
            showToast(`开始${opt.name}了！`);
            openFarmModal();
        }

    function stopFarm(farmId) {
        if (!GAME_STATE.farm_activities) return;

        GAME_STATE.farm_activities = GAME_STATE.farm_activities.filter(f => f.id !== farmId);
        saveGameState();
        showToast('已停止');
        openFarmModal(); // 刷新
    }

    // 每月处理养殖收入（在 localCalculateNextMonth 里调用）
        function processFarmIncome() {
            if (!GAME_STATE.farm_activities || GAME_STATE.farm_activities.length === 0) return 0;

            let totalIncome = 0;
            const month = GAME_STATE.game_info?.month || 1;
            const year = GAME_STATE.game_info?.year || 1985;
            let farmEvents = [];

            GAME_STATE.farm_activities.forEach((farm, idx) => {
                // 风险判定（有概率出事）
                const riskRoll = Math.random();
                let hadAccident = false;
                let accidentDesc = '';

                if (riskRoll < 0.08) {
                    // 8%概率出事
                    hadAccident = true;
                    const accidents = {
                        '养鸡': ['鸡瘟死了几只', '被黄鼠狼叼走了', '鸡跑丢了几只'],
                        '养猪': ['猪生病了', '猪不吃食', '猪崽死了一只'],
                        '种菜': ['菜被虫吃了', '发大水淹了', '天旱菜蔫了'],
                        '养鸭': ['鸭子跑了', '鸭瘟', '被偷了几只'],
                        '养兔': ['兔子生病了', '兔子跑了', '被狗咬死了']
                    };
                    const farmType = Object.keys(accidents).find(k => farm.name.includes(k)) || '种菜';
                    const accidentList = accidents[farmType] || accidents['种菜'];
                    accidentDesc = accidentList[Math.floor(Math.random() * accidentList.length)];
                    farmEvents.push(`😰 ${farm.name}：${accidentDesc}`);
                }

                if (farm.yearly_income && farm.yearly_income > 0) {
                    // 年底结算（如养猪）
                    if (month === 12 || month === 1) {
                        let income = Math.floor(farm.yearly_income * (0.8 + Math.random() * 0.4));
                        if (hadAccident) income = Math.floor(income * 0.5);
                        totalIncome += income;
                        farmEvents.push(`🐷 ${farm.name}年底结算：+${income}元`);
                    }
                } else {
                    // 每月收入
                    let income = Math.floor(Math.random() * (farm.income_max - farm.income_min + 1)) + farm.income_min;
                    if (hadAccident) income = Math.floor(income * 0.3);
                    totalIncome += income;

                    // 好收成概率
                    if (!hadAccident && Math.random() < 0.15) {
                        const bonus = Math.floor(income * 0.5);
                        totalIncome += bonus;
                        farmEvents.push(`🎉 ${farm.name}收成不错：+${income + bonus}元`);
                    }
                }
            });

            if (totalIncome > 0) {
                GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + totalIncome;

                if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
                if (!GAME_STATE.ledger.income) GAME_STATE.ledger.income = [];
                GAME_STATE.ledger.income.push({ item: '养殖种菜收入', amount: totalIncome });
            }

            // 保存养殖事件给AI参考
            if (farmEvents.length > 0) {
                GAME_STATE.farm_events_this_month = farmEvents;
            }

            return totalIncome;
        }

async function buyHouse(houseIdx) {
    const houses = getOptions('house');
    const house = houses[houseIdx];
    if (!house) return;

    const savings = GAME_STATE.game_info?.savings || 0;
    if (savings < house.price) { showToast('钱不够！'); return; }

    const year = GAME_STATE.game_info?.year || 1985;
    const hasHome = GAME_STATE.home && GAME_STATE.home.size > 0;
    const canRent = year >= 1990;

    // 选择用途
    let purpose = 'live'; // 默认自住
    if (hasHome && canRent) {
        const choice = confirm(`你已经有房子了。\n\n点"确定"→搬过去住\n点"取消"→买来出租（每月收租金）`);
        purpose = choice ? 'live' : 'rent';
    }

    if (!confirm(`确定花${house.price}元买"${house.name}"${purpose === 'rent' ? '用来出租' : ''}吗？`)) return;

    GAME_STATE.game_info.savings -= house.price;

    if (purpose === 'rent') {
        // 加到房产列表
        if (!GAME_STATE.properties) GAME_STATE.properties = [];
        GAME_STATE.properties.push({
            name: house.name,
            size: house.size,
            price: house.price,
            purchase_year: year,
            desc: house.desc || '',
            icon: house.icon || '🏠',
            status: 'rent',
            monthly_rent: Math.floor(house.price * 0.005) || 20,
            tenant: '新租客'
        });
        updateStatusBar();
        saveGameState();
        showToast(`买了${house.name}用来出租，每月收租${Math.floor(house.price * 0.005) || 20}元！`);
        closeModal('event-modal');
        checkAchievements();
        } else {
        // 搬进去住
        const oldHome = GAME_STATE.home;

        // 🆕 只要旧房有type就保存，不再要求purchase_price
        if (oldHome && oldHome.type && oldHome.size > 0) {
            if (!GAME_STATE.properties) GAME_STATE.properties = [];

            // 弹窗让玩家选择旧房处理方式
            const year = GAME_STATE.game_info?.year || 1985;
            const canRentOld = year >= 1990;
            let oldStatus = 'empty';

            if (canRentOld) {
                const rentChoice = confirm(`旧房子"${oldHome.type}"（${oldHome.size}㎡）怎么处理？\n\n点"确定"→留着出租收租金\n点"取消"→先空着`);
                oldStatus = rentChoice ? 'rent' : 'empty';
            }

            const estimatedValue = oldHome.purchase_price || Math.floor((oldHome.size || 20) * (year < 1990 ? 10 : 50));
            const monthlyRent = Math.floor(estimatedValue * 0.005) || 15;

            GAME_STATE.properties.push({
                name: oldHome.type,
                size: oldHome.size,
                price: oldHome.purchase_price || estimatedValue,
                purchase_year: oldHome.purchase_year || year,
                desc: oldHome.description || '',
                icon: '🏠',
                status: oldStatus,
                monthly_rent: oldStatus === 'rent' ? monthlyRent : 0,
                tenant: oldStatus === 'rent' ? '新租客' : undefined
            });
        }

        GAME_STATE.home = {
            type: house.name,
            size: house.size,
            description: house.desc,
            appliances: GAME_STATE.home?.appliances || [],
            purchase_price: house.price,
            purchase_year: year
        };

        const prompt = buildPrompt('event', { type: 'move', extra: { oldHome: oldHome?.type || '旧房子', newHome: house } });
        const result = await callAISimple(prompt, '搬家中...');

        if (result) {
            if (result.new_neighbors?.length > 0) GAME_STATE.neighbors = result.new_neighbors;
            updateStatusBar();
            saveGameState();
            checkAchievements();

            let oldHouseInfo = '';
            if (oldHome && oldHome.type) {
                const prop = GAME_STATE.properties[GAME_STATE.properties.length - 1];
                oldHouseInfo = `<div style="margin-top:10px;padding:8px;background:#fff8f0;border-radius:8px;font-size:11px;color:#a08050;">
                    🏠 旧房"${oldHome.type}"已${prop.status === 'rent' ? '出租，每月收租' + prop.monthly_rent + '元' : '加入你的房产列表'}
                </div>`;
            }

            showSimpleModal('🎉 乔迁之喜',
                `<div style="text-align:center;font-size:50px;">🏠</div>
                <div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
                <div style="margin-top:12px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;">
                    🏠 新家：${house.name}（${house.size}㎡）<br>💰 花费：${house.price}元
                </div>
                ${oldHouseInfo}`
            );
        } else {
            GAME_STATE.game_info.savings += house.price;
        }
    }

}

async function applyForPublicHouse() {
            const you = GAME_STATE.you;
            const workYears = you.work_years || 0;
            if (workYears < 5) { showToast('工龄不够！至少需要5年'); return; }

            const successRate = Math.min(workYears * 10, 70);
            const isSuccess = Math.random() * 100 < successRate;

            const prompt = `玩家申请单位分房。工龄：${workYears}年，结果：${isSuccess ? '申请成功，分到了公房' : '申请失败，排队的人太多'}。生成申请剧情（80-100字），第二人称视角。返回JSON：{"title":"${isSuccess ? '分房成功' : '申请失败'}","content":"剧情...","your_feeling":"感受"}`;

            const result = await callAISimple(prompt, '申请公房中...');

                        if (result) {
                if (isSuccess) {
                    // 🆕 保存旧房到房产列表
                    const oldHome = GAME_STATE.home;
                    if (oldHome && oldHome.type && oldHome.size > 0) {
                        if (!GAME_STATE.properties) GAME_STATE.properties = [];
                        const year = GAME_STATE.game_info?.year || 1985;
                        const estimatedValue = oldHome.purchase_price || Math.floor((oldHome.size || 20) * (year < 1990 ? 10 : 50));
                        GAME_STATE.properties.push({
                            name: oldHome.type,
                            size: oldHome.size,
                            price: oldHome.purchase_price || estimatedValue,
                            purchase_year: oldHome.purchase_year || year,
                            desc: oldHome.description || '',
                            icon: '🏠',
                            status: 'empty'
                        });
                    }

                    GAME_STATE.home = {
                        type: '单位公房',
                        size: 45,
                        description: '单位分的房子，虽然不大但是免费',
                        appliances: GAME_STATE.home?.appliances || [],
                        purchase_year: GAME_STATE.game_info?.year || 1985
                    };
                }
                saveGameState();
                showEventModal(result.title, result.content, null, null, null, null, result.your_feeling);
            }

        }
async function openRelocationModal() {
            const year = GAME_STATE.game_info?.year || 1985;
            const currentLocation = GAME_STATE.game_info?.location || {};
            const savings = GAME_STATE.game_info?.savings || 0;

            // 如果已有缓存，直接显示
            if (GAME_STATE.random_relocation_options && GAME_STATE.random_relocation_options.length > 0) {
                showRelocationOptions();
                return;
            }

            // 调AI生成迁居选项
            const locationCity = currentLocation.city || '';
            const isHKMTW = ['香港', '澳门', '台湾'].some(r => locationCity.includes(r));

            const prompt = `生成${year}年从${currentLocation.province || ''}${currentLocation.city || ''}${currentLocation.district || ''}（${currentLocation.type || '城市'}）能搬去的地方（3-5个）。

要求：
1. 符合年代特征：${year < 1978 ? '需要户口审批，很难随意迁居' : year < 1990 ? '改革开放了但户口仍有限制' : '相对自由但大城市仍有门槛'}
2. ${isHKMTW ? '港澳台地区迁居相对自由' : ''}
3. 包含不同类型：回农村/去县城/去大城市/投奔亲戚等
4. 地点必须是中国真实存在的具体地名

返回JSON：{"random_relocation_options":[
    {"id":"标识","name":"搬去XX","icon":"emoji","destination":{"province":"省","city":"市","district":"区县","type":"大城市/县城/乡镇/农村"},"cost":搬家费用,"difficulty":"容易/一般/较难/很难","success_rate":成功率0-100,"require_hukou":是否需要户口true/false,"desc":"描述"}
]}`;

            const result = await callAISimple(prompt, '🔍 看看能搬去哪...');

            if (result && result.random_relocation_options) {
                GAME_STATE.random_relocation_options = result.random_relocation_options;
                saveGameState();
                showRelocationOptions();
            } else {
                // AI失败，用默认选项
                GAME_STATE.random_relocation_options = getDefaultRelocationOptions();
                showRelocationOptions();
            }
        }
function showRelocationOptions() {
            const options = GAME_STATE.random_relocation_options || [];
            const savings = GAME_STATE.game_info?.savings || 0;
            const currentLocation = GAME_STATE.game_info?.location || {};

            let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">当前居住地</div>
            <div style="font-size:13px;font-weight:bold;color:var(--title);margin-top:4px;">
                📍 ${currentLocation.province || ''}${currentLocation.city || ''}${currentLocation.district || ''}
            </div>
            <div style="font-size:10px;color:#666;margin-top:2px;">
                类型：${currentLocation.type || '未知'} · 💰 存款：${savings}元
            </div>
        </div>
    `;

            options.forEach((opt, idx) => {
                const canAfford = savings >= opt.cost;
                const difficultyColor = {
                    '容易': '#4a7c4a',
                    '一般': '#c08030',
                    '较难': '#c06030',
                    '很难': '#a04040'
                }[opt.difficulty] || '#888';

                html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${canAfford ? 'white' : '#fafafa'};border:1.5px solid ${canAfford ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canAfford ? 'opacity:0.6;' : ''}">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${opt.icon || '🏠'}</span>
                        <span style="font-weight:bold;color:var(--text);">${opt.name}</span>
                    </div>
                    ${opt.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${opt.desc}</div>` : ''}
                    ${opt.require_hukou ? `<div style="font-size:9px;color:#a05050;margin-top:2px;">⚠️ 需要办户口，成功率${opt.success_rate || 50}%</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:10px;color:${difficultyColor};font-weight:bold;">${opt.difficulty}</div>
                    <div style="font-size:11px;color:${canAfford ? '#c08030' : 'var(--danger)'};">${opt.cost}元</div>
                    ${canAfford ? `<button class="btn small" style="margin-top:4px;" onclick="tryRelocationNew(${idx})">搬家</button>` : `<div style="font-size:9px;color:#999;margin-top:4px;">钱不够</div>`}
                </div>
            </div>
        `;
            });

            document.getElementById('event-modal-title').innerHTML = `🚚 迁居搬家 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_relocation_options=[];openRelocationModal();" title="换一批">🔄</span>`;
            document.getElementById('event-modal-body').innerHTML = html;
            document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">先不搬</button>`;
            openModal('event-modal');
        }
function getDefaultRelocationOptions() {
            const year = GAME_STATE.game_info?.year || 1985;
            const currentType = GAME_STATE.game_info?.location?.type || '城市';

            if (currentType === '农村' || currentType === '乡镇') {
                return [
                    { id: 'county', name: '搬去县城', icon: '🏘️', destination: { type: '县城' }, cost: year < 1990 ? 200 : 1000, difficulty: '一般', success_rate: 70, require_hukou: year < 1990, desc: '离开农村，去县城生活' },
                    { id: 'city', name: '去省城', icon: '🏙️', destination: { type: '大城市' }, cost: year < 1990 ? 500 : 3000, difficulty: '较难', success_rate: 40, require_hukou: year < 1995, desc: '去大城市闯荡' }
                ];
            } else {
                return [
                    { id: 'rural', name: '回农村', icon: '🌾', destination: { type: '农村' }, cost: 100, difficulty: '容易', success_rate: 95, require_hukou: false, desc: '回归田园生活' },
                    { id: 'other', name: '换个城市', icon: '🌆', destination: { type: '大城市' }, cost: year < 1990 ? 300 : 2000, difficulty: '一般', success_rate: 60, require_hukou: year < 1995, desc: '换个地方重新开始' }
                ];
            }
        }
async function tryRelocationNew(optIdx) {
            const options = GAME_STATE.random_relocation_options || [];
            const opt = options[optIdx];
            if (!opt) return;

            const savings = GAME_STATE.game_info?.savings || 0;
            if (savings < opt.cost) {
                showToast('钱不够！');
                return;
            }

            closeModal('event-modal');

            // 判断是否成功
            const roll = Math.random() * 100;
            const isSuccess = !opt.require_hukou || roll < (opt.success_rate || 50);

            // 扣钱
            const actualCost = isSuccess ? opt.cost : Math.floor(opt.cost * 0.3);
            GAME_STATE.game_info.savings -= actualCost;

            if (isSuccess) {
                await executeRelocationNew(opt);
            } else {
                showRelocationFailure(opt, actualCost);
            }

            // 清空缓存，下次重新生成
            GAME_STATE.random_relocation_options = [];
            updateStatusBar();
            saveGameState();
        }
async function executeRelocationNew(opt) {
            const year = GAME_STATE.game_info?.year || 1985;
            const oldLocation = JSON.parse(JSON.stringify(GAME_STATE.game_info.location));

            const prompt = `玩家从${oldLocation.province}${oldLocation.city}${oldLocation.district || ''}搬到新地方。
目标：${opt.name}，类型：${opt.destination?.type || '城市'}。年份：${year}年。

请生成：
1. 具体的新地点（必须是中国真实地名）
2. 新房子信息
3. 搬家剧情（100-150字）
4. 新邻居

返回JSON：{
    "new_location": {"province":"省","city":"市","district":"区县","detail":"具体地址","type":"${opt.destination?.type || '城市'}"},
    "new_home": {"type":"住房类型","size":面积,"description":"描述"},
    "story": {"title":"标题","content":"搬家剧情"},
    "new_neighbors": [{"name":"邻居名","age":数字,"relation":"关系","personality":"性格","favorability":50}]
}`;

            const result = await callAISimple(prompt, '🚚 搬家中...');

            if (result) {
                if (result.new_location) {
                    GAME_STATE.game_info.location = result.new_location;
                }
                if (result.new_home) {
                    GAME_STATE.home = { ...result.new_home, appliances: GAME_STATE.home?.appliances || [] };
                }
                if (result.new_neighbors) {
                    GAME_STATE.neighbors = result.new_neighbors;
                }

                // 清空地点相关缓存
                GAME_STATE.random_locations = [];
                GAME_STATE.random_houses = [];
                GAME_STATE.shop_items = [];
                GAME_STATE.furniture_items = [];
                GAME_STATE.random_clothing = [];
                GAME_STATE.random_sidejobs = [];
                GAME_STATE.random_partner_jobs = [];
                GAME_STATE.random_job_opportunities = [];

                showRelocationSuccess(opt, result, oldLocation);
            } else {
                localRelocate(opt);
            }
        }

function localRelocate(opt) {
        const year = GAME_STATE.game_info?.year || 1985;

        // 简单更新地点类型
        GAME_STATE.game_info.location.type = opt.type;

        if (opt.type === '大城市') {
            GAME_STATE.game_info.location.city = '省城';
            GAME_STATE.game_info.location.detail = '新搬来的';
        } else if (opt.type === '县城') {
            GAME_STATE.game_info.location.detail = '县城里';
        } else if (opt.type === '农村') {
            GAME_STATE.game_info.location.detail = '村里';
        }

       
        // 清空缓存（和 executeRelocationNew 保持一致）
GAME_STATE.random_locations = [];
GAME_STATE.random_houses = [];
GAME_STATE.shop_items = [];
GAME_STATE.furniture_items = [];
GAME_STATE.random_clothing = [];
GAME_STATE.random_sidejobs = [];
GAME_STATE.random_partner_jobs = [];
GAME_STATE.random_job_opportunities = [];

        showToast('搬家成功！');
        renderPage('assets');
    }

    // 显示迁居成功
    function showRelocationSuccess(opt, result, oldLocation) {
        const story = result.story || {};

        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:50px;">🎉</div>
            <div style="font-size:16px;font-weight:bold;color:var(--title-color);margin-top:8px;">
                搬家成功！
            </div>
        </div>
        
        <div style="margin-bottom:12px;padding:10px;background:#e8f5e8;border-radius:8px;">
            <div style="font-size:11px;color:#4a7c4a;margin-bottom:4px;">📍 新地址</div>
            <div style="font-size:13px;font-weight:bold;">
                ${result.new_location?.province || ''}${result.new_location?.city || ''}${result.new_location?.district || ''}
            </div>
            <div style="font-size:10px;color:#666;margin-top:2px;">
                ${result.new_location?.detail || ''} · ${result.new_location?.type || opt.type}
            </div>
        </div>
        
        ${story.journey ? `
            <div style="margin-bottom:10px;">
                <div style="font-size:11px;color:var(--title-color);margin-bottom:4px;">🚚 搬家路上</div>
                <div style="font-size:12px;line-height:1.8;">${formatContent(story.journey)}</div>
            </div>
        ` : ''}
        
        ${story.arrival ? `
            <div style="margin-bottom:10px;">
                <div style="font-size:11px;color:var(--title-color);margin-bottom:4px;">🏠 到达新家</div>
                <div style="font-size:12px;line-height:1.8;">${formatContent(story.arrival)}</div>
            </div>
        ` : ''}
        
        ${result.new_home ? `
            <div style="margin-bottom:10px;padding:8px;background:#fff8f0;border-radius:6px;">
                <div style="font-size:11px;color:#c08030;">🏠 新房子：${result.new_home.type}（${result.new_home.size}㎡）</div>
                <div style="font-size:10px;color:#888;margin-top:2px;">${result.new_home.description || ''}</div>
            </div>
        ` : ''}
        
        ${result.new_neighbors?.length > 0 ? `
            <div style="font-size:11px;color:#888;margin-top:8px;">
                👥 新邻居：${result.new_neighbors.map(n => n.name).join('、')}
            </div>
        ` : ''}
        
        <div style="margin-top:12px;font-size:11px;color:#888;">
            💰 花费：${opt.cost}元
        </div>
    `;

        document.getElementById('event-modal-title').textContent = '🎉 ' + (story.title || '乔迁之喜');
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn glow" onclick="closeModal('event-modal');renderPage('assets');">开始新生活！</button>
    `;
        openModal('event-modal');
    }

    // 显示迁居失败
    function showRelocationFailure(opt, costPaid) {
        const year = GAME_STATE.game_info?.year || 1985;

        let reasons = [];
        if (year < 1978) {
            reasons = [
                '户口审批没通过',
                '单位不放人',
                '政审不合格',
                '没有接收单位',
                '名额被别人顶了'
            ];
        } else if (year < 1990) {
            reasons = [
                '户口指标紧张',
                '找的关系不够硬',
                '房子没落实',
                '手续太复杂',
                '对方单位不接收'
            ];
        } else {
            reasons = [
                '房价太贵买不起',
                '手续没办完',
                '工作没找好',
                '家里人不同意'
            ];
        }

        const reason = reasons[Math.floor(Math.random() * reasons.length)];

        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:50px;">😔</div>
            <div style="font-size:16px;font-weight:bold;color:var(--danger-color);margin-top:8px;">
                搬家没成功
            </div>
        </div>
        
        <div style="padding:12px;background:#fff5f5;border-radius:8px;margin-bottom:15px;">
            <div style="font-size:12px;color:#a05050;text-align:center;">
                ${reason}
            </div>
        </div>
        
        <div style="font-size:11px;color:#888;line-height:1.8;">
            虽然没搬成，但办事过程还是花了些钱...<br>
            💰 花费：${costPaid}元<br><br>
            下次再试试吧，或者攒够更多钱、找更硬的关系。
        </div>
    `;

        document.getElementById('event-modal-title').textContent = '😔 没搬成';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">唉...</button>
    `;
        openModal('event-modal');
    }


function openPrivateMoneyModal() {
                const g = gc();
                const isMale = GAME_STATE?.player_gender === 'male';  
                const savings = GAME_STATE.game_info?.savings || 0;
                const privateMoney = GAME_STATE.you?.private_money || 0;

                let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">👛</div>
            <div style="font-size:18px;font-weight:bold;color:#c05080;margin-top:8px;">${privateMoney}元</div>
            <div style="font-size:10px;color:#888;margin-top:4px;">${g.privateMoneyHideFrom}不知道的钱</div>
        </div>
        
        <div style="padding:10px;background:#f8f8f8;border-radius:8px;margin-bottom:15px;font-size:11px;color:#666;">
            <div>🏠 家用余额：${savings}元</div>
        </div>
        
        <div style="display:flex;flex-direction:column;gap:10px;">
            <button class="btn secondary" onclick="takeFromSavings()">
                💰 从家用偷偷拿点 <span style="font-size:10px;color:#a05050;">（有风险）</span>
            </button>
            <button class="btn secondary" onclick="returnToSavings()" ${privateMoney <= 0 ? 'disabled' : ''}>
                💸 放回家用（坦白）
            </button>
            <button class="btn secondary" onclick="spendPrivateMoney()" ${privateMoney <= 0 ? 'disabled' : ''}>
                🎁 偷偷花掉
            </button>
        </div>
        
        <div style="margin-top:15px;padding:10px;background:#fff8f0;border-radius:8px;font-size:10px;color:#a08050;">
            💡 ${g.privateMoneyName}来源：副业藏一部分、${isMale ? '兄弟给的' : '娘家给的'}、卖东西的钱...<br>
            ⚠️ 从家用拿钱有被发现风险，小心！
        </div>
    `;

                document.getElementById('event-modal-title').textContent = `👛 我的${g.privateMoneyName}`;
                document.getElementById('event-modal-body').innerHTML = html;
                document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">关闭</button>
    `;
                openModal('event-modal');
            }
async function takeFromSavings() {
             const g = gc();  // 添加这行
            const isMale = GAME_STATE?.player_gender === 'male';  // 添加这行
            const savings = GAME_STATE.game_info?.savings || 0;
            const maxTake = Math.floor(savings * 0.1); // 最多拿10%

            if (savings < 10) {
                showToast('家里没什么钱可拿...');
                return;
            }

            const amount = prompt(`偷偷拿多少？\n\n家用余额：${savings}元\n建议不超过：${maxTake}元（10%以内不容易被发现）`, maxTake);

            if (!amount || isNaN(amount) || parseInt(amount) <= 0) return;

            const takeAmount = Math.min(parseInt(amount), savings);

            // 判断是否被发现（拿得越多越容易被发现）
            const riskRate = Math.min((takeAmount / savings) * 50 + 5, 40); // 5%-40%
            const isCaught = Math.random() * 100 < riskRate;

            // 扣家用，加私房钱
            GAME_STATE.game_info.savings -= takeAmount;
            if (!GAME_STATE.you.private_money) GAME_STATE.you.private_money = 0;
            GAME_STATE.you.private_money += takeAmount;

            if (isCaught) {
                // 被发现了！
                const loveChange = -Math.floor(Math.random() * 10) - 5; // -5到-15
                GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) + loveChange);

                
                const prompt = `玩家偷偷从家用拿了${takeAmount}元藏起来当私房钱，结果被${g.partnerPetName}发现了。生成一个小剧情（50-80字），第二人称视角，描写被发现的尴尬场景和${g.partnerPetName}的反应。返回JSON：{"title":"被发现了","content":"剧情...","partner_words":"配偶说的话"}`;


                const result = await callAISimple(prompt, '😰 糟糕...');

                if (result) {
                    saveGameState();
                    updateStatusBar();
                    showSimpleModal(`😰 ${result.title || '被发现了'}`,
                        `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;">
    <span style="color:#c08030;">${g.partnerEmoji} ${isMale ? (GAME_STATE.wife?.name || '她') : (GAME_STATE.husband?.name || '他')}：</span>"${result.partner_words || '你藏私房钱干嘛？'}"
</div>
<div style="margin-top:8px;font-size:11px;color:var(--danger-color);">💔 感情 ${loveChange}</div>`
                    );


                }
            } else {
                // 没被发现
                saveGameState();
                updateStatusBar();
                showToast(`悄悄藏了${takeAmount}元 ✓`, 'success');
                openPrivateMoneyModal(); // 刷新弹窗
            }
        }

        // 放回家用
        function returnToSavings() {
            const privateMoney = GAME_STATE.you?.private_money || 0;

            if (privateMoney <= 0) {
                showToast('没有私房钱');
                return;
            }

            const amount = prompt(`放回多少？\n\n私房钱：${privateMoney}元`, privateMoney);

            if (!amount || isNaN(amount) || parseInt(amount) <= 0) return;

            const returnAmount = Math.min(parseInt(amount), privateMoney);

            GAME_STATE.you.private_money -= returnAmount;
            GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + returnAmount;

            // 坦白可能加感情
            if (Math.random() < 0.3) {
                GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 3);
                showToast(`放回${returnAmount}元，他说你真懂事 💕`, 'success');
            } else {
                showToast(`放回${returnAmount}元 ✓`, 'success');
            }

            saveGameState();
            updateStatusBar();
            openPrivateMoneyModal();
        }

        // 偷偷花掉
        async function spendPrivateMoney() {
            const privateMoney = GAME_STATE.you?.private_money || 0;

            if (privateMoney <= 0) {
                showToast('没有私房钱');
                return;
            }

            closeModal('event-modal');

            const input = prompt(`你想用私房钱干什么？\n\n私房钱：${privateMoney}元\n\n例如：给娘家50元、给孩子买双鞋、买件衣服藏起来...`);

            if (!input || input.trim() === '') {
                openPrivateMoneyModal();
                return;
            }

            // 从输入中提取金额，如果没有就问
            let spendAmount = 0;
            const amountMatch = input.match(/(\d+)/);
            if (amountMatch) {
                spendAmount = Math.min(parseInt(amountMatch[1]), privateMoney);
            } else {
                const amountInput = prompt(`花多少钱？\n私房钱：${privateMoney}元`, Math.floor(privateMoney / 2));
                if (!amountInput || isNaN(amountInput)) {
                    openPrivateMoneyModal();
                    return;
                }
                spendAmount = Math.min(parseInt(amountInput), privateMoney);
            }

            if (spendAmount <= 0) {
                openPrivateMoneyModal();
                return;
            }

            // 扣私房钱
            GAME_STATE.you.private_money -= spendAmount;

            const promptText = `玩家偷偷用私房钱${spendAmount}元做了这件事："${input}"。生成一个小剧情（60-80字），第二人称视角，描写偷偷花钱的过程。返回JSON：{"title":"标题","content":"剧情...","result":"结果如何","your_feeling":"感受"}`;

            const result = await callAISimple(promptText, '🤫 偷偷花钱...');

            if (result) {
                saveGameState();
                updateStatusBar();

                showSimpleModal(`🤫 ${result.title || '偷偷花钱'}`,
                    `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
            ${result.result ? `<div style="margin-top:10px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">✨ ${result.result}</div>` : ''}
            <div style="margin-top:8px;font-size:11px;color:#888;">💰 花了${spendAmount}元私房钱</div>
            ${result.your_feeling ? `<div style="margin-top:6px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>` : ''}`
                );
            } else {
                // AI调用失败，退回钱
                GAME_STATE.you.private_money += spendAmount;
            }
        }
    function hidePartAsSavings(amount) {
        if (!GAME_STATE.you.private_money) GAME_STATE.you.private_money = 0;
        GAME_STATE.you.private_money += amount;
        GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - amount);
        saveGameState();
        updateStatusBar();
        showToast(`悄悄藏了${amount}元 🤫`, 'success');
    }
// ========================================
// 看房弹窗
// ========================================
function openHouseMarket() {
    if (!GAME_STATE.random_houses || GAME_STATE.random_houses.length === 0) {
        generateAndOpen('house', openHouseMarket);
        return;
    }

    const houses = getOptions('house');
    const savings = GAME_STATE.game_info?.savings || 0;
    const currentHome = GAME_STATE.home?.type || '租房';
    const currentSize = GAME_STATE.home?.size || 20;
    const year = GAME_STATE.game_info?.year || 1985;

    let html = `
    <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
        <div style="font-size:11px;color:#888;">当前住房</div>
        <div style="font-size:13px;font-weight:bold;color:var(--title);margin-top:4px;">🏠 ${currentHome}</div>
        ${GAME_STATE.home?.description ? `<div style="font-size:10px;color:#666;margin-top:2px;">${GAME_STATE.home.description}</div>` : ''}
    </div>
    <div style="font-size:11px;color:#888;margin-bottom:10px;">💰 当前存款：<strong style="color:var(--title);">${savings}元</strong></div>
    <div style="font-size:12px;font-weight:bold;color:var(--title);margin-bottom:8px;">🔍 ${year < 1990 ? '可以换的房子' : '在售房源'}</div>
    `;

    houses.forEach((house, idx) => {
        const canAfford = savings >= house.price;
        const isUpgrade = house.size > currentSize;

        html += `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:${canAfford ? 'white' : '#fafafa'};border:1.5px solid ${canAfford ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canAfford ? 'opacity:0.6;' : ''}">
            <div style="flex:1;">
                <div style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:20px;">${house.icon || '🏠'}</span>
                    <span style="font-weight:bold;color:var(--text);">${house.name}</span>
                    ${isUpgrade ? '<span style="font-size:9px;background:#e8f5e8;color:#4a7c4a;padding:1px 4px;border-radius:4px;">升级</span>' : ''}
                </div>
                <div style="font-size:10px;color:#888;margin-top:4px;">${house.size}㎡ · ${house.desc || ''}</div>
            </div>
            <div style="text-align:right;">
                ${house.special === 'apply' ? `
                    <div style="font-size:12px;color:#a08050;">需申请</div>
                    <button class="btn small secondary" onclick="applyForPublicHouse()">申请</button>
                ` : `
                    <div style="font-size:14px;font-weight:bold;color:${canAfford ? '#c08030' : '#999'};">${house.price}元</div>
                    ${canAfford ? `<button class="btn small" onclick="buyHouse(${idx})">搬家</button>` : `<div style="font-size:9px;color:#999;">还差${house.price - savings}元</div>`}
                `}
            </div>
        </div>
        `;
    });

    document.getElementById('event-modal-title').innerHTML = '🏠 看房子 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_houses=[];openHouseMarket();" title="刷新房源">🔄</span>';
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">先不换</button>`;
    openModal('event-modal');
}
// ========================================
// 黑市 / 倒爷系统
// ========================================

async function openBlackMarketModal() {
    const year = GAME_STATE.game_info?.year || 1985;
    const locationCity = GAME_STATE.game_info?.location?.city || '';
    const isHKMTW = ['香港', '澳门', '台湾'].some(r => locationCity.includes(r));

    if (isHKMTW) { showToast('这里是自由市场，不需要黑市~'); return; }
    if (year >= 2000) { showToast('现在都是正规市场了~'); return; }
    if (ACTION_POINTS < 1) { showToast('行动力不足！'); return; }

    if (GAME_STATE.black_market_items && GAME_STATE.black_market_items.length > 0) {
        showBlackMarketOptions();
        return;
    }

    const tickets = GAME_STATE.game_info?.ticket_inventory || {};
    const ticketStr = Object.entries(tickets).filter(([k,v]) => v > 0).map(([k,v]) => `${k}${v}张`).join('、') || '无';
    const savings = GAME_STATE.game_info?.savings || 0;
    const locationType = GAME_STATE.game_info?.location?.type || '城市';
    const isRural = locationType === '农村' || locationType === '乡镇';

    let prompt;
    if (year < 1978) {
        prompt = `生成${year}年${locationCity}${isRural ? '乡下' : '城里'}黑市交易（4-6个）。
背景：${year >= 1959 && year <= 1962 ? '三年困难，物资极缺，黑市活跃' : year >= 1966 ? '文革，抓投机倒把很严' : '计划经济，物资凭票'}
玩家票证：${ticketStr}，存款：${savings}元

类型要包含：卖多余票证换钱、高价买紧缺物资、以物换物、特殊物品
返回JSON：{"black_market_items":[
  {"id":"标识","trade_type":"sell_ticket/buy_goods/barter/special","name":"交易描述","icon":"emoji","desc":"详细说明20字","cost":花费(买东西填正数/卖票证填0),"income":收入(卖票证填正数/买东西填0),"ticket_type":"涉及票证名或null","ticket_cost":消耗票证数,"ticket_gain":获得票证数,"item_name":"获得物品名或null","risk":"低/中/高"}
]}`;
    } else if (year < 1992) {
        prompt = `生成${year}年${locationCity}的倒买倒卖商机（4-6个）。
背景：${year < 1984 ? '改革初期，双轨制' : '改革深入，倒爷遍地'}
存款：${savings}元

类型：本地差价倒卖、跨地区贩货、小商品批发、紧俏品倒卖
返回JSON：{"black_market_items":[
  {"id":"标识","trade_type":"local_resale/cross_city/wholesale/hot_item","name":"商机名","icon":"emoji","desc":"说明20字","capital":需要本金,"profit_min":最低利润,"profit_max":最高利润,"risk":"低/中/高"}
]}`;
    } else {
        prompt = `生成${year}年${locationCity}的做生意机会（4-6个）。
存款：${savings}元，${isRural ? '农村' : '城市'}

类型：摆摊、批发零售、代购、收购转卖
返回JSON：{"black_market_items":[
  {"id":"标识","trade_type":"stall/wholesale/agent/resale","name":"生意名","icon":"emoji","desc":"说明20字","capital":需要本金,"profit_min":最低利润,"profit_max":最高利润,"risk":"低/中/高"}
]}`;
    }

    const result = await callAISimple(prompt, year < 1978 ? '🌑 打听黑市消息...' : '💼 找商机...');

    if (result && result.black_market_items) {
        GAME_STATE.black_market_items = result.black_market_items;
        saveGameState();
        showBlackMarketOptions();
    } else {
        GAME_STATE.black_market_items = getDefaultBlackMarketItems();
        showBlackMarketOptions();
    }
}

function getBlackMarketTitle() {
    const year = GAME_STATE.game_info?.year || 1985;
    if (year < 1978) return { icon: '🌑', name: '黑市', verb: '交易' };
    if (year < 1992) return { icon: '💼', name: '倒买倒卖', verb: '倒卖' };
    return { icon: '📦', name: '做买卖', verb: '做生意' };
}

function showBlackMarketOptions() {
    const items = GAME_STATE.black_market_items || [];
    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;
    const tickets = GAME_STATE.game_info?.ticket_inventory || {};
    const bm = getBlackMarketTitle();

    const riskColor = { '高': '#a05050', '中': '#c08030', '低': '#4a7c4a' };
    const riskBg = { '高': '#f5e8e8', '中': '#fff8f0', '低': '#e8f5e8' };

    let html = '';

    // 年代氛围
    if (year < 1978) {
        html += `<div style="padding:10px;background:#333;color:#ccc;border-radius:8px;margin-bottom:12px;font-size:11px;line-height:1.8;">
            🌙 天黑了，你悄悄来到老城根底下...<br>几个人影三三两两站着，眼神四处瞟。
            ${year >= 1966 ? '<br>⚠️ 文革时期，抓得很严，小心！' : ''}
        </div>`;
    }

    // 玩家信息
    html += `<div style="padding:8px;background:#f8f8f8;border-radius:6px;margin-bottom:10px;font-size:11px;">
        💰 存款：${savings}元`;
    if (year < 1980) {
        const ticketDisplay = Object.entries(tickets).filter(([k,v]) => v > 0).map(([k,v]) => `${k}${v}`).join(' · ');
        if (ticketDisplay) html += `<br>🎫 ${ticketDisplay}`;
    }
    html += `</div>`;

    items.forEach((item, idx) => {
        const rc = riskColor[item.risk] || '#888';
        const rb = riskBg[item.risk] || '#f8f8f8';

        // 判断能否交易
        let canTrade = true;
        let cantReason = '';

        if (year < 1978) {
            // 黑市模式
            if (item.cost > 0 && savings < item.cost) { canTrade = false; cantReason = '钱不够'; }
            if (item.ticket_cost > 0 && item.ticket_type) {
                const have = tickets[item.ticket_type] || 0;
                if (have < item.ticket_cost) { canTrade = false; cantReason = `${item.ticket_type}不够`; }
            }
        } else {
            // 倒爷/做生意模式
            const capital = item.capital || 0;
            if (capital > savings) { canTrade = false; cantReason = `需要${capital}元本金`; }
        }

        html += `
        <div style="padding:12px;background:${canTrade ? 'white' : '#fafafa'};border:1.5px solid ${canTrade ? 'var(--border)' : '#eee'};border-radius:10px;margin-bottom:8px;${!canTrade ? 'opacity:0.6;' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span style="font-size:18px;">${item.icon || '📦'}</span>
                        <span style="font-weight:bold;color:var(--text);">${item.name}</span>
                        <span style="font-size:9px;padding:1px 4px;border-radius:4px;background:${rb};color:${rc};">${item.risk}风险</span>
                    </div>
                    <div style="font-size:10px;color:#888;margin-top:4px;">${item.desc || ''}</div>
                    ${year < 1978 ? `
                        <div style="font-size:10px;margin-top:4px;">
                            ${item.cost > 0 ? `<span style="color:#a05050;">💰 花${item.cost}元</span>` : ''}
                            ${item.income > 0 ? `<span style="color:#4a7c4a;">💰 得${item.income}元</span>` : ''}
                            ${item.ticket_cost > 0 ? `<span style="color:#c08030;"> 🎫 -${item.ticket_type}${item.ticket_cost}</span>` : ''}
                            ${item.ticket_gain > 0 ? `<span style="color:#4a7c4a;"> 🎫 +${item.ticket_type}${item.ticket_gain}</span>` : ''}
                            ${item.item_name ? `<span style="color:var(--title);"> 🎁 ${item.item_name}</span>` : ''}
                        </div>
                    ` : `
                        <div style="font-size:10px;margin-top:4px;">
                            <span style="color:#888;">💰 本金${item.capital || 0}元</span>
                            <span style="color:#4a7c4a;margin-left:8px;">📈 利润${item.profit_min || 0}-${item.profit_max || 0}元</span>
                        </div>
                    `}
                </div>
                <div style="text-align:right;margin-left:8px;">
                    ${canTrade ? `<button class="btn small" onclick="doBlackMarketTrade(${idx})">${bm.verb}</button>` : `<div style="font-size:9px;color:#999;">${cantReason}</div>`}
                </div>
            </div>
        </div>`;
    });

    document.getElementById('event-modal-title').innerHTML = `${bm.icon} ${bm.name} <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.black_market_items=[];openBlackMarketModal();" title="换一批">🔄</span>`;
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">${year < 1978 ? '赶紧走' : '算了'}</button>`;
    openModal('event-modal');
}

async function doBlackMarketTrade(idx) {
    const items = GAME_STATE.black_market_items || [];
    const item = items[idx];
    if (!item) return;
    if (!useActionPoint(1)) return;

    closeModal('event-modal');

    const year = GAME_STATE.game_info?.year || 1985;
    const savings = GAME_STATE.game_info?.savings || 0;
    const tickets = GAME_STATE.game_info?.ticket_inventory || {};

    // 邻居好感低增加风险
    const neighbors = GAME_STATE.neighbors || [];
    const avgFavor = neighbors.length > 0 ? neighbors.reduce((sum, n) => sum + (n.favorability || 50), 0) / neighbors.length : 50;
    const neighborRiskBonus = avgFavor < 30 ? 15 : (avgFavor < 50 ? 5 : 0);

    let earnedMoney = 0;
    let isCaught = false;
    let lostItems = '';
    let gainedItem = null;
    let ticketChanges = {};

    if (year < 1978) {
        // === 黑市模式 ===
        // 扣钱/票
                if (item.cost > 0) {
            // 经商/见识技能→砍价
            let actualCost = item.cost;
            const haggleSkill = (GAME_STATE.you?.skills || []).find(s =>
                (s.name || '').includes('经商') || (s.name || '').includes('见识') || (s.name || '').includes('口才'));
            if (haggleSkill && haggleSkill.level >= 2) {
                const discount = Math.floor(actualCost * haggleSkill.level * 0.05);
                if (discount > 0) {
                    actualCost = Math.max(1, actualCost - discount);
                }
            }
            GAME_STATE.game_info.savings -= actualCost;
        }

        if (item.ticket_cost > 0 && item.ticket_type) {
            if (!tickets[item.ticket_type]) tickets[item.ticket_type] = 0;
            tickets[item.ticket_type] -= item.ticket_cost;
            ticketChanges[item.ticket_type] = -(item.ticket_cost);
        }
        // 加钱/票/物品
        if (item.income > 0) {
            earnedMoney = item.income;
            GAME_STATE.game_info.savings += item.income;
        }
        if (item.ticket_gain > 0 && item.ticket_type) {
            if (!tickets[item.ticket_type]) tickets[item.ticket_type] = 0;
            tickets[item.ticket_type] += item.ticket_gain;
            ticketChanges[item.ticket_type] = (ticketChanges[item.ticket_type] || 0) + item.ticket_gain;
        }
        if (item.item_name) {
            gainedItem = { name: item.item_name, icon: '📦', description: '黑市买的' };
            if (!GAME_STATE.backpack) GAME_STATE.backpack = [];
            GAME_STATE.backpack.push(gainedItem);
        }

        // 被抓判定
        const baseRisk = { '高': 30, '中': 15, '低': 5 }[item.risk] || 15;
        const eraRisk = (year >= 1966 && year <= 1976) ? 15 : (year >= 1959 && year <= 1962 ? -5 : 0);
        const totalRisk = baseRisk + eraRisk + neighborRiskBonus;

        if (Math.random() * 100 < totalRisk) {
            isCaught = true;
            const fine = Math.floor(Math.random() * 30) + 10;
            GAME_STATE.game_info.savings = Math.max(0, GAME_STATE.game_info.savings - fine);
            earnedMoney = -fine;
            // 物品被没收
            if (gainedItem) {
                GAME_STATE.backpack.pop();
                lostItems = gainedItem.name;
                gainedItem = null;
            }
            // 感情可能受影响
            if (GAME_STATE.relationship) {
                GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) - 5);
            }
        }
    } else {
        // === 倒爷/做生意模式 ===
        const capital = item.capital || 0;
                // 经商技能→降低本金（找到更好的进货渠道）
        let actualCapital = capital;
        const bizSkill2 = (GAME_STATE.you?.skills || []).find(s =>
            (s.name || '').includes('经商') || (s.name || '').includes('见识'));
        if (bizSkill2 && bizSkill2.level >= 2) {
            const saved = Math.floor(capital * bizSkill2.level * 0.05);
            if (saved > 0) {
                actualCapital = Math.max(1, capital - saved);
            }
        }
        GAME_STATE.game_info.savings -= actualCapital;


        // 计算利润
        const profitMin = item.profit_min || 0;
        const profitMax = item.profit_max || 0;
        let profit = Math.floor(Math.random() * (profitMax - profitMin + 1)) + profitMin;

        // 被抓/失败
        const baseRisk = { '高': 25, '中': 12, '低': 3 }[item.risk] || 12;
        const eraRisk = year < 1985 ? 10 : 0;
        const totalRisk = baseRisk + eraRisk;

        if (Math.random() * 100 < totalRisk) {
            isCaught = true;
            if (year < 1992) {
                // 被抓罚款
                const fine = Math.floor(capital * 0.5);
                profit = -(capital + fine);
                GAME_STATE.game_info.savings = Math.max(0, GAME_STATE.game_info.savings - fine);
            } else {
                // 1992后只是亏本
                profit = -Math.floor(capital * 0.3);
            }
        }

        earnedMoney = isCaught ? profit : profit;
        GAME_STATE.game_info.savings = Math.max(0, GAME_STATE.game_info.savings + (isCaught ? 0 : capital + profit));
    }

    // 调AI生成剧情
    const bm = getBlackMarketTitle();
    const resultDesc = isCaught
        ? (year < 1992 ? `被抓了！罚款${Math.abs(earnedMoney)}元${lostItems ? '，' + lostItems + '被没收' : ''}` : `亏本了，损失${Math.abs(earnedMoney)}元`)
        : (year < 1978
            ? `交易成功${earnedMoney > 0 ? '，赚了' + earnedMoney + '元' : ''}${gainedItem ? '，得到' + gainedItem.name : ''}`
            : `生意顺利，赚了${earnedMoney}元`);

    const prompt = `玩家在${year}年${bm.name}：「${item.name}」。
结果：${resultDesc}。
生成${year < 1978 ? '黑市' : '做生意'}剧情（80-120字），第二人称视角，${year < 1978 ? '描写偷偷摸摸的紧张感' : '描写做生意的过程'}。
${isCaught && year < 1992 ? '描写被抓的场景' : ''}
返回JSON：{"title":"标题","content":"剧情","your_feeling":"感受"}`;

    const result = await callAISimple(prompt, `${bm.icon} ${bm.verb}中...`);

    updateStatusBar();
    saveGameState();

    if (result) {
        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;

        if (isCaught) {
            content += `<div style="margin-top:10px;padding:10px;background:#f5e8e8;border-radius:8px;font-size:11px;color:#a05050;">
                ⚠️ ${year < 1992 ? '被抓了！' : '亏了！'}
                ${year < 1978 ? `罚款${Math.abs(earnedMoney)}元` : `损失${Math.abs(earnedMoney)}元`}
                ${lostItems ? `<br>🚫 ${lostItems}被没收` : ''}
                ${year < 1978 ? '<br>💔 丢人了，感情-5' : ''}
            </div>`;
        } else {
            content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">
                ✅ ${year < 1978 ? '交易成功' : '生意顺利'}！
                ${earnedMoney > 0 ? `<br>💰 赚了${earnedMoney}元` : ''}
                ${gainedItem ? `<br>🎁 得到：${gainedItem.name}` : ''}
            </div>`;
        }

        // 票证变化
        const ticketDisplay = Object.entries(ticketChanges).filter(([k,v]) => v !== 0).map(([k,v]) => `🎫 ${k} ${v > 0 ? '+' : ''}${v}`).join(' · ');
        if (ticketDisplay) {
            content += `<div style="margin-top:6px;font-size:11px;color:#c08030;">${ticketDisplay}</div>`;
        }

        if (result.your_feeling) {
            content += `<div style="margin-top:8px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;
        }

        showSimpleModal(`${bm.icon} ${result.title || item.name}`, content);
    }

    checkAchievements();
}

function getDefaultBlackMarketItems() {
    const year = GAME_STATE.game_info?.year || 1985;

    if (year < 1978) {
        return [
            { id: 'sell_grain', trade_type: 'sell_ticket', name: '卖粮票换钱', icon: '🎫', desc: '有人收粮票，出价不错', cost: 0, income: 8, ticket_type: '粮票', ticket_cost: 10, ticket_gain: 0, risk: '低' },
            { id: 'buy_meat', trade_type: 'buy_goods', name: '高价买猪肉3斤', icon: '🥩', desc: '比供销社贵，但买得到', cost: 6, income: 0, ticket_type: null, ticket_cost: 0, ticket_gain: 0, item_name: '猪肉3斤', risk: '中' },
            { id: 'swap_ticket', trade_type: 'barter', name: '布票换粮票', icon: '🔄', desc: '有人想用粮票15斤换布票3张', cost: 0, income: 0, ticket_type: '布票', ticket_cost: 3, ticket_gain: 0, risk: '低' },
            { id: 'special', trade_type: 'special', name: '旧书一批', icon: '📚', desc: '有人偷偷卖禁书', cost: 3, income: 0, item_name: '旧小说', risk: '高' }
        ];
    } else if (year < 1992) {
        return [
            { id: 'watch', trade_type: 'local_resale', name: '倒电子表', icon: '⌚', desc: '从广州进的电子表', capital: 30, profit_min: 15, profit_max: 50, risk: '低' },
            { id: 'cloth', trade_type: 'wholesale', name: '批发布料倒卖', icon: '🧵', desc: '从纺织厂进货', capital: 80, profit_min: 30, profit_max: 100, risk: '中' },
            { id: 'tv_permit', trade_type: 'hot_item', name: '倒彩电批文', icon: '📺', desc: '高风险高收益', capital: 500, profit_min: 200, profit_max: 1000, risk: '高' }
        ];
    } else {
        return [
            { id: 'socks', trade_type: 'stall', name: '摆摊卖袜子', icon: '🧦', desc: '义乌进货', capital: 50, profit_min: 20, profit_max: 80, risk: '低' },
            { id: 'electronics', trade_type: 'resale', name: 'VCD播放器', icon: '📀', desc: '深圳进货回来卖', capital: 200, profit_min: 50, profit_max: 300, risk: '中' },
            { id: 'pager', trade_type: 'agent', name: '代卖BP机', icon: '📟', desc: '帮人代销', capital: 0, profit_min: 30, profit_max: 100, risk: '低' }
        ];
    }
}


// ========================================
// 多套房产 + 出租系统
// ========================================

function openPropertyManagement() {
    const properties = GAME_STATE.properties || [];
    const year = GAME_STATE.game_info?.year || 1985;
    const currentHome = GAME_STATE.home || {};

    let html = '';

    // 当前住房
    html += `
    <div style="padding:12px;background:#f0fff0;border:2px solid var(--success);border-radius:10px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
                <div style="font-size:13px;font-weight:bold;color:var(--title);">🏠 当前自住</div>
                <div style="font-size:12px;margin-top:4px;">${currentHome.type || '住处'}（${currentHome.size || '?'}㎡）</div>
                <div style="font-size:10px;color:#888;margin-top:2px;">${currentHome.description || ''}</div>
            </div>
        </div>
    </div>`;

    // 其他房产
    if (properties.length === 0) {
        html += `<div style="text-align:center;padding:20px;color:#ccc;font-size:11px;">
            暂无其他房产<br>买房时可以选择"投资/出租"
        </div>`;
    } else {
        properties.forEach((prop, idx) => {
            const isRenting = prop.status === 'rent';
            const monthlyRent = prop.monthly_rent || Math.floor(prop.price * 0.005) || 20;

            // 估算当前价值（房价随年代涨）
            const yearsBought = (year - (prop.purchase_year || year));
            const appreciation = year >= 1995 ? 1.08 : 1.02; // 95后涨得快
            const currentValue = Math.floor(prop.price * Math.pow(appreciation, yearsBought));

            html += `
            <div style="padding:12px;background:white;border:1.5px solid ${isRenting ? '#c08030' : 'var(--border)'};border-radius:10px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div style="flex:1;">
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="font-size:16px;">${prop.icon || '🏠'}</span>
                            <span style="font-weight:bold;color:var(--text);">${prop.name}</span>
                            ${isRenting ? '<span style="font-size:9px;background:#fff8f0;color:#c08030;padding:1px 4px;border-radius:4px;">出租中</span>' : '<span style="font-size:9px;background:#f0f0f0;color:#888;padding:1px 4px;border-radius:4px;">空置</span>'}
                        </div>
                        <div style="font-size:10px;color:#888;margin-top:4px;">${prop.size || '?'}㎡ · ${prop.desc || ''}</div>
                        <div style="font-size:10px;margin-top:4px;">
                            <span style="color:#888;">买入价：${prop.price}元</span>
                            <span style="color:var(--title);margin-left:8px;">估值：${currentValue}元</span>
                        </div>
                        ${isRenting ? `<div style="font-size:10px;color:#4a7c4a;margin-top:2px;">💰 每月租金：${monthlyRent}元${prop.tenant ? ' · 租客：' + prop.tenant : ''}</div>` : ''}
                    </div>
                </div>
                <div style="display:flex;gap:6px;margin-top:10px;">
                    ${isRenting
                        ? `<button class="btn small secondary" style="flex:1;" onclick="toggleRentProperty(${idx})">⏹ 停止出租</button>`
                        : `<button class="btn small" style="flex:1;" onclick="toggleRentProperty(${idx})">📤 出租</button>`
                    }
                    <button class="btn small secondary" style="flex:1;" onclick="moveToProperty(${idx})">🏠 搬过去住</button>
                    <button class="btn small secondary" style="color:var(--danger);" onclick="sellProperty(${idx})">💰 卖掉</button>
                </div>
            </div>`;
        });
    }

    // 底部按钮
    html += `
    <div style="margin-top:15px;padding-top:15px;border-top:1px dashed var(--border);">
        <button class="btn secondary" style="width:100%;" onclick="closeModal('event-modal');openHouseMarket();">🔍 继续看房</button>
    </div>`;

    document.getElementById('event-modal-title').textContent = '🏘️ 我的房产';
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn" onclick="closeModal('event-modal')">关闭</button>`;
    openModal('event-modal');
}

async function toggleRentProperty(idx) {
    const properties = GAME_STATE.properties || [];
    const prop = properties[idx];
    if (!prop) return;

    if (prop.status === 'rent') {
        // 停止出租
        prop.status = 'empty';
        delete prop.tenant;
        saveGameState();
        showToast('已停止出租');
        openPropertyManagement();
    } else {
        // 开始出租
        const year = GAME_STATE.game_info?.year || 1985;
        if (year < 1990) {
            showToast('这个年代还不兴出租房子~');
            return;
        }
        prop.status = 'rent';
        prop.monthly_rent = prop.monthly_rent || Math.floor(prop.price * 0.005) || 20;

        // AI生成租客
        const prompt = `${year}年，玩家把一套${prop.name}（${prop.size}㎡）出租了。生成一个租客信息。
返回JSON：{"tenant_name":"租客姓名","tenant_desc":"租客简介10字","monthly_rent":${prop.monthly_rent}}`;

        const result = await callAISimple(prompt, '🔍 找租客...');
        if (result) {
            prop.tenant = result.tenant_name || '租客';
            if (result.monthly_rent) prop.monthly_rent = result.monthly_rent;
        } else {
            prop.tenant = '租客';
        }

        saveGameState();
        showToast(`已出租，每月收租${prop.monthly_rent}元`);
        openPropertyManagement();
    }
}

function moveToProperty(idx) {
    const properties = GAME_STATE.properties || [];
    const prop = properties[idx];
    if (!prop) return;

    if (prop.status === 'rent') {
        if (!confirm('这套房正在出租，搬过去住需要先退租客，确定吗？')) return;
        prop.status = 'empty';
        delete prop.tenant;
    }

    // 把当前住房放到房产列表
    const currentHome = GAME_STATE.home;
    if (currentHome && currentHome.type) {
        properties.push({
            name: currentHome.type,
            size: currentHome.size,
            price: currentHome.purchase_price || 0,
            purchase_year: currentHome.purchase_year || GAME_STATE.game_info?.year || 1985,
            desc: currentHome.description || '',
            icon: '🏠',
            status: 'empty'
        });
    }

    // 搬到新房
    GAME_STATE.home = {
        type: prop.name,
        size: prop.size,
        description: prop.desc || '',
        appliances: GAME_STATE.home?.appliances || [],
        purchase_price: prop.price,
        purchase_year: prop.purchase_year
    };

    // 从房产列表移除
    properties.splice(idx, 1);
    GAME_STATE.properties = properties;

    saveGameState();
    showToast(`搬进了${prop.name}！`);
    openPropertyManagement();
}

async function sellProperty(idx) {
    const properties = GAME_STATE.properties || [];
    const prop = properties[idx];
    if (!prop) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const yearsBought = Math.max(0, year - (prop.purchase_year || year));
    const appreciation = year >= 1998 ? 1.10 : (year >= 1995 ? 1.08 : 1.02);
    const marketValue = Math.floor(prop.price * Math.pow(appreciation, yearsBought));
    // 卖价有浮动
    const sellPrice = Math.floor(marketValue * (0.85 + Math.random() * 0.3));

    if (!confirm(`卖掉"${prop.name}"？\n\n买入价：${prop.price}元\n当前估值：${marketValue}元\n卖出价：${sellPrice}元\n${sellPrice > prop.price ? '赚了' + (sellPrice - prop.price) + '元！' : '亏了' + (prop.price - sellPrice) + '元...'}`)) return;

    if (prop.status === 'rent') {
        prop.status = 'empty';
        delete prop.tenant;
    }

    GAME_STATE.game_info.savings += sellPrice;
    properties.splice(idx, 1);
    GAME_STATE.properties = properties;

    // 记账
    if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
    GAME_STATE.ledger.income.push({ item: `卖房(${prop.name})`, amount: sellPrice });

    updateStatusBar();
    saveGameState();

    showToast(`卖了${prop.name}，得${sellPrice}元${sellPrice > prop.price ? '，赚了！' : ''}`);
    openPropertyManagement();
}

// 处理月度租金收入（在 localCalculateNextMonth 中调用）
function processRentalIncome() {
    const properties = GAME_STATE.properties || [];
    let totalRent = 0;
    let rentEvents = [];

    properties.forEach(prop => {
        if (prop.status !== 'rent') return;
        const rent = prop.monthly_rent || 0;

        // 10%概率出问题
        if (Math.random() < 0.10) {
            const problems = ['租客拖欠房租', '房子漏水要修', '租客跑了', '房子被投诉了'];
            const problem = problems[Math.floor(Math.random() * problems.length)];
            rentEvents.push(`😰 ${prop.name}：${problem}`);
            // 这个月没收到租
            return;
        }

        totalRent += rent;
    });

    if (totalRent > 0) {
        GAME_STATE.game_info.savings = (GAME_STATE.game_info.savings || 0) + totalRent;
        if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
        if (!GAME_STATE.ledger.income) GAME_STATE.ledger.income = [];
        GAME_STATE.ledger.income.push({ item: '房租收入', amount: totalRent });
    }

    if (rentEvents.length > 0) {
        if (!GAME_STATE.rental_events_this_month) GAME_STATE.rental_events_this_month = [];
        GAME_STATE.rental_events_this_month = rentEvents;
    }

    return totalRent;
}

// ========================================
// 帮配偶换工作
// ========================================
async function openPartnerJobModal() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const partner = isMale ? GAME_STATE.wife : GAME_STATE.husband;

    if (!GAME_STATE.random_partner_jobs || GAME_STATE.random_partner_jobs.length === 0) {
        const year = GAME_STATE.game_info?.year || 1985;
        const loc = GAME_STATE.game_info?.location || {};
        const cityName = `${loc.province || ''}${loc.city || ''}`;
        const currentJob = partner?.job || '无业';

        const prompt = `生成${year}年${cityName}的工作机会（3-5个），适合${partner?.age || 30}岁${isMale ? '女性' : '男性'}。
当前职业：${currentJob}，工龄${partner?.work_years || 0}年。
进厂方式要符合年代：
- 1950-1996：毕业分配、招工考试、子女顶替、师傅带徒弟、内部推荐
- 1980后：可以有个体户、私企招聘
返回JSON：{"random_partner_jobs":[{"name":"职位名","icon":"emoji","salary":月薪,"entry_method":"入职方式","desc":"描述","requirement":"要求或null"}]}`;

        const result = await callAISimple(prompt, `帮${g.partnerShort}找工作机会...`);

        if (result && result.random_partner_jobs) {
            GAME_STATE.random_partner_jobs = result.random_partner_jobs;
            saveGameState();
        } else {
            const baseSalary = (GAME_STATE.game_info?.year || 1985) < 1980 ? 35 :
                               (GAME_STATE.game_info?.year || 1985) < 1990 ? 80 : 300;
            GAME_STATE.random_partner_jobs = [
                { name: '工厂工人', icon: '🏭', salary: baseSalary, desc: '踏实稳定' },
                { name: '仓库管理', icon: '📦', salary: Math.floor(baseSalary * 0.9), desc: '轻松一些' },
                { name: '销售员', icon: '🛍️', salary: Math.floor(baseSalary * 1.2), desc: '活泛一些' }
            ];
        }
    }

    const jobs = GAME_STATE.random_partner_jobs;
    const currentJob = partner?.job || '无业';
    const currentSalary = partner?.salary || 0;

    let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:11px;color:#888;">${g.partnerShort}当前工作</div>
            <div style="font-size:13px;font-weight:bold;color:var(--title);margin-top:4px;">
                💼 ${currentJob} · ${currentSalary}元/月
            </div>
            ${partner?.work_years ? `<div style="font-size:10px;color:#888;margin-top:2px;">工龄${partner.work_years}年</div>` : ''}
        </div>
        <div style="font-size:11px;color:#888;margin-bottom:10px;">可选工作机会</div>
    `;

    jobs.forEach((job, idx) => {
        const salaryUp = (parseInt(job.salary) || 0) > currentSalary;
        html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:white;border:1.5px solid var(--border);border-radius:10px;margin-bottom:8px;">
                <div style="flex:1;">
                    <div style="display:flex;align-items:center;gap:6px;">
                        <span style="font-size:20px;">${job.icon || '💼'}</span>
                        <span style="font-weight:bold;color:var(--text);">${job.name}</span>
                        ${salaryUp ? '<span style="font-size:9px;background:#e8f5e8;color:#4a7c4a;padding:1px 4px;border-radius:4px;">涨薪</span>' : ''}
                    </div>
                    ${job.desc ? `<div style="font-size:10px;color:#888;margin-top:4px;">${job.desc}</div>` : ''}
                    ${job.entry_method ? `<div style="font-size:9px;color:#6080a0;margin-top:2px;">📋 ${job.entry_method}</div>` : ''}
                    ${job.requirement ? `<div style="font-size:9px;color:#c08030;margin-top:2px;">⚠️ ${job.requirement}</div>` : ''}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:12px;font-weight:bold;color:var(--success);">${job.salary || '?'}元/月</div>
                    <button class="btn small" style="margin-top:4px;" onclick="applyPartnerJob(${idx})">帮应聘</button>
                </div>
            </div>
        `;
    });

    document.getElementById('event-modal-title').innerHTML = `💼 帮${g.partnerShort}换工作 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_partner_jobs=[];openPartnerJobModal();" title="刷新">🔄</span>`;
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
    openModal('event-modal');
}

async function applyPartnerJob(jobIdx) {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const partner = isMale ? GAME_STATE.wife : GAME_STATE.husband;
    const jobs = GAME_STATE.random_partner_jobs || [];
    const job = jobs[jobIdx];
    if (!job) return;
    if (!useActionPoint(1)) return;

    closeModal('event-modal');

    let successRate = 45;
    successRate += Math.min((partner?.work_years || 0) * 3, 20);
    if ((GAME_STATE.you?.charm || 50) >= 70) successRate += 10;
    successRate = Math.min(successRate, 80);

    const isSuccess = Math.random() * 100 < successRate;
    const newSalary = parseInt(job.salary) || 0;

    const prompt = `玩家帮${g.partnerRole}${partner?.name || g.partnerShort}应聘新工作「${job.name}」。
${g.partnerShort}原工作：${partner?.job || '无业'}（${partner?.salary || 0}元/月）。
新工作：${job.name}（${newSalary}元/月）。
结果：${isSuccess ? '应聘成功' : '没成功'}。
生成换工作剧情（80-100字），第二人称视角。
返回JSON：{"title":"标题","content":"剧情","partner_reaction":"${g.partnerShort}的反应","your_feeling":"感受"}`;

    const result = await callAISimple(prompt, `帮${g.partnerShort}面试中...`);

    if (result) {
        if (isSuccess) {
            partner.previous_job = partner.job;
            partner.job = job.name;
            partner.salary = newSalary;
            partner.work_years = 0;
            partner.job_level = 1;
            partner.laid_off = false;
        }
        saveGameState();
        updateStatusBar();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        if (result.partner_reaction) {
            content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;">
                ${g.partnerEmoji} ${partner?.name || g.partnerShort}："${result.partner_reaction}"
            </div>`;
        }
        if (isSuccess) {
            content += `<div style="margin-top:10px;padding:10px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">
                🎉 换工作成功！<br>💼 新工作：${job.name}<br>💰 月薪：${newSalary}元
            </div>`;
            // 成功换工作加感情
            if (GAME_STATE.relationship) {
                GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 3);
            }
            saveGameState();
        } else {
            content += `<div style="margin-top:10px;padding:10px;background:#f5f5f5;border-radius:8px;font-size:11px;color:#888;">
                😔 这次没成功，下次再试试
            </div>`;
        }

        showSimpleModal(result.title || (isSuccess ? '🎉 换工作成功' : '😔 没成功'), content);
    } else {
        ACTION_POINTS += 1;
        updateStatusBar();
    }
}

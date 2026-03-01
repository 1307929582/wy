
// ========================================
// 1. 页面切换
// ========================================
function switchPage(pageName) {
    document.querySelectorAll('.tab-item').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.page === pageName);
    });
    renderPage(pageName);
}

// ========================================
// 2. 页面路由
// ========================================
function renderPage(pageName) {
    if (!GAME_STATE) return;
    const content = document.getElementById('main-content');

    switch (pageName) {
        case 'home': renderHomePage(content); break;
        case 'me': renderMePage(content); break;
        case 'family': renderFamilyPage(content); break;
        case 'relations': renderRelationsPage(content); break;
        case 'outside': renderOutsidePage(content); break;
        case 'assets': renderAssetsPage(content); break;
        default: renderHomePage(content);
    }

    content.scrollTop = 0;
}

function renderPartnerDiaryCard() {
    if (!GAME_STATE) return '';
    var pd = GAME_STATE.partner_diary;
    if (!pd || !pd.content) return '';
    var g2 = gc();
    var isMaleP = GAME_STATE.player_gender === 'male';
    var partner = isMaleP ? (GAME_STATE.wife || {}) : (GAME_STATE.husband || {});
    var partnerName = partner.name || g2.partnerShort;

    var html = '<div class="card diary-card" id="partner-diary-card" style="background:linear-gradient(135deg,#f0f5ff,#e8f0ff);border-color:#c0d0e8;">';
    html += '<div class="card-title collapsible-header" onclick="toggleCollapse(\'partner-diary-card\')">';
    html += '<div><span class="icon">💌</span><span>' + partnerName + '的日记</span>';
    html += '<span style="font-size:9px;color:#999;margin-left:6px;">偷偷看</span></div>';
    html += '<span class="toggle-icon">▼</span></div>';
    html += '<div class="collapsible-content" id="partner-diary-card-content"><div style="padding-top:8px;">';
    html += '<div style="font-size:10px;color:#8090a0;margin-bottom:6px;">📅 ' + (pd.date || '某日');
    if (pd.mood) html += ' · ' + pd.mood;
    html += '</div>';
    html += '<div style="font-size:12px;line-height:1.8;color:#4a5568;font-style:italic;">' + formatContent(pd.content) + '</div>';
    if (pd.secret_thought) {
        html += '<div style="margin-top:8px;padding:8px;background:rgba(100,130,180,0.1);border-radius:8px;font-size:11px;color:#6080a0;font-style:italic;">🤫 ' + pd.secret_thought + '</div>';
    }
    html += '</div></div></div>';
    return html;
}
function renderWorldUpdatesCard() {
    if (!GAME_STATE) return '';
    var gossipData = GAME_STATE.gossip || [];
    if (gossipData.length === 0) return '';

    var typeColors = {
        'family': '#c08030', 'love': '#e05080', 'conflict': '#d04040',
        'work': '#4080c0', 'life': '#50a050'
    };
    var typeLabels = {
        'family': '👨‍👩‍👧', 'love': '💕', 'conflict': '💥',
        'work': '💼', 'life': '🏠'
    };

    var html = '<div class="card" id="world-updates-card">';
    html += '<div class="card-title collapsible-header" onclick="toggleCollapse(\'world-updates-card\')">';
    html += '<div><span class="icon">🌍</span><span>身边的事</span>';
    html += '<span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(' + gossipData.length + '条)</span></div>';
    html += '<span class="toggle-icon">▼</span></div>';
    html += '<div class="collapsible-content" id="world-updates-card-content"><div style="padding-top:8px;">';

    gossipData.forEach(function(item) {
        if (typeof item === 'string') {
            html += '<div style="display:flex;gap:6px;margin-bottom:6px;font-size:11px;">';
            html += '<span style="color:var(--highlight-color);">💬</span>';
            html += '<span>' + item + '</span></div>';
        } else {
            var color = typeColors[item.type] || '#888';
            var icon = item.emoji || typeLabels[item.type] || '📌';
            html += '<div style="display:flex;gap:8px;padding:8px 0;border-bottom:1px dashed var(--border);">';
            html += '<div style="font-size:16px;flex-shrink:0;">' + icon + '</div>';
            html += '<div style="flex:1;">';
            html += '<span style="font-size:11px;font-weight:bold;color:' + color + ';">' + (item.name || '某人') + '</span>';
            html += '<span style="font-size:11px;color:var(--text);"> — ' + (item.event || '') + '</span>';
            if (item.impact) {
                html += '<div style="font-size:10px;color:#a08050;margin-top:3px;">💡 ' + item.impact + '</div>';
            }
            html += '</div></div>';
        }
    });

    html += '</div></div></div>';
    return html;
}

// ========================================
    // 渲染首页（优化版 - 4张卡片）
    // ========================================
    function renderHomePage(container) {
            const g = gc();
            const isMale = GAME_STATE?.player_gender === 'male';

            const state = GAME_STATE;
            const info = state.game_info || {};
            const you = state.you || {};
            const partner = isMale ? (state.wife || state.husband || {}) : (state.husband || {});
            const rel = state.relationship || {};
            const story = state.monthly_story || {};
            const events = state.daily_events || [];
            const eraNews = state.era_news || [];
            const year = info.year || 1985;

            container.innerHTML = `
                    <!-- 生成设置卡片 -->
        <div class="card" style="background:linear-gradient(135deg,#f8f8ff,#f0f5ff);border-color:#d0d8e8;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                    <div style="font-size:12px;font-weight:bold;color:#6080a0;">⚙️ 下月生成设置</div>
                    <div style="font-size:10px;color:#888;margin-top:4px;">
                        已选 <span style="color:var(--title);font-weight:bold;">${getMonthlySettingsCount()}</span> 项
                        · 勾选越多越慢
                    </div>
                </div>
                <button class="btn small secondary" onclick="openMonthlySettingsModal()">设置</button>
            </div>
        </div>
                    

        <!-- 卡片1：我们的状态 -->
        <div class="card">
            <div class="card-title">
                <span class="icon">💑</span>
                <span>我们</span>
                <!-- 时代新闻入口 -->
                <span style="margin-left:auto;font-size:16px;cursor:pointer;" onclick="playNews()" title="听${year < 1980 ? '广播' : '新闻'}">
                    ${year < 1980 ? '📻' : '📺'}
                </span>
            </div>
            <div style="display:flex;justify-content:space-around;align-items:center;padding:8px 0;">
                <div style="text-align:center;">
                    ${getSelfAvatarHTML(45)}
                    <div style="font-size:11px;font-weight:bold;color:var(--title);margin-top:4px;">${you.name || '我'}</div>
                    <div style="font-size:18px;margin-top:2px;">${you.mood || '😊'}</div>
                </div>
                <div style="text-align:center;">
                    <div style="font-size:24px;margin-bottom:4px;" class="heartbeat">${getLoveEmoji(rel.love_value)}</div>
                    <div style="font-size:10px;color:var(--title);">${rel.status || '平淡'}</div>
                </div>
                <div style="text-align:center;">
                    ${getPartnerAvatarHTML(45)}
                    <div style="font-size:11px;font-weight:bold;color:var(--title);margin-top:4px;">${partner.name || g.partnerShort}</div>
                    <div style="font-size:18px;margin-top:2px;">${partner.mood || '😊'}</div>
                </div>
            </div>
            <!-- 感情条 -->
            <div style="margin-top:8px;">
                ${renderProgressBar(rel.love_value || 50, { label: '💕 感情', type: 'love' })}
                <div style="margin-top:5px;">
                    ${renderProgressBar(rel.harmony_value || 50, { label: '🤝 默契', type: 'harmony' })}
                </div>
            </div>
        </div>
        
        <!-- 卡片2：本月故事（含本月要事） -->
        <div class="card">
            <div class="card-title">
                <span class="icon">📖</span>
                <span>${story.title || '本月故事'}</span>
                <span style="margin-left:auto;font-size:9px;color:#999;font-weight:normal;">${year}年${info.month || 1}月</span>
            </div>
            <div style="font-size:12px;line-height:1.9;color:var(--text);">
                ${formatContent(story.content || '平淡的一个月过去了...')}
            </div>
            
            <!-- 本月要事（内嵌可折叠） -->
            ${events.length > 0 ? `
            <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--border);">
                <div style="font-size:11px;color:var(--title);cursor:pointer;display:flex;justify-content:space-between;align-items:center;" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'; this.querySelector('.arrow').textContent = this.nextElementSibling.style.display === 'none' ? '▶' : '▼';">
                    <span>📌 本月要事 (${events.length})</span>
                    <span class="arrow" style="font-size:10px;">▼</span>
                </div>
                <div style="font-size:11px;line-height:1.8;padding-top:8px;">
                    ${events.map(e => `<div style="display:flex;gap:6px;margin-bottom:4px;"><span style="color:var(--accent);">•</span><span>${e}</span></div>`).join('')}
                </div>
            </div>
            ` : ''}
        </div>
        
        <!-- 卡片3：我的日记 -->
        <div class="card diary-card" id="diary-card">
            <div class="card-title collapsible-header" onclick="toggleCollapse('diary-card')">
                <div><span class="icon">📔</span><span>我的日记</span></div>
                <span class="toggle-icon">▼</span>
            </div>
            <div class="collapsible-content" id="diary-card-content">
                <div style="padding-top:8px;">
                    <div style="font-size:10px;color:#a08050;margin-bottom:6px;">
                        📅 ${you.diary?.date || '某日'} ${you.diary?.weather ? '· ' + you.diary.weather : ''}
                    </div>
                    <div style="font-size:12px;line-height:1.8;color:#5c4747;">
                        ${formatContent(you.diary?.content || '今天没什么特别的...')}
                    </div>
                    ${you.diary?.secret_thought ? `
                        <div style="margin-top:8px;padding:8px;background:rgba(200,138,138,0.1);border-radius:8px;font-size:11px;color:#a07070;font-style:italic;">
                            🤫 ${you.diary.secret_thought}
                        </div>
                    ` : ''}
                    ${you.diary?.wish ? `
                        <div style="margin-top:6px;font-size:11px;color:var(--title);">
                            ⭐ 心愿：${you.diary.wish}
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
        ${renderPartnerDiaryCard()}
        
        <!-- 卡片4：操作按钮 -->
        <div class="card" style="background:linear-gradient(135deg,#fff8f8,#fff0f0);">
            <div style="text-align:center;margin-bottom:10px;">
                <span style="font-size:11px;color:#999;">⚡ 剩余行动力：${ACTION_POINTS}/${GAME_CONFIG.MAX_ACTION_POINTS}</span>
            </div>
            <div class="btn-group">
                <button class="btn secondary" onclick="openPlanModal()">📝 规划下月</button>
                <button class="btn glow" onclick="nextMonth()">▶️ 下一月</button>
            </div>
        </div>
    `;
        }

// ========================================
// 3. 更新顶部状态栏
// ========================================
function updateStatusBar() {
    if (!GAME_STATE) return;
    const info = GAME_STATE.game_info;
    const rel = GAME_STATE.relationship;

    const year = info?.year || 1985;
    const month = info?.month || 1;
    document.getElementById('current-date').textContent = `${year}年${month}月`;
    document.getElementById('current-money').textContent = formatMoney(info?.savings) + '元';
    document.getElementById('action-points').textContent = ACTION_POINTS + '/' + GAME_CONFIG.MAX_ACTION_POINTS;

    const loveValue = rel?.love_value || 50;
    const loveLevelEl = document.getElementById('love-level');
    const loveStatusEl = document.getElementById('love-status');

    if (loveValue >= 60) { loveLevelEl.textContent = '💚'; loveStatusEl.className = 'status-item'; }
    else if (loveValue >= 40) { loveLevelEl.textContent = '💛'; loveStatusEl.className = 'status-item warning'; }
    else { loveLevelEl.textContent = '💔'; loveStatusEl.className = 'status-item danger'; }
}

// ========================================
// 16. 年代标签
// ========================================
function getEraTag(year) {
    if (year < 1953) return '建国初期';
    if (year < 1958) return '社会主义改造';
    if (year < 1962) return '大跃进时期';
    if (year < 1966) return '调整恢复';
    if (year < 1969) return '文革初期';
    if (year < 1977) return '文革时期';
    if (year < 1979) return '拨乱反正';
    if (year < 1984) return '改革开放初期';
    if (year < 1990) return '改革开放';
    if (year < 1993) return '南巡讲话后';
    return '市场经济';
}

// ========================================
// 17. 感情emoji
// ========================================
function getLoveEmoji(loveValue) {
    const value = loveValue || 50;
    if (value >= 80) return '💕';
    if (value >= 60) return '❤️';
    if (value >= 40) return '💛';
    if (value >= 20) return '💔';
    return '🖤';
}

// ========================================
// 18. 进度条样式类
// ========================================
function getProgressClass(value) {
    const v = value || 50;
    if (v >= 60) return 'love';
    if (v >= 40) return 'warning';
    return 'danger';
}

// ========================================
// 19-20. 新闻系统
// ========================================
function getNewsInfo() {
    const year = GAME_STATE.game_info?.year || 1985;
    const isRural = ['农村', '乡镇'].includes(GAME_STATE.game_info?.location?.type);

    if (year < 1980) {
        return isRural
            ? { icon: '📢', title: '村口大喇叭', subtitle: '村头大喇叭天天响' }
            : { icon: '📻', title: '街道广播站', subtitle: '每天早晚广播时间' };
    }
    return { icon: '📺', title: year < 1990 ? '新闻联播' : '今日要闻', subtitle: '晚上七点，新闻联播' };
}

function playNews() {
    const news = GAME_STATE.era_news || [];
    const info = getNewsInfo();

    let html = `<div style="text-align:center;margin-bottom:15px;">
        <div style="font-size:40px;">${info.icon}</div>
        <div style="font-size:12px;color:#888;margin-top:5px;">${info.subtitle}</div>
    </div>`;

    html += `<div style="background:#faf8f0;padding:12px;border-radius:8px;font-size:12px;line-height:2;">`;
    news.forEach(n => {
        html += `<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px dashed #e0d0a0;">📰 ${n}</div>`;
    });
    html += `</div>`;

    document.getElementById('event-modal-title').textContent = info.title;
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn" onclick="closeModal('event-modal')">关掉</button>`;
    openModal('event-modal');
}

// ========================================
// 21-22. 成分系统
// ========================================
function getClassColor(classStatus) {
    const colors = {
        '地主': '#c04040', '富农': '#c06040', '中农': '#808040',
        '贫农': '#408040', '工人': '#406080', '革命干部': '#804040',
        '革命军人': '#804040', '知识分子': '#606080'
    };
    return colors[classStatus] || '#666';
}

function getClassEffect(background, year) {
    const classStatus = background?.class_status || '贫农';

    if (year >= 1978) {
        return '改革开放了，成分已经不重要了，靠本事吃饭！';
    }

    if (year >= 1966 && year < 1977) {
        const effects = {
            '地主': '成分不好，处处受限，要夹着尾巴做人',
            '富农': '成分不好，很多机会轮不到你',
            '中农': '成分一般，小心谨慎为好',
            '贫农': '根正苗红，政治上没问题',
            '工人': '工人阶级，光荣！',
            '革命干部': '革命家庭，很吃香',
            '革命军人': '军属光荣，受人尊敬',
            '知识分子': '臭老九，这年头不好过'
        };
        return effects[classStatus] || '普通人家';
    }

    const effects = {
        '地主': '成分不好，要积极改造',
        '富农': '成分不太好，要注意表现',
        '中农': '成分一般，过得去',
        '贫农': '贫下中农，政治可靠',
        '工人': '工人阶级，领导一切',
        '革命干部': '干部家庭，有优势',
        '革命军人': '光荣军属',
        '知识分子': '知识分子，要为人民服务'
    };
    return effects[classStatus] || '普通人家';
}

// ========================================
// 9. 家庭成员小卡片
// ========================================
function renderFamilyMemberMini(member, title, type, defaultEmoji) {
    if (!member) {
        return `<div style="flex:1;background:#f8f8f8;border-radius:8px;padding:8px;text-align:center;opacity:0.5;">
        <div style="font-size:18px;">${defaultEmoji}</div>
        <div style="font-size:10px;color:#ccc;">${title}</div>
    </div>`;
    }
    const isDeceased = member.status === '已故';
    return `<div style="flex:1;background:white;border:1px solid var(--border-color);border-radius:8px;padding:8px;text-align:center;cursor:pointer;${isDeceased ? 'opacity:0.6;' : ''}" onclick="showDetailModal('${type}', null)">
        <div style="font-size:18px;">${isDeceased ? '🪦' : defaultEmoji}</div>
        <div style="font-size:11px;font-weight:bold;">
    ${member.name || title}
    ${(GAME_STATE.game_info?.year || 1985) < 1985 && member.class_status ? `<span style="font-size:8px;color:#888;font-weight:normal;">【${member.class_status}】</span>` : ''}
</div>
        <div style="font-size:9px;color:#888;">${isDeceased ? '已故' : (member.age || '?') + '岁'}</div>
    </div>`;
}

// ========================================
// 10. 家庭互动按钮
// ========================================
function renderFamilyInteractionButtons(familyType, distance, interactions) {
    const g = gc();

    if (interactions && interactions.length >= 2) {
        return interactions.slice(0, 2).map(action => `
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, '${action.id}', '${escapeHtml(action.name)}')">
                ${action.icon || '💬'} ${action.name}
            </button>
        `).join('') + `
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('${familyType}')">
                ✏️ 自定义
            </button>
        `;
    }

    const targetName = familyType === 'in_laws' ? g.inLawsTitle : g.parentsTitle;

    if (distance === '住一起' || distance === '同住') {
        return `
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'chat', '聊聊天')">💬 聊聊天</button>
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'help', '帮忙干活')">🙏 帮忙</button>
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('${familyType}')">✏️ 自定义</button>
        `;
    } else if (distance === '同村' || distance === '同城') {
        return `
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'visit', '去看看')">🚶 去看看</button>
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'gift', '带点东西')">🎁 带东西</button>
            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('${familyType}')">✏️ 自定义</button>
        `;
    } else {
        const year = GAME_STATE.game_info?.year || 1985;
        if (year >= 1990) {
            return `
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'call', '打电话')">📞 打电话</button>
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'money', '寄钱')">💵 寄钱</button>
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('${familyType}')">✏️ 自定义</button>
            `;
        } else {
            return `
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'letter', '写信')">✉️ 写信</button>
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('${familyType}', null, 'money', '寄钱')">💵 寄钱</button>
                <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('${familyType}')">✏️ 自定义</button>
            `;
        }
    }
}
// ========================================
// 11. 生育状态区域
// ========================================
function renderFertilitySection() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const you = GAME_STATE.you || {};
    const wife = GAME_STATE.wife || {};
    const femalePerson = isMale ? wife : you;
    const status = femalePerson?.pregnancy_status || '无';
    const targetName = isMale ? (wife.name || '她') : '';

    forceCorrectPregnancyState();

    const correctedStatus = femalePerson?.pregnancy_status || '无';

    let monthsSinceLastBirth = 9999;
    let yearsLeft = 0;
    if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
        const year = GAME_STATE.game_info?.year || 1985;
        const month = GAME_STATE.game_info?.month || 1;
        monthsSinceLastBirth = (year - GAME_STATE.last_birth_year) * 12 +
            (month - GAME_STATE.last_birth_month);
        yearsLeft = Math.ceil((36 - monthsSinceLastBirth) / 12);
    }

    if (correctedStatus.includes('怀孕') || correctedStatus === '刚怀上') {
        const pMonth = femalePerson.pregnancy_month || 1;
        return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:linear-gradient(135deg,#fff0f5,#ffe8f0);border-radius:10px;">
            <div>
                <div style="font-size:13px;font-weight:bold;color:var(--title);">
                    🤰 ${isMale ? targetName : ''}${correctedStatus}
                </div>
                <div style="font-size:10px;color:#888;margin-top:2px;">
                    预产期还有约${Math.max(1, 10 - pMonth)}个月
                </div>
            </div>
            <div style="display:flex;gap:6px;">
                ${isMale
                    ? `<button class="btn small" onclick="accompanyPrenatalCheckup()">🏥 陪产检</button>`
                    : `<button class="btn small" onclick="goForPrenatalCheckup()">🏥 产检</button>`
                }
                ${pMonth < 7
                    ? `<button class="btn small secondary" style="color:#a05050;" onclick="considerAbortion()">💊 终止</button>`
                    : ''
                }
            </div>
        </div>`;
    }

    if (correctedStatus === '坐月子') {
        const postMonth = femalePerson.postpartum_month || 1;
        return `
        <div style="padding:10px;background:linear-gradient(135deg,#fff8f0,#fff0e8);border-radius:10px;">
            <div style="font-size:13px;font-weight:bold;color:#a08050;">
                🍼 ${isMale ? targetName + '在' : ''}坐月子中
            </div>
            <div style="font-size:10px;color:#888;margin-top:4px;">
                第${postMonth}个月，还需好好休养
            </div>
            <div class="progress-bar" style="height:6px;margin-top:8px;">
                <div class="fill warning" style="width:${Math.min(postMonth / 3 * 100, 100)}%"></div>
            </div>
        </div>`;
    }

    if (isInPostpartumPeriod()) {
        return `
        <div style="padding:10px;background:#fff8f0;border-radius:10px;">
            <div style="font-size:12px;color:#a08050;font-weight:bold;">
                🛡️ ${isMale ? targetName : ''}产后恢复期
            </div>
            <div style="font-size:10px;color:#888;margin-top:4px;">
                身体还在恢复，${yearsLeft > 0 ? `还需约${yearsLeft}年` : '快恢复了'}
            </div>
            ${monthsSinceLastBirth < 36 ? `
            <div class="progress-bar" style="height:6px;margin-top:8px;">
                <div class="fill skill" style="width:${Math.min(monthsSinceLastBirth / 36 * 100, 100)}%"></div>
            </div>
            <div style="font-size:9px;color:#aaa;margin-top:4px;text-align:right;">
                恢复 ${Math.floor(monthsSinceLastBirth / 36 * 100)}%
            </div>` : ''}
        </div>`;
    }

    return `
    <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;">👶 <strong>生育${isMale ? '计划' : '策略'}：</strong></span>
        <select class="input-field" style="font-size:11px;padding:6px 10px;width:auto;border-radius:15px;" onchange="changeBirthStrategy(this.value)">
            <option value="natural" ${(!you.birth_strategy || you.birth_strategy === 'natural') ? 'selected' : ''}>顺其自然</option>
            <option value="avoid" ${you.birth_strategy === 'avoid' ? 'selected' : ''}>${isMale ? '暂时不要' : '尽量避孕'}</option>
            <option value="trying" ${you.birth_strategy === 'trying' ? 'selected' : ''}>${isMale ? '想要孩子' : '努力造人'}</option>
        </select>
    </div>`;
}

// ========================================
// 12. 获取怀孕状态
// ========================================
function getPregnancyStatus() {
    const isMale = GAME_STATE?.player_gender === 'male';
    if (isMale) {
        const wife = GAME_STATE.wife || {};
        return wife.pregnancy_status && wife.pregnancy_status !== '无' ? wife.pregnancy_status : null;
    } else {
        const you = GAME_STATE.you || {};
        return you.pregnancy_status && you.pregnancy_status !== '无' ? you.pregnancy_status : null;
    }
}

// ========================================
// 14. 兄弟姐妹详情
// ========================================
function showSiblingDetail(type, idx) {
    const isMale = GAME_STATE?.player_gender === 'male';
    let siblings;
    if (type === 'partner') {
        siblings = isMale ? (GAME_STATE.wife_siblings || []) : (GAME_STATE.husband_siblings || []);
    } else if (type === 'mine') {
        siblings = GAME_STATE.my_siblings || [];
    } else {
        siblings = type === 'husband' ? (GAME_STATE.husband_siblings || []) : (GAME_STATE.my_siblings || []);
    }

    const s = siblings[idx];
    if (!s) return;

    document.getElementById('person-modal-title').innerHTML = `${s.gender === '女' ? '👩' : '👨'} ${s.name}`;
    document.getElementById('person-modal-body').innerHTML = `
        <div style="font-size:12px;line-height:1.9;">
            <p><strong>称呼：</strong>${s.relation}</p>
            <p><strong>年龄：</strong>${s.age || '?'}岁</p>
            ${s.spouse ? `<p><strong>配偶：</strong>${s.spouse}</p>` : ''}
            ${s.children ? `<p><strong>孩子：</strong>${s.children}个</p>` : ''}
            ${s.job ? `<p><strong>工作：</strong>${s.job}</p>` : ''}
            ${s.personality ? `<p><strong>性格：</strong>${s.personality}</p>` : ''}
            ${s.relationship !== undefined ? `<p><strong>关系：</strong>${s.relationship}/100</p>` : ''}
        </div>
    `;
    openModal('person-modal');
}

// ========================================
// 15. 朋友详情
// ========================================
function showFriendDetail(idx) {
    const f = (GAME_STATE.friends || [])[idx];
    if (!f) return;

    document.getElementById('person-modal-title').innerHTML = `👩 ${f.name}`;
    document.getElementById('person-modal-body').innerHTML = `
        <div style="font-size:12px;line-height:1.9;">
            <p><strong>关系：</strong>${f.relation || '朋友'}</p>
            <p><strong>年龄：</strong>${f.age || '?'}岁</p>
            ${f.job ? `<p><strong>工作：</strong>${f.job}</p>` : ''}
            ${f.personality ? `<p><strong>性格：</strong>${f.personality}</p>` : ''}
            <p><strong>好感度：</strong>${f.favorability || 50}/100</p>
            ${f.how_we_met ? `<p><strong>怎么认识的：</strong>${f.how_we_met}</p>` : ''}
        </div>
    `;
    openModal('person-modal');
}
function showDetailModal(type, id) {
        if (!GAME_STATE) return;

        let title = '', body = '';

        switch (type) {
            case 'you': {
    const you = GAME_STATE.you;
    title = `${gc().selfEmoji} ${you.name}（我）`;
    body = `<div style="text-align:center;margin-bottom:12px;">${getSelfAvatarHTML(70)}</div>
<div style="font-size:12px;line-height:1.9;">
    <p><strong>年龄：</strong>${you.age}岁</p>
    <p><strong>外貌：</strong>${you.appearance || '普通'}</p>
    <p><strong>职业：</strong>${you.job || '无业'}</p>
    <p><strong>月收入：</strong>${you.salary || 0}元</p>
    <p><strong>健康：</strong>${you.health || '健康'}</p>
    <p><strong>性格：</strong></p>
    <div>${(you.personality || ['未知']).map(p => '<span class="trait-tag">' + p + '</span>').join('')}</div>
</div>`;
    break;
}


            case 'wife': {
    const wife = GAME_STATE.wife || {};
    title = `👩 ${wife.name || '妻子'}`;
    body = `<div style="text-align:center;margin-bottom:12px;">${getAvatarHTML('wife', 70)}</div>
<div style="font-size:12px;line-height:1.9;">
    <p><strong>年龄：</strong>${wife.age || '?'}岁</p>
    <p><strong>外貌：</strong>${wife.appearance || '普通'}</p>
    <p><strong>职业：</strong>${wife.job || '无业'}</p>
    <p><strong>月收入：</strong>${wife.salary || 0}元</p>
    <p><strong>健康：</strong>${wife.health || '健康'}</p>
    <p><strong>性格：</strong></p>
    <div>${(wife.personality || []).map(p => '<span class="trait-tag">' + p + '</span>').join('')}</div>
</div>`;
    break;
}


            case 'husband': {
                const h = GAME_STATE.husband;
                title = `👨 ${h.name}（${gc().partnerRole}）`;
                body = `<div style="text-align:center;margin-bottom:12px;">${getAvatarHTML('husband', 70)}</div>
                <div style="font-size:12px;line-height:1.9;">
                    <p><strong>年龄：</strong>${h.age}岁</p>
                    <p><strong>职业：</strong>${h.job || '无业'}</p>
                    <p><strong>月收入：</strong>${h.salary || 0}元</p>
                    <p><strong>健康：</strong>${h.health || '健康'}</p>
                    <p><strong>外貌：</strong>${h.appearance || '普通'}</p>
                    <p><strong>性格：</strong></p>
                    <div>${(h.personality || []).map(p => `<span class="trait-tag">${p}</span>`).join('')}</div>
                </div>`;
                break;
            }

            case 'child': {
                const children = GAME_STATE.family?.children || GAME_STATE.children || [];
                const idx = parseInt(id);
                if (!children[idx]) return;
                const c = children[idx];

                const getTalentLevel = (val) => {
                    if (val >= 80) return '优秀';
                    if (val >= 60) return '良好';
                    if (val >= 40) return '一般';
                    return '较弱';
                };

                title = `${c.gender === '男' ? '👦' : '👧'} ${c.name}`;
                body = `<div style="font-size:12px;line-height:1.9;">
                <p><strong>年龄：</strong>${c.age || '0岁'}</p>
                <p><strong>性别：</strong>${c.gender || '未知'}</p>
                <p><strong>健康：</strong>${c.health || '健康'}</p>
                ${c.personality ? `<p><strong>性格：</strong>${Array.isArray(c.personality) ? c.personality.join('、') : c.personality}</p>` : ''}
                ${c.study_status ? `<p><strong>学业：</strong>${c.study_status}</p>` : ''}
                ${c.education_level ? `<p><strong>学历：</strong>${c.education_level}</p>` : ''}
                ${c.talent ? `
                <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);">
                    <p style="margin-bottom:6px;"><strong>天赋属性：</strong></p>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11px;">
                        <div>🧠 智力：${c.talent.intelligence || 50}（${getTalentLevel(c.talent.intelligence)}）</div>
                        <div>🎨 艺术：${c.talent.art || 50}（${getTalentLevel(c.talent.art)}）</div>
                        <div>⚽ 体育：${c.talent.sports || 50}（${getTalentLevel(c.talent.sports)}）</div>
                        <div>💗 情商：${c.talent.emotion || 50}（${getTalentLevel(c.talent.emotion)}）</div>
                    </div>
                </div>` : ''}
                ${c.relationship_with_parents ? `<p style="margin-top:6px;"><strong>与父母关系：</strong>${c.relationship_with_parents}/100</p>` : ''}
            </div>`;
                break;
            }

            case 'neighbor': {
                const neighbors = GAME_STATE.neighbors || [];
                const idx = parseInt(id);
                if (!neighbors[idx]) return;
                const n = neighbors[idx];

                title = `👤 ${n.name || '邻居'}`;
                body = `<div style="font-size:12px;line-height:1.9;">
                <p><strong>称呼：</strong>${n.relation || '邻居'}</p>
                <p><strong>年龄：</strong>${n.age || '?'}岁</p>
                <p><strong>性格：</strong>${n.personality || n.description || '不太了解'}</p>
                <p><strong>好感度：</strong>${n.favorability || 50}/100</p>
            </div>`;
                break;
            }

            case 'father_in_law':
            case 'mother_in_law':
            case 'father':
            case 'mother': {
                let member = null, memberTitle = '', emoji = '👤';

                if (type === 'father_in_law') {
    const isMaleD = GAME_STATE?.player_gender === 'male';
    member = GAME_STATE.family?.in_laws?.father_in_law;
    memberTitle = isMaleD ? '岳父' : '公公'; emoji = '👴';
} else if (type === 'mother_in_law') {
    const isMaleD = GAME_STATE?.player_gender === 'male';
    member = GAME_STATE.family?.in_laws?.mother_in_law;
    memberTitle = isMaleD ? '岳母' : '婆婆'; emoji = '👵';
} else if (type === 'father') {
                    member = GAME_STATE.family?.parents?.father;
                    memberTitle = '爸爸'; emoji = '👨‍🦳';
                } else if (type === 'mother') {
                    member = GAME_STATE.family?.parents?.mother;
                    memberTitle = '妈妈'; emoji = '👩‍🦳';
                }

                if (!member) {
                    showToast('没有这个人的信息');
                    return;
                }

                const isDeceased = member.status === '已故';

                title = `${emoji} ${memberTitle}`;
                body = `
                <div style="text-align:center;margin-bottom:15px;">
                    <div style="font-size:50px;">${isDeceased ? '🪦' : emoji}</div>
                </div>
                <div style="font-size:12px;line-height:1.9;">
                    <p><strong>姓名：</strong>${member.name || '未知'}</p>
                    <p><strong>年龄：</strong>${isDeceased ? '已故' : (member.age || '?') + '岁'}</p>
                    <p><strong>状态：</strong>${member.status || '健在'}</p>
                    ${member.personality ? `<p><strong>性格：</strong>${member.personality}</p>` : ''}
                </div>`;
                break;
            }
        }

        if (title && body) {
            document.getElementById('person-modal-title').innerHTML = title;
            document.getElementById('person-modal-body').innerHTML = body;
            openModal('person-modal');
        }
    }

function renderMePage(container) {
            const isMale = GAME_STATE?.player_gender === 'male';
            const you = GAME_STATE.you || {};

            const info = GAME_STATE.game_info || {};
            const skills = you.skills || [];
            const cycle = you.cycle || {};
            const year = info.year || 1985;

            // 生成生理周期指示器
            let cycleIndicator = '';
            if (cycle.length) {
                const days = [];
                for (let i = 1; i <= Math.min(cycle.length, 28); i++) {
                    let cls = 'cycle-day';
                    if (i <= 7) cls += ' period';
                    else if (i >= 12 && i <= 16) cls += ' ovulation';
                    else cls += ' safe';
                    if (i === cycle.current_day) cls += ' current';
                    days.push(`<div class="${cls}" title="第${i}天"></div>`);
                }
                cycleIndicator = `<div class="cycle-indicator">${days.join('')}</div>`;
            }

           // 🆕 预计算：是否应该显示生理期
           // 🆕 预计算：是否应该显示生理期
           let shouldShowCycle = false;
           if (gc().hasMenstruation && cycle.length && GAME_STATE.player_gender !== 'male') {
               // 🆕 用统一函数判断：怀孕中或产后期都不显示
               shouldShowCycle = !isActuallyPregnant() && !isInPostpartumPeriod();
           }

            const classEffect = getClassEffect(you.family_background, year);

            container.innerHTML = `
               <!-- 卡片1：我的档案 -->
        <div class="card">
            <div class="card-title"><span class="icon">${gc().selfEmoji}</span><span>我的档案</span></div>

            <!-- 主体：左头像 + 右信息 -->
<div style="display:flex;gap:12px;align-items:flex-start;">
    <!-- 左：头像 -->
    <div style="text-align:center;flex-shrink:0;">
        ${getSelfAvatarHTML(60)}
        <div style="font-size:9px;color:#999;margin-top:4px;">换头像</div>
    </div>
    
    <!-- 右：基本信息 -->
    <div style="flex:1;font-size:11px;line-height:1.9;">
        <div style="font-size:14px;font-weight:bold;color:var(--title-color);">
    ${you.name || '我'}，${you.age || 25}岁
    ${year < 1985 && you.family_background?.class_status && !['香港', '澳门', '台湾'].some(r => (GAME_STATE.game_info?.location?.city || '').includes(r)) ? `<span style="font-size:10px;color:#888;font-weight:normal;margin-left:6px;">【${you.family_background.class_status}/${you.family_background?.political_status || '群众'}】</span>` : ''}
</div>
        <div style="font-size:11px;color:#666;margin-top:2px;">✨ ${you.appearance || '普通长相'}</div>
        <div>💼 ${you.job || '无业'}${you.job_level ? ` (${you.job_level}级)` : ''}</div>
        <div>💰 ${you.salary || 0}元/月</div>
        <div>✨ 魅力 ${you.charm || 50}/100 ${(you.charm || 50) >= 70 ? '<span style="font-size:9px;color:var(--success-color);">（社交有加成）</span>' : ''}</div>
    </div>
</div>

<!-- 衣柜横条（仅女线显示） -->
${!isMale ? `
<div style="margin-top:10px;padding:8px 12px;background:linear-gradient(135deg,#fff8f8,#fff0f5);border:1px solid var(--border-color);border-radius:8px;display:flex;align-items:center;justify-content:space-between;">
    <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:20px;">${you.current_outfit?.icon || '👚'}</span>
        <div>
            <div style="font-size:11px;font-weight:bold;color:var(--text-color);">${you.current_outfit?.name || '普通衣服'}</div>
            <div style="font-size:9px;color:#888;">衣柜 ${(GAME_STATE.wardrobe || []).length} 件</div>
        </div>
    </div>
    <button class="btn small" onclick="openWardrobeModal()">打开 ▶</button>
</div>
` : ''}


          
            
            <!-- 性格 -->
            <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border-color);">
                <span style="font-size:11px;color:#888;">性格：</span>
                ${(you.personality || ['未知']).map(p => `<span class="trait-tag">${p}</span>`).join('')}
            </div>
        </div>

        
        <!-- 卡片2：身心状态 -->
        <div class="card">
            <div class="card-title"><span class="icon">💖</span><span>身心状态</span></div>
            
            <!-- 心情 -->
            <div style="display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px dashed var(--border-color);">
                <span style="font-size:32px;">${you.mood || '😐'}</span>
                <div style="flex:1;">
                    <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
                        <span style="color:var(--title-color);font-weight:bold;">${you.mood_text || '心情一般'}</span>
                        <span style="color:#888;">${you.mood_value || 50}/100</span>
                    </div>
                    <div class="progress-bar">
                        <div class="fill mood" style="width:${you.mood_value || 50}%"></div>
                    </div>
                </div>
            </div>
            
            <!-- 健康 -->
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px dashed var(--border-color);">
                <div style="font-size:12px;">
                    ❤️ <strong>健康：</strong>
                    <span style="color:${you.health === '健康' ? 'var(--success-color)' : 'var(--danger-color)'};">
                        ${you.health || '健康'}
                    </span>
                    ${you.health_detail?.diseases?.length > 0 ?
                    `<span style="font-size:10px;color:#999;">（${you.health_detail.diseases.join('、')}）</span>` : ''}
                </div>
                ${you.health !== '健康' && you.health_detail?.diseases?.length > 0 ?
                    `<button class="btn small" onclick="goToHospital()">🏥 看病</button>` : ''}
            </div>
            
           <!-- 生理期（仅女性） -->
${shouldShowCycle ? `
<div style="padding:12px 0;border-bottom:1px dashed var(--border);">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:12px;">🌸 <strong>生理期：</strong>第 ${cycle.current_day || '?'} 天</span>
        <span style="font-size:10px;padding:3px 10px;border-radius:12px;background:${cycle.phase === '月事期' ? '#ffe0e0' :
                        cycle.phase === '排卵期' ? '#ffe0f0' : '#e0f0e0'
                    };color:${cycle.phase === '月事期' ? '#c06060' :
                        cycle.phase === '排卵期' ? '#c060a0' : '#60a060'
                    };">
            ${cycle.phase || '安全期'}
        </span>
    </div>
    ${cycleIndicator}
    <div style="font-size:9px;color:#aaa;margin-top:4px;">🔴月事期 🟢安全期 🩷排卵期 ⭕今天</div>
</div>
` : ''}



            
           <!-- 生育状态 -->
<div style="padding-top:12px;">
    ${renderFertilitySection()}
</div>
</div>
                        <!-- 生活技艺 -->
        <div class="card" style="background:linear-gradient(135deg,#fff8f0,#fff5f0);">
            <div class="card-title"><span class="icon">🏡</span><span>生活技艺</span></div>
            <div class="action-grid" style="grid-template-columns: repeat(3, 1fr);">
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCookingModal()">
                    <div class="action-icon">🥒</div>
                    <div class="action-name">做吃的</div>
                </div>
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openHandcraftModal()">
                    <div class="action-icon">🧶</div>
                    <div class="action-name">做手工</div>
                </div>
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doRepairStuff()">
                    <div class="action-icon">🔧</div>
                    <div class="action-name">修东西</div>
                </div>
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doReadBooks()">
                    <div class="action-icon">📖</div>
                    <div class="action-name">读书看报</div>
                </div>
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doExercise()">
                    <div class="action-icon">🏋️</div>
                    <div class="action-name">锻炼身体</div>
                </div>
                <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doArtActivity()">
                    <div class="action-icon">🎵</div>
                    <div class="action-name">文艺活动</div>
                </div>
            </div>
        </div>

        
                       <!-- 卡片3：我的本事 -->
        <div class="card">
            <div class="card-title">
                <div>
                    <span class="icon">📊</span>
                    <span>我的本事</span>
                    <span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${skills.length}项)</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                    <button class="btn small secondary" onclick="event.stopPropagation();openJobModal()">💼 工作</button>
                    <button class="btn small secondary" onclick="event.stopPropagation();openLearnModal()">📚 学习</button>
                </div>
            </div>
            ${skills.length > 0 ? `
                <div style="margin-top:8px;">
                    ${skills.map(s => {
                        const skillName = typeof s === 'string' ? s : (s.name || '未知技能');
                        const skillLevel = typeof s === 'string' ? 1 : (s.level || 1);
                        return `
                        <div style="display:flex;align-items:center;margin-bottom:8px;">
                            <span style="width:65px;font-size:11px;color:var(--text-color);">${skillName}</span>
                            <div style="flex:1;margin:0 10px;">
                                <div class="progress-bar" style="height:8px;">
                                    <div class="fill skill" style="width:${Math.min(skillLevel * 20, 100)}%"></div>
                                </div>
                            </div>
                            <span style="font-size:12px;color:var(--title-color);font-weight:bold;">Lv.${skillLevel}</span>
                        </div>
                    `}).join('')}
                </div>
            ` : `
                <div style="text-align:center;padding:20px;color:#ccc;">
                    <div style="font-size:24px;margin-bottom:8px;">📚</div>
                    <div style="font-size:11px;">还没学会什么特别的本事</div>
                    <div style="font-size:10px;margin-top:4px;">点击"去学习"提升自己吧~</div>
                </div>
            `}
        </div>

        
        <!-- 卡片4：我的成就 -->
        <div class="card" id="achievement-card">
            <div class="card-title collapsible-header" onclick="toggleCollapse('achievement-card')">
                <div>
                    <span class="icon">🏆</span>
                    <span>我的成就</span>
                    <span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${ACHIEVEMENTS.length}个)</span>
                </div>
                <span class="toggle-icon">▼</span>
            </div>
            <div class="collapsible-content" id="achievement-card-content">
                <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:10px;">
                    ${ACHIEVEMENTS.length > 0 ?
                    ACHIEVEMENTS.map(id => {
                        const a = getAchievementInfo(id);
                        return `<span class="achievement-badge" title="${a.desc}">${a.icon} ${a.name}</span>`;
                    }).join('')
                    : `<div style="width:100%;text-align:center;padding:10px;color:#ccc;font-size:11px;">还没有解锁任何成就</div>`
                }
                </div>
            </div>
        </div>
    `;
        }


   
  function renderFamilyPage(container) {
            const g = gc();
            const isMale = GAME_STATE?.player_gender === 'male';

            const you = GAME_STATE.you || {};
            const partner = isMale ? (GAME_STATE.wife || GAME_STATE.husband || {}) : (GAME_STATE.husband || {});
            const rel = GAME_STATE.relationship || {};
            const family = GAME_STATE.family || {};
            const children = family.children || [];

            const partnerInteractions = (GAME_STATE.random_interactions?.length > 0)
                ? GAME_STATE.random_interactions
                : [{ id: 'chat', name: '聊聊天', icon: '💬' }, { id: 'care', name: '关心一下', icon: '❤️' }];

            const tonightInteractions = (GAME_STATE.random_tonight_interactions?.length > 0)
                ? GAME_STATE.random_tonight_interactions
                
                            : [{ id: 'romantic', name: '营造浪漫', icon: '🕯️' }, { id: 'talk', name: '说说话', icon: '💬' }, { id: 'rest', name: '早点休息', icon: '😴' }];

                                    container.innerHTML = `
                                     <!-- 完善家庭信息按钮 -->
    ${!GAME_STATE.relationship?.intimacy_detail && !GAME_STATE.relationship?.love_story ? `
    <div class="card" style="background:linear-gradient(135deg,#fff8f5,#fff0f0);border:2px dashed var(--accent);">
        <div style="text-align:center;padding:10px;">
            <div style="font-size:24px;margin-bottom:8px;">💕</div>
            <div style="font-size:12px;color:var(--title);margin-bottom:8px;">还有些家庭信息没有完善</div>
            <div style="font-size:10px;color:#888;margin-bottom:12px;">闺房描写、恋爱故事、初次约会等</div>
            <button class="btn" onclick="generateFamilyDetails()">✨ 完善家庭信息</button>
        </div>
    </div>
    ` : ''}
        <!-- 卡片1：配偶 -->
        <div class="card">
            <div class="card-title"><span class="icon">${g.partnerEmoji}</span><span>${partner.name || g.partnerRole}</span></div>
            <div style="display:flex;gap:12px;align-items:flex-start;">
                <div style="text-align:center;">
                    ${getPartnerAvatarHTML(50)}
                    <div style="font-size:9px;color:#999;margin-top:4px;">换头像</div>
                </div>
                <div style="flex:1;font-size:11px;line-height:1.8;">
                    <div>
                        <strong>${partner.name || g.partnerShort}</strong>，${partner.age || 27}岁
                        ${(GAME_STATE.game_info?.year || 1985) < 1985 && partner.family_background?.class_status && !['香港', '澳门', '台湾'].some(r => (GAME_STATE.game_info?.location?.city || '').includes(r)) ? `<span style="font-size:9px;color:#888;margin-left:4px;">【${partner.family_background.class_status}】</span>` : ''}
                    </div>
                    <div style="font-size:11px;color:#666;">✨ ${partner.appearance || '普通长相'}</div>
                    <div>💼 ${partner.job || '无业'} · 💰 ${partner.salary || 0}元/月</div>
    ${partner.job_level ? `<div style="font-size:10px;color:#888;">📊 ${partner.job_level}级 · 工龄${partner.work_years || 0}年</div>` : ''}
        <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
        ${partner.laid_off || !partner.job || partner.job.includes('无业') || partner.job.includes('家庭主妇') || partner.job.includes('下岗')
            ? `<button class="btn small" onclick="helpPartnerFindJob()">🔍 帮${g.partnerShort}找工作</button>`
            : `<button class="btn small secondary" onclick="openPartnerJobModal()">🔄 帮${g.partnerShort}换工作</button>`
        }
        ${!partner.laid_off && partner.job && !partner.job.includes('无业') && (partner.work_years || 0) >= 3 && (partner.job_level || 1) < 8
            ? `<button class="btn small secondary" onclick="helpPartnerPromote()">📈 帮${g.partnerShort}升职</button>`
            : ''
        }
    </div>

                </div>
            </div>
            
            ${partner.observation ? `<div style="margin-top:8px;padding:8px;background:#f8f8f8;border-radius:6px;font-size:10px;color:#666;">👀 ${partner.observation}</div>` : ''}
            
            <!-- 互动按钮 -->
            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">
                <div class="action-grid" style="grid-template-columns: repeat(3, 1fr);">
                    ${partnerInteractions.slice(0, 2).map(action => `
                        <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('partner', null, '${action.id}', '${escapeHtml(action.name)}')">
                            <div class="action-icon">${action.icon || '💬'}</div>
                            <div class="action-name">${action.name}</div>
                        </div>
                    `).join('')}
                    <div class="action-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('partner')">
                        <div class="action-icon">✏️</div>
                        <div class="action-name">自定义</div>
                    </div>
                </div>
            </div>
            
            <!-- 我们的故事（可展开） -->
            <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">
                <div style="font-size:11px;color:var(--title);cursor:pointer;display:flex;justify-content:space-between;" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
                    <span>💝 我们的故事</span>
                    <span style="color:#999;">▼</span>
                </div>
                <div style="display:none;margin-top:8px;font-size:11px;line-height:1.9;color:#666;">
                    ${rel.wedding_date ? `<div><strong>💒 结婚：</strong>${rel.wedding_date}</div>` : ''}
                    ${rel.how_we_met ? `<div style="margin-top:6px;"><strong>💬 相识：</strong>${rel.how_we_met}</div>` : ''}
                    ${rel.first_date ? `<div style="margin-top:6px;"><strong>💑 初次约会：</strong>${rel.first_date}</div>` : ''}
                    ${rel.love_story && rel.love_story.length > 0 ? `
                        <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border);">
                            <div style="color:#999;margin-bottom:4px;">📖 恋爱时的小事：</div>
                            ${rel.love_story.map(s => `<div style="margin-bottom:3px;">· ${s}</div>`).join('')}
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
        
        <!-- 卡片2：今晚 + 闺房私语 -->
        <div class="card">
            <div class="card-title"><span class="icon">🌙</span><span>今晚</span></div>
            <div style="font-size:11px;color:#888;margin-bottom:8px;">
                本月亲密：<strong style="color:var(--title);">${rel.intimacy_this_month || 0}</strong> 次
                ${(rel.extra_intimacy_count || 0) >= 2 ? '<span style="color:#999;">（本月已主动2次）</span>' : ''}
            </div>
            
            <div class="action-grid" style="grid-template-columns: repeat(3, 1fr);">
                ${tonightInteractions.slice(0, 2).map(action => `
                    <div class="action-item ${ACTION_POINTS < 1 || (rel.extra_intimacy_count || 0) >= 2 ? 'disabled' : ''}" onclick="doUnifiedInteraction('tonight', null, '${action.id}', '${escapeHtml(action.name)}')">
                        <div class="action-icon">${action.icon || '🌙'}</div>
                        <div class="action-name">${action.name}</div>
                    </div>
                `).join('')}
                <div class="action-item ${ACTION_POINTS < 1 || (rel.extra_intimacy_count || 0) >= 2 ? 'disabled' : ''}" onclick="openCustomInput('tonight')">
                    <div class="action-icon">✏️</div>
                    <div class="action-name">自定义</div>
                </div>
            </div>
            
            <!-- 闺房私语（展开显示） -->
            <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--border);">
                <div style="font-size:11px;color:var(--title);margin-bottom:8px;">💕 ${isMale ? '夫妻私语' : '闺房私语'}</div>
                <div style="padding:12px;background:linear-gradient(135deg,#fff8f8,#fff0f5);border-radius:10px;font-size:11px;line-height:1.9;color:#666;">
                    ${rel.intimacy_detail ? formatContent(rel.intimacy_detail) : '<span style="color:#ccc;">本月还没有记录...</span>'}
                </div>
            </div>
        </div>
        
        <!-- 卡片3：子女 -->
        <div class="card">
            <div class="card-title">
                <span class="icon">👶</span>
                <span>子女</span>
                <span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${children.length}个)</span>
                ${children.length > 0 ? `<button class="btn small secondary" style="margin-left:auto;" onclick="openChildrenManagement()">📋 管理</button>` : ''}
            </div>
            ${children.length > 0 ? children.map((child, idx) => {
                                        const age = getChildAge(child);
                                        const stage = getStageInfo ? getStageInfo(age) : { name: '成长中', icon: '👶' };
                                        const childInteractions = GAME_STATE.random_child_interactions?.find(c => c.child_index === idx)?.interactions || [
                                            { id: 'play', name: '陪玩', icon: '🎮' },
                                            { id: 'talk', name: '聊天', icon: '💬' }
                                        ];

                                        return `
                <div style="padding:10px 0;${idx < children.length - 1 ? 'border-bottom:1px dashed var(--border);' : ''}">
                    <div style="display:flex;align-items:center;margin-bottom:8px;">
                        <div style="font-size:26px;margin-right:10px;cursor:pointer;" onclick="showDetailModal('child', ${idx})">
                            ${child.gender === '男' ? '👦' : '👧'}
                        </div>
                        <div style="flex:1;">
                            <div style="font-size:12px;font-weight:bold;color:var(--title);">
                                ${child.name || '孩子'}
                                ${child.is_rebellious ? '<span style="font-size:9px;color:var(--danger);margin-left:4px;">😤叛逆期</span>' : ''}
                                ${child.has_early_love ? '<span style="font-size:9px;color:#a05080;margin-left:4px;">💕早恋</span>' : ''}
                            </div>
                            <div style="font-size:10px;color:#888;">${child.age || '0岁'} · ${stage.name} ${child.study_status ? '· ' + child.study_status : ''}</div>
                        </div>
                        <div style="font-size:10px;color:#888;">
                            💕 ${child.relationship_with_parents || 50}
                        </div>
                    </div>
                    
                    <!-- 孩子互动按钮 -->
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${childInteractions.slice(0, 2).map(action => `
                            <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="doUnifiedInteraction('child', ${idx}, '${action.id}', '${escapeHtml(action.name)}')">
                                ${action.icon} ${action.name}
                            </button>
                        `).join('')}
                        <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('child', {childIdx: ${idx}, childName: '${escapeHtml(child.name)}'})">
                            ✏️ 自定义
                        </button>
                        <button class="btn small secondary" onclick="renameChild(${idx})" style="font-size:9px;">
    ✏️ 改名
</button>
                    </div>
                </div>
            `}).join('') : `
                <div style="text-align:center;padding:20px;color:#ccc;">
                    <div style="font-size:30px;margin-bottom:8px;">👶</div>
                    <div style="font-size:11px;">暂时还没有孩子</div>
                    ${getPregnancyStatus() ? `
                        <div style="font-size:12px;color:var(--title);margin-top:8px;">🤰 ${getPregnancyStatus()}</div>
                    ` : ''}
                </div>
            `}
            
            <!-- 孙辈入口 -->
            ${(GAME_STATE.grandchildren?.length || 0) > 0 ? `
                <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">
                    <button class="btn secondary" style="width:100%;" onclick="openGrandchildrenView()">
                        👶 孙辈 (${GAME_STATE.grandchildren.length}人)
                    </button>
                </div>
            ` : ''}
        </div>
    `;
                                }
 function renderRelationsPage(container) {
            const g = gc();
            const isMale = GAME_STATE?.player_gender === 'male';

            const family = GAME_STATE.family || {};
            const inLaws = family.in_laws || {};
            const parents = family.parents || {};
            const neighbors = GAME_STATE.neighbors || [];
            const friends = GAME_STATE.friends || [];

            // 根据性别获取正确的兄弟姐妹数据
            const partnerSiblings = isMale
                ? (GAME_STATE.wife_siblings || [])
                : (GAME_STATE.husband_siblings || []);
            const mySiblings = GAME_STATE.my_siblings || [];


            container.innerHTML = `
             ${!GAME_STATE.family?.in_laws?.father_in_law && !GAME_STATE.neighbors?.length ? `
    <div class="card" style="background:linear-gradient(135deg,#f5f8ff,#f0f5ff);border:2px dashed #8090c0;">
        <div style="text-align:center;padding:10px;">
            <div style="font-size:24px;margin-bottom:8px;">👥</div>
            <div style="font-size:12px;color:#6080a0;margin-bottom:8px;">人际信息还没有完善</div>
            <div style="font-size:10px;color:#888;margin-bottom:12px;">公婆、父母、兄弟姐妹、邻居、朋友等</div>
            <button class="btn" onclick="generateRelationsDetails()">✨ 完善人际信息</button>
        </div>
    </div>
    ` : ''}

        <div class="card">
            <div class="card-title"><span class="icon">👨‍👩‍👧</span><span>${isMale ? '岳父母家' : '婆家人'}</span></div>
            
            <div style="font-size:10px;color:#888;margin-bottom:8px;">
                📍 ${inLaws.status || inLaws.distance || '外地'}
                ${inLaws.relationship !== undefined ? ` · 关系：${inLaws.relationship}/100` : ''}
            </div>
            
            <!-- 公婆 -->
            <div style="display:flex;gap:8px;margin-bottom:10px;">
                ${renderFamilyMemberMini(inLaws.father_in_law, g.fatherInLaw, 'father_in_law', '👴')}
${renderFamilyMemberMini(inLaws.mother_in_law, g.motherInLaw, 'mother_in_law', '👵')}

            </div>
            
           <!-- 小叔子大姑子等 -->
${partnerSiblings.length > 0 ? `
    <div style="border-top:1px dashed var(--border-color);padding-top:10px;margin-top:10px;">
        <div style="font-size:10px;color:#888;margin-bottom:8px;">${g.partnerShort}的兄弟姐妹</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${partnerSiblings.map((s, idx) => `
                <div style="background:white;border:1px solid var(--border-color);border-radius:8px;padding:8px 12px;cursor:pointer;text-align:center;min-width:70px;" onclick="showSiblingDetail('partner', ${idx})">
                    <div style="font-size:18px;">${s.gender === '女' ? '👩' : '👨'}</div>
                    <div style="font-size:11px;font-weight:bold;margin-top:2px;">${s.name}</div>
                    <div style="font-size:9px;color:#888;">${s.relation}</div>
                </div>
            `).join('')}
        </div>
    </div>
` : ''}

            <!-- 家庭背景故事 -->
${inLaws.family_story ? `
<div style="margin-top:10px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;color:#666;line-height:1.7;">
    📖 ${inLaws.family_story}
</div>
` : ''}

            <!-- 互动按钮 -->
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
                ${renderFamilyInteractionButtons('in_laws', inLaws.distance, GAME_STATE.random_family_interactions?.in_laws)}
            </div>
        </div>
        
        <!-- 卡片2：娘家人 -->
        <div class="card">
            <div class="card-title"><span class="icon">🏠</span><span>${g.parentsTitle}</span></div>
            
            <div style="font-size:10px;color:#888;margin-bottom:8px;">
                📍 ${parents.status || parents.distance || '外地'}
                ${parents.relationship !== undefined ? ` · 关系：${parents.relationship}/100` : ''}
            </div>
            
            <!-- 父母 -->
            <div style="display:flex;gap:8px;margin-bottom:10px;">
                ${renderFamilyMemberMini(parents.father, '爸爸', 'father', '👨‍🦳')}
                ${renderFamilyMemberMini(parents.mother, '妈妈', 'mother', '👩‍🦳')}
            </div>
            
            <!-- 兄弟姐妹 -->
            ${mySiblings.length > 0 ? `
                <div style="border-top:1px dashed var(--border-color);padding-top:10px;margin-top:10px;">
                    <div style="font-size:10px;color:#888;margin-bottom:8px;">我的兄弟姐妹</div>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                        ${mySiblings.map((s, idx) => `
                            <div style="background:white;border:1px solid var(--border-color);border-radius:8px;padding:8px 12px;cursor:pointer;text-align:center;min-width:70px;" onclick="showSiblingDetail('mine', ${idx})">
                                <div style="font-size:18px;">${s.gender === '女' ? '👩' : '👨'}</div>
                                <div style="font-size:11px;font-weight:bold;margin-top:2px;">${s.name}</div>
                                <div style="font-size:9px;color:#888;">${s.relation}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
            <!-- 家庭背景故事 -->
${parents.family_story ? `
<div style="margin-top:10px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;color:#666;line-height:1.7;">
    📖 ${parents.family_story}
</div>
` : ''}

            <!-- 互动按钮 -->
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
                ${renderFamilyInteractionButtons('parents', parents.distance, GAME_STATE.random_family_interactions?.parents)}
            </div>
        </div>
        
        <!-- 卡片3：闺蜜/朋友 -->
        <div class="card">
            <div class="card-title">
    <span class="icon">${isMale ? '👬' : '👩‍❤️‍👩'}</span>
    <span>${isMale ? '兄弟/朋友' : '闺蜜/朋友'}</span>

                <span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${friends.length}人)</span>
            </div>
            ${friends.length > 0 ? friends.map((f, idx) => `
                <div style="display:flex;align-items:center;padding:8px 0;${idx < friends.length - 1 ? 'border-bottom:1px dashed var(--border-color);' : ''}">
                    <div style="font-size:22px;margin-right:10px;">${isMale ? '👨' : '👩'}</div>
                    <div style="flex:1;cursor:pointer;" onclick="showFriendDetail(${idx})">
                        <div style="font-size:12px;font-weight:bold;color:var(--title-color);">${f.name}</div>
                        <div style="font-size:10px;color:#888;">${f.relation || '朋友'} · 好感${f.favorability || 50}</div>
                    </div>
                    <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="event.stopPropagation();interactWithFriend(${idx})">💬 互动</button>
                </div>
            `).join('') : `
                <div style="text-align:center;padding:15px;color:#ccc;font-size:11px;">
                    还没有闺蜜朋友<br>
                    <span style="font-size:10px;">出门多认识人吧~</span>
                </div>
            `}
        </div>
        
        <!-- 卡片4：邻居 -->
        <div class="card">
            <div class="card-title">
                <span class="icon">🏘️</span>
                <span>街坊邻居</span>
                <span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${neighbors.length}户)</span>
            </div>
            ${neighbors.length > 0 ? neighbors.map((n, idx) => `
                <div style="display:flex;align-items:center;padding:8px 0;${idx < neighbors.length - 1 ? 'border-bottom:1px dashed var(--border-color);' : ''}">
                    <div style="font-size:20px;margin-right:10px;cursor:pointer;" onclick="showDetailModal('neighbor', ${idx})">👤</div>
                    <div style="flex:1;cursor:pointer;" onclick="showDetailModal('neighbor', ${idx})">
                        <div style="font-size:11px;font-weight:bold;color:var(--title-color);">${n.name || '邻居'}</div>
                        <div style="font-size:10px;color:#888;">${n.relation || '邻居'} · 好感${n.favorability || 50}</div>
                    </div>
                    <button class="btn small secondary ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="event.stopPropagation();openNeighborInteractModal(${idx})">💬 互动</button>
                </div>
            `).join('') : `
                <div style="text-align:center;padding:15px;color:#ccc;font-size:11px;">还没认识邻居</div>
            `}
        </div>
    `;
        }

function renderOutsidePage(container) {
            const info = GAME_STATE.game_info || {};
            const locations = GAME_STATE.available_locations || [];
            const year = info.year || 1985;
            const locationType = info.location?.type || '城市';
            const isRural = locationType === '农村' || locationType === '乡镇';

        const gossip = GAME_STATE.gossip || [];
        const neighbors = GAME_STATE.neighbors || [];
    
        const randomJobs = GAME_STATE.random_jobs || [];

        const displayLocations = locations.length > 0 ? locations : [];


        container.innerHTML = `
        <!-- 地址信息（顶部卡片） -->
<div style="text-align:center;font-size:12px;color:var(--text);padding:10px 15px;margin-bottom:10px;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;">
    📍 ${info.location?.province || ''} ${info.location?.city || ''} ${info.location?.detail || ''} · ${info.weather || '天气不错'}
</div>

<!-- 卡片1：出门去哪 -->
<div class="card">
    <div class="card-title">
        <span class="icon">🚶</span>
        <span>出门去哪</span>
        <span style="margin-left:auto;font-size:10px;color:#999;">⚡ ${ACTION_POINTS}/${GAME_CONFIG.MAX_ACTION_POINTS}</span>
    </div>
    
    <div class="map-grid" style="grid-template-columns: repeat(4, 1fr);gap:6px;">
        ${(GAME_STATE.random_locations || GAME_STATE.available_locations || []).slice(0, 5).map((loc, idx) => `
    <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openLocationModal(${idx})" style="padding:8px 4px;">
        <div class="map-icon" style="font-size:18px;">${loc.icon || '📍'}</div>
        <div class="map-name" style="font-size:9px;">${loc.name}</div>
    </div>
`).join('')}

               ${isRural ? `
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openWildernessModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🌲</div>
            <div class="map-name" style="font-size:9px;">进山下河</div>
        </div>
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openMarketFairModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🏪</div>
            <div class="map-name" style="font-size:9px;">赶集</div>
        </div>
        ` : `
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openJunkYardModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">♻️</div>
            <div class="map-name" style="font-size:9px;">废品站</div>
        </div>
        `}

                <!-- 固定入口：购物 -->
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openShoppingHub()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🛒</div>
            <div class="map-name" style="font-size:9px;">买东西</div>
        </div>

                <!-- 固定入口：我知道的地方 -->
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openKnownPlacesModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🗺️</div>
            <div class="map-name" style="font-size:9px;">地图</div>
        </div>


        <!-- 固定入口：出远门 -->
        <div class="map-item ${ACTION_POINTS < 2 ? 'disabled' : ''}" onclick="openTravelModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🚂</div>
            <div class="map-name" style="font-size:9px;">出远门</div>
            <div style="font-size:8px;color:#999;">2⚡</div>
        </div>
        <!-- 固定入口：找乐子 -->
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openEntertainmentModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🎭</div>
            <div class="map-name" style="font-size:9px;">找乐子</div>
        </div>
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('location')" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">✏️</div>
            <div class="map-name" style="font-size:9px;">自定义</div>
        </div>
    </div>
</div>

<!-- 卡片2：搞副业 -->
<div class="card">
    <div class="card-title">
        <span class="icon">💼</span>
        <span>搞副业</span>
        ${year < 1978 && !['香港', '澳门', '台湾'].some(r => (info.location?.city || '').includes(r)) ? `<span style="margin-left:auto;font-size:9px;color:var(--danger-color);">⚠️小心投机倒把</span>` : ''}
    </div>
    <div class="map-grid" style="grid-template-columns: repeat(${isRural ? 4 : 3}, 1fr);gap:6px;">
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openSideJobModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">💰</div>
            <div class="map-name" style="font-size:9px;">接私活</div>
        </div>
        ${(() => { const bmt = getBlackMarketTitle(); return `
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openBlackMarketModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">${bmt.icon}</div>
            <div class="map-name" style="font-size:9px;">${bmt.name}</div>
        </div>
        `; })()}
        ${isRural ? `
        <div class="map-item" onclick="openFarmModal()" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">🌾</div>
            <div class="map-name" style="font-size:9px;">种菜养殖</div>
        </div>
        ` : ''}
        <div class="map-item ${ACTION_POINTS < 1 ? 'disabled' : ''}" onclick="openCustomInput('sidejob')" style="padding:8px 4px;">
            <div class="map-icon" style="font-size:18px;">✏️</div>
            <div class="map-name" style="font-size:9px;">自定义</div>
        </div>
    </div>
</div>



        
        
                <!-- 卡片4：最近的消息 -->
        <div class="card">
            <div class="card-title"><span class="icon">👂</span><span>最近的消息</span></div>
            ${gossip.length > 0 ? `
                <div style="font-size:11px;line-height:1.8;">
                    ${gossip.slice(0, 5).map(item => {
                        if (typeof item === 'string') {
                            return '<div style="display:flex;gap:6px;margin-bottom:6px;"><span style="color:var(--highlight-color);">💬</span><span>' + item + '</span></div>';
                        }
                        const typeColors2 = { 'family':'#c08030','love':'#e05080','conflict':'#d04040','work':'#4080c0','life':'#50a050' };
                        const typeLabels2 = { 'family':'👨‍👩‍👧','love':'💕','conflict':'💥','work':'💼','life':'🏠' };
                        const color2 = typeColors2[item.type] || '#888';
                        const icon2 = item.emoji || typeLabels2[item.type] || '📌';
                        return '<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px dashed var(--border);">' +
                            '<div style="font-size:14px;">' + icon2 + '</div>' +
                            '<div style="flex:1;">' +
                            '<strong style="color:' + color2 + ';">' + (item.name || '') + '</strong> ' +
                            '<span>' + (item.event || '') + '</span>' +
                            (item.impact ? '<div style="font-size:10px;color:#a08050;margin-top:2px;">💡 ' + item.impact + '</div>' : '') +
                            '</div></div>';
                    }).join('')}
                </div>
            ` : `
                <div style="text-align:center;padding:12px;color:#ccc;font-size:11px;">
                    最近没听到什么新鲜事
                </div>
            `}
        </div>

    `;
    }

function renderAssetsPage(container) {
        const info = GAME_STATE.game_info || {};
        const you = GAME_STATE.you || {};
        const home = GAME_STATE.home || {};
        const ledger = GAME_STATE.ledger || {};
        const backpack = GAME_STATE.backpack || [];
        const year = info.year || 1985;
        const tickets = info.ticket_inventory || {};
        const bigItemGoal = GAME_STATE.big_item_goal || getBigItemGoal(year, home.appliances);

        container.innerHTML = `
        <!-- 卡片1：家庭财务（存款+私房钱+票证+账本） -->
        <div class="card">
            <div class="card-title"><span class="icon">💰</span><span>家庭财务</span></div>
            
            <!-- 存款 -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
                <div style="background:linear-gradient(135deg,#fff8f0,#fff0e0);border-radius:10px;padding:10px;text-align:center;">
                    <div style="font-size:10px;color:#a08050;">🏠 家庭账户</div>
                    <div style="font-size:18px;font-weight:bold;color:#c08030;">${Math.floor(info.savings || 0)}元</div>
                </div>
                <div style="background:linear-gradient(135deg,#fff0f8,#ffe0f0);border-radius:10px;padding:10px;text-align:center;cursor:pointer;" onclick="openPrivateMoneyModal()">
    <div style="font-size:10px;color:#a05080;">👛 我的私房钱</div>
    <div style="font-size:18px;font-weight:bold;color:#c05080;">${you.private_money || 0}元</div>
    <div style="font-size:9px;color:#c08080;margin-top:2px;">点击管理</div>
</div>

            </div>
            
            <!-- 票证（1985年前） -->
            ${year < 1985 && Object.keys(tickets).length > 0 ? `
            <div style="padding-top:10px;border-top:1px dashed var(--border-color);">
                <div style="font-size:10px;color:#888;margin-bottom:6px;">🎫 票证库存</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${Object.entries(tickets).map(([ticket, amount]) => {
            const ticketNames = { 'grain_ticket': '粮票', 'cloth_ticket': '布票', 'oil_ticket': '油票', 'meat_ticket': '肉票', 'sugar_ticket': '糖票', '粮票': '粮票', '布票': '布票', '油票': '油票', '肉票': '肉票', '糖票': '糖票' };
            const displayName = ticketNames[ticket] || ticket;
            return `<span style="background:#fff8f0;border:1px solid #e0d0a0;border-radius:6px;padding:2px 8px;font-size:10px;color:#a08050;">${displayName} ${amount}</span>`;
        }).join('')}
                </div>
            </div>
            ` : ''}

            <!-- 投资理财（90年代后） -->
${year >= 1990 ? `
<div style="padding-top:10px;border-top:1px dashed var(--border-color);margin-top:10px;">
    <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:11px;color:var(--title-color);">💹 投资理财</span>
        <button class="btn small secondary" onclick="openInvestModal()">去投资</button>
    </div>
</div>
` : ''}

            
            <!-- 本月账本（可展开） -->
            <div style="padding-top:10px;border-top:1px dashed var(--border-color);margin-top:10px;">
                <div style="font-size:10px;color:var(--title-color);cursor:pointer;display:flex;justify-content:space-between;" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
                    <span>📒 本月账本</span>
                    <span style="color:${(ledger.balance || 0) >= 0 ? 'var(--success-color)' : 'var(--danger-color)'};">${(ledger.balance || 0) >= 0 ? '+' : ''}${ledger.balance || 0}元 ▼</span>
                </div>
                <div style="display:none;margin-top:8px;font-size:10px;">
                    ${(ledger.income || []).map(i => `<div style="display:flex;justify-content:space-between;padding:3px 0;"><span>${i.item}</span><span style="color:var(--success-color);">+${i.amount}</span></div>`).join('')}
                    ${(ledger.expense || []).map(e => `<div style="display:flex;justify-content:space-between;padding:3px 0;"><span>${e.item}</span><span style="color:var(--danger-color);">-${e.amount}</span></div>`).join('')}
                </div>
            </div>
        </div>
        
        <!-- 卡片2：我们的家（住房+大件目标） -->
        <div class="card">
            <div class="card-title"><span class="icon">🏠</span><span>我们的家</span></div>
            
            <!-- 住房信息 -->
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <div>
                    <div style="font-size:12px;font-weight:bold;color:var(--title-color);">🏠 ${home.type || '住处'}</div>
                    <div style="font-size:10px;color:#888;margin-top:2px;">${home.description || '一个温馨的小家'}</div>
                    ${home.size ? `<div style="font-size:10px;color:#999;">面积：${home.size}㎡</div>` : ''}
                </div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                    <button class="btn small secondary" onclick="openHouseMarket()">🔍 看房</button>
                    <button class="btn small secondary" onclick="openRelocationModal()">🚚 迁居</button>
                </div>
            </div>
            
            <!-- 房产管理 -->
            ${(() => {
                const propertyCount = (GAME_STATE.properties || []).length;
                const rentingCount = (GAME_STATE.properties || []).filter(p => p.status === 'rent').length;
                const totalRent = (GAME_STATE.properties || []).filter(p => p.status === 'rent').reduce((sum, p) => sum + (p.monthly_rent || 0), 0);
                return `
                <div style="margin-bottom:10px;padding:10px;background:linear-gradient(135deg,#f8f8ff,#f0f5ff);border:1px solid #d0d8e8;border-radius:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <div style="font-size:11px;font-weight:bold;color:#6080a0;">🏘️ 我的房产</div>
                            <div style="font-size:10px;color:#888;margin-top:2px;">
                                ${propertyCount > 0 
                                    ? `${propertyCount}套${rentingCount > 0 ? `，${rentingCount}套出租中，月收${totalRent}元` : '，均空置'}` 
                                    : '暂无其他房产'}
                            </div>
                        </div>
                        <button class="btn small" onclick="openPropertyManagement()">管理</button>
                    </div>
                </div>
                `;
            })()}

            
            <!-- 已有家电 -->
            ${home.appliances && home.appliances.length > 0 ? `
            <div style="padding:8px 0;border-top:1px dashed var(--border-color);">
                <div style="font-size:10px;color:#888;margin-bottom:4px;">家里有：</div>
                <div style="display:flex;flex-wrap:wrap;gap:4px;">
                    ${home.appliances.map(a => `<span class="skill-tag">${a}</span>`).join('')}
                </div>
            </div>
            ` : ''}
            
            <!-- 大件目标 -->
            ${bigItemGoal ? `
            <div style="padding-top:10px;border-top:1px dashed var(--border-color);margin-top:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span style="font-size:11px;color:var(--title-color);">🎯 下一个目标：${bigItemGoal.icon || '📦'} ${bigItemGoal.name}</span>
                    <span style="font-size:10px;color:#888;">${bigItemGoal.price}元</span>
                </div>
                <div class="progress-bar" style="height:6px;">
                    <div class="fill love" style="width:${Math.min((info.savings || 0) / bigItemGoal.price * 100, 100)}%"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:9px;color:#888;margin-top:4px;">
                    <span>已攒：${info.savings || 0}元</span>
                    <span>还差：${Math.max(bigItemGoal.price - (info.savings || 0), 0)}元</span>
                </div>
                ${(info.savings || 0) >= bigItemGoal.price ? `
                    <button class="btn glow" style="width:100%;margin-top:8px;" onclick="buyBigItem('${escapeHtml(bigItemGoal.name)}', ${bigItemGoal.price})">
                        🎉 买${bigItemGoal.name}！
                    </button>
                ` : ''}
            </div>
            ` : ''}
        </div>
        
        <!-- 卡片3：物品（背包，可折叠） -->
<div class="card" id="backpack-card">
    <div class="card-title collapsible-header" onclick="toggleCollapse('backpack-card')">
        <div><span class="icon">🎒</span><span>背包</span><span style="font-size:10px;color:#999;font-weight:normal;margin-left:6px;">(${backpack.length}件)</span></div>
        <span class="toggle-icon">▼</span>
    </div>
    <div class="collapsible-content" id="backpack-card-content" style="max-height:300px;overflow-y:auto;">
        ${backpack.length > 0 ? `
            <div style="padding-top:10px;">
                ${backpack.map((item, idx) => {
                    let itemName = '未知物品';
                    let itemIcon = '📦';
                    let itemDesc = '';
                    let itemAmount = '';

                    if (typeof item === 'string') {
                        itemName = item;
                    } else if (item && typeof item === 'object') {
                        itemName = item.name || item.item || item.title || '未知物品';
                        itemIcon = isEmoji(item.icon) ? item.icon : '📦';
                        itemDesc = item.description || item.desc || '';
                        itemAmount = item.amount ? ' ×' + item.amount : '';
                    }

                    return `
                        <div class="bag-item" style="cursor:pointer;" onclick="openItemActions(${idx})">
                            <div class="item-icon">${itemIcon}</div>
                            <div class="item-info">
                                <div class="item-name">${itemName}${itemAmount}</div>
                                <div class="item-desc">${itemDesc}</div>
                            </div>
                            <div style="font-size:10px;color:var(--highlight-color);">▶</div>
                        </div>
                    `;
                }).join('')}
            </div>
        ` : `
            <div style="text-align:center;padding:15px;color:#ccc;font-size:11px;">
                背包空空的
            </div>
        `}
    </div>
</div>

        
                <!-- 卡片4：存档管理 -->
        <div class="card">
            <div class="card-title"><span class="icon">💾</span><span>游戏管理</span></div>
            
            <!-- 快捷按钮 -->
            <div class="btn-group" style="margin-bottom:10px;">
                <button class="btn" onclick="quickSave()">💾 快速保存</button>
                <button class="btn secondary" onclick="openSaveModal()">📂 存档管理</button>
            </div>
            
            <!-- 其他选项 -->
            <div class="btn-group">
                <button class="btn secondary" onclick="openModal('settings-modal')">⚙️ 设置</button>
                <button class="btn secondary" style="color:var(--danger-color);" onclick="restartGame()">🔄 重开</button>
            </div>
        </div>
    `;
    }
function renameChild(childIdx) {
    const child = GAME_STATE.family?.children?.[childIdx];
    if (!child) return;
    const newName = prompt('给' + child.name + '改名为：', child.name);
    if (newName && newName.trim()) {
        child.name = newName.trim();
        saveGameState();
        renderPage('family');
        showToast('改名成功：' + newName.trim());
    }
}
    
   

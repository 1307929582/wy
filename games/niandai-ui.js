
// ========================================
// 1. 人物卡片模板
// ========================================
function renderPersonCard({ avatar, avatarSize = 50, name, subtitle, desc, tags = [], badges = [], actions = [], onClick = null }) {
    const clickAttr = onClick ? `onclick="${onClick}" style="cursor:pointer;"` : '';

    let tagsHtml = tags.map(t => `<span class="trait-tag">${t}</span>`).join('');
    let badgesHtml = badges.map(b => `<span style="font-size:9px;color:${b.color || '#888'};margin-left:4px;">${b.text}</span>`).join('');
    let actionsHtml = actions.map(a =>
        `<button class="btn small ${a.secondary ? 'secondary' : ''} ${a.disabled ? 'disabled' : ''}" 
             onclick="event.stopPropagation();${a.onClick}">${a.icon || ''} ${a.text}</button>`
    ).join('');

    return `
    <div class="person-card" ${clickAttr}>
        <div class="person-avatar" style="width:${avatarSize}px;height:${avatarSize}px;font-size:${avatarSize * 0.5}px;">
            ${avatar}
        </div>
        <div class="person-info" style="flex:1;">
            <div class="person-name">${name}${badgesHtml}</div>
            ${subtitle ? `<div class="person-desc">${subtitle}</div>` : ''}
            ${desc ? `<div style="font-size:10px;color:#666;margin-top:2px;">${desc}</div>` : ''}
            ${tagsHtml ? `<div style="margin-top:4px;">${tagsHtml}</div>` : ''}
        </div>
        ${actionsHtml ? `<div style="display:flex;gap:6px;">${actionsHtml}</div>` : ''}
    </div>
    `;
}

// ========================================
// 2. 进度条模板
// ========================================
function renderProgressBar(value, { type = 'love', label = '', showValue = true, height = 6 } = {}) {
    const v = Math.max(0, Math.min(100, value || 0));
    const fillClass = type === 'love' ? (v >= 60 ? 'love' : v >= 40 ? 'warning' : 'danger') : type;

    let html = '';
    if (label || showValue) {
        html += `<div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:2px;">
        <span>${label}</span>${showValue ? `<span>${v}/100</span>` : ''}
    </div>`;
    }
    html += `<div class="progress-bar" style="height:${height}px;">
    <div class="fill ${fillClass}" style="width:${v}%"></div>
</div>`;
    return html;
}

// ========================================
// 3. 互动按钮模板
// ========================================
function renderActionBtn(icon, name, onclickFn, { cost = 1, disabled = false, secondary = true, small = true } = {}) {
    const isDisabled = disabled || ACTION_POINTS < cost;
    const classes = `btn ${small ? 'small' : ''} ${secondary ? 'secondary' : ''} ${isDisabled ? 'disabled' : ''}`;
    const costHtml = cost > 1 ? `<span style="font-size:9px;color:#999;"> -${cost}⚡</span>` : '';

    return `<button class="${classes}" onclick="${onclickFn}">${icon} ${name}${costHtml}</button>`;
}

// ========================================
// 4. 操作网格项模板
// ========================================
function renderActionItem(icon, name, onclickFn, { cost = 1, costText = '', disabled = false } = {}) {
    const isDisabled = disabled || ACTION_POINTS < cost;
    return `
    <div class="action-item ${isDisabled ? 'disabled' : ''}" onclick="${onclickFn}">
        <div class="action-icon">${icon}</div>
        <div class="action-name">${name}</div>
        ${costText ? `<div class="action-cost">${costText}</div>` : ''}
    </div>
    `;
}

// ========================================
// 5. 商品/物品卡片模板
// ========================================
function renderItemCard({ icon, name, price, desc, extra = '', canBuy = true, onBuy = '', btnText = '购买' }) {
    return `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:white;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;${!canBuy ? 'opacity:0.6;' : ''}">
        <div style="display:flex;align-items:center;gap:8px;flex:1;">
            <span style="font-size:20px;">${icon}</span>
            <div>
                <div style="font-size:12px;font-weight:bold;">${name}</div>
                ${desc ? `<div style="font-size:10px;color:#888;">${desc}</div>` : ''}
                ${extra ? `<div style="font-size:9px;color:var(--success);">${extra}</div>` : ''}
            </div>
        </div>
        <div style="text-align:right;">
            <div style="font-size:12px;font-weight:bold;color:${canBuy ? '#c08030' : 'var(--danger)'};">${price}元</div>
            ${canBuy && onBuy ? `<button class="btn small" style="margin-top:4px;" onclick="${onBuy}">${btnText}</button>` : ''}
            ${!canBuy ? `<div style="font-size:9px;color:#999;">钱不够</div>` : ''}
        </div>
    </div>
    `;
}

// ========================================
// 6. 信息卡片区块模板
// ========================================
function renderInfoBlock(content, { bg = '#f8f8f8', color = '#666', icon = '' } = {}) {
    return `<div style="padding:10px;background:${bg};border-radius:8px;font-size:11px;color:${color};">
    ${icon ? `<span style="margin-right:4px;">${icon}</span>` : ''}${content}
</div>`;
}

// ========================================
// 7. 数值变化标签
// ========================================
function renderValueChange(value, { prefix = '', suffix = '' } = {}) {
    if (!value || value === 0) return '';
    const isUp = value > 0;
    return `<span class="value-change ${isUp ? 'up' : 'down'}">${prefix}${isUp ? '+' : ''}${value}${suffix}</span>`;
}

// ========================================
// 8-9. 头像HTML获取
// ========================================
function getSelfAvatarHTML(size) {
    size = size || 50;
    const key = gc().selfAvatarKey;
    return getAvatarHTML(key, size);
}

function getPartnerAvatarHTML(size) {
    size = size || 50;
    const key = gc().partnerAvatarKey;
    return getAvatarHTML(key, size);
}

// ========================================
// 10. 内容格式化
// ========================================
function formatContent(content) {
    if (content === null || content === undefined) {
        return '<span style="color:#ccc;font-style:italic;">暂无内容</span>';
    }
    if (typeof content !== 'string') {
        content = String(content);
    }
    if (content.trim() === '') {
        return '<span style="color:#ccc;font-style:italic;">暂无内容</span>';
    }
    return content.replace(/\\n/g, '<br>').replace(/\n/g, '<br>');
}

// ========================================
// 11. Emoji判断
// ========================================
function isEmoji(str) {
    if (!str || typeof str !== 'string') return false;
    if (/^[a-zA-Z0-9_]+$/.test(str)) return false;
    const emojiRegex = /^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2300}-\u{23FF}\u{2B50}\u{2B55}\u{200D}\u{FE0F}]+$/u;
    if (str.length <= 8 && emojiRegex.test(str)) return true;
    if ([...str].length === 1 && str.charCodeAt(0) > 255) return true;
    return false;
}

// ========================================
// 12. 裁缝技能模糊匹配
// ========================================
function isTailorSkill(name) {
    if (!name) return false;
    return ['裁缝', '缝纫', '针线', '裁剪', '做衣服', '缝纫机', '裁衣', '制衣', '女红', '针黹', '手工缝制', '缝补'].some(k => name.includes(k));
}

// ========================================
// 13. HTML转义
// ========================================
function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ========================================
// 14. 金钱格式化
// ========================================
function formatMoney(amount) {
    if (amount === null || amount === undefined) return '0';
    const num = Math.floor(Number(amount));
    if (isNaN(num)) return '0';
    if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    return num.toString();
}

// ========================================
// 15. 浮动提示
// ========================================
function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:999;display:flex;flex-direction:column;gap:8px;pointer-events:none;';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    const colors = {
        'info': { bg: '#333', icon: 'ℹ️' },
        'success': { bg: '#4a7c4a', icon: '✅' },
        'warning': { bg: '#c08030', icon: '⚠️' },
        'error': { bg: '#a05050', icon: '❌' }
    };
    const style = colors[type] || colors['info'];

    toast.style.cssText = `background:${style.bg};color:white;padding:10px 16px;border-radius:20px;font-size:12px;box-shadow:0 3px 12px rgba(0,0,0,0.2);display:flex;align-items:center;gap:6px;opacity:0;transition:opacity 0.3s;`;
    toast.innerHTML = `<span>${style.icon}</span><span>${message}</span>`;

    container.appendChild(toast);
    requestAnimationFrame(() => { toast.style.opacity = '1'; });

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => { toast.remove(); }, 300);
    }, 3000);
}

// ========================================
// 16. 加载遮罩
// ========================================
function showLoading(show, text) {
    if (IS_REQUESTING && show) return;

    const overlay = document.getElementById('loading-overlay');
    const textEl = document.getElementById('loading-text');

    if (show) {
        THINKING_SECONDS = 0;
        overlay.style.display = 'flex';

        const baseTip = text || THINKING_TIPS[Math.floor(Math.random() * THINKING_TIPS.length)];
        textEl.innerHTML = `${baseTip}<br><span style="font-size:10px;color:#999;">思考中 0秒</span>`;

        if (STREAM_TIMER_ID) clearInterval(STREAM_TIMER_ID);

        STREAM_TIMER_ID = setInterval(() => {
            THINKING_SECONDS++;
            const tip = THINKING_SECONDS % 5 === 0
                ? THINKING_TIPS[Math.floor(Math.random() * THINKING_TIPS.length)]
                : baseTip;
            textEl.innerHTML = `${tip}<br><span style="font-size:10px;color:#999;">思考中 ${THINKING_SECONDS}秒</span>`;
        }, 1000);

    } else {
        if (STREAM_TIMER_ID) {
            clearInterval(STREAM_TIMER_ID);
            STREAM_TIMER_ID = null;
        }
        overlay.style.display = 'none';
    }
}

// ========================================
// 17-18. 弹窗开关
// ========================================
function openModal(id) { document.getElementById(id).classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// ========================================
// 19. 简化版事件弹窗
// ========================================
function showSimpleModal(title, bodyHtml, footerHtml) {
    document.getElementById('event-modal-title').textContent = title;
    document.getElementById('event-modal-body').innerHTML = bodyHtml;
    document.getElementById('event-modal-footer').innerHTML =
        footerHtml || `<button class="btn" onclick="closeModal('event-modal')">好的</button>`;
    openModal('event-modal');
}

// ========================================
// 20. 事件结果弹窗
// ========================================
function showEventModal(title, content, loveChange, harmonyChange, skillGained, moneyChange, extraText) {
    document.getElementById('event-modal-title').textContent = title || '发生了什么';

    let bodyHtml = `<div style="line-height:1.9;">${formatContent(content)}</div>`;
    let changes = [];
    if (loveChange) changes.push(`💕 感情 <span class="value-change ${loveChange > 0 ? 'up' : 'down'}">${loveChange > 0 ? '+' : ''}${loveChange}</span>`);
    if (harmonyChange) changes.push(`🤝 默契 <span class="value-change ${harmonyChange > 0 ? 'up' : 'down'}">${harmonyChange > 0 ? '+' : ''}${harmonyChange}</span>`);
    if (moneyChange) changes.push(`💰 ${moneyChange > 0 ? '获得' : '花费'} <span class="value-change ${moneyChange > 0 ? 'up' : 'down'}">${Math.abs(moneyChange)}元</span>`);
    if (skillGained) changes.push(`✨ 技能 <span class="value-change up">+${skillGained}</span>`);

    if (changes.length > 0) {
        bodyHtml += `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--border-color);font-size:11px;">${changes.join('<br>')}</div>`;
    }
    if (extraText) {
        bodyHtml += `<div style="margin-top:10px;font-size:11px;color:#888;font-style:italic;">💭 ${extraText}</div>`;
    }

    document.getElementById('event-modal-body').innerHTML = bodyHtml;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn" onclick="closeModal('event-modal')">好的</button>`;
    openModal('event-modal');
}

// ========================================
// 21. 折叠展开
// ========================================
function toggleCollapse(cardId) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const header = card.querySelector('.collapsible-header');
    const content = card.querySelector('.collapsible-content');
    if (header && content) {
        header.classList.toggle('collapsed');
        content.classList.toggle('collapsed');
    }
}

// ========================================
// 22. 通用头像HTML
// ========================================
function getAvatarHTML(type, size) {
    size = size || 50;
    const style = `width:${size}px;height:${size}px;`;
    if (CUSTOM_AVATARS[type]) {
        return `<div class="person-avatar" style="${style}" onclick="openAvatarModal('${type}')"><img src="${CUSTOM_AVATARS[type]}" style="width:100%;height:100%;object-fit:cover;"></div>`;
    }
    const emoji = type === 'wife' ? '👩' : (type === 'husband' ? '👨' : '👤');
    return `<div class="person-avatar" style="${style};font-size:${size * 0.5}px;" onclick="openAvatarModal('${type}')">${emoji}</div>`;
}

// ========================================
// 23. 打开换头像弹窗
// ========================================
function openAvatarModal(type) {
    CURRENT_AVATAR_TYPE = type;
    const preview = document.getElementById('avatar-preview');
    if (CUSTOM_AVATARS[type]) {
        preview.innerHTML = `<img src="${CUSTOM_AVATARS[type]}" style="width:100%;height:100%;object-fit:cover;">`;
    } else {
        preview.innerHTML = type === 'wife' ? '👩' : '👨';
    }
    TEMP_AVATAR = null;
    openModal('avatar-modal');
}

// ========================================
// 24. 处理头像上传
// ========================================
function handleAvatarChange(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
        showToast('图片太大了，请选择5MB以内的图片');
        return;
    }

    document.getElementById('avatar-preview').innerHTML =
        `<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#999;">处理中...</div>`;

    const reader = new FileReader();
    reader.onload = function (e) {
        const doCompress = () => {
            compressImage(e.target.result, 200).then(compressed => {
                TEMP_AVATAR = compressed;
                document.getElementById('avatar-preview').innerHTML =
                    `<img src="${TEMP_AVATAR}" style="width:100%;height:100%;object-fit:cover;">`;
            }).catch(err => {
                console.error('压缩失败:', err);
                TEMP_AVATAR = e.target.result;
                document.getElementById('avatar-preview').innerHTML =
                    `<img src="${TEMP_AVATAR}" style="width:100%;height:100%;object-fit:cover;">`;
            });
        };

        if (window.requestIdleCallback) {
            requestIdleCallback(doCompress, { timeout: 1000 });
        } else {
            setTimeout(doCompress, 10);
        }
    };
    reader.readAsDataURL(file);
}

// ========================================
// 25. 图片压缩
// ========================================
function compressImage(base64, maxWidth) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.src = base64;
    });
}

// ========================================
// 26. 确认头像
// ========================================
function confirmAvatar() {
    if (TEMP_AVATAR && CURRENT_AVATAR_TYPE) {
        CUSTOM_AVATARS[CURRENT_AVATAR_TYPE] = TEMP_AVATAR;
        saveCustomAvatars();
        saveGameState(true);
        renderPage(document.querySelector('.tab-item.active')?.dataset.page || 'home');
    }
    closeModal('avatar-modal');
}

// ========================================
// 27. 添加/升级技能
// ========================================
function addSkill(skill, source) {
    if (!skill) return;
    if (!GAME_STATE.you.skills) GAME_STATE.you.skills = [];

    const skillName = typeof skill === 'object' ? skill.name : skill;
    if (!skillName) return;

    const existingSkill = GAME_STATE.you.skills.find(s => {
        const sName = typeof s === 'object' ? s.name : s;
        return sName === skillName;
    });

    if (existingSkill) {
        if (typeof existingSkill === 'object') {
            existingSkill.level = Math.min((existingSkill.level || 1) + 1, 10);
        }
    } else {
        GAME_STATE.you.skills.push({
            name: skillName,
            level: 1,
            source: source
        });
    }
}

// ========================================
// 28. 获取孩子年龄（统一）
// ========================================
function getChildAge(child) {
    if (!child || child.age === undefined) return 0;
    if (typeof child.age === 'number') return child.age;
    if (typeof child.age === 'string') {
        const match = child.age.match(/(\d+)/);
        return match ? parseInt(match[1]) : 0;
    }
    return 0;
}
function handleNewNPC(result) {
    if (!result || !GAME_STATE) return;

    if (result.new_friend && result.new_friend.name) {
        if (!GAME_STATE.friends) GAME_STATE.friends = [];
        if (!GAME_STATE.friends.some(function(f) { return f.name === result.new_friend.name; })) {
            GAME_STATE.friends.push(result.new_friend);
            showToast('👋 认识了新朋友：' + result.new_friend.name, 'success');
        }
    }

    if (result.new_neighbor && result.new_neighbor.name) {
        if (!GAME_STATE.neighbors) GAME_STATE.neighbors = [];
        if (!GAME_STATE.neighbors.some(function(n) { return n.name === result.new_neighbor.name; })) {
            GAME_STATE.neighbors.push(result.new_neighbor);
            showToast('👋 认识了新邻居：' + result.new_neighbor.name, 'success');
        }
    }

    if (result.new_neighbors && Array.isArray(result.new_neighbors)) {
        if (!GAME_STATE.neighbors) GAME_STATE.neighbors = [];
        result.new_neighbors.forEach(function(n) {
            if (n.name && !GAME_STATE.neighbors.some(function(old) { return old.name === n.name; })) {
                GAME_STATE.neighbors.push(n);
                showToast('👋 认识了：' + n.name, 'success');
            }
        });
    }

    if (result.new_friends && Array.isArray(result.new_friends)) {
        if (!GAME_STATE.friends) GAME_STATE.friends = [];
        result.new_friends.forEach(function(f) {
            if (f.name && !GAME_STATE.friends.some(function(old) { return old.name === f.name; })) {
                GAME_STATE.friends.push(f);
                showToast('👋 认识了：' + f.name, 'success');
            }
        });
    }
}

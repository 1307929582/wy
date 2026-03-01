

// ===== 事件处理辅助函数 =====
function markEventHandled() {
    if (gameState.turnEvent) gameState.turnEvent.handled = true;
}

function markNpcActionHandled() {
    if (gameState.npcAction) gameState.npcAction.handled = true;
}

function returnToTurnHtml() {
    return '<div style="text-align:center;margin-top:25px;padding-top:15px;border-top:1px dashed var(--gold);">' +
        '<button onclick="displayNewTurn();updateAllDisplays();" ' +
        'style="padding:12px 35px;background:var(--green-ink);color:white;border:none;' +
        'border-radius:8px;font-size:14px;cursor:pointer;font-family:inherit;letter-spacing:1px;">' +
        '← 返回本旬</button></div>';
}

// 过滤死亡/离府的NPC，行动菜单用
function getAliveNpcs() {
    return gameState.npcs.filter(n => !isNpcDead(n));
}

function isElderOrOldServant(npc) {
    const role = npc.role || '';
    const age = npc.age || 0;
    // 女性长辈
    if (/老夫人|太夫人|老太太|太太君|太君|老太君|婆母|姑母/.test(role)) return true;
    // 老年女仆
    if (/嬷嬷|婆子|奶娘|乳母/.test(role) && age >= 45) return true;
    // 男性专业角色（不该有春心）
    if (/大夫|太医|先生|师傅|掌柜|管家|长史|幕僚|门房/.test(role)) return true;
    // 50岁以上且不是姨娘通房侧室的人
    if (age >= 50 && !/姨娘|通房|侧室|妾/.test(role)) return true;
    return false;
}


// ==================== 页面控制 ====================
        function showPage(pageId) {
            document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
            document.getElementById(pageId).classList.add('active');
        }

 function showGameView() {
            document.getElementById('gameView').classList.remove('hidden');
            document.querySelectorAll('.panel-view').forEach(p => p.classList.remove('active'));
            updateNavButtons('game');
            gameState.currentPanel = 'game';
        }

function showPanel(panelName) {
                // 隐藏所有面板
                document.querySelectorAll('.panel-view').forEach(p => p.classList.remove('active'));

                // 显示游戏视图 or 面板视图
                const gameView = document.querySelector('.game-view');

                if (panelName === 'game') {
                    gameView.classList.remove('hidden');
                } else {
                    gameView.classList.add('hidden');

                    // 显示对应面板
                    const panels = {
                        'character': 'characterPanel',
                        'relation': 'relationPanel',
                        'item': 'itemPanel',
                        'info': 'infoPanel',
                        'storyline': 'storylinePanel' 
                    };


                    const panelId = panels[panelName];
                    if (panelId) {
                        document.getElementById(panelId).classList.add('active');

                        // 更新面板内容
                        if (panelName === 'character') updateCharacterPanel();
                        else if (panelName === 'relation') updateRelationPanel();
                        else if (panelName === 'item') updateItemPanel();
                        else if (panelName === 'info') updateInfoPanel();
                        else if (panelName === 'storyline') renderStorylinePanel(); 

                    }
                }

                // 更新导航按钮状态
                document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
            const navMap = {
                'game': 'navGame',
                'character': 'navChar',
                'relation': 'navRelation',
                'item': 'navItem',
                'info': 'navInfo',
                'storyline': 'navStoryline'
            };
            const navId = navMap[panelName];
            if (navId) document.getElementById(navId)?.classList.add('active');
            gameState.currentPanel = panelName;


            }

function showNpcDetail(npcName) {
            const npc = gameState.npcs.find(n => n.name === npcName);
            if (!npc) return;

            document.getElementById('gameView').classList.add('hidden');
            document.querySelectorAll('.panel-view').forEach(p => p.classList.remove('active'));
            document.getElementById('npcDetailPanel').classList.add('active');
            document.getElementById('npcDetailTitle').textContent = npc.name;

            updateNpcDetailPanel(npc);
        }
function updateNavButtons(active) {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    if (active === 'game') document.getElementById('navGame')?.classList.add('active');
    if (active === 'character') document.getElementById('navChar')?.classList.add('active');
    if (active === 'relation') document.getElementById('navRelation')?.classList.add('active');
    if (active === 'item') document.getElementById('navItem')?.classList.add('active');
    if (active === 'info') document.getElementById('navInfo')?.classList.add('active');
    if (active === 'storyline') document.getElementById('navStoryline')?.classList.add('active');  // ★ 加这行
}

function openModal(modalId) {
            document.getElementById(modalId).classList.add('active');
            if (modalId === 'saveModal') updateSaveModal();
        }
function closeModal(modalId) {
            document.getElementById(modalId).classList.remove('active');
        }
function showLoading(show, text = '正在生成剧情...') {
                const overlay = document.getElementById('loadingOverlay');
                const textEl = document.getElementById('loadingText');

                if (show) {
                    _loadingStartTime = Date.now();
                    textEl.textContent = text;
                    overlay.classList.add('active');

                    // 每秒更新计时
                    clearInterval(_loadingTimer);
                    _loadingTimer = setInterval(() => {
                        const seconds = Math.floor((Date.now() - _loadingStartTime) / 1000);
                        textEl.textContent = `${text}（${seconds}秒）`;
                    }, 1000);
                } else {
                    overlay.classList.remove('active');
                    clearInterval(_loadingTimer);
                    _loadingTimer = null;
                }
            }

function updateDrawerActions() {
            const config = getTitleConfig();
            const levels = config.levels;

                const identity = gameState.identity;
                const actionGrid = document.querySelector('#drawerActionArea .action-grid');

                let html = '';

                // ===== 基础行动（所有身份都有）=====
                html += `
        <button class="action-btn" onclick="openActionModal('serve')">
            <svg><use href="#icon-tea"/></svg>
            <span>侍奉</span>
        </button>
        <button class="action-btn" onclick="openActionModal('social')">
            <svg><use href="#icon-fan"/></svg>
            <span>社交</span>
        </button>
        <button class="action-btn" onclick="openActionModal('study')">
            <svg><use href="#icon-book"/></svg>
            <span>修习</span>
        </button>
        <button class="action-btn" onclick="openActionModal('spy')">
            <svg><use href="#icon-eye"/></svg>
            <span>打探</span>
        </button>
     
        <button class="action-btn" onclick="openLocationModal()">
            <svg><use href="#icon-location"/></svg>
            <span>去往</span>
        </button>
    `;

                // ===== 通房丫鬟特有 =====
                if (identity === levels[0]) {
                    html += `
            <button class="action-btn" onclick="openActionModal('chore')">
                <svg><use href="#icon-tea"/></svg>
                <span>做活</span>
            </button>
        `;
                }

                // ===== 争宠相关（通房、姨娘、侧室）=====
                if ([levels[0], levels[1], levels[2]].includes(identity)) {
                    html += `
            <button class="action-btn" onclick="openActionModal('approach')">
                <svg><use href="#icon-approach"/></svg>
                <span>接近</span>
            </button>
           
            <button class="action-btn danger" onclick="openActionModal('secret')">
                <svg><use href="#icon-secret"/></svg>
                <span>私会</span>
            </button>
        `;
                }

                // ===== 姨娘+ 解锁 =====
                if ([levels[1], levels[2], levels[3]].includes(identity)) {
                    html += `
            <button class="action-btn" onclick="openActionModal('manage')">
                <svg><use href="#icon-person"/></svg>
                <span>管人</span>
            </button>
        `;
                }

                // ===== 侧室+ 解锁 =====
                if ([levels[2], levels[3]].includes(identity)) {
                    html += `
            <button class="action-btn" onclick="openActionModal('outing')">
                <svg><use href="#icon-location"/></svg>
                <span>外出</span>
            </button>
        `;
                }

                // ===== 平妻 解锁 =====
                if (identity === levels[3]) {

                    html += `
            <button class="action-btn" onclick="openActionModal('household')">
                <svg><use href="#icon-book"/></svg>
                <span>管家</span>
            </button>
        `;
                }

                // ===== 采买和自由（所有身份）=====
                html += `
    <button class="action-btn" onclick="openBuyItemModal()">
        <svg><use href="#icon-shop"/></svg>
        <span>采买</span>
    </button>
  
    <button class="action-btn" onclick="openActionModal('free')">
        <svg><use href="#icon-free"/></svg>
        <span>自由</span>
    </button>
`;


                actionGrid.innerHTML = html;
            }

// ==================== 修复后的 openDrawer 函数 ====================
function openDrawer() {
    // ★ 彻底删除侍寝/结算检测，永远不会再卡死
    gameState._isBedPhase = false;
    gameState._isEndingTurn = false;
    gameState._pendingBirth = false;
     var endBtn = document.getElementById('drawerEndTurnBtn');
    if (endBtn) endBtn.disabled = false;
                    
    document.getElementById('actionDrawerOverlay').classList.add('active');
    document.getElementById('actionDrawer').classList.add('active');
    updateDrawerActionPoints();
    updateDrawerActions();
}





            function closeDrawer() {
                    document.getElementById('actionDrawerOverlay').classList.remove('active');
                    const drawer = document.getElementById('actionDrawer');
                    drawer.classList.remove('active');
                    // PC端强制重置transform避免偏移
                    if (window.innerWidth > 500) {
                        drawer.style.transform = 'translateX(-50%) translateY(100%)';
                        setTimeout(() => { drawer.style.transform = ''; }, 10);
                    }
                }

function updateDrawerActionPoints() {
                    const container = document.getElementById('drawerActionPoints');
                    let html = '';
                    for (let i = 0; i < gameState.maxActionPoints; i++) {
                        html += `<div class="action-point ${i >= gameState.actionPoints ? 'used' : ''}"></div>`;
                    }
                    container.innerHTML = html;
                    document.getElementById('actionPointsText').textContent = gameState.actionPoints;

                    // 更新时段
                    const slots = ['晚', '日', '早']; // 3点=早，2点=日，1点=晚
                    gameState.timeSlot = slots[gameState.actionPoints - 1] || '晚';
                }

function showEnding(ending) {
                    document.getElementById('endingType').textContent = ending.type;
                    document.getElementById('endingTitle').textContent = ending.title;
                    document.getElementById('endingDesc').textContent = ending.desc;

                    const stats = `
        <div class="ending-stat">游戏时长：${gameState.year}年${gameState.month}月</div>
        <div class="ending-stat">最终身份：${gameState.identity}</div>
        <div class="ending-stat">侍寝次数：${gameState.bedCount}次</div>
        <div class="ending-stat">子嗣数量：${gameState.children.length}人</div>
    `;
                    document.getElementById('endingStats').innerHTML = stats;

                    // 根据结局类型显示不同按钮
                    const isBadEnding = ending.type === '悲剧结局';

                    let buttonsHtml = '';

                    if (isBadEnding) {
                        // 悲剧结局：读档或重开，不能继续
                        buttonsHtml = `
            <button class="ending-btn" onclick="loadFromEnding()" 
                style="margin-bottom:10px;background:var(--green-ink);">
                📂 读取存档
            </button>
            <button class="ending-btn" onclick="restartGame()">
                🔄 重新开始
            </button>
        `;
                    } else {
                        // 好结局/中立结局：可以继续玩
                        buttonsHtml = `
            <button class="ending-btn" onclick="continueAfterEnding()" 
                style="margin-bottom:10px;background:var(--green-ink);">
                ▶️ 继续游玩
            </button>
            <button class="ending-btn" onclick="acceptEnding()" 
                style="margin-bottom:10px;background:var(--gold);">
                ✅ 接受此结局（记录成就）
            </button>
            <button class="ending-btn" onclick="restartGame()" 
                style="background:var(--text-light);">
                🔄 重新开始
            </button>
        `;
                    }

                    document.getElementById('endingButtons').innerHTML = buttonsHtml;
                    document.getElementById('endingOverlay').classList.add('active');
                }



 function showDestinyModal() {
                        const endings = checkPlayerEndings();

                        const categories = ['好结局', '中性结局', '隐藏结局'];
                        const categoryColors = {
                            '好结局': 'var(--green-ink)',
                            '中性结局': 'var(--gold)',
                            '隐藏结局': '#9C27B0'
                        };

                        let html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:15px;padding:10px;
                    background:var(--bg-cream);border-radius:8px;line-height:1.6;">
            💡 选择一个已解锁的结局，为你的故事画上句号。<br>
            未解锁的结局显示距离还差多少。
        </div>
    `;

                        categories.forEach(cat => {
                            const catEndings = endings.filter(e => e.category === cat);
                            if (catEndings.length === 0) return;

                            const color = categoryColors[cat];
                            html += `
            <div style="margin-bottom:20px;">
                <div style="font-size:14px;color:${color};margin-bottom:10px;
                            padding-left:10px;border-left:3px solid ${color};">
                    ${cat}
                </div>
        `;

                            catEndings.forEach(ending => {
                                const isHidden = ending.category === '隐藏结局' && !ending.isUnlocked;

                                html += `
                <div style="background:${ending.isUnlocked ?
                                        'linear-gradient(135deg, var(--white-jade), var(--bg-cream))' :
                                        'rgba(47,79,79,0.03)'};
                    border:1px solid ${ending.isUnlocked ? color : 'rgba(47,79,79,0.15)'};
                    border-radius:10px;padding:12px;margin-bottom:8px;
                    opacity:${ending.isUnlocked ? '1' : '0.7'};">

                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <div style="font-size:15px;color:var(--text-main);font-weight:bold;">
                            ${isHidden ? '？？？' : ending.title}
                            ${ending.isUnlocked ? '<span style="font-size:11px;color:' + color + ';margin-left:6px;">✦ 已解锁</span>' : ''}
                        </div>
                        <div style="font-size:11px;color:var(--text-light);">
                            ${ending.unlockedConditions}/${ending.totalConditions}
                        </div>
                    </div>

                    ${ending.isUnlocked ? `
                        <div style="font-size:12px;color:var(--text-main);line-height:1.6;
                                    margin-bottom:10px;">${ending.desc}</div>
                    ` : `
                        <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;">
                            ${isHidden ? ending.hint : '还差：'}
                        </div>
                    `}

                    <div style="height:4px;background:rgba(47,79,79,0.1);
                                border-radius:2px;overflow:hidden;margin-bottom:8px;">
                        <div style="height:100%;width:${ending.progress}%;
                                    background:${color};border-radius:2px;
                                    transition:width 0.5s;"></div>
                    </div>

                    ${!isHidden ? `
                        <div style="font-size:10px;color:var(--text-light);margin-bottom:8px;">
                            ${ending.conditions.map(c =>
                                            `<span style="margin-right:8px;color:${c.done ? color : 'var(--text-light)'};">
                                    ${c.done ? '✓' : '✗'} ${c.text}
                                </span>`
                                        ).join('')}
                        </div>
                    ` : ''}

                    ${ending.isUnlocked ? `
                        <button onclick="triggerPlayerEnding('${ending.id}')"
                            style="width:100%;padding:8px;background:${color};color:white;
                                   border:none;border-radius:6px;font-size:12px;
                                   cursor:pointer;font-family:inherit;letter-spacing:1px;">
                            选择此结局
                        </button>
                    ` : ''}
                </div>
            `;
                            });

                            html += `</div>`;
                        });

                        document.getElementById('destinyContent').innerHTML = html;
                        openModal('destinyModal');
                    }

function updateCharacterPanel() {
                                try {
                    // ★ 防御：确保关键函数存在
                    if (typeof getMentalStateDesc !== 'function') window.getMentalStateDesc = function() { return {state:'平和',color:'var(--green-ink)'}; };
                    if (typeof getDesireLevelName !== 'function') window.getDesireLevelName = function() { return '平静'; };
                    if (typeof calculateFavorLevel !== 'function') window.calculateFavorLevel = function() { return {level:'平常',color:'var(--text-light)'}; };
                    if (typeof getBedSkillLevel !== 'function') window.getBedSkillLevel = function() { return '初学'; };
                    if (typeof getTitleConfig !== 'function') window.getTitleConfig = function() { return {levels:['通房丫鬟','姨娘','侧室','平妻'],concubine:'姨娘'}; };



                const html = `
        <div class="char-header">
            <div class="char-name">${gameState.playerName}</div>
            <div class="char-identity">${gameState.identity} · ${gameState.age}岁</div>
            ${gameState.master ? `<div class="char-master">${gameState.master}${getMasterTitle()}的${gameState.identity}</div>` : ''}
            ${gameState.personality ? `<div style="margin-top:8px;font-size:12px;color:var(--text-light);">性格：${gameState.personality}</div>` : ''}
            ${gameState.honorTitle ? `
<div style="margin-top:8px;">
    <span style="font-size:13px;color:var(--gold);
                 background:var(--gold-light);
                 padding:4px 12px;border-radius:12px;
                 border:1px solid var(--gold);">
        ✦ ${gameState.honorTitle}氏
    </span>
</div>` : ''}

        </div>

       ${gameState.currentTask ? `
<div class="stat-section" style="background:linear-gradient(135deg, ${gameState.currentTask.completed ? 'rgba(46,125,50,0.1)' : 'rgba(47,79,79,0.1)'} 0%, var(--white-jade) 100%);">
    <div class="stat-section-title">
        <svg><use href="#icon-free"/></svg>
        本月任务 ${gameState.currentTask.completed ? '<span style="color:#2E7D32;font-size:11px;">✅ 已完成</span>' : ''}
    </div>
    <div style="padding:10px;background:var(--bg-cream);border-radius:8px;${gameState.currentTask.completed ? 'opacity:0.7;' : ''}">
        <div style="font-size:14px;color:var(--text-main);margin-bottom:6px;">${gameState.currentTask.title}</div>
        <div style="font-size:12px;color:var(--text-light);margin-bottom:8px;">${gameState.currentTask.description}</div>
        <div style="font-size:11px;color:var(--gold);">🎯 ${gameState.currentTask.target}</div>
        <div style="font-size:11px;color:var(--green-ink);margin-top:4px;">🎁 ${gameState.currentTask.reward || '银两+威望'}</div>
    </div>
</div>
` : ''}


        <!-- 晋升进度 -->
${(() => {
    // ★ 剧本模式简化显示
    if (gameState.storyline) {
        const _config = getTitleConfig();
        const _levels = _config.levels;
        const _cl = gameState.identityLevel || 0;
        const _next = _levels[_cl + 1];
        if (_next) {
            return '<div class="stat-section" style="margin-bottom:12px;background:linear-gradient(135deg, var(--gold-light) 0%, var(--white-jade) 100%);border:1px solid var(--gold);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<div style="font-size:14px;color:var(--text-main);font-weight:bold;">' + gameState.identity + ' → ' + _next + '</div>' +
                '<div style="font-size:12px;color:var(--gold);">剧本模式</div></div>' +
                '<div style="font-size:11px;color:var(--text-light);margin-top:8px;">💡 晋升由AI根据剧情推进，满足好感+羁绊+威望+生子条件可触发</div></div>';
        } else {
            return '<div class="stat-section" style="margin-bottom:12px;text-align:center;"><div style="font-size:14px;color:var(--gold);">👑 已达最高身份：' + gameState.identity + '</div></div>';
        }
    }
    const _config = getTitleConfig();

                        const _levels = _config.levels;
                        const _cl = gameState.identityLevel || 0;
                        const _next = _levels[_cl + 1];
                        if (!_next) return '<div class="stat-section" style="margin-bottom:12px;text-align:center;"><div style="font-size:14px;color:var(--gold);">👑 已达最高身份：' + gameState.identity + '</div></div>';

                        const _master = gameState.npcs.find(n => n.isMaster);
                        const _mf = _master ? (_master.favor || 0) : 0;
                        const _mb = _master ? (_master.bindng || 0) : 0;

                        let conditions = [];
                        if (_cl === 0) {
                            conditions = [
                                { text: '生育子嗣', done: gameState.children.length > 0, current: gameState.children.length + '人', need: '≥1' },
                                { text: '主人好感', done: _mf >= 200, current: _mf, need: '≥200' },
                                { text: '主人羁绊', done: _mb >= 150, current: _mb, need: '≥150' },
                                { text: '威望', done: gameState.prestige >= 30, current: gameState.prestige, need: '≥30' },
                            ];
                        } else if (_cl === 1) {
                            conditions = [
                                { text: '生育2子', done: gameState.children.length >= 2, current: gameState.children.length + '人', need: '≥2' },
                                { text: '主人好感', done: _mf >= 300, current: _mf, need: '≥300' },
                                { text: '主人羁绊', done: _mb >= 250, current: _mb, need: '≥250' },
                                { text: '威望', done: gameState.prestige >= 60, current: gameState.prestige, need: '≥60' },
                            ];
                        } else if (_cl === 2) {
                            conditions = [
                                { text: '主人好感', done: _mf >= 350, current: _mf, need: '≥350' },
                                { text: '主人羁绊', done: _mb >= 350, current: _mb, need: '≥350' },
                                { text: '威望', done: gameState.prestige >= 150, current: gameState.prestige, need: '≥150' },
                            ];
                        }

                        const doneCount = conditions.filter(c => c.done).length;
                        const total = conditions.length;
                        const pct = total > 0 ? Math.floor((doneCount / total) * 100) : 0;

                        return `
    <div class="stat-section" style="margin-bottom:12px;background:linear-gradient(135deg, var(--gold-light) 0%, var(--white-jade) 100%);border:1px solid var(--gold);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <div style="font-size:14px;color:var(--text-main);font-weight:bold;">
                ${gameState.identity} → ${_next}
            </div>
            <div style="font-size:12px;color:var(--gold);">进度 ${doneCount}/${total}</div>
        </div>
        <div style="height:8px;background:rgba(47,79,79,0.1);border-radius:4px;overflow:hidden;margin-bottom:12px;">
            <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,var(--gold),var(--gold-light));border-radius:4px;transition:width 0.5s;"></div>
        </div>
        ${conditions.map(c =>
                            '<div style="display:flex;align-items:center;gap:8px;padding:5px 0;font-size:12px;">' +
                            '<span style="color:' + (c.done ? 'var(--green-ink)' : 'var(--text-light)') + ';">' + (c.done ? '✅' : '⬜') + '</span>' +
                            '<span style="flex:1;color:var(--text-main);">' + c.text + '</span>' +
                            '<span style="color:' + (c.done ? 'var(--green-ink)' : 'var(--red-main)') + ';">' + c.current + '/' + c.need + '</span>' +
                            '</div>'
                        ).join('')}
        <div style="font-size:10px;color:var(--text-light);margin-top:8px;text-align:center;">
            💡 满足生子条件可直接晋升，或满足好感+羁绊+威望条件
        </div>
    </div>`;
                    })()}

        <!-- 内宅份例 -->
        <div class="position-card">
            <div class="position-title">
                <svg><use href="#icon-crown"/></svg>
                内宅份例
            </div>
            <div class="position-grid">
                <div class="position-item">
                    <div class="position-label">月例银子</div>
                    <div class="position-value">${gameState.position.salary} 两</div>
                </div>
                <div class="position-item">
                    <div class="position-label">住处</div>
                    <div class="position-value">${gameState.position.residence}</div>
                </div>
                <div class="position-item">
                    <div class="position-label">差事</div>
                    <div class="position-value">${gameState.position.duty}</div>
                </div>
                <div class="position-item">
                    <div class="position-label">近月侍寝</div>
                    <div class="position-value highlight">${gameState.position.recentBedCount} 次</div>
                </div>
            </div>
        </div>

        <div class="stat-section">
            <div class="stat-section-title">
                <svg><use href="#icon-flower"/></svg>
                才艺属性
            </div>
            <div class="stat-row">
                <div class="stat-label">容貌</div>
                <div class="stat-bar"><div class="stat-fill beauty" style="width:${gameState.beauty / 5}%"></div></div>
                <div class="stat-value">${gameState.beauty}/500</div>
            </div>
            <div class="stat-row">
                <div class="stat-label">心计</div>
                <div class="stat-bar"><div class="stat-fill scheme" style="width:${gameState.scheme / 5}%"></div></div>
                <div class="stat-value">${gameState.scheme}/500</div>
            </div>
            <div class="stat-row">
                <div class="stat-label">威望</div>
                <div class="stat-bar"><div class="stat-fill prestige" style="width:${gameState.prestige / 5}%"></div></div>
                <div class="stat-value">${gameState.prestige}/500</div>
            </div>
            <div class="stat-row">
                <div class="stat-label">侍寝技巧</div>
                <div class="stat-bar"><div class="stat-fill bedskill" style="width:${gameState.bedSkill / 5}%"></div></div>
                <div class="stat-value">${gameState.bedSkill}/500</div>
            </div>
            <div class="stat-level">当前等级：${getBedSkillLevel()}</div>
        </div>

        <div class="stat-section">
            <div class="stat-section-title">
                <svg><use href="#icon-silver"/></svg>
                资源
            </div>
            <div class="resource-grid">
                <div class="resource-item">
                    <svg style="fill:var(--gold)"><use href="#icon-silver"/></svg>
                    <span>${gameState.silver} 两</span>
                </div>
                <div class="resource-item">
                    <svg style="fill:var(--green-ink)"><use href="#icon-connection"/></svg>
                    <span>${gameState.connections.length > 0 ? gameState.connections.join('、') : '无'}</span>
                </div>
            </div>
        </div>

        <div class="stat-section">
            <div class="stat-section-title">
                <svg><use href="#icon-heart"/></svg>
                身体状态
            </div>
            <div class="body-grid">
                <div class="body-item">
                    <span class="body-label">健康</span>
                    <span class="body-value ${gameState.healthValue > 60 ? 'good' : gameState.healthValue > 30 ? 'warning' : 'danger'}">${gameState.health}</span>
                </div>
                <div class="body-item">
                    <span class="body-label">周期</span>
                    <span class="body-value">${gameState.bodyPhase}</span>
                </div>
                <div class="body-item">
                    <span class="body-label">处子</span>
                    <span class="body-value">${gameState.isVirgin ? '是' : '否'}</span>
                </div>
                <div class="body-item">
                    <span class="body-label">侍寝</span>
                    <span class="body-value">${gameState.bedCount}次</span>
                </div>
                <div class="body-item">
                    <span class="body-label">怀孕</span>
                    <span class="body-value ${gameState.isPregnant ? 'warning' : ''}">${gameState.isPregnant ? `已孕${gameState.pregnantMonth}月` : '未孕'}</span>
                </div>
                <div class="body-item">
                    <span class="body-label">子嗣</span>
                    <span class="body-value">${gameState.children.length > 0 ? gameState.children.length + '人' : '无'}</span>
                </div>
                <div class="body-item">
    <span class="body-label">春心</span>
    <span class="body-value" style="color:${gameState.desire >= 60 ? 'var(--red-main)' : gameState.desire >= 40 ? 'var(--gold)' : 'var(--green-ink)'}">
        ${getDesireLevelName(gameState.desire || 20)}
    </span>
</div>
<div class="body-item">
    <span class="body-label">精神</span>
    <span class="body-value" style="color:${getMentalStateDesc().color};">
        ${getMentalStateDesc().state}
    </span>
</div>


            </div>
        </div>

               

                <!-- 技能特长 -->
<div class="stat-section">
    <div class="stat-section-title">
        <svg><use href="#icon-book"/></svg>
        技能特长
    </div>
    ${['music', 'painting', 'needlwork', 'cooking', 'medicine'].map(key => {
        const info = getSkillLevel(key);
        if (!info) return '';
        const t = hasTeacher(key);
        return '<div style="margin-bottom:14px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
            '<span style="font-size:13px;color:var(--green-ink);font-weight:bold;">' + info.config.name.substring(0, 1) + '</span>' +
            '<span style="font-size:13px;color:var(--text-main);">' + info.config.name + '</span>' +
            (t ? '<span style="font-size:9px;color:var(--gold);background:var(--gold-light);padding:1px 5px;border-radius:6px;">有师</span>' : '') +
            '</div>' +
            '<div style="text-align:right;">' +
            '<span style="font-size:12px;color:var(--red-main);font-weight:bold;">' + info.level.name + '</span>' +
            '<span style="font-size:10px;color:var(--text-light);margin-left:4px;">' + info.value + '/500</span>' +
            '</div>' +
            '</div>' +
            '<div style="height:6px;background:rgba(47,79,79,0.1);border-radius:3px;overflow:hidden;">' +
            '<div style="height:100%;width:' + (info.value / 5) + '%;background:linear-gradient(90deg,var(--green-ink),var(--green-light));border-radius:3px;"></div>' +
            '</div>' +
            (info.nextLevel ?
                '<div style="display:flex;justify-content:space-between;margin-top:3px;">' +
                '<span style="font-size:10px;color:var(--text-light);">下一级：' + info.nextLevel.name + '</span>' +
                '<span style="font-size:10px;color:var(--text-light);">还差' + (info.nextLevel.threshold - info.value) + '点</span>' +
                '</div>'
                : '<div style="font-size:10px;color:var(--gold);margin-top:3px;">✦ 已达最高</div>') +
            (info.level.desc ? '<div style="font-size:10px;color:var(--green-ink);margin-top:2px;">✨ ' + info.level.desc + '</div>' : '') +
            '</div>';
    }).join('')}
</div>


        <!-- 名声 -->
<div class="stat-section">
    <div class="stat-section-title">
        <svg><use href="#icon-rumor"/></svg>
        名声
    </div>
    <div class="stat-row">
        <div class="stat-label">府内名声</div>
        <div class="stat-value">${gameState.reputation || '新入府'}</div>
    </div>
</div>

                <!-- 子嗣 -->
        ${gameState.children.length > 0 ? `
        <div class="stat-section">
            <div class="stat-section-title">
                <svg><use href="#icon-child"/></svg>
                我的子嗣（${gameState.children.length}人）
            </div>
            ${gameState.children.map(child => `
                <div class="child-card">
                    <div class="child-header">
                        <div class="child-name">
                            <svg class="${child.gender === '男' ? 'male' : 'female'}"><use href="#icon-child"/></svg>
                            ${child.name}
                        </div>
                        <div class="child-age">${child.age || 0}岁</div>
                    </div>
                    <div class="child-info">
                        <div class="child-info-item">
                            <span>父亲</span>
                            <span style="color:${child.father === gameState.master ? 'var(--green-ink)' : 'var(--red-main)'}">
                                ${child.father || '未知'}
                            </span>
                        </div>
                        <div class="child-info-item">
                            <span>性格</span>
                            <span>${child.personality || '年幼'}</span>
                        </div>
                    </div>
                    ${child.direction ? `
                    <div class="child-direction">
                        <span class="direction-tag ${child.direction === '文' ? 'active' : ''}">文</span>
                        <span class="direction-tag ${child.direction === '武' ? 'active' : ''}">武</span>
                        <span class="direction-tag ${child.direction === '商' ? 'active' : ''}">商</span>
                        <span class="direction-tag ${child.direction === '艺' ? 'active' : ''}">艺</span>
                    </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
        ` : ''}

        ${(gameState.npcChildren && gameState.npcChildren.length > 0) ? `
        <div class="stat-section">
            <div class="stat-section-title">
                <svg><use href="#icon-child"/></svg>
                府中其他子嗣（${gameState.npcChildren.length}人）
            </div>
            ${gameState.npcChildren.map(child => `
                <div style="display:flex;justify-content:space-between;align-items:center;
                            padding:8px 10px;background:var(--bg-cream);border-radius:6px;margin-bottom:4px;">
                    <div>
                        <div style="font-size:13px;color:var(--text-main);">
                            ${child.name || '未取名'}
                            <span style="font-size:11px;color:var(--text-light);">（${child.gender}）</span>
                        </div>
                        <div style="font-size:11px;color:var(--text-light);">
                            母：${child.mother} · 父：${child.father || gameState.master}
                        </div>
                    </div>
                    <div style="font-size:11px;color:var(--gold);">${child.born || ''}</div>
                </div>
            `).join('')}
        </div>
        ` : ''}

        ${gameState.memories && gameState.memories.length > 0 ? `
<div class="stat-section">
    <div class="stat-section-title">
        <svg><use href="#icon-memory"/></svg>
        回忆录（${gameState.memories.length}条）
    </div>
    ${gameState.memories.slice(0, 10).map(m => {
        const typeIcon = m.type === 'bed' ? '🌙' : m.type === 'promotion' ? '👑' : m.type === 'child' ? '👶' : m.type === 'secret' ? '🔒' : '📝';
        return `
        <div class="memory-card">
            <div class="memory-time">${typeIcon} ${m.date}</div>
            <div class="memory-content">${m.title}</div>
            <div style="font-size:11px;color:var(--text-light);margin-top:4px;">${m.content}</div>
        </div>`;
    }).join('')}
</div>
` : ''}
    `;
                      document.getElementById('characterContent').innerHTML = html;

                } catch(e) {
                    console.error('角色面板渲染失败:', e);
                    document.getElementById('characterContent').innerHTML = '<p style="color:var(--red-main);text-align:center;padding:20px;">面板加载失败，请刷新页面</p>';
                }
        }


function updateNpcDetailPanel(npc) {
                const isRecruited = (gameState.recruitedNpcs || []).includes(npc.name);
                const isAlly = (gameState.allies || []).includes(npc.name);

                let html = `
    <div class="npc-detail-header">
        <div class="npc-detail-avatar"><svg><use href="#icon-person"/></svg></div>
        <div class="npc-detail-name">${npc.name}</div>
        <div class="npc-detail-role">${npc.role} · ${npc.age || '?'}岁 · ${npc.gender}</div>
        <div class="npc-detail-tags">
            ${npc.personality ? npc.personality.split(/[,，、]/).map(t => '<span class="npc-tag">' + t.trim() + '</span>').join('') : ''}
            ${npc.isMaster ? '<span class="npc-tag" style="background:var(--red-main);color:white;">你的主人</span>' : ''}
            ${isRecruited ? '<span class="npc-tag" style="background:var(--green-ink);color:white;">已拉拢</span>' : ''}
            ${isAlly ? '<span class="npc-tag" style="background:#9C27B0;color:white;">🤝 盟友</span>' : ''}
        </div>
    </div>`;

                if (npc.appearance) {
                    html += `
        <div class="npc-detail-section">
            <div class="npc-detail-section-title">外貌</div>
            <p style="font-size:13px;color:var(--text-main);line-height:1.6;">${npc.appearance}</p>
        </div>`;
                }

                // 主人专属属性面板
            if (npc.isMaster) {
                const fickleDesc = (npc.fickle || 0) >= 80 ? '喜新厌旧' :
                    (npc.fickle || 0) >= 50 ? '略有花心' :
                        (npc.fickle || 0) >= 20 ? '偶有心动' : '专情';

                html += `
    <div class="npc-detail-section">
        <div class="npc-detail-section-title">主人属性</div>
        ${[
                        { label: '文才', value: npc.literacy || 0, desc: (npc.literacy || 0) >= 150 ? '博学多才，欣赏有才艺的你' : (npc.literacy || 0) >= 80 ? '略通文墨' : '武人习气' },
                        { label: '武艺', value: npc.martial || 0, desc: (npc.martial || 0) >= 150 ? '脾气刚烈，不容背叛' : (npc.martial || 0) >= 80 ? '略有武艺' : '文弱书生' },
                        { label: '权势', value: npc.power || 0, desc: (npc.power || 0) >= 150 ? '位高权重，晋升机会多' : (npc.power || 0) >= 80 ? '小有权势' : '平头百姓' },
                    ].map(attr => `
            <div class="stat-row" style="margin-bottom:10px;">
                <div class="stat-label" style="font-size:12px;">${attr.label}</div>
                <div class="stat-bar">
                    <div class="stat-fill scheme" style="width:${Math.min(100, (attr.value / 200) * 100)}%"></div>
                </div>
                <div style="width:30px;font-size:11px;color:var(--text-light);text-align:right;">${attr.value}</div>
            </div>
            <div style="font-size:10px;color:var(--text-light);margin-top:-8px;margin-bottom:8px;padding-left:70px;">${attr.desc}</div>
        `).join('')}
        <div style="padding:8px 10px;background:var(--bg-cream);border-radius:6px;font-size:12px;">
            <span style="color:var(--text-light);">花心程度：</span>
            <span style="color:${(npc.fickle || 0) >= 80 ? 'var(--red-main)' : (npc.fickle || 0) >= 50 ? 'var(--gold)' : 'var(--green-ink)'};">
                ${fickleDesc}
            </span>
            <div style="font-size:10px;color:var(--text-light);margin-top:4px;">
                ${(npc.fickle || 0) >= 80 ? '⚠️ 新来的NPC对你威胁极大，他容易移情' : (npc.fickle || 0) >= 50 ? '新面孔会让他分心，注意竞争' : '他一旦认定你，羁绊涨得更快'}
            </div>
        </div>
    </div>`;
            }


                if (npc.preference) {
                    html += `
        <div class="npc-detail-section">
            <div class="npc-detail-section-title">喜好</div>
            <p style="font-size:13px;color:var(--text-main);">${npc.preference}</p>
        </div>`;
                }

                html += `
    <div class="npc-detail-section">
        <div class="npc-detail-section-title">当前动态</div>
        <p style="font-size:13px;color:var(--text-main);">${npc.status || '未知'}</p>
    </div>`;

                // ===== 与你的关系 =====
                let extraBars = '';

                if (npc.gender === '男') {
    // 好感+羁绊（所有男性都有）
    extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label">好感</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, (npc.favor || 0) / 5)}%"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${npc.favor || 0}</span>
</div>
<div class="npc-favor-bar">
    <span class="npc-favor-label">羁绊</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, (npc.bindng || 0) / 5)}%;background:linear-gradient(90deg, #9C27B0, #E1BEE7);"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${npc.bindng || 0}</span>
</div>`;

    // 情欲+占有欲+非分之想（排除长辈/老仆）
    if (!isElderOrOldServant(npc)) {
        const desire = npc.desire || 0;
        const desireColor = desire >= 60 ? 'var(--red-main)' : desire >= 40 ? 'var(--gold)' : 'var(--text-light)';
        extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:${desireColor};">情欲</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${desire}%;background:linear-gradient(90deg, #FF5722, #FFB74D);"></div></div>
    <span style="font-size:10px;color:${desireColor};">${getDesireLevelName(desire)}</span>
</div>`;

        if (npc.gender === '男' && desire > 0) {
            extraBars += `<div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">
                ${npc.isMaster ?
                    (desire >= 80 ? '→ 今夜必定翻牌，可能白天就临幸' :
                        desire >= 60 ? '→ 今夜大概率翻牌' :
                            desire >= 40 ? '→ 正常翻牌概率' : '→ 可能独寝') :
                    (desire >= 60 ? '→ ⚠️ 他可能主动接近你（危险！）' :
                        desire >= 40 ? '→ 他对你有几分兴趣' : '')}
            </div>`;
        }

        const poss = npc.possessiveness || 0;
        if (poss > 20) {
            const possColor = poss >= 70 ? 'var(--red-main)' : poss >= 40 ? 'var(--gold)' : 'var(--text-light)';
            extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:${possColor};">占有</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${poss}%;background:linear-gradient(90deg, #4A148C, #CE93D8);"></div></div>
    <span style="font-size:10px;color:${possColor};">${getPossessivenessName(poss)}</span>
</div>`;
        }

        if (!npc.isMaster && desire > 50) {
            extraBars += `<div style="font-size:10px;color:var(--red-main);margin-top:4px;padding:4px 8px;background:rgba(217,83,79,0.1);border-radius:4px;">他对你有了非分之想</div>`;
        }
    }

    // 主人专属：favorMap显示（在isElderOrOldServant判断外面）
    if (npc.isMaster && npc.favorMap && Object.keys(npc.favorMap).length > 1
        && (npc.bindng || 0) >= 150 && (gameState.masterPreferences?.length > 0 || (npc.bindng || 0) >= 200)) {

        const otherEntries = Object.entries(npc.favorMap)
            .filter(([name]) => name !== gameState.playerName)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        if (otherEntries.length > 0) {
            extraBars += `
<div style="margin-top:10px;padding:8px 10px;background:var(--bg-cream);border-radius:8px;">
    <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;">他对府中各人的好感</div>
    ${otherEntries.map(([name, score]) => {
        const targetNpc = gameState.npcs.find(n => n.name === name);
        const color = score >= 200 ? 'var(--red-main)' : score >= 100 ? 'var(--gold)' : 'var(--text-light)';
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:11px;">
            <span style="color:var(--text-main);">${name}${targetNpc ? '（' + targetNpc.role + '）' : ''}</span>
            <span style="color:${color};font-weight:bold;">${score}</span>
        </div>`;
    }).join('')}
    <div style="font-size:10px;color:var(--text-light);margin-top:6px;text-align:center;">
        你的好感：<strong style="color:var(--red-main);">${npc.favorMap[gameState.playerName] || npc.favor || 0}</strong>
    </div>
</div>`;
        }
    }

if (extraBars) {
    html += `<div class="npc-detail-section">
        <div class="npc-detail-section-title">与你的关系</div>
        ${extraBars}
    </div>`;
    extraBars = '';
}
}
 else {
                    // 女性NPC的好感
                    html += `
        <div class="npc-detail-section">
            <div class="npc-detail-section-title">与你的关系</div>
            <div class="npc-relation-bar">
                <div class="npc-relation-bar-header">
                    <span>好感度</span>
                    <span>${npc.favor || 0}/500</span>
                </div>
                <div class="npc-relation-bar-track">
                    <div class="npc-relation-bar-fill favor" style="width:${Math.min(100, Math.max(0, ((npc.favor || 0) + 100) / 6))}%"></div>
                </div>
            </div>
            <div class="npc-detail-row" style="margin-top:8px;">
                <span class="npc-detail-label">她对你</span>
                <span class="npc-detail-value">${(npc.favor || 0) >= 100 ? '亲近友善' : (npc.favor || 0) >= 50 ? '尚算友善' : (npc.favor || 0) <= -50 ? '敌视仇恨' : (npc.favor || 0) <= 0 ? '冷淡疏远' : '普通'}</span>
            </div>
            ${(npc.favor || 0) >= 80 && (npc.jealousy || 0) < 100 ? '<div style="font-size:11px;color:var(--green-ink);margin-top:6px;">💡 好感足够，可以尝试结盟</div>' : ''}
        </div>`;
                }

                // ===== 嫉妒（女性） =====
                if (npc.gender === '女' && (npc.jealousy || 0) > 0 && npc.category !== 'servant') {
                    const j = npc.jealousy || 0;
                    const jColor = j >= 200 ? '#c00' : j >= 150 ? 'var(--red-main)' : j >= 100 ? 'var(--gold)' : 'var(--text-light)';
                    html += `
        <div class="npc-detail-section">
            <div class="npc-detail-section-title" style="color:${jColor};">对你的嫉妒</div>
            <div class="npc-relation-bar">
                <div class="npc-relation-bar-header">
                    <span>嫉妒值</span>
                    <span style="color:${jColor}">${j}/500</span>
                </div>
                <div class="npc-relation-bar-track">
                    <div class="npc-relation-bar-fill" style="width:${j / 5}%;background:linear-gradient(90deg, #c00, #f88);"></div>
                </div>
            </div>
            <div style="font-size:12px;color:var(--text-main);margin-top:8px;padding:8px;background:var(--bg-cream);border-radius:6px;">
                ${j >= 200 ? '🚨 她恨你入骨，随时可能痛下杀手' :
                            j >= 150 ? '⚠️ 她对你恨之入骨，已经在谋划害你' :
                                j >= 100 ? '⚠️ 她对你心怀不满，可能会采取行动' :
                                    j >= 50 ? '她对你有些警惕和不满' : '轻微的醋意'}
            </div>
            <div style="font-size:11px;color:var(--text-light);margin-top:6px;">
                💡 ${(npc.favor || 0) >= 50 ? '好感还不错，送礼或帮忙可以降低嫉妒' : '可以送礼、主动示好来缓和关系'}
            </div>
        </div>`;
                }

                            // ===== 内心状态（情欲+占有欲） =====
                const desire = npc.desire || 0;
                const poss = npc.possessiveness || 0;

                if (npc.gender === '男') {
                    // 男性NPC的情欲和占有欲已经在"与你的关系"里显示过了，不重复
                } else if ((desire > 20 || poss > 20) && npc.category !== 'servant' && npc.category !== 'elder') {

                    html += `
        <div class="npc-detail-section">
            <div class="npc-detail-section-title">内心状态</div>`;

                    // 情欲
                    const desireColor = desire >= 60 ? 'var(--red-main)' : desire >= 40 ? 'var(--gold)' : 'var(--text-light)';
                    html += `
<div class="npc-relation-bar" style="margin-bottom:10px;">
    <div class="npc-relation-bar-header">
        <span>${npc.gender === '女' ? '春心' : '情欲'}</span>

                    <span style="color:${desireColor}">${getDesireLevelName(desire)}</span>
                </div>
                <div class="npc-relation-bar-track">
                    <div class="npc-relation-bar-fill" style="width:${desire}%;background:linear-gradient(90deg, #FF5722, #FFB74D);"></div>
                </div>
            </div>`;

                    if (npc.gender === '男' && desire > 0) {
                        html += `<div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">
                ${npc.isMaster ?
                                (desire >= 80 ? '→ 今夜必定翻牌，可能白天就临幸' :
                                    desire >= 60 ? '→ 今夜大概率翻牌' :
                                        desire >= 40 ? '→ 正常翻牌概率' : '→ 可能独寝') :
                                (desire >= 60 ? '→ ⚠️ 他可能主动接近你（危险！）' :
                                    desire >= 40 ? '→ 他对你有几分兴趣' : '')}
            </div>`;
                    }

                    if (npc.gender === '女' && desire > 30) {
                        html += `<div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">
                ${desire >= 70 ? '→ 她争宠非常积极，嫉妒增长加速' :
                                desire >= 50 ? '→ 她在积极争宠' : '→ 偶尔会争宠'}
            </div>`;
                    }

                    // 占有欲（男性）
                    if (npc.gender === '男' && poss > 20) {
                        const possColor = poss >= 70 ? 'var(--red-main)' : poss >= 40 ? 'var(--gold)' : 'var(--text-light)';
                        html += `
            <div class="npc-relation-bar" style="margin-bottom:10px;">
                <div class="npc-relation-bar-header">
                    <span>占有欲</span>
                    <span style="color:${possColor}">${getPossessivenessName(poss)}</span>
                </div>
                <div class="npc-relation-bar-track">
                    <div class="npc-relation-bar-fill" style="width:${poss}%;background:linear-gradient(90deg, #4A148C, #CE93D8);"></div>
                </div>
            </div>`;

                        if (npc.isMaster) {
                            html += `<div style="font-size:11px;color:var(--text-main);padding:8px;background:var(--bg-cream);border-radius:6px;">
                    ${poss >= 80 ? '🔒 他视你为禁脔<br>· 你的社交行动严重受限<br>· 私会被发现几乎必死<br>· 但别人也不敢轻易动你<br>· 赏赐丰厚，月例额外+' :
                                    poss >= 60 ? '⚠️ 他占有欲很强<br>· 不喜欢你和别的男人接触<br>· 被发现和人走近会很不高兴<br>· 他对你赏赐更多' :
                                        poss >= 40 ? '他有些在意你<br>· 偶尔会问你去了哪<br>· 和其他男人走太近要注意' :
                                            '他目前不太在意你的行踪'}
                </div>`;
                        } else {
                            html += `<div style="font-size:11px;color:var(--red-main);padding:8px;background:rgba(217,83,79,0.1);border-radius:6px;">
                    ${poss >= 60 ? '🚨 他对你产生了强烈的占有欲，非常危险！' :
                                    poss >= 40 ? '⚠️ 他想独占你，可能会做出冲动行为' : '他有些在意你'}
                </div>`;
                        }
                    }

                    html += `</div>`;
                }

                // ===== 与其他人的关系 =====
            if (npc.relations && Object.keys(npc.relations).length > 0) {
                html += `
    <div class="npc-detail-section">
        <div class="npc-detail-section-title">与其他人的关系</div>`;

                Object.entries(npc.relations).forEach(([name, value]) => {
                    const otherNpc = gameState.npcs.find(n => n.name === name);
                    if (!otherNpc) return;
                    const desc = value >= 60 ? '亲近' : value >= 30 ? '友善' : value >= 0 ? '普通' : value >= -30 ? '冷淡' : '敌对';
                    const color = value >= 30 ? 'var(--green-ink)' : value >= 0 ? 'var(--text-light)' : 'var(--red-main)';
                    html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:12px;">
                <span>${name}（${otherNpc.role}）</span>
                <span style="color:${color};">${desc}（${value}）</span>
            </div>`;
                });

                html += `</div>`;
            }

 
                // 编辑删除按钮
                html += `
    <div style="margin-top:15px;display:flex;gap:10px;">
        <button class="btn btn-secondary" onclick="openEditNpcModal('${npc.name}')" style="flex:1;padding:10px;">
            ✏️ 编辑
        </button>
        ${!npc.isMaster ? `
        <button class="btn btn-secondary" onclick="deleteNpc('${npc.name}');showPanel('relation');" style="flex:1;padding:10px;border-color:var(--red-main);color:var(--red-main);">
            🗑️ 删除
        </button>` : ''}
    </div>`;

                document.getElementById('npcDetailContent').innerHTML = html;
            }

function updateInfoPanel() {
            let html = '';
            

            // ========== 恩宠排行榜 ==========
        const config2 = getTitleConfig();
               const competitors = gameState.npcs.filter(n => {
    if (n.gender !== '女') return false;
    if (n.isMaster) return false;
    const role = n.role || '';
    const s = n.status || '';
    if (DEAD_RE.test(s)) return false;
    if (role.includes('之子') || role.includes('之女') || role.includes('所出') ||
        role.includes('少爷') || role.includes('小姐') || role.includes('公子')) return false;
    if (isElderOrOldServant(n)) return false;
    // ★ 按category排除仆从和长辈
    if (n.category === 'servant' || n.category === 'elder') return false;
    // ★ 优先用category判断
    if (n.category === 'competitor' || n.category === 'wife') return true;
    return role.includes('夫人') || role.includes('正室') ||
        role.includes('姨娘') || role.includes('通房') || role.includes('侧室') ||
        role.includes('妾') || role.includes(config2.concubine) ||
        config2.levels.some(l => role.includes(l));
});




        const masterNpc = gameState.npcs.find(n => n.isMaster);

        // 用favorMap计算综合得宠分
        function calcFavorScore(name, recentBed) {
            const mf = masterNpc?.favorMap?.[name] || 0;
            return Math.floor(mf * 0.6 + recentBed * 20);
        }

        const playerScore = calcFavorScore(gameState.playerName, gameState.position.recentBedCount || 0);

        const allRanking = [
            {
                name: gameState.playerName,
                role: gameState.identity,
                bedCount: gameState.position.recentBedCount || 0,
                masterFavor: masterNpc?.favorMap?.[gameState.playerName] || (masterNpc?.favor || 0),
                score: playerScore,
                isPlayer: true,
                favorLevel: calculateFavorLevel().level,
                favorColor: calculateFavorLevel().color
            },
            ...competitors.map(n => {
                const score = calcFavorScore(n.name, n.recentBedCount || 0);
                const fl = getNpcFavorLevel(n.name);
                return {
                    name: n.name,
                    role: n.role,
                    bedCount: n.recentBedCount || 0,
                    masterFavor: masterNpc?.favorMap?.[n.name] || 0,
                    score: score,
                    isPlayer: false,
                    favorLevel: fl.level,
                    favorColor: fl.color,
                    isPregnant: n.isPregnant,
                    isSick: n.isSick,
                    isNew: n._isNew || false
                };
            })
        ].sort((a, b) => b.score - a.score);

        if (allRanking.length > 1) {
            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-crown"/></svg>
            内宅宠爱榜
        </div>
        <div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">
            综合得分 = 主人好感×0.6 + 侍寝次数×20
        </div>
        ${allRanking.map((r, i) => {
                const rankIcon = i === 0 ? '👑' : i === 1 ? '二' : i === 2 ? '三' : (i + 1);
                const bgColor = r.isPlayer
                    ? 'linear-gradient(135deg, var(--red-light), var(--white-jade))'
                    : 'var(--bg-cream)';
                const border = r.isPlayer ? 'border:1px solid var(--red-main);' : '';
                                const isNew = r.isNew || false;
                
                const statusTag = r.isPregnant
                    ? '<span style="font-size:9px;color:#9C27B0;background:rgba(156,39,176,0.1);padding:1px 5px;border-radius:8px;margin-left:4px;">有孕</span>'
                    : r.isSick
                        ? '<span style="font-size:9px;color:#999;background:rgba(0,0,0,0.05);padding:1px 5px;border-radius:8px;margin-left:4px;">抱恙</span>'
                        : '';
                                        const newTag = isNew ? '<span style="font-size:9px;color:var(--red-main);background:rgba(217,83,79,0.1);padding:1px 5px;border-radius:8px;margin-left:4px;">🆕 新人</span>' : '';


                return `
            <div style="display:flex;justify-content:space-between;align-items:center;
                        padding:10px 12px;margin-bottom:6px;
                        background:${bgColor};border-radius:8px;${border}">
                <div style="display:flex;align-items:center;gap:10px;">
                    <span style="font-size:${i === 0 ? '18' : '14'}px;width:24px;text-align:center;">
                        ${i === 0 ? '👑' : i + 1}
                    </span>
                    <div>
                        <div style="font-size:13px;color:var(--text-main);">
                            ${r.name}${r.isPlayer ? '（你）' : ''}${statusTag}${newTag}
                        </div>
                        <div style="font-size:10px;color:var(--text-light);">${r.role}</div>
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:13px;color:${r.favorColor};font-weight:bold;">
                        ${r.favorLevel}
                    </div>
                    <div style="font-size:10px;color:var(--text-light);">
                        主人好感${r.masterFavor} · 侍寝${r.bedCount}次
                    </div>
                    <div style="font-size:10px;color:var(--gold);">
                        得宠分：${r.score}
                    </div>
                </div>
            </div>`;
            }).join('')}
        <div style="font-size:10px;color:var(--text-light);text-align:center;margin-top:6px;">
            每月初侍寝次数重置
        </div>
    </div>`;

        } else if (allRanking.length === 1) {
            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-crown"/></svg>
            恩宠状况
        </div>
        <div style="text-align:center;padding:15px;color:var(--text-light);font-size:13px;">
            府中暂无其他姨娘通房<br>
            <span style="color:var(--gold);">你独享恩宠</span>
        </div>
    </div>`;
        }


        // ========== 派系关系 ==========
        const wifeFaction = gameState.npcs.filter(n => n.faction === 'wife');
        const elderFaction = gameState.npcs.filter(n => n.faction === 'elder');
        const neutralFaction = gameState.npcs.filter(n => !n.faction && n.gender === '女' && !n.isMaster);

        if (wifeFaction.length > 0 || elderFaction.length > 0) {
            const factionNames = { wife: '夫人派', elder: '长辈派', neutral: '中立' };
            const playerF = gameState.playerFaction;

            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-connection"/></svg>
            内宅派系
        </div>
        <div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">
            你当前：<strong style="color:${playerF ? 'var(--red-main)' : 'var(--text-light)'};">${playerF ? factionNames[playerF] : '未站队'}</strong>
            ${!playerF ? ' <span style="font-size:10px;">（可在社交中选择站队）</span>' : ''}
        </div>`;

            if (wifeFaction.length > 0) {
                html += `<div style="padding:8px 10px;background:rgba(217,83,79,0.05);border-radius:6px;margin-bottom:6px;border-left:2px solid var(--red-main);">
            <div style="font-size:12px;color:var(--red-main);margin-bottom:4px;">👗 夫人派（${wifeFaction.length}人）</div>
            <div style="font-size:11px;color:var(--text-light);">${wifeFaction.map(n => n.name).join('、')}</div>
        </div>`;
            }
            if (elderFaction.length > 0) {
                html += `<div style="padding:8px 10px;background:rgba(47,79,79,0.05);border-radius:6px;margin-bottom:6px;border-left:2px solid var(--green-ink);">
            <div style="font-size:12px;color:var(--green-ink);margin-bottom:4px;">🏛️ 长辈派（${elderFaction.length}人）</div>
            <div style="font-size:11px;color:var(--text-light);">${elderFaction.map(n => n.name).join('、')}</div>
        </div>`;
            }
            if (neutralFaction.length > 0) {
                html += `<div style="padding:8px 10px;background:rgba(201,168,108,0.05);border-radius:6px;margin-bottom:6px;border-left:2px solid var(--gold);">
            <div style="font-size:12px;color:var(--gold);margin-bottom:4px;">⚖️ 中立（${neutralFaction.length}人）</div>
            <div style="font-size:11px;color:var(--text-light);">${neutralFaction.map(n => n.name).join('、')}</div>
        </div>`;
            }

            if (!playerF) {
                html += `<div style="display:flex;gap:8px;margin-top:10px;">
            ${wifeFaction.length > 0 ? '<button onclick="chooseFaction(\'wife\')" style="flex:1;padding:8px;font-size:11px;background:var(--red-light);border:1px solid var(--red-main);border-radius:6px;cursor:pointer;font-family:inherit;color:var(--red-main);">投靠夫人派</button>' : ''}
            ${elderFaction.length > 0 ? '<button onclick="chooseFaction(\'elder\')" style="flex:1;padding:8px;font-size:11px;background:rgba(47,79,79,0.1);border:1px solid var(--green-ink);border-radius:6px;cursor:pointer;font-family:inherit;color:var(--green-ink);">投靠长辈派</button>' : ''}
        </div>`;
            }

            html += `</div>`;
        }
        // ========== 世界大事件 ==========
        if (gameState.worldEvents && gameState.worldEvents.length > 0) {
            html += `
    <div class="stat-section" style="margin-bottom:15px;background:linear-gradient(135deg,rgba(47,79,79,0.05),var(--white-jade));border:1px solid var(--green-ink);">
        <div class="stat-section-title">
            <svg><use href="#icon-schedule"/></svg>
            府外大事
        </div>
        ${gameState.worldEvents.slice(0, 5).map(e => `
            <div style="display:flex;gap:10px;padding:8px 10px;background:var(--bg-cream);border-radius:6px;margin-bottom:6px;">
                <span style="font-size:11px;color:var(--green-ink);min-width:40px;">${e.year}年</span>
                <span style="font-size:12px;color:var(--text-main);">${e.desc || e.type}</span>
            </div>
        `).join('')}
    </div>`;
        }

        
        

        // ========== 主人心声 ==========
        const master = gameState.npcs.find(n => n.isMaster);
        const canViewDiary = master && (master.bindng || 0) >= 200;

        html += `<div class="stat-section">
    <div class="stat-section-title">
        <svg><use href="#icon-book"/></svg>
        ${master?.name || '主人'}的心声
    </div>`;

        if (!canViewDiary) {
            html += `
        <div style="text-align:center;padding:20px;color:var(--text-light);">
            <div style="font-size:24px;margin-bottom:10px;">🔒</div>
            <div style="font-size:13px;">羁绊不足，无法窥探主人心思</div>
            <div style="font-size:11px;margin-top:8px;color:var(--gold);">
                当前羁绊：${master?.bindng || 0}/200
            </div>
        </div>
    `;
        } else if (gameState.masterDiary.length === 0) {
            html += `
        <div style="text-align:center;padding:20px;color:var(--text-light);">
            <div style="font-size:13px;">暂无日记</div>
            <div style="font-size:11px;margin-top:8px;">随着时间推移，主人可能会写下心声...</div>
        </div>
    `;
        } else {
            gameState.masterDiary.forEach((diary, index) => {
                html += `
            <div style="background:linear-gradient(135deg, #FFF8E7 0%, var(--white-jade) 100%);
                        border:1px solid var(--gold);
                        border-radius:10px;
                        padding:12px;
                        margin-bottom:10px;
                        ${index === 0 ? 'border-left:3px solid var(--red-main);' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-size:11px;color:var(--gold);">📅 ${diary.date}</span>
                    <span style="font-size:10px;color:var(--text-light);background:var(--bg-cream);padding:2px 8px;border-radius:10px;">
                        ${diary.mood}
                    </span>
                </div>
                <div style="font-size:13px;color:var(--text-main);line-height:1.8;font-style:italic;">
                    "${diary.content}"
                </div>
                ${index === 0 ? '<div style="font-size:10px;color:var(--red-main);margin-top:8px;">✨ 最新</div>' : ''}
            </div>
        `;
            });
        }

        html += '</div>';

        

                // ========== NPC行动日志（修改为暗探模式） ==========
        const allLogs = gameState.npcActionLog || [];
const showAllLogs = gameState._showAllLogs;
const recentLogs = showAllLogs ? allLogs : allLogs.slice(0, 5);
if (allLogs.length > 0) {

            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-eye"/></svg>
            暗探回报
        </div>
        <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;padding-left:5px;">
            ⚠️ 只有收买过的人（已拉拢），才能看到其具体动向。
        </div>
        
        ${recentLogs.map(log => {
                // 【核心逻辑】检查是否是你的人
                // 注意：如果是你自己(玩家)或者公开的大事件，也可以默认显示，这里只限制NPC
                const isRecruited = (gameState.recruitedNpcs || []).includes(log.npcName);

                // 如果是已拉拢，显示内容；否则显示模糊文字
                const displayContent = isRecruited ? log.text : '府里似乎有些动静，但无人来报...';
                const displayName = isRecruited ? log.npcName : '？？？';

                // 样式区分
                const bgColor = isRecruited ? 'var(--bg-cream)' : 'rgba(0,0,0,0.03)';
                const textColor = isRecruited ? 'var(--text-main)' : '#999';
                const icon = isRecruited ? '👁️' : '🔒';

                return `
            <div style="display:flex;gap:8px;padding:8px;
                        background:${bgColor};border-radius:6px;
                        margin-bottom:4px;font-size:12px;align-items:center;">
                <span style="color:var(--gold);min-width:75px;font-size:10px;">
                    ${log.period}
                </span>
                <span style="min-width:20px;">${icon}</span>
                <div style="flex:1;">
                    <div style="font-size:11px;color:${isRecruited ? 'var(--green-ink)' : '#999'};font-weight:bold;">
                        ${displayName}
                    </div>
                    <div style="color:${textColor};">
                        ${displayContent}
                    </div>
                </div>
            </div>
        `;
                       }).join('')}
        ${allLogs.length > 5 ? `
            <div style="text-align:center;margin-top:8px;">
                <button onclick="gameState._showAllLogs=!gameState._showAllLogs;updateInfoPanel();" 
                    style="padding:6px 20px;background:var(--bg-cream);border:1px solid var(--gold);border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;color:var(--gold);">
                    ${showAllLogs ? '收起 ▲' : `展开全部（${allLogs.length}条）▼`}
                </button>
            </div>
        ` : ''}
    </div>`;
        }






        // ========== 传闻流言 ==========
        if (gameState.rumors && gameState.rumors.length > 0) {
            const showAll = gameState._showAllRumors;
            const displayRumors = showAll ? gameState.rumors : gameState.rumors.slice(0, 5);
            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-rumor"/></svg>
            传闻流言（${gameState.rumors.length}条）
        </div>
        ${displayRumors.map(r => `<div class="rumor-item">${r}</div>`).join('')}
        ${gameState.rumors.length > 5 ? `
            <div style="text-align:center;margin-top:8px;">
                <button onclick="gameState._showAllRumors=!gameState._showAllRumors;updateInfoPanel();" 
                    style="padding:6px 20px;background:var(--bg-cream);border:1px solid var(--gold);border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;color:var(--gold);">
                    ${showAll ? '收起 ▲' : `展开全部（${gameState.rumors.length}条）▼`}
                </button>
            </div>
        ` : ''}
    </div>
`;
        }

        // ========== 敌方联盟警告 ==========
        if (gameState.npcAlliances && gameState.npcAlliances.length > 0) {
            html += `
    <div class="stat-section" style="margin-bottom:15px;border:1px solid var(--red-main);">
        <div class="stat-section-title" style="color:var(--red-main);">
            <svg style="fill:var(--red-main);"><use href="#icon-warning"/></svg>
            敌方联盟（${gameState.npcAlliances.length}组）
        </div>
        ${gameState.npcAlliances.map(a => {
                const nA = gameState.npcs.find(n => n.name === a[0]);
                const nB = gameState.npcs.find(n => n.name === a[1]);
                return `
            <div style="padding:10px;background:rgba(217,83,79,0.05);border-radius:8px;margin-bottom:8px;">
                <div style="font-size:13px;color:var(--text-main);margin-bottom:6px;">
                    ${a[0]}（${nA?.role || '?'}）🤝 ${a[1]}（${nB?.role || '?'}）
                </div>
                <div style="font-size:11px;color:var(--red-main);margin-bottom:8px;">⚠️ 她们可能联手对付你，攻击威力加倍</div>
                <button onclick="dismantleAlliance('${a[0]}', '${a[1]}')" style="width:100%;padding:6px;font-size:11px;background:var(--red-light);border:1px solid var(--red-main);border-radius:5px;cursor:pointer;font-family:inherit;color:var(--red-main);">
                    💔 尝试瓦解此联盟
                </button>
            </div>`;
            }).join('')}
    </div>`;
        }

        // ========== 调查进度 ==========
        if (gameState.investigations && gameState.investigations.length > 0) {
            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title">
            <svg><use href="#icon-eye"/></svg>
            进行中的调查（${gameState.investigations.length}项）
        </div>
        ${gameState.investigations.map(inv => {
                const pct = Math.floor((inv.clues / inv.cluesNeeded) * 100);
                const canExpose = inv.clues >= inv.cluesNeeded;
                return `
            <div style="padding:12px;background:var(--white-jade);border:1px solid rgba(47,79,79,0.2);border-left:3px solid ${canExpose ? 'var(--green-ink)' : 'var(--gold)'};border-radius:0 8px 8px 0;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-size:13px;color:var(--text-main);">🔍 调查${inv.target}</span>
                    <span style="font-size:11px;color:var(--text-light);">起于${inv.startDate}</span>
                </div>
                <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;">原因：${({
    'poison_food': '在食物中下毒',
    'frame': '栽赃陷害',
    'steal_item': '偷窃物品',
    'spread_rumor': '散播谣言',
    'block_bed': '阻挠侍寝',
    'report_to_wife': '向主母告状',
    'verbal_attack': '言语羞辱',
    'sabotage': '蓄意破坏',
    'block_path': '拦路刁难',
    'cold_shoulder': '排挤冷落',
    'sarcasm': '冷嘲热讽',
    'compete_favor': '争宠抢恩'
})[inv.reason] || inv.reason}</div>
                <div style="height:6px;background:rgba(47,79,79,0.1);border-radius:3px;overflow:hidden;margin-bottom:6px;">
                    <div style="height:100%;width:${pct}%;background:${canExpose ? 'var(--green-ink)' : 'var(--gold)'};border-radius:3px;"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:8px;">
                    <span>线索 ${inv.clues}/${inv.cluesNeeded}</span>
                    <span>${canExpose ? '✅ 证据充足' : '继续调查中...'}</span>
                </div>
                <div style="display:flex;gap:8px;">
                    <button onclick="investigateTarget('${inv.target}')" style="flex:1;padding:6px;font-size:11px;background:var(--gold-light);border:1px solid var(--gold);border-radius:5px;cursor:pointer;font-family:inherit;">
                        🔍 继续调查（消耗1行动点）
                    </button>
                    ${canExpose ? '<button onclick="exposeTarget(\'' + inv.target + '\')" style="flex:1;padding:6px;font-size:11px;background:var(--green-ink);color:white;border:none;border-radius:5px;cursor:pointer;font-family:inherit;">⚔️ 揭发</button>' : ''}
                </div>
            </div>`;
            }).join('')}
    </div>`;
        }


        // ========== 掌握的秘密 ==========
        const secrets = gameState.secrets || [];

        html += `<div class="stat-section">
    <div class="stat-section-title">
        <svg><use href="#icon-eye"/></svg>
        掌握的秘密（${secrets.length}条）
    </div>`;

        if (secrets.length > 0) {
            const showAllSecrets = gameState._showAllSecrets;
            const displaySecrets = showAllSecrets ? secrets : secrets.slice(0, 3);

            displaySecrets.forEach((secret, index) => {
                html += `
        <div class="secret-card" style="background:var(--white-jade);border:1px solid rgba(47,79,79,0.2);border-radius:8px;padding:12px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:13px;color:var(--text-main);">🔒 ${secret.target && secret.target !== '未知' ? secret.target + '的秘密' : '一个秘密'}</span>
                <span style="font-size:10px;color:var(--text-light);">${secret.date || ''}</span>
            </div>
            <div style="font-size:12px;color:var(--text-main);line-height:1.5;margin-bottom:10px;">${secret.content}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
    ${secret.level === 'hearsay' ? `
    <button onclick="upgradeSecret(${index})" style="flex:1;padding:5px;font-size:11px;background:var(--gold-light);border:1px solid var(--gold);border-radius:4px;cursor:pointer;">调查</button>
    ` : ''}
    <button onclick="useSecret(${index}, 'threaten')" style="flex:1;padding:5px;font-size:11px;background:var(--bg-cream);border:1px solid var(--green-ink);border-radius:4px;cursor:pointer;" ${secret.level === 'hearsay' ? 'disabled title="需要实证才能威胁"' : ''}>威胁</button>
    <button onclick="useSecret(${index}, 'expose')" style="flex:1;padding:5px;font-size:11px;background:var(--bg-cream);border:1px solid var(--red-main);border-radius:4px;cursor:pointer;" ${secret.level === 'hearsay' ? 'disabled title="需要实证才能告发"' : ''}>告发</button>
    <button onclick="useSecret(${index}, 'trade')" style="flex:1;padding:5px;font-size:11px;background:var(--bg-cream);border:1px solid var(--gold);border-radius:4px;cursor:pointer;">交易</button>
</div>
${secret.level === 'hearsay' && secret.expiresIn ? `<div style="font-size:10px;color:var(--red-main);margin-top:4px;">⏳ ${secret.expiresIn}旬后过期</div>` : ''}

        </div>
    `;
            });

            if (secrets.length > 3) {
                html += `
        <div style="text-align:center;margin-top:8px;">
            <button onclick="gameState._showAllSecrets=!gameState._showAllSecrets;updateInfoPanel();" 
                style="padding:6px 20px;background:var(--bg-cream);border:1px solid var(--gold);border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;color:var(--gold);">
                ${showAllSecrets ? '收起 ▲' : `展开全部（${secrets.length}条）▼`}
            </button>
        </div>`;
            }
        } else {
            html += '<p style="color:var(--text-light);text-align:center;padding:20px;font-size:12px;">暂无秘密<br>可通过【打探】行动获取</p>';
        }
        html += '</div>';


        document.getElementById('infoContent').innerHTML = html;
    }

                    
    // 更新物品面板
    function updateItemPanel() {
            const items = gameState.items || [];

            if (items.length === 0) {
                document.getElementById('itemContent').innerHTML = `
            <p style="color:var(--text-light);text-align:center;padding:40px;">
                暂无物品<br><span style="font-size:12px;">点击【采买】购买</span>
            </p>`;
                return;
            }

            let html = '';

            // 装备栏
            const slotConfig = [
                { key: 'headwear', name: '头饰', icon: '👑' },
                { key: 'jewelry', name: '首饰', icon: '💍' },
                { key: 'dress', name: '衣裳', icon: '👗' },
                { key: 'shoes', name: '鞋履', icon: '👠' }
            ];

            html += `
    <div class="stat-section" style="margin-bottom:15px;">
        <div class="stat-section-title"><svg><use href="#icon-flower"/></svg>当前装扮</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
            ${slotConfig.map(s => {
                const eqId = gameState.equipped?.[s.key];
                const eqData = eqId ? (ITEM_DATABASE[eqId] || items.find(i => i.id === eqId)) : null;
                return '<div style="padding:8px;background:var(--bg-cream);border-radius:8px;text-align:center;">' +
                    '<div style="font-size:10px;color:var(--text-light);">' + s.name + '</div>' +
                    '<div style="font-size:20px;">' + (eqData ? (eqData.icon || s.icon) : '—') + '</div>' +
                    '<div style="font-size:10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">' + (eqData ? eqData.name : '空') + '</div></div>';
            }).join('')}
        </div>
    </div>`;

            // 分类
            const categories = [
                { id: 'equip', name: '装备', icon: '👗', filter: i => { const d = ITEM_DATABASE[i.id] || i; return d.type === 'equip' || /装备|佩戴|穿|戴|首饰|衣|裙|簪|钗/.test((i.name || '') + (i.desc || '')); } },
                { id: 'use', name: '消耗', icon: '🍵', filter: i => { const d = ITEM_DATABASE[i.id] || i; return d.type === 'use' || d.type === 'learn'; } },
                { id: 'gift', name: '礼物', icon: '🎁', filter: i => { const d = ITEM_DATABASE[i.id] || i; return d.type === 'gift' || /送|赠|礼/.test((i.name || '') + (i.desc || '')); } },
                { id: 'danger', name: '危险', icon: '☠️', filter: i => { const d = ITEM_DATABASE[i.id] || i; return d.type === 'danger'; } },
                { id: 'other', name: '其他', icon: '📦', filter: () => true }
            ];

            const currentTab = gameState._itemTab || 'all';
            html += '<div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">';
            html += '<button onclick="gameState._itemTab=\'all\';updateItemPanel();" style="padding:5px 12px;border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;border:1px solid ' + (currentTab === 'all' ? 'var(--red-main)' : 'var(--green-ink)') + ';background:' + (currentTab === 'all' ? 'var(--red-main)' : 'var(--white-jade)') + ';color:' + (currentTab === 'all' ? 'white' : 'var(--text-main)') + ';">全部(' + items.length + ')</button>';

            const assigned = new Set();
            categories.forEach(cat => {
                if (cat.id === 'other') return;
                const catItems = items.filter(i => {
                    if (assigned.has(i.id)) return false;
                    if (cat.filter(i)) { return true; }
                    return false;
                });
                catItems.forEach(i => assigned.add(i.id));
                if (catItems.length > 0) {
                    html += '<button onclick="gameState._itemTab=\'' + cat.id + '\';updateItemPanel();" style="padding:5px 12px;border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;border:1px solid ' + (currentTab === cat.id ? 'var(--red-main)' : 'rgba(47,79,79,0.3)') + ';background:' + (currentTab === cat.id ? 'var(--red-main)' : 'var(--white-jade)') + ';color:' + (currentTab === cat.id ? 'white' : 'var(--text-main)') + ';">' + cat.icon + cat.name + '(' + catItems.length + ')</button>';
                }
            });
            const otherItems = items.filter(i => !assigned.has(i.id));
            if (otherItems.length > 0) {
                html += '<button onclick="gameState._itemTab=\'other\';updateItemPanel();" style="padding:5px 12px;border-radius:15px;font-size:11px;cursor:pointer;font-family:inherit;border:1px solid ' + (currentTab === 'other' ? 'var(--red-main)' : 'rgba(47,79,79,0.3)') + ';background:' + (currentTab === 'other' ? 'var(--red-main)' : 'var(--white-jade)') + ';color:' + (currentTab === 'other' ? 'white' : 'var(--text-main)') + ';">📦其他(' + otherItems.length + ')</button>';
            }
            html += '</div>';

            // 过滤显示
            let displayItems = items;
            if (currentTab !== 'all') {
                const assigned2 = new Set();
                for (const cat of categories) {
                    if (cat.id === 'other') continue;
                    const ci = items.filter(i => !assigned2.has(i.id) && cat.filter(i));
                    ci.forEach(i => assigned2.add(i.id));
                    if (cat.id === currentTab) { displayItems = ci; break; }
                }
                if (currentTab === 'other') displayItems = items.filter(i => !assigned2.has(i.id));
            }

            html += '<div class="item-grid">';
            displayItems.forEach(item => {
                const itemData = ITEM_DATABASE[item.id] || item;
                html += '<div class="item-card">' +
                    '<div class="item-icon">' + (item.icon || itemData.icon || '📦') + '</div>' +
                    '<div class="item-name">' + item.name + '</div>' +
                    '<div class="item-desc">' + (item.desc || itemData.desc || '') + '</div>' +
                    '<div class="item-count">×' + (item.count || 1) + '</div>' +
                    '<button class="item-use-btn" onclick="openUseItemModal(\'' + item.id + '\')">使用</button>' +
                    '</div>';
            });
            html += '</div>';

            document.getElementById('itemContent').innerHTML = html;
        }

function updateTimeDisplay() {
        const slotText = gameState.timeSlot ? ` · ${gameState.timeSlot}` : '';
        const festivalText = gameState.festival ? ` 🎊${gameState.festival.name}` : '';

        document.getElementById('timeText').textContent =
            `${gameState.mansion.dynasty || '永安'}${gameState.year}年 · ${gameState.month}月 · ${gameState.period}${slotText}${festivalText}`;
        const m2 = gameState.month;
        const seasonDesc = (m2 >= 3 && m2 <= 5) ? '🌸 春' : (m2 >= 6 && m2 <= 8) ? '☀️ 夏' : (m2 >= 9 && m2 <= 11) ? '🍂 秋' : '❄️ 冬';
        document.getElementById('weatherText').textContent = `${seasonDesc} · ${gameState.weather}`;

    }

function updateStatusBar() {
                document.getElementById('silverDisplay').textContent = `${gameState.silver}两`;
                document.getElementById('healthDisplay').textContent = gameState.health;
                document.getElementById('bedDisplay').textContent = `侍寝${gameState.bedCount}次`;

                const currentLoc = gameState.locations.find(l => l.id === gameState.currentLocation);
                document.getElementById('locationDisplay').textContent = currentLoc ? currentLoc.name : '未知';

                // 宠爱等级
                const fl = calculateFavorLevel();
                const favorEl = document.getElementById('favorLevelDisplay');
                if (favorEl) {
                    favorEl.textContent = fl.level;
                    favorEl.style.color = fl.color;
                }
            }

function updateActionPoints() {
                // 修复：使用正确的ID
                const container = document.getElementById('drawerActionPoints');
                if (!container) return;
                let html = '';
                for (let i = 0; i < gameState.maxActionPoints; i++) {
                    html += `<div class="action-point ${i >= gameState.actionPoints ? 'used' : ''}"></div>`;
                }
                container.innerHTML = html;

                const textEl = document.getElementById('actionPointsText');
                if (textEl) textEl.textContent = gameState.actionPoints;
            }
function updateAllDisplays() {
                updateSeasonTheme();

                updateTimeDisplay();
                updateStatusBar();
                updateActionPoints();
                updateDrawerActionPoints();
                updatePosition();
                checkTaskCompletion();

                // 🆕 刷新当前正在看的面板
                if (gameState.currentPanel === 'character') updateCharacterPanel();
                else if (gameState.currentPanel === 'relation') updateRelationPanel();
                else if (gameState.currentPanel === 'item') updateItemPanel();
                else if (gameState.currentPanel === 'info') updateInfoPanel();
            }
function updateSeasonTheme() {
        const m = gameState.month;
        const container = document.querySelector('.game-container');
        if (!container) return;

        container.classList.remove('season-spring', 'season-summer', 'season-autumn', 'season-winter');

        if (m >= 3 && m <= 5) container.classList.add('season-spring');
        else if (m >= 6 && m <= 8) container.classList.add('season-summer');
        else if (m >= 9 && m <= 11) container.classList.add('season-autumn');
        else container.classList.add('season-winter');
    }

function displayStory(story) {
    const formattedHtml = formatStory(story);
    
    // ★ 防空覆盖：如果格式化后为空，不要清掉已有内容
    if (!formattedHtml || formattedHtml.trim().length < 5) {
        console.warn('[displayStory] 格式化后内容为空，保留已有内容');
        return;
    }
    
    document.getElementById('storyContent').innerHTML = formattedHtml;
    gameState._lastStoryTime = Date.now();
    document.getElementById('storyArea').scrollTop = 0;

    if (!gameState.storyLog) gameState.storyLog = [];
    if (formattedHtml.length > 5) {
        gameState.storyLog.push({
            turn: `${gameState.year}年${gameState.month}月${gameState.period}`,
            text: formattedHtml
        });
        if (gameState.storyLog.length > 50) {
            gameState.storyLog.shift();
        }
    }
}

function formatStory(text) {
                if (!text) return '';
                let cleaned = text;

                // 检测纯JSON → 尝试提取story字段
                const trimmed = cleaned.trim();
                if (/^\s*[\{"]/.test(trimmed) && /"(playerBonuses|statChanges|npcChanges|mansion|npcs|bedChoice|titleConfig)"\s*:/.test(trimmed)) {
                    const storyMatch = trimmed.match(/"story"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                                    if (storyMatch) {
                    cleaned = storyMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\t/g, '');
                } else {
                    // 不返回空！把JSON部分清掉，保留可能存在的文字
                    cleaned = cleaned.replace(/\{[\s\S]*\}/g, '').trim();
                    if (!cleaned) return '';
                }

                }

                                cleaned = cleaned.replace(/```json[\s\S]*?```/g, '');
                cleaned = cleaned.replace(/```[\s\S]*?```/g, '');
                // 处理没有闭合```的JSON块
                cleaned = cleaned.replace(/```json[\s\S]*/g, '');
                cleaned = cleaned.replace(/```[\s\S]*/g, '');

                cleaned = cleaned.replace(/\{\s*"story"\s*:[\s\S]*?\}\s*$/g, '');
                // 去掉残留JSON行（如 "key": value）
                cleaned = cleaned.replace(/^\s*"[a-zA-Z_]+"\s*:\s*[\[{"\d].*$/gm, '');
                cleaned = cleaned.replace(/^\s*[}\]],?\s*$/gm, '');

                return cleaned.split('\n').filter(p => p.trim()).map(p => {
                    if (p.includes('「') || p.includes('」') || p.includes('"') || p.includes('"')) {
                        return `<p class="dialogue">${p}</p>`;
                    }
                    return `<p>${p}</p>`;
                }).join('');
            }

            // 全局保护：防止storyContent长时间空白（从formatStory里移出来）
                        setInterval(() => {
                if (document.getElementById('gamePage')?.classList.contains('active')) {
                    // ★ 加强保护：任何生成相关标记都跳过
                    if (gameState.isGenerating || gameState._isBedPhase || gameState._isEndingTurn) return;
                    const storyEl = document.getElementById('storyContent');
                    const genInline = document.getElementById('generating-inline');
                    const isGenerating = genInline && genInline.style.display !== 'none';
                    
                    // 如果最近5秒内刚显示过内容，不要覆盖
                    if (gameState._lastStoryTime && Date.now() - gameState._lastStoryTime < 30000) return;

                    if (storyEl && !isGenerating && (!storyEl.innerHTML || storyEl.innerHTML.trim() === '')) {

                        storyEl.innerHTML = `
    <div style="text-align:center;padding:30px;color:var(--text-light);">
        <div style="font-size:14px;margin-bottom:10px;">点击下方【今日行动】继续游戏</div>
    </div>`;
                    }
                }
            }, 5000);

function showFloatNumber(value) {
            const float = document.createElement('div');
            float.className = `float-number ${value >= 0 ? 'positive' : 'negative'}`;
            float.textContent = `${value >= 0 ? '+' : ''}${value}`;
            float.style.left = `${Math.random() * 50 + 25}%`;
            float.style.top = '40%';
            document.body.appendChild(float);
            setTimeout(() => float.remove(), 1500);
        }

function showBedResultScreen(bedData) {
        const isPlayer = bedData.bedChoice === gameState.playerName;
        const isAlone = bedData.bedChoice === '独寝';
        const reactions = bedData.reactions || [];

        let html = '';
        
        // ===== 翻牌子结果卡片 =====
        html += `<div style="text-align:center;padding:20px;background:linear-gradient(135deg,${isPlayer ? 'rgba(217,83,79,0.1)' : 'rgba(47,79,79,0.1)'},var(--white-jade));border-radius:12px;margin-bottom:15px;">`;

        if (isAlone) {
            html += `<div style="font-size:32px;margin-bottom:10px;">🌙</div>
            <div style="font-size:18px;color:var(--text-main);">今夜主人独寝</div>
            <div style="font-size:13px;color:var(--text-light);margin-top:8px;">${bedData.reason || ''}</div>`;
        } else if (isPlayer) {
            const _playerBonus = (gameState.equipped?.headwear ? 5 : 0) + (gameState.equipped?.jewelry ? 5 : 0) + (gameState.equipped?.dress ? 10 : 0) + (gameState.equipped?.shoes ? 3 : 0);
            html += `<div style="font-size:32px;margin-bottom:10px;">🏮</div>
        <div style="font-size:18px;color:var(--red-main);font-weight:bold;">今夜翻了你的牌子</div>
        <div style="font-size:13px;color:var(--text-light);margin-top:8px;">${bedData.reason || ''}</div>
        ${_playerBonus > 0 ? `<div style="font-size:11px;color:var(--gold);margin-top:6px;">✨ 今日装扮加成：魅力+${_playerBonus}%</div>` : ''}`;
        }else {
            html += `<div style="font-size:32px;margin-bottom:10px;">💤</div>
            <div style="font-size:18px;color:var(--text-main);">今夜<strong>${bedData.bedChoice}</strong>侍寝</div>
            <div style="font-size:13px;color:var(--text-light);margin-top:8px;">${bedData.reason || ''}</div>`;
        }
        html += `</div>`;

        // 争宠回顾
        const pbc = window._lastPreBedChoice;
        if (pbc && pbc.choice !== 'none') {
            const choiceNames = {
                dress: '精心打扮', soup: '亲手送汤', bribe: '贿赂传话',
                sabotage: '暗中使绊', music: '月下弹琴', none: '顺其自然'
            };
            html += `
    <div style="background:var(--bg-cream);border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;">
        <span style="color:var(--gold);">🎯 你的争宠：</span>
        <span style="color:var(--text-main);">${choiceNames[pbc.choice] || pbc.choice}</span>
        <span style="color:var(--green-ink);margin-left:8px;">+${pbc.bonus}分</span>
    </div>`;
        }


        // ===== NPC反应 =====
        if (reactions.length > 0) {
            html += `<div style="margin-bottom:15px;">
            <div style="font-size:13px;color:var(--gold);margin-bottom:8px;padding-left:8px;border-left:2px solid var(--gold);">众人反应</div>`;
            reactions.forEach(r => {
                const emotionIcon = r.emotion === '嫉妒' ? '😤' : r.emotion === '高兴' ? '😊' : r.emotion === '失落' ? '😢' : '😐';
                const emotionColor = r.emotion === '嫉妒' ? 'var(--red-main)' : r.emotion === '高兴' ? 'var(--green-ink)' : 'var(--text-light)';
                html += `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--bg-cream);border-radius:6px;margin-bottom:4px;">
                <span style="font-size:16px;">${emotionIcon}</span>
                <span style="font-size:13px;color:var(--text-main);flex:1;">${r.name}</span>
                <span style="font-size:12px;color:${emotionColor};">${r.reaction}</span>
            </div>`;
            });
            html += `</div>`;
        }

        // ===== 剧情按钮 =====
        if (isPlayer) {
            html += `<button class="btn btn-primary" onclick="showBedStoryDetail()" style="width:100%;margin-bottom:10px;">
            🌙 查看侍寝详情
        </button>`;
            html += `<button class="btn btn-secondary" onclick="refuseBed()" style="width:100%;font-size:13px;">
    🤒 装病推辞（有后果）
</button>`;


        } else {
            // 非玩家或独寝，直接显示简短描述
                        if (bedData.story) {
                const cleanedStory = formatStory(bedData.story);
                // 如果formatStory清理后还有JSON残留，说明清理不彻底，用fallback
                if (cleanedStory && !cleanedStory.includes('"story"') && !cleanedStory.includes('```json') && cleanedStory.trim().length > 10) {
                    html += `<div style="font-size:14px;line-height:1.8;color:var(--text-main);padding:15px;background:var(--white-jade);border-radius:10px;border:1px solid rgba(47,79,79,0.2);margin-bottom:15px;">
                    ${cleanedStory}
                </div>`;
                }
            }

            html += `<button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;">
            进入下一旬 →
        </button>`;
        }

        document.getElementById('storyContent').innerHTML = html;
        document.getElementById('storyArea').scrollTop = 0;

        // 暂存数据
        window._bedData = bedData;
    }

function showBedStoryDetail() {
            const bedData = window._bedData;
            if (!bedData) return;

            // 第一步：只展示侍寝剧情 + 继续按钮
            let html = `<div style="font-size:14px;line-height:1.9;color:var(--text-main);">
        ${formatStory(bedData.story)}
    </div>
    <button class="btn btn-primary" onclick="showBedStep2()" style="width:100%;margin-top:15px;">
        继续 →
    </button>`;

            document.getElementById('storyContent').innerHTML = html;
            document.getElementById('storyArea').scrollTop = 0;
        }

function showBedStep2() {
            // 第二步：枕边悄悄话
            let html = `
    <div style="font-size:14px;color:var(--text-main);margin-bottom:15px;padding:12px;background:var(--bg-cream);border-radius:8px;">
        夜深了，你们相依而卧...
    </div>
    <div style="font-size:13px;color:var(--gold);margin-bottom:10px;padding-left:8px;border-left:2px solid var(--gold);">
        💡 枕边悄悄话（可选）
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:15px;">
        <button onclick="bedPillowtalk('ask_preference')"
            style="padding:10px 12px;background:var(--white-jade);border:1px solid var(--gold);border-radius:6px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
            😊 投其所好（问他喜欢什么）
            <div style="font-size:11px;color:var(--text-light);margin-top:3px;">可能解锁偏好线索</div>
        </button>
        <button onclick="bedPillowtalk('ask_feeling')"
            style="padding:10px 12px;background:var(--white-jade);border:1px solid var(--green-ink);border-radius:6px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
            🥰 撒娇
            <div style="font-size:11px;color:var(--text-light);margin-top:3px;">好感150+可用</div>
        </button>
        <button onclick="bedPillowtalk('report_rival')"
            style="padding:10px 12px;background:var(--white-jade);border:1px solid var(--red-main);border-radius:6px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
            😤 告状
            <div style="font-size:11px;color:var(--text-light);margin-top:3px;">需要有证据，否则反噬</div>
        </button>
    </div>
    <button onclick="showBedStep3()" style="width:100%;padding:10px;background:var(--bg-cream);border:1px solid rgba(47,79,79,0.3);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;color:var(--text-light);">
        跳过，直接去休息
    </button>`;

            document.getElementById('storyContent').innerHTML = html;
            document.getElementById('storyArea').scrollTop = 0;
        }

function showBedStep3() {
            // 第三步：避子汤
            // 已怀孕跳过
            if (gameState.isPregnant) {
    document.getElementById('storyContent').innerHTML = `
        <div style="text-align:center;padding:20px;background:var(--bg-cream);border-radius:10px;margin-bottom:15px;">
            <div style="font-size:24px;margin-bottom:8px;">🤰</div>
            <div style="font-size:14px;color:var(--text-main);">你已有身孕${gameState.pregnantMonth}月，无需避子汤</div>
        </div>
        <button class="btn btn-primary" onclick="finishBedAndStartNewTurn()" style="width:100%;">进入下一旬 →</button>`;
    document.getElementById('storyArea').scrollTop = 0;
    return;
}

            const master = gameState.npcs.find(n => n.isMaster);
    const wife = findWife();
            const savedPhase = gameState._bedBodyPhase || gameState.bodyPhase;
            const isRisky = savedPhase === '受孕期';
            const wifeJealousy = wife ? (wife.jealousy || 0) : 0;
            const masterFavor = master ? (master.favor || 0) : 0;
            const wifeWillSend = wife && (wifeJealousy >= 30 || Math.random() < 0.7);
            const isStrict = wifeJealousy >= 80;

        

            let html = `<div style="font-size:14px;color:var(--text-main);margin-bottom:15px;">
        <span style="color:${isRisky ? 'var(--red-main)' : 'var(--green-ink)'};">当前周期：${savedPhase}</span>
        ${isRisky ? '<span style="font-size:12px;color:var(--red-main);margin-left:8px;">此时最易受孕</span>' : ''}
    </div>`;

            if (wifeWillSend) {
                html += `
        <div style="background:rgba(47,79,79,0.05);border:1px solid rgba(47,79,79,0.2);border-radius:8px;padding:12px;margin-bottom:12px;">
            <div style="font-size:13px;color:var(--text-main);margin-bottom:6px;">
                ${wife.name}派嬷嬷送来了一碗避子汤...
            </div>
            <div style="font-size:11px;color:var(--text-light);">
                ${isStrict ? '嬷嬷守在一旁，眼神锐利。' : '嬷嬷放下碗便退了出去。'}
            </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
            <button onclick="avoidChildChoice('drink')" style="padding:12px;background:var(--white-jade);border:1px solid var(--green-ink);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
                <strong>乖乖喝下</strong><br>
                <span style="font-size:11px;color:var(--text-light);">无风险，${wife.name}好感小幅提升</span>
            </button>
            ${!isStrict ? `
            <button onclick="avoidChildChoice('discard')" style="padding:12px;background:var(--white-jade);border:1px solid var(--gold);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
                <strong>假装喝，偷偷倒掉</strong><br>
                <span style="font-size:11px;color:var(--gold);">心计判定（当前：${gameState.scheme}），被发现后果严重</span>
            </button>` : `
            <button disabled style="padding:12px;background:#f5f5f5;border:1px solid #ddd;border-radius:8px;font-size:13px;cursor:not-allowed;font-family:inherit;text-align:left;opacity:0.5;">
                <strong>偷偷倒掉</strong><br>
                <span style="font-size:11px;color:var(--red-main);">嬷嬷盯着你，无法偷倒</span>
            </button>`}
            ${masterFavor >= 150 ? `
            <button onclick="avoidChildChoice('ask_master')" style="padding:12px;background:var(--red-light);border:1px solid var(--red-main);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;text-align:left;">
                <strong>求${master.name}帮忙拦下</strong><br>
                <span style="font-size:11px;color:var(--red-main);">需要好感≥150（当前：${masterFavor}）</span>
            </button>` : ''}
        </div>`;
            } else {
                html += `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">
            ${wife ? `${wife.name}今晚没有差人送汤来。` : '府中无正室，无人管束。'}
        </div>
        <div style="display:flex;gap:10px;">
            <button onclick="avoidChildChoice('none')" style="flex:1;padding:12px;background:var(--white-jade);border:1px solid var(--green-ink);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">
                顺其自然
            </button>
            ${gameState.items.find(i => i.id === 'avoid_child') ? `
            <button onclick="avoidChildChoice('self_drink')" style="flex:1;padding:12px;background:var(--red-light);border:1px solid var(--red-main);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">
                自备避子汤（剩${gameState.items.find(i => i.id === 'avoid_child').count}份）
            </button>` : ''}
        </div>`;
            }

            document.getElementById('storyContent').innerHTML = html;
            document.getElementById('storyArea').scrollTop = 0;
        }
function openReviewModal() {
        // 兼容旧存档
        if (!gameState.storyLog || gameState.storyLog.length === 0) {
            document.getElementById('reviewContent').innerHTML =
                '<p style="text-align:center;color:#999;padding:20px;">暂无回顾记录（新产生的剧情将会显示在这里）</p>';
        } else {
            let html = '';
            // 倒序显示，最近的在最上面？还是正序？通常回顾是正序（从早到晚）
            // 这里我们用倒序（最近的在上面），方便看刚才发生了啥
            // 如果喜欢正序，把 .slice().reverse() 去掉即可
            // ★ 去重：相同turn+相同text只保留一条
            var seen = new Set();
            gameState.storyLog.slice().reverse().filter(function(log) {
                var key = log.turn + '|' + log.text.substring(0, 50);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            }).forEach(log => {
                html += `
                <div style="border-bottom:1px dashed #ccc; padding-bottom:15px; margin-bottom:15px;">
                    <div style="font-size:12px; color:var(--gold); margin-bottom:5px; font-weight:bold;">
                        📅 ${log.turn}
                    </div>
                    <div style="color:var(--text-main);">
                        ${log.text}
                    </div>
                </div>
            `;
            });
            document.getElementById('reviewContent').innerHTML = html;
        }
        openModal('reviewModal');
    }

 function openEditNpcModal(npcName) {
                const npc = gameState.npcs.find(n => n.name === npcName);
                if (!npc) return;

                document.getElementById('editNpcOriginalName').value = npc.name;
                document.getElementById('editNpcName').value = npc.name || '';
                document.getElementById('editNpcAge').value = npc.age || '';
                document.getElementById('editNpcGender').value = npc.gender || '男';
                document.getElementById('editNpcRole').value = npc.role || '';
                document.getElementById('editNpcPersonality').value = npc.personality || '';
                document.getElementById('editNpcAppearance').value = npc.appearance || '';
                document.getElementById('editNpcStatus').value = npc.status || '';
                document.getElementById('editNpcIsMaster').checked = npc.isMaster || false;

                document.getElementById('npcEditModalTitle').innerHTML = `
        <svg><use href="#icon-person"/></svg>
        编辑：${npc.name}
    `;

                openModal('npcEditModal');
            }

function openAddNpcModal() {
                        document.getElementById('addNpcName').value = '';
                        document.getElementById('addNpcAge').value = '25';
                        document.getElementById('addNpcGender').value = '女';
                        document.getElementById('addNpcRole').value = '';
                        document.getElementById('addNpcPersonality').value = '';
                        document.getElementById('addNpcAppearance').value = '';

                        openModal('npcAddModal');
                    }
function openLocationModal() {
                                if (gameState.actionPoints <= 0) {
                                    alert('行动点已用完');
                                    return;
                                }

                                let html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;text-align:center;">
            前往不同地点可能遇到不同的人
        </div>
    `;

                                gameState.locations.forEach(loc => {
                                    const isCurrent = loc.id === gameState.currentLocation;

                                    // 获取该地点可能遇到的NPC名字
                                    let npcHint = '';
                                    if (loc.npcs && loc.npcs.length > 0) {
                                        const possibleNpcs = getPossibleNpcsAtLocation(loc);
                                        if (possibleNpcs.length > 0) {
                                            npcHint = `可能遇到：${possibleNpcs.slice(0, 2).map(n => n.name).join('、')}`;
                                        }
                                    }

                                    html += `
            <div class="location-item ${isCurrent ? 'current' : ''}" 
                 onclick="${isCurrent ? '' : `gotoLocation('${loc.id}')`}"
                 style="${isCurrent ? 'cursor:default;' : ''}">
                <div>
                    <div class="location-name">${loc.name}</div>
                    <div style="font-size:11px;color:var(--text-light);">${loc.desc}</div>
                    ${npcHint ? `<div style="font-size:10px;color:var(--gold);margin-top:4px;">${npcHint}</div>` : ''}
                </div>
                ${isCurrent ? '<span class="location-badge">当前位置</span>' : ''}
            </div>
        `;
                                });

                                document.getElementById('locationList').innerHTML = html;
                                openModal('locationModal');
                            }

function openBuyItemModal() {
                                // 默认商品
                                const defaultItems = ['jewelry', 'headwear_basic', 'dress', 'shoes_basic', 'tonic', 'gift_normal', 'perfume', 'book_bed', 'silver_needle', 'antidote', 'fertility'];

                                // 随机商品（如果有的话）
                                const randomItems = gameState.shopRandomItems || [];

                                let html = `
        <div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);border-radius:8px;padding:10px;margin-bottom:12px;font-size:12px;color:var(--text-main);">
            ⚠️ 托人采买须知：<br>
            · 你不能亲自外出，需托小厮代买<br>
            · 可能被吃回扣（价格略高）<br>
            · 买私密物品有泄露风险
        </div>
        <div class="shop-money">你的银两：<span style="color:var(--gold)">${gameState.silver}两</span></div>
    `;

                                // 随机商品区
                                if (randomItems.length > 0) {
                                    html += `<div style="font-size:12px;color:var(--gold);margin:10px 0;padding-bottom:8px;border-bottom:1px dashed var(--gold);">✨ 新到好货（限时）</div>`;
                                    html += '<div class="shop-grid">';
                                    randomItems.forEach(item => {
                                        html += generateShopItemHtml(item);
                                    });
                                    html += '</div>';
                                }

                                // 刷新按钮
                                html += `
        <div style="text-align:center;margin:15px 0;">
            <button onclick="refreshShopItems()" style="padding:8px 20px;background:var(--gold-light);border:1px solid var(--gold);border-radius:20px;font-size:12px;cursor:pointer;">
                🔄 看看新货（消耗1两打点）
            </button>
        </div>
    `;

                                // 默认商品区
                                html += `<div style="font-size:12px;color:var(--text-light);margin:10px 0;padding-bottom:8px;border-bottom:1px dashed rgba(47,79,79,0.2);">常规商品</div>`;
                                html += '<div class="shop-grid">';
                                defaultItems.forEach(itemId => {
                                    const item = ITEM_DATABASE[itemId];
                                    if (item) {
                                        html += generateShopItemHtml({ ...item, id: itemId });
                                    }
                                });
                                html += '</div>';

                                // 避子汤隐藏入口
                            const hasConnection = gameState.connections.length > 0 || gameState.silver >= 50;
                            if (hasConnection) {
                                html += `
    <div style="margin-top:15px;padding:12px;background:rgba(47,79,79,0.05);
                border:1px dashed rgba(47,79,79,0.3);border-radius:8px;">
        <div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">悄悄托人代买</div>
        <div class="shop-item">
            <div class="shop-item-name">避子汤</div>
            <div class="shop-item-desc">侍寝后自行服用，避免怀孕</div>
            <div class="shop-item-price">20两（私密）</div>
            <div style="font-size:10px;color:var(--red-main);margin-bottom:5px;">有泄露风险</div>
            <button class="shop-buy-btn" 
                onclick="buyItem('avoid_child','避子汤',20,'','侍寝后服用避孕',true)">
                悄悄买
            </button>
        </div>
    </div>`;
                            }


                                document.getElementById('shopItems').innerHTML = html;
                                openModal('buyItemModal');
                            }


function generateShopItemHtml(item) {
                                const realPrice = item.price + Math.floor(item.price * 0.1); // 10%回扣
                                const canAfford = gameState.silver >= realPrice;
                                const isPrivate = ['avoid_child', 'book_bed', 'aphrodisiac', 'poison_slow', 'poison_baby'].includes(item.id);
                                const isDanger = item.type === 'danger';

                                return `
        <div class="shop-item ${!canAfford ? 'disabled' : ''} ${isDanger ? 'danger-item' : ''}">
            <div class="shop-item-icon">${item.icon}</div>
            <div class="shop-item-name">${item.name}</div>
            <div class="shop-item-desc">${item.desc}</div>
            <div class="shop-item-price">${realPrice}两</div>
            ${isPrivate ? '<div style="font-size:10px;color:var(--red-main);margin-bottom:5px;">⚠ 私密</div>' : ''}
            ${isDanger ? '<div style="font-size:10px;color:var(--red-main);margin-bottom:5px;">☠ 危险品</div>' : ''}
            <button class="shop-buy-btn" ${!canAfford ? 'disabled' : ''} 
                onclick="buyItem('${item.id}', '${item.name}', ${realPrice}, '${item.icon}', '${item.desc}', ${isPrivate})">
                购买
            </button>
        </div>
    `;
                            }


 function openUseItemModal(itemId) {
        const item = gameState.items.find(i => i.id === itemId);
        const itemData = ITEM_DATABASE[itemId] || item;
        if (!item || !itemData) return;

        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:32px;">${itemData.icon}</div>
            <div style="font-size:16px;margin-top:5px;">${itemData.name}</div>
            <div style="font-size:12px;color:var(--text-light);">${itemData.desc}</div>
        </div>
    `;
        // AI生成的物品没有type，根据描述猜测
        if (!itemData.type && (item.desc || item.name)) {
            const checkText = (item.name || '') + (item.desc || '');
            if (/装备|佩戴|穿|戴上|首饰|衣|裙|袍|簪|钗|环|镯|步摇|头饰|发饰/.test(checkText)) {
                itemData.type = 'equip';
            } else if (/送|赠|礼/.test(checkText)) {
                itemData.type = 'gift';
            } else if (/毒|药|春|害|落胎/.test(checkText)) {
                itemData.type = 'danger';
            } else {
                itemData.type = 'use';
            }
        }


        // 手工制品可以卖出
        const isCraft = itemId.startsWith('craft_');
        if (isCraft) {
            const sellPrice = Math.floor((itemData.effect?.favor || 15) * 1.2);
            html += `
    <div class="action-option" onclick="sellCraftItem('${itemId}', ${sellPrice})">
        <div class="action-option-title">
            <svg><use href="#icon-silver"/></svg>
            托人变卖
        </div>
        <div class="action-option-desc">
            通过后门托人带出去卖
        </div>
        <div style="font-size:11px;color:var(--gold);margin-top:4px;">
            预计售价：${sellPrice}两（心计高可能溢价）
        </div>
        <div style="font-size:10px;color:var(--red-main);margin-top:2px;">
            ⚠️ 有被发现私带东西出府的风险
        </div>
    </div>`;
        }

        // 根据物品类型显示不同选项
        if (itemData.type === 'equip') {
            html += `
            <div class="action-option" onclick="equipItem('${itemId}')">
                <div class="action-option-title">装备</div>
                <div class="action-option-desc">装备后获得属性加成</div>
            </div>
        `;
        } else 

        // 银针试毒单独处理
            if (itemId === 'silver_needle') {
                // 找出可能有毒的食物/饮品
                let html = `
    <div style="font-size:13px;color:var(--text-main);margin-bottom:15px;">
        用银针检验食物或饮品是否有毒
    </div>`;

                const targets = [
                    { id: 'food_master', name: '主人送来的食物' },
                    { id: 'food_wife', name: '主母赐下的点心' },
                    { id: 'drink_daily', name: '今日的茶水' },
                    { id: 'medicine_given', name: '别人送来的药' },
                ];

                targets.forEach(t => {
                    html += `
        <div class="action-option" onclick="useSilverNeedle('${t.id}', '${t.name}')">
            <div class="action-option-title">
                <svg><use href="#icon-eye"/></svg>
                检验：${t.name}
            </div>
        </div>`;
                });

                document.getElementById('actionModalTitle').innerHTML = `银针试毒`;
                document.getElementById('actionModalContent').innerHTML = html;
                openModal('actionModal');
                return;
            }
        // 解毒丸单独处理
        if (itemId === 'antidote') {
            // 检查是否有中毒症状
            const isPoisoned = gameState._isPoisoned || false;
            const healthLow = gameState.healthValue < 50;

            let html = `
    <div style="text-align:center;padding:10px 0;">
        <div style="font-size:13px;color:var(--text-main);margin-bottom:15px;">解毒丸可解除毒素，恢复身体</div>
        
        <div style="background:var(--bg-cream);border-radius:8px;padding:12px;margin-bottom:15px;text-align:left;">
            <div style="font-size:12px;color:var(--text-light);margin-bottom:8px;">当前状态</div>
            <div style="font-size:13px;color:${isPoisoned ? 'var(--red-main)' : 'var(--green-ink)'};">
                ${isPoisoned ? '中毒中，需要解毒' : '暂无中毒症状'}
            </div>
            <div style="font-size:12px;color:var(--text-light);margin-top:4px;">
                健康值：${gameState.healthValue}/100
                ${healthLow ? '<span style="color:var(--red-main);"> 偏低</span>' : ''}
            </div>
        </div>

        ${isPoisoned ? `
        <button onclick="useAntidote('cure')" style="width:100%;padding:12px;background:var(--green-ink);color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;margin-bottom:10px;">
            立即解毒（消除中毒状态，健康+30）
        </button>` : ''}
        
        <button onclick="useAntidote('prevent')" style="width:100%;padding:12px;background:var(--white-jade);border:1px solid var(--green-ink);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;margin-bottom:10px;">
            ${isPoisoned ? '同时' : ''}预防性服用（健康+15，本旬免疫轻微下毒）
        </button>
        
        <button onclick="useAntidote('give')" style="width:100%;padding:12px;background:var(--white-jade);border:1px solid var(--gold);border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">
            偷偷给别人服下（需要机会）
        </button>
    </div>`;

            document.getElementById('actionModalTitle').innerHTML = `使用解毒丸`;
            document.getElementById('actionModalContent').innerHTML = html;
            openModal('actionModal');
            return;
        }

        
        // 送子药单独处理
            if (itemId === 'fertility') {
                let html = `
    <div style="text-align:center;padding:15px 0;">
        <div style="font-size:32px;margin-bottom:10px;">💊</div>
        <div style="font-size:16px;margin-top:5px;">送子药</div>
        <div style="font-size:12px;color:var(--text-light);margin:10px 0;">服用后本月受孕概率×2，在受孕期侍寝效果最佳</div>
        <div style="font-size:11px;color:var(--red-main);margin-bottom:20px;">⚠️ 月信期不可服用</div>
        ${gameState.bodyPhase === '月信期' ?
                        '<button disabled style="width:100%;padding:12px;background:#f5f5f5;border:1px solid #ddd;border-radius:8px;font-size:13px;cursor:not-allowed;">月信期不可服用</button>' :
                        '<button onclick="useFertilityDrug();closeModal(\'actionModal\')" style="width:100%;padding:12px;background:var(--red-main);color:white;border:none;border-radius:8px;font-size:13px;cursor:pointer;font-family:inherit;">立即服用</button>'
                    }
    </div>`;
                document.getElementById('actionModalTitle').innerHTML = `使用物品`;
                document.getElementById('actionModalContent').innerHTML = html;
                openModal('actionModal');
                return;
            }

        
        if (itemData.type === 'use' || itemData.type === 'learn') {
            html += `
            <div class="action-option" onclick="useItemOnSelf('${itemId}')">
                <div class="action-option-title">对自己使用</div>
                <div class="action-option-desc">获得效果</div>
            </div>
        `;
        } else if (itemData.type === 'gift') {
            html += `<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">送给谁？</div>`;
            getAliveNpcs().forEach(npc => {
    html += `<div class="action-option" onclick="executeAction('social', '${npc.name}')">
                <div class="action-option-title">送给${npc.name}</div>
                <div class="action-option-desc">${npc.role}</div>
            </div>
        `;
            });

            // 暗中做手脚
            const dangerItems = gameState.items.filter(i => {
                const d = ITEM_DATABASE[i.id] || i;
                return d.type === 'danger';
            });
            if (dangerItems.length > 0) {
                html += `<div style="font-size:12px;color:var(--red-main);margin:15px 0 10px;padding-top:10px;border-top:1px dashed var(--red-main);">⚠️ 暗中做手脚（在礼物/食物中加料）</div>`;
                getAliveNpcs().filter(n => n.gender === '女' && !n.isMaster).forEach(npc => {
    dangerItems.forEach(di => {
        html += `<div class="action-option danger" onclick="giveItemWithTrick('${itemId}', '${npc.name}', '${di.id}')">
                        <div class="action-option-title">送${npc.name}（暗加${di.name}）</div>
                        <div class="action-option-desc">表面送礼，暗中在里面加了${di.name}</div>
                        <div class="action-option-risk">⚠ 被发现概率取决于心计和对方警惕</div>
                    </div>
                `;
                    });
                });
            }

 } else if (itemData.type === 'danger') {
            html += `
            <div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);border-radius:8px;padding:10px;margin-bottom:15px;font-size:12px;color:var(--red-main);">
                ⚠️ 危险物品，使用需谨慎！被发现后果严重！
            </div>
            <div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">对谁使用？</div>
        `;
            getAliveNpcs().filter(n => n.gender === '女' && !n.isMaster).forEach(npc => {
    html += `<div class="action-option danger" onclick="useDangerItemOnNpc('${itemId}', '${npc.name}')">
                    <div class="action-option-title">对${npc.name}使用</div>
                    <div class="action-option-desc">${npc.role}</div>
                    <div class="action-option-risk">⚠ 极高风险</div>
                </div>
            `;
            });
        }

        document.getElementById('actionModalTitle').innerHTML = `使用物品`;
        document.getElementById('actionModalContent').innerHTML = html;
        openModal('actionModal');
    }


function openBackgateModal() {
        let html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:15px;text-align:center;">
            后门是与外界联系的通道，但要小心行事
        </div>
    `;

        // 收取消息
        html += `
        <div class="action-option" onclick="backgateAction('message')">
            <div class="action-option-title"><svg><use href="#icon-book"/></svg>收取消息</div>
            <div class="action-option-desc">看看有没有家人来信或外面的消息</div>
        </div>
    `;

        // 打点门房
        if (gameState.silver >= 5) {
            html += `
            <div class="action-option" onclick="backgateAction('bribe')">
                <div class="action-option-title"><svg><use href="#icon-silver"/></svg>打点门房</div>
                <div class="action-option-desc">花5两银子，让门房帮你留意消息</div>
                <div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗5两，可能获得人脉</div>
            </div>
        `;
        }

        // 偷偷溜出（高风险）
        html += `
        <div class="action-option danger" onclick="backgateAction('sneak')">
            <div class="action-option-title"><svg><use href="#icon-secret"/></svg>偷偷溜出</div>
            <div class="action-option-desc">趁人不注意溜出府去</div>
            <div class="action-option-risk">⚠ 极高风险，被发现会严厉惩罚</div>
        </div>
    `;

        // 返回
        html += `
        <div style="margin-top:15px;text-align:center;">
            <button class="btn btn-secondary" onclick="closeBackgate()" style="padding:10px 30px;">
    返回
</button>

        </div>
    `;

        document.getElementById('backgateContent').innerHTML = html;
        openModal('backgateModal');
    }

function updateSaveModal() {
            const saves = JSON.parse(localStorage.getItem('tongroomSaves') || '[]');
            let html = '';

            for (let i = 0; i < 5; i++) {
                const save = saves[i];
                if (save) {
                    html += `
                        <div class="save-slot">
                            <div class="save-slot-icon"><svg><use href="#icon-save"/></svg></div>
                            <div class="save-slot-info">
                                <div class="save-slot-title">存档 ${i + 1}</div>
                                <div class="save-slot-time">${save.info || ''} · ${save.time}</div>
                            </div>
                            <div class="save-slot-actions">
                                <button class="save-action-btn" onclick="loadSlot(${i})">读取</button>
                                <button class="save-action-btn" onclick="saveSlot(${i})">覆盖</button>
                            </div>
                        </div>
                    `;
                } else {
                    html += `
                        <div class="save-slot" onclick="saveSlot(${i})">
                            <div class="save-slot-icon"><svg><use href="#icon-save"/></svg></div>
                            <div class="save-slot-info">
                                <div class="save-slot-title">存档 ${i + 1}</div>
                                <div class="save-slot-time" style="font-style:italic;">空</div>
                            </div>
                        </div>
                    `;
                }
            }

            document.getElementById('saveSlots').innerHTML = html;
        }

function openActionModal(actionType) {
            if (gameState.actionPoints <= 0) {
                alert('行动点已用完，请结束本旬');
                return;
            }
            // 占有欲行动限制
            const master = gameState.npcs.find(n => n.isMaster);
            const poss = master ? (master.possessiveness || 0) : 0;

            if (poss >= 70) {
                const restrictedActions = ['secret', 'approach'];
                const warningActions = ['social'];

                if (restrictedActions.includes(actionType)) {
                    const otherMen = gameState.npcs.filter(n => n.gender === '男' && !n.isMaster);
                    if (otherMen.length > 0) {
                        const override = confirm(
                            `⚠️ ${master.name}占有欲极强（${getPossessivenessName(poss)}）\n\n` +
                            `他不允许你和其他男人走近。\n` +
                            `${poss >= 90 ? '他派了人盯着你，被发现的概率翻倍！' : '被发现后果会很严重。'}\n\n` +
                            `确定要冒险吗？`
                        );
                        if (!override) return;
                        // 标记为高风险行动
                        gameState._possHighRisk = true;
                    }
                }

                if (warningActions.includes(actionType) && poss >= 85) {
                    // 社交也受限
                    gameState._possWarning = true;
                }
            }


            const actionInfo = {
                'serve': { title: '侍奉', icon: 'tea', desc: '伺候你的主人' },
                'social': { title: '社交', icon: 'fan', desc: '与府中人交流' },
                'study': { title: '修习', icon: 'book', desc: '修身养性' },
                'approach': { title: '接近', icon: 'approach', desc: '制造独处机会' },
                'spy': { title: '打探', icon: 'eye', desc: '收集情报消息' },
                'secret': { title: '私会', icon: 'secret', desc: '偷偷与人相见' },
              

                'free': { title: '自由', icon: 'free', desc: '自定义行动' },
                // 新增的行动类型
                'chore': { title: '做活', icon: 'tea', desc: '通房的日常差事' },
                'manage': { title: '管人', icon: 'person', desc: '管理丫鬟下人' },
                'outing': { title: '外出', icon: 'location', desc: '外出办事' },
                'household': { title: '管家', icon: 'book', desc: '管理家务' },
             
            };

            const info = actionInfo[actionType];
            document.getElementById('actionModalTitle').innerHTML = `
                <svg><use href="#icon-${info.icon}"/></svg>
                ${info.title}
            `;

            let content = generateActionContent(actionType);
            document.getElementById('actionModalContent').innerHTML = content;
            openModal('actionModal');
        }
function generateActionContent(actionType) {
            let html = '';

            switch (actionType) {
                                case 'serve':
                    if (gameState.master) {
                        const master = gameState.npcs.find(n => n.name === gameState.master);

                        html = '';

                        // ===== 侍奉主人（不变）=====
                        if (master) {
                            html += `
                <div class="action-option" onclick="executeAction('serve', '${master.name}')">
                    <div class="action-option-title">
                        <svg><use href="#icon-tea"/></svg>
                        侍奉${master.name}
                    </div>
                    <div class="action-option-desc">${master.status || '等待侍奉'}</div>
                </div>
            `;
                        }

                        // ===== ★ 请安（改用category过滤）=====
                        const greetingTargets = gameState.npcs.filter(n => {
                            if (n.isMaster) return false;
                            if (isNpcDead(n)) return false;
                            // 优先用category
                            if (n.category === 'wife' || n.category === 'elder') return true;
                            // 兜底：用role关键词
                            const _role = n.role || '';
                            if (/夫人|正室|王妃|皇后|主母/.test(_role) && !/老夫人|太夫人/.test(_role)) return true;
                            if (/老夫人|太夫人|老太太|太君|老太君/.test(_role)) return true;
                            return false;
                        });

                        greetingTargets.forEach(npc => {
                            const isElder = npc.category === 'elder' || /老夫人|太夫人|老太太|太君/.test(npc.role || '');
                            html += `
                <div class="action-option" onclick="executeAction('greeting', '${npc.name}')">
                    <div class="action-option-title">
                        <svg><use href="#icon-person"/></svg>
                        给${npc.name}请安
                    </div>
                    <div class="action-option-desc">${isElder ? '向长辈请安' : '晨间请安是规矩'} ${gameState.dailyGreeting ? '（今日已请安）' : ''}</div>
                </div>
            `;
                        });

                        // ===== 求免请安（改用category找wife）=====
                        const wifeForExempt = gameState.npcs.find(n => n.category === 'wife') || findWife();
                        if (wifeForExempt && !gameState._greetingExempt) {
                            const _fl = calculateFavorLevel();
                            const _canAsk = _fl.level === '专宠' || _fl.level === '得宠';
                            if (_canAsk) {
                                html += `<div style="font-size:12px;color:var(--text-light);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--green-ink);">请安</div>`;
                                html += `
                    <div class="action-option" onclick="askExemptGreeting()">
                        <div class="action-option-title">
                            <svg><use href="#icon-heart"/></svg>
                            求主人免去请安
                        </div>
                        <div class="action-option-desc">撒娇让主人向正室说情，免去每旬请安</div>
                        <div class="action-option-risk" style="color:var(--green-ink)">需要得宠以上，正室可能更加嫉妒</div>
                    </div>`;
                            }
                        }

                        // ===== 争宠（不变）=====
                        html += `<div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">争宠</div>`;

                        html += `
                <div class="action-option" onclick="executeAction('flirt', 'soup')">
                    <div class="action-option-title">
                        <svg><use href="#icon-tea"/></svg>
                        深夜送汤
                    </div>
                    <div class="action-option-desc">亲手熬制补汤，深夜送去书房</div>
                    <div class="action-option-risk" style="color:var(--green-ink)">大幅提升今旬侍寝概率</div>
                </div>
                
                <div class="action-option" onclick="executeAction('flirt', 'encounter')">
                    <div class="action-option-title">
                        <svg><use href="#icon-approach"/></svg>
                        刻意偶遇
                    </div>
                    <div class="action-option-desc">在他必经之路上制造"偶遇"</div>
                    <div class="action-option-risk" style="color:var(--green-ink)">提升独处机会</div>
                </div>
                
                <div class="action-option" onclick="executeAction('flirt', 'dress')">
                    <div class="action-option-title">
                        <svg><use href="#icon-flower"/></svg>
                        打扮争宠
                    </div>
                    <div class="action-option-desc">精心装扮，在众人面前展现魅力</div>
                    <div class="action-option-risk" style="color:var(--green-ink)">提升存在感和宠爱值</div>
                </div>`;

                        // ===== 厨艺送食（改用category找wife）=====
                        if (gameState.skills.cooking >= 50) {
                            html += `
                <div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">亲手烹饪</div>
            `;

                            const cookTargets = [];
                            if (master) cookTargets.push(master);
                            const madame2 = gameState.npcs.find(n => n.category === 'wife' ||
                                ((n.role || '').includes('夫人') && !(n.role || '').includes('老夫人')));

                            if (madame2 && !cookTargets.find(t => t.name === madame2.name)) cookTargets.push(madame2);

                            cookTargets.forEach(npc => {
                                if (npc) {
                                    html += `
                        <div class="action-option" onclick="executeAction('cook_gift', '${npc.name}')">
                            <div class="action-option-title">
                                <svg><use href="#icon-tea"/></svg>
                                亲手做羹汤送${npc.name}
                            </div>
                            <div class="action-option-desc">厨艺${gameState.skills.cooking}：${gameState.skills.cooking >= 200 ? '精湛厨艺，必定讨喜' : gameState.skills.cooking >= 100 ? '手艺不错' : '尚可，可能翻车'}</div>
                        </div>
                    `;
                                }
                            });
                        }

                        // ===== 求情/告状（不变）=====
                        const hasGrievance_serve = gameState.npcs.some(n => (n.jealousy || 0) >= 100 && n.gender === '女');
                        const hasBadRumor_serve = gameState.rumors.some(r => r.includes('冤枉') || r.includes('栽赃') || r.includes('告状'));

                        if (master && (hasGrievance_serve || hasBadRumor_serve)) {
                            html += `<div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">申诉</div>`;

                            if (hasBadRumor_serve) {
                                html += `
                    <div class="action-option" onclick="executeAction('plead', '${master.name}')">
                        <div class="action-option-title"><svg><use href="#icon-book"/></svg>向${master.name}喊冤</div>
                        <div class="action-option-desc">为自己辩解，请求主人明察</div>
                    </div>
                `;
                            }

                            if (hasGrievance_serve) {
                                const jealousOne = gameState.npcs.find(n => (n.jealousy || 0) >= 100 && n.gender === '女');
                                if (jealousOne) {
                                    html += `
                        <div class="action-option danger" onclick="executeAction('accuse', '${jealousOne.name}')">
                            <div class="action-option-title"><svg><use href="#icon-warning"/></svg>告${jealousOne.name}的状</div>
                            <div class="action-option-desc">向主人揭发TA的行为</div>
                            <div class="action-option-risk">⚠ 需要证据，否则可能反噬</div>
                        </div>
                    `;
                                }
                            }
                        }

                    } else {
                        html = '<p style="color:var(--text-light);text-align:center;padding:20px;">尚未指定主人</p>';
                    }
                    break;



                case 'social':
                    if (gameState.npcs.length === 0) {
                        html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可社交的对象</p>';
                    } else {
                        html = `<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">普通交谈</div>`;

                        getAliveNpcs().forEach(npc => {
    html += `<div class="action-option" onclick="executeAction('gift', '${npc.name}')">
                    <div class="action-option-title">
                        <svg><use href="#icon-person"/></svg>
                        与${npc.name}交谈
                    </div>
                    <div class="action-option-desc">${npc.role}</div>
                </div>
            `;
                        });

                        // 送礼选项
                        if (gameState.silver >= 10) {
    html += `<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">送礼（消耗银两）</div>`;
    getAliveNpcs().forEach(npc => {
html += `<div class="action-option" onclick="executeAction('gift', '${npc.name}')">
            <div class="action-option-title">
                <svg><use href="#icon-gift"/></svg>
                送礼给${npc.name}
            </div>
            <div class="action-option-desc">${npc.role}</div>
            <div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗10两，大幅提升好感</div>
        </div>
    `;
    });
}

                        // 贿赂选项
                        const servants = gameState.npcs.filter(n => {
                            const role = n.role || '';
                            return role.includes('嬷嬷') || role.includes('丫鬟') || role.includes('小厮') || role.includes('婆子');
                        });
                        if (gameState.silver >= 20 && servants.length > 0) {
                            html += `<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;border-bottom:1px dashed rgba(47,79,79,0.2);padding-bottom:10px;">贿赂（消耗银两）</div>`;
                            servants.forEach(npc => {
                                html += `
                    <div class="action-option" onclick="executeAction('bribe', '${npc.name}')">
                        <div class="action-option-title">
                            <svg><use href="#icon-silver"/></svg>
                            贿赂${npc.name}
                        </div>
                        <div class="action-option-desc">让TA帮你办事、通风报信</div>
                        <div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗20两，获得人脉</div>
                    </div>
                `;
                            });
                        }

                        // 🆕 拉拢选项（好感≥100的NPC）— 放在break之前！
                        const recruitableNpcs = gameState.npcs.filter(n => {
                            return (n.favor || 0) >= 100 &&
                                !n.isMaster &&
                                !(gameState.recruitedNpcs || []).includes(n.name);
                        });
                        if (recruitableNpcs.length > 0) {
                            html += `<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">拉拢（好感≥100）</div>`;
                            recruitableNpcs.forEach(npc => {
                                html += `
                    <div class="action-option" onclick="executeAction('recruit', '${npc.name}')">
                        <div class="action-option-title">
                            <svg><use href="#icon-connection"/></svg>
                            拉拢${npc.name}
                        </div>
                        <div class="action-option-desc">${npc.role} · 好感${npc.favor}</div>
                        <div style="font-size:11px;color:var(--green-ink);margin-top:4px;">让TA成为你的人，帮你通风报信</div>
                    </div>
                `;
                            });
                        }
                    }

                    // 结盟选项
                    const allianceCandidates = gameState.npcs.filter(n => {
                        return n.gender === '女' && !n.isMaster &&
                            (n.favor || 0) >= 80 && (n.jealousy || 0) < 100 &&
                            !(gameState.allies || []).includes(n.name);
                    });
                    if (allianceCandidates.length > 0 && (gameState.allies || []).length < 1) {
                        html += `<div style="font-size:12px;color:#9C27B0;margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed #9C27B0;">🤝 结盟（好感≥80且嫉妒<100）</div>`;
                        allianceCandidates.forEach(npc => {
                            html += `
            <div class="action-option" onclick="proposeAlliance('${npc.name}')" style="border-color:#9C27B0;">
                <div class="action-option-title" style="color:#9C27B0;"><svg><use href="#icon-connection"/></svg>向${npc.name}提议结盟</div>
                <div class="action-option-desc">${npc.role} · 好感${npc.favor}</div>
                <div style="font-size:10px;color:var(--text-light);margin-top:4px;">盟友不会攻击你，还会帮你通风报信</div>
            </div>
        `;
                        });
                    }

                    // 当前盟友管理
                    if ((gameState.allies || []).length > 0) {
                        html += `<div style="font-size:12px;color:#9C27B0;margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed #9C27B0;">🤝 当前盟友</div>`;
                        gameState.allies.forEach(name => {
                            const npc = gameState.npcs.find(n => n.name === name);
                            if (!npc) return;
                            const stability = 100 - Math.max(0, (npc.jealousy || 0) - 50);
                            html += `
            <div style="padding:10px;background:rgba(156,39,176,0.05);border:1px solid rgba(156,39,176,0.2);border-radius:8px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:13px;color:var(--text-main);">🤝 ${name}（${npc.role}）</span>
                    <span style="font-size:11px;color:${stability > 60 ? 'var(--green-ink)' : 'var(--red-main)'};">稳固度${stability}%</span>
                </div>
                <div style="height:4px;background:rgba(156,39,176,0.1);border-radius:2px;margin-top:6px;">
                    <div style="height:100%;width:${stability}%;background:#9C27B0;border-radius:2px;"></div>
                </div>
                ${(npc.jealousy || 0) >= 100 ? '<div style="font-size:10px;color:var(--red-main);margin-top:4px;">⚠️ 嫉妒过高，联盟即将破裂！</div>' : ''}
            </div>
        `;
                        });
                    }

                    // 指使内线
                    if ((gameState.recruitedNpcs || []).length > 0) {
                        html += `<div style="font-size:12px;color:var(--green-ink);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed var(--green-ink);">🤫 指使内线</div>`;
                        gameState.recruitedNpcs.forEach(name => {
                            const npc = gameState.npcs.find(n => n.name === name);
                            if (!npc) return;
                            html += `
            <div class="action-option" onclick="executeAction('order_spy', '${name}')">
                <div class="action-option-title"><svg><use href="#icon-eye"/></svg>让${name}打探消息</div>
                <div class="action-option-desc">让内线帮你打听情报</div>
            </div>
            <div class="action-option" onclick="executeAction('order_inform', '${name}')">
                <div class="action-option-title"><svg><use href="#icon-rumor"/></svg>让${name}通风报信</div>
                <div class="action-option-desc">让内线帮你盯着某人动向</div>
            </div>
        `;
                            // 高级指令
                            const femaleRivals2 = gameState.npcs.filter(n => n.gender === '女' && !n.isMaster && n.name !== name);
                            if (femaleRivals2.length > 0 && gameState.scheme >= 100) {
                                html += `
                <div class="action-option danger" onclick="executeAction('order_sabotage', '${name}')">
                    <div class="action-option-title"><svg><use href="#icon-secret"/></svg>让${name}代为行事</div>
                    <div class="action-option-desc">让内线帮你做手脚（你不亲自出手）</div>
                    <div class="action-option-risk">⚠ 内线忠诚度会下降，可能反水</div>
                </div>
            `;
                            }
                        });
                    }
                                        // 书信
                    html += `<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">📝 书信</div>`;

                    html += `
        <div class="action-option" onclick="executeAction('letter', 'family')">
            <div class="action-option-title"><svg><use href="#icon-book"/></svg>给家人写信</div>
            <div class="action-option-desc">询问家中近况，可能获得消息或援助</div>
        </div>
        <div class="action-option" onclick="executeAction('letter', 'friend')">
            <div class="action-option-title"><svg><use href="#icon-person"/></svg>给旧识写信</div>
            <div class="action-option-desc">联系旧日相识，可能获得人脉</div>
        </div>
    `;

                    if ((gameState.recruitedNpcs || []).length > 0) {
                        html += `
            <div style="font-size:11px;color:var(--green-ink);margin-top:6px;padding:8px;background:rgba(47,79,79,0.1);border-radius:6px;">
                ✓ 你有${gameState.recruitedNpcs.length}个可靠的人帮你传信，成功率更高
            </div>
        `;
                    }


                    // 害人选项
                    html += `<div style="font-size:12px;color:var(--red-main);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed var(--red-main);">⚠️ 暗中手段</div>`;

                    if (gameState.scheme >= 60) {
                        const femaleRivals = gameState.npcs.filter(n => n.gender === '女' && !n.isMaster && (n.jealousy || 0) > 0);
                        femaleRivals.forEach(npc => {
                            html += `
            <div class="action-option danger" onclick="executeAction('spread_rumor', '${npc.name}')">
                <div class="action-option-title"><svg><use href="#icon-rumor"/></svg>散播${npc.name}的谣言</div>
                <div class="action-option-desc">暗中败坏她的名声（无需证据，效果慢）</div>
                <div class="action-option-risk">⚠ 需心计≥60，被发现会反噬</div>
            </div>
        `;
                        });
                    }

                    if (gameState.scheme >= 120) {
                        const targets120 = gameState.npcs.filter(n => n.gender === '女' && !n.isMaster);
                        targets120.forEach(npc => {
                            html += `
            <div class="action-option danger" onclick="executeAction('instigate', '${npc.name}')">
                <div class="action-option-title"><svg><use href="#icon-secret"/></svg>挑拨${npc.name}</div>
                <div class="action-option-desc">让她和别人反目</div>
                <div class="action-option-risk">⚠ 需心计≥120，高风险</div>
            </div>
        `;
                        });
                    }

                    if (gameState.scheme >= 150 && gameState.secrets.length > 0) {
                        html += `
        <div class="action-option danger" onclick="executeAction('frame', 'target')">
            <div class="action-option-title"><svg><use href="#icon-warning"/></svg>栽赃陷害</div>
            <div class="action-option-desc">需要心计≥150+掌握秘密</div>
            <div class="action-option-risk">⚠ 极高风险，失败后果严重</div>
        </div>
    `;
                    }

                    if (gameState.skills.painting >= 80 && gameState.secrets.length > 0) {
                        html += `
        <div class="action-option danger" onclick="executeAction('anon_letter', 'wife')">
            <div class="action-option-title"><svg><use href="#icon-book"/></svg>送匿名信给主母</div>
            <div class="action-option-desc">把某人的秘密匿名递给正室</div>
            <div class="action-option-risk">⚠ 需书画≥80（不被认出笔迹）</div>
        </div>
    `;
                    }

                    break;



                case 'study':
                                        // ===== 休养 =====
                    html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">😴 休养</div>';

                    html += `
        <div class="action-option" onclick="executeAction('rest', 'normal')">
            <div class="action-option-title"><svg><use href="#icon-rest"/></svg>好好休息</div>
            <div class="action-option-desc">恢复身体健康</div>
        </div>
    `;

                    if (gameState.isPregnant) {
                        html += '<div style="font-size:12px;color:var(--red-main);margin:15px 0 6px;padding-left:8px;border-left:2px solid var(--red-main);">身孕相关</div>';
                        html += '<div class="action-option danger" onclick="attemptMiscarriage(\'herb\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-warning"/></svg>服用落胎药</div>' +
                            '<div class="action-option-desc">怀孕' + gameState.pregnantMonth + '月 · 强制终止妊娠</div>' +
                            '<div class="action-option-risk">⚠ 伤身（健康-30~50），月份越大越危险</div></div>';
                        html += '<div class="action-option danger" onclick="attemptMiscarriage(\'accident\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-warning"/></svg>假装意外小产</div>' +
                            '<div class="action-option-desc">制造意外流产的假象</div>' +
                            '<div class="action-option-risk">⚠ 需要心计≥80（当前：' + gameState.scheme + '），失败会被怀疑</div></div>';
                    }

                    if (gameState._postBirthCooldown && gameState._postBirthCooldown > 0) {
                        html += '<div style="font-size:12px;color:#9C27B0;margin:10px 0;padding:8px 10px;background:rgba(156,39,176,0.05);border-radius:6px;border-left:2px solid #9C27B0;">' +
                            '🤱 产后恢复中（还需' + gameState._postBirthCooldown + '旬），此期间不会再怀孕</div>';
                    }

                    html += '<div style="font-size:12px;color:var(--text-light);margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">基础属性</div>';

                    const studyBasicItems = [
                        { key: 'beauty', skillKey: 'beauty', name: '妆容打扮', icon: 'flower', desc: '提升容貌' },
                        { key: 'scheme', skillKey: 'scheme', name: '察言观色', icon: 'eye', desc: '提升心计' },
                        { key: 'bed', skillKey: 'bedSkill', name: '闺房之术', icon: 'heart', desc: '提升侍寝技巧' },
                    ];

                    studyBasicItems.forEach(item => {
                        const info = getSkillLevel(item.skillKey);
                        const t = hasTeacher(item.skillKey);
                        html += '<div class="action-option" onclick="executeAction(\'study\', \'' + item.key + '\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-' + item.icon + '"/></svg>' + item.name + '</div>' +
                            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">' +
                            '<span style="font-size:12px;color:var(--text-light);">' + item.desc + '</span>' +
                            '<span style="font-size:11px;color:var(--red-main);">' + info.level.name + '（' + info.value + '）</span>' +
                            '</div>' +
                            '<div style="height:4px;background:rgba(47,79,79,0.1);border-radius:2px;margin-top:6px;overflow:hidden;">' +
                            '<div style="height:100%;width:' + info.progress + '%;background:var(--green-ink);border-radius:2px;"></div>' +
                            '</div>' +
                            '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-light);margin-top:3px;">' +
                            '<span>每次约 +' + info.config.expPerAction + (t ? '（有加成×1.5）' : '') + '</span>' +
                            (info.nextLevel ? '<span>→ ' + info.nextLevel.name + '</span>' : '<span style="color:var(--gold);">MAX</span>') +
                            '</div>' +
                            '</div>';
                    });

                    


                    html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">才艺技能</div>';

                    const studySkillItems = [
                        { key: 'music', icon: 'fan', name: '研习琴艺' },
                        { key: 'painting', icon: 'book', name: '练习书画' },
                        { key: 'needlework', icon: 'gift', name: '钻研女红' },
                        { key: 'cooking', icon: 'tea', name: '学习厨艺' },
                        { key: 'medicine', icon: 'rest', name: '研读医书' },
                    ];

                    studySkillItems.forEach(item => {
                        const info = getSkillLevel(item.key);
                        const t = hasTeacher(item.key);
                        const nextDesc = info.nextLevel ? (info.nextLevel.desc || '继续精进') : '已达极致';
                        html += '<div class="action-option" onclick="executeAction(\'study\', \'' + item.key + '\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-' + item.icon + '"/></svg>' + item.name + '</div>' +
                            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">' +
                            '<span style="font-size:12px;color:var(--text-light);">' + nextDesc + '</span>' +
                            '<span style="font-size:11px;color:var(--red-main);">' + info.level.name + '（' + info.value + '）</span>' +
                            '</div>' +
                            '<div style="height:4px;background:rgba(47,79,79,0.1);border-radius:2px;margin-top:6px;overflow:hidden;">' +
                            '<div style="height:100%;width:' + info.progress + '%;background:var(--green-ink);border-radius:2px;"></div>' +
                            '</div>' +
                            '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-light);margin-top:3px;">' +
                            '<span>每次约 +' + info.config.expPerAction + (t ? ' <span style="color:var(--gold);">（师傅×1.5）</span>' : '') + '</span>' +
                            (info.nextLevel ? '<span>→ ' + info.nextLevel.name + '（差' + (info.nextLevel.threshold - info.value) + '）</span>' : '<span style="color:var(--gold);">MAX</span>') +
                            '</div>' +
                            '</div>';
                    });

                    // 技能制品区
                    html += '<div style="font-size:12px;color:var(--text-light);margin:15px 0 10px;padding-bottom:10px;border-bottom:1px dashed rgba(47,79,79,0.2);">🎁 技能制品</div>';

                    if ((gameState.skills.needlework || 0) >= 150) {
                        html += '<div class="action-option" onclick="craftItem(\'needlework\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-gift"/></svg>制作香囊荷包</div>' +
                            '<div class="action-option-desc">用女红技能制作，可送人+好感</div>' +
                            '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">不消耗行动点，每旬限1次</div>' +
                            '</div>';
                    }

                    if ((gameState.skills.cooking || 0) >= 150) {
                        html += '<div class="action-option" onclick="craftItem(\'cooking\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-tea"/></svg>做精致糕点</div>' +
                            '<div class="action-option-desc">用厨艺制作，可送人+好感</div>' +
                            '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">不消耗行动点，每旬限1次</div>' +
                            '</div>';
                    }

                    if ((gameState.skills.painting || 0) >= 150) {
                        html += '<div class="action-option" onclick="craftItem(\'painting\')">' +
                            '<div class="action-option-title"><svg><use href="#icon-book"/></svg>画一幅画</div>' +
                            '<div class="action-option-desc">用书画技能创作，可送人+大量好感</div>' +
                            '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">不消耗行动点，每旬限1次</div>' +
                            '</div>';
                    }

                    if ((gameState.skills.needlework || 0) < 150 && (gameState.skills.cooking || 0) < 150 && (gameState.skills.painting || 0) < 150) {
                        html += '<div style="color:var(--text-light);font-size:12px;text-align:center;padding:15px;">技能达到150可制作物品<br>（女红/厨艺/书画）</div>';
                    }

                    break;



                case 'approach':
                    if (gameState.npcs.length === 0) {
                        html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可接近的对象</p>';
                    } else {
                        getAliveNpcs().filter(n => n.gender === '男').forEach(npc => {
                            const isDanger = npc.name !== gameState.master;
                            html += `
                                <div class="action-option ${isDanger ? 'danger' : ''}" onclick="executeAction('approach', '${npc.name}')">
                                    <div class="action-option-title">
                                        <svg><use href="#icon-approach"/></svg>
                                        接近${npc.name}
                                    </div>
                                    <div class="action-option-desc">${npc.role} · ${npc.status || ''}</div>
                                    ${isDanger ? '<div class="action-option-risk">⚠ 非你主人，可能被发现</div>' : ''}
                                </div>
                            `;
                        });
                    }
                    break;

                case 'spy':
                    const hasServantConnection = gameState.connections.some(c =>
                        c.includes('丫鬟') || c.includes('婆子') || c.includes('小厮')
                    );

                    html = `
    <div class="action-option" onclick="executeAction('spy', 'mansion')">
        <div class="action-option-title"><svg><use href="#icon-intel"/></svg>打探府中动向</div>
        <div class="action-option-desc">了解各院近况和传闻</div>
        ${hasServantConnection ? '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">✓ 有人脉，消息更准确</div>' : ''}
    </div>
    <div class="action-option" onclick="executeAction('spy', 'master')">
        <div class="action-option-title"><svg><use href="#icon-person"/></svg>打探主人喜好</div>
        <div class="action-option-desc">了解主人的喜好和习惯</div>
    </div>
    <div class="action-option" onclick="executeAction('spy', 'secret')">
        <div class="action-option-title"><svg><use href="#icon-eye"/></svg>打探他人秘密</div>
        <div class="action-option-desc">获取可能有用的把柄</div>
        ${hasServantConnection ? '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">✓ 有人脉，更容易打听到</div>' : ''}
    </div>`;

                    // 打探具体竞争者
                                        const spyTargets = getAliveNpcs().filter(n => {
                        return !n.isMaster && n.name !== gameState.playerName;
                    });


                    if (spyTargets.length > 0) {
                        html += `<div style="font-size:12px;color:var(--gold);margin:12px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">打探具体人物</div>`;
                        spyTargets.forEach(npc => {
                            html += `
            <div class="action-option" onclick="executeAction('spy','${npc.name}')">
                <div class="action-option-title">
                    <svg><use href="#icon-eye"/></svg>
                    打探${npc.name}的底细
                </div>
                <div class="action-option-desc">
                    ${npc.role}
                    ${npc.isInvestigated ?
                                    '<span style="color:var(--green-ink);font-size:10px;margin-left:6px;">已掌握情报</span>' :
                                    '<span style="color:var(--gold);font-size:10px;margin-left:6px;">可解锁真实属性</span>'}
                </div>
            </div>`;
                        });
                    }
                    break;


                case 'secret':
                    const otherMen = getAliveNpcs().filter(n => n.gender === '男' && n.name !== gameState.master);
                    if (otherMen.length === 0) {
                        html = '<p style="color:var(--text-light);text-align:center;padding:20px;">暂无可私会的对象</p>';
                    } else {
                        html = '<p style="color:var(--red-main);font-size:12px;margin-bottom:15px;text-align:center;">⚠ 私会风险极高，被发现可能被惩罚甚至处死</p>';
                        otherMen.forEach(npc => {
                            html += `
                                <div class="action-option danger" onclick="executeAction('secret', '${npc.name}')">
                                    <div class="action-option-title">
                                        <svg><use href="#icon-secret"/></svg>
                                        私会${npc.name}
                                    </div>
                                    <div class="action-option-desc">${npc.role}</div>
                                    <div class="action-option-risk">⚠ 极高风险</div>
                                </div>
                            `;
                        });
                    }
                    break;

                
                
              

                    case 'chore':
                    html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">
            通房丫鬟的日常差事，做好了能提升威望
        </div>
        <div class="action-option" onclick="executeAction('chore', 'clean')">
            <div class="action-option-title"><svg><use href="#icon-tea"/></svg>打扫房间</div>
            <div class="action-option-desc">整理主人的起居</div>
        </div>
        <div class="action-option" onclick="executeAction('chore', 'laundry')">
            <div class="action-option-title"><svg><use href="#icon-tea"/></svg>浆洗衣物</div>
            <div class="action-option-desc">清洗主人的衣物</div>
        </div>
        <div class="action-option" onclick="executeAction('chore', 'errand')">
            <div class="action-option-title"><svg><use href="#icon-location"/></svg>跑腿传话</div>
            <div class="action-option-desc">帮忙传递消息</div>
        </div>
    `;
                    break;

                case 'manage':
                    const myServants = gameState.npcs.filter(n => {
                        const role = n.role || '';
                        return role.includes('丫鬟') && !role.includes('管事');
                    });

                    html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">
            管理你院子里的丫鬟下人
        </div>
    `;

                    if (myServants.length > 0) {
                        myServants.forEach(servant => {
                            html += `
                <div class="action-option" onclick="executeAction('manage', '${servant.name}')">
                    <div class="action-option-title"><svg><use href="#icon-person"/></svg>吩咐${servant.name}</div>
                    <div class="action-option-desc">${servant.status || '待命中'}</div>
                </div>
            `;
                        });
                    } else {
                        html += `
            <div class="action-option" onclick="executeAction('manage', 'request')">
                <div class="action-option-title"><svg><use href="#icon-person"/></svg>请求拨人</div>
                <div class="action-option-desc">向主人申请丫鬟伺候</div>
            </div>
        `;
                    }
                    break;

                case 'outing':
                    html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">
            侧室以上可以外出，但需谨慎行事
        </div>
        <div class="action-option" onclick="executeAction('outing', 'temple')">
            <div class="action-option-title"><svg><use href="#icon-location"/></svg>上香祈福</div>
            <div class="action-option-desc">去寺庙烧香，可能遇到各色人等</div>
        </div>
        <div class="action-option" onclick="executeAction('outing', 'visit')">
            <div class="action-option-title"><svg><use href="#icon-person"/></svg>走亲访友</div>
            <div class="action-option-desc">拜访娘家或闺中密友</div>
        </div>
        <div class="action-option" onclick="executeAction('outing', 'shopping')">
            <div class="action-option-title"><svg><use href="#icon-shop"/></svg>逛街采买</div>
            <div class="action-option-desc">亲自去街市，省去中间人</div>
        </div>
    `;
                    break;

                case 'household':
                    html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:12px;">
            平妻有权参与管理家务
        </div>
        <div class="action-option" onclick="executeAction('household', 'accounts')">
            <div class="action-option-title"><svg><use href="#icon-book"/></svg>查看账本</div>
            <div class="action-option-desc">了解府中收支，可能发现猫腻</div>
        </div>
        <div class="action-option" onclick="executeAction('household', 'arrange')">
            <div class="action-option-title"><svg><use href="#icon-person"/></svg>安排差事</div>
            <div class="action-option-desc">调配府中人手</div>
        </div>
        <div class="action-option" onclick="executeAction('household', 'guest')">
            <div class="action-option-title"><svg><use href="#icon-fan"/></svg>接待客人</div>
            <div class="action-option-desc">招待来访的客人</div>
        </div>
    `;
                    break;
                    




                case 'free':
                    html = `
        <div style="font-size:12px;color:var(--text-light);margin-bottom:10px;">
            你可以做任何事，或找人说话
        </div>
        
        <div style="font-size:11px;color:var(--gold);margin:10px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">找人说话</div>
    `;

                    getAliveNpcs().slice(0, 8).forEach(npc => {
                        html += `
            <div class="action-option" onclick="openFreeDialogueWith('${npc.name}')">
                <div class="action-option-title"><svg><use href="#icon-person"/></svg>找${npc.name}说话</div>
                <div class="action-option-desc">${npc.role}</div>
            </div>
        `;
                    });

                    html += `
        <div style="font-size:11px;color:var(--gold);margin:15px 0 6px;padding-left:8px;border-left:2px solid var(--gold);">自由行动</div>
        <textarea class="text-area" id="freeActionInput" placeholder="输入你想做的事情...&#10;&#10;例如：&#10;• 偷偷去花园散心&#10;• 装病躲避差事&#10;• 给某人写信"></textarea>
        <button class="btn btn-primary" style="width:100%;margin-top:15px;" onclick="executeFreeAction()">
            <svg><use href="#icon-play"/></svg>
            执行行动
        </button>
    `;
                    break;

            }

            return html;
        }
function updateRelationPanel() {
                let html = '';

                                const config = getTitleConfig();

                // ★ 优先用AI给的category，没有的用关键词兜底
                function getNpcCategory(npc) {
                    if (npc.category) return npc.category;
                    
                    const role = npc.role || '';
                    if (npc.isMaster) return 'master';
                    if (/老夫人|太夫人|老太太|太太君|太君|老太君|婆母|姑母/.test(role)) return 'elder';
                    if (npc.age && npc.age >= 55 && !/姨娘|通房|侧室|妾/.test(role)) return 'elder';
                    if (/夫人|正室|王妃|世子妃|皇后|正妃|嫡妻|大妇/.test(role) && !/老夫人|太夫人/.test(role)) return 'wife';
                    if (/姨娘|通房|侧室|妾/.test(role) || role.includes(config.concubine) || config.levels.some(l => role.includes(l))) return 'competitor';
                    if (/嬷嬷|管事|丫鬟|小厮|婆子|奶娘|乳母/.test(role)) return 'servant';
                    if (npc.gender === '男') return 'male';
                    return 'other';
                }

                const mainHouse = gameState.npcs.filter(n => {
                    const cat = getNpcCategory(n);
                    return cat === 'master' || cat === 'wife';
                });
                const concubines = gameState.npcs.filter(n => getNpcCategory(n) === 'competitor');
                const outerCourt = gameState.npcs.filter(n => getNpcCategory(n) === 'male');
                const elders = gameState.npcs.filter(n => getNpcCategory(n) === 'elder');
                const servants = gameState.npcs.filter(n => getNpcCategory(n) === 'servant');

                // 去重：一个NPC只出现在一个分类里
                const shown = new Set();

                // 主院
                if (mainHouse.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-home"/></svg>
                    主院
                </div>
                ${mainHouse.filter(n => !shown.has(n.name)).map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, npc.isMaster);
                    }).join('')}
            </div>
        `;
                }

                // 内眷（姨娘、通房 - 竞争对手）
                const innerCourt = concubines.filter(n => !shown.has(n.name));
                if (innerCourt.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-flower"/></svg>
                    内眷
                </div>
                ${innerCourt.map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, false);
                    }).join('')}
            </div>
        `;
                }

                // 外院（其他男性）
                const outer = outerCourt.filter(n => !shown.has(n.name));
                if (outer.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-person"/></svg>
                    外院
                </div>
                ${outer.map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, false);
                    }).join('')}
            </div>
        `;
                }

                // 长辈
                const elderList = elders.filter(n => !shown.has(n.name));
                if (elderList.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-book"/></svg>
                    长辈
                </div>
                ${elderList.map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, false);
                    }).join('')}
            </div>
        `;
                }

                // 仆从
                const servantList = servants.filter(n => !shown.has(n.name));
                if (servantList.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-tea"/></svg>
                    仆从
                </div>
                ${servantList.map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, false);
                    }).join('')}
            </div>
        `;
                }
                                // 未分类的NPC（AI生成的、手动添加的等）
                const uncategorized = gameState.npcs.filter(n => !shown.has(n.name));
                if (uncategorized.length > 0) {
                    html += `
            <div class="relation-section">
                <div class="relation-section-title">
                    <svg><use href="#icon-person"/></svg>
                    其他人物
                </div>
                ${uncategorized.map(npc => {
                        shown.add(npc.name);
                        return generateNpcCard(npc, false);
                    }).join('')}
            </div>
        `;
                }


               // 子嗣（3岁以上可互动）
            const interactableChildren = gameState.children.filter(c => (c.age || 0) >= 3 && !c.takenBy);
            if (interactableChildren.length > 0) {
                html += `
        <div class="relation-section">
            <div class="relation-section-title">
                <svg><use href="#icon-child"/></svg>
                子嗣
            </div>
            ${interactableChildren.map(child => `
                <div class="npc-card" style="background:linear-gradient(135deg, #FFF8E7 0%, var(--white-jade) 100%);">
                    <div class="npc-card-header">
                        <div class="npc-basic">
                            <div class="npc-avatar ${child.gender === '女' ? 'female' : ''}">
                                <svg><use href="#icon-child"/></svg>
                            </div>
                            <div>
                                <div class="npc-name">${child.name}</div>
                                <div class="npc-role">${child.gender === '男' ? '儿子' : '女儿'} · ${child.age || 0}岁 · ${child.health}</div>
                            </div>
                        </div>
                    </div>
                    <div class="npc-status">
                        父亲：<strong style="color:${child.father === gameState.master ? 'var(--green-ink)' : 'var(--red-main)'};">
                            ${child.father || '未知'}
                        </strong>
                        ${child.born ? ' · 出生于' + child.born : ''}
                    </div>
                    <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
    <button onclick="interactWithChild('${child.name}', 'play')" style="flex:1;min-width:60px;padding:6px;font-size:11px;background:var(--gold-light);border:1px solid var(--gold);border-radius:5px;cursor:pointer;">陪伴</button>
    ${child.age >= 6 ? `
        <button onclick="interactWithChild('${child.name}', 'teach')" style="flex:1;min-width:60px;padding:6px;font-size:11px;background:var(--green-light);color:white;border:none;border-radius:5px;cursor:pointer;">教导</button>
        <button onclick="interactWithChild('${child.name}', 'train_wen')" style="flex:1;min-width:60px;padding:6px;font-size:11px;background:var(--green-ink);color:white;border:none;border-radius:5px;cursor:pointer;">习文</button>
        <button onclick="interactWithChild('${child.name}', 'train_wu')" style="flex:1;min-width:60px;padding:6px;font-size:11px;background:var(--red-main);color:white;border:none;border-radius:5px;cursor:pointer;">练武</button>
    ` : ''}
</div>
${child.growth ? `
<div style="margin-top:8px;">
    ${[
                        { label: '文才', key: 'wen', color: 'var(--green-ink)' },
                        { label: '武艺', key: 'wu', color: 'var(--red-main)' },
                        { label: '体质', key: 'health', color: 'var(--gold)' }
                    ].map(a => `
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <span style="font-size:10px;color:var(--text-light);width:28px;">${a.label}</span>
            <div style="flex:1;height:4px;background:rgba(47,79,79,0.1);border-radius:2px;">
                <div style="height:100%;width:${child.growth[a.key] || 0}%;background:${a.color};border-radius:2px;"></div>
            </div>
            <span style="font-size:10px;color:var(--text-light);">${child.growth[a.key] || 0}</span>
        </div>`).join('')}
</div>` : ''}
${child.achievement ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;">✦ ${child.achievement}</div>` : ''}
${child.direction ? `<div style="font-size:11px;color:var(--text-light);margin-top:2px;">方向：${child.direction}</div>` : ''}

                </div>
            `).join('')}
        </div>
    `;
            }

            // 被抱走的孩子
            const takenChildren = gameState.children.filter(c => c.takenBy);
            if (takenChildren.length > 0) {
                html += `
        <div class="relation-section">
            <div class="relation-section-title" style="color:var(--text-light);">
                <svg><use href="#icon-child"/></svg>
                不在身边的孩子
            </div>
            ${takenChildren.map(child => `
                <div class="npc-card" style="opacity:0.7;">
                    <div class="npc-basic">
                        <div class="npc-avatar ${child.gender === '女' ? 'female' : ''}">
                            <svg><use href="#icon-child"/></svg>
                        </div>
                        <div>
                            <div class="npc-name">${child.name}</div>
                            <div class="npc-role">${child.gender === '男' ? '儿子' : '女儿'} · 养在${child.takenBy}名下</div>
                            <button onclick="tryGetChildBack('${child.name}')"
    style="margin-top:8px;width:100%;padding:6px;
           background:var(--red-light);border:1px solid var(--red-main);
           border-radius:5px;font-size:11px;cursor:pointer;
           font-family:inherit;color:var(--red-main);">
    💔 要回孩子
</button>

                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
            }



                if (gameState.npcs.length === 0) {
                    html = '<p style="color:var(--text-light);text-align:center;padding:40px;">暂无人物，点击上方"添加"按钮</p>';
                }

                document.getElementById('relationContent').innerHTML = html;
            }
function generateNpcCard(npc, isMaster) {
                    const genderClass = npc.gender === '女' ? 'female' : '';
                    const isRecruited = (gameState.recruitedNpcs || []).includes(npc.name);
                    const isAlly = (gameState.allies || []).includes(npc.name);
                    const config = getTitleConfig();

                    let extraBars = '';

                    // 判断是否是竞争者（姨娘/通房等）
                    const role = npc.role || '';
                    const isChild = role.includes('之子') || role.includes('之女') || role.includes('少爷') || role.includes('小姐');
                    const isCompetitor = !isChild && npc.gender === '女' && !npc.isMaster &&
    npc.category !== 'servant' && npc.category !== 'elder' && (
    npc.category === 'competitor' || npc.category === 'wife' ||
    role.includes('姨娘') || role.includes('通房') || role.includes('侧室') ||
    role.includes('妾') || role.includes('夫人') || role.includes('正室') ||
    role.includes(config.concubine) ||
    config.levels.some(l => role.includes(l))
);


                    if (npc.gender === '男') {
    extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label">好感</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, (npc.favor || 0) / 5)}%"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${npc.favor || 0}</span>
</div>
<div class="npc-favor-bar">
    <span class="npc-favor-label">羁绊</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, (npc.bindng || 0) / 5)}%;background:linear-gradient(90deg, #9C27B0, #E1BEE7);"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${npc.bindng || 0}</span>
</div>`;

    if (!isElderOrOldServant(npc)) {
        const desire = npc.desire || 0;
        const desireColor = desire >= 60 ? 'var(--red-main)' : desire >= 40 ? 'var(--gold)' : 'var(--text-light)';
        extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:${desireColor};">情欲</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${desire}%;background:linear-gradient(90deg, #FF5722, #FFB74D);"></div></div>
    <span style="font-size:10px;color:${desireColor};">${getDesireLevelName(desire)}</span>
</div>`;

        const poss = npc.possessiveness || 0;
        if (poss > 20) {
            const possColor = poss >= 70 ? 'var(--red-main)' : poss >= 40 ? 'var(--gold)' : 'var(--text-light)';
            extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:${possColor};">占有</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${poss}%;background:linear-gradient(90deg, #4A148C, #CE93D8);"></div></div>
    <span style="font-size:10px;color:${possColor};">${getPossessivenessName(poss)}</span>
</div>`;
        }

        if (!npc.isMaster && desire > 50) {
            extraBars += `<div style="font-size:10px;color:var(--red-main);margin-top:4px;padding:4px 8px;background:rgba(217,83,79,0.1);border-radius:4px;">他对你有了非分之想</div>`;
        }
    }

    if (npc.isMaster && npc.favorMap && Object.keys(npc.favorMap).length > 1
        && (npc.bindng || 0) >= 150 && (gameState.masterPreferences?.length > 0 || (npc.bindng || 0) >= 200)) {
        const otherEntries = Object.entries(npc.favorMap)
            .filter(([name]) => name !== gameState.playerName)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);
        if (otherEntries.length > 0) {
            extraBars += `
<div style="margin-top:10px;padding:8px 10px;background:var(--bg-cream);border-radius:8px;">
    <div style="font-size:11px;color:var(--text-light);margin-bottom:8px;">他对府中各人的好感</div>
    ${otherEntries.map(([name, score]) => {
        const targetNpc = gameState.npcs.find(n => n.name === name);
        const color = score >= 200 ? 'var(--red-main)' : score >= 100 ? 'var(--gold)' : 'var(--text-light)';
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:11px;">
            <span style="color:var(--text-main);">${name}${targetNpc ? '（' + targetNpc.role + '）' : ''}</span>
            <span style="color:${color};font-weight:bold;">${score}</span>
        </div>`;
    }).join('')}
    <div style="font-size:10px;color:var(--text-light);margin-top:6px;text-align:center;">
        你的好感：<strong style="color:var(--red-main);">${npc.favorMap[gameState.playerName] || npc.favor || 0}</strong>
    </div>
</div>`;
        }
    }

}
else {
                        // 女性：好感+嫉妒+受宠等级
                        extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label">好感</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, Math.max(0, ((npc.favor || 0) + 100) / 6))}%;"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${npc.favor || 0}</span>
</div>`;

                        if (npc.jealousy && npc.jealousy > 0) {
                            const jColor = (npc.jealousy || 0) >= 150 ? 'var(--red-main)' : (npc.jealousy || 0) >= 100 ? 'var(--gold)' : 'var(--text-light)';
                            extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:${jColor};">嫉妒</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${Math.min(100, (npc.jealousy || 0) / 5)}%;background:linear-gradient(90deg, #c00, #f88);"></div></div>
    <span style="font-size:10px;color:${jColor};">${npc.jealousy}</span>
</div>`;
                        }
                        
                        // 竞争者显示完整属性（需要打探过才显示）
if (isCompetitor && npc.isInvestigated) {
    extraBars += `
    <div style="margin:8px 0;padding:8px;background:rgba(47,79,79,0.05);
                border-radius:6px;border-left:2px solid var(--gold);">
        <div style="font-size:10px;color:var(--gold);margin-bottom:6px;">🔍 已掌握情报</div>
        ${[
            { label:'容貌', value: npc.npcBeauty||0, compare: gameState.beauty },
            { label:'心计', value: npc.npcScheme||0, compare: gameState.scheme },
            { label:'侍寝', value: npc.npcBedSkill||0, compare: gameState.bedSkill },
        ].map(attr => {
            const diff = attr.value - attr.compare;
            const diffColor = diff > 0 ? 'var(--red-main)' : 'var(--green-ink)';
            const diffText = diff > 0 ? `比你高${diff}` : diff < 0 ? `比你低${Math.abs(diff)}` : '与你持平';
            return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                <span style="font-size:11px;color:var(--text-light);width:30px;">${attr.label}</span>
                <div style="flex:1;height:4px;background:rgba(47,79,79,0.1);border-radius:2px;">
                    <div style="height:100%;width:${Math.min(100,attr.value/5)}%;
                                background:var(--red-main);border-radius:2px;"></div>
                </div>
                <span style="font-size:10px;color:${diffColor};width:60px;">${diffText}</span>
            </div>`;
        }).join('')}
        <div style="font-size:10px;color:var(--text-light);margin-top:4px;">
            银两：${npc.npcSilver||0}两
            ${(npc.npcSilver||0) < 20 ? '<span style="color:var(--gold);"> 手头拮据</span>' : 
              (npc.npcSilver||0) > 100 ? '<span style="color:var(--red-main);"> 财力雄厚</span>' : ''}
        </div>
    </div>`;
} else if (isCompetitor && !npc.isInvestigated) {
    extraBars += `
    <div style="margin:8px 0;padding:8px;background:rgba(47,79,79,0.03);
                border-radius:6px;border:1px dashed rgba(47,79,79,0.2);text-align:center;">
        <div style="font-size:11px;color:var(--text-light);">
            🔒 打探后可查看真实属性
        </div>
    </div>`;
}

                        // 竞争者显示受宠等级
                        // 先在上面加一个isCompetitor变量
const detailIsCompetitor = npc.gender === '女' && !npc.isMaster &&
    npc.category !== 'servant' && npc.category !== 'elder' && (
    npc.category === 'competitor' || npc.category === 'wife' ||
    (npc.role || '').includes('姨娘') || (npc.role || '').includes('通房') ||
    (npc.role || '').includes('侧室') || (npc.role || '').includes('妾')
);

                        if (isCompetitor) {
                            const fl = getNpcFavorLevel(npc.name);
                            const isWife = role.includes('夫人') || role.includes('正室');
                            extraBars += `
<div style="display:flex;align-items:center;gap:6px;margin-top:6px;">
    <span style="font-size:10px;color:var(--text-light);">主人恩宠：</span>
    <span style="font-size:11px;color:${fl.color};font-weight:bold;">${fl.level}</span>
    ${isWife ? '<span style="font-size:10px;color:var(--text-light);">· 正室地位稳固</span>' : ''}
    ${npc.recentBedCount > 0 ? '<span style="font-size:10px;color:var(--text-light);">· 本月侍寝' + npc.recentBedCount + '次</span>' : ''}
</div>`;
                        }


                        const fDesire = npc.desire || 0;
if (fDesire > 30 && !isElderOrOldServant(npc)) {

                            extraBars += `
<div class="npc-favor-bar">
    <span class="npc-favor-label" style="color:var(--text-light);">春心</span>
    <div class="npc-favor-track"><div class="npc-favor-fill" style="width:${fDesire}%;background:linear-gradient(90deg, #E91E63, #F8BBD9);"></div></div>
    <span style="font-size:10px;color:var(--text-light);">${getDesireLevelName(fDesire)}</span>
</div>`;
                        }
                    }

                    // 标记
                    let badges = '';
                    if (isRecruited) badges += '<span style="font-size:9px;color:var(--green-ink);background:rgba(47,79,79,0.1);padding:2px 6px;border-radius:8px;margin-left:6px;">已拉拢</span>';
                    if (isAlly) badges += '<span style="font-size:9px;color:#9C27B0;background:rgba(156,39,176,0.1);padding:2px 6px;border-radius:8px;margin-left:6px;">盟友</span>';

                    return `
<div class="npc-card">
    <div class="npc-card-header">
        <div class="npc-basic" onclick="showNpcDetail('${npc.name}')">
            <div class="npc-avatar ${genderClass}"><svg><use href="#icon-person"/></svg></div>
            <div>
                <div class="npc-name">${npc.name} ${npc.age ? '(' + npc.age + '岁)' : ''}${badges}</div>
                <div class="npc-role">${npc.role}</div>
            </div>
        </div>
        <div class="npc-card-actions">
            <button class="npc-edit-btn" onclick="openEditNpcModal('${npc.name}')" title="编辑">✏️</button>
            ${!isMaster ? '<button class="npc-delete-btn" onclick="deleteNpc(\'' + npc.name + '\')" title="删除">🗑️</button>' : ''}
        </div>
    </div>
    <div class="npc-status" onclick="showNpcDetail('${npc.name}')">${npc.status || '暂无动态'}</div>
    ${extraBars}
</div>`;
                }
async function initApiStatus() {
    const el = document.getElementById('apiStatusText');
    if (!el) return;
    
    el.textContent = '检查中...';
    
    // 1. 有自己的API → 直接用
    if (GameAPI.isConfigured()) {
        el.textContent = '✅ API已配置';
        el.className = 'api-status green';
        return;
    }
    
    // 2. 去服务器查羽翎余额
    const userCode = localStorage.getItem('userCode');
    if (userCode) {
        try {
            const response = await fetch('/api/check_balance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_code: userCode })
            });
            const data = await response.json();
            
            if (data.success && data.carrots > 0) {
                localStorage.setItem('carrotBalance', data.carrots);
                el.textContent = `🪶 羽翎模式（${data.carrots}根）`;
                el.className = 'api-status orange';
                return;
            }
        } catch (e) {
            console.log('查询失败');
        }
    }
    
    // 3. 都没有
    el.textContent = '❌ 请先去首页领取羽翎';
    el.className = 'api-status red';
}

 function closeBackgate() {
            closeModal('backgateModal');
        }
function displayNewTurn() {
    gameState._isBedPhase = false;
    gameState._isEndingTurn = false; 
        // 兜底：确保行动点恢复
        if (gameState.actionPoints <= 0 || gameState.actionPoints === undefined) {
            gameState.actionPoints = gameState.maxActionPoints || 3;
        }
        updateDrawerActionPoints();
        
        document.getElementById('storyContent').innerHTML = '';


        let html = '';
        // 时间小结
        html += `
        <div style="color:var(--text-light);border-bottom:1px dashed var(--gold);padding-bottom:12px;margin-bottom:12px;font-size:13px;">
             【${gameState.period}】府中一切如常。
        </div>
    `;
    // 请安警告
        if (gameState._greetingWarning) {
            html += `
    <div style="background:rgba(217,83,79,0.1);border:2px solid var(--red-main);
                border-radius:10px;padding:12px 15px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:8px;">
            <svg style="width:18px;height:18px;fill:var(--red-main);flex-shrink:0;">
                <use href="#icon-warning"/>
            </svg>
            <div style="font-size:13px;color:var(--red-main);">${gameState._greetingWarning}</div>
        </div>
        <div style="font-size:11px;color:var(--text-light);margin-top:6px;padding-left:26px;">
            记得每旬给主母请安，连续请安还有奖励！
        </div>
    </div>`;
            gameState._greetingWarning = null;
        }


        // NPC攻击事件
    if (gameState.npcAction) {
        const a = gameState.npcAction;
        const isHandled = a.handled;
        const actionDescMap = {
            'poison_food': '似乎在你的食物里做了手脚',
            'frame': '可能在你房间里放了不该有的东西',
            'steal_item': '偷走了你的物品',
            'spread_rumor': '到处说你的坏话',
            'block_bed': '想方设法阻止你侍寝',
            'report_to_wife': '去主母那里告了你的状',
            'verbal_attack': '当众言语羞辱你',
            'block_path': '在路上拦住刁难你',
            'sabotage': '破坏了你的东西',
            'cold_shoulder': '故意冷落排挤你',
            'sarcasm': '阴阳怪气地讽刺你',
            'compete_favor': '在主人面前卖力表现',
        };
        const desc = actionDescMap[a.action] || '对你采取了行动';

        if (isHandled) {
            html += `
    <div class="turn-event-card" style="opacity:0.45;border-left:3px solid #bbb;background:var(--bg-cream);cursor:default;">
        <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:20px;">✅</span>
            <div style="flex:1;">
                <div style="font-size:13px;color:var(--text-light);">已处理：${a.actor}的行动</div>
                <div style="font-size:11px;color:var(--text-light);">${desc}</div>
            </div>
        </div>
    </div>`;
        } else {
            const sevColor = a.severity === 'high' ? 'var(--red-main)' : a.severity === 'medium' ? 'var(--gold)' : 'var(--text-light)';
            const sevText = a.severity === 'high' ? '严重威胁' : a.severity === 'medium' ? '需要注意' : '小骚扰';
            html += `
    <div class="turn-event-card" onclick="handleNpcAttack()" 
         style="border-left:3px solid ${sevColor};background:rgba(217,83,79,0.05);margin-bottom:12px;cursor:pointer;">
        <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:24px;">😤</span>
            <div style="flex:1;">
                <div style="font-size:14px;color:var(--text-main);font-weight:bold;">${a.actor}对你有所行动</div>
                <div style="font-size:12px;color:var(--text-light);margin-top:4px;">${desc}</div>
            </div>
            <span style="font-size:10px;color:${sevColor};padding:3px 8px;border:1px solid ${sevColor};border-radius:10px;">${sevText}</span>
        </div>
        <div style="font-size:11px;color:var(--red-main);margin-top:8px;">⚠️ 点击处理此事件</div>
    </div>`;
        }
    }


        // 竞争对手上旬动态
        if (gameState.competitorActions && gameState.competitorActions.length > 0) {
            html += `
    <div style="background:var(--white-jade);border:1px solid rgba(47,79,79,0.15);border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="font-size:12px;color:var(--gold);margin-bottom:8px;display:flex;align-items:center;gap:6px;">
            <svg style="width:14px;height:14px;fill:var(--gold)"><use href="#icon-eye"/></svg>
            上旬动态
        </div>
        ${gameState.competitorActions.map(a => `
            <div style="font-size:12px;color:var(--text-main);padding:6px 8px;background:var(--bg-cream);border-radius:6px;margin-bottom:4px;border-left:2px solid var(--gold);">
                ${a.action}
            </div>
        `).join('')}
    </div>`;
        }

        // ★ 新人入府通知
    if (gameState._newNpcNotices && gameState._newNpcNotices.length > 0) {
        gameState._newNpcNotices.forEach(function(notice) {
            html += `
    <div style="background:linear-gradient(135deg, rgba(217,83,79,0.05), var(--white-jade));
                border:1px solid var(--red-main);border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:20px;">🆕</span>
            <div>
                <div style="font-size:14px;color:var(--red-main);font-weight:bold;">${notice.name}入府了</div>
                <div style="font-size:12px;color:var(--text-light);">${notice.role || '新来的'} · ${notice.desc || ''}</div>
            </div>
        </div>
    </div>`;
        });
        gameState._newNpcNotices = []; // 显示后清空
    }

    // ★ 侍寝主动权提示（怀孕期间可以拒绝）
    if (gameState.isPregnant && gameState.pregnantMonth >= 7) {
        html += `
    <div style="background:rgba(156,39,176,0.05);border:1px solid rgba(156,39,176,0.3);
                border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="font-size:13px;color:#9C27B0;">🤰 身孕${gameState.pregnantMonth}月，可以在侍寝时以身体不适为由推辞</div>
    </div>`;
    }

    if (gameState.isPregnant) {
            html += `
    <div style="background:linear-gradient(135deg, rgba(156,39,176,0.1), var(--white-jade));
                border:1px solid #9C27B0;border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
                <div style="font-size:14px;color:#9C27B0;font-weight:bold;">🤰 有孕${gameState.pregnantMonth}月</div>
                <div style="font-size:12px;color:var(--text-light);">
                    ${gameState.pregnantMonth < 5 ? '胎儿尚小，需小心保养' :
                    gameState.pregnantMonth < 8 ? '腹部渐显，行动不便' : '即将临盆！'}
                </div>
            </div>
            ${gameState.pregnantMonth < 9 ? `
            <button onclick="fastForward()" style="padding:8px 15px;background:#9C27B0;color:white;
                    border:none;border-radius:8px;font-size:12px;cursor:pointer;font-family:inherit;">
                ⏩ 快进到生产
            </button>` : ''}
        </div>
    </div>`;
        }

        
        // 府中关系变化感知
        const relationChanges = gameState._relationChanges || [];
        if (relationChanges.length > 0) {
            html += `
<div style="background:var(--white-jade);border:1px solid rgba(47,79,79,0.15);border-radius:10px;padding:12px;margin-bottom:12px;">
    <div style="font-size:12px;color:var(--green-ink);margin-bottom:8px;display:flex;align-items:center;gap:6px;">
        <svg style="width:14px;height:14px;fill:var(--green-ink)"><use href="#icon-relation"/></svg>
        府中动态
    </div>
    ${relationChanges.slice(0, 3).map(c => `
        <div style="font-size:12px;color:var(--text-main);padding:5px 8px;background:var(--bg-cream);border-radius:6px;margin-bottom:4px;border-left:2px solid ${c.type === 'good' ? 'var(--green-ink)' : c.type === 'bad' ? 'var(--red-main)' : 'var(--gold)'};">
            ${c.desc}
        </div>
    `).join('')}
</div>`;
            gameState._relationChanges = []; // 清空
        }


    // 当前任务
        if (gameState.currentTask && !gameState.currentTask.completed) {
            html += `
    <div style="background:linear-gradient(135deg, var(--green-ink) 0%, var(--green-light) 100%);border-radius:10px;padding:12px;margin-bottom:12px;color:var(--white-jade);">
        <div style="font-size:12px;opacity:0.8;margin-bottom:4px;">📋 本月任务</div>
        <div style="font-size:14px;font-weight:bold;margin-bottom:6px;">${gameState.currentTask.title}</div>
        <div style="font-size:12px;opacity:0.9;">${gameState.currentTask.description}</div>
    </div>
    `;
        }


                // 本旬事件卡片（支持已处理状态）
        if (gameState.turnEvent) {
            const e = gameState.turnEvent;
            const isHandled = e.handled;
            const icon = e.type === 'danger' ? '⚠️' : e.type === 'opportunity' ? '✨' : '📢';
            const borderColor = e.type === 'danger' ? 'var(--red-main)' :
                e.type === 'opportunity' ? 'var(--gold)' : 'var(--green-ink)';

            if (isHandled) {
                html += `
        <div class="turn-event-card" style="opacity:0.45;border-left:3px solid #bbb;background:var(--bg-cream);cursor:default;">
            <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:20px;">✅</span>
                <div>
                    <div style="font-size:13px;color:var(--text-light);">已处理：${e.title}</div>
                    <div style="font-size:11px;color:var(--text-light);">${e.desc}</div>
                </div>
            </div>
        </div>`;
            } else {
                html += `
        <div class="turn-event-card" onclick="showTurnEventModal()" 
             style="border-left: 3px solid ${borderColor};cursor:pointer;">
            <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:24px;">${icon}</span>
                <div>
                    <div style="font-size:14px;color:var(--text-main);font-weight:bold;">${e.title}</div>
                    <div style="font-size:12px;color:var(--text-light);">${e.desc}</div>
                </div>
            </div>
            <div style="font-size:11px;color:var(--gold);margin-top:8px;">💡 点击处理此事件（也可忽略）</div>
        </div>`;
            }
        }


        // 因果提示
        if (gameState.causality && gameState.causality.length > 0) {
            const recentCausality = gameState.causality.filter(c => c.date === `${gameState.year}年${gameState.month}月${gameState.period}` ||
                c.date === `${gameState.year}年${gameState.month}月${gameState.period === '上旬' ? '下旬' : gameState.period === '中旬' ? '上旬' : '中旬'}`);
            if (recentCausality.length > 0) {
                html += `<div style="background:rgba(156,39,176,0.05);border:1px solid rgba(156,39,176,0.2);border-radius:8px;padding:10px;margin-bottom:12px;">
            <div style="font-size:11px;color:#9C27B0;margin-bottom:6px;">🔗 因果脉络</div>
            ${recentCausality.map(c => '<div style="font-size:11px;color:var(--text-main);padding:3px 0;"><span style="color:var(--gold);">▸ ' + c.cause + '</span> → <span style="color:var(--green-ink);">' + c.effect + '</span></div>').join('')}
        </div>`;
            }
        }

        // 引导
        html += `
        <div class="guide-box">
            <div class="guide-title">💡 新的一旬</div>
            <ul>
                <li>你有3次行动机会（早/日/晚）</li>
                ${gameState.currentOpportunity ? '<li>点击上方机会卡片可抓住机会</li>' : ''}
                <li>点击【今日行动】开始</li>
            </ul>
        </div>
    `;

        document.getElementById('storyContent').innerHTML = html;
gameState._lastStoryTime = Date.now();  // 保护不被setInterval覆盖
}
    async function showTurnEventModal() {
    const e = gameState.turnEvent;
    if (!e) return;

    // 清屏 + 开始流式显示
    document.getElementById('storyContent').innerHTML = '';
    document.getElementById('storyArea').scrollTop = 0;
    GameStreaming.startStreaming(false);

    const prompt = `【事件详情】
事件：${e.title}
来源：${e.source}
类型：${e.type}
详情：${e.detail}

玩家状态：
- 心计：${gameState.scheme}
- 威望：${gameState.prestige}

请生成：
1. 事件场景描写（150-250字）
2. 2-3个应对选项

返回JSON：
\`\`\`json
{
    "story": "场景描写",
    "choices": [
        {"id": "a", "text": "选项文字", "hint": "可能结果"}
    ]
}
\`\`\``;

    try {
        const response = await callAIStreaming(prompt);
        GenerationControl.hide();
        const data = parseAIResponse(response);

        if (data) {
            const icon = e.type === 'danger' ? '⚠️' : e.type === 'opportunity' ? '✨' : '📢';

            let html = '<div style="font-size:13px;color:var(--gold);margin-bottom:12px;padding:8px 12px;' +
                'background:var(--gold-light);border-radius:8px;display:flex;align-items:center;gap:6px;">' +
                '<span>' + icon + '</span> ' + e.title + '</div>';
            html += formatStory(data.story || response);

            html += '<div style="margin-top:20px;padding-top:15px;border-top:1px dashed var(--gold);">' +
                '<div style="font-size:12px;color:var(--gold);margin-bottom:10px;">如何应对？</div>';

            (data.choices || []).forEach(function(c) {
                html += '<div class="action-option" onclick="handleTurnEventChoice(\'' + c.id + '\', \'' +
                    (c.text || '').replace(/'/g, "\\'") + '\')">' +
                    '<div class="action-option-title">' + c.text + '</div>' +
                    '<div class="action-option-desc">' + (c.hint || '') + '</div></div>';
            });

            // 不处理选项
            html += '<div class="action-option" onclick="displayNewTurn();updateAllDisplays();" style="opacity:0.5;">' +
                '<div class="action-option-title">暂不处理，返回</div></div>';
            html += '</div>';

            document.getElementById('storyContent').innerHTML = html;
            document.getElementById('storyArea').scrollTop = 0;
            gameState._lastStoryTime = Date.now();
        } else {
            // 解析失败，直接显回来
            GenerationControl.hide();
            displayNewTurn();
            updateAllDisplays();
        }
    } catch (error) {
        if (error.message === 'USER_CANCELLED') {
            displayNewTurn();
            updateAllDisplays();
            return;
        }
        console.error('加载事件失败:', error);
        GenerationControl.hide();
        displayNewTurn();
        updateAllDisplays();
    }
}

async function handleTurnEventChoice(choiceId, choiceText) {
    const e = gameState.turnEvent;
    const isFestival = e && (e.festivalType === 'major' || (e.source && e.source.includes('节')));
    const master = gameState.npcs.find(function(n) { return n.isMaster; });

    // ===== 派系事件 =====
    if (e && e.isFactionEvent) {
        const accepted = choiceId === 'accept' || choiceText.includes('答应') || choiceText.includes('帮');
        const requester = gameState.npcs.find(function(n) { return n.name === e.requesterName; });

        if (accepted && requester) {
            if (e.factionReward.favor) requester.favor = clamp((requester.favor || 0) + e.factionReward.favor, -100, 500);
            if (e.factionReward.silver) { gameState.silver += e.factionReward.silver; showFloatNumber(e.factionReward.silver); }
            if (e.factionReward.prestige) gameState.prestige = clamp(gameState.prestige + e.factionReward.prestige, -500, 500);
            if (e.factionReward.scheme) gameState.scheme = clamp(gameState.scheme + e.factionReward.scheme, 0, 500);

            const oppFaction = gameState.playerFaction === 'wife' ? 'elder' : 'wife';
            gameState.npcs.filter(function(n) { return n.faction === oppFaction; }).forEach(function(n) {
                n.jealousy = clamp((n.jealousy || 0) + 15, 0, 500);
                n.favor = clamp((n.favor || 0) - 10, -100, 500);
            });

            addRumor('你帮了' + e.requesterName + '，' + (gameState.playerFaction === 'wife' ? '夫人派' : '长辈派') + '对你更信任了');
            displayStory('<p>你答应了' + e.requesterName + '的请托，替她办了这件事。</p><p>她感激地看着你，悄悄塞给你一些好处。</p><p style="color:var(--green-ink);font-size:12px;">获得派系奖励，但对立方对你更警惕了。</p>');
        } else {
            displayStory('<p>你婉拒了' + e.requesterName + '的请托。</p><p>她面色有些不好看，但也没多说什么。</p><p style="color:var(--text-light);font-size:12px;">维持中立，没有获得奖励。</p>');
        }

        document.getElementById('storyContent').innerHTML += returnToTurnHtml();
        gameState.turnEvent.handled = true;
        updateAllDisplays();
        autoSave();
        return;
    }

    // ===== 结局前置剧情 =====
    if (e && e.isPrelude) {
        const preludePrompt = '【结局前置剧情】\n事件：' + e.title + '\n详情：' + e.detail + '\n玩家选择：' + choiceText + '\n\n' +
            '主人' + (master ? master.name : '') + '（好感' + (master ? master.favor : 0) + '，羁绊' + (master ? master.bindng : 0) + '）\n' +
            '玩家身份：' + gameState.identity + '\n\n' +
            '请生成一段有文学性的剧情（400-600字）。\n返回JSON：\n```json\n{"story":"剧情内容","statChanges":{"prestige":0},"npcChanges":[{"name":"' + (master ? master.name : '') + '","favor":5,"bindng":10}],"preludeDesc":"简短描述"}\n```';

        document.getElementById('storyContent').innerHTML = '';
        document.getElementById('storyArea').scrollTop = 0;
        GameStreaming.startStreaming(false);

        try {
            const response = await callAIStreaming(preludePrompt);
            GenerationControl.hide();
            const data = parseAIResponse(response);
            if (data) {
                displayStory(data.story || response);
                applyRewards(data);
                addMemory('命运转折', data.preludeDesc || e.title, 'normal');
            } else {
                displayStory(response);
            }
        } catch (err) {
            if (err.message === 'USER_CANCELLED') { displayNewTurn(); updateAllDisplays(); return; }
            GenerationControl.hide();
            displayStory('那一刻，一些东西悄悄改变了...');
        }

        document.getElementById('storyContent').innerHTML += returnToTurnHtml();
        gameState.turnEvent.handled = true;
        updateAllDisplays();
        autoSave();
        return;
    }

    // ===== 主人来访 =====
    if (e && e.isMasterVisit) {
        const masterVisitPrompt = '【主人主动来访】\n' + (master ? master.name : '') + '主动来找' + gameState.playerName + '。\n' +
            '来访原因：' + e.detail + '\n主人当前情欲：' + e.masterDesire + '\n主人好感：' + (master ? master.favor || 0 : 0) + '\n主人羁绊：' + (master ? master.bindng || 0 : 0) + '\n' +
            '玩家选择：' + choiceText + '\n' +
            '请生成来访场景（300-500字）。如果发生侍寝，triggeredBed设为true。\n返回JSON格式。';

        document.getElementById('storyContent').innerHTML = '';
        document.getElementById('storyArea').scrollTop = 0;
        GameStreaming.startStreaming(false);

        try {
            const response = await callAIStreaming(masterVisitPrompt);
            GenerationControl.hide();
            const data = parseAIResponse(response);
            if (data) {
                syncStateFromAI(data, response);
                var fullStory = data.story || response;
                if (data.triggeredBed) {
                    gameState.isVirgin = false;
                    gameState.bedCount++;
                    gameState.position.recentBedCount++;
                    gameState.lastBedPartner = master ? master.name : '';
                    if (master) {
                        master.bindng = clamp((master.bindng || 0) + 10, 0, 500);
                        if (!master.favorMap) master.favorMap = {};
                        master.favorMap[gameState.playerName] = clamp((master.favorMap[gameState.playerName] || 0) + 12, 0, 500);
                    }
                    addMemory('主人主动临幸', (master ? master.name : '') + '主动前来，今夜共度良宵', 'bed');
                }
                displayStory(fullStory);
                applyRewards(data);
            } else {
                displayStory(response);
            }
            gameState.conversationHistory.push({ role: 'assistant', content: response });
        } catch (error) {
            if (error.message === 'USER_CANCELLED') { displayNewTurn(); updateAllDisplays(); return; }
            GenerationControl.hide();
            displayStory('他来了，你们度过了一段时光...');
        }

        document.getElementById('storyContent').innerHTML += returnToTurnHtml();
        gameState.turnEvent.handled = true;
        updateAllDisplays();
        autoSave();
        return;
    }

    // ===== 发卖事件 =====
    if (e && e.isSellEvent) {
        const sellName = e.sellNpcName;
        let sellHtml = '<div style="font-size:14px;line-height:1.8;color:var(--text-main);margin-bottom:15px;">' +
            '<p>' + sellName + '跪在你面前，泪流满面："求姐姐救我，我不想被发卖啊……"</p>' +
            '<p>人牙子就在院门外等着，时间不多了。</p></div>';

        sellHtml += '<div class="action-option" onclick="resolveSellEvent(\'ignore\',\'' + sellName + '\')">' +
            '<div class="action-option-title">袖手旁观</div>' +
            '<div class="action-option-desc">与你无关，各人自扫门前雪</div></div>';

        if (gameState.silver >= 30) {
            sellHtml += '<div class="action-option" onclick="resolveSellEvent(\'buy\',\'' + sellName + '\')">' +
                '<div class="action-option-title">花30两赎回她</div>' +
                '<div class="action-option-desc">自掏腰包替她赎身</div>' +
                '<div style="font-size:10px;color:var(--green-ink);margin-top:4px;">消耗30两，好感+60</div></div>';
        }
        if (gameState.prestige >= 50) {
            sellHtml += '<div class="action-option" onclick="resolveSellEvent(\'plead\',\'' + sellName + '\')">' +
                '<div class="action-option-title">向主人求情</div>' +
                '<div class="action-option-desc">替她说话，求主人留下她</div>' +
                '<div style="font-size:10px;color:var(--gold);margin-top:4px;">需要威望≥50</div></div>';
        }
        sellHtml += '<div class="action-option danger" onclick="resolveSellEvent(\'push\',\'' + sellName + '\')">' +
            '<div class="action-option-title">趁机落井下石</div>' +
            '<div class="action-option-desc">暗中加一把火</div>' +
            '<div style="font-size:10px;color:var(--red-main);margin-top:4px;">威望-5</div></div>';

        document.getElementById('storyContent').innerHTML = sellHtml;
        document.getElementById('storyArea').scrollTop = 0;
        gameState._lastStoryTime = Date.now();
        gameState.turnEvent.handled = true;
        return;
    }

    // ===== 普通事件（默认路径）=====
    const currentPhase = e ? (e._phase || 1) : 1;

    const prompt = '【处理事件结果】\n事件：' + e.title + (isFestival ? '（第' + currentPhase + '阶段）' : '') + '\n' +
        '来源：' + e.source + '\n玩家选择：' + choiceText + '\n\n' +
        '玩家属性：\n- 心计：' + gameState.scheme + '\n- 威望：' + gameState.prestige + '\n- 容貌：' + gameState.beauty + '\n' +
        '- 才艺：琴' + gameState.skills.music + ' 书画' + gameState.skills.painting + '\n\n' +
        (isFestival && currentPhase < 3 ? '这是节日的第' + currentPhase + '阶段，还有后续。请在JSON里加 "hasNextPhase": true。\n' : '') +
        '请生成结果（200-300字）。\n\n返回JSON：\n```json\n{"story":"结果描写","success":true,' +
        '"statChanges":{"prestige":0,"scheme":0,"silver":0,"healthValue":0},' +
        '"npcChanges":[{"name":"NPC名","favor":0,"jealousy":0}],' +
        '"newRumor":null,' +
        '"hasNextPhase":' + (isFestival && currentPhase < 3 ? 'true' : 'false') + ',' +
        '"nextPhaseTitle":null,"nextPhaseDesc":null}\n```';

    // 清屏 + 流式生成
    document.getElementById('storyContent').innerHTML = '';
    document.getElementById('storyArea').scrollTop = 0;
    GameStreaming.startStreaming(false);

    try {
        const response = await callAIStreaming(prompt);
        GenerationControl.hide();
        const data = parseAIResponse(response);

        if (data) {
            syncStateFromAI(data, response);
            displayStory(data.story || response);
            applyRewards(data);
            addCausality(choiceText, data.story ? data.story.substring(0, 40) : '事件处理完毕');

            if (data.hasNextPhase && isFestival && currentPhase < 3) {
                gameState.turnEvent = {
                    title: data.nextPhaseTitle || e.title + '（续）',
                    desc: data.nextPhaseDesc || '节日活动继续...',
                    detail: data.nextPhaseDesc || e.detail,
                    type: e.type,
                    source: e.source,
                    festivalType: e.festivalType,
                    _phase: currentPhase + 1,
                    handled: false
                };
            } else {
                gameState.turnEvent.handled = true;
            }

            if (data.consequence) {
                gameState.upcomingEvents.push({ time: '近日', desc: data.consequence });
            }
        } else {
            displayStory(response);
            gameState.turnEvent.handled = true;
        }

        gameState.conversationHistory.push({ role: 'assistant', content: response });

    } catch (error) {
        if (error.message === 'USER_CANCELLED') {
            displayNewTurn();
            updateAllDisplays();
            return;
        }
        console.error('处理事件失败:', error);
        GenerationControl.hide();
        displayStory('事件处理完毕。');
        gameState.turnEvent.handled = true;
    }

    // 追加返回按钮
    document.getElementById('storyContent').innerHTML += returnToTurnHtml();
    gameState._lastStoryTime = Date.now();
    updateAllDisplays();
    autoSave();
}



// ==================== 侍寝前争宠 ====================
 function showPreBedCompetition() {
        return new Promise((resolve) => {
            const master = gameState.npcs.find(n => n.isMaster);
            if (!master) { resolve(null); return; }

            if (gameState.bodyPhase === '月信期') {
                resolve({ choice: 'period_skip', bonus: 0 });
                return;
            }

            const equipBonus = (gameState.equipped?.headwear ? 5 : 0) +
                (gameState.equipped?.jewelry ? 5 : 0) +
                (gameState.equipped?.dress ? 10 : 0) +
                (gameState.equipped?.shoes ? 3 : 0);

            // 先用0争宠加成预估分数
            const previewScores = calculateBedScores({ bonus: 0 });
            const playerPreview = previewScores.find(c => c.isPlayer);
            const topPreview = previewScores[0];

            let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:18px;margin-bottom:5px;">🌙 夜幕降临</div>
            <div style="font-size:13px;color:var(--text-light);">
                ${master.name}即将翻牌子
            </div>
            <div style="font-size:12px;color:var(--text-light);margin-top:4px;">
                花心程度：${(master.fickle || 0) >= 80 ? '⚠️ 喜新厌旧' : (master.fickle || 0) >= 50 ? '略有花心' : '专情'}
                · 情欲：${getDesireLevelName(master.desire || 50)}
                ${(master.desire || 50) < 35 ? '<span style="color:var(--red-main);">（可能独寝）</span>' : ''}
            </div>
            ${equipBonus > 0 ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;">
                ✨ 装扮加成：+${equipBonus}
            </div>` : ''}
        </div>

        <div style="font-size:12px;color:var(--gold);margin-bottom:8px;
                    padding-left:8px;border-left:2px solid var(--gold);">
            当前竞争态势
        </div>
        <div style="background:var(--bg-cream);border-radius:8px;
                    padding:10px;margin-bottom:15px;">
        `;

            previewScores.forEach((c, i) => {
                const isTop = i === 0;
                const showDetail = c.isPlayer || c.isInvestigated;
                html += `
            <div style="display:flex;justify-content:space-between;align-items:center;
                        padding:5px 0;font-size:12px;
                        ${c.isPlayer ? 'color:var(--red-main);font-weight:bold;' : 'color:var(--text-light);'}">
                <span>
                    ${isTop ? '👑 ' : ''}
                    ${c.isAlone ? '今夜独寝' : c.name}
                    ${c.isPlayer ? '（你）' : ''}
                    ${c.isWife ? '〔正室〕' : ''}
                </span>
                <span>
                    ${showDetail ? c.score + '分' : '???分'}
                    ${c.recentBed > 0 && !c.isAlone ?
                        '<span style="font-size:10px;color:var(--text-light);"> 近' + c.recentBed + '次</span>' : ''}
                </span>
            </div>`;
            });

            html += `</div>`;

            // 争宠选项
            html += `<div style="font-size:12px;color:var(--gold);margin-bottom:8px;
                             padding-left:8px;border-left:2px solid var(--gold);">
            争宠方式（选后重新计算得分）
        </div>`;

            html += `<div class="action-option" onclick="window._resolvePreBed({choice:'none',bonus:0});closeModal('actionModal');">
            <div class="action-option-title"><svg><use href="#icon-rest"/></svg>顺其自然</div>
            <div class="action-option-desc">不做额外努力，看天意</div>
            <div style="font-size:11px;color:var(--text-light);margin-top:4px;">加成：+0</div>
        </div>`;

            const beautyBonus = Math.floor(gameState.beauty / 20);
            html += `<div class="action-option" onclick="window._resolvePreBed({choice:'dress',bonus:${beautyBonus}});closeModal('actionModal');">
            <div class="action-option-title"><svg><use href="#icon-flower"/></svg>精心打扮</div>
            <div class="action-option-desc">换上最好的衣裳，施上脂粉</div>
            <div style="font-size:11px;color:var(--green-ink);margin-top:4px;">
                加成：+${beautyBonus}（容貌${gameState.beauty}）
            </div>
        </div>`;

            if (gameState.skills.cooking >= 30) {
                const cookBonus = Math.floor(gameState.skills.cooking / 15);
                html += `<div class="action-option" onclick="window._resolvePreBed({choice:'soup',bonus:${cookBonus}});closeModal('actionModal');">
                <div class="action-option-title"><svg><use href="#icon-tea"/></svg>亲手送汤</div>
                <div class="action-option-desc">做一碗补汤送去书房</div>
                <div style="font-size:11px;color:var(--green-ink);margin-top:4px;">加成：+${cookBonus}</div>
            </div>`;
            }

            if (gameState.skills.music >= 100) {
                const musicBonus = Math.floor(gameState.skills.music / 20);
                html += `<div class="action-option" onclick="window._resolvePreBed({choice:'music',bonus:${musicBonus}});closeModal('actionModal');">
                <div class="action-option-title"><svg><use href="#icon-fan"/></svg>月下弹琴</div>
                <div class="action-option-desc">弹一曲引主人注意</div>
                <div style="font-size:11px;color:var(--green-ink);margin-top:4px;">加成：+${musicBonus}</div>
            </div>`;
            }

            if (gameState.silver >= 5) {
                html += `<div class="action-option" onclick="gameState.silver-=5;window._resolvePreBed({choice:'bribe',bonus:15});closeModal('actionModal');">
                <div class="action-option-title"><svg><use href="#icon-silver"/></svg>贿赂传话</div>
                <div class="action-option-desc">花5两让人提你</div>
                <div style="font-size:11px;color:var(--gold);margin-top:4px;">消耗5两，加成：+15</div>
            </div>`;
            }

            document.getElementById('actionModalTitle').innerHTML = `🌙 翻牌子前`;
            document.getElementById('actionModalContent').innerHTML = html;
            openModal('actionModal');

            window._preBedModalOpen = true;
            const modalEl = document.getElementById('actionModal');
            const fallbackCheck = setInterval(() => {
                if (window._preBedModalOpen && !modalEl.classList.contains('active')) {
                    clearInterval(fallbackCheck);
                    window._preBedModalOpen = false;
                    resolve({ choice: 'none', bonus: 0 });
                }
            }, 300);

            window._resolvePreBed = function (val) {
                clearInterval(fallbackCheck);
                window._preBedModalOpen = false;
                resolve(val);
            };
        });
    }

       async function generateBedStoryComplete(preBedChoice) {
        const master = gameState.npcs.find(n => n.isMaster);
        if (!master) return { bedChoice: '独寝', story: '今夜主人独自休息。' };

        gameState._bedBodyPhase = gameState.bodyPhase;

        const candidates = [];
        let playerBonus = 0;
        if (gameState.equipped?.jewelry) playerBonus += 10;
        if (gameState.equipped?.dress) playerBonus += 10;

        const preBedBonus = preBedChoice ? (preBedChoice.bonus || 0) : 0;

        // 用favorMap里主人对玩家的好感
        const masterFavorToPlayer = (master.favorMap && master.favorMap[gameState.playerName] !== undefined)
            ? master.favorMap[gameState.playerName]
            : (master.favor || 0);

        candidates.push({
            name: gameState.playerName,
            role: gameState.identity,
            favor: masterFavorToPlayer,
            recentBed: gameState.position.recentBedCount || 0,
            isPlayer: true,
            bonus: playerBonus + preBedBonus
        });

        const config = getTitleConfig();
        gameState.npcs.forEach(n => {
            if (n.gender !== '女' || n.isMaster) return;
            const role = n.role || '';
            const isCompetitor = role.includes('姨娘') || role.includes('通房') || role.includes('侧室') ||
                role.includes('妾') || role.includes(config.concubine) ||
                config.levels.some(l => role.includes(l));
            const isChild = role.includes('之子') || role.includes('之女') || role.includes('所出') ||
                role.includes('少爷') || role.includes('小姐');

            if (isCompetitor && !isChild) {
                const masterFavorToNpc = (master.favorMap && master.favorMap[n.name] !== undefined)
                    ? master.favorMap[n.name]
                    : 30;

                candidates.push({
                    name: n.name,
                    role: n.role,
                    favor: masterFavorToNpc,
                    recentBed: n.recentBedCount || 0,
                    isPlayer: false
                });
            }
        });

        // 春药加成（在candidates构建完之后）
        if (gameState._aphrodisiacUsed) {
            gameState._aphrodisiacUsed = false;
            if (candidates.length > 0 && candidates[0].isPlayer) {
                candidates[0].bonus = (candidates[0].bonus || 0) + 50;
            }
        }

        const prompt = `【翻牌子 + 完整剧情（一次生成）】

⚠️【最重要规则：世界是真实的】
- 主人有自己的心思，不会围着任何一个人转
- 其他妾室也在争宠讨好，主人可能更想去看看别人
- 如果某人近期侍寝多次，主人大概率会换一个
- 不要总选同一个人！根据好感和多样性合理选择
- 独寝也是正常的（欲望低于35时概率增大）

主人${master.name}（${master.role}）今夜选谁侍寝。

候选人：
${preBedChoice && preBedChoice.choice !== 'none' ? `\n玩家争宠行为：${preBedChoice.choice === 'dress' ? '精心打扮' : preBedChoice.choice === 'soup' ? '亲手送汤' : preBedChoice.choice === 'bribe' ? '贿赂传话' : preBedChoice.choice === 'music' ? '月下弹琴' : preBedChoice.choice === 'sabotage' ? '暗中使绊' + preBedChoice.target : '无'}，加成+${preBedBonus}` : ''}
${candidates.map(c => `- ${c.name}(${c.role})：好感${c.favor}，近期侍寝${c.recentBed}次${c.isPlayer && c.bonus > 0 ? `，装扮加成+${c.bonus}%` : ''}`).join('\n')}
${gameState._aphrodisiacUsed ? '⚠️ 主人被下了春药，今夜必定翻牌，情欲极高。' : ''}

主人状态：心情${master.status || '正常'}，欲望${master.desire || 50}
玩家怀孕状态：${gameState.isPregnant ? '怀孕' + gameState.pregnantMonth + '月' : '未怀孕'}
${gameState.isPregnant && gameState.pregnantMonth >= 7 ? '⚠️ 孕晚期，侍寝要温柔小心！' : ''}
${gameState.bodyPhase === '月信期' ? '⚠️ 玩家在月信期，不宜侍寝，主人应该选别人或独寝' : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━

【步骤1：判断选谁】好感高更容易，但也会换口味。欲望<35可能独寝。

【步骤2：生成每个候选人的反应（必须每人都有！）】
${candidates.map(c => `- ${c.name}：必须写TA的反应`).join('\n')}

【步骤3：如果选中玩家 → 侍寝场景（500-800字）】
- 金瓶梅/古典文风
- 古雅词汇（云雨、承欢、鸳鸯交颈等）
- 好感${master.favor || 0}：${(master.favor || 0) >= 200 ? '情意缠绵' : (master.favor || 0) >= 100 ? '尚算温存' : '冷淡例行'}
- 侍寝技巧${gameState.bedSkill}（${getBedSkillLevel()}）
- ${gameState.isVirgin ? '⚠️ 初夜！写破瓜之痛、紧张、主人安慰' : ''}

【如果选别人 → 玩家视角（200-300字）】
【如果独寝 → 府中氛围（100-200字）】

返回JSON：
\`\`\`json
{
    "bedChoice": "选中的人名/独寝",
    "reason": "简短原因",
    "reactions": [
        {"name": "NPC名", "reaction": "反应描述（20字内）", "emotion": "嫉妒/高兴/失落/平静"}
    ],
    "story": "完整剧情",
    "statChanges": {"bedSkill": 0, "healthValue": 0},
    "npcChanges": [
        {"name": "NPC名", "favor": 0, "bindng": 0, "jealousy": 0, "status": "新状态"}
    ]
}
\`\`\``;

                // 清空上一旬残留内容
     document.getElementById('storyContent').innerHTML = '';
     GameStreaming.startStreaming(false);


    

        try {
            const response = await callAIStreaming(prompt);
            GenerationControl.hide();
            const data = parseAIResponse(response);

            if (data) {
                document.getElementById('storyContent').innerHTML = '';
                syncStateFromAI(data, response);

                if (data.bedChoice && data.bedChoice !== '独寝') {
                    if (data.bedChoice === gameState.playerName) {
                        gameState.position.recentBedCount++;
                        gameState.isVirgin = false;
                        gameState.bedCount++;
                        gameState.lastBedPartner = master.name;
                        gameState.bedSkill = Math.min(500, gameState.bedSkill + Math.floor(Math.random() * 5) + 3);
                        const bindngGain = 5 + Math.floor(Math.random() * 10);
                        master.bindng = clamp((master.bindng || 0) + bindngGain, 0, 500);

                        if (!master.favorMap) master.favorMap = {};
                        master.favorMap[gameState.playerName] = clamp(
                            (master.favorMap[gameState.playerName] || 0) + 8 + Math.floor(Math.random() * 8),
                            0, 500
                        );
                        master.favor = clamp((master.favor || 0) + 5, -100, 500);

                        gameState.npcs.forEach(n => {
                            if (n.gender === '女' && !n.isMaster) {
                                n.jealousy = clamp((n.jealousy || 0) + 3, 0, 500);
                            }
                        });

                    } else {
                        const npc = gameState.npcs.find(n => n.name === data.bedChoice);
                        if (npc) {
                            npc.recentBedCount = (npc.recentBedCount || 0) + 1;

                            if (!master.favorMap) master.favorMap = {};
                            master.favorMap[npc.name] = clamp(
                                (master.favorMap[npc.name] || 0) + 8 + Math.floor(Math.random() * 8),
                                0, 500
                            );

                            addRumor(`今夜${master.name}翻了${npc.name}的牌子`);
                        }

                        if (master.favorMap) {
                            master.favorMap[gameState.playerName] = clamp(
                                (master.favorMap[gameState.playerName] || 0) - 2,
                                0, 500
                            );
                        }
                    }
                }

                if (data.statChanges) applyStatChanges(data.statChanges);
                if (data.npcChanges) applyNpcChanges(data.npcChanges);
                return data;
            }
            // 尝试从raw response中提取story
            let fallbackStory = '今夜主人独自休息。';
            let fallbackChoice = '独寝';
            if (response) {
                const storyMatch = response.match(/"story"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                if (storyMatch) {
                    fallbackStory = storyMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"');
                }
                const choiceMatch = response.match(/"bedChoice"\s*:\s*"([^"]*)"/);
                if (choiceMatch) {
                    fallbackChoice = choiceMatch[1];
                }
            }
            return { bedChoice: fallbackChoice, story: fallbackStory, reactions: [] };
        } catch (error) {
            GenerationControl.hide();
            if (error.message === 'USER_CANCELLED') {
                return { bedChoice: '独寝', story: '（已取消）', reactions: [] };
            }
            console.error('生成侍寝失败:', error);
            return { bedChoice: '独寝', story: '今夜主人独自休息。', reactions: [] };
        }
    }

async function askExemptGreeting() {
    closeModal('actionModal');
    closeDrawer();

    if (gameState.actionPoints <= 0) {
        alert('行动点不足');
        return;
    }
    gameState.actionPoints--;

    const master = gameState.npcs.find(n => n.isMaster);
    const wife = findWife();
    const favor = master ? (master.favor || 0) : 0;

    // 好感越高成功率越高
    let chance = 30;
    if (favor >= 300) chance = 80;
    else if (favor >= 200) chance = 60;
    else if (favor >= 100) chance = 45;

    const success = Math.random() * 100 < chance;

    if (success) {
        gameState._greetingExempt = true;
        if (wife) {
            wife.jealousy = clamp((wife.jealousy || 0) + 20, 0, 500);
        }
        const story = `你趁着与${master.name}独处时，轻声说起每日请安之苦。他看了你一眼，淡淡吩咐人传话给${wife ? wife.name : '正室'}——以后不必每日拘着${gameState.playerName}来请安了。`;
        displayStory(formatStory(story));
        addRumor(`${master.name}特许你免去每日请安`);
        addMemory('免请安', `${master.name}恩准你不必每日向正室请安`, 'normal');
        if (wife) {
            addRumor(`${wife.name}听到这消息，脸色很不好看`);
        }
    } else {
        const story = `你试探着向${master.name}提起请安的事，他却蹙眉道："规矩就是规矩，不可废。"你只好讪讪退下。`;
        displayStory(formatStory(story));
        addRumor(`你想求免请安，但${master.name}没有答应`);
    }

    updateAllDisplays();
    updateDrawerActionPoints();
    autoSave();
}


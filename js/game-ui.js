// 游戏内浮窗：羽翎 + 云存档（可拖拽折叠版）
(function() {
    function waitReady(cb) {
        if (document.body) { cb(); return; }
        document.addEventListener('DOMContentLoaded', cb);
    }

    waitReady(function() {
        var code = localStorage.getItem('userCode');
        var isCarrotUser = !!code;
        var isExpanded = false;

        // 记住位置
        var savedPos = null;
        try { savedPos = JSON.parse(localStorage.getItem('_floatPos')); } catch(e) {}
        var startTop = (savedPos && savedPos.top) || 50;
        var startSide = (savedPos && savedPos.side) || 'right';

        // ====== 整体容器 ======
        var wrap = document.createElement('div');
        wrap.id = 'gameFloatWrap';
        wrap.style.cssText =
            'position:fixed;top:' + startTop + '%;z-index:999;' +
            'display:flex;align-items:stretch;' +
            'filter:drop-shadow(0 2px 10px rgba(0,0,0,0.2));' +
            'transition:left 0.3s ease, right 0.3s ease;' +
            'touch-action:none;user-select:none;';

        if (startSide === 'left') {
            wrap.style.left = '0'; wrap.style.right = 'auto';
            wrap.style.flexDirection = 'row-reverse';
        } else {
            wrap.style.right = '0'; wrap.style.left = 'auto';
            wrap.style.flexDirection = 'row';
        }

        // ====== 展开面板 ======
        var panel = document.createElement('div');
        panel.id = 'gameFloatPanel';
        panel.style.cssText =
            'width:0;overflow:hidden;' +
            'background:rgba(20,20,20,0.92);backdrop-filter:blur(12px);' +
            'transition:width 0.3s ease,padding 0.3s ease;' +
            'display:flex;flex-direction:column;gap:8px;' +
            'padding:0;color:white;font-size:12px;white-space:nowrap;';

        function updatePanelRadius() {
            var side = wrap.style.left === '0px' || wrap.style.left === '0' ? 'left' : 'right';
            if (side === 'left') {
                panel.style.borderRadius = '0 12px 12px 0';
                handle.style.borderRadius = '0 12px 12px 0';
            } else {
                panel.style.borderRadius = '12px 0 0 12px';
                handle.style.borderRadius = '12px 0 0 12px';
            }
        }

        // ====== 拉手 ======
        var handle = document.createElement('div');
        handle.id = 'gameFloatHandle';
        handle.style.cssText =
            'width:24px;' +
            'background:rgba(20,20,20,0.88);backdrop-filter:blur(8px);' +
            'border-radius:12px 0 0 12px;' +
            'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;' +
            'cursor:grab;color:white;font-size:11px;' +
            'padding:8px 0;' +
            'transition:background 0.3s;';

        function updateHandle() {
            var icons = [];
            if (isCarrotUser) icons.push('🪶');
            icons.push('☁️');
            // 拖拽提示小点
            handle.innerHTML =
                '<div style="display:flex;flex-direction:column;gap:2px;margin-bottom:4px;">' +
                    '<span style="font-size:6px;color:rgba(255,255,255,0.3);line-height:1;">⋮⋮</span>' +
                '</div>' +
                icons.map(function(i) {
                    return '<span style="font-size:11px;line-height:1;">' + i + '</span>';
                }).join('');
        }
        updateHandle();

        // ====== 拖拽逻辑 ======
        var isDragging = false;
        var dragStartY = 0;
        var dragStartTop = 0;
        var hasMoved = false;

        function onDragStart(e) {
            e.preventDefault();
            isDragging = true;
            hasMoved = false;
            handle.style.cursor = 'grabbing';
            wrap.style.transition = 'none';

            var clientY = e.touches ? e.touches[0].clientY : e.clientY;
            dragStartY = clientY;
            dragStartTop = wrap.offsetTop;
        }

        function onDragMove(e) {
            if (!isDragging) return;
            e.preventDefault();

            var clientY = e.touches ? e.touches[0].clientY : e.clientY;
            var clientX = e.touches ? e.touches[0].clientX : e.clientX;

            var deltaY = clientY - dragStartY;
            if (Math.abs(deltaY) > 3) hasMoved = true;

            var newTop = dragStartTop + deltaY;
            var maxTop = window.innerHeight - wrap.offsetHeight - 10;
            newTop = Math.max(10, Math.min(maxTop, newTop));
            wrap.style.top = newTop + 'px';

            // 实时预览吸附方向
            var screenMid = window.innerWidth / 2;
            if (clientX < screenMid) {
                wrap.style.left = '0'; wrap.style.right = 'auto';
                wrap.style.flexDirection = 'row-reverse';
            } else {
                wrap.style.right = '0'; wrap.style.left = 'auto';
                wrap.style.flexDirection = 'row';
            }
            updatePanelRadius();
        }

        function onDragEnd(e) {
            if (!isDragging) return;
            isDragging = false;
            handle.style.cursor = 'grab';
            wrap.style.transition = 'left 0.3s ease, right 0.3s ease';

            // 保存位置
            var topPercent = Math.round((wrap.offsetTop / window.innerHeight) * 100);
            var side = wrap.style.left === '0px' || wrap.style.left === '0' ? 'left' : 'right';
            try { localStorage.setItem('_floatPos', JSON.stringify({ top: topPercent, side: side })); } catch(e2) {}

            // 如果没移动过，当作点击
            if (!hasMoved) {
                togglePanel();
            }

            // 收起面板（拖动后）
            if (hasMoved && isExpanded) {
                togglePanel();
            }
        }

        handle.addEventListener('mousedown', onDragStart);
        document.addEventListener('mousemove', onDragMove);
        document.addEventListener('mouseup', onDragEnd);
        handle.addEventListener('touchstart', onDragStart, { passive: false });
        document.addEventListener('touchmove', onDragMove, { passive: false });
        document.addEventListener('touchend', onDragEnd);

        // ====== 切换展开/收起 ======
        function togglePanel() {
            isExpanded = !isExpanded;
            if (isExpanded) {
                updatePanelContent();
                panel.style.width = '150px';
                panel.style.padding = '12px';
            } else {
                panel.style.width = '0';
                panel.style.padding = '0';
            }
        }

        // 点击页面其他地方自动收起
        document.addEventListener('click', function(e) {
            if (isExpanded && !wrap.contains(e.target)) {
                togglePanel();
            }
        });

        // ====== 面板内容 ======
        function updatePanelContent() {
            var html = '';

            if (isCarrotUser) {
                var mode = localStorage.getItem('aiMode') || 'normal';
                var modeIcon = mode === 'premium' ? '✨' : '🪁';
                var modeText = mode === 'premium' ? '高级(3根)' : '普通';
                var balance = localStorage.getItem('carrotBalance') || 0;

                html +=
                    '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">' +
                        '<span onclick="window._toggleMode();window._refreshPanel();" style="cursor:pointer;background:rgba(255,255,255,0.1);border-radius:8px;padding:3px 6px;font-size:10px;">' +
                            modeIcon + ' ' + modeText +
                        '</span>' +
                        '<span style="color:#ff9800;font-size:10px;">🪶 <span id="cc2">' + balance + '</span></span>' +
                    '</div>' +
                    '<div style="height:1px;background:rgba(255,255,255,0.1);"></div>';
            }

            if (typeof CloudSave !== 'undefined') {
                if (CloudSave.isLoggedIn()) {
                    html +=
                        '<div style="font-size:10px;color:rgba(255,255,255,0.5);">☁️ ' + CloudSave.getName() + '</div>' +
                        '<button onclick="window._cloudUpload()" style="width:100%;background:rgba(255,152,0,0.7);color:white;border:none;border-radius:6px;padding:5px 0;font-size:10px;cursor:pointer;">⬆️ 上传到云端</button>' +
                        '<button onclick="window._cloudDownload()" style="width:100%;background:rgba(33,150,243,0.7);color:white;border:none;border-radius:6px;padding:5px 0;font-size:10px;cursor:pointer;">⬇️ 从云端恢复</button>' +
                        '<button onclick="CloudSave.logout();window._refreshPanel();" style="width:100%;background:none;color:rgba(255,255,255,0.3);border:none;padding:2px 0;font-size:9px;cursor:pointer;">退出</button>';
                } else {
                    html +=
                        '<div style="font-size:10px;color:rgba(255,255,255,0.5);">☁️ 未登录</div>' +
                        '<button onclick="CloudSave.showLogin(function(){window._refreshPanel();});" style="width:100%;background:rgba(255,152,0,0.7);color:white;border:none;border-radius:6px;padding:5px 0;font-size:10px;cursor:pointer;">登录云存档</button>' +
                        '<div style="font-size:9px;color:rgba(255,255,255,0.3);line-height:1.4;">换设备继续玩</div>';
                }
            }

            panel.innerHTML = html;
        }

        // ====== 羽翎切换 ======
        if (isCarrotUser) {
            window._toggleMode = function() {
                var m = localStorage.getItem('aiMode') || 'normal';
                localStorage.setItem('aiMode', m === 'normal' ? 'premium' : 'normal');
            };
            setInterval(function() {
                var el = document.getElementById('cc2');
                if (el) el.textContent = localStorage.getItem('carrotBalance') || 0;
            }, 2000);
        }

        // ====== 刷新 ======
        window._refreshPanel = function() {
            if (isExpanded) updatePanelContent();
            updateHandle();
        };
        window._refreshCloudUI = window._refreshPanel;

        // ====== 组装 ======
        if (startSide === 'left') {
            wrap.appendChild(handle);
            wrap.appendChild(panel);
        } else {
            wrap.appendChild(panel);
            wrap.appendChild(handle);
        }
        document.body.appendChild(wrap);
        updatePanelRadius();

        // ====== 新设备自动检测 ======
        setTimeout(function() {
            if (typeof CloudSave === 'undefined' || !CloudSave.isLoggedIn()) return;
            var hasLocal = false;
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (k && (k.indexOf('_autosave') !== -1 || k.indexOf('_saves') !== -1)) {
                    var v = localStorage.getItem(k);
                    if (v && v.length > 50) { hasLocal = true; break; }
                }
            }
            if (hasLocal) return;
            var gameId = window._cloudGameId || 'unknown';
            CloudSave.list(gameId).then(function(saves) {
                if (!saves || saves.length === 0) return;
                var bar = document.createElement('div');
                bar.id = 'cloudRestoreBar';
                bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:linear-gradient(135deg,#1976D2,#2196F3);color:white;padding:12px 16px;display:flex;align-items:center;gap:10px;box-shadow:0 4px 20px rgba(0,0,0,0.2);';
                bar.innerHTML =
                    '<div style="flex:1;"><div style="font-size:13px;font-weight:600;">☁️ 检测到云端有 ' + saves.length + ' 个存档</div><div style="font-size:11px;opacity:0.8;">昵称：' + CloudSave.getName() + '</div></div>' +
                    '<button id="restoreYes" style="background:white;color:#1976D2;border:none;border-radius:8px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;">恢复</button>' +
                    '<button onclick="this.parentNode.remove()" style="background:rgba(255,255,255,0.2);color:white;border:none;border-radius:8px;padding:8px 12px;font-size:12px;cursor:pointer;">✕</button>';
                document.body.appendChild(bar);
                document.getElementById('restoreYes').onclick = function() { bar.remove(); window._cloudDownload(); };
                setTimeout(function() { var b = document.getElementById('cloudRestoreBar'); if (b) { b.style.transition = 'opacity 0.5s'; b.style.opacity = '0'; setTimeout(function() { b.remove(); }, 500); } }, 15000);
            }).catch(function(){});
        }, 500);
    });
})();

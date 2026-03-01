// ====== 通用云存档系统 v5（纯逻辑，无UI） ======
var CloudSave = (function() {
    var API_URL = '/api/cloud-save';

    function getName() { return localStorage.getItem('cloudSave_name') || ''; }
    function getPin() { return localStorage.getItem('cloudSave_pin') || ''; }
    function isLoggedIn() { return !!(getName() && getPin()); }

    function showLoginDialog(callback) {
        var existing = document.getElementById('cloudLoginOverlay');
        if (existing) existing.remove();
        var overlay = document.createElement('div');
        overlay.id = 'cloudLoginOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:10000;display:flex;align-items:center;justify-content:center;';
        overlay.innerHTML =
            '<div style="background:white;border-radius:16px;padding:28px 24px;width:300px;max-width:90vw;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.3);">' +
                '<div style="font-size:28px;margin-bottom:8px;">☁️</div>' +
                '<div style="font-size:16px;font-weight:700;margin-bottom:4px;color:#333;">云存档</div>' +
                '<div style="font-size:12px;color:#999;margin-bottom:18px;">起个昵称，所有游戏存档通用<br>换设备输入同样的昵称和PIN码即可恢复</div>' +
                '<input id="cloudName" placeholder="你的昵称" style="width:100%;padding:10px 14px;border:2px solid #e0e0e0;border-radius:10px;font-size:14px;margin-bottom:10px;outline:none;box-sizing:border-box;" />' +
                '<input id="cloudPin" type="password" placeholder="PIN码（4位以上）" style="width:100%;padding:10px 14px;border:2px solid #e0e0e0;border-radius:10px;font-size:14px;margin-bottom:6px;outline:none;box-sizing:border-box;" />' +
                '<div style="font-size:10px;color:#bbb;margin-bottom:16px;">PIN码用来保护存档，请牢记</div>' +
                '<div id="cloudLoginError" style="font-size:12px;color:#e53;margin-bottom:10px;display:none;"></div>' +
                '<button id="cloudLoginBtn" style="width:100%;padding:11px;background:linear-gradient(135deg,#ff9800,#ff5722);color:white;border:none;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;margin-bottom:8px;">确认</button>' +
                '<button onclick="this.closest(\'#cloudLoginOverlay\').remove()" style="width:100%;padding:9px;background:#f5f5f5;color:#999;border:none;border-radius:10px;font-size:13px;cursor:pointer;">暂不使用</button>' +
            '</div>';
        document.body.appendChild(overlay);
        document.getElementById('cloudLoginBtn').onclick = async function() {
            var name = document.getElementById('cloudName').value.trim();
            var pin = document.getElementById('cloudPin').value.trim();
            var errEl = document.getElementById('cloudLoginError');
            if (!name) { errEl.textContent = '请输入昵称'; errEl.style.display = 'block'; return; }
            if (pin.length < 4) { errEl.textContent = 'PIN码至少4位'; errEl.style.display = 'block'; return; }
            this.textContent = '请稍候...'; this.disabled = true;
            try {
                var res = await fetch(API_URL + '?action=register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, pin: pin }) });
                var result = await res.json();
                if (result.error) { errEl.textContent = result.error; errEl.style.display = 'block'; this.textContent = '确认'; this.disabled = false; return; }
                localStorage.setItem('cloudSave_name', name);
                localStorage.setItem('cloudSave_pin', pin);
                overlay.remove();
                if (callback) callback(true);
            } catch (e) { errEl.textContent = '网络错误'; errEl.style.display = 'block'; this.textContent = '确认'; this.disabled = false; }
        };
    }

    async function save(gameId, slot, saveData) {
        if (!isLoggedIn()) return false;
        try {
            var res = await fetch(API_URL + '?action=save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: getName(), pin: getPin(), gameId: gameId, slot: slot, data: saveData }) });
            var result = await res.json();
            return !result.error;
        } catch (e) { return false; }
    }

    async function load(gameId, slot) {
        if (!isLoggedIn()) return null;
        try {
            var res = await fetch(API_URL + '?action=load&name=' + encodeURIComponent(getName()) + '&pin=' + encodeURIComponent(getPin()) + '&gameId=' + gameId + '&slot=' + slot);
            var result = await res.json();
            return result.error ? null : result.data;
        } catch (e) { return null; }
    }

    async function list(gameId) {
        if (!isLoggedIn()) return [];
        try {
            var res = await fetch(API_URL + '?action=list&name=' + encodeURIComponent(getName()) + '&pin=' + encodeURIComponent(getPin()) + '&gameId=' + gameId);
            var result = await res.json();
            return result.saves || [];
        } catch (e) { return []; }
    }

    function logout() { localStorage.removeItem('cloudSave_name'); localStorage.removeItem('cloudSave_pin'); }

    return { isLoggedIn: isLoggedIn, getName: getName, showLogin: showLoginDialog, save: save, load: load, list: list, logout: logout };
})();

// ========== 自动同步（纯后台，无UI） ==========
(function() {
    var path = window.location.pathname;
    var match = path.match(/\/([^\/]+?)\.html/);
    var GAME_ID = match ? match[1] : 'unknown';
    var _originalSetItem = localStorage.setItem.bind(localStorage);
    var _originalGetItem = localStorage.getItem.bind(localStorage);

    function makeLite(jsonStr) {
        try {
            var obj = JSON.parse(jsonStr);
            if (obj.conversationHistory && obj.conversationHistory.length > 7) {
                obj.conversationHistory = [obj.conversationHistory[0]].concat(obj.conversationHistory.slice(-5));
            }
            if (obj.storyHistory && obj.storyHistory.length > 0) {
                obj.storyHistory = obj.storyHistory.slice(-10).map(function(h) {
                    return { day: h.day, weekday: h.weekday, scene: h.scene, summary: h.summary, statChanges: h.statChanges, time: h.time };
                });
            }
            if (obj.posts && obj.posts.length > 10) obj.posts = obj.posts.slice(-10);
            if (obj.chats) { Object.keys(obj.chats).forEach(function(id) { if (obj.chats[id].messages && obj.chats[id].messages.length > 5) obj.chats[id].messages = obj.chats[id].messages.slice(-5); }); }
            return JSON.stringify(obj);
        } catch(e) { return jsonStr; }
    }

    function makeCloud(jsonStr) {
        try {
            var obj = JSON.parse(jsonStr);
            if (obj.conversationHistory && obj.conversationHistory.length > 42) {
                obj.conversationHistory = [obj.conversationHistory[0]].concat(obj.conversationHistory.slice(-40));
            }
            if (obj.storyHistory && obj.storyHistory.length > 30) obj.storyHistory = obj.storyHistory.slice(-30);
            return JSON.stringify(obj);
        } catch(e) { return jsonStr; }
    }

    function findPrefix() {
        for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k && k.indexOf('_autosave') !== -1) return k.replace('_autosave', '');
            if (k && k.indexOf('_saves') !== -1) return k.replace('_saves', '');
        }
        return GAME_ID;
    }

    // 拦截localStorage
    var syncTimer = null;
    localStorage.setItem = function(key, value) {
        if (key.indexOf('_autosave') !== -1 || key.indexOf('_saves') !== -1) {
            try {
                var parsed = JSON.parse(value);
                if (typeof parsed === 'object' && parsed !== null) {
                    if (parsed.state && typeof parsed.state === 'string') {
                        var lp = JSON.parse(JSON.stringify(parsed)); lp.state = makeLite(parsed.state);
                        _originalSetItem(key, JSON.stringify(lp));
                    } else if (Array.isArray(parsed)) {
                        var la = parsed.map(function(item) {
                            if (!item || !item.state || typeof item.state !== 'string') return item;
                            var c = JSON.parse(JSON.stringify(item)); c.state = makeLite(item.state); return c;
                        });
                        _originalSetItem(key, JSON.stringify(la));
                    } else { _originalSetItem(key, value); }
                } else { _originalSetItem(key, value); }
            } catch(e) { _originalSetItem(key, value); }

            if (CloudSave.isLoggedIn()) {
                clearTimeout(syncTimer);
                var _v = value;
                syncTimer = setTimeout(function() {
                    try {
                        var p = JSON.parse(_v);
                        if (key.indexOf('_autosave') !== -1) {
                            if (p.state) { var cp = JSON.parse(JSON.stringify(p)); cp.state = makeCloud(p.state); CloudSave.save(GAME_ID, 99, cp).catch(function(){}); }
                            else CloudSave.save(GAME_ID, 99, p).catch(function(){});
                        } else if (key.indexOf('_saves') !== -1 && Array.isArray(p)) {
                            p.forEach(function(item, idx) {
                                if (!item) return;
                                if (item.state) { var ci = JSON.parse(JSON.stringify(item)); ci.state = makeCloud(item.state); CloudSave.save(GAME_ID, idx, ci).catch(function(){}); }
                                else CloudSave.save(GAME_ID, idx, item).catch(function(){});
                            });
                        }
                    } catch(e) {}
                }, 2000);
            }
        } else { _originalSetItem(key, value); }
    };

    // 全局方法
    window._cloudGameId = GAME_ID;

    window._cloudUpload = async function() {
        if (!CloudSave.isLoggedIn()) { CloudSave.showLogin(function() { window._cloudUpload(); }); return; }
        var count = 0;
        for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i); if (!k) continue;
            try {
                var val = _originalGetItem(k);
                if (k.indexOf('_autosave') !== -1) {
                    var d = JSON.parse(val); if (d.state) d.state = makeCloud(d.state);
                    await CloudSave.save(GAME_ID, 99, d); count++;
                } else if (k.indexOf('_saves') !== -1) {
                    var arr = JSON.parse(val);
                    if (Array.isArray(arr)) { for (var s = 0; s < arr.length; s++) { if (arr[s]) { var it = JSON.parse(JSON.stringify(arr[s])); if (it.state) it.state = makeCloud(it.state); await CloudSave.save(GAME_ID, s, it); count++; } } }
                }
            } catch(e) {}
        }
        alert('✅ 已上传 ' + count + ' 个存档到云端！');
    };

    window._cloudDownload = async function() {
        if (!CloudSave.isLoggedIn()) { CloudSave.showLogin(function() { window._cloudDownload(); }); return; }
        var loading = document.createElement('div'); loading.id = 'cloudLoading';
        loading.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:10001;display:flex;align-items:center;justify-content:center;';
        loading.innerHTML = '<div style="background:white;border-radius:16px;padding:30px;text-align:center;"><div style="font-size:28px;margin-bottom:10px;">☁️</div><div>正在从云端读取...</div></div>';
        document.body.appendChild(loading);
        var saves = await CloudSave.list(GAME_ID);
        if (loading.parentNode) loading.remove();
        if (!saves || saves.length === 0) { alert('云端暂无「' + GAME_ID + '」的存档'); return; }
        if (!confirm('从云端恢复 ' + saves.length + ' 个存档？\n会覆盖本地')) return;
        var prefix = findPrefix(); var slotsArr = []; var cnt = 0;
        for (var j = 0; j < saves.length; j++) {
            var data = await CloudSave.load(GAME_ID, saves[j].slot); if (!data) continue;
            if (saves[j].slot === 99) { _originalSetItem(prefix + '_autosave', JSON.stringify(data)); cnt++; }
            else { slotsArr[saves[j].slot] = data; cnt++; }
        }
        if (slotsArr.length > 0) {
            var ex = []; try { ex = JSON.parse(_originalGetItem(prefix + '_saves') || '[]'); } catch(e) {}
            for (var s = 0; s < slotsArr.length; s++) { if (slotsArr[s]) ex[s] = slotsArr[s]; }
            _originalSetItem(prefix + '_saves', JSON.stringify(ex));
        }
        alert('✅ 已恢复 ' + cnt + ' 个存档！点确定后刷新');
        location.reload();
    };
})();

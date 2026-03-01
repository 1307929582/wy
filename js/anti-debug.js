(function() {
    // 1. 禁用快捷键
    document.addEventListener('keydown', function(e) {
        if (e.key === 'F12') { e.preventDefault(); return false; }
        if (e.ctrlKey && e.shiftKey && 'IJCijc'.includes(e.key)) { e.preventDefault(); return false; }
        if (e.ctrlKey && (e.key === 'U' || e.key === 'u')) { e.preventDefault(); return false; }
        if (e.ctrlKey && (e.key === 'S' || e.key === 's')) { e.preventDefault(); return false; }
    });

    // 2. 禁用右键
    document.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    });

    // 3. 检测开发者工具（只在PC端检测，手机跳过）
    var isPC = window.innerWidth > 800;
    if (isPC) {
        setInterval(function() {
            var widthThreshold = window.outerWidth - window.innerWidth > 160;
            var heightThreshold = window.outerHeight - window.innerHeight > 160;
            if (widthThreshold || heightThreshold) {
                document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-size:24px;color:#ff69b4;">🪁 请关闭开发者工具后刷新页面</div>';
            }
        }, 1000);
    }

    // 4. 禁用拖拽选择文字（输入框除外）
    document.addEventListener('selectstart', function(e) {
        if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
        }
    });
})();

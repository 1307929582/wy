/**
 * prompts/index.js
 * 提示词注册表 — 统一管理所有游戏的提示词模块
 */

const registry = {};

// 注册所有游戏模块
function register(mod) {
    if (!mod || !mod.gameId) {
        console.warn('[Prompts] 跳过无效模块');
        return;
    }
    registry[mod.gameId] = mod;
    console.log(`[Prompts] 已注册: ${mod.gameId}`);
}

// 获取模块
function getPromptModule(gameId) {
    return registry[gameId] || null;
}

// 获取所有已注册的游戏ID
function getRegisteredGames() {
    return Object.keys(registry);
}

// ==================== 加载所有提示词模块 ====================
const modules = [
    './quiz',
    './wazong',
    './xiaomao',
    './paohui',
    './kuaichuan',
    './lihun',
    './qingfu',
    './qizi',
    './hanzong',
    './xiaosan',
    './huancheng',
    './tongfang',
    './niandai',
    './qianxi',
];

for (const modPath of modules) {
    try {
        register(require(modPath));
    } catch (e) {
        // 模块还没创建时静默跳过
        if (e.code !== 'MODULE_NOT_FOUND') {
            console.warn(`[Prompts] 加载失败 ${modPath}:`, e.message);
        }
    }
}

module.exports = { getPromptModule, getRegisteredGames };

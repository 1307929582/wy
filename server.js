/**
 * server.js
 * 纸鸢物语 — Node.js 后端
 * Express + better-sqlite3
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');
const { getPromptModule } = require('./prompts');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== 中间件 ====================
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use(express.static(path.join(__dirname), {
    extensions: ['html'],
    index: 'index.html'
}));

// ==================== 数据库初始化 ====================
const db = new Database(path.join(__dirname, 'data.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        user_code TEXT PRIMARY KEY,
        carrots INTEGER DEFAULT 5,
        device_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS redeem_codes (
        code TEXT PRIMARY KEY,
        amount INTEGER,
        max_uses INTEGER DEFAULT 1,
        used_count INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS cloud_saves (
        name TEXT,
        pin TEXT,
        game_id TEXT,
        slot INTEGER,
        data TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (name, game_id, slot)
    );

    CREATE TABLE IF NOT EXISTS api_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_code TEXT,
        request_id TEXT UNIQUE,
        amount INTEGER,
        api_model TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS vip_codes (
        code TEXT PRIMARY KEY,
        scope TEXT DEFAULT 'all',
        max_uses INTEGER DEFAULT 1,
        used_count INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_unlocks (
        user_code TEXT,
        game_id TEXT,
        unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_code, game_id)
    );
`);

// ==================== 工具函数 ====================
function generateUserCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'LUOBO-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    code += '-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

// ==================== API 端点：用户 & 货币 ====================

// 免费领取 5 羽翎
app.post('/api/claim_free', (req, res) => {
    const { device_id } = req.body;
    if (!device_id) return res.json({ success: false, error: '缺少设备ID' });

    // 检查该设备是否已领取
    const existing = db.prepare('SELECT user_code, carrots FROM users WHERE device_id = ?').get(device_id);
    if (existing) {
        return res.json({
            success: false,
            error: '该设备已领取过',
            already_claimed: true,
            user_code: existing.user_code,
            carrots: existing.carrots
        });
    }

    const userCode = generateUserCode();
    db.prepare('INSERT INTO users (user_code, carrots, device_id) VALUES (?, 5, ?)').run(userCode, device_id);

    res.json({ success: true, user_code: userCode, carrots: 5 });
});

// 兑换码充值
app.post('/api/redeem', (req, res) => {
    const { code, device_id } = req.body;
    if (!code) return res.json({ success: false, error: '请输入兑换码' });

    const redeemCode = db.prepare('SELECT * FROM redeem_codes WHERE code = ?').get(code.trim().toUpperCase());
    if (!redeemCode) return res.json({ success: false, error: '兑换码无效' });
    if (redeemCode.used_count >= redeemCode.max_uses) return res.json({ success: false, error: '兑换码已使用' });

    // 查找或创建用户
    let userCode = req.body.user_code;
    let user;

    if (userCode) {
        user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(userCode);
    }

    if (!user && device_id) {
        user = db.prepare('SELECT * FROM users WHERE device_id = ?').get(device_id);
    }

    if (!user) {
        userCode = generateUserCode();
        db.prepare('INSERT INTO users (user_code, carrots, device_id) VALUES (?, 0, ?)').run(userCode, device_id || '');
        user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(userCode);
    }

    // 增加余额、更新使用次数
    const newBalance = user.carrots + redeemCode.amount;
    db.prepare('UPDATE users SET carrots = ? WHERE user_code = ?').run(newBalance, user.user_code);
    db.prepare('UPDATE redeem_codes SET used_count = used_count + 1 WHERE code = ?').run(redeemCode.code);

    res.json({
        success: true,
        user_code: user.user_code,
        carrots: newBalance,
        carrots_added: redeemCode.amount
    });
});

// 查询用户余额
app.post('/api/user', (req, res) => {
    const { user_code } = req.body;
    if (!user_code) return res.json({ success: false, error: '缺少用户码' });

    const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
    if (!user) return res.json({ success: false, error: '用户不存在' });

    res.json({ success: true, carrots: user.carrots });
});

// 查余额（不再返回 API 配置）
app.post('/api/check_balance', (req, res) => {
    const { user_code } = req.body;
    if (!user_code) return res.json({ success: false, error: '缺少用户码' });

    const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
    if (!user) return res.json({ success: false, error: '用户不存在' });
    if (user.carrots < 1) return res.json({ success: false, error: '余额不足', carrots: 0 });

    res.json({
        success: true,
        carrots: user.carrots
    });
});

// 扣费
app.post('/api/deduct', (req, res) => {
    const { user_code, amount, request_id, api_model } = req.body;
    if (!user_code) return res.json({ success: false, error: '缺少用户码' });

    const deductAmount = amount || 1;

    // 防重复扣费
    if (request_id) {
        const existing = db.prepare('SELECT id FROM api_logs WHERE request_id = ?').get(request_id);
        if (existing) {
            const user = db.prepare('SELECT carrots FROM users WHERE user_code = ?').get(user_code);
            return res.json({ success: true, carrots: user ? user.carrots : 0, duplicate: true });
        }
    }

    const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
    if (!user) return res.json({ success: false, error: '用户不存在' });

    const newBalance = Math.max(0, user.carrots - deductAmount);
    db.prepare('UPDATE users SET carrots = ? WHERE user_code = ?').run(newBalance, user_code);

    // 记录日志
    if (request_id) {
        db.prepare('INSERT OR IGNORE INTO api_logs (user_code, request_id, amount, api_model) VALUES (?, ?, ?, ?)')
            .run(user_code, request_id, deductAmount, api_model || '');
    }

    res.json({ success: true, carrots: newBalance });
});

// 上报失败（仅记录，不扣费）
app.post('/api/report_fail', (req, res) => {
    console.log('[FAIL]', JSON.stringify(req.body));
    res.json({ success: true });
});

// ==================== VIP 通行证 ====================

const ALL_GAME_IDS = [
    'qingfu', 'paohui', 'kuaichuan', 'mistress', 'xiaomao',
    'wazong', 'quiz100', 'qizi', 'hanzong', 'y2k_marriage',
    'tongfang', 'lihun', 'huancheng', 'niandai'
];

// 解锁游戏
app.post('/api/vip/unlock', (req, res) => {
    const { user_code, game_id, code } = req.body;
    if (!user_code || !code) {
        return res.json({ success: false, error: '缺少参数' });
    }

    const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
    if (!user) return res.json({ success: false, error: '用户不存在' });

    const vipCode = db.prepare('SELECT * FROM vip_codes WHERE code = ?').get(code.trim());
    if (!vipCode) return res.json({ success: false, error: '激活码无效' });
    if (vipCode.used_count >= vipCode.max_uses) return res.json({ success: false, error: '激活码已用完' });

    // 决定要解锁哪些游戏
    const gameIds = vipCode.scope === 'all' ? ALL_GAME_IDS : [vipCode.scope];

    const insertStmt = db.prepare('INSERT OR IGNORE INTO user_unlocks (user_code, game_id) VALUES (?, ?)');
    const insertMany = db.transaction((ids) => {
        for (const gid of ids) insertStmt.run(user_code, gid);
    });
    insertMany(gameIds);

    // 更新使用次数
    db.prepare('UPDATE vip_codes SET used_count = used_count + 1 WHERE code = ?').run(vipCode.code);

    res.json({ success: true, unlocked_games: gameIds });
});

// 检查解锁状态
app.post('/api/vip/check', (req, res) => {
    const { user_code, game_id } = req.body;
    if (!user_code || !game_id) {
        return res.json({ unlocked: false });
    }

    const row = db.prepare('SELECT 1 FROM user_unlocks WHERE user_code = ? AND game_id = ?').get(user_code, game_id);
    res.json({ unlocked: !!row });
});

// ==================== AI 代理 ====================

// 后端代理：测试 API 连接
app.post('/api/test', async (req, res) => {
    const { api_url, api_key, model } = req.body;
    if (!api_url || !api_key || !model) {
        return res.status(400).json({ error: '请填写完整的API信息' });
    }

    try {
        const response = await fetch(api_url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${api_key}`
            },
            body: JSON.stringify({
                model,
                messages: [{ role: 'user', content: '请回复ok' }],
                max_tokens: 10
            })
        });

        if (response.ok) {
            const data = await response.json();
            res.json({ success: true, data });
        } else {
            const err = await response.json().catch(() => ({}));
            res.status(response.status).json({ error: err.error?.message || `HTTP ${response.status}` });
        }
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 后端代理：获取模型列表
app.post('/api/models', async (req, res) => {
    const { api_url, api_key } = req.body;
    if (!api_url || !api_key) {
        return res.status(400).json({ error: '请填写API地址和Key' });
    }

    let modelsUrl = api_url.replace('/chat/completions', '/models');
    if (!modelsUrl.includes('/models')) {
        modelsUrl = api_url.replace(/\/?$/, '/models');
    }

    try {
        const response = await fetch(modelsUrl, {
            headers: { 'Authorization': `Bearer ${api_key}` }
        });
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 通用 AI 代理（非流式）
app.post('/api/chat', async (req, res) => {
    const { api_url, api_key, messages, model, temperature, max_tokens, stream } = req.body;

    // 使用请求中的 API 配置，或回退到环境变量
    const targetUrl = api_url || process.env.AI_API_URL;
    const targetKey = api_key || process.env.AI_API_KEY;
    const targetModel = model || process.env.AI_MODEL || 'gpt-4o';

    if (!targetUrl || !targetKey) {
        return res.status(400).json({ error: 'API 未配置' });
    }

    try {
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${targetKey}`
            },
            body: JSON.stringify({
                model: targetModel,
                messages,
                temperature: temperature || 0.85,
                max_tokens: max_tokens || 8192,
                stream: false
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            return res.status(response.status).json({ error: errText });
        }

        const data = await response.json();
        res.json(data);
    } catch (e) {
        console.error('[AI Chat Error]', e.message);
        res.status(500).json({ error: e.message });
    }
});

// 流式 AI 代理
app.post('/api/chat/stream', async (req, res) => {
    const { user_code, messages, model, temperature, max_tokens, ai_mode } = req.body;

    const targetUrl = process.env.AI_API_URL;
    const targetKey = process.env.AI_API_KEY;
    const targetModel = model || process.env.AI_MODEL || 'gpt-4o';

    if (!targetUrl || !targetKey) {
        return res.status(400).json({ error: 'API 未配置' });
    }

    // 扣费
    if (user_code) {
        const deductAmount = (ai_mode === 'premium') ? 3 : 1;
        const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
        if (!user || user.carrots < deductAmount) {
            return res.status(400).json({ error: '余额不足' });
        }
        db.prepare('UPDATE users SET carrots = carrots - ? WHERE user_code = ?').run(deductAmount, user_code);
    }

    try {
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${targetKey}`
            },
            body: JSON.stringify({
                model: targetModel,
                messages,
                temperature: temperature || 0.85,
                max_tokens: max_tokens || 8192,
                stream: true
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            return res.status(response.status).send(errText);
        }

        // 透传 SSE 流
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        const pump = async () => {
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    res.end();
                    break;
                }
                res.write(decoder.decode(value, { stream: true }));
            }
        };

        pump().catch(e => {
            console.error('[Stream Error]', e.message);
            res.end();
        });

        req.on('close', () => {
            reader.cancel().catch(() => {});
        });

    } catch (e) {
        console.error('[AI Stream Error]', e.message);
        res.status(500).json({ error: e.message });
    }
});

// 指定 proxy_id 的 AI 代理
app.post('/api/proxy_chat', async (req, res) => {
    const { user_code, proxy_id, messages, temperature, max_tokens, stream } = req.body;

    // 使用环境变量中的 API 配置
    const targetUrl = process.env.AI_API_URL;
    const targetKey = process.env.AI_API_KEY;
    const targetModel = process.env.AI_MODEL || 'gpt-4o';

    if (!targetUrl || !targetKey) {
        return res.status(400).json({ error: 'API 未配置' });
    }

    try {
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${targetKey}`
            },
            body: JSON.stringify({
                model: targetModel,
                messages,
                temperature: temperature || 0.85,
                max_tokens: max_tokens || 8192,
                stream: !!stream
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            return res.status(response.status).json({ error: errText });
        }

        if (stream) {
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            const pump = async () => {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) { res.end(); break; }
                    res.write(decoder.decode(value, { stream: true }));
                }
            };
            pump().catch(() => res.end());
            req.on('close', () => reader.cancel().catch(() => {}));
        } else {
            const data = await response.json();
            res.json(data);
        }
    } catch (e) {
        console.error('[Proxy Chat Error]', e.message);
        res.status(500).json({ error: e.message });
    }
});

// ==================== 游戏专用 AI（提示词在后端）====================

app.post('/api/game/chat', async (req, res) => {
    const {
        game_id, prompt_type, game_state, prompt_params,
        conversation_history, user_message, stream,
        user_code, api_url, api_key, model
    } = req.body;

    // 1. 查找提示词模块
    if (!game_id) {
        return res.status(400).json({ error: '缺少 game_id' });
    }
    const promptModule = getPromptModule(game_id);
    if (!promptModule) {
        return res.status(400).json({ error: `未知游戏: ${game_id}` });
    }

    // 2. 组装 messages
    let messages;
    try {
        messages = promptModule.buildMessages(
            prompt_type || 'default',
            game_state || {},
            prompt_params || {},
            conversation_history || [],
            user_message || ''
        );
    } catch (e) {
        console.error(`[Game Chat] buildMessages 失败 (${game_id}):`, e.message);
        return res.status(400).json({ error: '提示词构建失败: ' + e.message });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: '消息列表为空' });
    }

    // 3. 安全：过滤掉前端可能传入的 system 消息
    if (conversation_history && conversation_history.length > 0) {
        const filtered = conversation_history.filter(m => m.role !== 'system');
        // messages 已由 buildMessages 正确构建，无需再处理
    }

    // 4. 判断使用自定义 API 还是平台 API
    const isCustomAPI = !!(api_url && api_key);
    const targetUrl = isCustomAPI ? api_url : process.env.AI_API_URL;
    const targetKey = isCustomAPI ? api_key : process.env.AI_API_KEY;
    const targetModel = model || process.env.AI_MODEL || 'gpt-4o';

    if (!targetUrl || !targetKey) {
        return res.status(400).json({ error: 'API 未配置' });
    }

    // 5. 扣费（平台 API 用户）
    if (!isCustomAPI && user_code) {
        const aiMode = req.body.ai_mode || 'normal';
        const deductAmount = aiMode === 'premium' ? 3 : 1;
        const user = db.prepare('SELECT * FROM users WHERE user_code = ?').get(user_code);
        if (!user || user.carrots < deductAmount) {
            return res.status(400).json({ error: '余额不足' });
        }
        db.prepare('UPDATE users SET carrots = carrots - ? WHERE user_code = ?').run(deductAmount, user_code);
    }

    // 6. 获取 temperature / max_tokens（优先用前端传的，否则用模块默认）
    const temperature = req.body.temperature || promptModule.defaults?.temperature || 0.85;
    const max_tokens = req.body.max_tokens || promptModule.defaults?.max_tokens || 8192;

    // 7. 转发给 AI API
    try {
        const aiResponse = await fetch(targetUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${targetKey}`
            },
            body: JSON.stringify({
                model: targetModel,
                messages,
                temperature,
                max_tokens,
                stream: !!stream
            })
        });

        if (!aiResponse.ok) {
            const errText = await aiResponse.text();
            return res.status(aiResponse.status).send(errText);
        }

        if (stream) {
            // 透传 SSE 流
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');

            const reader = aiResponse.body.getReader();
            const decoder = new TextDecoder();

            const pump = async () => {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) { res.end(); break; }
                    res.write(decoder.decode(value, { stream: true }));
                }
            };
            pump().catch(e => {
                console.error('[Game Chat Stream Error]', e.message);
                res.end();
            });
            req.on('close', () => reader.cancel().catch(() => {}));
        } else {
            const data = await aiResponse.json();
            res.json(data);
        }
    } catch (e) {
        console.error('[Game Chat Error]', e.message);
        res.status(500).json({ error: e.message });
    }
});

// ==================== 云存档 ====================
app.post('/api/cloud-save', (req, res) => {
    const action = req.query.action;

    if (action === 'register') {
        const { name, pin } = req.body;
        if (!name || !pin) return res.json({ error: '请输入昵称和PIN码' });
        if (pin.length < 4) return res.json({ error: 'PIN码至少4位' });

        // 检查是否已注册
        const existing = db.prepare('SELECT name FROM cloud_saves WHERE name = ? LIMIT 1').get(name);
        if (existing) {
            // 验证 PIN
            const check = db.prepare('SELECT pin FROM cloud_saves WHERE name = ? LIMIT 1').get(name);
            if (check && check.pin !== pin) {
                return res.json({ error: '该昵称已被使用，PIN码不匹配' });
            }
        }

        return res.json({ success: true });
    }

    if (action === 'save') {
        const { name, pin, gameId, slot, data } = req.body;
        if (!name || !pin) return res.json({ error: '未登录' });

        // 验证 PIN（如果有已有记录）
        const existing = db.prepare('SELECT pin FROM cloud_saves WHERE name = ? LIMIT 1').get(name);
        if (existing && existing.pin !== pin) {
            return res.json({ error: 'PIN码错误' });
        }

        db.prepare(`
            INSERT OR REPLACE INTO cloud_saves (name, pin, game_id, slot, data, updated_at)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
        `).run(name, pin, gameId, slot, JSON.stringify(data));

        return res.json({ success: true });
    }

    return res.json({ error: '未知操作' });
});

app.get('/api/cloud-save', (req, res) => {
    const action = req.query.action;

    if (action === 'load') {
        const { name, pin, gameId, slot } = req.query;
        if (!name || !pin) return res.json({ error: '未登录' });

        const row = db.prepare('SELECT data, pin FROM cloud_saves WHERE name = ? AND game_id = ? AND slot = ?')
            .get(name, gameId, parseInt(slot));

        if (!row) return res.json({ error: '存档不存在' });
        if (row.pin !== pin) return res.json({ error: 'PIN码错误' });

        try {
            return res.json({ data: JSON.parse(row.data) });
        } catch {
            return res.json({ data: row.data });
        }
    }

    if (action === 'list') {
        const { name, pin, gameId } = req.query;
        if (!name || !pin) return res.json({ error: '未登录' });

        const rows = db.prepare('SELECT slot, updated_at, pin FROM cloud_saves WHERE name = ? AND game_id = ?')
            .all(name, gameId);

        // 验证 PIN
        if (rows.length > 0 && rows[0].pin !== pin) {
            return res.json({ error: 'PIN码错误' });
        }

        const saves = rows.map(r => ({ slot: r.slot, updated_at: r.updated_at }));
        return res.json({ saves });
    }

    return res.json({ error: '未知操作' });
});

// ==================== SPA 回退 ====================
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// ==================== 启动 ====================
app.listen(PORT, () => {
    console.log(`🪁 纸鸢物语服务已启动: http://localhost:${PORT}`);
});

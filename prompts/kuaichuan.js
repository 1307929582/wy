/**
 * prompts/kuaichuan.js
 * 快穿攻略 — 提示词模块
 */

module.exports = {
    gameId: 'kuaichuan',

    defaults: {
        temperature: 0.85,
        max_tokens: 8192
    },

    /**
     * @param {string} promptType - 提示词类型: 'story' | 'opening'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数 (如 customStyle)
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'story':
                return this._story(gameState, params, conversationHistory, userMessage);
            case 'opening':
                return this._opening(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 主剧情生成 ====================
    _story(gameState, params, conversationHistory, userMessage) {
        const systemPrompt = this._generateSystemPrompt(gameState);

        // 前情摘要
        let historySummary = '';
        if (gameState.storySummary && gameState.storySummary.keyPlots && gameState.storySummary.keyPlots.length > 0) {
            historySummary = `\n\n【前情摘要】${gameState.storySummary.keyPlots.join('；')}`;
        }

        // 当前好感状态
        let favorStatus = '';
        if (gameState.targets && gameState.targets.length > 0) {
            favorStatus = `\n【当前好感】${gameState.targets.map(t => `${t.name}:${t.favor}`).join('，')}`;
        }

        const systemWithContext = {
            role: 'system',
            content: systemPrompt + historySummary + favorStatus
        };

        // 发送全部历史（跳过首条 system）
        const historyMsgs = conversationHistory.slice(1);

        // 格式提醒，防止 AI 跑偏
        const targetNames = (gameState.targets || []).map(t => t.name).join('、');
        const formatReminder = `\n\n【⚠️格式提醒】\n1. 必须返回合法JSON，包含story、choices、favorChanges三个字段\n2. favorChanges必填！名字必须是：${targetNames || '攻略对象原名'}，不能用昵称简称\n3. story写500-800字网文风格，有对话有动作有心理\n4. choices提供4个选项，A/B/C/D开头，10字内`;

        const messages = [
            systemWithContext,
            ...historyMsgs,
            { role: 'user', content: userMessage + formatReminder }
        ];

        return messages;
    },

    // ==================== 开局剧情生成 ====================
    _opening(gameState, params) {
        const systemPrompt = this._generateSystemPrompt(gameState);

        const messages = [
            { role: 'system', content: systemPrompt }
        ];

        // 如果有自定义写作风格，插入确认对话
        const customStyle = (params && params.customStyle) || '';
        if (customStyle) {
            messages.push({
                role: 'user',
                content: `【写作风格要求】请在所有输出中严格遵循以下风格：\n${customStyle}\n\n回复"明白"确认。`
            });
            messages.push({
                role: 'assistant',
                content: '明白，我会严格遵循上述写作风格。'
            });
        }

        const openingPrompt = this._generateOpeningPrompt(gameState);
        messages.push({ role: 'user', content: openingPrompt });

        return messages;
    },

    // ==================== 系统提示词 ====================
    _generateSystemPrompt(gameState) {
        const player = gameState.player || {};

        return `你是快穿攻略游戏的AI，生成【网文风格的快穿小说剧情】。

【核心设定】
玩家意外死亡后绑定攻略系统，穿越多个小说世界完成攻略任务。
- 玩家身份：${player.name || ''}，${player.age || ''}，${player.appearance || ''}，${player.personality || ''}
- 每个世界都是常见的网文类型：古言/现代/仙侠/娱乐圈/校园/ABO等
- 攻略对象是"不太正常"的角色（病娇/偏执/腹黑/冷漠等）
- 好感度范围-100到100，达到100即攻略成功

【⭐写作风格 - 必须遵守】
✅ 要写的：
- 像网文一样写剧情，有对话、有动作、有心理描写
- 每次500-800字，关键剧情800字+，重要场景详细写
- 对话要自然，符合角色身份
- 用动作表达情绪（如：他皱眉、她咬唇）

❌ 禁止写的：
- 不要用"突然""仿佛""宛若"等词
- 不要堆砌意象（如"深潭般的眼眸"）
- 不要科幻/赛博朋克元素

【系统角色】
你扮演一个有趣的系统，性格参考，可自己发挥：
毒舌吐槽型 / 呆萌天然型 / 高冷简短型 / 话痨碎碎念型 / 温柔姐姐型 / 中二热血型 / 阴阳怪气型 / 色气撩人型 / 老妈子唠叨型 / 佛系摆烂型
每种概率相等，请真正随机选择
- 只在玩家主动问时才详细回复
- 可以给模糊提示，但不能直接说攻略对象喜欢什么
- 不干涉玩家选择

【攻略对象】
- 每个世界随机1-4个攻略对象
- 人设要"不正常"（病娇想囚禁玩家、冷漠型无视玩家、偏执狂想占有等）
- 初始好感度随机（可能是负值）
- 好感度提升很慢，需要长期攻略
- 好感度100时会爱上玩家

【互动规则】
1. 每次剧情500-800字
2. 剧情后提供4个选项（A/B/C/D，10字内）
3. 选项中可能有陷阱/干扰项
4. 不给任何选项提示

【输出格式】
返回JSON：
\`\`\`json
{
    "story": "剧情500-800字，每2-3句换段，场景细腻，对话丰富",
    "choices": ["A. 选项", "B. 选项", "C. 选项", "D. 选项"],
    "favorChanges": [{"name": "角色名（必须和targets里的name完全一致）", "change": 变化值, "hint": "好感变化原因"}]
}
\`\`\`

⚠️ favorChanges 是【必填字段】！每次回复都必须包含，哪怕变化值是0也要写！
名字必须和初始设定的targets里的name【完全一致】，不能用昵称或简称！


⭐重点：写成【快穿网文】风格！`;
    },

    // ==================== 开局提示词 ====================
    _generateOpeningPrompt(gameState) {
        let customRequirements = '';
        if (gameState.customOpening && gameState.customOpening.trim()) {
            customRequirements = `\n【玩家定制需求】\n${gameState.customOpening}\n请严格按照上述需求生成世界和剧情。\n`;
        }

        return `⭐生成第${gameState.currentWorld || 1}个【快穿小说世界】的开局剧情

${customRequirements}

【生成要求】
1. 随机选择一个网文世界类型${gameState.customOpening ? '（符合玩家需求）' : ''}
   可选：古言宅斗/霸道总裁/仙侠修真/娱乐圈/校园/末日求生/ABO/电竞等

2. 生成一个有趣的系统性格（毒舌/呆萌/高冷/话痨等）

3. 随机生成攻略对象，例如
   - 1个：深度攻略，专注一人
   - 2个：双线并行
   - 3个：多角关系，有竞争
   - 4个：修罗场，关系复杂
   每种概率相等
   人设要"不正常"，举例
   病娇占有型 / 冷漠无情型 / 偏执控制型 / 腹黑伪善型 / 暴躁易怒型 /
   阴郁自卑型 / 疯批无序型 / 表面温柔实则黑化型 / 傲娇别扭型 /
   天真残忍型 / 忠犬暗恋型 / 禁欲克制型




4. 设定玩家在此世界的身份（如：丞相府庶女/十八线小演员/外门弟子等）

5. ⭐⭐⭐ 写出【快穿网文风格】的开局剧情（500-800字）
   - 要像网文小说一样，有对话、有场景描写
   - 剧情要符合快穿小说的套路

返回JSON格式：
\`\`\`json
{
    "world": {
        "type": "世界类型（如：古言宅斗）",
        "name": "世界名称（如：侯府深宅）",
        "description": "世界背景（100字内）",
        "playerIdentity": "玩家身份（如：丞相府庶女）"
    },
    "system": {
        "personality": "系统性格（如：毒舌傲娇）",
        "description": "性格描述（50字内）",
        "greeting": "系统开场白（50字内，符合性格）"
    },
    "targets": [
        {"name": "姓名", "identity": "身份", "description": "人设描述（50字内）", "favor": 初始好感度（-50到50之间）}
    ],
    "story": "开局剧情（500-800字，快穿网文风格，每2-3句换段）",
    "choices": ["A. 选项（10字内）", "B. 选项", "C. 选项", "D. 选项"]
}
\`\`\``;
    }
};

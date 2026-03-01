/**
 * prompts/quiz.js
 * 相性100问 — 提示词模块
 */

module.exports = {
    gameId: 'quiz',

    defaults: {
        temperature: 0.85,
        max_tokens: 4000
    },

    /**
     * @param {string} promptType - 提示词类型
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'fill_info':
                return this._fillInfo(gameState);
            case 'generate_questions':
                return this._generateQuestions(params);
            case 'ai_reply':
                return this._aiReply(gameState, params, conversationHistory);
            case 'watch_batch':
                return this._watchBatch(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // 补充角色信息
    _fillInfo(gameState) {
        const info = gameState;
        return [{
            role: 'user',
            content: `请帮我补充以下角色扮演信息（JSON格式）：
已有信息：
- 我的名字：${info.myName || '未填'}
- 对方名字：${info.partnerName || '未填'}
- 关系：${info.relation || '未填'}
- 我的性格：${info.myPersonality || '未填'}
- 对方性格：${info.partnerPersonality || '未填'}

请补充未填的字段，返回JSON：
{"myName":"", "partnerName":"", "relation":"", "myPersonality":"", "partnerPersonality":""}
只输出JSON，不要解释。`
        }];
    },

    // AI 生成题目
    _generateQuestions(params) {
        const theme = params.theme || '默认';
        return [{
            role: 'user',
            content: `生成100道"${theme}"主题的相性问答题。

要求：
- 每题15-30字
- 有趣、能引发思考
- 直接输出JSON数组格式

输出格式示例：
["问题1", "问题2", "问题3"]

现在生成100道关于"${theme}"的问题：`
        }];
    },

    // 互动模式 — AI 回复单题
    _aiReply(gameState, params, conversationHistory) {
        const s = gameState; // gameSettings
        const customStyle = params.customStyle || '';
        const styleHint = customStyle ? `\n风格要求：${customStyle}` : '';

        const messages = [{
            role: 'system',
            content: `你是"${s.partnerName}"，正在和"${s.myName}"玩相性100问。

【你】${s.partnerName}${s.partnerGender ? '，' + s.partnerGender : ''}${s.partnerPersonality ? '，性格' + s.partnerPersonality : ''}
【对方】${s.myName}${s.myGender ? '，' + s.myGender : ''}${s.myPersonality ? '，性格' + s.myPersonality : ''}
【关系】${s.relation || '恋人'}
${s.background ? '【背景】' + s.background : ''}

⚠️ 回复要求：
- 符合人设
- 像真人微信聊天一样回复，不要写作文
- 可以用语气词（哈哈、emmm、啊啊啊、呜呜）
- 可以用颜文字或emoji，但别太多
- 先对TA的回答反应几句，再自然地说你的答案
- 别说"作为xxx"、"我认为"这种AI味的话
- 别用分号，别列举，别总结
- 2-5句话就够了，最多100字
- 用JSON格式返回：{"reply":"你的回复"}
- 只输出JSON${styleHint}`
        }];

        // 历史问答作为上下文
        const recentAnswers = params.recentAnswers || [];
        for (const qa of recentAnswers) {
            messages.push({
                role: 'user',
                content: `❓ ${qa.question}\n💬 ${s.myName}：${qa.myAnswer}`
            });
            messages.push({
                role: 'assistant',
                content: JSON.stringify({ reply: qa.aiAnswer })
            });
        }

        // 当前问题
        messages.push({
            role: 'user',
            content: `第${params.questionIndex + 1}题：${params.question}\n${s.myName}的回答：${params.playerAnswer}`
        });

        return messages;
    },

    // 观战模式 — 批量生成
    _watchBatch(gameState, params) {
        const s = gameState;
        const customStyle = params.customStyle || '';
        const styleHint = customStyle ? `\n风格要求：${customStyle}` : '';

        let historyText = '';
        const recentAnswers = params.recentAnswers || [];
        if (recentAnswers.length > 0) {
            const startIdx = params.totalAnswered - recentAnswers.length;
            historyText = '\n\n【之前的问答】\n' + recentAnswers.map((qa, i) =>
                `Q${startIdx + i + 1}: ${qa.question}\n${s.myName}: ${qa.myAnswer}\n${s.partnerName}: ${qa.aiAnswer}`
            ).join('\n\n');
        }

        const questionsText = (params.questions || []).map((q, i) =>
            `Q${params.startIndex + i + 1}: ${q}`
        ).join('\n');

        return [{
            role: 'user',
            content: `你在模拟两个人玩"相性100问"的对话。

【角色】
• ${s.myName}：${s.myGender || ''}${s.myPersonality || '温柔可爱'}
• ${s.partnerName}：${s.partnerGender || ''}${s.partnerPersonality || '体贴温柔'}
• 关系：${s.relation || '恋人'}
${s.background ? `• 背景：${s.background}` : ''}
${historyText}

【本轮问题】
${questionsText}

为每个问题生成双方回答，JSON数组：
[{"q":"问题原文","a1":"${s.myName}的回答(30-60字)","a2":"${s.partnerName}的回答(30-60字)"}]

【重要】不要重复之前说过的内容、观点或例子！要有新意！${styleHint}
直接输出JSON：`
        }];
    }
};

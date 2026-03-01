/**
 * prompts/qizi.js
 * 妻子的浪漫旅行 — 提示词模块
 */

module.exports = {
    gameId: 'qizi',

    defaults: {
        temperature: 0.9,
        max_tokens: 4096
    },

    /**
     * @param {string} promptType - 提示词类型: 'start' | 'action' | 'continue' | 'skip' | 'chat' | 'story'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数 { action, customData, destination, message }
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'start':
                return this._buildStartMessages(gameState, params, conversationHistory);
            case 'action':
                return this._buildActionMessages(gameState, params, conversationHistory);
            case 'continue':
                return this._buildContinueMessages(gameState, conversationHistory);
            case 'skip':
                return this._buildSkipMessages(gameState, conversationHistory);
            case 'chat':
                return this._buildChatMessages(gameState, params);
            case 'story':
                return this._buildStoryMessages(gameState, conversationHistory, userMessage);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== start: 开局生成 ====================
    _buildStartMessages(gameState, params, conversationHistory) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const startPrompt = this._buildStartPrompt(params.customData, params.destination);

        const messages = [
            { role: 'system', content: systemPrompt },
            ...(conversationHistory || []).filter(m => m.role !== 'system'),
            { role: 'user', content: startPrompt }
        ];

        return messages;
    },

    // ==================== action: 玩家行动 ====================
    _buildActionMessages(gameState, params, conversationHistory) {
        const actionPrompt = this._buildActionPrompt(gameState, params.action);
        return this._buildStoryMessages(gameState, conversationHistory, actionPrompt);
    },

    // ==================== continue: 继续剧情 ====================
    _buildContinueMessages(gameState, conversationHistory) {
        const continuePrompt = this._buildContinuePrompt();
        return this._buildStoryMessages(gameState, conversationHistory, continuePrompt);
    },

    // ==================== skip: 快进到晚上 ====================
    _buildSkipMessages(gameState, conversationHistory) {
        const skipPrompt = this._buildSkipPrompt();
        return this._buildStoryMessages(gameState, conversationHistory, skipPrompt);
    },

    // ==================== chat: 和老公聊天 ====================
    _buildChatMessages(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const chatPrompt = this._buildChatPrompt(gameState, params.message);

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: chatPrompt }
        ];
    },

    // ==================== story: 通用剧情交互 ====================
    _buildStoryMessages(gameState, conversationHistory, userMessage) {
        if (!conversationHistory || conversationHistory.length === 0) {
            const systemPrompt = this._getSystemPrompt(gameState);
            return [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userMessage }
            ];
        }

        const systemMsg = conversationHistory[0];

        // 压缩历史：保留最近12条 + 摘要
        let recentMsgs = conversationHistory.slice(1);
        let summaryText = '';

        if (conversationHistory.length > 13) {
            recentMsgs = conversationHistory.slice(-12);

            if (gameState.storySummary && gameState.storySummary.keyPlots && gameState.storySummary.keyPlots.length > 0) {
                summaryText = `\n\n【前情摘要】${gameState.storySummary.keyPlots.join('；')}`;
            }
        }

        const systemWithSummary = {
            role: 'system',
            content: systemMsg.content + summaryText
        };

        const messages = [systemWithSummary, ...recentMsgs];
        if (userMessage) messages.push({ role: 'user', content: userMessage });

        return messages;
    },

    // ==================== 系统提示词 ====================
    _getSystemPrompt(gameState) {
        // 构建角色档案
        let characterProfiles = '';

        // 玩家信息
        if (gameState.myData && gameState.myData.name) {
            characterProfiles += `【玩家（你）】
姓名：${gameState.myData.name}
年龄：${gameState.myData.age}岁
职业：${gameState.myData.job}
性格：${gameState.myData.personality}
`;
        }

        // 玩家老公
        if (gameState.hubbyData && gameState.hubbyData.name) {
            characterProfiles += `
【玩家的老公】
姓名：${gameState.hubbyData.name}
年龄：${gameState.hubbyData.age}岁
职业：${gameState.hubbyData.job}
性格：${gameState.hubbyData.personality}
对妻子的方式：${gameState.hubbyData.loveStyle || '宠溺型'}
`;
        }

        // 妻子团成员
        if (gameState.wivesData && gameState.wivesData.length > 0) {
            characterProfiles += `
【妻子团成员】`;
            gameState.wivesData.forEach((wife, i) => {
                characterProfiles += `
${i + 1}. ${wife.name}（${wife.age}岁，${wife.job}）
   性格类型：${wife.personality}
   老公：${wife.husbandName}（${wife.husbandJob}，${wife.husbandPersonality}）
   夫妻相处模式：${wife.coupleStyle}
`;
            });
        }

        // 主持人
        if (gameState.hostData && gameState.hostData.name) {
            characterProfiles += `
【主持人】${gameState.hostData.name}，风格：${gameState.hostData.style || '幽默风趣'}
`;
        }

        return `你是综艺节目《妻子的浪漫旅行》的AI导演。玩家扮演一位明星妻子，和3位妻子团成员一起旅行，而4位老公在演播室观看她们的VCR。

【核心设定】
- 4位妻子结伴旅行，4位老公在演播室看VCR并讨论
- 有主持人引导老公们讨论
- 节目录制7天
- 目的地：${gameState.destination || '浪漫旅行地'}

【当前状态】
第${gameState.day}天 | 地点：${gameState.location || '旅途中'}
玩家数值：爱情${gameState.loveValue} 心情${gameState.moodValue} 友情${gameState.friendValue}
老公焦虑值：${gameState.hubbyAnxiety}（越高越想念老婆）

【角色档案】
${characterProfiles || '（角色信息将在开局生成）'}

【写作规则】
1. 用"你"描写玩家，不用"她"
2. 动作驱动：用具体动作推进剧情，情绪通过动作/停顿/语气表达
   - 错误：她很伤心
   - 正确：她低下头，手指攥紧袖口，指节泛白
3. 对话配动作：说话时要有小动作，不能干巴巴对话
4. 五感细节：多写看到、听到、闻到、触到的具体感受
5. 环境烘托：用环境细节烘托氛围
6. 每段300-400字，每2-3句换段

【禁用词汇】
绝对禁止使用：突然、一丝、不易察觉、仿佛、像...一样、深潭、虔诚、灭顶、骨血、四肢百骸

【禁止事项】
- 不要复述玩家选择
- 不要大段描写演播室场景
- 不要用抽象形容词直接描写情绪

${gameState.customStyle ? `\n【额外写作风格】${gameState.customStyle}` : ''}`;
    },

    // ==================== 开局 Prompt ====================
    _buildStartPrompt(customData, destination) {
        const destText = {
            'random': '随机选择一个浪漫目的地',
            'beach': '海岛度假（三亚/普吉岛/马尔代夫）',
            'snow': '雪山温泉（北海道/长白山）',
            'europe': '欧洲小镇（瑞士/法国/意大利）',
            'city': '浪漫都市（巴黎/东京/首尔）'
        };

        let prompt = `【开始游戏】第1天，出发日

请生成完整的游戏开局数据，返回JSON格式（用\`\`\`json包裹）：

\`\`\`json
{
    "characters": {
        "player": {
            "name": "${customData && customData.myName ? customData.myName : '随机生成一个好听的中文名'}",
            "age": ${customData && customData.myAge ? customData.myAge : '随机25-38'},
            "job": "${customData && customData.myJob ? customData.myJob : '随机生成职业（演员/歌手/主持人/模特等）'}",
            "personality": "${customData && customData.myPersonality ? customData.myPersonality : '随机生成性格特点'}"
        },
        "husband": {
            "name": "${customData && customData.hubbyName ? customData.hubbyName : '随机生成'}",
            "age": ${customData && customData.hubbyAge ? customData.hubbyAge : '随机28-45'},
            "job": "${customData && customData.hubbyJob ? customData.hubbyJob : '随机生成职业'}",
            "personality": "${customData && customData.hubbyPersonality ? customData.hubbyPersonality : '随机生成性格'}",
            "loveStyle": "对妻子的相处方式，如：宠溺型/理性型/闷骚型/霸道型"
        },
        "wives": [
            {
                "name": "妻子团成员1姓名",
                "age": "年龄",
                "job": "职业",
                "personality": "性格类型（知心大姐型/毒舌型/恋爱脑型等）",
                "husbandName": "她老公的名字",
                "husbandJob": "她老公的职业",
                "husbandPersonality": "她老公的性格",
                "coupleStyle": "夫妻相处模式（甜蜜恩爱/相敬如宾/吵吵闹闹等）"
            },
            {
                "name": "妻子团成员2姓名",
                "age": "年龄",
                "job": "职业",
                "personality": "性格类型（与成员1不同）",
                "husbandName": "她老公的名字",
                "husbandJob": "她老公的职业",
                "husbandPersonality": "她老公的性格",
                "coupleStyle": "夫妻相处模式（与成员1不同）"
            },
            {
                "name": "妻子团成员3姓名",
                "age": "年龄",
                "job": "职业",
                "personality": "性格类型（与前两位都不同）",
                "husbandName": "她老公的名字",
                "husbandJob": "她老公的职业",
                "husbandPersonality": "她老公的性格",
                "coupleStyle": "夫妻相处模式"
            }
        ],

    },
    "destination": "${destText[destination] || destText['random']}的具体地点名称",
    "scene": "第1天出发日的剧情描写（300-500字），妻子团在机场/高铁站集合出发，姐妹们见面寒暄聊天。用'你'来描写玩家视角，只写妻子们的场景，不要写演播室和老公们的反应",


    "choices": [
        {"id": "A", "text": "选项1描述"},
        {"id": "B", "text": "选项2描述"},
        {"id": "C", "text": "选项3描述"}
    ],
    "statsChange": {"love": 0, "mood": 0, "friend": 0},
    "timeSlot": "morning",
    "location": "具体地点名称"
}
\`\`\`

${customData && customData.marriageStatus === 'sweet' ? '【婚姻状态】甜蜜恩爱' : customData && customData.marriageStatus === 'conflict' ? '【婚姻状态】最近有点小矛盾' : customData && customData.marriageStatus === 'normal' ? '【婚姻状态】平淡幸福' : ''}
${customData && customData.hubbyWish ? `【玩家期望的老公类型】${customData.hubbyWish}` : ''}
${customData && customData.extraPrompt ? `【额外要求】${customData.extraPrompt}` : ''}

注意：
1. 妻子团3人的性格类型和夫妻相处模式必须各不相同，形成对比
2. 4位老公在演播室的反应要体现各自性格
3. 场景描写要有画面感，对话自然有语气词
4. 只返回JSON，不要其他内容`;

        return prompt;
    },

    // ==================== 行动 Prompt ====================
    _buildActionPrompt(gameState, action) {
        const timeSlotText = {
            'morning': '上午',
            'afternoon': '下午',
            'evening': '傍晚',
            'night': '晚上'
        };

        // 根据刷新模式决定是否要求生成演播室和热议
        const isTogether = gameState.refreshMode === 'together';

        let jsonTemplate = `{
    "scene": "剧情内容（300-500字，对话和内心想法融入其中，每2-3句换段）",
    "choices": ["A. 选项（15字内）", "B. 选项（15字内）", "C. 选项（15字内）"],
    "statsChange": {"love": 0, "mood": 0, "friend": 0},
    "newLocation": "如果地点变化填新地点，否则不填"`;

        if (isTogether) {
            jsonTemplate += `,
    "studio": {
        "hostLine": "主持人点评这段VCR",
        "reactions": [
            {"name": "${gameState.hubbyData && gameState.hubbyData.name ? gameState.hubbyData.name : '老公'}", "wife": "${gameState.myData && gameState.myData.name ? gameState.myData.name : '老婆'}", "isMine": true, "content": "反应（动作用括号）"},
            {"name": "老公2", "wife": "妻子2", "isMine": false, "content": "反应"},
            {"name": "老公3", "wife": "妻子3", "isMine": false, "content": "反应"}
        ]
    },
    "trending": {
        "weibo": [{"user": "网友", "content": "评论", "comments": ["热评"]}],
        "xiaohongshu": [{"user": "博主", "content": "内容"}],
        "douban": [{"title": "帖子", "content": "内容"}],
        "douyin": [{"user": "用户", "content": "评论"}]
    }`;
        }

        jsonTemplate += `
}`;

        return `【玩家行动】${action}

【当前状态】
第${gameState.day}天 ${timeSlotText[gameState.timeSlot]} | 地点：${gameState.location}
数值：爱情${gameState.loveValue} 心情${gameState.moodValue} 友情${gameState.friendValue}

请根据玩家行动推进剧情，返回JSON格式（用\`\`\`json包裹）：

\`\`\`json
${jsonTemplate}
\`\`\`

注意：
1. 用"你"描写玩家，不要用"她"
2. 选项简短
3. 只返回JSON，不要其他内容`;
    },

    // ==================== 继续 Prompt ====================
    _buildContinuePrompt() {
        return `【继续生成】
请继续刚才的剧情，从上次中断的地方接着写。

返回JSON格式（用\`\`\`json包裹）：
\`\`\`json
{
    "scene": "继续的剧情内容（200-300字）",
    "innerThought": "玩家内心独白",
    "dialogues": [],
    "choices": [
        {"id": "A", "text": "选项1"},
        {"id": "B", "text": "选项2"},
        {"id": "C", "text": "选项3"}
    ],
    "statsChange": {"love": 0, "mood": 0, "friend": 0}
}
\`\`\``;
    },

    // ==================== 快进 Prompt ====================
    _buildSkipPrompt() {
        return `【快进到今晚】

请生成：
1. 简短总结今天剩余时间发生的事（50-100字）
2. 切换到晚上场景，描写妻子团夜聊/聚会的场景（200-300字）

返回JSON格式（用\`\`\`json包裹）：
\`\`\`json
{
    "scene": "快进总结 + 晚上场景描写",
    "innerThought": "玩家此刻的心情",
    "dialogues": [],
    "studio": {
        "hostLine": "主持人点评",
        "reactions": [
            {"name": "老公名", "wife": "妻子名", "isMine": true, "content": "反应"}
        ]
    },
    "choices": [
        {"id": "A", "text": "选项1"},
        {"id": "B", "text": "选项2"},
        {"id": "C", "text": "选项3"}
    ],
    "statsChange": {"love": 0, "mood": 0, "friend": 0},
    "nextTimeSlot": "night"
}
\`\`\``;
    },

    // ==================== 聊天 Prompt ====================
    _buildChatPrompt(gameState, message) {
        return `【和老公聊天】

玩家给老公发消息：${message}

老公信息：姓名${gameState.hubbyData && gameState.hubbyData.name ? gameState.hubbyData.name : '老公'} 性格${gameState.hubbyData && gameState.hubbyData.personality ? gameState.hubbyData.personality : '未知'}
当前焦虑值：${gameState.hubbyAnxiety}（越高越想念老婆）

请生成老公的回复（1-3条消息），符合性格，自然有感情。
回复格式JSON：{"replies": ["回复1", "回复2"], "loveChange": 2}
`;
    }
};

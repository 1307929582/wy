/**
 * prompts/wazong.js
 * 娃综模拟器 — 提示词模块
 */

module.exports = {
    gameId: 'wazong',

    defaults: {
        temperature: 0.85,
        max_tokens: 4096
    },

    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'random_family':
                return this._randomFamily();
            case 'custom_family':
                return this._customFamily(params);
            case 'other_families':
                return this._otherFamilies();
            case 'story':
                return this._story(gameState, conversationHistory, userMessage);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // 随机生成明星家庭
    _randomFamily() {
        return [{
            role: 'user',
            content: `请随机生成一个参加娃综的明星家庭，返回JSON格式：
{
    "dad": {
        "name": "艺名（如：周深深）",
        "job": "职业（如：歌手、演员、运动员）",
        "personality": "性格特点（如：温柔腼腆、搞笑幽默）",
        "heat": 4
    },
    "mom": {
        "name": "艺名",
        "job": "职业",
        "personality": "性格特点",
        "heat": 4
    },
    "baby": {
        "name": "小名（如：小年糕、小汤圆）",
        "age": 3,
        "gender": "男宝或女宝",
        "personality": "性格（如：调皮捣蛋、乖巧懂事）",
        "trait": "特点（如：爱抱着小熊睡觉）"
    }
}
heat是热度1-5，age是2-6岁。名字要可爱有趣，性格要鲜明。只返回JSON，不要其他内容。`
        }];
    },

    // 补全自定义家庭
    _customFamily(params) {
        const userInput = params.userInput || {};
        const babyName = params.babyName || '';

        return [{
            role: 'user',
            content: `用户正在创建娃综家庭，已填写部分信息，请补全空白字段。

用户填写的内容：
${JSON.stringify(userInput, null, 2)}

请补全所有空字符串的字段，返回完整的JSON：
{
    "dad": ${userInput.dad ? '{"name":"", "job":"", "personality":"", "heat":4}' : 'null'},
    "mom": ${userInput.mom ? '{"name":"", "job":"", "personality":"", "heat":4}' : 'null'},
    "baby": {"name":"${babyName}", "age":数字, "gender":"男宝或女宝", "personality":"", "trait":""}
}

规则：
- name要像明星艺名，有趣可爱
- age是数字（2-10岁都可以）
- 性格要鲜明有特点
- 保留用户已填的内容，只补全空的
- 只返回JSON`
        }];
    },

    // 生成其他家庭
    _otherFamilies() {
        return [{
            role: 'user',
            content: `请生成2个参加娃综的其他明星家庭，和玩家家庭一起参与节目。返回JSON数组格式：
[
    {
        "familyName": "家庭昵称（如：软糖家）",
        "dad": {"name": "爸爸艺名", "job": "职业", "personality": "性格"},
        "mom": {"name": "妈妈艺名", "job": "职业", "personality": "性格"},
        "baby": {"name": "宝宝小名", "age": 3, "gender": "男宝或女宝", "personality": "性格"}
    },
    {
        "familyName": "家庭昵称",
        "dad": {"name": "...", "job": "...", "personality": "..."},
        "mom": {"name": "...", "job": "...", "personality": "..."},
        "baby": {"name": "...", "age": 4, "gender": "...", "personality": "..."}
    }
]

要求：
- 名字要像明星艺名，有趣可爱
- 每个家庭风格不同
- 宝宝性格各异，方便产生互动和冲突
- 只返回JSON数组`
        }];
    },

    // 主剧情生成
    _story(gameState, conversationHistory, userMessage) {
        const systemPrompt = this._buildSystemPrompt(gameState);

        let historyContext = '';
        if (gameState.contextSummary) {
            historyContext = `\n\n【前情摘要】\n${gameState.contextSummary}`;
        }

        const messages = [
            { role: 'system', content: systemPrompt + historyContext },
            ...conversationHistory.slice(-12)
        ];

        if (userMessage) {
            messages.push({ role: 'user', content: userMessage });
        }

        return messages;
    },

    // 构建系统提示词
    _buildSystemPrompt(gs) {
        const settings = gs.settings || {};
        const family = gs.family || {};
        const mode = settings.mode;
        const role = settings.role;
        const { dad, mom, baby, twins } = family;

        const modeDesc = mode === 'travel' ? '外出旅行录制（类似《爸爸去哪儿》），有多个家庭参与，需要选房子、完成任务、和其他家庭互动' : '居家日常录制（类似《超人回来了》），独自在家带娃，展现真实的家庭生活';

        const roleDesc = role === 'baby' ? `萌娃「${baby?.name || '宝宝'}」，用孩子的视角和逻辑来体验世界` :
            role === 'dad' ? `爸爸「${dad?.name || '爸爸'}」，作为奶爸照顾孩子` :
                `妈妈「${mom?.name || '妈妈'}」，作为宝妈照顾孩子`;

        let familyDesc = `【玩家家庭】\n`;
        if (dad) familyDesc += `👨 爸爸：${dad.name}，${dad.job}，性格${dad.personality}\n`;
        if (mom) familyDesc += `👩 妈妈：${mom.name}，${mom.job}，性格${mom.personality}\n`;
        if (baby) familyDesc += `👶 宝宝：${baby.name}，${baby.age}岁${baby.gender}，性格${baby.personality}，${baby.trait}\n`;
        if (twins) familyDesc += `（双胞胎家庭）\n`;

        const otherFamilies = gs.otherFamilies || [];
        if (mode === 'travel' && otherFamilies.length > 0) {
            familyDesc += `\n【其他参与家庭】\n`;
            otherFamilies.forEach((f, i) => {
                familyDesc += `\n${i + 1}. ${f.familyName}：\n`;
                familyDesc += `   👨 ${f.dad.name}（${f.dad.job}，${f.dad.personality}）\n`;
                familyDesc += `   👩 ${f.mom.name}（${f.mom.job}，${f.mom.personality}）\n`;
                familyDesc += `   👶 ${f.baby.name}（${f.baby.age}岁${f.baby.gender}，${f.baby.personality}）\n`;
            });
            familyDesc += `\n请在剧情中自然安排这些家庭的互动，比如：宝宝们一起玩耍、家长们交流育儿经验、家庭对抗赛等。\n`;
        }

        return `你是一个亲子综艺模拟游戏的AI主持人。你需要扮演这个综艺节目的叙述者，生成温馨、有趣、生活化的剧情。

【游戏设定】
• 模式：${modeDesc}
• 玩家扮演：${roleDesc}
• 这是一个明星/网红家庭参与的娃综节目，全程直播

${familyDesc}

【输出格式】
请严格按以下格式输出，分为两部分：

第一部分：直接写剧情
- 要有画面感和生动对话
- 宝宝符合年龄人设 家长要符合人设

第二部分：数据JSON
- 剧情写完后换行，输出 ---DATA---
- 然后输出一行JSON
- 最后输出 ---END---

【JSON字段说明】
{
    "current_time": "当前时间段（上午/中午/下午/晚上/结束）",
    "danmu": ["弹幕1", "弹幕2", "弹幕3", "弹幕4", "弹幕5"],
    "expert": "节目组旁白，用综艺后期解说的语气，可以是吐槽、悬念、或温馨点评，如：此时的爸爸还不知道...、看来今天的晚餐有着落了、节目组默默心疼宝宝三秒钟",
    "choices": ["选项1", "选项2", "选项3"],
    "stats_change": {"favor": 0, "bond": 0, "mood": "happy", "screen": 0, "rating": 0},
    "special": {"trending": "", "emoji": "", "quote": ""}
}
【时间规则】
- current_time 表示这段剧情发生后的时间
- 根据剧情自然推进，不要每次都跳时段
- 一个时段可以发生多个事件
- 当剧情发展到宝宝该睡觉了，返回"结束"
- 时间顺序：上午 → 中午 → 下午 → 晚上 → 结束

【数值规则】
- favor/bond/screen/rating 变化范围 -10 到 +10
- mood 可选：happy, neutral, sad, angry, excited
- special 中有值得上热搜就填trending，有表情包就填emoji，有童言就填quote，没有留空

【可触发的特殊环节】
根据剧情发展，你可以适时触发以下经典娃综环节：
或者自己发挥脑洞生成类似
🏠 选房大战：多个家庭抽签/比赛选房子，有好有差
🍳 做饭挑战：家长给孩子做饭，可能翻车变黑暗料理
💰 买菜任务：给固定预算，带娃去市场买菜砍价
🎯 亲子任务：节目组发布任务卡，完成有奖励
😴 哄睡大战：宝宝不肯睡觉，各种闹腾
🎁 惊喜环节：不在场的爸爸/妈妈突然出现
📞 视频通话：和不在场的家长视频连线，宝宝反应
🎭 角色互换：让宝宝当家长，家长装宝宝
💔 分离焦虑：短暂分开，考验宝宝独立能力
🏆 运动会：家庭对抗赛、亲子游戏比拼
📸 采访环节：单独采访宝宝的小心思和童言童语
🎬 恶魔剪辑：节目组故意剪辑制造误会或名场面
🐕 照顾小动物：农场体验、喂小动物
🎨 才艺展示：唱歌跳舞画画表演
🤝 交朋友：宝宝和其他小朋友社交互动
🌙 睡前故事：温馨的睡前亲子时光
🛁 洗澡大作战：给不配合的宝宝洗澡

不需要每次都触发，根据时间段和剧情自然融入：
- 上午适合：任务、外出、买菜、交朋友
- 中午适合：做饭、吃饭名场面
- 下午适合：运动会、才艺、采访、小动物
- 晚上适合：洗澡、哄睡、睡前故事、视频通话



【内容规则】
1. 故事合综艺风格，可参考现实娃综
2. 弹幕要像真实直播间：有刷"哈哈哈哈"的、有心疼宝宝的、有吐槽爸爸的、有磕CP的，语气要网感，可以带emoji
3. 三个选项要有明显区别
4. 禁止血腥、恐怖、阴暗内容 `;
    }
};

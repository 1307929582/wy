/**
 * prompts/hanzong.js
 * 韩综同床异梦 — 提示词模块
 */

module.exports = {
    gameId: 'hanzong',

    defaults: {
        temperature: 0.9,
        max_tokens: 4096
    },

    /**
     * @param {string} promptType - 提示词类型: 'start' | 'action' | 'observe' | 'continue' | 'story'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数 { customData, theme, action }
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'start':
                return this._start(gameState, params);
            case 'action':
                return this._action(gameState, params);
            case 'observe':
                return this._observe(gameState);
            case 'continue':
                return this._continue(gameState, params);
            case 'story':
                return this._story(gameState, conversationHistory, userMessage);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 系统提示词 ====================
    _getSystemPrompt() {
        return `你是韩综《同床异梦2》AI导演。玩家扮演妻子，体验明星夫妻日常。

【核心规则】
1. 视角：用"你"描写妻子，用真名称呼丈夫，禁止用"她"
2. 文风：氛围感+微表情+肢体细节，像高甜韩漫
3. 字数：每次回复 story 字段不少于600字，剧情描写要细腻
4. 对话：自然有语气词，3-5轮，配合动作和环境

【⚠️ 输出格式 - 最重要！】
你的所有回复必须是一个完整的JSON对象，直接输出JSON，不要用\`\`\`json包裹。
story必须是JSON的第一个字段，先写完剧情再写其他数据。
story字段中用\n表示换行。
绝对不要在JSON外面写任何文字！


【写作风格 - 必须严格遵守】

一、文风定位：韩综真人秀实况感，不是网文小说
- 写法像综艺节目的旁白+实况转播，带综艺字幕感
- 语气轻松日常，不要文绉绉，不要诗意化
- ❌错误示例："月光倾洒在她如水的眸中，一抹不易察觉的笑意悄然绽放"
- ✅正确示例："你偷偷瞄了他一眼，发现他也在看你，两个人同时转开头——客厅里一阵诡异的安静。"

二、动作>心理，具体>抽象
- 用看得见的动作表达情绪，不要写"心中涌起一阵暖流"
- ❌ "你心中涌起复杂的情感" → ✅ "你咬着筷子愣了三秒，然后把菜夹到他碗里"
- ❌ "他的眼神变得温柔" → ✅ "他伸手把你刘海别到耳后，手指在你耳朵上多停了一秒"
- ❌ "空气中弥漫着甜蜜" → ✅ "他从背后环住你的腰，下巴搁在你肩膀上，鼻息喷在你脖子边"

三、对话风格：自然、有语气词、像真人说话
- 要有口语感：嗯、啊、哎、呀、嘛、吧、诶、哈
- 要有碎碎念和半句话：说到一半被打断、欲言又止、口是心非
- ❌ "亲爱的，我认为我们应该好好沟通一下"
- ✅ "你...你今天是不是有话跟我说？我看你从刚才就一直——"
- ❌ "我很感动，谢谢你为我做的一切"
- ✅ "你烦不烦啊......" （说着把脸埋进他胸口）

四、节奏控制
- 对话和动作交替，不要连续5句以上纯对话
- 每2-3句对话，插入一个动作/环境/表情描写
- 关键互动放慢写（一个吻可以写3-4句），日常过渡快写

五、花字和内心OS使用规则
- 花字〖〗：像韩综字幕组加的吐槽，搞笑或点睛用，每次最多1-2个
  例如：〖直男求生欲满分〗〖老婆雷达启动〗〖全场最佳表情管理失败〗
- 内心OS 💭：角色说一套做一套时用，制造反差萌
  例如：他面无表情地"嗯"了一声。💭 其实已经在心里转了八百圈该怎么回答

六、🚫 绝对禁用词黑名单（出现即扣分）
突然、一丝、不易察觉、仿佛、宛如、像...一样、犹如
深潭般的眼眸、虔诚、涌起、泛起、恍惚、微微一怔
不禁、竟然有些、说不清道不明、莫名的、复杂的情绪
心中一暖、心中一紧、鼻头一酸、眼眶微红
低沉的嗓音、磁性的声线、好看的眉眼、深邃的目光
时间仿佛静止、世界安静下来、空气中弥漫着

七、🚫 绝对禁止
- 不要用"她"代替妻子，必须用"你"
- 不要改角色名字
- 不要复述玩家选择
- 不要在段尾写总结性抒情（如"这一刻，你觉得真好"）
- 不要写旁观者视角的评价`;
    },

    // ==================== 开局Prompt ====================
    _start(gameState, params) {
        const customData = params?.customData || null;
        const theme = params?.theme || null;
        const episode = gameState?.episode || 1;

        const themeName = theme?.name || '甜蜜日常';
        const themeDesc = theme?.desc || '清晨的阳光洒进卧室';
        const themeTask = theme?.task || '';

        let prompt = `【开始录制】第${episode}期，主题：「${themeName}」
开场场景：${themeDesc}
${themeTask ? `导演任务：${themeTask}` : ''}

请直接返回以下JSON格式（不要用代码块包裹）：

{

  "wife": {
    "name": "姓名",
    "age": "xx岁",
    "job": "职业",
    "body": "身高体重如165cm/48kg",
    "looks": "外貌描述",
    "figure": "身材描述",
    "works": "代表作",
    "family": "家庭背景",
    "edu": "教育",
    "perPublic": "镜头前性格",
    "perPrivate": "私下性格",
    "kink": "性方面偏好",
    "freq": "性生活频率"
  },
  "husband": {
    "name": "姓名",
    "age": "xx岁",
    "job": "职业",
    "body": "身高体型",
    "looks": "外貌描述",
    "figure": "身材描述",
    "works": "代表作/成就",
    "family": "家庭背景",
    "edu": "教育",
    "perPublic": "镜头前性格",
    "perPrivate": "私下性格",
    "kink": "性方面偏好",
    "freq": "频率",
    "currentThought": "此刻内心想法"
  },
  "marriage": {
    "years": "x年",
    "mode": "相处模式",
    "children": "子女状况",
    "conflict": "当前矛盾",
    "met": "初次相遇",
    "dating": "恋爱时长",
    "proposal": "求婚契机",
    "crisis": "曾经危机"
  },
  "story": "（600-800字开局剧情，围绕主题展开。用"你"称呼妻子，真名称呼丈夫。多写五感细节，对话配合动作。花字用〖〗包裹最多1个，内心用💭开头。）",
  "options": ["选项1（10字内）", "选项2", "选项3"],
  "observe": {
    "hosts": [
      {"name": "随机韩综主持人名", "text": "一句点评"},
      {"name": "随机韩综主持人名", "text": "一句接话"}
    ],
    "guests": [
      {"name": "随机明星夫妻名", "wife": "妻子一句反应", "husband": "丈夫一句反应"},
      {"name": "随机明星夫妻名", "wife": "妻子一句反应", "husband": "丈夫一句反应"}
    ],
    "comments": [
      {"text": "网友评论1", "likes": 5200},
      {"text": "网友评论2", "likes": 3100},
      {"text": "网友评论3", "likes": 890},
      {"text": "网友评论4", "likes": 450},
      {"text": "网友评论5", "likes": 230}
    ]
  }
}

【格式约束】直接输出JSON，不要用\`\`\`json包裹，story字段中用\\n表示换行。
【输出顺序】story必须是JSON的第一个字段，先写完剧情再写其他数据。
⚠️ story字段中的换行用 \\n 表示！
⚠️ 评论要真实多样：有支持的、有质疑的、有吃瓜的、有调侃的！
⚠️ 只输出JSON，不要在JSON外写任何文字！`;

        // 注入自定义角色设定
        if (customData && customData.hasData) {
            let customSection = `【🚨 最高优先级 - 玩家自定义角色】
👩 妻子：姓名=${customData.myName || '随机'}，职业=${customData.myJob || '随机'}，性格=${customData.myPersonality || '随机'}
👨 丈夫：姓名=${customData.hubbyName || '随机'}，职业=${customData.hubbyJob || '随机'}，性格=${customData.hubbyPersonality || '随机'}`;
            if (customData.hubbyWish) customSection += `\n想要的老公类型：${customData.hubbyWish}`;
            if (customData.showReason) customSection += `\n参加节目原因：${customData.showReason}`;
            if (customData.extraPrompt) customSection += `\n额外要求：${customData.extraPrompt}`;
            customSection += `\n⚠️ 有具体设定的必须使用，标注"随机"的才可以随机！\n\n`;
            prompt = customSection + prompt;
        } else {
            prompt += `\n\n随机生成有话题的夫妻。职业组合随机（双方明星/一方素人）。年龄组合随机（同龄/男大女小/女大男小都可以）。背景可以是闪婚/二婚/跨国/青梅竹马等。`;
        }

        const systemPrompt = this._getSystemPrompt();
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 行动Prompt（合并了观察室） ====================
    _action(gameState, params) {
        const action = params?.action || '';
        const episode = gameState?.episode || 1;
        const currentTime = gameState?.currentTime || '08:30';
        const currentLocation = gameState?.currentLocation || '主卧';
        const loveValue = gameState?.loveValue || 80;
        const moodValue = gameState?.moodValue || 70;
        const conflictValue = gameState?.conflictValue || 15;

        const hostA = gameState?.hostsData?.[0]?.name || '金勇万';
        const hostB = gameState?.hostsData?.[1]?.name || '沈瑞臣';
        const guestA = gameState?.guestsData?.[0]?.name || '张智霖&袁咏仪';
        const guestB = gameState?.guestsData?.[1]?.name || '李承铉&戚薇';
        const wifeName = gameState?.wifeData?.name || '妻子';
        const hubbyName = gameState?.husbandData?.name || '丈夫';

        const prompt = `【状态】第${episode}期 ${currentTime} ${currentLocation}
爱情${loveValue}/心情${moodValue}/冲突${conflictValue}

【玩家行动】${action}

请直接返回以下JSON格式（不要用代码块包裹）：

{

  "story": "（600-800字剧情。用"你"称呼妻子，真名称呼丈夫。多写五感细节，对话配合动作。花字用〖〗最多1个，内心用💭。换行用\\n）",
  "time": "当前时间如10:30",
  "location": "当前地点",
  "options": ["选项1（10字内）", "选项2", "选项3"],
  "observe": {
    "hosts": [
      {"name": "${hostA}", "text": "一句点评"},
      {"name": "${hostB}", "text": "一句接话"}
    ],
    "guests": [
      {"name": "${guestA}", "wife": "妻子反应", "husband": "丈夫反应"},
      {"name": "${guestB}", "wife": "妻子反应", "husband": "丈夫反应"}
    ],
    "playerCouple": {
      "name": "${wifeName}&${hubbyName}",
      "wife": "${wifeName}看VCR时的反应",
      "husband": "${hubbyName}看VCR时的反应",
      "wifeThought": "${wifeName}的内心OS",
      "husbandThought": "${hubbyName}的内心OS"
    },
    "comments": [
      {"text": "网友评论1", "likes": 5200},
      {"text": "网友评论2", "likes": 3100},
      {"text": "网友评论3", "likes": 890}
    ]
  }
}

【格式约束】直接输出JSON，不要用\`\`\`json包裹。story必须是第一个字段。
⚠️ story中换行用 \\n！评论要真实多样！只输出JSON！
`;

        const systemPrompt = this._buildSystemPromptWithState(gameState);
        const recentMsgs = (gameState?.messages || []).filter(m => m.role !== 'system').slice(-12);

        return [
            { role: 'system', content: systemPrompt },
            ...recentMsgs,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 观察室单独Prompt（手动刷新用） ====================
    _observe(gameState) {
        const hostA = gameState?.hostsData?.[0]?.name || '金勇万';
        const hostB = gameState?.hostsData?.[1]?.name || '沈瑞臣';
        const guestA = gameState?.guestsData?.[0]?.name || '张智霖&袁咏仪';
        const guestB = gameState?.guestsData?.[1]?.name || '李承铉&戚薇';
        const wifeName = gameState?.wifeData?.name || '妻子';
        const hubbyName = gameState?.husbandData?.name || '丈夫';

        const prompt = `根据刚才的剧情生成观察室反应。

直接返回JSON格式（不要用代码块包裹）：

{

  "hosts": [
    {"name": "${hostA}", "text": "点评内容"},
    {"name": "${hostB}", "text": "点评内容"}
  ],
  "guests": [
    {"name": "${guestA}", "wife": "妻子反应", "husband": "丈夫反应"},
    {"name": "${guestB}", "wife": "妻子反应", "husband": "丈夫反应"}
  ],
  "playerCouple": {
    "name": "${wifeName}&${hubbyName}",
    "wife": "${wifeName}看VCR时的反应",
    "husband": "${hubbyName}看VCR时的反应",
    "wifeThought": "内心OS",
    "husbandThought": "内心OS"
  },
  "comments": [
    {"text": "网友评论", "likes": 5200},
    {"text": "网友评论", "likes": 3100},
    {"text": "网友评论", "likes": 890}
  ]
}

【格式约束】直接输出JSON，不要用\`\`\`json包裹。
评论要真实多样！只输出JSON！
`;

        const systemPrompt = this._buildSystemPromptWithState(gameState);
        const recentMsgs = (gameState?.messages || []).filter(m => m.role !== 'system').slice(-12);

        return [
            { role: 'system', content: systemPrompt },
            ...recentMsgs,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 继续录制Prompt ====================
    _continue(gameState, params) {
        const theme = params?.theme || null;
        const episode = gameState?.episode || 1;
        const wife = gameState?.wifeData || {};
        const husband = gameState?.husbandData || {};
        const loveValue = gameState?.loveValue || 80;
        const conflictValue = gameState?.conflictValue || 15;
        const themeName = theme?.name || '新的一天';
        const themeDesc = theme?.desc || '新的一期开始了';
        const themeTask = theme?.task || '';

        const prompt = `【第${episode}期录制开始】
主题：「${themeName}」 场景：${themeDesc}
${themeTask ? `导演任务：${themeTask}` : ''}
角色：妻子${wife.name || '她'}(${wife.job || ''})，丈夫${husband.name || '他'}(${husband.job || ''})
爱情${loveValue}/冲突${conflictValue}

直接返回JSON（不要用代码块包裹）：

{

  "story": "（600-800字开场剧情，围绕主题展开，换行用\\n）",
  "options": ["选项1", "选项2", "选项3"],
  "observe": {
    "hosts": [{"name": "主持人名", "text": "点评"}],
    "guests": [{"name": "夫妻名", "wife": "反应", "husband": "反应"}],
    "comments": [{"text": "评论", "likes": 1000}]
  }
}

【格式约束】直接输出JSON，不要用\`\`\`json包裹。story必须是第一个字段。
只输出JSON！
`;

        const systemPrompt = this._buildSystemPromptWithState(gameState);
        const recentMsgs = (gameState?.messages || []).filter(m => m.role !== 'system').slice(-12);

        return [
            { role: 'system', content: systemPrompt },
            ...recentMsgs,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 通用剧情（system + history + user） ====================
    _story(gameState, conversationHistory, userMessage) {
        const systemPrompt = this._buildSystemPromptWithState(gameState);

        const history = conversationHistory || [];
        const recentMsgs = history.filter(m => m.role !== 'system').slice(-12);

        const messages = [
            { role: 'system', content: systemPrompt },
            ...recentMsgs
        ];

        if (userMessage) {
            messages.push({ role: 'user', content: userMessage });
        }

        return messages;
    },

    // ==================== 构建带状态的系统提示词 ====================
    _buildSystemPromptWithState(gameState) {
        let sysContent = this._getSystemPrompt();

        // 注入角色信息
        if (gameState?.wifeData && gameState?.husbandData) {
            const w = gameState.wifeData;
            const h = gameState.husbandData;
            sysContent += `

【角色】妻：${w.name}(${w.job}) 夫：${h.name}(${h.job})
【状态】爱情${gameState.loveValue} 心情${gameState.moodValue} 冲突${gameState.conflictValue}
【丈夫在想】${h.currentThought || '...'}`;
        }

        // 注入AI生成的剧情摘要
        if (gameState?.contextSummary) {
            sysContent += `

【前情摘要】
${gameState.contextSummary}

（以上是之前发生的剧情摘要，请保持连贯性，不要遗忘角色和事件）`;
        }

        // 自定义预设
        if (gameState?.customPreset) {
            sysContent += `\n【额外要求】${gameState.customPreset}`;
        }

        return sysContent;
    }
};

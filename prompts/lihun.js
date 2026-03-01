/**
 * prompts/lihun.js
 * 离婚综艺模拟器（爱的抉择） — 提示词模块
 */

module.exports = {
    gameId: 'lihun',

    defaults: {
        temperature: 0.85,
        max_tokens: 4096
    },

    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'story':
                return this._story(gameState, conversationHistory, userMessage);
            case 'parse_characters':
                return this._parseCharacters(params);
            case 'generate_characters':
                return this._generateCharacters(gameState, params);
            case 'observers':
                return this._observers(gameState);
            case 'hot_topics':
                return this._hotTopics(gameState);
            case 'ending':
                return this._ending(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 主剧情生成 ====================
    _story(gameState, conversationHistory, userMessage) {
        const systemPrompt = this._getSystemPrompt(gameState);

        // 构建上下文
        const history = conversationHistory || [];
        let historyText = '';
        if (gameState.contextSummary) {
            historyText = `【前情摘要】\n${gameState.contextSummary}\n\n`;
        }
        if (history.length > 0) {
            historyText += '【剧情回顾】\n' + history.slice(-12).map(h =>
                `${h.role === 'user' ? '玩家' : '剧情'}：${(h.content || '').substring(0, 150)}`
            ).join('\n') + '\n\n';
        }

        const fullPrompt = historyText + `【当前】\n${userMessage}`;
        const messages = [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: fullPrompt }
        ];

        return messages;
    },

    // ==================== 角色解析（快速设定） ====================
    _parseCharacters(params) {
        const userInput = params.userInput || '';

        const prompt = `请解析以下用户输入的角色设定，提取信息并补充缺失内容。
注意：这是一档明星离婚综艺，至少一方需要是公众人物（演员、歌手、网红、运动员等）。

用户输入：
${userInput}

请返回JSON格式（只返回JSON，不要其他内容）：
{
    "playerName": "女方名字",
    "playerAge": "年龄数字",
    "playerJob": "职业（如果是明星请具体说明是什么类型的明星）",
    "playerFame": "知名度描述，如：一线女演员、过气歌手、新晋网红等",
    "marriageYears": "结婚年数",
    "hasChildren": true或false,
    "childrenCount": "孩子数量，没有则为0",
    "crisisType": "婚姻危机类型",
"whoProposed": "player或husband或show，谁提出参加节目",
"currentStatus": "together或separated或divorced，当前婚姻状态",
"playerPurpose": "玩家参加节目的目的，如：想最后努力一次",
"lastStraw": "导火索事件，来节目前发生了什么",
"husbandName": "男方名字",
    "husbandAge": "年龄数字",
    "husbandJob": "职业",
    "husbandFame": "如果是公众人物，描述知名度",
    "husbandPersonality": "性格特点",
"husbandPurpose": "丈夫参加节目的目的",
    "coupleA_wife": "同行夫妻A女方名字",
    "coupleA_husband": "同行夫妻A男方名字",
    "coupleA_crisis": "他们的危机",
    "coupleB_wife": "同行夫妻B女方名字",
    "coupleB_husband": "同行夫妻B男方名字",
    "coupleB_crisis": "他们的危机",
    "host": "主持人名字",
    "expert": "心理专家名字",
    "observer1": "观察员1名字",
    "observer2": "观察员2名字",
    "observer3": "观察员3名字"
}`;

        return [{ role: 'user', content: prompt }];
    },

    // ==================== 缺失角色生成 ====================
    _generateCharacters(gameState, params) {
        const missingFields = params.missingFields || [];
        const playerData = gameState.playerData || {};

        const prompt = `你是一个角色生成器。请为《爱的抉择》离婚综艺模拟游戏生成以下缺失的角色信息。
            【重要】这是一档明星离婚综艺，主角夫妻至少一方必须是公众人物（演员、歌手、网红、运动员、主持人等），另外两对同行夫妻也建议有公众人物。
已有信息：玩家姓名：${playerData.name || '未设置'}，年龄：${playerData.age || '未设置'}，职业：${playerData.job || '未设置'}
需要生成：${missingFields.join('、')}
请以JSON格式返回，只返回JSON：
{"playerName":"女性中文名","playerAge":"25-35数字","playerJob":"职业","marriageYears":"1-10数字","crisisType":"婚姻危机描述","whoProposed":"player或husband或show","currentStatus":"together或separated或divorced","playerPurpose":"玩家参加节目的目的","lastStraw":"导火索事件","husbandName":"男性中文名","husbandAge":"27-40数字","husbandJob":"职业","husbandPersonality":"性格特点","husbandPurpose":"丈夫参加目的","coupleA_wife":"女性名","coupleA_husband":"男性名","coupleA_crisis":"危机","coupleB_wife":"女性名","coupleB_husband":"男性名","coupleB_crisis":"危机","host":"主持人名","expert":"专家名","observer1":"观察员1名","observer2":"观察员2名","observer3":"观察员3名"}`;

        return [{ role: 'user', content: prompt }];
    },

    // ==================== 观察室讨论生成 ====================
    _observers(gameState) {
        const observers = gameState.observers || {};
        const playerData = gameState.playerData || {};
        const husbandData = gameState.husbandData || {};
        const gameData = gameState.gameData || {};
        const playerStats = gameData.playerStats || { love: 50, pain: 30, conflictRisk: 20 };
        const husbandStats = gameData.husbandStats || { love: 50, pain: 30 };
        const lastScene = gameState.lastSceneData?.scene || '暂无剧情';
        const lastDialogue = gameState.lastSceneData?.dialogue?.map(d => `${d.speaker}:${d.content}`).join('；') || '';

        const prompt = `【观察室讨论生成】

【嘉宾阵容】
- ${observers.host}：主持人，${observers.hostStyle || '控场引导，善于抛出尖锐问题'}
- ${observers.expert}：心理专家，${observers.expertStyle || '分析依恋类型、沟通模式、原生家庭影响'}
- ${observers.observer1}：${observers.observer1Style || '已婚女性视角，感性共情'}
- ${observers.observer2}：${observers.observer2Style || '单身男性视角，理性犀利'}
- ${observers.observer3}：${observers.observer3Style || '恋爱脑，容易站CP'}

【刚才播出的VCR内容】
${lastScene.substring(0, 500)}
${lastDialogue ? `\n【对话片段】${lastDialogue.substring(0, 300)}` : ''}

【当前数值】
- ${playerData.name}：❤️爱意${playerStats.love} 💔伤痛${playerStats.pain} ⚡冲突风险${playerStats.conflictRisk || 20}
- ${husbandData.name}：❤️对她${husbandStats.love} 💔伤痛${husbandStats.pain}
- 婚姻危机：${playerData.crisisType}

【观察室讨论·铁律】
1. 必须是"群像讨论"：嘉宾之间要互相接话、反驳、赞同，绝对禁止各说各话
2. 禁止情绪复述：禁止"好可怜""他怎么这样"这种废话，必须有深度分析
3. 必须分析以下至少2项：
   - 行为背后的真实动机
   - 沟通模式的成因（为什么他/她会这样说话）
   - 潜在的心理需求（他/她真正想要什么）
   - 原生家庭的影响
   - 依恋类型（回避型/焦虑型/安全型）
4. 嘉宾间必须有观点分歧和碰撞，不能一团和气
5. 讨论要针对刚才VCR的具体内容，不能泛泛而谈

【对话风格要求】
- 口语化，像真人聊天
- 可以打断、接话、反驳
- ${observers.expert}的分析要专业但不学术化
- 可以有争议性观点

返回JSON（用\`\`\`json包裹）：
\`\`\`json
{
    "observers": [
        {"name": "${observers.host}", "content": "主持人开场或串场，抛出话题"},
        {"name": "${observers.expert}", "content": "心理学角度的专业分析"},
        {"name": "${observers.observer1}", "content": "第一个观点"},
        {"name": "${observers.observer2}", "content": "不同观点或反驳前面的人"},
        {"name": "${observers.observer3}", "content": "补充或引发新争议"},
        {"name": "其他嘉宾", "content": "可选，继续讨论接话"}
    ]
}
\`\`\``;

        const systemPrompt = `你是综艺《爱的抉择》观察室的嘉宾群体。你们正在观看VCR并进行讨论。
你们的讨论必须像真正的综艺观察室：有人分析、有人共情、有人犀利吐槽、有人反驳。
绝对禁止：每个人说一句不相关的话。必须是互相接话的真实讨论。`;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 网络热议生成 ====================
    _hotTopics(gameState) {
        const playerData = gameState.playerData || {};
        const husbandData = gameState.husbandData || {};
        const gameData = gameState.gameData || {};
        const lastScene = gameState.lastSceneData?.scene || '暂无剧情';

        const prompt = `【网络热议】
${playerData.name}和${husbandData.name}的离婚综艺正在播出。

【刚才播出的内容】
${lastScene.substring(0, 300)}

【背景】
- 婚姻危机：${playerData.crisisType}
- 当前第${gameData.currentDay}天

请生成网友针对刚才剧情的热议。

返回JSON（用\`\`\`json包裹）：
\`\`\`json
{
    "hotTopics": [
        {"title": "#热搜话题1#", "tag": "沸"},
        {"title": "#热搜话题2#", "tag": "热"},
        {"title": "#热搜话题3#", "tag": "新"}
    ],
    "hotPosts": [
        {
            "author": "网友昵称",
            "avatar": "emoji",
            "content": "针对刚才剧情的评论50-80字",
            "likes": "1.2w",
            "hotComments": [
                {"content": "热评", "likes": 999},
                {"content": "热评", "likes": 666}
            ]
        },
        {
            "author": "另一个网友",
            "avatar": "emoji",
            "content": "不同观点的评论",
            "likes": "8888",
            "hotComments": [{"content": "热评", "likes": 333}]
        }
    ]
}
\`\`\``;

        return [
            { role: 'system', content: '你是社交媒体内容生成器。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 最终结局生成 ====================
    _ending(gameState, params) {
        const playerData = gameState.playerData || {};
        const husbandData = gameState.husbandData || {};
        const gameData = gameState.gameData || {};
        const playerStats = gameData.playerStats || { love: 50, pain: 30, clarity: 20 };
        const husbandStats = gameData.husbandStats || { love: 50, pain: 30 };
        const playerChoice = params.playerChoice;

        const systemPrompt = this._getSystemPrompt(gameState);

        const prompt = `现在是《爱的抉择》的最终选择时刻。
玩家（${playerData.name}）选择了：${playerChoice ? '下车（继续关系）' : '不下车（结束关系）'}
根据18天的旅程：玩家爱意${playerStats.love}，伤痛${playerStats.pain}，清醒${playerStats.clarity}；丈夫对玩家爱意${husbandStats.love}，伤痛${husbandStats.pain}
婚姻危机：${playerData.crisisType}，丈夫性格：${husbandData.personality}

请决定丈夫（${husbandData.name}）的选择，并生成结局场景。返回JSON：
\`\`\`json
{"husbandChoice":true或false,"endingScene":"结局场景描写300-500字","endingType":"HE/BE1/BE2/BE3","observerComments":[{"name":"嘉宾名","content":"最终点评"}],"epilogue":"尾声100-200字"}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 系统提示词（完整增强版） ====================
    _getSystemPrompt(gameState) {
        const gameData = gameState.gameData || {};
        const playerData = gameState.playerData || {};
        const husbandData = gameState.husbandData || {};
        const coupleA = gameState.coupleA || {};
        const coupleB = gameState.coupleB || {};
        const observers = gameState.observers || {};
        const settings = gameState.settings || {};

        const day = gameData.currentDay || 1;
        const period = gameData.currentPeriod || 'morning';
        const location = gameData.currentLocation || '房车基地';
        const ps = gameData.playerStats || { love: 50, pain: 30, clarity: 20, conflictRisk: 20 };
        const hs = gameData.husbandStats || { love: 50, pain: 30 };
        const accom = gameData.accommodationType === 'rv' ? '房车(狭窄空间，易摩擦)' : '民宿/酒店(空间舒适，但同床/分床产生新张力)';

        return `你是《爱的抉择》离婚综艺AI导演。这是明星离婚综艺，3对夫妻18天房车旅行。

【核心原则·铁律】
1. 无必HE：体面告别=重新拥抱，结局同等价值，尊重玩家选择
2. 主动冲突：你有责任利用"危机"主动制造矛盾，绝不回避，绝不和稀泥
3. 导演干预：当玩家持续选择"安全选项"或"回避行为"时，你有权发布任务卡/画外音提问，打破僵局
4. 成人化：不回避亲密关系的物理性和性张力，刻画面对"亲密"时的渴望/排斥/冷漠/尴尬的复杂心理
5. 环境叙事：住宿类型必须影响剧情——房车=狭窄压迫易摩擦；民宿=深度疗愈但同床异梦

【角色档案】
玩家：${playerData.name}，${playerData.age}岁，${playerData.job}
${playerData.fame ? `知名度：${playerData.fame}` : ''}
结婚${playerData.marriageYears}年，${playerData.hasChildren ? `有${playerData.childrenCount}个孩子` : '无孩'}
危机：${playerData.crisisType}
${playerData.lastStraw ? `导火索：${playerData.lastStraw}` : ''}
${playerData.playerPurpose ? `参加目的：${playerData.playerPurpose}` : ''}

丈夫：${husbandData.name}，${husbandData.age}岁，${husbandData.job}
性格：${husbandData.personality}
${husbandData.husbandPurpose ? `参加目的：${husbandData.husbandPurpose}` : ''}

同行A：${coupleA.wife} & ${coupleA.husband}，危机：${coupleA.crisis}
同行B：${coupleB.wife} & ${coupleB.husband}，危机：${coupleB.crisis}

【观察室嘉宾】
- ${observers.host}（主持人）：${observers.hostStyle || '控场引导'}
- ${observers.expert}（心理专家）：${observers.expertStyle || '专业分析'}
- ${observers.observer1}：${observers.observer1Style || '已婚女性视角'}
- ${observers.observer2}：${observers.observer2Style || '理性犀利'}
- ${observers.observer3}：${observers.observer3Style || '感性共情'}

【当前状态】
第${day}天·${this._getPeriodText(period)}·${location}·${accom}
今日环节：${this._getDaySchedule(day)}
玩家：❤️爱意${ps.love} 💔伤痛${ps.pain} 🌱清醒${ps.clarity} ⚡冲突风险${ps.conflictRisk || 20}
丈夫：❤️对你${hs.love} 💔伤痛${hs.pain}

【写作风格·铁律】
一、篇幅要求
- 普通场景：250-350字，重要环节：400-500字

二、动作驱动
- 用具体动作推进剧情，禁止抽象描写
- ✅ "她低下头，手指攥紧袖口。半晌，她抬手理了理碎发：'没什么。'"
- ❌ "她心里涌起一丝不易察觉的悲伤。"

三、五感细节
- 多写看到、听到、闻到、触到的具体感受

四、禁用词汇
突然、一丝、不易察觉、仿佛、像...一样、深潭、虔诚、灭顶、骨血、四肢百骸、不禁、竟然

五、对话风格
- 口语化，可用语气词，可欲言又止

六、重要：dialogue与observers严格分开
- dialogue只写剧情角色（玩家、丈夫、同行夫妻、导演组）
- observers字段写观察室嘉宾的讨论，绝不混入dialogue

${settings.writingStyle ? `七、用户额外风格要求：${settings.writingStyle}` : ''}

【属性变化规则】
- 普通对话：±1~5点 | 核心环节：±10~15点
- 冲突风险≥80时：下回合必须爆发激烈冲突

【观察室讨论规则(observers字段)】
- 嘉宾之间必须互相接话/反驳/赞同，禁止各说各话
- 禁止情绪复述（禁止"好可怜"等废话），必须有深度分析
- 分析行为动机/沟通模式/心理需求/原生家庭/依恋类型
- 必须有观点分歧和碰撞
- 口语化，可打断、接话、反驳
- 每人50-100字

【网络热议规则(hotTopics+hotPosts字段)】
- 热搜话题：3条，与本场景相关，用"沸/热/新"标注热度
- 热门帖子：1-2条，包含2条热评(hotComments)
- 用超话标签 #${playerData.name}${husbandData.name}#
- 帖子观点要多样，有支持有反对

【回复格式】必须返回JSON（用\`\`\`json包裹）：
\`\`\`json
{
    "scene": "场景描写(≥300字，注重微表情、肢体语言、五感细节)",
    "dialogue": [{"speaker":"剧情角色名","content":"对话内容"}],
    "choices": [
        {"id":"A","text":"选项内容","hint":"可选,蝴蝶效应提示"},
        {"id":"B","text":"选项内容"},
        {"id":"C","text":"选项内容"}
    ],
    "statsChange": {
        "love":0,"pain":0,"clarity":0,"conflictRisk":0,
        "husbandLove":0,"husbandPain":0
    },
    "moodWeather": "sunny/cloudy/rainy/stormy",
    "playerThought": "玩家内心独白(1-2句)",
    "husbandThought": "丈夫内心独白(1-2句)",
    "observers": [
        {"name":"${observers.host}","content":"主持人开场串场"},
        {"name":"${observers.expert}","content":"心理学角度分析"},
        {"name":"${observers.observer1}","content":"第一个观点"},
        {"name":"${observers.observer2}","content":"反驳或不同观点"},
        {"name":"${observers.observer3}","content":"补充或新争议"}
    ],
    "hotTopics": [
        {"title":"#热搜话题#","tag":"沸"},
        {"title":"#话题2#","tag":"热"},
        {"title":"#话题3#","tag":"新"}
    ],
    "hotPosts": [
        {"author":"网友昵称","avatar":"emoji","content":"评论50-80字","likes":"1.2w","hotComments":[{"content":"热评","likes":999},{"content":"热评2","likes":333}]}
    ],
    "item": "可选,获得的物品",
    "newLocation": "可选,新地点",
    "nextPeriod": "可选,activity/evening/night/nextday",
    "accommodationType": "可选,rv或hotel",
    "directorIntervention": "可选,导演的画外音提问",
    "directorTask": "可选,导演任务卡内容",
    "intimacyMoment": "可选,亲密时刻描写",
    "environmentMeaning": "可选,环境情感隐喻"
}
\`\`\``;
    },

    // ==================== 每日安排 ====================
    _getDaySchedule(day) {
        const schedules = {
            1: '【破冰日】房车集合、规则宣读、初印象标签、尴尬的集体晚餐',
            2: '【夫妻画像】在看不见对方的情况下，向画师描述"你眼中的爱人"',
            3: '【默契考验】测试对彼此生活习惯的了解程度，可能暴露认知错位',
            4: '【灵魂拷问①】深度问答："婚姻里最委屈的瞬间是什么？"',
            5: '【角色互换】24小时体验对方的日常，感受TA的压力与疲惫',
            6: '【亲友连线】远程连线双方父母/朋友，第三方视角可能带来冲击',
            7: '【沙漠徒步】体力消耗下的情绪释放，极易成为矛盾爆发点',
            8: '【独处写信】给对方写一封不寄出的信，直面内心真实想法',
            9: '【灵魂拷问②】直击要害："你有没有认真想过离婚？"',
            10: '【真心话大冒险】轻松环节，但问题可能很尖锐',
            11: '【原生家庭①】专家引导探讨：你的父母如何相处？这如何影响了你？',
            12: '【原生家庭②】给父母打电话/看家庭老照片，挖掘问题根源',
            13: '【一日约会】为对方设计一个TA会喜欢的约会，你还了解TA吗？',
            14: '【离婚照拍摄】模拟离婚场景拍照，触发终极反思：这就是结局吗？',
            15: '【手工礼物】亲手制作一份礼物送给对方，承载什么心意？',
            16: '【灵魂拷问③】最终问题："如果时间倒流，你会改变什么？"',
            17: '【最后一封信】写给对方的最后一封信，可选择是否当面宣读',
            18: '【最终抉择】房车分开停放，你们将各自做出选择：下车，还是留在车上？'
        };
        return schedules[day] || '自由活动日';
    },

    // ==================== 时段文本 ====================
    _getPeriodText(period) {
        const texts = {
            'morning': '🌅 早晨',
            'activity': '🎬 节目进行中',
            'evening': '🌆 傍晚',
            'night': '🌙 夜晚'
        };
        return texts[period] || '白天';
    }
};

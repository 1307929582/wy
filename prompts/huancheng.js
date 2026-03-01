/**
 * prompts/huancheng.js
 * 换乘恋爱模拟器 — 提示词模块
 */

// 每日日程表
const DAY_SCHEDULE = {
    1: { title: '入住日', theme: '初次见面，互相认识', event: 'move_in', description: '嘉宾们陆续到达心动小屋，互相认识，分配房间。介绍信朗读会在后续剧情中进行。' },
    2: { title: '女生选择约会', theme: '女嘉宾选择想约会的男嘉宾', event: 'female_choose_date', description: '女生主动出击，选择心仪的约会对象（不能选前任）' },
    3: { title: '男生选择约会', theme: '男嘉宾选择想约会的女嘉宾', event: 'male_choose_date', description: '男生做出选择，与心仪的女嘉宾约会' },
    4: { title: '为前任选约会', theme: '男生为自己的前任指定约会对象', event: 'male_assign_ex_date', description: '男生为前任选择约会对象——是祝福还是吃醋？' },
    5: { title: '为前任选约会', theme: '女生为自己的前任指定约会对象', event: 'female_assign_ex_date', description: '女生为前任选择约会对象——是放手还是试探？' },
    6: { title: '真心话大冒险', theme: '公布年龄职业，真心话大冒险', event: 'truth_or_dare', description: '终于可以知道大家的年龄和职业了！还有刺激的真心话大冒险' },
    7: { title: '自由约会日', theme: '女生选择餐厅约会', event: 'restaurant_date', description: '女嘉宾选择曾经和前任去过的餐厅，与新对象约会' },
    8: { title: '前任公布日', theme: '观看恋爱VLog，公布前任身份', event: 'ex_reveal', description: '所有人的前任身份即将揭晓，播放每对情侣的恋爱回忆...' },
    9: { title: '女生策划约会', theme: '女生自主策划约会内容', event: 'female_plan_date', description: '女生精心策划约会，展现心意' },
    10: { title: '男生策划约会', theme: '男生自主策划约会内容', event: 'male_plan_date', description: '男生精心策划约会，展现诚意' },
    11: { title: 'X-Room 回忆室', theme: '进入回忆房间，面对过去', event: 'xroom', description: '可以选择进入自己和前任的回忆室，或者去看别人的故事' },
    12: { title: '前任约会日', theme: '与前任单独约会', event: 'ex_date', description: '公布后的第一次前任约会，是释怀还是复燃？' },
    13: { title: '随机约会', theme: '命运的随机配对', event: 'random_date', description: '节目组随机抽签配对，会有什么意外火花？' },
    14: { title: '最后的夜晚', theme: '自由选择，最后的相处', event: 'last_night', description: '明天就是终选日了，今晚好好想想你的选择...' },
    15: { title: '终选日', theme: '做出最终选择', event: 'final_choice', description: '复合还是换乘？站在两扇门前，做出你的决定' }
};

// 性别辅助函数
function getGenderIcon(gender) {
    return gender === 'male' ? '(M)' : '(F)';
}

function getGenderText(gender) {
    return gender === 'male' ? '男' : '女';
}

function getPlayerGenderText(gameState) {
    return getGenderText(gameState.player && gameState.player.gender);
}

function getExGenderText(gameState) {
    return getGenderText(gameState.exPartner && gameState.exPartner.gender || 'male');
}

/**
 * 构建人名约束提示（禁止创造新角色）
 */
function getNameConstraint(gameState) {
    const playerG = getPlayerGenderText(gameState);
    const exG = getExGenderText(gameState);
    let names = `【⚠️ 重要：本场景只有以下6人，禁止出现其他人名】
1. ${gameState.player.name}（玩家，${playerG}）
2. ${(gameState.exPartner && gameState.exPartner.name) || '前任'}（玩家的前任，${exG}）`;

    const characters = gameState.characters || [];
    characters.forEach((c, i) => {
        names += `\n${i + 3}. ${c.name}（${c.gender === 'male' ? '男' : '女'}）`;
    });

    names += `\n\n如果你写出不在上述名单的人名，视为错误。\n\n`;
    return names;
}

module.exports = {
    gameId: 'huancheng',

    defaults: {
        temperature: 0.85,
        max_tokens: 4096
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
            case 'story':
                return this._story(gameState, conversationHistory, userMessage);
            case 'story_lite':
                return this._storyLite(gameState, conversationHistory, userMessage);
            case 'daily':
                return this._daily(gameState, conversationHistory);
            case 'select_option':
                return this._selectOption(gameState, params, conversationHistory);
            case 'custom_action':
                return this._customAction(gameState, params, conversationHistory);
            case 'continue':
                return this._continueGenerate(gameState, conversationHistory);
            case 'message':
                return this._sendMessage(gameState, params);
            case 'observers':
                return this._observers(gameState);
            case 'hot_topics':
                return this._hotTopics(gameState);
            case 'ex_reveal':
                return this._exReveal(gameState);
            case 'after_reveal':
                return this._afterReveal(gameState, conversationHistory);
            case 'ending':
                return this._ending(gameState, params);
            case 'generate_characters':
                return this._generateCharacters(gameState, params);
            case 'generate_ex':
                return this._generateEx(gameState);
            case 'generate_couple':
                return this._generateCouple(gameState, params);
            case 'regenerate_character':
                return this._regenerateCharacter(gameState, params);
            case 'generate_player':
                return this._generatePlayer(gameState);
            case 'generate_player_extra':
                return this._generatePlayerExtra(gameState, params);
            case 'parse_setting':
                return this._parseSetting(params);
            case 'black_room_question':
                return this._blackRoomQuestion(gameState);
            case 'black_room_answer':
                return this._blackRoomAnswer(params);
            case 'secret_view':
                return this._secretView(gameState);
            case 'generate_all':
                return this._generateAll(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== story: 主剧情（完整系统提示词） ====================
    _story(gameState, conversationHistory, userMessage) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: userMessage }
        ];
        return messages;
    },

    // ==================== story_lite: 轻量级剧情（精简系统提示词） ====================
    _storyLite(gameState, conversationHistory, userMessage) {
        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: userMessage }
        ];
        return messages;
    },

    // ==================== daily: 每日剧情生成 ====================
    _daily(gameState, conversationHistory) {
        const currentDay = (gameState.game && gameState.game.currentDay) || 1;
        const dayInfo = DAY_SCHEDULE[currentDay] || {
            title: `第${currentDay}天`, theme: '自由活动',
            event: 'free', description: '自由相处的一天'
        };
        const storyLen = gameState.storyLength || 500;
        const storyHistory = gameState.storyHistory || [];
        const nameConstraint = getNameConstraint(gameState);

        let dayContent;
        if (currentDay === 1) {
            dayContent = `
【Day1 入住日 — 开头禁止写环境！】
直接从第一个人推门进来开始写。

节奏要求：
① 嘉宾陆续到达，每人出场方式体现性格（活泼的大喊着冲进来，高冷的默默放行李）
② 有人自来熟有人社恐，对话有来有回，可以尬聊
③ 玩家撞见前任的瞬间要有张力，其他人察觉到气氛微妙
④ 分房间时的小插曲
⑤ 结尾留一个悬念或暧昧钩子

开头第一句话必须是某个角色的动作或对话，例如：
- 你刚把鞋脱好，走廊尽头就传来一声尖叫
- 「有人吗？我是不是来早了——」门口探进来一个脑袋
`;
        } else {
            dayContent = `
【今日活动】${dayInfo.title}
【活动主题】${dayInfo.theme}
`;
        }

        const prompt = `${nameConstraint}现在是《换乘恋爱》第${currentDay}天。
${dayContent}
【之前发生的事】
${storyHistory.slice(-2).map(h => h.summary).join('\n') || '游戏刚开始'}

请生成剧情，story字段约${storyLen}字。`;

        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        const messages = [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: prompt }
        ];
        return messages;
    },

    // ==================== select_option: 选择选项后继续剧情 ====================
    _selectOption(gameState, params, conversationHistory) {
        const storyLen = gameState.storyLength || 500;
        const optionText = (params && params.optionText) || '继续';
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}玩家选择了：「${optionText}」

请继续剧情（约${Math.round(storyLen * 0.6)}字），返回JSON：
{
    "story": "剧情发展",
    "innerThought": "玩家内心OS",
    "affectionChanges": {"角色名": 变化值},
    "options": [{"text": "选项", "type": "bold/shy/neutral"}]
}`;

        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        return [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== custom_action: 玩家自定义行动 ====================
    _customAction(gameState, params, conversationHistory) {
        const storyLen = gameState.storyLength || 500;
        const action = (params && params.action) || '';
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}玩家自定义行动：「${action}」

请根据玩家的行动继续剧情（约${Math.round(storyLen * 0.6)}字），返回JSON：
{
    "story": "接下来的剧情发展",
    "innerThought": "玩家内心OS（口语化吐槽）",
    "affectionChanges": {"角色名": 变化值},
    "options": [{"text": "选项文字", "type": "bold/shy/neutral"}]
}`;

        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        return [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== continue: 续写剧情 ====================
    _continueGenerate(gameState, conversationHistory) {
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}请继续上面的剧情，不要重复已有内容，直接续写。

返回JSON格式：
{
    "story": "续写的内容（150-300字）",
    "options": [
        {"text": "选项1", "type": "neutral"},
        {"text": "选项2", "type": "neutral"}
    ]
}`;

        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        return [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== message: 心动短信环节 ====================
    _sendMessage(gameState, params) {
        const selectedTarget = (params && params.selectedTarget) || {};
        const content = (params && params.content) || '想和你多聊聊';
        const playerName = gameState.player.name;
        const exName = (gameState.exPartner && gameState.exPartner.name) || '前任';
        const gameMode = gameState.gameMode || 'normal';
        const relationships = gameState.relationships || {};
        const characters = gameState.characters || [];

        // 构建完整嘉宾列表
        let allGuestsInfo = `玩家：${playerName}（${getPlayerGenderText(gameState)}）
玩家的前任：${exName}（${getExGenderText(gameState)}）`;
        characters.forEach(char => {
            allGuestsInfo += `\n${char.name}（${getGenderText(char.gender)}）`;
        });

        // 性向规则
        let genderRule;
        if (gameMode === 'yuri') {
            genderRule = '百合向：女发给女';
        } else if (gameMode === 'danmei') {
            genderRule = '耽美向：男发给男';
        } else if (gameMode === 'all') {
            genderRule = '全性向：可发给任何人';
        } else {
            genderRule = '异性互发：男发给女，女发给男';
        }

        const prompt = `心动短信环节。请严格按规则生成。

【⚠️ 只有以下6人参与，from和to必须是这些名字】
${allGuestsInfo}

【玩家选择】${playerName} → ${selectedTarget.name}，内容：「${content}」

【好感度参考】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}:${rel.affection}`).join(' | ')}

【⚠️ 严格规则】
1. allMessages必须恰好6条，每人作为from出现且仅出现一次
2. 第1条必须是：from="${playerName}", to="${selectedTarget.name}", isPlayer=true
3. from和to不能是同一个人
4. ${genderRule}
5. content是短信内容，15-25字，语气符合角色性格
6. 好感度高的人更可能互发，但不是绝对的
7. isMutual=true 仅当两人互相选了对方
8. isToPlayer=true 仅当to是"${playerName}"

返回JSON：
{
    "allMessages": [
        {"from":"发送者姓名","to":"接收者姓名","content":"短信内容15-25字","isPlayer":true或false,"isMutual":true或false,"isToPlayer":true或false}
    ],
    "exChoice": {"name":"${exName}","choseName":"选了谁的名字","thought":"内心想法20字"},
    "mutualPairs": [["互选人1","互选人2"]],
    "zeroVotes": ["没收到短信的人的名字"],
    "highlights": ["今日看点1","今日看点2"],
    "affectionChanges": {"角色名":数值变化}
}

只返回JSON。`;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== observers: 观察室讨论 ====================
    _observers(gameState) {
        const storyHistory = gameState.storyHistory || [];
        const relationships = gameState.relationships || {};
        const currentDay = (gameState.game && gameState.game.currentDay) || 1;
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}观察室讨论 Day ${currentDay}。

【今日剧情】
${storyHistory.slice(-3).map(h => h.summary).join('\n') || '暂无'}

【好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}:好感${rel.affection}`).join(' | ')}

返回JSON：
{
    "comments": [
        {"speaker":"MC或心理专家或观察员A或观察员B","role":"主持人或心理专家或演员或歌手","content":"评论30-80字","type":"question或analysis或reaction或prediction"}
    ]
}

【要求】4-5条评论，角色分工明确：

MC（主持人）：
- 抓细节、疯狂回放名场面、大惊小怪
- "等等等等！倒回去！刚才那个眼神你们看到了吗？！"
- "我要是XX，我当场原地爆炸"

心理专家：
- 专业术语+一针见血，温柔地毒舌
- "这是典型的回避型依恋，ta越推开越说明在意"
- "从微表情来看，ta说这话的时候眼神往左上飘了"

观察员A/B：
- 像弹幕一样激动，疯狂站队+玩梗
- "完了完了这个CP我上头了！！"
- "我赌一杯奶茶，最后XX肯定后悔"

【禁止】不要编造不在嘉宾名单里的人名。
只返回JSON。`;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== hot_topics: 热搜弹幕 ====================
    _hotTopics(gameState) {
        const storyHistory = gameState.storyHistory || [];
        const relationships = gameState.relationships || {};
        const characters = gameState.characters || [];
        const currentDay = (gameState.game && gameState.game.currentDay) || 1;
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}生成第${currentDay}天的微博热搜和网友热议。

【⚠️ 只有这6位嘉宾，话题和帖子只能涉及这些人】
玩家：${gameState.player.name}
前任：${(gameState.exPartner && gameState.exPartner.name) || '未知'}
其他：${characters.map(c => c.name).join('、')}

【今日剧情】
${storyHistory.slice(-1)[0] && storyHistory.slice(-1)[0].summary || '节目进行中'}

【好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}:${rel.affection}`).join(' | ')}

返回JSON，严格按以下格式：
{
    "cpRanking": [
        {"person1":"角色名","person2":"角色名","heat":"如12.3w","trend":"up/down/new","tag":"官配/暗线/新糖/虐恋/复合派"}
    ],
    "hotTopics": [
        {"rank":1,"tag":"爆","topic":"#话题内容#"},
        {"rank":2,"tag":"热","topic":"#话题内容#"},
        {"rank":3,"tag":"新","topic":"#话题内容#"}
    ],
    "hotPosts": [
        {"user":"网友昵称","avatar":"一个emoji","content":"帖子内容50-120字","likes":"如2.3w","comments":"评论数","time":"几分钟前"}
    ]
}

【cpRanking要求】4-5对CP，必须包含玩家的CP，person1和person2必须是上面6人中的名字
【hotTopics要求】恰好3条，topic必须带#号
【hotPosts要求】恰好3条，风格要差异大：

每条帖子选不同类型：
- 追星发疯型："啊啊啊我死了！！刚才那个眼神杀！！"
- 阴阳怪气型："某人是真的不会看眼色，笑死"
- 理性分析型："客观来说，XX的做法也能理解…"
- 玩梗整活型："建议直接锁死，民政局开门了"
- CP粉暴哭型："呜呜呜这俩眼里只有对方我真的会谢"
- 纯路人型："？这啥综艺 为什么首页全是"

说话要真实：可以有错别字、缩写(yyds/绝绝子)、表情滥用、夸张标点！！！

只返回JSON。`;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== ex_reveal: Day8 前任公布仪式 ====================
    _exReveal(gameState) {
        const nameConstraint = getNameConstraint(gameState);
        const exPartner = gameState.exPartner || {};

        const prompt = `${nameConstraint}现在是《换乘恋爱》第8天，前任公布日！

所有嘉宾聚集在一起，大屏幕将播放每对情侣的恋爱VLog，公布前任身份。

【3对前任情侣】
1. 玩家【${gameState.player.name}】 ↔ 【${exPartner.name || '前任'}】（${getPlayerGenderText(gameState)}×${getExGenderText(gameState)}）
   恋爱故事：${exPartner.loveStory || ''}
   分手原因：${exPartner.breakupReason || ''}

2-3. 其他两对（根据角色设定）

请生成公布仪式的剧情，返回JSON格式：
{
    "openingScene": "开场描写（50字，紧张的氛围）",
    "reveals": [
        {
            "couple": ["角色A", "角色B"],
            "vlogDescription": "恋爱VLog内容描述（50字）",
            "loveLength": "恋爱时长",
            "breakupTime": "分手时长",
            "audienceReaction": "其他嘉宾的反应（30字）",
            "coupleReaction": "这对情侣各自的反应（50字）"
        }
    ],
    "playerReveal": {
        "vlogDescription": "玩家和前任的恋爱VLog描述（80字，细腻感人）",
        "playerFeeling": "玩家看到VLog时的内心感受（50字）",
        "exFeeling": "前任${exPartner.name || ''}的反应（50字）",
        "othersComment": "其他嘉宾看到后的反应和猜测（50字）"
    },
    "aftermath": "公布后的氛围变化（50字）"
}`;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== after_reveal: 前任公布后剧情 ====================
    _afterReveal(gameState, conversationHistory) {
        const relationships = gameState.relationships || {};
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}前任身份刚刚公布，所有人都震惊了。

【配对关系】
- ${gameState.player.name} ↔ ${(gameState.exPartner && gameState.exPartner.name) || '前任'}（玩家和前任）
- 其他两对前任情侣

【当前好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}: ${rel.affection}`).join('、')}

请生成前任公布后的剧情，描写气氛变化和各人反应：

返回JSON格式：
{
    "chapter": "真相大白",
    "timeSlot": "Day 8 · 公布之后",
    "story": "公布后的尴尬、释然、或暗流涌动（200-300字，分段用\\n\\n）",
    "innerThought": "玩家此刻的复杂心情（30字）",
    "options": [
        {"text": "选项1", "type": "bold"},
        {"text": "选项2", "type": "shy"},
        {"text": "选项3", "type": "neutral"}
    ]
}`;

        const systemPrompt = this._getSystemPromptLite(gameState);
        const history = this._buildConversationHistory(conversationHistory);
        return [
            { role: 'system', content: systemPrompt },
            ...history,
            { role: 'user', content: prompt }
        ];
    },

    // ==================== ending: 终选日结局 ====================
    _ending(gameState, params) {
        const choiceName = (params && params.choiceName) || '';
        const relationships = gameState.relationships || {};
        const storyHistory = gameState.storyHistory || [];
        const characters = gameState.characters || [];
        const messageHistory = gameState.messageHistory || [];

        // 构建所有嘉宾信息
        let allGuestsInfo = `玩家【${gameState.player.name}】选择了：${choiceName}\n`;
        allGuestsInfo += `玩家的前任：${(gameState.exPartner && gameState.exPartner.name) || '前任'}\n`;
        characters.forEach(char => {
            allGuestsInfo += `${char.name}（${char.gender === 'male' ? '男' : '女'}）\n`;
        });

        const prompt = `终选日！玩家做出了最终选择：${choiceName}

【所有嘉宾】
${allGuestsInfo}

【好感度状态】
${Object.entries(relationships).map(([id, rel]) => `- ${rel.name} 对玩家: ${rel.affection}`).join('\n')}

【15天的剧情回顾】
${storyHistory.slice(-5).map(h => h.summary).join('\n')}

请生成【所有6人】的终选结果，返回以下JSON格式：
{
    "playerResult": {
        "playerChoice": "${choiceName}",
        "theirChoice": "对方选择了谁",
        "isMutual": true/false,
        "resultType": "mutual_new/mutual_ex/one_sided/alone/rejected",
        "resultTitle": "结局标题（如：双向奔赴、遗憾错过、独自前行等）",
        "resultDescription": "结局描述（30字内）"
    },
    "allFinalChoices": [
        {
            "name": "嘉宾名字",
            "gender": "male/female",
            "chose": "选择的对象名字",
            "chosenBy": "被谁选择（可能多人或无人）",
            "result": "结果描述（如：双向成功、单向落空、无人选择等）",
            "innerThought": "内心想法（20字）"
        }
    ],
    "finalCouples": [
        {
            "person1": "姓名",
            "person2": "姓名",
            "type": "mutual_new/mutual_ex/one_sided",
            "description": "这对情侣的结局描述（30字）"
        }
    ],
    "noMatch": ["没有配对成功的人"],
    "epilogue": "后记故事（200-300字，描写结局之后的生活片段，包含玩家和其他嘉宾的去向）",
    "statistics": {
        "totalDays": 15,
        "messagesReceived": ${messageHistory.filter(m => m.messages && m.messages.some(msg => msg.isToPlayer)).length || 0},
        "datesCount": ${storyHistory.filter(h => h.chapter && h.chapter.includes('约会')).length || 0}
    }
}

注意：
1. 必须包含所有6人的选择
2. 玩家选了${choiceName}，这是确定的
3. 其他人的选择要根据好感度和剧情发展合理决定
4. 可能出现：双向成功、单向落空、三角关系等情况
5. 后记要温暖感人，给每个人一个合理的结局`;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_characters: 生成角色 ====================
    _generateCharacters(gameState, params) {
        const userInput = (params && params.userInput) || {};
        const needAI = (params && params.needAI) || {};
        const exGender = (params && params.exGender) || 'male';
        const g1 = (params && params.g1) || 'male';
        const g2 = (params && params.g2) || 'female';

        const prompt = `请为《换乘恋爱》补全角色信息。以下标注了【已确定】的不要改，标注【请生成】的需要你创建。

【玩家】${needAI.player ? '【请生成】' : '【已确定】'}
${needAI.player ? `性别: ${gameState.player.gender === 'female' ? '女' : '男'}` :
    `姓名:${gameState.player.name} 年龄:${gameState.player.age} 职业:${gameState.player.job} 性格:${gameState.player.personality}`}

【前任】${needAI.ex ? '【请生成】' : '【已确定】'}
性别: ${exGender === 'male' ? '男' : '女'}
${!needAI.ex ? `姓名:${userInput.ex && userInput.ex.name || ''}${userInput.ex && userInput.ex.age ? ' 年龄:' + userInput.ex.age : ''}${userInput.ex && userInput.ex.job ? ' 职业:' + userInput.ex.job : ''}${userInput.ex && userInput.ex.personality ? ' 性格:' + userInput.ex.personality : ''}` : ''}
${userInput.ex && userInput.ex.loveStory ? '恋爱故事:' + userInput.ex.loveStory : ''}
${userInput.ex && userInput.ex.breakupReason ? '分手原因:' + userInput.ex.breakupReason : ''}

【情侣1·嘉宾A】${needAI.c0 ? '【请生成】' : '【已确定】'} 性别:${g1 === 'male' ? '男' : '女'}
${!needAI.c0 ? `姓名:${userInput.c0 && userInput.c0.name || ''}${userInput.c0 && userInput.c0.job ? ' 职业:' + userInput.c0.job : ''}${userInput.c0 && userInput.c0.personality ? ' 性格:' + userInput.c0.personality : ''}` : ''}

【情侣1·嘉宾B】${needAI.c1 ? '【请生成】' : '【已确定】'} 性别:${g2 === 'male' ? '男' : '女'}
${!needAI.c1 ? `姓名:${userInput.c1 && userInput.c1.name || ''}${userInput.c1 && userInput.c1.job ? ' 职业:' + userInput.c1.job : ''}${userInput.c1 && userInput.c1.personality ? ' 性格:' + userInput.c1.personality : ''}` : ''}

【情侣2·嘉宾A】${needAI.c2 ? '【请生成】' : '【已确定】'} 性别:${g1 === 'male' ? '男' : '女'}
${!needAI.c2 ? `姓名:${userInput.c2 && userInput.c2.name || ''}${userInput.c2 && userInput.c2.job ? ' 职业:' + userInput.c2.job : ''}${userInput.c2 && userInput.c2.personality ? ' 性格:' + userInput.c2.personality : ''}` : ''}

【情侣2·嘉宾B】${needAI.c3 ? '【请生成】' : '【已确定】'} 性别:${g2 === 'male' ? '男' : '女'}
${!needAI.c3 ? `姓名:${userInput.c3 && userInput.c3.name || ''}${userInput.c3 && userInput.c3.job ? ' 职业:' + userInput.c3.job : ''}${userInput.c3 && userInput.c3.personality ? ' 性格:' + userInput.c3.personality : ''}` : ''}

【重要规则】
- 已确定的角色信息必须原样保留，只补全缺少的字段（如age、tags、purpose）
- 请生成的角色要真实、常见职业、中文名2-3字
- 所有名字不能重复
- 年龄22-28岁

返回JSON：
{
    ${needAI.player ? '"player": {"name":"","age":0,"job":"","personality":"","tags":[],"purpose":""},' : ''}
    "ex": {"name":"","age":0,"gender":"${exGender}","job":"","personality":"","tags":[],"loveStory":"","breakupReason":"","purpose":""},
    "couple1": {
        "person1": {"name":"","age":0,"gender":"${g1}","job":"","personality":"","tags":[],"purpose":""},
        "person2": {"name":"","age":0,"gender":"${g2}","job":"","personality":"","tags":[],"purpose":""},
        "coupleStory": ""
    },
    "couple2": {
        "person1": {"name":"","age":0,"gender":"${g1}","job":"","personality":"","tags":[],"purpose":""},
        "person2": {"name":"","age":0,"gender":"${g2}","job":"","personality":"","tags":[],"purpose":""},
        "coupleStory": ""
    }
}`;

        return [
            { role: 'system', content: '你是角色生成助手。标注【已确定】的信息必须保留不改，只补全空缺字段和生成新角色。返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_ex: 生成前任角色 ====================
    _generateEx(gameState) {
        const gameMode = gameState.gameMode || 'normal';
        let exGender;
        if (gameMode === 'yuri') {
            exGender = 'female';
        } else if (gameMode === 'danmei') {
            exGender = 'male';
        } else {
            exGender = gameState.player.gender === 'female' ? 'male' : 'female';
        }
        const genderText = exGender === 'male' ? '男性' : '女性';

        const prompt = `为《换乘恋爱》生成玩家的前任（${genderText}）。

【玩家】${gameState.player.name}，${gameState.player.gender === 'female' ? '女' : '男'}，${gameState.player.age}岁，${gameState.player.job}

【⚠️ 参考真实恋综风格】
- 职业要真实常见（如律师、设计师、健身教练、护士、程序员、模特等）
- 名字要像真人
- 性格真实鲜明

返回JSON：
{"name":"中文名2-3字","age":数字,"gender":"${exGender}","job":"真实常见的职业","personality":"性格","tags":["标签1","标签2"],"loveStory":"怎么在一起的","breakupReason":"分手原因","purpose":"来节目目的"}`;

        return [
            { role: 'system', content: '只返回JSON，不要其他内容。角色要像真实恋综嘉宾。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== parse_setting: 解析人设描述 ====================
    _parseSetting(params) {
        const fullSetting = (params && params.fullSetting) || '';

        const prompt = `请从以下人设描述中提取关键信息：

"${fullSetting}"

请返回JSON格式：
{
    "name": "角色姓名（中文，如果没提到就编一个合适的）",
    "age": 年龄数字（如果没提到就给22-28之间的合理年龄）,
    "job": "职业（如果没提到就根据人设推断）",
    "personality": "性格特点（用简短的词描述，如：温柔、活泼、高冷）",
    "story": "与前任的故事（如果有提到恋爱/分手相关内容就提取，没有就按照背景编）",
    "tags": ["标签1", "标签2"]
}

要求：
1. 尽量从原文提取，没有的信息可以合理推断
2. 姓名必须是中文
3. 性格用2-4个词概括`;

        return [
            { role: 'system', content: '你是一个信息提取助手，擅长从文本中提取结构化信息。返回的必须是合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_couple: 生成单对情侣 ====================
    _generateCouple(gameState, params) {
        const coupleIndex = (params && params.coupleIndex) || 0;
        const gender1 = (params && params.gender1) || 'female';
        const gender2 = (params && params.gender2) || 'male';
        const existingNames = (params && params.existingNames) || [];
        const existingJobs = (params && params.existingJobs) || [];
        const gameMode = gameState.gameMode || 'normal';

        let genderText;
        if (gameMode === 'yuri') genderText = '百合模式（两人都是女性）';
        else if (gameMode === 'danmei') genderText = '耽美模式（两人都是男性）';
        else genderText = '一男一女';

        const prompt = `请为《换乘恋爱》生成第${coupleIndex + 1}对前任情侣。

【模式】${genderText}
【已有角色，不能重名】${existingNames.join('、') || '无'}
【已有职业，不能重复】${existingJobs.join('、') || '无'}

【⚠️ 重要：参考真实恋综嘉宾风格】
- 职业要真实常见：如护士、律师、健身教练、设计师、程序员、模特、会计、编导、公务员、教师、咖啡师、舞蹈老师、摄影师、品牌运营等
- 不要出现奇怪/小众的职业
- 名字要像真人，2-3个字的中文名
- 年龄22-28岁
- 性格要鲜明但真实

返回JSON：
{
    "person1": {
        "name": "中文名字",
        "age": 数字,
        "gender": "${gender1}",
        "job": "职业",
        "personality": "性格特点",
        "tags": ["标签1", "标签2"],
        "purpose": "来节目的目的"
    },
    "person2": {
        "name": "中文名字",
        "age": 数字,
        "gender": "${gender2}",
        "job": "职业",
        "personality": "性格特点",
        "tags": ["标签1", "标签2"],
        "purpose": "来节目的目的"
    },
    "coupleStory": "他们的恋爱和分手故事（30-50字）"
}`;

        return [
            { role: 'system', content: '你是角色生成助手，生成的角色要像真实恋爱综艺的嘉宾。返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== regenerate_character: 重新生成单个角色 ====================
    _regenerateCharacter(gameState, params) {
        const oldChar = (params && params.oldChar) || {};
        const exChar = (params && params.exChar) || {};
        const existingNames = (params && params.existingNames) || [];

        const prompt = `请重新生成一个${oldChar.gender === 'male' ? '男' : '女'}嘉宾。

【已有角色】（名字不能重复）
${existingNames.join('、')}

【这个角色的前任是】
${exChar.name || '未知'}（${exChar.personality || ''}）

请生成一个和前任有故事的角色，返回JSON格式：
{
    "name": "中文名字",
    "age": 数字,
    "gender": "${oldChar.gender || 'male'}",
    "job": "职业",
    "personality": "性格",
    "tags": ["标签1", "标签2"],
    "purpose": "来节目的目的"
}`;

        return [
            { role: 'system', content: '你是角色生成助手，返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_player: 生成玩家角色 ====================
    _generatePlayer(gameState) {
        const genderDesc = gameState.player.gender === 'male' ? '男性' : '女性';
        const nameHint = gameState.player.gender === 'male' ? '好听的男性' : '好听的女性';

        const prompt = `请为《换乘恋爱》生成一个${genderDesc}玩家角色。

【⚠️ 参考真实恋综嘉宾风格】
- 职业要真实常见（如设计师、律师、护士、教师、程序员、模特、编导、会计等）
- 名字要像真人
- 不要中二/玛丽苏

返回JSON格式：
{
    "name": "中文名字（${nameHint}名字，2-3字）",
    "age": 22-28之间的数字,
    "job": "真实常见的职业",
    "personality": "性格特点（2-4个词）",
    "tags": ["标签1", "标签2", "标签3"],
    "purpose": "来节目的目的（15字内）",
    "story": "简短的感情背景（30字内）"
}`;

        return [
            { role: 'system', content: '你是角色生成助手，生成像真实恋综嘉宾的角色。返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_player_extra: 补充玩家标签和目的 ====================
    _generatePlayerExtra(gameState, params) {
        const player = gameState.player || {};
        const prompt = `根据以下角色信息，生成标签和来节目的目的：

姓名：${player.name}
年龄：${player.age}
职业：${player.job}
性格：${player.personality}
${player.story ? `背景故事：${player.story}` : ''}

返回JSON格式：
{
    "tags": ["标签1", "标签2", "标签3"],
    "purpose": "来节目的目的（15字内）"
}`;

        return [
            { role: 'system', content: '你是角色生成助手，返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== black_room_question: 小黑屋采访问题 ====================
    _blackRoomQuestion(gameState) {
        const storyHistory = gameState.storyHistory || [];
        const relationships = gameState.relationships || {};
        const characters = gameState.characters || [];
        const currentDay = (gameState.game && gameState.game.currentDay) || 1;
        const exPartner = gameState.exPartner || {};
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}小黑屋采访环节。
你是恋爱综艺的导演，正在对玩家${gameState.player.name}进行单独采访。

【当前进度】Day ${currentDay}
【今日剧情】
${storyHistory.slice(-2).map(h => h.summary).join('\n') || '节目进行中'}

【好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}:${rel.affection}`).join(' | ')}

请生成一个犀利但温和的采访问题和3个选项，返回JSON格式：
{
    "question": "导演的采访问题（要针对今天发生的事情，20-40字）",
    "options": [
        {
            "text": "选项按钮文字（带emoji，10字内）",
            "response": "玩家如果选这个会说的话（20-40字）",
            "mood": "honest/playful/evasive"
        },
        {
            "text": "选项2",
            "response": "回应内容",
            "mood": "类型"
        },
        {
            "text": "选项3",
            "response": "回应内容",
            "mood": "类型"
        }
    ]
}

【问题类型参考】
- 针对某个心动瞬间："刚才XX对你做了那个举动，你当时在想什么？"
- 针对前任互动："看到${exPartner.name || '前任'}和别人聊天，你真的不在意吗？"
- 针对选择困难："如果现在必须选一个人，你会选谁？"
- 针对内心感受："今天过得怎么样？有没有什么想说的？"

【选项mood说明】
- honest: 坦诚回答
- playful: 俏皮回避
- evasive: 含糊其辞`;

        return [
            { role: 'system', content: '你是恋爱综艺的导演，擅长用温和但犀利的问题挖掘嘉宾的真实想法。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== black_room_answer: 小黑屋回答反应 ====================
    _blackRoomAnswer(params) {
        const question = (params && params.question) || '';
        const response = (params && params.response) || '';

        const prompt = `小黑屋采访中，导演问："${question}"
玩家回答："${response}"

请生成导演的简短反应（一句话，15字内），以及这个采访片段在观众眼中的效果。

返回JSON格式：
{
    "directorReaction": "导演的反应（如：点点头/笑了/若有所思）",
    "audienceImpression": "观众看到这段采访的印象（15字内）"
}`;

        return [
            { role: 'system', content: '你是综艺节目的旁白解说。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== secret_view: 私密视角 ====================
    _secretView(gameState) {
        const storyHistory = gameState.storyHistory || [];
        const relationships = gameState.relationships || {};
        const currentDay = (gameState.game && gameState.game.currentDay) || 1;
        const exPartner = gameState.exPartner || {};
        const nameConstraint = getNameConstraint(gameState);

        const prompt = `${nameConstraint}第${currentDay}天，嘉宾们的私密想法和行为。这些是玩家不知道的。

【今日剧情】
${storyHistory.slice(-2).map(h => h.summary).join('\n') || '节目进行中'}

【好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}:好感${rel.affection}`).join(' | ')}

返回JSON：
{
    "secrets": [
        {"character":"角色名","type":"diary/thought/action/chat","title":"如：深夜日记/私下行为/和XX的悄悄话","content":"内容50-100字","emoji":"一个表情"}
    ]
}

【要求】4-5条，必须包含前任${exPartner.name || ''}的内心想法。

内容方向：
- 日记型：角色独处时写的/想的真心话
- 行为型：背着玩家做了什么（偷看手机、私下打听、故意制造偶遇）
- 悄悄话型：两个NPC背着玩家的对话（八卦、结盟、试探）
- 纠结型：对玩家的矛盾心理（想靠近又不敢、吃醋但装作不在意）

写法要求：
- 要有情感细节，不要流水账
- 前任的秘密要有张力（偷偷看了玩家的社交媒体、在没人的地方叹气）
- NPC之间的互动要有趣（两个人讨论玩家）

只返回JSON。`;

        return [
            { role: 'system', content: '你是恋爱综艺的全知视角旁白，擅长揭露嘉宾的内心秘密。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== generate_all: 一次性生成所有角色 ====================
    _generateAll(gameState, params) {
        const isCustom = (params && params.isCustom) || false;
        const gameMode = gameState.gameMode || 'normal';

        let exGender;
        if (gameMode === 'yuri') exGender = 'female';
        else if (gameMode === 'danmei') exGender = 'male';
        else if (gameMode === 'all') exGender = (gameState.player.gender === 'female' ? 'male' : 'female');
        else exGender = 'male';

        let coupleDesc;
        if (gameMode === 'yuri') coupleDesc = '女女情侣（百合向）';
        else if (gameMode === 'danmei') coupleDesc = '男男情侣（耽美向）';
        else coupleDesc = '一男一女情侣';

        const g1 = (gameMode === 'danmei') ? 'male' : 'female';
        const g2 = (gameMode === 'yuri') ? 'female' : 'male';

        let playerSection = '';
        if (isCustom) {
            playerSection = `【玩家信息（已确定）】
姓名：${gameState.player.name}
性别：${gameState.player.gender === 'female' ? '女' : '男'}
年龄：${gameState.player.age}
职业：${gameState.player.job}
性格：${gameState.player.personality}
${gameState.player.story ? '背景：' + gameState.player.story : ''}
${gameState.player.fullSetting ? '完整人设：' + (gameState.player.fullSetting || '').substring(0, 200) : ''}

请只生成NPC角色，不要生成玩家。`;
        } else {
            playerSection = `【请同时生成玩家角色】
玩家性别：${gameState.player.gender === 'female' ? '女' : '男'}
请为玩家生成姓名、年龄、职业、性格等信息。`;
        }

        const prompt = `请为《换乘恋爱》一次性生成所有角色。

${playerSection}

【需要生成的角色】
1. ${isCustom ? '' : '玩家角色（1人）'}
2. 玩家的前任（1人，${exGender === 'male' ? '男性' : '女性'}）
3. 第一对前任情侣（${coupleDesc}）
4. 第二对前任情侣（${coupleDesc}）

总共${isCustom ? '5' : '6'}个角色。

【⚠️ 重要规则】
- 所有名字必须是中文2-3字，像真人
- 职业要真实常见：设计师、律师、护士、教师、程序员、模特、编导、健身教练、咖啡师、会计等
- 不要奇怪职业（如水晶疗愈师、AI训练师）
- 年龄22-28岁
- 性格鲜明但真实，不要中二/玛丽苏
- 每个人的名字和职业都不能重复！
- 每对情侣要有恋爱故事和分手原因

返回JSON格式：
{
    ${isCustom ? '' : `"player": {
        "name": "中文名",
        "age": 数字,
        "job": "职业",
        "personality": "性格特点",
        "tags": ["标签1", "标签2", "标签3"],
        "purpose": "来节目目的"
    },`}
    "ex": {
        "name": "中文名",
        "age": 数字,
        "gender": "${exGender}",
        "job": "职业",
        "personality": "性格",
        "tags": ["标签1", "标签2"],
        "loveStory": "和玩家怎么在一起的（20-40字）",
        "breakupReason": "为什么分手（15-30字）",
        "purpose": "来节目目的"
    },
    "couple1": {
        "person1": {
            "name": "中文名", "age": 数字, "gender": "${g1}",
            "job": "职业", "personality": "性格", "tags": ["标签1", "标签2"], "purpose": "目的"
        },
        "person2": {
            "name": "中文名", "age": 数字, "gender": "${g2}",
            "job": "职业", "personality": "性格", "tags": ["标签1", "标签2"], "purpose": "目的"
        },
        "coupleStory": "恋爱和分手故事（30-50字）"
    },
    "couple2": {
        "person1": {
            "name": "中文名", "age": 数字, "gender": "${g1}",
            "job": "职业", "personality": "性格", "tags": ["标签1", "标签2"], "purpose": "目的"
        },
        "person2": {
            "name": "中文名", "age": 数字, "gender": "${g2}",
            "job": "职业", "personality": "性格", "tags": ["标签1", "标签2"], "purpose": "目的"
        },
        "coupleStory": "恋爱和分手故事（30-50字）"
    }
}

只返回JSON，不要其他文字。`;

        return [
            { role: 'system', content: '你是角色生成助手。一次性生成所有角色，确保名字和职业不重复。返回合法JSON。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================================================================
    // 内部辅助方法
    // ==================================================================

    /**
     * 完整系统提示词（用于短信、观察室、热搜、前任公布、结局等）
     */
    _getSystemPrompt(gameState) {
        const player = gameState.player || {};
        const exPartner = gameState.exPartner || {};
        const characters = gameState.characters || [];
        const relationships = gameState.relationships || {};
        const game = gameState.game || {};
        const api = gameState.api || {};
        const gameMode = gameState.gameMode || 'normal';
        const exRevealed = gameState.exRevealed || false;
        const currentDay = game.currentDay || 1;
        const dayInfo = DAY_SCHEDULE[currentDay] || { title: '自由活动', theme: '' };

        // 自定义风格
        const customStyle = api.customStyle
            ? `【玩家自定义风格 - 必须遵循】\n${api.customStyle}\n\n`
            : '';

        // 性向模式
        const modeHint = gameMode === 'yuri' ? '【百合向恋爱】所有CP都是女女\n' :
            gameMode === 'danmei' ? '【耽美向恋爱】所有CP都是男男\n' :
                gameMode === 'all' ? '【全性向】可以和任何人发展感情\n' : '';

        // 第一层：绝对禁止
        const hardRules = `【绝对禁止 - 违反直接重写】
1. 只有6位嘉宾，绝对不能创造新角色
2. 禁止韩语、韩文名、"欧巴"等韩式元素
3. 禁止超自然、玄幻、穿越内容
4. ${!exRevealed ? '前任身份保密中，嘉宾们互相不知道谁是谁的前任' : '前任身份已公布，所有人都知道了'}

`;

        // 第二层：当前状态
        const currentContext = `【当前进度】
- Day ${currentDay}/${game.totalDays || 15}：${dayInfo.title}
- 主题：${dayInfo.theme}

【6位嘉宾 - 只有这些人！】
${getGenderIcon(player.gender)} ${player.name}（玩家，${getPlayerGenderText(gameState)}，${player.age}岁，${player.job}，${player.personality}）
${getGenderIcon(exPartner.gender)} ${exPartner.name || '前任'}（玩家的前任，${getExGenderText(gameState)}，${exPartner.age}岁，${exPartner.job}）
${characters.map(c => `${getGenderIcon(c.gender)} ${c.name}（${getGenderText(c.gender)}，${c.age}岁，${c.job}，${c.personality}）`).join('\n')}


【当前好感度】
${Object.entries(relationships).map(([id, rel]) => `${rel.name}: ${rel.affection}`).join(' | ')}

`;

        // 第三层：写作风格
        const writingStyle = `【写作风格】
1. 用"你"称呼玩家，其他角色用名字
2. 对话用「」，口语化，像真人说话
3. 角色言行要符合职业和性格
4. 群像感：NPC之间也有互动，不要都围着玩家转
5. 暧昧用感官描写，禁止直白写"心动""喜欢"

【节目背景】
《换乘恋爱》：3对分手情侣入住心动小屋15天，可以复合或爱上别人的前任。每晚有心动短信环节。
- story字段必须800-1200字，不能少于800字！
- 如果字数不够，继续写更多细节和心理描写

【每天时间线】
早晨(7-9点)起床做早餐 → 上午/下午(10-17点)主要活动 → 傍晚(18-20点)一起做饭吃晚餐 → 晚上(21-23点)客厅聊天或私聊

`;

        // 第四层：JSON格式
        const jsonFormat = `【返回JSON格式】
\`\`\`json
{
    "chapter": "章节名",
    "timeSlot": "Day X · 时间段",
    "story": "剧情内容（800字，用\\n\\n分段，对话用「」）",
    "innerThought": "玩家内心OS（30-50字）",
    "options": [
        {"text": "选项文字", "type": "bold/shy/neutral", "targetNpc": "影响谁"}
    ],
        "affectionChanges": [
        {"name": "角色名", "change": 数值, "reason": "原因"}
    ],
    "summary": "本段剧情智能摘要（50字内，包含关键事件、谁和谁互动、关系变化）"
}

\`\`\`
只返回JSON，不要其他内容。`;

        return customStyle + modeHint + hardRules + currentContext + writingStyle + jsonFormat;
    },

    /**
     * 精简系统提示词（用于日常剧情生成、选项续写、自定义行动等）
     */
    _getSystemPromptLite(gameState) {
        const player = gameState.player || {};
        const exPartner = gameState.exPartner || {};
        const characters = gameState.characters || [];
        const relationships = gameState.relationships || {};
        const game = gameState.game || {};
        const api = gameState.api || {};
        const gameMode = gameState.gameMode || 'normal';
        const exRevealed = gameState.exRevealed || false;
        const storyLength = gameState.storyLength || 500;
        const storySummaryPlots = gameState.storySummaryPlots || [];
        const currentDay = game.currentDay || 1;
        const dayInfo = DAY_SCHEDULE[currentDay] || { title: '自由活动' };

        // 性向模式对日程标题的替换
        let dayTitle = dayInfo.title;
        if (gameMode === 'yuri' || gameMode === 'danmei') {
            dayTitle = dayTitle
                .replace('女生选择约会', 'A组选择约会')
                .replace('男生选择约会', 'B组选择约会')
                .replace('男生为自己的前任', '嘉宾为前任')
                .replace('女生为自己的前任', '嘉宾为前任')
                .replace('女生选择餐厅约会', '嘉宾选择餐厅约会')
                .replace('女生策划约会', 'A组策划约会')
                .replace('男生策划约会', 'B组策划约会');
        }

        const modeHint = gameMode === 'yuri' ? '【百合向】' :
            gameMode === 'danmei' ? '【耽美向】' :
                gameMode === 'all' ? '【全性向】' : '';

        // 嘉宾列表
        let guestList = `${player.name}(玩家,${getPlayerGenderText(gameState)},${player.age}岁,${player.job},${player.personality})`;
        if (exPartner && exPartner.name) {
            guestList += `\n${exPartner.name}(前任,${getExGenderText(gameState)},${exPartner.age}岁,${exPartner.job},${exPartner.personality || ''})`;
            if (exPartner.loveStory || exPartner.breakupReason) {
                guestList += `\n  -> 恋爱经过:${(exPartner.loveStory || '').substring(0, 50)} / 分手原因:${(exPartner.breakupReason || '').substring(0, 30)}`;
            }
        }
        characters.forEach(c => {
            if (c) guestList += `\n${c.name}(${getGenderText(c.gender)},${c.age}岁,${c.job},${c.personality || ''})`;
        });

        // 好感度
        const relationshipsStr = Object.entries(relationships)
            .map(([id, r]) => `${r.name}:${r.affection}`)
            .join('/');

        const pName = player.name;

        return `${modeHint}换乘恋爱 Day${currentDay}:${dayTitle}
活动说明:${dayInfo.theme || ''}${dayInfo.description ? '（' + dayInfo.description + '）' : ''}
【嘉宾详情】
${guestList}

好感:${relationshipsStr}
${storySummaryPlots && storySummaryPlots.length > 0 ? '\n【前情摘要】' + storySummaryPlots.join('；') : ''}
${api.customStyle ? '风格:' + api.customStyle.substring(0, 100) : ''}
【叙事要求】
你是一位恋爱综艺小说作者，正在写一部互动小说。
用第二人称"你"称呼主角（即玩家${pName}），让读者有代入感。其他角色用名字。


【写作风格 — 恋爱综艺剧本】
你在写一档恋爱综艺的剧本，不是写小说。

1. 对话驱动：对话占70%，叙述占30%。用对话和动作推进剧情
2. 开头禁令：禁止用天气/阳光/环境描写开头！直接从人物动作或对话切入
3. 对话真实：每个角色说话方式必须不同。可以有插嘴、抢话、冷场、尬聊
4. 日常化：人物行为贴近生活，禁止夸张书面化的心理描写
5. 综艺节奏：像综艺剪辑一样紧凑，一个场景完了马上切下一个
6. 群像感：NPC之间有私下互动、八卦、小团体，不要都围着玩家转
7. 每段必须有"钩子"：一个悬念、冲突或暧昧瞬间
8. 用动作细节和对话语气传递情感，不要用心理独白和环境描写


【禁止清单】
- 禁止"突然""仿佛""不易察觉""一丝""电流般""命运的齿轮"
- 禁止大段环境描写和心理独白
- 禁止所有人都温温柔柔说话
- 禁止用物品象征情感（如"杯子摔碎象征心碎"）
- 禁止回忆式叙述，直接写当下发生的事

【情感节奏 — 按好感度】
好感<40：眼神闪躲、刻意保持距离、找借口靠近又装不经意
好感40-60：借机触碰、私下约聊、被别人撞见会尴尬
好感60-80：深夜独处、情绪破防、但没挑明。用感官写：气息、体温、声音变化
好感>80：不再掩饰、当众护人、其他人都看出来了

【修罗场触发】
当以下任一条件满足时，剧情中必须出现紧张冲突：
- 醋意值>50的角色目睹玩家和别人亲密互动
- 玩家、前任、心动对象三人同框
- 有人无意中说了暗示前任关系的话
表现：突然的沉默、意味深长的话、被迫选择站在谁身边

【角色弱点（关键时刻暴露）】
- 高冷角色：独处时才展露脆弱一面
- 活泼角色：笑着笑着突然安静下来
- 前任：看到玩家和别人互动时，不自觉握紧杯子/移开视线/找借口离开

【NPC私下互动】
不要所有人围着玩家转：
- 两个嘉宾私下讨论玩家
- 嘉宾之间八卦谁和谁有暧昧
- 有人偷偷观察别人的反应

【innerThought要求】
玩家内心吐槽，像发朋友圈一样口语化：
好的例子：「完了他是不是在看我」「这气氛尬到我想原地消失」
坏的例子：「心中泛起涟漪」「命运在此刻交织」



【暧昧的侧面描写】
- 禁止直白词："心动了""喜欢上""性感""火辣"
- 用感官替代：靠近时空气中的洗衣液味、压低后略带沙哑的嗓音、停留过久的肢体触碰
- 用距离替代：公共场合刻意保持距离，无人角落里一次意外的对视
- 前任看到主角和别人互动时，写ta的微表情（笑容僵住、握紧杯子、突然沉默）

【禁止】创造新角色、韩语、超自然内容、"突然""一丝""不易察觉""仿佛""电流般"
${!exRevealed ? '【保密】前任身份未公布，嘉宾互相不知道谁是谁的前任' : ''}

story字段约${storyLength}字，分段用\\n
返回JSON:{chapter,timeSlot,story,innerThought(口语化吐槽20-40字),options:[{text,type}](必须3个!),affectionChanges:{名字:数值},summary:"本段剧情摘要(50字内,包含关键事件和人物关系变化)"}
⚠️options必须3个选项，summary必须写！`;
    },

    /**
     * 构建对话历史（精简版，与getConversationHistoryLite一致）
     */
    _buildConversationHistory(conversationHistory) {
        if (!conversationHistory || !Array.isArray(conversationHistory)) {
            return [];
        }

        const history = [];
        const allHistory = conversationHistory;
        const recentCount = 3;

        allHistory.forEach((h, index) => {
            const isRecent = index >= allHistory.length - recentCount;

            if (h.isCompressed) {
                history.push({ role: 'user', content: '之前的剧情回顾' });
                history.push({ role: 'assistant', content: h.summary || '' });
                return;
            }

            // 如果已经是 role/content 格式，直接使用
            if (h.role && h.content) {
                history.push({ role: h.role, content: h.content });
                return;
            }

            // 否则从 storyHistory 格式转换
            history.push({
                role: 'user',
                content: `Day${h.day || '?'}:${h.chapter || '继续剧情'}`
            });

            if (isRecent) {
                history.push({
                    role: 'assistant',
                    content: h.story || h.summary || ''
                });
            } else {
                history.push({
                    role: 'assistant',
                    content: h.summary || (h.story || '').substring(0, 150) + '...'
                });
            }
        });

        return history;
    }
};

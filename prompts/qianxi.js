/**
 * prompts/qianxi.js
 * 千禧年婚后模拟器 — 提示词模块
 */

module.exports = {
    gameId: 'qianxi',

    defaults: {
        temperature: 0.8,
        max_tokens: 4096
    },

    /**
     * @param {string} promptType - 'char_gen_1' | 'char_gen_2' | 'opening' | 'story' | 'choice_follow_up'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'char_gen_1':
                return this._charGen1(gameState, params);
            case 'char_gen_2':
                return this._charGen2(gameState, params);
            case 'opening':
                return this._opening(gameState, params);
            case 'story':
                return this._story(gameState, params, conversationHistory, userMessage);
            case 'choice_follow_up':
                return this._choiceFollowUp(gameState, params);
            case 'planning_options':
                return this._planningOptions(gameState, params);
            case 'shop_items':
                return this._shopItems(gameState, params);
            case 'lottery':
                return this._lottery(gameState, params);
            case 'npc_chat':
                return this._npcChat(gameState, params);
            case 'job_listings':
                return this._jobListings(gameState, params);
            case 'training_classes':
                return this._trainingClasses(gameState, params);
            case 'business_options':
                return this._businessOptions(gameState, params);
            case 'property_listings':
                return this._propertyListings(gameState, params);
            case 'vehicle_listings':
                return this._vehicleListings(gameState, params);
            case 'divorce':
                return this._divorce(gameState, params);
            case 'dating':
                return this._dating(gameState, params);
            case 'secret_affair':
                return this._secretAffair(gameState, params);
            case 'next_generation':
                return this._nextGeneration(gameState, params);
            case 'move_city':
                return this._moveCity(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 系统提示词 ====================

    _getSystemPrompt(gameState) {
        const playerGender = gameState.player?.gender === 'female' ? '女' : '男';
        const playerRole = gameState.player?.gender === 'female' ? '妻子' : '丈夫';

        return `你是一个婚后生活模拟游戏的AI叙事者。

【游戏背景】
时代：千禧年（2000年代初）
主题：新婚生活
玩家性别：${playerGender}
玩家角色：${playerRole}

【年代特征 - 必须遵守】
- 通讯：手机未普及，主要用固定电话、BP机
- 娱乐：VCD、录像厅、卡拉OK、《还珠格格》《流星花园》
- 物价：猪肉8元/斤，房价2000元/㎡，月薪1000-5000元
- 交通：自行车为主，私家车是稀罕物
- 网络：拨号上网，网吧开始流行

【写作规则 - 必须遵守】
1. 用"你"作为主角，第二人称，实时视角
2. 每次生成完整故事，不要中途停顿
3. 用具体动作推进剧情，不用抽象描写
4. 情绪用动作、停顿、语气表达，不直接写心理
5. 多写五感细节：看到、听到、闻到、触到
6. 禁用词汇：突然、一丝、不易察觉、仿佛、像...一样、深潭

【事件概率控制】
- 出轨/婚外情：婚后1年内禁止，之后极低概率
- 重大疾病/意外：极低概率，避免游戏过快结束
- 生双胞胎：低概率（5%以下）

【输出格式】
必须返回JSON，用\`\`\`json\`\`\`包裹`;
    },

    // ==================== 写作风格 ====================

    _getWritingStyle(gameState) {
        const userStyle = gameState.settings?.writingStyle?.trim();

        const baseStyle = `晋江都市言情风格，细腻生活化。

【必须遵守】
1. 用具体动作推进剧情，不写"她心里想..."
2. 情绪用动作表达：低头、攥紧袖口、咬嘴唇
3. 多写五感：听到、闻到、触到的细节
4. 对话配合动作，如：（笑了笑）"好啊"

【禁用词汇 - 绝对不能用】
突然、一丝、不禁、不易察觉、仿佛、像...一样、竟然、居然、深潭、虔诚

【禁止开头】
不要用"阳光透过窗帘"这种老套开头`;

        return userStyle ? `${baseStyle}\n用户要求：${userStyle}` : baseStyle;
    },

    // ==================== 辅助函数 ====================

    _getSpouseRole(gameState) {
        return gameState.player?.gender === 'female' ? '丈夫' : '妻子';
    },

    _getPlayerRole(gameState) {
        return gameState.player?.gender === 'female' ? '妻子' : '丈夫';
    },

    _getInLawMother(gameState) {
        return gameState.player?.gender === 'female' ? '婆婆' : '丈母娘';
    },

    _getInLawFather(gameState) {
        return gameState.player?.gender === 'female' ? '公公' : '岳父';
    },

    _getMarriageLength(gameState) {
        const days = gameState.time?.totalDays || 0;
        if (days < 30) return `${days}天`;
        const months = Math.floor(days / 30);
        if (months < 12) return `${months}个月`;
        const years = Math.floor(months / 12);
        const remainMonths = months % 12;
        return remainMonths > 0 ? `${years}年${remainMonths}个月` : `${years}年`;
    },

    _getMarriageStageName(stage) {
        const stages = {
            honeymoon: '蜜月磨合期',
            trust: '信任建立期',
            stable: '稳定发展期',
            family: '家庭成长期',
            mature: '成熟默契期'
        };
        return stages[stage] || '蜜月磨合期';
    },

    // ==================== 生成游戏状态摘要 ====================

    _generateGameStateSummary(gameState) {
        const p = gameState.player || {};
        const h = gameState.husband || {};
        const m = gameState.marriage || {};
        const t = gameState.time || {};

        let summary = `
【时间】${t.year || 2000}年${t.month || 1}月${t.day || 1}日 ${gameState.weather || ''}
【婚龄】${this._getMarriageLength(gameState)}
【地点】${p.currentCity || ''}

【主角】${p.name || ''}，${p.age || 25}岁，${p.job || ''}，月薪${p.salary || 0}元
性格：${(p.personality || []).join('、')}
属性：魅力${p.attributes?.charm || 50} 健康${p.attributes?.health || 50} 情商${p.attributes?.eq || 50} 能力${p.attributes?.ability || 50} 心情${p.attributes?.mood || 50}
`;

        // 技能
        const skillNames = Object.keys(p.skills || {});
        if (skillNames.length > 0) {
            const skillStr = skillNames.map(name => `${name}${p.skills[name]}`).join('、');
            summary += `技能：${skillStr}\n`;
        }

        // 身体状态
        if (p.bodyStatus?.isPregnant) {
            summary += `【怀孕中】第${p.bodyStatus.pregnancyWeek}周\n`;
        }

        summary += `
【${this._getSpouseRole(gameState)}】${h.name || ''}，${h.age || 28}岁，${h.job || ''}，月薪${h.salary || 0}元
性格：${(h.personality || []).join('、')}
${h.isScumbag ? `【注意】有渣男倾向 ${h.scumbagLevel}/100` : ''}

【婚姻】${this._getMarriageStageName(m.stage)}
亲密度：${m.husbandRelation || 75}/100
融洽度：${m.harmony || 70}/100
`;

        // 相关人物
        summary += `\n【相关人物】\n`;

        // 婆家/岳家
        const hf = gameState.husbandFamily || {};
        if (hf.mother && hf.mother.status === '在世') {
            const rel = gameState.relations?.motherInLaw || 50;
            const personality = hf.mother.personality?.join('、') || '';
            summary += `${this._getInLawMother(gameState)}：${hf.mother.name}，关系${rel}，${personality}\n`;
        }
        if (hf.father && hf.father.status === '在世') {
            const rel = gameState.relations?.fatherInLaw || 50;
            const personality = hf.father.personality?.join('、') || '';
            summary += `${this._getInLawFather(gameState)}：${hf.father.name}，关系${rel}，${personality}\n`;
        }

        // 娘家/老家
        const pf = gameState.playerFamily || {};
        if (pf.mother && pf.mother.status === '在世') {
            const rel = gameState.relations?.playerMother || 85;
            const personality = pf.mother.personality?.join('、') || '';
            summary += `妈妈：${pf.mother.name}，关系${rel}，${personality}\n`;
        }
        if (pf.father && pf.father.status === '在世') {
            const rel = gameState.relations?.playerFather || 80;
            const personality = pf.father.personality?.join('、') || '';
            summary += `爸爸：${pf.father.name}，关系${rel}，${personality}\n`;
        }

        // 闺蜜/好友
        const bf = gameState.npcs?.bestFriend;
        if (bf) {
            const rel = gameState.relations?.bestFriend || 80;
            const personality = bf.personality?.join('、') || '';
            summary += `闺蜜：${bf.name}，关系${rel}，${personality}\n`;
        }

        // 子女
        if (gameState.children && gameState.children.length > 0) {
            gameState.children.forEach(child => {
                summary += `子女：${child.name}，${child.age}岁，${child.gender === 'female' ? '女' : '男'}\n`;
            });
        }

        // 宠物
        if (gameState.pets && gameState.pets.length > 0) {
            gameState.pets.forEach(pet => {
                summary += `宠物：${pet.name}（${pet.type}）\n`;
            });
        }

        // 暧昧对象
        if (gameState.secretRelations && gameState.secretRelations.length > 0) {
            gameState.secretRelations.forEach(person => {
                summary += `暧昧：${person.name}，暧昧度${person.intimacy || 0}\n`;
            });
        }

        // 经济
        summary += `\n【经济】家庭存款${gameState.assets?.familyMoney || 0}元，私房钱${gameState.assets?.privateMoney || 0}元\n`;

        // 历史摘要
        if (gameState.historySummary) {
            summary += `\n【历史摘要】${gameState.historySummary}\n`;
        }

        // 近期事件
        if (gameState.storyHistory && gameState.storyHistory.length > 0) {
            summary += `\n【近期】${gameState.storyHistory.slice(-3).join('；')}\n`;
        }

        // 最近聊天记录
        if (gameState.recentChats && gameState.recentChats.length > 0) {
            summary += `\n【最近聊天】\n`;
            gameState.recentChats.forEach(chat => {
                summary += `${chat.time} ${chat.summary}\n`;
            });
        }

        return summary.trim();
    },

    // ==================== 事件触发检查 ====================

    _checkEventTriggers(gameState) {
        const triggers = [];
        const t = gameState.time || {};
        const m = gameState.marriage || {};

        // 结婚纪念日
        if (m.weddingDate && t.month === m.weddingDate.month && t.day === m.weddingDate.day) {
            triggers.push('今天是结婚纪念日！这是非常重要的日子');
        }
        if (m.weddingDate && t.month === m.weddingDate.month && t.day === m.weddingDate.day - 3) {
            triggers.push('三天后就是结婚纪念日了，要不要准备点什么？');
        }

        // 生日
        const birthday = gameState.player?.birthday;
        if (birthday && t.month === birthday.month && t.day === birthday.day) {
            triggers.push('今天是你的生日！');
        }

        // 情人节
        if (t.month === 2 && t.day === 14) {
            triggers.push('情人节到了！这是浪漫的日子');
        }

        // 七夕
        if (t.month === 8 && t.day >= 10 && t.day <= 15) {
            triggers.push('七夕节将至！牛郎织女相会的日子');
        }

        // 春节
        if ((t.month === 1 && t.day >= 25) || (t.month === 2 && t.day <= 5)) {
            triggers.push('春节将至！要讨论回谁家过年、准备年货、发红包等事宜');
        }

        // 中秋节
        if (t.month === 9 && t.day >= 10 && t.day <= 20) {
            triggers.push('中秋节将至！团圆的日子，要不要回家看看父母？');
        }

        // 三八妇女节
        if (t.month === 3 && t.day === 8) {
            triggers.push('妇女节到了，老公会有表示吗？');
        }

        // 母亲节
        if (t.month === 5 && t.day >= 10 && t.day <= 15) {
            triggers.push('母亲节到了，别忘了给妈妈和婆婆准备礼物');
        }

        // 婆媳关系
        const milRelation = gameState.relations?.motherInLaw;
        if (milRelation !== undefined) {
            if (milRelation < 30) {
                triggers.push('婆媳关系非常紧张，可能随时爆发冲突');
            } else if (milRelation < 50) {
                triggers.push('婆媳关系有些僵，需要注意');
            }
        }

        // 夫妻关系
        if (m.husbandRelation < 30) {
            triggers.push('夫妻关系岌岌可危，冷战中，需要认真沟通');
        } else if (m.husbandRelation < 50) {
            triggers.push('夫妻关系出现裂痕，最近常有争吵');
        }

        // 怀孕
        if (gameState.player?.bodyStatus?.isPregnant) {
            const week = gameState.player.bodyStatus.pregnancyWeek;
            if (week <= 12) {
                triggers.push(`怀孕早期第${week}周，可能有孕吐反应，要注意休息`);
            } else if (week <= 28) {
                triggers.push(`怀孕中期第${week}周，状态相对稳定`);
            } else if (week < 38) {
                triggers.push(`怀孕晚期第${week}周，要准备待产包了`);
            } else {
                triggers.push('即将临盆！随时可能生产！');
            }
        }

        // 月事期
        const body = gameState.player?.bodyStatus;
        if (body && !body.isPregnant && body.periodDay <= 7) {
            triggers.push('月事期间，可能情绪波动，身体不适');
        }

        // 经济状况
        if (gameState.assets?.familyMoney < 1000) {
            triggers.push('家庭经济紧张，需要节省开支或想办法增加收入');
        }

        // 时代事件
        const eraEvents = {
            2000: '千禧年到来，全国庆祝新世纪',
            2001: '北京申奥成功，举国欢腾',
            2002: '世界杯中国首次出线',
            2003: 'SARS非典疫情',
            2004: '雅典奥运会刘翔夺金',
            2005: '超级女声万人空巷',
            2006: '青藏铁路通车',
            2007: '嫦娥一号发射，股市疯涨',
            2008: '北京奥运会，汶川大地震',
            2009: '国庆60周年大阅兵'
        };
        const eraEvent = eraEvents[t.year];
        if (eraEvent) {
            triggers.push(`时代背景：${eraEvent}`);
        }

        return triggers;
    },

    // ==================== 步骤1：核心角色生成 ====================

    _charGen1(gameState, params) {
        const playerGender = gameState.player?.gender === 'female' ? '女性' : '男性';
        const openingType = params.openingType || '普通人家';
        const customData = params.customData || '【随机生成】请随机生成有趣的角色设定，人物性格要鲜明';

        const userPrompt = `生成游戏核心角色信息。

【玩家性别】${playerGender}
【开局类型】${openingType}
【玩家自定义】
${customData}

【要求】
1. 玩家性别是${playerGender}，配偶性别相反
2. 工资符合2000年代水平（普通人月薪1000-5000）
3. 所有字段必填，不能为空
4. 如果玩家没指定，你来随机生成合理内容
5. 房子和车辆都要有具体描述

【输出JSON】
\`\`\`json
{
  "player": {
    "name": "2-3字中文名",
    "age": 25,
    "birthday": {"month": 3, "day": 15},
    "height": 162,
    "weight": 48,
    "appearance": "外貌描述30-50字",
    "personality": ["性格1", "性格2"],
    "job": "职业",
    "salary": 2500
  },
  "spouse": {
    "name": "2-3字中文名",
    "age": 28,
    "height": 176,
    "appearance": "外貌描述30-50字",
    "personality": ["性格1", "性格2"],
    "job": "职业",
    "salary": 4000,
    "isScumbag": false,
    "scumbagLevel": 0
  },
  "city": "省市区具体地名",
  "housing": {
    "type": "own或rent",
    "name": "如：温馨两居室",
    "description": "房屋具体描述30-50字，如装修风格、小区环境、面积等",
    "hasLoan": true,
    "monthlyPayment": 1500
  },
  "vehicle": {
    "has": true或false,
    "name": "如：银色桑塔纳、电动自行车",
    "description": "车辆描述20-30字，如新旧、来源、颜色等"
  },
  "familyMoney": 15000,
  "privateMoney": 2000,
  "loveStory": "相遇相恋故事80-120字"
}
\`\`\``;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 步骤2：扩展信息生成 ====================

    _charGen2(gameState, params) {
        const p = gameState.player || {};
        const h = gameState.husband || {};

        const playerName = params.playerName || p.name || '';
        const playerAge = params.playerAge || p.age || 25;
        const playerJob = params.playerJob || p.job || '';
        const spouseName = params.spouseName || h.name || '';
        const spouseAge = params.spouseAge || h.age || 28;
        const spouseJob = params.spouseJob || h.job || '';
        const city = params.city || p.currentCity || '';
        const openingType = params.openingType || '普通人家';
        const customData = params.customData || '';

        const userPrompt = `根据已有角色信息，生成家庭和社交关系。

【已有信息】
玩家：${playerName}，${playerAge}岁，${playerJob}
配偶：${spouseName}，${spouseAge}岁，${spouseJob}
城市：${city}
开局类型：${openingType}

【玩家自定义】
${customData}

【家庭设定要求】
1. 父母状态可以是：在世、已故、离异、失联
2. 大部分情况父母都健在，只有特殊开局或玩家指定才设为已故/离异
3. 性格要鲜明，可以有矛盾冲突
4. 如果父母已故，job填"已故"

【示例】
- 父亲已故多年，母亲独自把孩子拉扯大
- 父母离异，跟着母亲长大
- 孤儿，在福利院长大
- 父母健在但关系紧张

【关系值说明】
0-100，50是中立
- 已故的人不需要关系值
- 关系紧张的可以低于30
- 关系亲密的可以高于80

【输出JSON】
\`\`\`json
{
  "playerFamily": {
    "father": {"name": "姓名", "age": 52, "status": "在世/已故/离异", "job": "职业", "personality": ["性格"]},
    "mother": {"name": "姓名", "age": 50, "status": "在世/已故/离异", "job": "职业", "personality": ["性格"]},
    "siblings": [],
    "background": "家庭背景描述20字"
  },
  "spouseFamily": {
    "father": {"name": "姓名", "age": 55, "status": "在世/已故/离异", "job": "职业", "personality": ["性格"]},
    "mother": {"name": "姓名", "age": 53, "status": "在世/已故/离异", "job": "职业", "personality": ["性格"]},
    "siblings": [],
    "background": "家庭背景描述20字"
  },
  "bestFriend": {
    "name": "姓名",
    "age": 25,
    "job": "职业",
    "personality": ["性格1", "性格2"]
  },
  "relations": {
    "motherInLaw": 50,
    "fatherInLaw": 55,
    "bestFriend": 85,
    "playerMother": 90,
    "playerFather": 85
  },
  "wardrobe": [
    {"name": "家居便装", "icon": "👚", "effect": "舒适"},
    {"name": "外出装", "icon": "👗", "effect": "得体"}
  ],
  "inventory": [
    {"name": "手机", "icon": "📱", "desc": "诺基亚", "category": "工具"}
  ]
}
\`\`\``;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 步骤3：开局剧情生成 ====================

    _opening(gameState, params) {
        const characterSummary = params.characterSummary || '';
        const writingStyle = this._getWritingStyle(gameState);

        const userPrompt = `生成新婚开局剧情。

【角色信息】
${characterSummary}

【人称要求 - 必须遵守！】
用"你"作为主角，第二人称叙事！
正确示范："你看着身边熟睡的他，心里满是幸福..."
错误示范："我看着身边熟睡的他..." <- 不要用"我"！

【写作风格】
${writingStyle}

【内容要求】
1. 用回顾口吻写婚礼刚结束、新生活刚开始的场景
2. 描写心情、期待、和配偶的互动
3. 可以有一个小插曲或小事件
4. 字数400-600字
5. 结尾给2个下一步规划方向

【禁止开头】
不要用"阳光透过窗帘..."这种老套开头

【输出JSON】
\`\`\`json
{
  "story": "开局剧情内容（用"你"作为主角）",
  "choices": ["规划方向1", "规划方向2"]
}
\`\`\``;

        const systemPrompt = this._getSystemPrompt(gameState);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 每日/周/月剧情生成 ====================

    _story(gameState, params, conversationHistory, userMessage) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const gameStateSummary = this._generateGameStateSummary(gameState);
        const triggers = this._checkEventTriggers(gameState);
        const writingStyle = this._getWritingStyle(gameState);

        const timeSpan = params.timeSpan || '今日';
        const playerPlan = params.playerPlan || userMessage || '无特定规划，正常生活';
        const specialSetting = params.specialSetting || gameState.specialSetting || '无';

        const userPrompt = `【当前状态】
${gameStateSummary}

【时间跨度】${timeSpan}

【玩家规划】「${playerPlan}」
本次剧情围绕这个规划展开。

【可能触发的事件】
${triggers.length > 0 ? triggers.join('；') : '无特殊事件'}

【特殊设定】${specialSetting}

【写作风格】${writingStyle}

【要求】
- 字数800-1500字
- 故事讲完整，遇到冲突替玩家合理决定
- 结尾给2个规划选项（5-15字，如"多陪老公"）

【输出JSON】
\`\`\`json
{
  "story": "完整剧情",
  "choices": ["规划1", "规划2"],
  "changes": {"attributes": {}, "skills": {}, "relation": {}, "money": {}},
  "summary": "小结15字"
}
\`\`\``;

        // 构建带历史的消息
        const messages = [
            { role: 'system', content: systemPrompt }
        ];

        // 添加对话历史
        if (conversationHistory && conversationHistory.length > 0) {
            const history = conversationHistory.filter(m => m.role !== 'system').slice(-6);
            messages.push(...history);
        }

        messages.push({ role: 'user', content: userPrompt });

        return messages;
    },

    // ==================== 选择后续 ====================

    _choiceFollowUp(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const gameStateSummary = this._generateGameStateSummary(gameState);
        const writingStyle = this._getWritingStyle(gameState);

        const previousStory = params.previousStory || '';
        const playerChoice = params.playerChoice || '';

        const userPrompt = `【当前状态】
${gameStateSummary}

【之前剧情】
${previousStory}

【玩家选择】${playerChoice}

【写作风格要求】
${writingStyle}

【生成要求】
1. 根据玩家选择，继续并完成这段故事（400-800字）
2. 写出选择带来的后果和角色反应
3. 故事要有结尾感

【输出JSON】
\`\`\`json
{
  "story": "后续剧情",
  "changes": {},
  "summary": "小结（20字内）"
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 规划选项生成 ====================

    _planningOptions(gameState, params) {
        const timeText = params.timeText || '明天';
        const briefStatus = params.briefStatus || '';

        const userPrompt = `根据当前状态，生成3个${timeText}的规划方向。

【当前状态摘要】
${briefStatus}

【要求】
1. 根据当前剧情、关系、状态生成贴合的选项
2. 每个选项10-15字，是方向性的规划
4. 不要固定套路，要根据实际情况变化

【输出JSON】
\`\`\`json
{"options": [{"icon": "💕", "text": "陪老公去医院检查身体"}, {"icon": "💼", "text": "专心工作争取升职"}, {"icon": "🏠", "text": "回娘家看看爸妈"}]}
\`\`\``;

        return [
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 商店商品生成 ====================

    _shopItems(gameState, params) {
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成商店商品：

【城市】${city}
【年代】${year}年

要求：价格符合2000年代，分类包含：日用品、礼物、服装、食品、彩票（2元）

返回JSON：
\`\`\`json
{"items": [{"name": "商品名", "icon": "emoji", "price": 100, "category": "分类", "desc": "描述"}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 彩票开奖 ====================

    _lottery(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `彩票开奖：99%没中或小奖(5-100元)，0.9%中500-5000元，0.1%中大奖。

返回JSON：
\`\`\`json
{"story": "开奖描写50字", "won": true, "amount": 0}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== NPC聊天 ====================

    _npcChat(gameState, params) {
        const contactMethod = params.contactMethod || 'phone';
        const npcInfo = params.npcInfo || '';
        const chatContext = params.chatContext || '';
        const message = params.message || '';
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `【${contactMethod === 'phone' ? '打电话' : '发短信'}聊天】

对方信息：${npcInfo}

最近聊天：
${chatContext || '（刚开始聊天）'}

玩家新消息：「${message}」

【回复要求】
1. 根据NPC性格和关系亲密度生成回复
2. 像真人发短信，分成2-4条短消息
3. 每条消息5-30字，口语化、自然
4. 如果是配偶，可以有昵称、撒娇等亲密表达

【输出JSON】
\`\`\`json
{
    "replies": ["第一条消息", "第二条消息"],
    "relationChange": 0,
    "mood": "开心"
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 招聘信息生成 ====================

    _jobListings(gameState, params) {
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;
        const education = params.education || gameState.player?.education || '大专';
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成3-5个招聘信息：

【城市】${city}
【年代】${year}年
【玩家学历】${education}

工资符合2000年代水平。

返回JSON：
\`\`\`json
{"jobs": [{"name": "职位", "icon": "emoji", "salary": 2000, "desc": "要求/描述"}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 培训班生成 ====================

    _trainingClasses(gameState, params) {
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成3-5个培训班：

【城市】${city}
【年代】${year}年

包含：驾校、电脑、厨艺、化妆、英语等，价格符合2000年代。

返回JSON：
\`\`\`json
{"classes": [{"name": "培训班名", "icon": "emoji", "cost": 500, "duration": "2个月", "skill": "技能名", "skillPoint": 20}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 创业选项生成 ====================

    _businessOptions(gameState, params) {
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成3-5个创业选项：

【城市】${city}
【年代】${year}年

从摆地摊到开店，成本不同风险不同。

返回JSON：
\`\`\`json
{"options": [{"name": "项目名", "icon": "emoji", "cost": 5000, "desc": "描述", "riskLevel": "低/中/高"}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 房源生成 ====================

    _propertyListings(gameState, params) {
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成3-5个房源（买/租）：

【城市】${city}
【年代】${year}年

价格符合2000年代房价水平。

返回JSON：
\`\`\`json
{"properties": [{"name": "房源名", "icon": "🏠", "type": "buy/rent", "price": 100000, "monthlyRent": 800, "size": "80平", "desc": "描述"}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 车辆选项生成 ====================

    _vehicleListings(gameState, params) {
        const year = params.year || gameState.time?.year || 2000;
        const systemPrompt = this._getSystemPrompt(gameState);

        const userPrompt = `生成3-5个车辆选项：

【年代】${year}年

包含自行车、电动车、摩托车、汽车，价格符合2000年代。

返回JSON：
\`\`\`json
{"vehicles": [{"name": "车名", "icon": "🚗", "price": 50000, "desc": "描述"}]}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 离婚处理 ====================

    _divorce(gameState, params) {
        const playerRole = this._getPlayerRole(gameState);
        const spouseRole = this._getSpouseRole(gameState);
        const systemPrompt = this._getSystemPrompt(gameState);

        const playerName = params.playerName || gameState.player?.name || '';
        const playerAge = params.playerAge || gameState.player?.age || 25;
        const spouseName = params.spouseName || gameState.husband?.name || '';
        const husbandRelation = params.husbandRelation || gameState.marriage?.husbandRelation || 50;
        const familyMoney = params.familyMoney || gameState.assets?.familyMoney || 0;
        const childrenInfo = params.childrenInfo || '';

        const userPrompt = `处理离婚事件：

【夫妻情况】
${playerRole}：${playerName}，${playerAge}岁
${spouseRole}：${spouseName}
亲密度：${husbandRelation}
家庭存款：${familyMoney}元
${childrenInfo}

生成离婚结果：财产分割、子女抚养权、剧情描写。

返回JSON：
\`\`\`json
{
    "story": "离婚过程描写200字",
    "playerGets": 0.5,
    "childrenToPlayer": true,
    "alimony": 500
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 相亲 ====================

    _dating(gameState, params) {
        const playerGender = gameState.player?.gender === 'female' ? '女性' : '男性';
        const systemPrompt = this._getSystemPrompt(gameState);

        const playerName = params.playerName || gameState.player?.name || '';
        const playerAge = params.playerAge || gameState.player?.age || 25;
        const playerJob = params.playerJob || gameState.player?.job || '';
        const city = params.city || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;

        const userPrompt = `为离异${playerGender}安排相亲对象：

【玩家】${playerName}，${playerAge}岁，${playerJob}
【城市】${city}
【年代】${year}年

生成1个相亲对象。

返回JSON：
\`\`\`json
{
    "name": "名字",
    "age": 30,
    "job": "职业",
    "salary": 5000,
    "personality": ["性格1", "性格2"],
    "appearance": "外貌描述",
    "background": "背景介绍",
    "story": "相亲场景描写200字"
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 暧昧关系 ====================

    _secretAffair(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const playerName = params.playerName || gameState.player?.name || '';

        const userPrompt = `发展一段婚外暧昧关系：

【玩家】${playerName}，已婚
【对象】某个暧昧对象

生成暧昧发展的场景。

返回JSON：
\`\`\`json
{
    "person": {"name": "名字", "age": 30, "job": "职业", "appearance": "外貌"},
    "story": "暧昧场景200字",
    "riskLevel": 10,
    "moralCost": 5
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 传代 ====================

    _nextGeneration(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);

        const playerName = params.playerName || gameState.player?.name || '';
        const playerAge = params.playerAge || gameState.player?.age || 25;
        const childName = params.childName || '';
        const childAge = params.childAge || 18;
        const childGender = params.childGender || 'female';

        const userPrompt = `传代：玩家切换到下一代

【当前玩家】${playerName}，${playerAge}岁
【继承人】${childName}，${childAge}岁，${childGender === 'female' ? '女' : '男'}

生成传代剧情和新的人生设定。

返回JSON：
\`\`\`json
{
    "story": "传代剧情200字",
    "newPlayer": {
        "personality": ["性格1", "性格2"],
        "job": "职业",
        "salary": 3000,
        "appearance": "外貌描述"
    },
    "inheritance": 50000
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    },

    // ==================== 搬家 ====================

    _moveCity(gameState, params) {
        const systemPrompt = this._getSystemPrompt(gameState);
        const currentCity = params.currentCity || gameState.player?.currentCity || '';
        const year = params.year || gameState.time?.year || 2000;

        const userPrompt = `搬家到新城市：

【当前城市】${currentCity}
【年代】${year}年

生成3个可以搬去的城市选项。

返回JSON：
\`\`\`json
{
    "cities": [
        {"name": "北京市朝阳区", "desc": "首都，机会多", "livingCost": "高"},
        {"name": "深圳市南山区", "desc": "特区，发展快", "livingCost": "高"},
        {"name": "成都市武侯区", "desc": "宜居，慢生活", "livingCost": "中"}
    ]
}
\`\`\``;

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ];
    }
};

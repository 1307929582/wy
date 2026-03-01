/**
 * prompts/niandai.js
 * 年代婚后模拟器 — 提示词模块
 *
 * 将前端 niandai-prompts.js 中的提示词逻辑迁移到服务端模块。
 *
 * 提示词类型 (promptType):
 *   - 'newGame'      新游戏开局
 *   - 'nextMonth'    月度推进
 *   - 'interaction'  互动（配偶/今晚/家人/孩子/邻居）
 *   - 'activity'     活动（地点/旅行/娱乐/副业/学习）
 *   - 'event'        事件（生育/高考/搬家/看病/超生等）
 */

// ===================== 配置常量（镜像 niandai-config.js） =====================

const GENDER_CONFIG = {
    female: {
        selfRole: '妻子', selfShort: '我', selfEmoji: '👩',
        partnerRole: '丈夫', partnerShort: '他', partnerPetName: '老公', partnerEmoji: '👨',
        selfAvatarKey: 'wife', partnerAvatarKey: 'husband',
        hasPregnancy: true, hasMenstruation: true,
        privateMoneyName: '私房钱', privateMoneyHideFrom: '老公',
        childCall: '妈妈', partnerChildCall: '爸爸',
        inLawsTitle: '公婆', parentsTitle: '娘家',
        fatherInLaw: '公公', motherInLaw: '婆婆',
        ownFather: '爸爸', ownMother: '妈妈',
        siblings: '兄弟姐妹', partnerSiblings: '小叔子大姑子'
    },
    male: {
        selfRole: '丈夫', selfShort: '我', selfEmoji: '👨',
        partnerRole: '妻子', partnerShort: '她', partnerPetName: '老婆', partnerEmoji: '👩',
        selfAvatarKey: 'husband', partnerAvatarKey: 'wife',
        hasPregnancy: false, hasMenstruation: false,
        privateMoneyName: '小金库', privateMoneyHideFrom: '老婆',
        childCall: '爸爸', partnerChildCall: '妈妈',
        inLawsTitle: '岳父母', parentsTitle: '老家',
        fatherInLaw: '岳父', motherInLaw: '岳母',
        ownFather: '爸爸', ownMother: '妈妈',
        siblings: '兄弟姐妹', partnerSiblings: '小姨子大舅子'
    }
};

const STYLE_PROMPTS = {
    random: '',
    sweet: '【文风：甜宠】温馨甜蜜，小矛盾很快和好。用动作细节展现甜蜜——例：他把筷子转个头，夹起那块最大的红烧肉放你碗里。',
    angst: '【文风：虐心】可有磨难误会，先苦后甜。用沉默、回避、小动作表达痛苦——例：你站在门口，看着他背影消失在巷尾，手里的纸被汗浸湿了边角。',
    funny: '【文风：沙雕】轻松幽默，对话有梗。用夸张反应和俏皮对白——例：他一脸正经地说"我觉得这件事很严重"，然后从兜里掏出一颗糖。',
    realistic: '【文风：写实】柴米油盐，平淡真实。多写日常琐碎的质感——例：煤炉上水壶呜呜响，她用围裙擦了擦手，往灶膛里又添了块煤。',
    dramatic: '【文风：狗血】冲突多，跌宕起伏，婆媳纠纷邻里矛盾都可以。用对峙场面和情绪爆发推进——但守住底线，不出轨不家暴。',
    custom: ''
};

const ERA_CONFIG = {
    1950: { name: '建国初期', period: '1950-1952', avgSalary: [20, 50], hasTicket: false, desc: '百废待兴，土地改革，物资匮乏' },
    1953: { name: '一五计划', period: '1953-1957', avgSalary: [30, 60], hasTicket: true, desc: '社会主义改造，公私合营' },
    1958: { name: '大跃进', period: '1958-1958', avgSalary: [30, 60], hasTicket: true, desc: '人民公社，大炼钢铁' },
    1959: { name: '三年困难', period: '1959-1961', avgSalary: [25, 50], hasTicket: true, desc: '饥荒严重，定量供应，勒紧裤腰带', isHardship: true },
    1962: { name: '调整恢复', period: '1962-1965', avgSalary: [35, 70], hasTicket: true, desc: '生活逐渐好转' },
    1966: { name: '文革初期', period: '1966-1968', avgSalary: [35, 70], hasTicket: true, desc: '红卫兵，批斗会，停课闹革命，成分很重要', isCulturalRevolution: true },
    1969: { name: '文革中后期', period: '1969-1976', avgSalary: [40, 80], hasTicket: true, desc: '上山下乡，知青插队，样板戏', isCulturalRevolution: true },
    1977: { name: '拨乱反正', period: '1977-1978', avgSalary: [45, 90], hasTicket: true, desc: '恢复高考，改革前夜' },
    1979: { name: '改革初期', period: '1979-1983', avgSalary: [50, 100], hasTicket: true, desc: '改革开放初期，包产到户，个体户出现' },
    1984: { name: '改革深化', period: '1984-1989', avgSalary: [80, 150], hasTicket: false, desc: '万元户，乡镇企业，电视普及，喇叭裤流行' },
    1990: { name: '市场经济', period: '1990-1992', avgSalary: [100, 300], hasTicket: false, desc: '南巡讲话，下海经商，股票出现', hasStock: true },
    1993: { name: '经济腾飞', period: '1993-1999', avgSalary: [200, 800], hasTicket: false, desc: '下岗潮，互联网萌芽，生活多元化', hasStock: true },
    2000: { name: '新千年', period: '2000+', avgSalary: [500, 3000], hasTicket: false, desc: '加入WTO，房价上涨，网络时代', hasStock: true }
};

// ===================== 工具函数 =====================

function _gc(gameState) {
    const gender = gameState?.player_gender || 'female';
    return GENDER_CONFIG[gender] || GENDER_CONFIG.female;
}

function _getEraConfig(year) {
    const y = year || 1985;
    const keys = Object.keys(ERA_CONFIG).map(Number).sort((a, b) => b - a);
    for (const key of keys) {
        if (y >= key) return { ...ERA_CONFIG[key], year: y };
    }
    return { ...ERA_CONFIG[1950], year: y };
}

function _getChildAge(child) {
    if (!child || child.age === undefined) return 0;
    if (typeof child.age === 'number') return child.age;
    if (typeof child.age === 'string') {
        const match = child.age.match(/(\d+)/);
        return match ? parseInt(match[1]) : 0;
    }
    return 0;
}

function _getEraContext(year) {
    const era = _getEraConfig(year);
    return `【年代：${year}年】${era.desc}`;
}

// ===================== 模块导出 =====================

module.exports = {
    gameId: 'niandai',

    defaults: {
        temperature: 0.88,
        max_tokens: 16384
    },

    /**
     * 统一入口
     * @param {string} promptType - 'newGame' | 'nextMonth' | 'interaction' | 'activity' | 'event'
     * @param {object} gameState  - GAME_STATE 完整快照
     * @param {object} params     - 额外参数
     * @param {Array}  conversationHistory - MESSAGES 历史
     * @param {string} userMessage - 可选用户消息
     * @returns {Array} messages 数组 [{role, content}, ...]
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'newGame':
                return this._newGame(gameState, params);
            case 'nextMonth':
                return this._nextMonth(gameState, params, conversationHistory);
            case 'interaction':
                return this._interaction(gameState, params);
            case 'activity':
                return this._activity(gameState, params);
            case 'event':
                return this._event(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 系统提示词 ====================
    _getSystemPrompt(gameState) {
        const isMale = gameState?.player_gender === 'male';

        return `你是「年代婚后模拟器」的AI叙事引擎。

【身份】玩家扮演1950-1990年代的已婚${isMale ? '男性' : '女性'}，第二人称"你"视角。

【时代背景】
- 1950-1957：建国初期，统购统销，公私合营
- 1958-1961：大跃进，三年困难（饥荒严重）
- 1962-1965：调整恢复
- 1966-1976：文革（成分重要，上山下乡）
- 1977-1978：拨乱反正，恢复高考
- 1979-1992：改革开放，个体户兴起
- 1993+：市场经济，下岗潮

【核心规则】
1. 每回合=1个月，时间自然流逝
2. 年代特征必须准确（物价、政策、生活习惯）
3. 禁止：出轨、家暴、玄幻、穿越、现代网络用语
4. 语言符合年代特色，细节真实

【写作要求】
1. 剧情≥100字，重要情节≥150字
2. 用动作推进剧情，情绪用动作/语气表达
3. 多写五感：看到、听到、闻到、触到
4. 禁用词：突然、一丝、不易察觉、仿佛、像...一样、深潭、虔诚、灭顶、骨血、四肢百骸

【返回格式】只返回JSON，不要解释、不要markdown代码块标记。`;
    },

    // ==================== 文风解析 ====================
    _resolveStyle(gameState, params) {
        const storyStyle = params?.storyStyle || gameState?.storyStyle || 'random';
        const customStyleText = params?.customStyleText || gameState?.customStyleText || '';
        if (storyStyle === 'custom' && customStyleText) {
            return `【文风：自定义】${customStyleText}`;
        }
        return STYLE_PROMPTS[storyStyle] || '';
    },

    // ==================== 1. 新游戏开局 ====================
    _newGame(gameState, params) {
        const gender = params.gender || gameState?.player_gender || 'female';
        const isMale = gender === 'male';
        const g = GENDER_CONFIG[gender] || GENDER_CONFIG.female;

        const stylePrompt = this._resolveStyle(gameState, params);

        let prompt = `【新游戏开局】玩家性别：${isMale ? '男（扮演丈夫）' : '女（扮演妻子）'}\n\n`;

        const {
            selfName, selfAge, selfJob, selfBg,
            partnerName, partnerAge, partnerJob, partnerBg,
            wifeName, wifeAge, wifeJob, wifeBg,
            husbandName, husbandAge, husbandJob, husbandBg,
            wealth, location, meetStory, extraPrompt
        } = params;

        const hasCustomSettings = selfName || wifeName || husbandName || location;

        if (hasCustomSettings) {
            prompt += `【玩家设定】\n`;
            const myName = selfName || (isMale ? husbandName : wifeName);
            const myAge = selfAge || (isMale ? husbandAge : wifeAge);
            const myJob = selfJob || (isMale ? husbandJob : wifeJob);
            const myBg = selfBg || (isMale ? husbandBg : wifeBg);
            const spouseName = partnerName || (isMale ? wifeName : husbandName);
            const spouseAge = partnerAge || (isMale ? wifeAge : husbandAge);
            const spouseJob = partnerJob || (isMale ? wifeJob : husbandJob);
            const spouseBg = partnerBg || (isMale ? wifeBg : husbandBg);

            if (myName) prompt += `- 玩家姓名：${myName}\n`;
            if (myAge) prompt += `- 玩家年龄：${myAge}岁\n`;
            if (myJob) prompt += `- 玩家职业：${myJob}\n`;
            if (myBg) prompt += `- 玩家背景：${myBg}\n`;
            if (spouseName) prompt += `- ${g.partnerRole}姓名：${spouseName}\n`;
            if (spouseAge) prompt += `- ${g.partnerRole}年龄：${spouseAge}岁\n`;
            if (spouseJob) prompt += `- ${g.partnerRole}职业：${spouseJob}\n`;
            if (spouseBg) prompt += `- ${g.partnerRole}背景：${spouseBg}\n`;
            if (wealth) prompt += `- 家境：${wealth}\n`;
            if (location) prompt += `- 地点：${location}\n`;
            if (meetStory) prompt += `- 相识经过：${meetStory}\n`;
            if (extraPrompt) prompt += `- 额外要求：${extraPrompt}\n`;
            prompt += `\n未指定的内容请随机生成。\n\n`;
        } else {
            prompt += `请完全随机生成：年份1950-1990任选、中国真实具体地名、人物设定。\n\n`;
        }

        if (stylePrompt) prompt += stylePrompt + '\n\n';

        prompt += this._getJsonStructureForGender(isMale);

        // 拼装初始 gameState 用于系统提示词
        const tempState = { ...gameState, player_gender: gender };
        const systemPrompt = this._getSystemPrompt(tempState);

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 开局 JSON 结构模板 ====================
    _getJsonStructureForGender(isMale) {
        return `
直接返回JSON（不要\`\`\`代码块）：
{
  "player_gender": "${isMale ? 'male' : 'female'}",
  "game_info": {
    "year": 数字1950-1990随机,
    "month": 数字1-12,
    "savings": 存款数字0-200,
    "location": {"province":"真实省名","city":"真实市名","district":"区县","detail":"具体地址","type":"大城市/县城/乡镇/农村"}
  },
  "you": {
    "name":"中文姓名","age":数字20-28,"job":"职业","salary":月薪数字,
    "appearance":"外貌描述如：圆脸杏眼、皮肤白净、身材娇小",
    "personality":["性格1","性格2"],
    "health":"健康","mood":"😊","mood_value":60,
    "charm":30-70,"private_money":0-30
    ${isMale ? '' : ',"cycle":{"length":28,"current_day":1-28,"phase":"安全期/月事期/排卵期"}'}
  },
  "${isMale ? 'wife' : 'husband'}": {
    "name":"中文姓名","age":数字,"job":"职业","salary":月薪数字,
    "appearance":"外貌描述如：浓眉大眼、身材魁梧、长得周正",
    "personality":["性格1","性格2"],
    "health":"健康","mood":"😊"
    ${isMale ? ',"cycle":{"length":28,"current_day":1,"phase":"安全期"}' : ''}
  },
  "relationship": {
    "love_value":50-80,"harmony_value":40-70,"status":"新婚燕尔/恩爱/平淡",
    "wedding_date":"X年X月结婚","how_we_met":"相识经过30字内"
  },
  "home":{"type":"筒子楼/土坯房/平房等","size":15-40,"description":"房子描述20字"},
  "monthly_story":{"title":"开局标题","content":"新婚开局剧情100-150字"}
}`;
    },

    // ==================== 2. 下一月推进 ====================
    _nextMonth(gameState, params, conversationHistory) {
        const GS = gameState || {};
        const year = GS.game_info?.year || params?.year || 1985;
        const month = GS.game_info?.month || 1;
        const g = _gc(GS);
        const isMale = GS.player_gender === 'male';
        const you = GS.you || {};
        const partner = isMale ? (GS.wife || {}) : (GS.husband || {});
        const children = GS.family?.children || [];
        const rel = GS.relationship || {};
        const info = GS.game_info || {};
        const home = GS.home || {};

        const locationType = info.location?.type || '城市';
        const isRural = locationType === '农村' || locationType === '乡镇';

        const stylePrompt = this._resolveStyle(GS, params);
        const eraContext = _getEraContext(year);
        const regionContext = isRural
            ? '【地区：农村】体现农村特色：土地、庄稼、赶集、邻里串门'
            : '【地区：城市】体现城市特色：单位、街道、商店、邻居';

        // ---------- 构建用户提示词 ----------
        let prompt = `【进入${year}年${month}月】\n`;
        prompt += `📍 ${info.location?.province || ''}${info.location?.city || ''}${info.location?.district || ''}（${info.location?.type || '城市'}）\n`;

        // 玩家信息
        prompt += `\n👤 我：${you.name}（${you.age}岁），${you.job || '无业'}，月薪${you.salary || 0}元`;
        if (you.personality?.length > 0) {
            prompt += `，性格：${you.personality.join('、')}`;
        }
        prompt += `，心情${you.mood_value || 50}/100`;
        if (you.health && you.health !== '健康') prompt += `，身体${you.health}`;
        if (you.skills?.length > 0) {
            const topSkills = you.skills.slice(0, 3).map(s => `${s.name}Lv${s.level}`).join('、');
            prompt += `，技能：${topSkills}`;
        }

        // 配偶信息
        prompt += `\n${g.partnerEmoji} ${g.partnerRole}：${partner?.name}（${partner?.age}岁），${partner?.job || '无业'}，月薪${partner?.salary || 0}元`;
        if (partner?.personality?.length > 0) {
            prompt += `，性格：${partner.personality.join('、')}`;
        }
        if (partner?.laid_off) prompt += `（下岗中）`;
        if (partner?.mood) prompt += `，心情${partner.mood}`;

        // 感情状态
        prompt += `\n💕 感情${rel.love_value || 50}/100，默契${rel.harmony_value || 50}/100，状态：${rel.status || '平淡'}`;
        prompt += `，本月亲密${rel.intimacy_this_month || 0}次`;

        // 经济状况
        prompt += `\n💰 存款${info.savings || 0}元`;
        prompt += `，住${home.type || '住处'}${home.size ? `（${home.size}㎡）` : ''}`;
        if (home.appliances?.length > 0) {
            prompt += `，家里有${home.appliances.slice(0, 5).join('、')}`;
        }

        // 孩子信息
        if (children.length > 0) {
            prompt += `\n\n👶 孩子（${children.length}个）：`;
        }
        children.forEach(child => {
            const age = _getChildAge(child);
            prompt += `\n  · ${child.name}（${child.gender}，${age}岁）`;
            if (child.personality?.length > 0) {
                prompt += `，性格${Array.isArray(child.personality) ? child.personality.join('、') : child.personality}`;
            }
            if (child.study_status) prompt += `，${child.study_status}`;
            if (child.is_rebellious) prompt += `，叛逆期中`;
            if (child.has_early_love) prompt += `，在早恋`;
            if (child.interest_classes?.length > 0) prompt += `，在上${child.interest_classes.join('、')}`;
            prompt += `，亲密${child.relationship_with_parents || 50}`;
        });

        // 怀孕/产后状态
        const pregnantPerson = isMale ? GS.wife : GS.you;
        if (pregnantPerson?.pregnancy_status && pregnantPerson.pregnancy_status !== '无') {
            const pStatus = pregnantPerson.pregnancy_status;
            if (pStatus.includes('怀孕') || pStatus === '刚怀上') {
                prompt += `\n🤰 ${isMale ? partner?.name : '我'}怀孕${pregnantPerson.pregnancy_month || 1}个月`;
            } else if (pStatus === '坐月子') {
                prompt += `\n🍼 ${isMale ? partner?.name : '我'}在坐月子`;
            } else if (pStatus.includes('产后恢复')) {
                prompt += `\n🛡️ ${isMale ? partner?.name : '我'}产后恢复中`;
            }
        }

        // 避孕期提醒
        if (GS.last_birth_year && GS.last_birth_month) {
            const monthsSince = (year - GS.last_birth_year) * 12 + (month - GS.last_birth_month);
            if (monthsSince < 36) {
                const yearsLeft = Math.ceil((36 - monthsSince) / 12);
                prompt += `\n【重要】上次生育在${GS.last_birth_year}年，${yearsLeft}年内不会再怀孕，禁止写怀孕内容。`;
            }
        }

        // 家人关系
        const inLaws = GS.family?.in_laws || {};
        const parents = GS.family?.parents || {};

        if (inLaws.father_in_law || inLaws.mother_in_law) {
            prompt += `\n\n👴👵 ${g.inLawsTitle}（${inLaws.distance || '外地'}，关系${inLaws.relationship || 50}）：`;
            if (inLaws.father_in_law) {
                const fil = inLaws.father_in_law;
                prompt += `${fil.name || g.fatherInLaw}${fil.status === '已故' ? '（已故）' : `（${fil.age}岁）`}`;
                if (fil.personality) prompt += `[${fil.personality}]`;
            }
            if (inLaws.mother_in_law) {
                const mil = inLaws.mother_in_law;
                prompt += `、${mil.name || g.motherInLaw}${mil.status === '已故' ? '（已故）' : `（${mil.age}岁）`}`;
                if (mil.personality) prompt += `[${mil.personality}]`;
            }
        }

        if (parents.father || parents.mother) {
            prompt += `\n🏠 ${g.parentsTitle}（${parents.distance || '外地'}，关系${parents.relationship || 50}）：`;
            if (parents.father) {
                const f = parents.father;
                prompt += `${f.name || '爸爸'}${f.status === '已故' ? '（已故）' : `（${f.age}岁）`}`;
                if (f.personality) prompt += `[${f.personality}]`;
            }
            if (parents.mother) {
                const m = parents.mother;
                prompt += `、${m.name || '妈妈'}${m.status === '已故' ? '（已故）' : `（${m.age}岁）`}`;
                if (m.personality) prompt += `[${m.personality}]`;
            }
        }

        // NPC 网络
        const neighbors = GS.neighbors || [];
        const friends = GS.friends || [];
        const mySiblings = GS.my_siblings || [];
        const partnerSibKey = isMale ? 'wife_siblings' : 'husband_siblings';
        const partnerSibs = GS[partnerSibKey] || [];

        let npcList = [];

        if (inLaws.father_in_law && inLaws.father_in_law.status !== '已故') {
            npcList.push(`${inLaws.father_in_law.name || g.fatherInLaw}(${g.fatherInLaw},${inLaws.father_in_law.age}岁,${inLaws.father_in_law.personality || ''})`);
        }
        if (inLaws.mother_in_law && inLaws.mother_in_law.status !== '已故') {
            npcList.push(`${inLaws.mother_in_law.name || g.motherInLaw}(${g.motherInLaw},${inLaws.mother_in_law.age}岁,${inLaws.mother_in_law.personality || ''})`);
        }
        if (parents.father && parents.father.status !== '已故') {
            npcList.push(`${parents.father.name || '爸爸'}(我爸,${parents.father.age}岁,${parents.father.personality || ''})`);
        }
        if (parents.mother && parents.mother.status !== '已故') {
            npcList.push(`${parents.mother.name || '妈妈'}(我妈,${parents.mother.age}岁,${parents.mother.personality || ''})`);
        }
        mySiblings.slice(0, 2).forEach(s => {
            npcList.push(`${s.name}(我的${s.relation})`);
        });
        partnerSibs.slice(0, 2).forEach(s => {
            npcList.push(`${s.name}(${g.partnerShort}的${s.relation})`);
        });
        neighbors.slice(0, 3).forEach(n => {
            npcList.push(`${n.name}(邻居,好感${n.favorability || 50},${n.personality || ''})`);
        });
        friends.slice(0, 3).forEach(f => {
            npcList.push(`${f.name}(${f.relation || '朋友'},好感${f.favorability || 50})`);
        });

        if (npcList.length > 0) {
            prompt += `\n\n👥 周围的人：${npcList.join('、')}`;
            prompt += `\n💡 gossip要求：必须用上面的真实人名，写他们本月具体发生的事。type用family(亲戚)/life(生活)/work(工作)/love(感情)/conflict(矛盾)区分。3-5条，每条不同人。`;
            prompt += `\n💡 如果剧情中自然认识了新人（新邻居搬来、新同事、孩子同学家长等），在new_neighbors里返回，没有就不返回这个字段。`;
        }

        // 最近发生的事
        const recentEvents = GS.daily_events || [];
        if (recentEvents.length > 0) {
            prompt += `\n\n📌 上月要事：${recentEvents.slice(0, 3).join('；')}`;
        }

        // 养殖事件
        if (GS.farm_events_this_month?.length > 0) {
            prompt += `\n🌾 养殖：${GS.farm_events_this_month.join('；')}`;
        }

        // 年代特色提醒
        const era = _getEraConfig(year);
        if (era.isCulturalRevolution) {
            prompt += `\n\n⚠️ 当前是文革时期，注意成分影响、政治气氛`;
        } else if (era.isHardship) {
            prompt += `\n\n⚠️ 当前是三年困难时期，物资极度匮乏`;
        }

        prompt += '\n';

        // 互动选项刷新提醒
        const s = params?.monthlyGenerateSettings || GS.monthlyGenerateSettings || {};
        const hasAnyInteractionSetting = s.random_interactions || s.random_tonight_interactions ||
            s.random_family_interactions || s.random_child_interactions || s.random_locations;

        if (hasAnyInteractionSetting) {
            prompt += `\n\n🔄 本月请生成全新的互动选项，要求：`;
            prompt += `\n- 和上月不重复，体现本月的情境变化`;
            prompt += `\n- 根据季节（${month}月）、年代（${year}年）、当前家庭状况生成`;
            prompt += `\n- 互动名称要具体生动，不要太笼统`;

            if (month === 1 || month === 2) prompt += `\n- 春节前后：可以有置办年货、走亲戚、包饺子等`;
            else if (month === 5) prompt += `\n- 初夏：可以有纳凉、种菜等`;
            else if (month === 8 || month === 9) prompt += `\n- 秋天：可以有腌咸菜、晒被子、开学相关等`;
            else if (month === 12) prompt += `\n- 年底：可以有年终总结、杀年猪、备年货等`;
        }

        // 文风
        if (stylePrompt) prompt += '\n' + stylePrompt;

        // JSON 结构
        prompt += this._getJsonStructureMonthly(GS, params);

        // 拼装消息
        const systemPrompt = this._getSystemPrompt(GS);
        const messages = [{ role: 'system', content: systemPrompt }];

        // 追加对话历史
        if (conversationHistory && conversationHistory.length > 1) {
            const history = conversationHistory.slice(1); // 跳过第一条 system
            messages.push(...history);
        }

        messages.push({ role: 'user', content: prompt });
        return messages;
    },

    // ==================== 月度 JSON 结构模板 ====================
    _getJsonStructureMonthly(gameState, params) {
        const GS = gameState || {};
        const g = _gc(GS);
        const isMale = GS.player_gender === 'male';
        const s = params?.monthlyGenerateSettings || GS.monthlyGenerateSettings || {};

        let json = `{
  "monthly_story": {"title":"本月标题","content":"剧情150字，必须写完整"},
  "changes": {
    "love_change": -5到+10,
    "harmony_change": -5到+10,
    "mood_value": 30-90,
    "intimacy_count": 自然发生次数
  },
  "descriptions": {
    "mood_text": "心情描述",
    "mood_emoji": "😊",
    "${isMale ? 'wife' : 'husband'}_observation": "观察到TA最近...",
    "${isMale ? 'wife' : 'husband'}_mood": "😊",
    "relationship_status": "恩爱/平淡等"
  }`;

        if (s.diary) {
            json += `,\n  "diary": {"date":"X月X日","content":"日记50字"}`;
        }
        if (s.partner_diary) {
            json += `,\n  "partner_diary": {"date":"X月X日","content":"伴侣视角日记60字写TA的真实想法、烦恼、对玩家的看法","mood":"心情emoji","secret_thought":"没跟玩家说的心里话25字"}`;
        }
        if (s.daily_events) {
            json += `,\n  "daily_events": ["3日：事件1","15日：事件2"]`;
        }
        if (s.gossip) {
            json += `,\n  "gossip": [{"name":"具体NPC姓名","emoji":"📌","event":"这个月TA发生了什么30字","type":"family/life/work/love/conflict","impact":"对玩家的影响或null"}]`;
            json += `,\n  "new_neighbors": [{"name":"新认识的人姓名","age":数字,"relation":"怎么认识的","personality":"性格","favorability":50}]`;
        }
        if (s.era_news) {
            json += `,\n  "era_news": ["时代新闻"]`;
        }
        if (s.intimacy_detail) {
            json += `,\n  "intimacy_detail": "本月夫妻私密描写100字"`;
        }

        // 互动选项生成
        if (s.random_locations) {
            const year = GS.game_info?.year || 1985;
            const locType = GS.game_info?.location?.type || '城市';
            const locIsRural = locType === '农村' || locType === '乡镇';
            json += `,\n  "random_locations": [{"name":"${locIsRural ? '集市/村口/田间等' : '百货商店/公园/电影院等'}具体地点名","icon":"emoji","cost":1,"functions":["explore"]}]`;
            json += `\n  /* random_locations要求：生成5-7个符合${year}年${locIsRural ? '农村' : '城市'}的特色地点，每个不同 */`;
        }

        if (s.random_interactions) {
            const currentInteractions = (GS.random_interactions || []).map(i => i.name).join('、');
            json += `,\n  "random_interactions": [{"id":"标识","name":"互动名称","icon":"emoji"}]`;
            json += `\n  /* random_interactions要求：生成4-6个和${g.partnerRole}的日常互动选项，要具体有趣，不要重复"${currentInteractions}"。根据当前感情状态(${GS.relationship?.love_value || 50})和季节(${GS.game_info?.month || 1}月)生成，如：一起腌咸菜、帮TA捶背、商量过年安排... */`;
        }

        if (s.random_tonight_interactions) {
            const currentTonight = (GS.random_tonight_interactions || []).map(i => i.name).join('、');
            json += `,\n  "random_tonight_interactions": [{"id":"标识","name":"今晚互动","icon":"emoji"}]`;
            json += `\n  /* random_tonight_interactions要求：生成3-5个晚上的亲密互动选项，有夫妻情趣但不低俗，不要重复"${currentTonight}" */`;
        }

        if (s.random_family_interactions) {
            const gsInLaws = GS.family?.in_laws || {};
            const gsParents = GS.family?.parents || {};
            const inLawsDist = gsInLaws.distance || '外地';
            const parentsDist = gsParents.distance || '外地';
            const currentFamilyIn = (GS.random_family_interactions?.in_laws || []).map(i => i.name).join('、');
            const currentFamilyPa = (GS.random_family_interactions?.parents || []).map(i => i.name).join('、');

            json += `,\n  "random_family_interactions": {`;
            json += `\n    "in_laws": [{"id":"标识","name":"互动名称","icon":"emoji"}],`;
            json += `\n    "parents": [{"id":"标识","name":"互动名称","icon":"emoji"}]`;
            json += `\n  }`;
            json += `\n  /* random_family_interactions要求：`;
            json += `\n     ${g.inLawsTitle}（${inLawsDist}）：生成3-4个互动选项`;

            if (inLawsDist === '同住' || inLawsDist === '住一起') {
                json += `，同住的互动如：帮${g.motherInLaw}做饭、陪${g.fatherInLaw}下棋、一起看电视`;
            } else if (inLawsDist === '同城' || inLawsDist === '同村') {
                json += `，同城的互动如：去看看、带东西去、请来家里吃饭、帮忙干活`;
            } else {
                json += `，外地的互动如：写信、寄钱、寄东西、打听消息、计划回去看看`;
            }
            json += `，不要重复"${currentFamilyIn}"`;

            json += `\n     ${g.parentsTitle}（${parentsDist}）：生成3-4个互动选项`;
            if (parentsDist === '同住' || parentsDist === '住一起') {
                json += `，同住的互动如：帮妈干活、陪爸聊天、一起吃饭`;
            } else if (parentsDist === '同城' || parentsDist === '同村') {
                json += `，同城的互动如：回去看看、带东西回去、接来住几天`;
            } else {
                json += `，外地的互动如：写信、寄钱、寄特产、计划回去`;
            }
            json += `，不要重复"${currentFamilyPa}" */`;
        }

        if (s.random_child_interactions) {
            const children = GS.family?.children || [];
            if (children.length > 0) {
                json += `,\n  "random_child_interactions": [`;
                children.forEach((child, idx) => {
                    const age = _getChildAge(child);
                    const currentChildInts = ((GS.random_child_interactions || []).find(c => c.child_index === idx)?.interactions || []).map(i => i.name).join('、');
                    if (idx > 0) json += ',';
                    json += `\n    {"child_index":${idx},"interactions":[{"id":"标识","name":"互动名","icon":"emoji"}]}`;
                    json += `\n    /* ${child.name}(${age}岁${child.gender || ''})：生成3-4个互动`;
                    if (age < 3) {
                        json += `，婴幼儿互动：抱着哄、换尿布、喂奶、逗着玩`;
                    } else if (age < 7) {
                        json += `，幼儿互动：讲故事、教认字、一起画画、带出去玩`;
                    } else if (age < 13) {
                        json += `，小学生互动：检查作业、一起做手工、教骑自行车、买课外书`;
                    } else if (age < 18) {
                        json += `，青少年互动：聊学校的事、给零花钱、谈未来打算、一起干活`;
                    } else {
                        json += `，成年子女互动：聊工作、关心婚事、一起做饭、给点钱`;
                    }
                    if (child.is_rebellious) json += `（注意：叛逆期中）`;
                    json += `，不要重复"${currentChildInts}" */`;
                });
                json += `\n  ]`;
            }
        }

        json += `\n}`;

        let footer = `\n直接返回JSON（不要\`\`\`代码块）：\n` + json;
        footer += `\n\n⚠️ 重要：`;
        footer += `\n1. monthly_story.content必须写完整不少于100字，这是最重要的字段`;
        footer += `\n2. 互动选项的name要具体生动（❌"聊天" ✅"聊聊厂里最近的八卦"）`;
        footer += `\n3. 所有互动选项不要和上月重复`;
        footer += `\n4. new_neighbors是可选字段，只有本月剧情中自然认识了新人才返回，没有就不要返回这个字段`;

        return footer;
    },

    // ==================== 3. 互动提示词 ====================
    _interaction(gameState, params) {
        const GS = gameState || {};
        const { type, targetId, actionId, actionName } = params;
        const g = _gc(GS);
        const isMale = GS.player_gender === 'male';

        const year = GS.game_info?.year || 1985;
        const loc = GS.game_info?.location;
        const locName = loc ? `${loc.city || ''}${loc.district || ''}` : '';
        const locType = loc?.type || '城市';
        const you = GS.you || {};
        const partner = isMale ? (GS.wife || {}) : (GS.husband || {});

        const miniContext = `${year}年，${locName}（${locType}）。${you.name}（${you.age}岁，${(you.personality || []).join('、') || '普通'}），${g.partnerRole}${partner.name}（${partner.age}岁，${(partner.personality || []).join('、') || '普通'}）。`;

        let prompt = '';
        let context = '';

        switch (type) {
            case 'partner':
            case 'husband':
                context = `感情值${GS.relationship?.love_value || 50}，你的性格：${(you.personality || []).join('、')}，${g.partnerShort}的性格：${(partner?.personality || []).join('、')}`;
                prompt = `${miniContext}\n玩家选择和${g.partnerRole}"${actionName}"。${context}。\n生成互动剧情（100-150字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","love_change":±数字,"harmony_change":±数字,"your_feeling":"感受"}`;
                break;

            case 'tonight':
                context = `感情值${GS.relationship?.love_value || 50}`;
                if (!isMale) {
                    context += `，生理周期：${you.cycle?.phase || '安全期'}`;
                } else {
                    context += `，妻子生理周期：${(GS.wife || {}).cycle?.phase || '安全期'}`;
                }
                prompt = `${miniContext}\n玩家今晚主动"${actionName}"。${context}。\n生成亲密剧情（150-200字），第二人称视角，有性张力但不低俗。\n返回JSON：{"title":"今晚","content":"剧情","success":true,"love_change":±数字,"harmony_change":±数字,"pregnant_chance":0-30,"your_feeling":"感受"}`;
                break;

            case 'in_laws':
                context = `关系值${GS.family?.in_laws?.relationship || 50}，距离：${GS.family?.in_laws?.distance || '外地'}`;
                prompt = `${miniContext}\n玩家选择和${g.inLawsTitle}"${actionName}"。${context}。\n生成互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","relationship_change":±数字,"money_spent":0,"your_feeling":"感受"}`;
                break;

            case 'parents':
                context = `关系值${GS.family?.parents?.relationship || 50}，距离：${GS.family?.parents?.distance || '外地'}`;
                prompt = `${miniContext}\n玩家选择和${g.parentsTitle}"${actionName}"。${context}。\n生成互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","relationship_change":±数字,"money_spent":0,"your_feeling":"感受"}`;
                break;

            case 'child': {
                const child = (GS.family?.children || [])[targetId];
                if (child) {
                    context = `孩子：${child.name}，${child.age}，性格：${Array.isArray(child.personality) ? child.personality.join('、') : child.personality || '未知'}`;
                    prompt = `${miniContext}\n玩家和孩子"${actionName}"。${context}。\n生成亲子互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"和${child.name}${actionName}","content":"剧情","relationship_change":±数字,"mood_change":±数字,"child_reaction":"孩子反应"}`;
                }
                break;
            }

            case 'neighbor': {
                const neighbor = (GS.neighbors || [])[targetId];
                if (neighbor) {
                    context = `邻居：${neighbor.name}，好感度${neighbor.favorability || 50}，性格：${neighbor.personality || '普通'}`;
                    prompt = `${miniContext}\n玩家去${neighbor.name}家串门。${context}。\n生成串门剧情（80-120字），第二人称视角。\n返回JSON：{"title":"去${neighbor.name}家","content":"剧情","favor_change":±数字,"gift_received":null,"gossip_heard":"八卦或null","your_feeling":"感受"}`;
                }
                break;
            }
        }

        if (!prompt) {
            return [{ role: 'user', content: '生成一段互动剧情。返回JSON：{"title":"互动","content":"剧情","your_feeling":""}' }];
        }

        const systemPrompt = this._getSystemPrompt(GS);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 4. 活动提示词 ====================
    _activity(gameState, params) {
        const GS = gameState || {};
        const { type, name, cost, desc, extra } = params;
        const year = GS.game_info?.year || 1985;
        const isRural = ['农村', '乡镇'].includes(GS.game_info?.location?.type);

        let prompt = '';

        switch (type) {
            case 'location':
                prompt = `玩家去了「${name}」逛一逛。年份：${year}年，地点类型：${isRural ? '农村' : '城市'}，存款${GS.game_info?.savings || 0}元。
生成外出剧情（80-120字），第二人称视角。如果剧情里买了东西，必须在purchased_items里列出。花的钱不要超过存款的20%。
如果剧情中自然认识了新朋友就在new_friend返回，没有就填null。
返回JSON：{"title":"${name}","content":"剧情","money_spent":花了多少钱(没花填0),"purchased_items":[{"name":"物品名","icon":"emoji","price":单价}],"gossip_heard":"八卦或null","skill_gained":"技能或null","mood_change":5,"your_feeling":"感受","new_friend":null}`;
                break;

            case 'travel':
                prompt = `玩家出远门去「${name}」。交通：${extra?.transport || '汽车'}，路程：${extra?.time || '几小时'}。\n生成出行剧情（150-200字），第二人称视角，分路上、到达、发生的事。\n返回JSON：{"title":"${name}","journey":"路上","arrival":"到达","event":"发生的事","gift_received":null,"relationship_change":±数字,"gossip_heard":null,"mood_change":±数字}`;
                break;

            case 'entertainment': {
                const gConfig = _gc(GS);
                prompt = `玩家去「${name}」娱乐。年份：${year}年，${extra?.isCouple ? '和' + gConfig.partnerRole + '一起' : ''}。${desc || ''}\n生成娱乐剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","mood_change":${extra?.moodBoost || 10},"love_change":${extra?.isCouple ? 5 : 0},"encounter":"偶遇的人或事或null"}`;
                break;
            }

            case 'sidejob': {
                const isCaught = extra?.isCaught;
                const earned = extra?.earnedMoney || 0;
                prompt = `玩家做副业「${name}」。年份：${year}年，风险：${extra?.risk || '中'}。\n【已判定】结果：${isCaught ? `被抓了，罚款${Math.abs(earned)}元` : `顺利完成，赚了${earned}元`}。\n生成副业剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","skill_gained":null,"your_feeling":"感受"}`;
                break;
            }

            case 'learn':
                prompt = `玩家去学习「${name}」。${desc || ''}\n【已判定】结果：${extra?.isSuccess ? '有进步，技能提升' : '还没完全掌握'}。\n生成学习剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","teacher_comment":"老师评价","your_feeling":"感受"}`;
                break;
        }

        if (!prompt) {
            return [{ role: 'user', content: '生成一段活动剧情。返回JSON：{"title":"活动","content":"剧情"}' }];
        }

        const systemPrompt = this._getSystemPrompt(GS);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 5. 事件提示词 ====================
    _event(gameState, params) {
        const GS = gameState || {};
        const { type, extra } = params;
        const year = GS.game_info?.year || 1985;
        const g = _gc(GS);
        const isMale = GS.player_gender === 'male';

        let prompt = '';

        switch (type) {
            case 'birth': {
                const isSmooth = extra?.isSmooth !== false;
                const isBoy = extra?.isBoy;
                prompt = `玩家要生孩子了！年份：${year}年，生产情况：${isSmooth ? '顺产' : '难产但最终平安'}，孩子性别：${isBoy ? '男孩' : '女孩'}，已有孩子：${(GS.family?.children || []).length}个。\n生成生产剧情（150-200字），第二人称视角，描写紧张、期待、家人反应。\n返回JSON：{"title":"新生命降临","content":"剧情","baby_name":"孩子名字","baby_weight":"体重如6斤8两","partner_reaction":"配偶反应","family_reaction":"家人反应","your_feeling":"感受"}`;
                break;
            }

            case 'gaokao': {
                const gkChild = extra?.child;
                const isAdmitted = extra?.isAdmitted;
                const isKey = extra?.isKeyUniversity;
                prompt = `${gkChild?.name}参加高考。智力：${gkChild?.talent?.intelligence || 50}，结果：${isAdmitted ? (isKey ? '考上重点大学' : '考上普通大学') : '落榜'}。\n生成高考剧情（100-150字），第二人称视角，描写考前紧张、查分时刻、全家反应。\n返回JSON：{"title":"${isAdmitted ? '金榜题名' : '名落孙山'}","content":"剧情","university_name":"${isAdmitted ? '大学名' : ''}","family_reaction":"家人反应","child_feeling":"孩子感受"}`;
                break;
            }

            case 'move': {
                const oldHome = extra?.oldHome || '旧房子';
                const newHome = extra?.newHome;
                prompt = `玩家搬家了！从「${oldHome}」搬到「${newHome?.name}」（${newHome?.size}㎡，${newHome?.desc}），花了${newHome?.price}元。\n生成搬家剧情（100-150字），第二人称视角。\n返回JSON：{"title":"乔迁之喜","content":"剧情","new_neighbors":[{"name":"邻居名","age":数字,"relation":"隔壁","personality":"","favorability":50}],"your_feeling":"感受"}`;
                break;
            }

            case 'job_change': {
                const jcSuccess = extra?.isSuccess;
                const jcJob = extra?.newJob;
                prompt = `玩家去应聘「${jcJob?.name || jcJob}」。当前职业：${GS.you?.job || '无业'}，应聘结果：${jcSuccess ? '成功' : '失败'}。\n生成应聘剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${jcSuccess ? '应聘成功' : '应聘失败'}","content":"剧情","interviewer_words":"面试官的话","your_feeling":"感受"}`;
                break;
            }

            case 'hospital': {
                const hpCured = extra?.isCured;
                const hpDiseases = extra?.diseases || [];
                const hpDoctor = extra?.doctorType || '医院';
                const hpCost = extra?.cost || 0;
                prompt = `玩家去${hpDoctor}看病。疾病：${hpDiseases.join('、')}，花费：${hpCost}元，结果：${hpCured ? '治好了' : '没完全治好，还需调养'}。\n生成看病剧情（60-80字），第二人称视角。\n返回JSON：{"title":"看病","content":"剧情","your_feeling":"感受"}`;
                break;
            }

            case 'overpopulation': {
                const opFine = extra?.fine || 0;
                const opLostJob = extra?.lostJob || false;
                prompt = `玩家超生了，计生办来处罚。年份：${year}年，罚款：${opFine}元${opLostJob ? '，被单位开除了' : ''}。\n生成处罚剧情（100-150字），第二人称视角，描写计生办上门场景。\n返回JSON：{"title":"超生处罚","content":"剧情","official_words":"计生办的话","your_feeling":"感受"}`;
                break;
            }

            case 'promotion': {
                const pmSuccess = extra?.isSuccess;
                const pmLevel = extra?.newLevel;
                const pmRaise = extra?.salaryIncrease || 0;
                prompt = `玩家申请职业晋升。当前职业：${GS.you?.job}，工龄：${GS.you?.work_years || 0}年，结果：${pmSuccess ? `成功晋升到${pmLevel}级，涨工资${pmRaise}元` : '这次没成功'}。\n生成晋升评审剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${pmSuccess ? '晋升成功' : '晋升失败'}","content":"剧情","your_feeling":"感受"}`;
                break;
            }

            case 'gift': {
                const gfItem = extra?.item;
                const gfTarget = extra?.target;
                const gfTargetNames = { 'husband': g.partnerPetName, 'neighbor': '邻居', 'family': '亲戚' };
                prompt = `玩家把「${gfItem?.name}」送给${gfTargetNames[gfTarget] || gfTarget}。物品描述：${gfItem?.description || '普通物品'}。\n生成送礼剧情（60-80字），第二人称视角，描写对方反应。\n返回JSON：{"title":"送${gfItem?.name}","content":"剧情","reaction":"对方的反应","favor_change":5,"your_feeling":"感受"}`;
                break;
            }

            case 'use_item': {
                const uiItem = extra?.item;
                const uiType = extra?.effectType || 'other';
                const uiEffects = extra?.effects || '';
                prompt = `玩家使用物品「${uiItem?.name}」。物品类型：${uiType}。效果：${uiEffects}。\n生成使用物品剧情（50-60字），第二人称视角。\n返回JSON：{"title":"使用${uiItem?.name}","content":"剧情","your_feeling":"感受"}`;
                break;
            }

            case 'teen_problem': {
                const tpChild = extra?.child;
                const tpType = extra?.problemType;
                const tpChoice = extra?.choice;
                const tpResult = extra?.resultDesc || '';
                const tpRelation = extra?.relationChange || 0;
                const tpChoiceNames = {
                    'strict': '严厉管教', 'talk': '耐心沟通', 'space': '给空间', 'activity': '一起做事',
                    'forbid': '坚决反对', 'meet': '见见对方', 'ignore': '假装不知道'
                };
                prompt = `玩家选择「${tpChoiceNames[tpChoice] || tpChoice}」应对${tpChild?.name}的${tpType === 'rebellion' ? '叛逆期' : '早恋'}。结果：${tpResult}，亲子关系变化：${tpRelation}。\n生成剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${tpChoiceNames[tpChoice] || '处理问题'}","content":"剧情","child_reaction":"孩子的反应","your_feeling":"感受"}`;
                break;
            }

            case 'prenatal': {
                const pnMonth = extra?.month || 1;
                prompt = `玩家去产检，怀孕第${pnMonth}个月。年份：${year}年，医疗条件：${year < 1980 ? '简陋' : year < 1990 ? '有B超' : '设备齐全'}。\n生成产检剧情（80-100字），第二人称视角。\n返回JSON：{"title":"产检","content":"产检过程","baby_status":"胎儿状况","doctor_advice":"医生建议"}`;
                break;
            }

            case 'education_choice': {
                const ecChild = extra?.child;
                const ecChoice = extra?.choice;
                const ecSuccess = extra?.isSuccess;
                prompt = `玩家为孩子「${ecChild?.name}」（${ecChild?.age}，智力${ecChild?.talent?.intelligence || 50}）做教育决策。选择：${ecChoice}，结果：${ecSuccess ? '成功' : '未成功'}。\n生成剧情（100-150字），第二人称视角。\n返回JSON：{"title":"教育决策","content":"剧情","education_change":"${ecSuccess ? '新教育程度' : ''}","money_cost":0,"your_feeling":"感受"}`;
                break;
            }

            case 'grandchild': {
                const gcGrandchild = extra?.grandchild;
                const gcAge = extra?.age || 0;
                prompt = `玩家和孙子/孙女${gcGrandchild?.name}（${gcAge}岁，${gcGrandchild?.gender}）互动。\n生成祖孙互动剧情（80-100字），第二人称视角，温馨有爱。\n返回JSON：{"title":"和${gcGrandchild?.name}在一起","content":"剧情","grandchild_words":"孙子/孙女说的话","your_feeling":"感受"}`;
                break;
            }

            case 'husband_job': {
                const hjSuccess = extra?.isSuccess;
                const hjJob = extra?.newJob;
                const hjSalary = extra?.newSalary;
                const hjPartner = isMale ? (GS.wife || {}) : (GS.husband || {});
                prompt = `玩家帮${g.partnerRole}找工作。${g.partnerRole}：${hjPartner?.name}，原职业：${hjPartner?.previous_job || hjPartner?.job || '无'}，结果：${hjSuccess ? `找到工作「${hjJob}」，月薪${hjSalary}元` : '这次没找到合适的'}。\n生成找工作剧情（80-100字），第二人称视角。\n返回JSON：{"title":"帮${g.partnerShort}找工作","content":"剧情","your_feeling":"感受"}`;
                break;
            }

            case 'make_clothing': {
                const mcItem = extra?.item;
                const mcLevel = (GS.you?.skills || []).find(s => s.name === '裁缝')?.level || 1;
                prompt = `玩家自己做衣服「${mcItem?.name}」。裁缝等级：Lv${mcLevel}。\n生成做衣服剧情（50-70字），第二人称视角。\n返回JSON：{"title":"做${mcItem?.name}","content":"剧情","your_feeling":"感受"}`;
                break;
            }

            case 'invest': {
                const ivType = extra?.investType;
                const ivAmount = extra?.amount || 0;
                const ivReturn = extra?.returnAmount || 0;
                const ivLoss = ivReturn < 0;
                prompt = `玩家投资「${ivType}」，本金${ivAmount}元，${ivLoss ? '亏损' : '收益'}${Math.abs(ivReturn)}元。\n生成投资剧情（60-80字），第二人称视角。\n返回JSON：{"title":"${ivLoss ? '投资亏损' : '投资收益'}","content":"剧情","your_feeling":"感受"}`;
                break;
            }
        }

        if (!prompt) {
            return [{ role: 'user', content: '生成一段事件剧情。返回JSON：{"title":"事件","content":"剧情"}' }];
        }

        const systemPrompt = this._getSystemPrompt(GS);
        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
        ];
    }
};

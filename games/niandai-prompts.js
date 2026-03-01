/**
 * ========================================
 * 📁 niandai-prompts.js
 * 📌 年代婚后模拟器 - AI提示词系统
 * ========================================
 *
 * 【本文件包含】
 * 1. getSystemPrompt()           - 系统提示词（AI角色设定）
 * 2. buildPrompt(type, params)    - 统一提示词构建入口
 * 3. getEraContextForPrompt()     - 年代上下文
 * 4. buildNewGamePrompt()         - 新游戏开局提示词
 * 5. getJsonStructureForGender()  - 开局JSON结构模板
 * 6. buildNextMonthPrompt()       - 下一月提示词
 * 7. getJsonStructureMonthly()    - 月度JSON结构模板
 * 8. buildInteractionPrompt()     - 互动提示词（配偶/今晚/家人/孩子/邻居）
 * 9. buildActivityPromptNew()     - 活动提示词（地点/旅行/娱乐/副业/学习）
 * 10. buildEventPrompt()          - 事件提示词（生育/高考/搬家/看病/超生等）
 *
 * 【依赖关系】
 * - 需要 niandai-config.js（GENDER_CONFIG, STYLE_PROMPTS, getEraConfig, getChildAge 等）
 * - 需要主文件的全局变量：GAME_STATE, STORY_STYLE, CUSTOM_STYLE_TEXT,
 *   MONTHLY_GENERATE_SETTINGS, gc()
 *
 * 【被谁使用】
 * - callAI()          调用 getSystemPrompt(), buildPrompt('newGame'/'nextMonth')
 * - callAISimple()    调用 buildPrompt('interaction'/'activity'/'event')
 * - startRandomGame() 调用 buildPrompt('newGame')
 * - nextMonth()       调用 buildPrompt('nextMonth')
 * - 各互动函数        调用 buildPrompt('interaction'/...)
 */

// ========================================
// 1. 系统提示词（AI角色设定）
// ========================================
function getSystemPrompt() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';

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
}

// ========================================
// 2. 统一提示词构建入口
// ========================================
/**
 * 构建各类提示词
 * @param {string} type - 类型：newGame/nextMonth/interaction/activity/event
 * @param {Object} params - 参数对象
 * @returns {string} 构建好的提示词
 */
function buildPrompt(type, params = {}) {
    const year = GAME_STATE?.game_info?.year || params.year || 1985;
    const month = GAME_STATE?.game_info?.month || 1;
    const locationType = GAME_STATE?.game_info?.location?.type || '城市';
    const isRural = locationType === '农村' || locationType === '乡镇';

    let stylePrompt = '';
    if (STORY_STYLE === 'custom' && CUSTOM_STYLE_TEXT) {
        stylePrompt = `【文风：自定义】${CUSTOM_STYLE_TEXT}`;
    } else if (STYLE_PROMPTS[STORY_STYLE]) {
        stylePrompt = STYLE_PROMPTS[STORY_STYLE];
    }

    const eraContext = getEraContextForPrompt(year);
    const regionContext = isRural ? '【地区：农村】体现农村特色：土地、庄稼、赶集、邻里串门' : '【地区：城市】体现城市特色：单位、街道、商店、邻居';

    switch (type) {
        case 'newGame':
            return buildNewGamePrompt(params, stylePrompt, eraContext);
        case 'nextMonth':
            return buildNextMonthPrompt(params, stylePrompt, eraContext, regionContext);
        case 'interaction':
            return buildInteractionPrompt(params);
        case 'activity':
            return buildActivityPromptNew(params);
        case 'event':
            return buildEventPrompt(params);
        default:
            return '';
    }
}

// ========================================
// 3. 年代上下文
// ========================================
function getEraContextForPrompt(year) {
    const era = getEraConfig(year);
    return `【年代：${year}年】${era.desc}`;
}

// ========================================
// 4. 新游戏开局提示词
// ========================================
function buildNewGamePrompt(params, stylePrompt, eraContext) {
    const gender = params.gender || GAME_STATE?.player_gender || 'female';
    const isMale = gender === 'male';
    const g = GENDER_CONFIG[gender];

    let prompt = `【新游戏开局】玩家性别：${isMale ? '男（扮演丈夫）' : '女（扮演妻子）'}\n\n`;

    const { selfName, selfAge, selfJob, selfBg, partnerName, partnerAge, partnerJob, partnerBg,
        wifeName, wifeAge, wifeJob, wifeBg, husbandName, husbandAge, husbandJob, husbandBg,
        wealth, location, meetStory, extraPrompt } = params;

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

    prompt += getJsonStructureForGender(isMale);

    return prompt;
}

// ========================================
// 5. 开局JSON结构模板
// ========================================
function getJsonStructureForGender(isMale) {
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
}


// ========================================
// 6. 下一月提示词
// ========================================
function buildNextMonthPrompt(params, stylePrompt, eraContext, regionContext) {
    const year = GAME_STATE?.game_info?.year || 1985;
    const month = GAME_STATE?.game_info?.month || 1;
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const you = GAME_STATE.you || {};
    const partner = isMale ? GAME_STATE.wife : GAME_STATE.husband;
    const children = GAME_STATE.family?.children || [];
    const rel = GAME_STATE.relationship || {};
    const info = GAME_STATE.game_info || {};
    const home = GAME_STATE.home || {};

    // ========== 基本信息 ==========
    let prompt = `【进入${year}年${month}月】\n`;
    prompt += `📍 ${info.location?.province || ''}${info.location?.city || ''}${info.location?.district || ''}（${info.location?.type || '城市'}）\n`;

    // ========== 玩家信息 ==========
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

    // ========== 配偶信息 ==========
    prompt += `\n${g.partnerEmoji} ${g.partnerRole}：${partner?.name}（${partner?.age}岁），${partner?.job || '无业'}，月薪${partner?.salary || 0}元`;
    if (partner?.personality?.length > 0) {
        prompt += `，性格：${partner.personality.join('、')}`;
    }
    if (partner?.laid_off) prompt += `（下岗中）`;
    if (partner?.mood) prompt += `，心情${partner.mood}`;

    // ========== 感情状态 ==========
    prompt += `\n💕 感情${rel.love_value || 50}/100，默契${rel.harmony_value || 50}/100，状态：${rel.status || '平淡'}`;
    prompt += `，本月亲密${rel.intimacy_this_month || 0}次`;

    // ========== 经济状况 ==========
    prompt += `\n💰 存款${info.savings || 0}元`;
    prompt += `，住${home.type || '住处'}${home.size ? `（${home.size}㎡）` : ''}`;
    if (home.appliances?.length > 0) {
        prompt += `，家里有${home.appliances.slice(0, 5).join('、')}`;
    }

    // ========== 孩子信息 ==========
    if (children.length > 0) {
        prompt += `\n\n👶 孩子（${children.length}个）：`;
    }
    children.forEach(child => {
        const age = getChildAge(child);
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

    // ========== 怀孕/产后状态 ==========
    const pregnantPerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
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
    if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
        const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
            (month - GAME_STATE.last_birth_month);
        if (monthsSince < 36) {
            const yearsLeft = Math.ceil((36 - monthsSince) / 12);
            prompt += `\n【重要】上次生育在${GAME_STATE.last_birth_year}年，${yearsLeft}年内不会再怀孕，禁止写怀孕内容。`;
        }
    }

    // ========== 家人关系 ==========
    const inLaws = GAME_STATE.family?.in_laws || {};
    const parents = GAME_STATE.family?.parents || {};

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

        // ========== NPC网络（让世界活起来） ==========
    const neighbors = GAME_STATE.neighbors || [];
    const friends = GAME_STATE.friends || [];
    const mySiblings = GAME_STATE.my_siblings || [];
    const partnerSibKey = isMale ? 'wife_siblings' : 'husband_siblings';
    const partnerSibs = GAME_STATE[partnerSibKey] || [];
    const inLawsNpc = GAME_STATE.family?.in_laws || {};
    const parentsNpc = GAME_STATE.family?.parents || {};

    let npcList = [];

    if (inLawsNpc.father_in_law && inLawsNpc.father_in_law.status !== '已故') {
        npcList.push(`${inLawsNpc.father_in_law.name || g.fatherInLaw}(${g.fatherInLaw},${inLawsNpc.father_in_law.age}岁,${inLawsNpc.father_in_law.personality || ''})`);
    }
    if (inLawsNpc.mother_in_law && inLawsNpc.mother_in_law.status !== '已故') {
        npcList.push(`${inLawsNpc.mother_in_law.name || g.motherInLaw}(${g.motherInLaw},${inLawsNpc.mother_in_law.age}岁,${inLawsNpc.mother_in_law.personality || ''})`);
    }
    if (parentsNpc.father && parentsNpc.father.status !== '已故') {
        npcList.push(`${parentsNpc.father.name || '爸爸'}(我爸,${parentsNpc.father.age}岁,${parentsNpc.father.personality || ''})`);
    }
    if (parentsNpc.mother && parentsNpc.mother.status !== '已故') {
        npcList.push(`${parentsNpc.mother.name || '妈妈'}(我妈,${parentsNpc.mother.age}岁,${parentsNpc.mother.personality || ''})`);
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


    // ========== 最近发生的事 ==========
    const recentEvents = GAME_STATE.daily_events || [];
    if (recentEvents.length > 0) {
        prompt += `\n\n📌 上月要事：${recentEvents.slice(0, 3).join('；')}`;
    }

    // ========== 养殖事件 ==========
    if (GAME_STATE.farm_events_this_month?.length > 0) {
        prompt += `\n🌾 养殖：${GAME_STATE.farm_events_this_month.join('；')}`;
    }

    // ========== 年代特色提醒 ==========
    const era = getEraConfig(year);
    if (era.isCulturalRevolution) {
        prompt += `\n\n⚠️ 当前是文革时期，注意成分影响、政治气氛`;
    } else if (era.isHardship) {
        prompt += `\n\n⚠️ 当前是三年困难时期，物资极度匮乏`;
    }

    prompt += '\n';

    // ========== 互动选项刷新提醒 ==========
    const s = MONTHLY_GENERATE_SETTINGS;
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

    // ========== 文风 ==========
    if (stylePrompt) prompt += '\n' + stylePrompt;

    // ========== JSON结构 ==========
    prompt += getJsonStructureMonthly();

    return prompt;
}

// ========================================
// 7. 月度JSON结构模板
// ========================================
function getJsonStructureMonthly() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const s = MONTHLY_GENERATE_SETTINGS;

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

    // ========== 互动选项生成（加强指令） ==========
    if (s.random_locations) {
        const year = GAME_STATE?.game_info?.year || 1985;
        const locType = GAME_STATE?.game_info?.location?.type || '城市';
        const isRural = locType === '农村' || locType === '乡镇';
        json += `,\n  "random_locations": [{"name":"${isRural ? '集市/村口/田间等' : '百货商店/公园/电影院等'}具体地点名","icon":"emoji","cost":1,"functions":["explore"]}]`;
        json += `\n  /* random_locations要求：生成5-7个符合${year}年${isRural ? '农村' : '城市'}的特色地点，每个不同 */`;
    }

    if (s.random_interactions) {
        // 告诉AI当前选项
        const currentInteractions = (GAME_STATE?.random_interactions || []).map(i => i.name).join('、');
        json += `,\n  "random_interactions": [{"id":"标识","name":"互动名称","icon":"emoji"}]`;
        json += `\n  /* random_interactions要求：生成4-6个和${g.partnerRole}的日常互动选项，要具体有趣，不要重复"${currentInteractions}"。根据当前感情状态(${GAME_STATE?.relationship?.love_value || 50})和季节(${GAME_STATE?.game_info?.month || 1}月)生成，如：一起腌咸菜、帮TA捶背、商量过年安排... */`;
    }

    if (s.random_tonight_interactions) {
        const currentTonight = (GAME_STATE?.random_tonight_interactions || []).map(i => i.name).join('、');
        json += `,\n  "random_tonight_interactions": [{"id":"标识","name":"今晚互动","icon":"emoji"}]`;
        json += `\n  /* random_tonight_interactions要求：生成3-5个晚上的亲密互动选项，有夫妻情趣但不低俗，不要重复"${currentTonight}" */`;
    }

    if (s.random_family_interactions) {
        const inLaws = GAME_STATE?.family?.in_laws || {};
        const parents = GAME_STATE?.family?.parents || {};
        const inLawsDist = inLaws.distance || '外地';
        const parentsDist = parents.distance || '外地';
        const currentFamilyIn = (GAME_STATE?.random_family_interactions?.in_laws || []).map(i => i.name).join('、');
        const currentFamilyPa = (GAME_STATE?.random_family_interactions?.parents || []).map(i => i.name).join('、');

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
        const children = GAME_STATE?.family?.children || [];
        if (children.length > 0) {
            json += `,\n  "random_child_interactions": [`;
            children.forEach((child, idx) => {
                const age = parseInt(child.age) || 0;
                const currentChildInts = ((GAME_STATE?.random_child_interactions || []).find(c => c.child_index === idx)?.interactions || []).map(i => i.name).join('、');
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
}


// ========================================
// 8. 互动提示词
// ========================================
function buildInteractionPrompt(params) {
    const { type, targetId, actionId, actionName } = params;
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';

    const year = GAME_STATE?.game_info?.year || 1985;
    const loc = GAME_STATE?.game_info?.location;
    const locName = loc ? `${loc.city || ''}${loc.district || ''}` : '';
    const locType = loc?.type || '城市';
    const you = GAME_STATE.you || {};
    const partner = isMale ? (GAME_STATE.wife || {}) : (GAME_STATE.husband || {});

    const miniContext = `${year}年，${locName}（${locType}）。${you.name}（${you.age}岁，${(you.personality || []).join('、') || '普通'}），${g.partnerRole}${partner.name}（${partner.age}岁，${(partner.personality || []).join('、') || '普通'}）。`;

    let prompt = '';
    let context = '';

    switch (type) {
        case 'partner':
        case 'husband':
            context = `感情值${GAME_STATE?.relationship?.love_value || 50}，你的性格：${(you.personality || []).join('、')}，${g.partnerShort}的性格：${(partner?.personality || []).join('、')}`;
            prompt = `${miniContext}\n玩家选择和${g.partnerRole}"${actionName}"。${context}。\n生成互动剧情（100-150字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","love_change":±数字,"harmony_change":±数字,"your_feeling":"感受"}`;
            break;

        case 'tonight':
            context = `感情值${GAME_STATE?.relationship?.love_value || 50}`;
            if (!isMale) {
                context += `，生理周期：${you.cycle?.phase || '安全期'}`;
            } else {
                context += `，妻子生理周期：${(GAME_STATE.wife || {}).cycle?.phase || '安全期'}`;
            }
            prompt = `${miniContext}\n玩家今晚主动"${actionName}"。${context}。\n生成亲密剧情（150-200字），第二人称视角，有性张力但不低俗。\n返回JSON：{"title":"今晚","content":"剧情","success":true,"love_change":±数字,"harmony_change":±数字,"pregnant_chance":0-30,"your_feeling":"感受"}`;
            break;

        case 'in_laws':
            context = `关系值${GAME_STATE?.family?.in_laws?.relationship || 50}，距离：${GAME_STATE?.family?.in_laws?.distance || '外地'}`;
            prompt = `${miniContext}\n玩家选择和${g.inLawsTitle}"${actionName}"。${context}。\n生成互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","relationship_change":±数字,"money_spent":0,"your_feeling":"感受"}`;
            break;

        case 'parents':
            context = `关系值${GAME_STATE?.family?.parents?.relationship || 50}，距离：${GAME_STATE?.family?.parents?.distance || '外地'}`;
            prompt = `${miniContext}\n玩家选择和${g.parentsTitle}"${actionName}"。${context}。\n生成互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"标题","content":"剧情","relationship_change":±数字,"money_spent":0,"your_feeling":"感受"}`;
            break;

        case 'child':
            const child = (GAME_STATE?.family?.children || [])[targetId];
            if (child) {
                context = `孩子：${child.name}，${child.age}，性格：${Array.isArray(child.personality) ? child.personality.join('、') : child.personality || '未知'}`;
                prompt = `${miniContext}\n玩家和孩子"${actionName}"。${context}。\n生成亲子互动剧情（80-120字），第二人称视角。\n返回JSON：{"title":"和${child.name}${actionName}","content":"剧情","relationship_change":±数字,"mood_change":±数字,"child_reaction":"孩子反应"}`;
            }
            break;

        case 'neighbor':
            const neighbor = (GAME_STATE?.neighbors || [])[targetId];
            if (neighbor) {
                context = `邻居：${neighbor.name}，好感度${neighbor.favorability || 50}，性格：${neighbor.personality || '普通'}`;
                prompt = `${miniContext}\n玩家去${neighbor.name}家串门。${context}。\n生成串门剧情（80-120字），第二人称视角。\n返回JSON：{"title":"去${neighbor.name}家","content":"剧情","favor_change":±数字,"gift_received":null,"gossip_heard":"八卦或null","your_feeling":"感受"}`;
            }
            break;
    }

    return prompt;
}

// ========================================
// 9. 活动提示词
// ========================================
function buildActivityPromptNew(params) {
    const { type, name, cost, desc, extra } = params;
    const year = GAME_STATE?.game_info?.year || 1985;
    const isRural = ['农村', '乡镇'].includes(GAME_STATE?.game_info?.location?.type);

    let prompt = '';

    switch (type) {
                        case 'location':
            prompt = `玩家去了「${name}」逛一逛。年份：${year}年，地点类型：${isRural ? '农村' : '城市'}，存款${GAME_STATE?.game_info?.savings || 0}元。
生成外出剧情（80-120字），第二人称视角。如果剧情里买了东西，必须在purchased_items里列出。花的钱不要超过存款的20%。
如果剧情中自然认识了新朋友就在new_friend返回，没有就填null。
返回JSON：{"title":"${name}","content":"剧情","money_spent":花了多少钱(没花填0),"purchased_items":[{"name":"物品名","icon":"emoji","price":单价}],"gossip_heard":"八卦或null","skill_gained":"技能或null","mood_change":5,"your_feeling":"感受","new_friend":null}`;
            break;



        case 'travel':
            prompt = `玩家出远门去「${name}」。交通：${extra?.transport || '汽车'}，路程：${extra?.time || '几小时'}。\n生成出行剧情（150-200字），第二人称视角，分路上、到达、发生的事。\n返回JSON：{"title":"${name}","journey":"路上","arrival":"到达","event":"发生的事","gift_received":null,"relationship_change":±数字,"gossip_heard":null,"mood_change":±数字}`;
            break;

        case 'entertainment':
            const gConfig = gc();
            prompt = `玩家去「${name}」娱乐。年份：${year}年，${extra?.isCouple ? '和' + gConfig.partnerRole + '一起' : ''}。${desc || ''}\n生成娱乐剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","mood_change":${extra?.moodBoost || 10},"love_change":${extra?.isCouple ? 5 : 0},"encounter":"偶遇的人或事或null"}`;
            break;

        case 'sidejob':
            const isCaught = extra?.isCaught;
            const earned = extra?.earnedMoney || 0;
            prompt = `玩家做副业「${name}」。年份：${year}年，风险：${extra?.risk || '中'}。\n【已判定】结果：${isCaught ? `被抓了，罚款${Math.abs(earned)}元` : `顺利完成，赚了${earned}元`}。\n生成副业剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","skill_gained":null,"your_feeling":"感受"}`;
            break;

        case 'learn':
            prompt = `玩家去学习「${name}」。${desc || ''}\n【已判定】结果：${extra?.isSuccess ? '有进步，技能提升' : '还没完全掌握'}。\n生成学习剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${name}","content":"剧情","teacher_comment":"老师评价","your_feeling":"感受"}`;
            break;
    }

    return prompt;
}

// ========================================
// 10. 事件提示词
// ========================================
function buildEventPrompt(params) {
    const { type, extra } = params;
    const year = GAME_STATE?.game_info?.year || 1985;

    let prompt = '';

    switch (type) {
        case 'birth':
            const isSmooth = extra?.isSmooth !== false;
            const isBoy = extra?.isBoy;
            const g = gc();
            prompt = `玩家要生孩子了！年份：${year}年，生产情况：${isSmooth ? '顺产' : '难产但最终平安'}，孩子性别：${isBoy ? '男孩' : '女孩'}，已有孩子：${(GAME_STATE?.family?.children || []).length}个。\n生成生产剧情（150-200字），第二人称视角，描写紧张、期待、家人反应。\n返回JSON：{"title":"新生命降临","content":"剧情","baby_name":"孩子名字","baby_weight":"体重如6斤8两","partner_reaction":"配偶反应","family_reaction":"家人反应","your_feeling":"感受"}`;
            break;

        case 'gaokao':
            const gkChild = extra?.child;
            const isAdmitted = extra?.isAdmitted;
            const isKey = extra?.isKeyUniversity;
            prompt = `${gkChild?.name}参加高考。智力：${gkChild?.talent?.intelligence || 50}，结果：${isAdmitted ? (isKey ? '考上重点大学' : '考上普通大学') : '落榜'}。\n生成高考剧情（100-150字），第二人称视角，描写考前紧张、查分时刻、全家反应。\n返回JSON：{"title":"${isAdmitted ? '金榜题名' : '名落孙山'}","content":"剧情","university_name":"${isAdmitted ? '大学名' : ''}","family_reaction":"家人反应","child_feeling":"孩子感受"}`;
            break;

        case 'move':
            const oldHome = extra?.oldHome || '旧房子';
            const newHome = extra?.newHome;
            prompt = `玩家搬家了！从「${oldHome}」搬到「${newHome?.name}」（${newHome?.size}㎡，${newHome?.desc}），花了${newHome?.price}元。\n生成搬家剧情（100-150字），第二人称视角。\n返回JSON：{"title":"乔迁之喜","content":"剧情","new_neighbors":[{"name":"邻居名","age":数字,"relation":"隔壁","personality":"","favorability":50}],"your_feeling":"感受"}`;
            break;

        case 'job_change':
            const jcSuccess = extra?.isSuccess;
            const jcJob = extra?.newJob;
            prompt = `玩家去应聘「${jcJob?.name || jcJob}」。当前职业：${GAME_STATE?.you?.job || '无业'}，应聘结果：${jcSuccess ? '成功' : '失败'}。\n生成应聘剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${jcSuccess ? '应聘成功' : '应聘失败'}","content":"剧情","interviewer_words":"面试官的话","your_feeling":"感受"}`;
            break;

        case 'hospital':
            const hpCured = extra?.isCured;
            const hpDiseases = extra?.diseases || [];
            const hpDoctor = extra?.doctorType || '医院';
            const hpCost = extra?.cost || 0;
            prompt = `玩家去${hpDoctor}看病。疾病：${hpDiseases.join('、')}，花费：${hpCost}元，结果：${hpCured ? '治好了' : '没完全治好，还需调养'}。\n生成看病剧情（60-80字），第二人称视角。\n返回JSON：{"title":"看病","content":"剧情","your_feeling":"感受"}`;
            break;

        case 'overpopulation':
            const opFine = extra?.fine || 0;
            const opLostJob = extra?.lostJob || false;
            prompt = `玩家超生了，计生办来处罚。年份：${year}年，罚款：${opFine}元${opLostJob ? '，被单位开除了' : ''}。\n生成处罚剧情（100-150字），第二人称视角，描写计生办上门场景。\n返回JSON：{"title":"超生处罚","content":"剧情","official_words":"计生办的话","your_feeling":"感受"}`;
            break;

        case 'promotion':
            const pmSuccess = extra?.isSuccess;
            const pmLevel = extra?.newLevel;
            const pmRaise = extra?.salaryIncrease || 0;
            prompt = `玩家申请职业晋升。当前职业：${GAME_STATE?.you?.job}，工龄：${GAME_STATE?.you?.work_years || 0}年，结果：${pmSuccess ? `成功晋升到${pmLevel}级，涨工资${pmRaise}元` : '这次没成功'}。\n生成晋升评审剧情（80-100字），第二人称视角。\n返回JSON：{"title":"${pmSuccess ? '晋升成功' : '晋升失败'}","content":"剧情","your_feeling":"感受"}`;
            break;

        case 'gift':
            const gfItem = extra?.item;
            const gfTarget = extra?.target;
            const gfG = gc();
            const gfTargetNames = { 'husband': gfG.partnerPetName, 'neighbor': '邻居', 'family': '亲戚' };
            prompt = `玩家把「${gfItem?.name}」送给${gfTargetNames[gfTarget] || gfTarget}。物品描述：${gfItem?.description || '普通物品'}。\n生成送礼剧情（60-80字），第二人称视角，描写对方反应。\n返回JSON：{"title":"送${gfItem?.name}","content":"剧情","reaction":"对方的反应","favor_change":5,"your_feeling":"感受"}`;
            break;

        case 'use_item':
            const uiItem = extra?.item;
            const uiType = extra?.effectType || 'other';
            const uiEffects = extra?.effects || '';
            prompt = `玩家使用物品「${uiItem?.name}」。物品类型：${uiType}。效果：${uiEffects}。\n生成使用物品剧情（50-60字），第二人称视角。\n返回JSON：{"title":"使用${uiItem?.name}","content":"剧情","your_feeling":"感受"}`;
            break;

        case 'teen_problem':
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

        case 'prenatal':
            const pnMonth = extra?.month || 1;
            prompt = `玩家去产检，怀孕第${pnMonth}个月。年份：${year}年，医疗条件：${year < 1980 ? '简陋' : year < 1990 ? '有B超' : '设备齐全'}。\n生成产检剧情（80-100字），第二人称视角。\n返回JSON：{"title":"产检","content":"产检过程","baby_status":"胎儿状况","doctor_advice":"医生建议"}`;
            break;

        case 'education_choice':
            const ecChild = extra?.child;
            const ecChoice = extra?.choice;
            const ecSuccess = extra?.isSuccess;
            prompt = `玩家为孩子「${ecChild?.name}」（${ecChild?.age}，智力${ecChild?.talent?.intelligence || 50}）做教育决策。选择：${ecChoice}，结果：${ecSuccess ? '成功' : '未成功'}。\n生成剧情（100-150字），第二人称视角。\n返回JSON：{"title":"教育决策","content":"剧情","education_change":"${ecSuccess ? '新教育程度' : ''}","money_cost":0,"your_feeling":"感受"}`;
            break;

        case 'grandchild':
            const gcGrandchild = extra?.grandchild;
            const gcAge = extra?.age || 0;
            prompt = `玩家和孙子/孙女${gcGrandchild?.name}（${gcAge}岁，${gcGrandchild?.gender}）互动。\n生成祖孙互动剧情（80-100字），第二人称视角，温馨有爱。\n返回JSON：{"title":"和${gcGrandchild?.name}在一起","content":"剧情","grandchild_words":"孙子/孙女说的话","your_feeling":"感受"}`;
            break;

        case 'husband_job':
            const hjSuccess = extra?.isSuccess;
            const hjJob = extra?.newJob;
            const hjSalary = extra?.newSalary;
            const hjG = gc();
            const hjPartner = GAME_STATE?.player_gender === 'male' ? GAME_STATE.wife : GAME_STATE.husband;
            prompt = `玩家帮${hjG.partnerRole}找工作。${hjG.partnerRole}：${hjPartner?.name}，原职业：${hjPartner?.previous_job || hjPartner?.job || '无'}，结果：${hjSuccess ? `找到工作「${hjJob}」，月薪${hjSalary}元` : '这次没找到合适的'}。\n生成找工作剧情（80-100字），第二人称视角。\n返回JSON：{"title":"帮${hjG.partnerShort}找工作","content":"剧情","your_feeling":"感受"}`;
            break;

        case 'make_clothing':
            const mcItem = extra?.item;
            const mcLevel = (GAME_STATE?.you?.skills || []).find(s => s.name === '裁缝')?.level || 1;
            prompt = `玩家自己做衣服「${mcItem?.name}」。裁缝等级：Lv${mcLevel}。\n生成做衣服剧情（50-70字），第二人称视角。\n返回JSON：{"title":"做${mcItem?.name}","content":"剧情","your_feeling":"感受"}`;
            break;

        case 'invest':
            const ivType = extra?.investType;
            const ivAmount = extra?.amount || 0;
            const ivReturn = extra?.returnAmount || 0;
            const ivLoss = ivReturn < 0;
            prompt = `玩家投资「${ivType}」，本金${ivAmount}元，${ivLoss ? '亏损' : '收益'}${Math.abs(ivReturn)}元。\n生成投资剧情（60-80字），第二人称视角。\n返回JSON：{"title":"${ivLoss ? '投资亏损' : '投资收益'}","content":"剧情","your_feeling":"感受"}`;
            break;
    }

    return prompt;
}

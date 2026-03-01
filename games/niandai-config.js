/**
 * ========================================
 * 📁 niandai-config.js
 * 📌 年代婚后模拟器 - 配置常量与查表函数
 * ========================================
 *
 * 【本文件包含】
 * 1. GAME_CONFIG        - 游戏基础配置（行动力上限、存档槽数、版本号）
 * 2. GENDER_CONFIG       - 性别配置（男线/女线的称呼、角色差异）
 *    ├ getGenderConfig() - 获取当前性别配置
 *    └ gc()              - 快捷访问器
 * 3. ERA_CONFIG          - 年代配置表（1950-2000年代特征、工资、政策）
 *    └ getEraConfig()    - 根据年份查表
 * 4. ACHIEVEMENTS_CONFIG - 成就配置（解锁条件、图标、描述）
 * 5. STYLE_PROMPTS       - 文风预设（甜宠/虐心/沙雕/写实/狗血）
 * 6. THINKING_TIPS       - 加载提示语
 * 7. GROWTH_STAGES       - 孩子成长阶段配置
 *    └ getStageInfo()    - 根据年龄获取阶段
 *
 * 【依赖关系】
 * - 无依赖，必须第一个加载
 * - ACHIEVEMENTS_CONFIG 的 condition 函数引用 GAME_STATE，
 *   但 GAME_STATE 在主文件中声明，运行时才调用所以没问题
 *
 * 【被谁依赖】
 * - niandai.html 主文件（所有模块都用到这些配置）
 */

// ========================================
// 1. 游戏基础配置
// ========================================
const GAME_CONFIG = {
    MAX_ACTION_POINTS: 5,      // 每月最大行动力
    SAVE_SLOTS: 10,             // 存档槽位数量
    MAX_CHILDREN_CLASSES: 3,   // 每个孩子最多报几个兴趣班
    MAX_INTIMACY_PER_MONTH: 2, // 每月最多主动亲密次数
    GAME_VERSION: '2.2'        // 游戏版本号（用于更新提示）
};

// ========================================
// 2. 性别配置系统
// ========================================
// 男线和女线的所有称呼差异都在这里配置
// 游戏中通过 gc().xxx 来获取当前性别的配置
const GENDER_CONFIG = {
    female: {
        selfRole: '妻子',
        selfShort: '我',
        selfEmoji: '👩',
        partnerRole: '丈夫',
        partnerShort: '他',
        partnerPetName: '老公',
        partnerEmoji: '👨',
        selfAvatarKey: 'wife',
        partnerAvatarKey: 'husband',
        hasPregnancy: true,
        hasMenstruation: true,
        privateMoneyName: '私房钱',
        privateMoneyHideFrom: '老公',
        childCall: '妈妈',
        partnerChildCall: '爸爸',
        inLawsTitle: '公婆',
        parentsTitle: '娘家',
        fatherInLaw: '公公',
        motherInLaw: '婆婆',
        ownFather: '爸爸',
        ownMother: '妈妈',
        siblings: '兄弟姐妹',
        partnerSiblings: '小叔子大姑子'
    },
    male: {
        selfRole: '丈夫',
        selfShort: '我',
        selfEmoji: '👨',
        partnerRole: '妻子',
        partnerShort: '她',
        partnerPetName: '老婆',
        partnerEmoji: '👩',
        selfAvatarKey: 'husband',
        partnerAvatarKey: 'wife',
        hasPregnancy: false,
        hasMenstruation: false,
        privateMoneyName: '小金库',
        privateMoneyHideFrom: '老婆',
        childCall: '爸爸',
        partnerChildCall: '妈妈',
        inLawsTitle: '岳父母',
        parentsTitle: '老家',
        fatherInLaw: '岳父',
        motherInLaw: '岳母',
        ownFather: '爸爸',
        ownMother: '妈妈',
        siblings: '兄弟姐妹',
        partnerSiblings: '小姨子大舅子'
    }
};

/**
 * 获取当前性别配置
 * @returns {Object} 当前性别对应的配置对象
 */
function getGenderConfig() {
    const gender = GAME_STATE?.player_gender || 'female';
    return GENDER_CONFIG[gender];
}

/**
 * gc() - getGenderConfig 的快捷别名
 * 用法：gc().partnerRole → "丈夫" 或 "妻子"
 */
function gc() { return getGenderConfig(); }

// ========================================
// 3. 年代配置表
// ========================================
// 每个年代的特征、平均工资、是否需要票证等
// 用于生成符合时代的剧情和计算经济数据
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

/**
 * 根据年份查表获取年代配置
 * 逻辑：从大到小遍历，找到第一个 <= 当前年份的配置
 * @param {number} year - 年份，默认从 GAME_STATE 读取
 * @returns {Object} 年代配置 + year字段
 */
function getEraConfig(year) {
    const y = year || GAME_STATE?.game_info?.year || 1985;
    const keys = Object.keys(ERA_CONFIG).map(Number).sort((a, b) => b - a);
    for (const key of keys) {
        if (y >= key) return { ...ERA_CONFIG[key], year: y };
    }
    return ERA_CONFIG[1950];
}

// ========================================
// 4. 成就配置
// ========================================
// condition 是惰性函数，只在 checkAchievements() 时才调用
// 所以虽然引用了 GAME_STATE，但定义时 GAME_STATE 还不存在也没关系
const ACHIEVEMENTS_CONFIG = {
    // 基础成就
    first_month: { name: '新婚燕尔', icon: '💒', desc: '开始了婚后生活' },
    first_child: { name: '初为人母', icon: '👶', desc: '有了第一个孩子', condition: () => (GAME_STATE?.family?.children?.length || 0) > 0 },

    // 经济成就
    save_100: { name: '小有积蓄', icon: '💰', desc: '存款达到100元', condition: () => (GAME_STATE?.game_info?.savings || 0) >= 100 },
    save_500: { name: '勤俭持家', icon: '💵', desc: '存款达到500元', condition: () => (GAME_STATE?.game_info?.savings || 0) >= 500 },
    save_1000: { name: '千元户', icon: '🏆', desc: '存款达到1000元', condition: () => (GAME_STATE?.game_info?.savings || 0) >= 1000 },
    save_10000: { name: '万元户', icon: '👑', desc: '存款达到10000元', condition: () => (GAME_STATE?.game_info?.savings || 0) >= 10000 },

    // 感情成就
    love_80: { name: '如胶似漆', icon: '💕', desc: '感情值达到80', condition: () => (GAME_STATE?.relationship?.love_value || 0) >= 80 },
    love_95: { name: '神仙眷侣', icon: '💗', desc: '感情值达到95', condition: () => (GAME_STATE?.relationship?.love_value || 0) >= 95 },
    harmony_80: { name: '心有灵犀', icon: '🤝', desc: '默契值达到80', condition: () => (GAME_STATE?.relationship?.harmony_value || 0) >= 80 },

    // 大件成就
    first_big_item: { name: '添置大件', icon: '📦', desc: '买到第一个大件', condition: () => (GAME_STATE?.home?.appliances?.length || 0) >= 1 },
    three_big_items: { name: '三转一响', icon: '🎊', desc: '拥有3个以上大件', condition: () => (GAME_STATE?.home?.appliances?.length || 0) >= 3 },
    has_tv: { name: '电视到家', icon: '📺', desc: '买到电视机', condition: () => (GAME_STATE?.home?.appliances || []).some(a => a.includes('电视') || a.includes('彩电')) },

    // 时间成就
    year_5: {
        name: '五年之痒', icon: '📅', desc: '结婚满5年', condition: () => {
            const startYear = parseInt(GAME_STATE?.relationship?.wedding_date) || 1985;
            return (GAME_STATE?.game_info?.year || 1985) - startYear >= 5;
        }
    },
    year_1990: { name: '跨入九十年代', icon: '🎉', desc: '时间来到1990年', condition: () => (GAME_STATE?.game_info?.year || 1985) >= 1990 },
    year_2000: { name: '千禧之年', icon: '🎆', desc: '时间来到2000年', condition: () => (GAME_STATE?.game_info?.year || 1985) >= 2000 },

    // 家庭成就
    three_children: { name: '儿女双全', icon: '👨‍👩‍👧‍👦', desc: '有3个孩子', condition: () => (GAME_STATE?.family?.children?.length || 0) >= 3 },
    child_college: { name: '金榜题名', icon: '🎓', desc: '孩子考上大学', condition: () => (GAME_STATE?.family?.children || []).some(c => c.education_level === '大学' || c.study_status?.includes('考上大学')) },

    // 技能成就
    skill_master: { name: '能工巧匠', icon: '⭐', desc: '任意技能达到5级', condition: () => (GAME_STATE?.you?.skills || []).some(s => s.level >= 5) },

    // 特殊成就
    survive_hard_times: { name: '熬过困难时期', icon: '💪', desc: '经历1959-1962年', condition: () => (GAME_STATE?.game_info?.year || 1985) > 1962 },
    reform_opening: { name: '改革春风', icon: '🌸', desc: '经历改革开放', condition: () => (GAME_STATE?.game_info?.year || 1985) >= 1979 },

    // 搬家成就
    first_house: { name: '安居乐业', icon: '🏠', desc: '买了第一套房子', condition: () => GAME_STATE?.home?.size >= 30 },
    big_house: { name: '住大房子', icon: '🏡', desc: '住上80㎡以上的房子', condition: () => GAME_STATE?.home?.size >= 80 }
};

// ========================================
// 5. 文风预设
// ========================================
// 在自定义开局时选择，影响AI生成剧情的风格
// key 对应选择界面的 value，value 是追加到提示词末尾的指令
const STYLE_PROMPTS = {
    random: '',
    sweet: '【文风：甜宠】温馨甜蜜，小矛盾很快和好。用动作细节展现甜蜜——例：他把筷子转个头，夹起那块最大的红烧肉放你碗里。',
    angst: '【文风：虐心】可有磨难误会，先苦后甜。用沉默、回避、小动作表达痛苦——例：你站在门口，看着他背影消失在巷尾，手里的纸被汗浸湿了边角。',
    funny: '【文风：沙雕】轻松幽默，对话有梗。用夸张反应和俏皮对白——例：他一脸正经地说"我觉得这件事很严重"，然后从兜里掏出一颗糖。',
    realistic: '【文风：写实】柴米油盐，平淡真实。多写日常琐碎的质感——例：煤炉上水壶呜呜响，她用围裙擦了擦手，往灶膛里又添了块煤。',
    dramatic: '【文风：狗血】冲突多，跌宕起伏，婆媳纠纷邻里矛盾都可以。用对峙场面和情绪爆发推进——但守住底线，不出轨不家暴。',
    custom: ''
};

// ========================================
// 6. 加载提示语
// ========================================
// 在等待AI返回时随机显示
const THINKING_TIPS = [
    '命运的齿轮转动中...',
    '正在编织你的故事...',
    '翻开新的一页...',
    '日子一天天过去...',
    '岁月如梭...',
    '生活还在继续...',
    '往事浮现眼前...',
    '故事正在发生...',
];

// ========================================
// 7. 孩子成长阶段配置
// ========================================
// 根据年龄自动判断孩子处于哪个阶段
const GROWTH_STAGES = {
    baby:        { name: '婴儿期', ageRange: [0, 2],   icon: '👶', desc: '需要全天候照顾' },
    toddler:     { name: '幼儿期', ageRange: [3, 5],   icon: '💒', desc: '开始上幼儿园' },
    child:       { name: '童年期', ageRange: [6, 11],  icon: '💒', desc: '小学阶段' },
    teen:        { name: '青春期', ageRange: [12, 17], icon: '🧑', desc: '中学阶段，叛逆期' },
    young_adult: { name: '青年期', ageRange: [18, 25], icon: '👨', desc: '上大学或工作' },
    adult:       { name: '成年期', ageRange: [26, 999], icon: '🧔', desc: '成家立业' }
};

/**
 * 根据孩子年龄获取成长阶段信息
 * @param {number} age - 孩子年龄
 * @returns {Object} { key, name, ageRange, icon, desc }
 */
function getStageInfo(age) {
    for (const [key, stage] of Object.entries(GROWTH_STAGES)) {
        if (age >= stage.ageRange[0] && age <= stage.ageRange[1]) {
            return { key, ...stage };
        }
    }
    return GROWTH_STAGES.adult;
}

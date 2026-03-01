// ========================================
// 📁 tongfang-storylines.js
// 📌 剧本模式 - 特殊开局包 + 剧情面板
// ========================================

// ==================== 剧本数据库 ====================
const STORYLINES = {

    // ===== 剧本1：暮年侯府 =====
    'old_lord_three_sons': {
        id: 'old_lord_three_sons',
        title: '暮年侯府',
        subtitle: '半百侯爷，三子争嫡',
        icon: '🏯',
        tags: ['年龄差', '少爷线', '争嫡', '禁忌'],
        difficulty: '★★★',
        preview: '永安侯年过五旬，正室早逝，续弦掌家。膝下三子各怀心思。你被送入府做通房，本以为只是伺候一个老迈侯爷……',

        // 玩家可改名，但预设其他
        playerNameEditable: true,

        // 主角预设
        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你本是没落世家的小姐，父亲欠下赌债将你卖入侯府抵债。虽沦为通房，骨子里的教养和傲气藏不住。',
            personality: '外柔内刚、心思玲珑、不甘于人下',
            stats: {
                beauty: 130, scheme: 80, prestige: 0,
                bedSkill: 10, silver: 15, healthValue: 90
            },
            skills: { music: 40, painting: 60, needlework: 20, cooking: 10, medicine: 0 }
        },

        // 府邸
        mansion: { name: '永安侯府', type: '侯府', dynasty: '明', location: '京城' },

        // 称呼系统
        titleConfig: {
            master: '侯爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.5,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        // NPC列表
        npcs: [
            {
                name: '沈伯庸', age: 56, gender: '男',
                role: '永安侯', category: 'master',
                personality: '威严寡言、老谋深算、年迈体衰',
                appearance: '两鬓斑白，面容清癯，目光锐利，身形已不复当年魁梧',
                favor: 10, bindng: 0, desire: 15, possessiveness: 20,
                status: '在书房处理公务', isMaster: true,
                literacy: 150, martial: 60, power: 180, fickle: 20,
                preferences: [
                    { type: '喜欢有才学的女子', discovered: false },
                    { type: '爱听人读书', discovered: false },
                    { type: '讨厌矫揉造作', discovered: false }
                ]
            },
            {
                name: '周氏', age: 42, gender: '女',
                role: '继室夫人', category: 'wife',
                personality: '精明强干、面冷心热、城府深沉',
                appearance: '保养得宜，凤眼看人时带着审度',
                favor: -10, jealousy: 30, desire: 0,
                status: '在正院理中馈',
                npcBeauty: 100, npcScheme: 180, npcPrestige: 150,
                npcBedSkill: 100, npcSilver: 300,
                npcSkills: { music: 40, painting: 60, needlework: 100, cooking: 30, medicine: 20 },
                familyPower: 160, housekeepingAbility: 190, wifeAuthority: 170
            },
            {
                name: '沈明宣', age: 28, gender: '男',
                role: '大少爷', category: 'male',
                personality: '温润如玉、心思深沉、克己复礼',
                appearance: '面如冠玉，身姿修长，青衫从容，眉目间有几分侯爷年轻时的影子',
                favor: 5, bindng: 0, desire: 0, possessiveness: 0,
                status: '在前院书房',
                literacy: 180, martial: 80, power: 120, fickle: 10
            },
            {
                name: '沈明轩', age: 24, gender: '男',
                role: '二少爷', category: 'male',
                personality: '纨绔不羁、风流潇洒、口无遮拦',
                appearance: '桃花眼含笑，常穿鲜亮衣裳，腰间挂着玉佩香囊',
                favor: 15, bindng: 0, desire: 25, possessiveness: 0,
                status: '不知跑哪儿去了',
                literacy: 60, martial: 100, power: 80, fickle: 90
            },
            {
                name: '沈明远', age: 19, gender: '男',
                role: '三少爷（庶出）', category: 'male',
                personality: '阴郁寡言、隐忍倔强、外冷内热',
                appearance: '面色苍白，五官清秀透着冷意，常独自待在角落',
                favor: 0, bindng: 0, desire: 0, possessiveness: 0,
                status: '在后院独坐',
                literacy: 140, martial: 120, power: 30, fickle: 5
            },
            {
                name: '柳如烟', age: 22, gender: '女',
                role: '二姨娘', category: 'competitor',
                personality: '妩媚圆滑、八面玲珑、笑里藏刀',
                appearance: '柳眉杏眼，身段婀娜，说话总带妩媚的笑',
                favor: -5, jealousy: 60, desire: 40, status: '在院中绣花',
                npcBeauty: 150, npcScheme: 120, npcPrestige: 40,
                npcBedSkill: 130, npcSilver: 80,
                npcSkills: { music: 80, painting: 30, needlework: 40, cooking: 60, medicine: 0 }
            },
            {
                name: '赵嬷嬷', age: 55, gender: '女',
                role: '管事嬷嬷', category: 'servant',
                personality: '严厉古板、认规矩不认人',
                favor: 0, jealousy: 0, status: '在府中巡查'
            },
            {
                name: '春桃', age: 16, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '活泼天真、忠心耿耿、有点冒失',
                favor: 60, jealousy: 0, status: '在收拾房间'
            }
        ],

        // 额外地点
        baseLocations: [
    { id: 'own_room', name: '你的厢房', desc: '偏院角落', npcs: [] },
    { id: 'main_hall', name: '正厅', desc: '侯爷议事', npcs: ['master'] },
    { id: 'garden', name: '后花园', desc: '散步偶遇', npcs: ['any'] },
    { id: 'kitchen', name: '厨房', desc: '学厨艺', npcs: ['servant'] },
    { id: 'study', name: '书房', desc: '侯爷常在此', npcs: ['master'] },
    { id: 'wife_room', name: '正院', desc: '夫人地盘', npcs: ['wife'] },
    { id: 'martial_yard', name: '练武场', desc: '二少爷常来', npcs: ['male'] },
    { id: 'ancestral', name: '祠堂', desc: '沈家祖先牌位', npcs: [] },
    { id: 'lotus_pond', name: '荷塘', desc: '后院幽静处', npcs: ['any'] },
    { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
],

        // 给AI注入的剧本背景
        backgroundForAI: `【剧本核心】"老夫少妻/通房"设定
1. 侯爷年迈体衰，精力有限，侍寝频率低（每月最多1-2次），可能力不从心
2. 三个少爷对主角态度：
   - 大少爷：守礼但内心动摇，偶尔关照（已有妻室，禁忌感强）
   - 二少爷：直接调戏，不把规矩放眼里（危险但刺激）
   - 三少爷：表面冷漠，暗中观察（庶出，同病相怜，慢热型）
3. 继室周氏重视规矩，打压不安分的人
4. 二姨娘柳如烟是直接竞争对手
5. 侯爷身体日渐衰弱，争嫡暗流涌动
6. 与少爷有私，被发现的后果是死

【氛围】压抑、暗涌、表面平静内里波涛。主角在缝隙中求生。`,

        // 开局AI故事prompt
        openingStoryPrompt: `请根据以下设定生成开局故事（200-300字）：

一个17岁的没落世家小姐被卖入永安侯府做通房丫鬟。
今日是她刚进府。贴身丫鬟春桃陪她来的。
管事嬷嬷赵嬷嬷带她认了路，安排在偏院厢房。
侯爷今日没有召见她。

场景要求：
- 被嬷嬷领着穿过府邸，感受侯府的气派和压抑
- 途中可能瞥见某位少爷或姨娘（简单一笔带过）
- 到了房间安顿下来
- 心情：压抑中带着不甘

⚠️ 只输出故事文字，不要JSON，不要超过300字。简体中文！`,

        // 背景介绍（给玩家看的）
        background: `永安侯沈伯庸，年五十六，戎马半生，如今在京中养老。

正室夫人早年病故，续弦的周氏掌管中馈，精明能干。

膝下三子：
· 大少爷沈明宣（28）—— 已有妻室，温润儒雅，在朝为官
· 二少爷沈明轩（24）—— 未婚，纨绔不羁，在外风流
· 三少爷沈明远（19）—— 庶出，阴郁寡言，不得父亲喜爱

你是新送入府的通房丫鬟。
侯爷精力不济，你大部分时间不过是个"摆设"。
但三位少爷……各有各的心思。`,

        // 剧情面板提示
        storyHints: [
            { icon: '👴', text: '侯爷年迈体衰，侍寝机会少，要另寻出路' },
            { icon: '⚔️', text: '三子争嫡是暗线，站队要谨慎' },
            { icon: '💀', text: '与少爷的禁忌关系被发现 = 死' },
            { icon: '🐍', text: '二姨娘柳如烟是最直接的对手' },
            { icon: '🌙', text: '大少爷克己复礼，但压抑越深反弹越大' },
            { icon: '🔥', text: '二少爷胆大包天，危险但主动' },
            { icon: '🐱', text: '三少爷庶出不受宠，可能是意外盟友' }
        ],

        // 剧本专属结局提示
        specialEndings: [
            { title: '🌙 少爷的禁果', hint: '与某位少爷羁绊极深……' },
            { title: '👑 侯府新主母', hint: '侯爷去世后，扶持新侯上位……' },
            { title: '🏃 远走高飞', hint: '带着积蓄和某人私奔……' },
            { title: '🖤 暮年宠爱', hint: '真心照料老侯爷，获得临终托付……' }
        ]
    },

    // ===== 剧本2：深宫浮沉 =====
    'palace_new_concubine': {
        id: 'palace_new_concubine',
        title: '深宫浮沉',
        subtitle: '新入宫的小答应',
        icon: '🏛️',
        tags: ['宫斗', '皇帝', '后宫', '高难度'],
        difficulty: '★★★★',
        preview: '你作为采选入宫的秀女，被封为最末等的答应。后宫佳丽三千，皇帝高高在上，你不过是沧海一粟……',

        playerNameEditable: true,

        player: {
            age: 16,
            identity: '答应',
            identityLevel: 3,
            customOrigin: '你是六品小官之女，因选秀入宫，被封为答应，住在最偏僻的储秀宫角落。',
            personality: '聪慧隐忍、不显山露水',
            stats: { beauty: 110, scheme: 70, prestige: 0, bedSkill: 0, silver: 5, healthValue: 85 },
            skills: { music: 30, painting: 40, needlework: 50, cooking: 0, medicine: 0 }
        },

        mansion: { name: '紫禁城', type: '皇宫', dynasty: '清', location: '京城' },

        titleConfig: {
            master: '皇上', wife: '皇后', concubine: '妃嫔',
            levels: ['宫女','官女子','答应','常在','贵人','嫔','妃','贵妃','皇贵妃'],
            salaryMultiplier: 2,
            residences: {
                '宫女':'下人房','官女子':'偏殿小间','答应':'储秀宫角落',
                '常在':'储秀宫','贵人':'独立寝殿','嫔':'一宫主位',
                '妃':'独立宫殿','贵妃':'大宫殿','皇贵妃':'仅次皇后'
            }
        },

        npcs: [
            {
                name: '玄烨', age: 25, gender: '男',
                role: '皇帝', category: 'master',
                personality: '喜怒不形于色、天威难测、偶有温情',
                appearance: '龙章凤姿，目若寒星，不怒自威',
                favor: 0, bindng: 0, desire: 20, possessiveness: 50,
                status: '在乾清宫批奏折', isMaster: true,
                literacy: 200, martial: 150, power: 300, fickle: 60,
                preferences: [
                    { type: '喜欢不争不抢的', discovered: false },
                    { type: '爱下棋', discovered: false }
                ]
            },
            {
                name: '赫舍里氏', age: 24, gender: '女',
                role: '皇后', category: 'wife',
                personality: '端庄大度、但暗藏锋芒',
                appearance: '凤仪万千，雍容华贵',
                favor: 0, jealousy: 10, status: '在坤宁宫',
                npcBeauty: 160, npcScheme: 200, npcPrestige: 300,
                npcBedSkill: 120, npcSilver: 1000,
                npcSkills: { music: 80, painting: 100, needlework: 60, cooking: 0, medicine: 0 },
                familyPower: 250, housekeepingAbility: 200, wifeAuthority: 300
            },
            {
                name: '钮祜禄氏', age: 22, gender: '女',
                role: '贵妃', category: 'competitor',
                personality: '善妒狠辣、手段毒辣、表面贤淑',
                appearance: '明艳照人，柳眉凤目',
                favor: -20, jealousy: 80, status: '在承乾宫',
                npcBeauty: 180, npcScheme: 170, npcPrestige: 200,
                npcBedSkill: 160, npcSilver: 500,
                npcSkills: { music: 60, painting: 40, needlework: 30, cooking: 0, medicine: 80 }
            },
            {
                name: '佟佳氏', age: 20, gender: '女',
                role: '嫔', category: 'competitor',
                personality: '天真烂漫、心直口快、容易被利用',
                appearance: '圆脸杏眼，笑起来甜甜的',
                favor: 20, jealousy: 20, status: '在御花园散步',
                npcBeauty: 130, npcScheme: 40, npcPrestige: 80,
                npcBedSkill: 60, npcSilver: 100,
                npcSkills: { music: 100, painting: 20, needlework: 80, cooking: 40, medicine: 0 }
            },
            {
                name: '容嬷嬷', age: 50, gender: '女',
                role: '掌事嬷嬷', category: 'servant',
                personality: '阴沉势利、谁得宠帮谁',
                favor: -5, jealousy: 0, status: '在储秀宫看着新人们'
            },
            {
                name: '小莲', age: 15, gender: '女',
                role: '你的宫女', category: 'servant',
                personality: '胆小但忠心',
                favor: 50, jealousy: 0, status: '在你身边'
            }
        ],

        baseLocations: [
    { id: 'own_room', name: '你的寝殿', desc: '储秀宫角落小屋', npcs: [] },
    { id: 'main_hall', name: '储秀宫正殿', desc: '请安之所', npcs: ['wife'] },
    { id: 'imperial_garden', name: '御花园', desc: '偶遇圣驾的好地方', npcs: ['master','any'] },
    { id: 'kitchen', name: '御膳房', desc: '学厨艺', npcs: ['servant'] },
    { id: 'garden', name: '后宫花径', desc: '散步', npcs: ['any'] },
    { id: 'buddhist_hall', name: '佛堂', desc: '太后礼佛之所', npcs: ['elder'] },
    { id: 'theatre', name: '戏台', desc: '看戏消遣', npcs: ['any'] },
    { id: 'laundry', name: '浣衣局', desc: '犯错被罚的地方', npcs: ['servant'] },
    { id: 'backgate', name: '宫门', desc: '与外界唯一联系', npcs: [] }
],

        backgroundForAI: `【剧本核心】后宫生存
1. 皇帝高不可攀，见一面都难，主角是最低等的答应
2. 贵妃钮祜禄氏手段毒辣，谁得宠她就害谁
3. 皇后表面大度，其实在观察，不会轻易帮人
4. 佟佳氏可以做盟友，但她太单纯容易暴露
5. 后宫等级森严，答应见皇帝需要机缘
6. 升等级极难，需要侍寝+怀孕+圣眷

【氛围】华丽牢笼、步步惊心、一步走错万劫不复。`,

        openingStoryPrompt: `请生成开局故事（200-300字）：

一个16岁的六品官家女经选秀入宫，被封为答应。
今日刚入住储秀宫角落的一间小屋。
宫女小莲跟着她。
掌事嬷嬷容嬷嬷分派了住处，态度冷淡。

场景：
- 第一次踏入紫禁城的震撼和恐惧
- 住处简陋，和想象中的皇宫不同
- 隔壁传来某位妃嫔的笑声
- 对未来的迷茫

只输出文字，不要JSON。简体中文！200-300字。`,

        background: `采选入宫，被封为最末等的答应。

后宫势力：
· 皇后赫舍里氏 —— 六宫之主，端庄背后暗藏锋芒
· 贵妃钮祜禄氏 —— 最得宠，但善妒狠辣
· 佟佳嫔 —— 天真直爽，可做朋友但靠不住

你住在储秀宫最偏僻的角落。
宫女只有小莲一个。
月例银子少得可怜。
皇上……你连远远看一面都难。`,

        storyHints: [
            { icon: '👑', text: '答应是最低等级，见皇上需要制造机会' },
            { icon: '🐍', text: '贵妃是最大威胁，不要正面对抗' },
            { icon: '🤝', text: '佟佳嫔可以做盟友' },
            { icon: '💰', text: '宫中银子极其重要，月例很少' },
            { icon: '🌙', text: '侍寝是晋升最快的途径' },
            { icon: '⚠️', text: '后宫暗杀下毒是家常便饭' }
        ],

        specialEndings: [
            { title: '👑 母仪天下', hint: '皇后之位……' },
            { title: '💕 帝后情深', hint: '成为皇帝唯一的挚爱……' },
            { title: '🗡️ 宫斗女王', hint: '扳倒所有对手……' },
            { title: '🕊️ 出宫自由', hint: '找到离开皇宫的方法……' }
        ],
        customActions: {
    hide: ['outing'],
    labels: {
        'serve': { title: '侍驾', icon: 'tea' },
        'flirt': { title: '邀宠', icon: 'heart' },
        'shop':  { title: '托人采办', icon: 'shop' },
        'spy':   { title: '探听', icon: 'eye' }
    },
    extra: [
        {
            id: 'greet_empress',
            title: '请安太后',
            icon: 'person',
            action: "executeAction('free','前往太后宫中请安，表现恭敬孝顺，争取太后好感')"
        }
    ]
},
dutyConfig: {
    '宫女': '洒扫跑腿',
    '官女子': '端茶递水',
    '答应': '侍候起居',
    '常在': '侍候起居',
    '贵人': '管理寝殿',
    '嫔': '协理宫务',
    '妃': '掌一宫事务',
    '贵妃': '统领后宫',
    '皇贵妃': '代掌凤印'
}

    },
        // ===== 剧本3：禁忌双面 =====
    'forbidden_affair': {
        id: 'forbidden_affair',
        title: '禁忌双面',
        subtitle: '将军远征，副将守家',
        icon: '🗡️',
        tags: ['偷情', '双面周旋', '危险', '禁忌'],
        difficulty: '★★★★',
        preview: '镇北将军常年驻守边关，留下年轻副将替他掌家。你是将军的通房，却与那个不该爱的人暗生情愫……',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是军中阵亡小校的遗孤，被将军收入府中。将军待你不坏，但常年征战在外，一年也见不了几面。',
            personality: '表面温顺乖巧、内心渴望真情、胆大心细',
            stats: {
                beauty: 120, scheme: 60, prestige: 0,
                bedSkill: 20, silver: 10, healthValue: 95
            },
            skills: { music: 20, painting: 10, needlework: 50, cooking: 40, medicine: 30 }
        },

        mansion: { name: '镇北将军府', type: '将军府', dynasty: '唐', location: '长安' },

        titleConfig: {
            master: '将军', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.2,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '裴征', age: 42, gender: '男',
                role: '镇北将军', category: 'master',
                personality: '铁血刚毅、沉默寡言、战场上的杀神、对女人粗犷直接',
                appearance: '身形魁梧，面有刀疤，目光如鹰，须髯浓密',
                favor: 15, bindng: 0, desire: 30, possessiveness: 40,
                status: '远在边关（本月不在府中）', isMaster: true,
                literacy: 60, martial: 250, power: 200, fickle: 10,
                preferences: [
                    { type: '喜欢柔弱需要保护的', discovered: false },
                    { type: '回府后喜欢喝酒听人说话', discovered: false },
                    { type: '讨厌不忠', discovered: false }
                ]
            },
            {
                name: '沈渡', age: 26, gender: '男',
                role: '副将（代管府务）', category: 'male',
                personality: '温润克制、外冷内热、心思极深、对主角压抑着不可说的感情',
                appearance: '剑眉星目，肤色微铜，军人身姿挺拔，不笑时冷峻，笑时要命',
                favor: 30, bindng: 20, desire: 40, possessiveness: 0,
                status: '在前厅处理军务',
                literacy: 120, martial: 200, power: 150, fickle: 5
            },
            {
                name: '裴夫人·孟氏', age: 38, gender: '女',
                role: '将军正室', category: 'wife',
                personality: '隐忍贤淑、心如明镜、看破不说破',
                appearance: '眉目间有憔悴，但仍端庄',
                favor: 0, jealousy: 20, desire: 0,
                status: '在正院操持家务',
                npcBeauty: 90, npcScheme: 160, npcPrestige: 180,
                npcBedSkill: 80, npcSilver: 200,
                npcSkills: { music: 60, painting: 40, needlework: 120, cooking: 50, medicine: 30 },
                familyPower: 100, housekeepingAbility: 180, wifeAuthority: 160
            },
            {
                name: '赵姨娘', age: 25, gender: '女',
                role: '二姨娘', category: 'competitor',
                personality: '泼辣善妒、直来直去、爱吃醋',
                appearance: '圆脸丰满，杏眼圆睁时很有气势',
                favor: -15, jealousy: 70, desire: 30, status: '在院中闲逛',
                npcBeauty: 120, npcScheme: 80, npcPrestige: 30,
                npcBedSkill: 110, npcSilver: 50,
                npcSkills: { music: 20, painting: 10, needlework: 60, cooking: 80, medicine: 0 }
            },
            {
                name: '老周', age: 50, gender: '男',
                role: '管家', category: 'servant',
                personality: '忠心耿耿、眼里揉不得沙子、只忠于将军',
                favor: -5, jealousy: 0, status: '在巡查府邸',
                literacy: 80, martial: 40, power: 60, fickle: 0
            },
            {
                name: '翠儿', age: 15, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '机灵嘴甜、胆子大、帮你望风',
                favor: 70, jealousy: 0, status: '在你身边'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '偏院角落', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '副将处理事务的地方', npcs: ['male'] },
            { id: 'garden', name: '后花园', desc: '夜晚很安静', npcs: ['any'] },
            { id: 'kitchen', name: '厨房', desc: '可以学厨艺', npcs: ['servant'] },
            { id: 'training_ground', name: '演武场', desc: '副将每日练武', npcs: ['male'] },
            { id: 'wife_room', name: '正院', desc: '夫人的地盘', npcs: ['wife'] },
            { id: 'study', name: '书房', desc: '将军在时常待的地方', npcs: ['master'] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】禁忌双面·偷情周旋
1. 将军常年在边关，一年回来1-2次。将军不在时副将沈渡代管府务
2. 主角和沈渡已经暗生情愫（开局好感30），有暧昧基础
3. 核心张力：将军回府时要装忠贞伺候将军，将军走了又和沈渡暗中来往
4. 管家老周眼尖，是最大威胁，他一心忠于将军
5. 赵姨娘善妒，可能发现端倪来要挟
6. 夫人心如明镜，可能已经察觉但选择沉默（她自己也未必无心事）
7. 将军若知道被戴绿帽→暴怒→可能杀人
8. 沈渡内心挣扎：背叛义兄（将军）的愧疚 vs 对主角的感情

【特殊机制】将军会不定期回府（每2-3个月回来一次），回来后必须侍寝
【氛围】表面平静的将军府下暗流涌动。偷情的刺激与被发现的恐惧并存。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个18岁的军户遗孤，被镇北将军裴征收入府做通房丫鬟。
将军今日又出征了，府中只剩夫人、副将沈渡和几个妾室。
你站在门口目送将军的马队远去。
副将沈渡从你身边经过时，脚步微微停顿了一下……

场景：
- 将军出征的肃杀气氛
- 府中突然安静下来
- 你和沈渡擦肩而过的那一瞬间
- 管家老周用审视的目光扫过你
- 一种解脱又紧张的复杂心情

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `镇北将军裴征，年四十二，一生征战。
将军常年驻守边关，一年回府不过两三次。

府中势力：
· 夫人孟氏 —— 隐忍持家，心如明镜
· 副将沈渡 —— 替将军掌家，年轻有为，对你……有些不一样
· 赵姨娘 —— 泼辣善妒，眼里揉不得沙子
· 管家老周 —— 将军的老部下，只忠于将军一人

你是将军的通房，但将军常年不在。
空荡荡的府邸里，那个替将军守家的副将……
他看你的眼神，藏着不该有的东西。`,

        storyHints: [
            { icon: '⚔️', text: '将军每2-3月回府一次，回来必须侍寝装忠贞' },
            { icon: '🔥', text: '和副将的关系是核心线，但极度危险' },
            { icon: '👁️', text: '管家老周是最大威胁，他只忠于将军' },
            { icon: '🐍', text: '赵姨娘可能发现你的秘密来要挟' },
            { icon: '💀', text: '将军知道真相 = 死，不只是你，沈渡也会死' },
            { icon: '🤔', text: '夫人可能已经察觉，但她的态度是关键' },
            { icon: '🌙', text: '将军不在时是行动窗口，但不能太明显' }
        ],

        specialEndings: [
            { title: '🗡️ 私奔天涯', hint: '带着沈渡逃离将军府……' },
            { title: '💀 东窗事发', hint: '被将军发现一切……' },
            { title: '👑 将军夫人', hint: '沈渡兵变夺权……' },
            { title: '🖤 两头圆满', hint: '将军战死沙场，你和沈渡名正言顺……' },
            { title: '😢 断情归顺', hint: '放弃沈渡，一心侍奉将军……' }
        ],

        customActions: {
            labels: {
                'secret': { title: '密会副将', icon: 'secret' }
            },
            hide: ['outing'],
            extra: []
        }
    },

    // ===== 剧本4：前世今生 =====
    'past_life': {
        id: 'past_life',
        title: '前世今生',
        subtitle: '因果未消，孽缘再续',
        icon: '🔮',
        tags: ['前世记忆', '因果', '虐恋', '反转'],
        difficulty: '★★★',
        preview: '你偶尔会做奇怪的梦——那些人的脸，你明明是第一次见，却莫名觉得眼熟。当碎片化的前世记忆逐渐浮现，你才发现……',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是知府新纳的通房。入府第一天就觉得这里似曾相识，院子里的海棠树，你甚至知道它后面藏着一块缺角的石头——可你明明从未来过。',
            personality: '敏感多思、常做噩梦、直觉很强、有时说出莫名其妙的话',
            stats: {
                beauty: 110, scheme: 70, prestige: 0,
                bedSkill: 5, silver: 8, healthValue: 80
            },
            skills: { music: 50, painting: 30, needlework: 20, cooking: 10, medicine: 40 }
        },

        mansion: { name: '江宁知府府', type: '知府府', dynasty: '宋', location: '江宁' },

        titleConfig: {
            master: '老爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.0,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '顾南辞', age: 35, gender: '男',
                role: '江宁知府', category: 'master',
                personality: '儒雅温厚、偶尔出神、看你时有恍惚、心有不可说的愧疚',
                appearance: '长身玉立，书卷气浓，眉目温和却总带一丝哀愁',
                favor: 20, bindng: 10, desire: 20, possessiveness: 15,
                status: '在书房审阅公文', isMaster: true,
                literacy: 200, martial: 40, power: 160, fickle: 15,
                preferences: [
                    { type: '喜欢会弹琴的女子', discovered: false },
                    { type: '对海棠花有特殊执念', discovered: false },
                    { type: '夜里常做噩梦', discovered: false }
                ]
            },
            {
                name: '顾夫人·林氏', age: 32, gender: '女',
                role: '知府夫人', category: 'wife',
                personality: '贤良淑德、但总用一种复杂的眼神看你、似乎认识你',
                appearance: '面容端庄，眉心一颗朱砂痣',
                favor: 5, jealousy: 15, desire: 0,
                status: '在佛堂抄经',
                npcBeauty: 130, npcScheme: 140, npcPrestige: 160,
                npcBedSkill: 90, npcSilver: 200,
                npcSkills: { music: 80, painting: 100, needlework: 60, cooking: 20, medicine: 0 },
                familyPower: 140, housekeepingAbility: 160, wifeAuthority: 150
            },
            {
                name: '薛无晦', age: 28, gender: '男',
                role: '知府幕僚', category: 'male',
                personality: '阴鸷冷淡、看你的眼神像看仇人、但有时又会下意识护你',
                appearance: '面容苍白瘦削，眼下有常年失眠的青痕，黑衣黑发如乌鸦',
                favor: -20, bindng: 0, desire: 0, possessiveness: 0,
                status: '在幕僚房翻阅卷宗',
                literacy: 190, martial: 100, power: 80, fickle: 0
            },
            {
                name: '连翘', age: 20, gender: '女',
                role: '三姨娘', category: 'competitor',
                personality: '天真活泼、对你莫名亲近、像前世欠你的',
                appearance: '眉目弯弯，笑起来像春天',
                favor: 40, jealousy: 10, desire: 0, status: '在院中喂鱼',
                npcBeauty: 140, npcScheme: 30, npcPrestige: 20,
                npcBedSkill: 60, npcSilver: 30,
                npcSkills: { music: 40, painting: 20, needlework: 80, cooking: 100, medicine: 0 }
            },
            {
                name: '法空', age: 45, gender: '男',
                role: '知府府常客·高僧', category: 'elder',
                personality: '看破红尘、第一次见你就说了一句"孽缘未了"',
                favor: 10, jealousy: 0, status: '在客房暂住',
                literacy: 200, martial: 0, power: 40, fickle: 0
            },
            {
                name: '阿杏', age: 14, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '胆小怕鬼、但很忠心',
                favor: 60, jealousy: 0, status: '在收拾房间'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '夜里常做奇怪的梦', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '会客之所', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '有一棵海棠树，你总觉得它很重要', npcs: ['any'] },
            { id: 'wife_room', name: '正院', desc: '夫人的佛堂', npcs: ['wife'] },
            { id: 'study', name: '书房', desc: '老爷批文的地方', npcs: ['master'] },
            { id: 'guest_room', name: '客房', desc: '高僧法空暂住', npcs: ['elder'] },
            { id: 'kitchen', name: '厨房', desc: '连翘常来做吃的', npcs: ['competitor','servant'] },
            { id: 'lake', name: '湖畔', desc: '府邸后面的小湖，月夜很美', npcs: ['any'] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】前世今生·因果轮回
1. 前世关系（主角不知道，随剧情碎片浮现）：
   - 前世主角是青楼名妓，才貌双绝
   - 顾南辞前世是负心书生，与主角情深却为前途抛弃她，导致她投湖自尽
   - 薛无晦前世是痴恋主角的穷书生，却眼睁睁看她被负，今生恨她又放不下
   - 连翘前世是主角的贴身丫鬟，为救主角挡了一刀而死
   - 林夫人前世是书生的正妻，害死了主角
2. 今生映射：
   - 顾南辞对主角有莫名的愧疚，总是出神
   - 薛无晦恨主角（前世执念），但会下意识保护她
   - 连翘对主角莫名亲近（前世忠仆）
   - 林夫人看主角的眼神复杂（前世的罪）
3. 前世记忆会以梦境、闪回、déjà vu的形式出现
4. 高僧法空能看到因果线，偶尔提点
5. 核心选择：还清孽债（放下）or 续前缘（纠缠）

【氛围】如梦似幻、宿命感强、温柔的表面下藏着前世的血债。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个17岁的女子被送入江宁知府府做通房。
走进府门的那一刻，她停住了——这个院子，这棵海棠树，她好像在梦里见过无数次。
知府顾南辞来看她时，她心跳漏了一拍，不是因为紧张，而是他的眉眼……太熟悉了。
那天夜里，她做了一个梦：一个穿着青楼衣裳的女子站在湖边，回头看了她一眼，满脸泪痕……

场景：
- 入府时对环境的诡异既视感
- 第一次见到知府时的心悸
- 夜里的梦境片段
- 一种说不清的宿命感

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `江宁知府顾南辞，儒雅温和，却总带一丝说不清的哀愁。

入府第一天，你就觉得这里太熟悉了。
院子里的海棠树、转角的石桥、甚至空气里的味道……
你明明从未来过，却好像在梦里走过千百遍。

知府看你的眼神，有一种奇怪的愧疚。
幕僚薛无晦看你的眼神，像看仇人。
三姨娘连翘一见你就笑，说"姐姐像我前世认识的人"。
寄住的高僧法空只说了一句："孽缘未了。"

你开始频繁做梦。
梦里有一个青楼女子、一个负心书生、一池冷水……
那些碎片似乎在告诉你，你的前世，死得不明不白。`,

        storyHints: [
            { icon: '🔮', text: '前世记忆会以梦境和既视感的形式浮现' },
            { icon: '💔', text: '知府前世负了你，今生他有愧疚' },
            { icon: '🖤', text: '薛无晦前世痴恋你，今生恨你又放不下' },
            { icon: '🌸', text: '连翘前世是你的忠仆，为你而死' },
            { icon: '⚠️', text: '夫人前世害死了你，今生她知道吗？' },
            { icon: '🙏', text: '高僧法空能看破前世，可以去询问' },
            { icon: '🌙', text: '海棠树下似乎藏着什么重要的东西' }
        ],

        specialEndings: [
            { title: '🔮 了却前缘', hint: '还清孽债，与过去和解……' },
            { title: '💕 再续良缘', hint: '与前世的爱人今生圆满……' },
            { title: '🗡️ 因果报应', hint: '让害过你的人付出代价……' },
            { title: '🕊️ 放下执念', hint: '前世已过，今生为自己而活……' },
            { title: '🖤 孽缘纠缠', hint: '爱恨纠缠，生生世世不放手……' }
        ]
    },

    // ===== 剧本5：白月光替身 =====
    'white_moonlight': {
        id: 'white_moonlight',
        title: '亡影替身',
        subtitle: '你像极了那个死去的人',
        icon: '🌙',
        tags: ['替身', '执念', '多男', '身份痛苦'],
        difficulty: '★★★★',
        preview: '你因容貌酷似安南王早逝的原配王妃被收入府。王爷透过你看另一个人，而世子和庶子……各有各的疯狂。',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是江南采买的丫鬟，被王府管事发现容貌酷似已故王妃，连夜送入府中。从此你活在亡者阴影下。',
            personality: '倔强不甘、外表柔弱内心刚烈、渴望被当作自己而非替身',
            stats: {
                beauty: 150, scheme: 50, prestige: 0,
                bedSkill: 0, silver: 5, healthValue: 85
            },
            skills: { music: 60, painting: 40, needlework: 30, cooking: 10, medicine: 0 }
        },

        mansion: { name: '安南王府', type: '王府', dynasty: '明', location: '金陵' },

        titleConfig: {
            master: '王爷', wife: '王妃', concubine: '侧妃',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','侧妃','正妃','王妃'],
            salaryMultiplier: 1.8,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'王妃旧居偏室','侍妾':'小院','侧妃':'独立院落',
                '正妃':'正院','王妃':'王妃殿'
            }
        },

        npcs: [
            {
                name: '萧衍', age: 45, gender: '男',
                role: '安南王', category: 'master',
                personality: '深情到病态、对亡妻执念极深、看你时眼里全是故人影子',
                appearance: '棱角分明，两鬓微霜，曾经英武不凡，因丧妻消沉了许多',
                favor: 25, bindng: 0, desire: 30, possessiveness: 60,
                status: '在王妃旧居枯坐', isMaster: true,
                literacy: 120, martial: 180, power: 220, fickle: 5,
                preferences: [
                    { type: '喜欢穿白衣的女子（亡妻常穿白）', discovered: false },
                    { type: '爱听《长相思》', discovered: false },
                    { type: '闻到茉莉花香会恍惚', discovered: false }
                ]
            },
            {
                name: '萧瑾言', age: 24, gender: '男',
                role: '世子（嫡长子）', category: 'male',
                personality: '克制隐忍、实则内心翻涌、曾深爱母亲、把对母亲的眷恋投射到你身上',
                appearance: '眉目间有母亲的影子，清瘦儒雅，常穿素色',
                favor: 10, bindng: 0, desire: 10, possessiveness: 0,
                status: '在书房读书',
                literacy: 180, martial: 60, power: 140, fickle: 5
            },
            {
                name: '萧瑾成', age: 21, gender: '男',
                role: '二公子（庶出）', category: 'male',
                personality: '阴郁偏激、恨亡王妃（因她导致生母失宠）、对你是折磨中的扭曲迷恋',
                appearance: '五官锋利，薄唇紧抿，眼神像刀子',
                favor: -30, bindng: 0, desire: 20, possessiveness: 0,
                status: '在练武场',
                literacy: 80, martial: 160, power: 100, fickle: 30
            },
            {
                name: '萧瑾安', age: 16, gender: '男',
                role: '三公子（亡王妃之子）', category: 'male',
                personality: '少年清澈、把你当母亲幻影依赖、这份依恋正在变质',
                appearance: '最像亡王妃的一个孩子，眉目如画，还带着少年的稚气',
                favor: 50, bindng: 30, desire: 0, possessiveness: 0,
                status: '在后院放风筝',
                literacy: 100, martial: 40, power: 60, fickle: 10
            },
            {
                name: '继王妃·程氏', age: 36, gender: '女',
                role: '继室王妃', category: 'wife',
                personality: '嫉恨亡王妃的阴影、你的出现是她最大噩梦',
                appearance: '容貌不输亡王妃，但总活在比较中',
                favor: -30, jealousy: 90, desire: 0,
                status: '在正院冷笑',
                npcBeauty: 150, npcScheme: 180, npcPrestige: 170,
                npcBedSkill: 130, npcSilver: 400,
                npcSkills: { music: 60, painting: 80, needlework: 40, cooking: 0, medicine: 60 },
                familyPower: 180, housekeepingAbility: 170, wifeAuthority: 160
            },
            {
                name: '嬷嬷·段氏', age: 58, gender: '女',
                role: '亡王妃的奶娘', category: 'servant',
                personality: '见到你就哭、把你当亡王妃再世、拼命保护你',
                favor: 80, jealousy: 0, status: '守在王妃旧居'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '王妃旧居·偏室', desc: '王爷让你住在亡妻旧处', npcs: [] },
            { id: 'queen_chamber', name: '王妃旧居·主室', desc: '一切保持原样，像一座坟', npcs: ['master'] },
            { id: 'main_hall', name: '正厅', desc: '王府会客', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '亡王妃亲手种的茉莉花', npcs: ['any'] },
            { id: 'study', name: '世子书房', desc: '世子常在此', npcs: ['male'] },
            { id: 'training_ground', name: '练武场', desc: '二公子发泄的地方', npcs: ['male'] },
            { id: 'wife_room', name: '正院', desc: '继王妃的地盘', npcs: ['wife'] },
            { id: 'kite_field', name: '后院空地', desc: '三公子放风筝的地方', npcs: ['male'] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】亡影替身·多重执念
1. 主角长得酷似已故王妃（难产而亡）
2. 王爷把主角当亡妻替身，叫她穿亡妃衣服、用亡妃的物件
3. 世子萧瑾言：克制中的母爱投射，禁忌感极强
4. 二公子萧瑾成：恨亡王妃→迁怒主角→在折磨中扭曲迷恋
5. 三公子萧瑾安：把主角当母亲幻影，依恋正在变质（少年初恋+恋母混合）
6. 继王妃程氏：恨透亡王妃，主角的出现让她疯狂
7. 老奶娘段嬷嬷：把主角当亡王妃转世，无条件保护
8. 核心痛点："你到底是谁？"——所有人透过你看另一个人，没人在乎真实的你

【氛围】阴郁华美、窒息压抑、旧影纠缠。每个人都在把自己的执念投射到你身上。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个17岁的江南少女被送入安南王府。
她被领进一间装饰华美却弥漫着陈旧气息的房间——那是已故王妃的寝殿。
衣柜里全是王妃的旧衣。梳妆台上的铜镜里映出她的脸……和墙上那幅画像惊人地相似。
老奶娘一见她就哭了出来，颤抖着手摸她的脸："小姐……小姐你回来了……"
她想说"我不是"，但一个沉重的声音从门口传来："让她穿上那件白衣。"
——是王爷。

场景：
- 住进亡王妃旧居的压抑和恐惧
- 与画像的惊人相似
- 老奶娘的失态
- 王爷的第一句话就是让你扮演亡妻
- 你不是她，但没人在乎

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `安南王萧衍，一代枭雄。
三年前，最爱的王妃难产而亡。他从此性情大变。

你因容貌酷似亡王妃被买入府中。
王爷让你住在亡妻的寝殿，穿亡妻的旧衣，用亡妻的名字……

王府三位公子：
· 世子萧瑾言（24）—— 亡王妃嫡子，克制中的母爱投射
· 二公子萧瑾成（21）—— 庶出，恨亡王妃，对你亦恨亦迷
· 三公子萧瑾安（16）—— 亡王妃幼子，把你当母亲

继王妃程氏恨透了亡王妃的阴影——你的出现，是她的噩梦。

你不是她。可这里没人在乎你是谁。`,

        storyHints: [
            { icon: '🌙', text: '王爷把你当替身，顺从能讨宠，但你永远不是你' },
            { icon: '🗡️', text: '二公子恨亡王妃，会折磨你，但可能产生扭曲的感情' },
            { icon: '💔', text: '世子对你的感情是禁忌中的禁忌' },
            { icon: '🧒', text: '三公子的依恋正在变质，小心处理' },
            { icon: '🐍', text: '继王妃是最大敌人，她有杀你的动机' },
            { icon: '👵', text: '段嬷嬷是你的保护伞，但她爱的也是亡王妃' },
            { icon: '❓', text: '你和亡王妃为什么如此相似？也许不只是巧合' }
        ],

        specialEndings: [
            { title: '🌙 成为新的她', hint: '彻底取代亡王妃的位置……' },
            { title: '🔥 撕碎旧影', hint: '让所有人看到真正的你……' },
            { title: '💕 某位公子', hint: '与某个人相爱，逃离替身宿命……' },
            { title: '🖤 疯王的执念', hint: '王爷的执念越来越深……' },
            { title: '❓ 身世真相', hint: '你为什么长得像她？也许你们本就……' }
        ],
               customActions: {
            hide: [],
            labels: {},
            extra: [
                {
                    id: 'explore_queen_room',
                    title: '探查旧居',
                    icon: 'eye',
                    action: "executeAction('free','趁无人时翻看亡王妃旧居里的物件，寻找关于她的线索和你们相似的原因')"
                },
                {
                    id: 'refuse_shadow',
                    title: '拒做替身',
                    icon: 'secret',
                    action: "executeAction('free','鼓起勇气表达自己不是亡王妃，想做自己而不是别人的影子')"
                }
            ]
        }


    },

    // ===== 剧本6：继母代位 =====
    'stepmother_proxy': {
        id: 'stepmother_proxy',
        title: '继母代位',
        subtitle: '国公丧妻，父子暗争',
        icon: '🏰',
        tags: ['禁忌', '父子', '替身', '扭曲'],
        difficulty: '★★★★★',
        preview: '国公夫人早逝，你因酷似亡妻被收房。国公拿你当替身，嫡子却将对亡母的执念投射于你……你被困在父子之间。',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是绸缎庄老板的女儿，父亲破产后将你卖入国公府。国公一见你便失态——你和他亡妻少女时代如出一辙。',
            personality: '聪慧敏锐、不甘为棋子、在夹缝中求生',
            stats: {
                beauty: 140, scheme: 75, prestige: 0,
                bedSkill: 5, silver: 12, healthValue: 85
            },
            skills: { music: 30, painting: 50, needlework: 40, cooking: 20, medicine: 0 }
        },

        mansion: { name: '靖安国公府', type: '国公府', dynasty: '明', location: '京城' },

        titleConfig: {
            master: '国公爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.6,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '陆鹤声', age: 48, gender: '男',
                role: '靖安国公', category: 'master',
                personality: '威严沉稳、对亡妻深情、把你当年轻时的她、宠溺又控制',
                appearance: '鬓角微白，面容尚有往日俊朗轮廓，身材高大',
                favor: 30, bindng: 10, desire: 35, possessiveness: 50,
                status: '在书房对着亡妻画像出神', isMaster: true,
                literacy: 140, martial: 100, power: 220, fickle: 10,
                preferences: [
                    { type: '喜欢穿淡蓝色的女子', discovered: false },
                    { type: '爱看你梳发的样子', discovered: false },
                    { type: '听你叫"老爷"时会出神', discovered: false }
                ]
            },
            {
                name: '陆行舟', age: 25, gender: '男',
                role: '嫡子（独子）', category: 'male',
                personality: '外表温润、内心暗涌、对亡母有极深的依恋、你的出现让他理智崩塌',
                appearance: '继承了母亲的清秀和父亲的骨架，温润如玉实则压抑成疾',
                favor: 5, bindng: 0, desire: 15, possessiveness: 0,
                status: '在前院会客',
                literacy: 170, martial: 80, power: 160, fickle: 10
            },
            {
                name: '姜姨娘', age: 30, gender: '女',
                role: '唯一的姨娘', category: 'competitor',
                personality: '隐忍多年终于熬出头、以为亡妻死后轮到自己、你的出现让她崩溃',
                appearance: '保养得宜，眉目间藏着多年的委屈和不甘',
                favor: -25, jealousy: 85, desire: 20, status: '在自己院中',
                npcBeauty: 110, npcScheme: 150, npcPrestige: 60,
                npcBedSkill: 120, npcSilver: 80,
                npcSkills: { music: 40, painting: 20, needlework: 100, cooking: 60, medicine: 40 }
            },
            {
                name: '陆行舟妻·王氏', age: 24, gender: '女',
                role: '少夫人', category: 'wife',
                personality: '精明世故、看破父子暗流、可能成为盟友也可能成为敌人',
                appearance: '举止得体，笑不达眼底',
                favor: 0, jealousy: 30, desire: 0,
                status: '在少爷院中理事',
                npcBeauty: 120, npcScheme: 170, npcPrestige: 140,
                npcBedSkill: 80, npcSilver: 200,
                npcSkills: { music: 60, painting: 80, needlework: 50, cooking: 0, medicine: 0 },
                familyPower: 150, housekeepingAbility: 180, wifeAuthority: 120
            },
            {
                name: '钱嬷嬷', age: 52, gender: '女',
                role: '管事嬷嬷', category: 'servant',
                personality: '精明势利、谁得势就帮谁',
                favor: -5, jealousy: 0, status: '在府中巡查'
            },
            {
                name: '小云', age: 16, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '忠心但胆小、常被吓到',
                favor: 55, jealousy: 0, status: '在你身边'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '偏院，但装饰和亡妻闺房一样', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '国公议事', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '幽静处', npcs: ['any'] },
            { id: 'study', name: '国公书房', desc: '挂着亡妻画像', npcs: ['master'] },
            { id: 'young_master', name: '少爷院', desc: '嫡子和少夫人住处', npcs: ['male','wife'] },
            { id: 'concubine_yard', name: '姜姨娘院', desc: '她在这等了十年', npcs: ['competitor'] },
            { id: 'ancestral', name: '祠堂', desc: '亡夫人牌位在此', npcs: [] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】继母代位·父子禁忌
1. 国公把主角当亡妻替身，极度宠溺+控制
2. 嫡子陆行舟对亡母有极深依恋（恋母情结），你的出现让他理智线崩塌
3. 核心冲突：父子都将情感投射于你，一个当替身宠，一个在禁忌边缘挣扎
4. 姜姨娘苦等多年终于要上位，你来了把她的希望全毁了→极度仇恨
5. 少夫人王氏看得清楚，可能利用你或帮你
6. 父子关系因你产生裂痕，可能走向极端
7. 嫡子可能为你弑父夺权 / 或者你挑拨父子后趁乱上位

【严重警告】这是最高难度剧本，任何一步走错都可能万劫不复
【氛围】压抑窒息、暗潮汹涌、华丽牢笼中的扭曲情感。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个18岁的商户女被卖入靖安国公府。
国公第一次见她就失态了——她长得太像他亡妻年轻时候了。
他命人把她安排在偏院，但房间里的摆设、帘帐、甚至枕头……全照着亡妻闺房复刻。
国公的独子陆行舟在院中与她擦肩而过——他看到她的脸时，手中的茶杯摔碎了。
没人捡，茶水顺着青石板流向她的脚边。

场景：
- 国公见到你时的失态
- 房间里令人窒息的"复刻"感
- 与嫡子的第一次对视
- 他碎裂的茶杯和沉默
- 你已经知道，这个府里不对劲

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `靖安国公陆鹤声，权倾一方。
两年前丧妻，至今郁郁。

你因容貌酷似亡妻而被买入府。
国公对你的宠，让人不安——他叫你穿亡妻的旧衣，用亡妻的旧物。

但更让你不安的是国公唯一的儿子。
嫡子陆行舟，二十五岁。
他看你的眼神……像见了鬼，又像见了最想见的人。

· 国公 —— 把你当亡妻再世，宠溺到窒息
· 陆行舟 —— 对亡母有深重执念，你的出现让他失控
· 姜姨娘 —— 苦等十年终于要上位，你毁了她一切
· 少夫人王氏 —— 看破一切，立场不明

你被困在父子之间。
他们爱的不是你，是一个死人的影子。`,

        storyHints: [
            { icon: '👴', text: '国公的宠来自替身执念，不是真的爱你' },
            { icon: '🔥', text: '嫡子的感情是最危险的线，一步即万丈深渊' },
            { icon: '🐍', text: '姜姨娘恨你入骨，她等了十年' },
            { icon: '🤔', text: '少夫人王氏可能是盟友，也可能利用你' },
            { icon: '💀', text: '父子因你反目的后果是家族覆灭级的' },
            { icon: '🌙', text: '祠堂里亡夫人的牌位前，也许藏着真相' }
        ],

        specialEndings: [
            { title: '🏰 国公夫人', hint: '彻底取代亡妻的位置……' },
            { title: '🔥 少爷的人', hint: '嫡子为你颠覆一切……' },
            { title: '🗡️ 鹬蚌相争', hint: '挑动父子，渔翁得利……' },
            { title: '🏃 逃出牢笼', hint: '带着真相和银子离开……' },
            { title: '💀 替身的代价', hint: '深陷执念，再也分不清你是谁……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'visit_shrine',
            title: '祠堂探秘',
            icon: 'eye',
            action: "executeAction('free','去祠堂看亡夫人的牌位，也许能在那里发现关于她和这个家族的秘密')"
        }
    ]
}

    },

    // ===== 剧本7：现代穿越 =====
    'modern_transmigration': {
        id: 'modern_transmigration',
        title: '穿越宅斗',
        subtitle: '现代灵魂，古代修罗场',
        icon: '⚡',
        tags: ['穿越', '搞笑', '金手指', '爽文'],
        difficulty: '★★',
        preview: '一觉醒来变成了通房丫鬟？？？内心疯狂吐槽古早宅斗剧本的你，决定用现代思维杀出一条血路。',

        playerNameEditable: true,

        player: {
            age: 19,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是现代大学生，睡觉醒来发现穿越成了富商的通房丫鬟。手机没了，外卖没了，但脑子还是你的。你决定用管理学、心理学和现代常识在古代杀出一条路。',
            personality: '外表装傻充愣、内心疯狂吐槽、适应力极强、敢想敢做',
            stats: {
                beauty: 100, scheme: 120, prestige: 0,
                bedSkill: 0, silver: 20, healthValue: 100
            },
            skills: { music: 0, painting: 10, needlework: 0, cooking: 60, medicine: 40 }
        },

        mansion: { name: '锦绣商行·宋宅', type: '商宅', dynasty: '宋', location: '杭州' },

        titleConfig: {
            master: '老爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.5,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '宋文渊', age: 34, gender: '男',
                role: '锦绣商行总东家', category: 'master',
                personality: '精明和善、爱财如命、对你的"奇思妙想"又惊又喜',
                appearance: '面目和善，笑起来眯眯眼，看着不像坏人',
                favor: 15, bindng: 0, desire: 20, possessiveness: 15,
                status: '在算账', isMaster: true,
                literacy: 160, martial: 20, power: 140, fickle: 40,
                preferences: [
                    { type: '对能帮他赚钱的人格外宽容', discovered: false },
                    { type: '喜欢聪明的女人', discovered: false },
                    { type: '嘴上说不好女色实际上很吃撩', discovered: false }
                ]
            },
            {
                name: '宋夫人·钱氏', age: 31, gender: '女',
                role: '正室夫人', category: 'wife',
                personality: '精明强干、掌管家务和一半生意、不好惹但讲道理',
                appearance: '珠圆玉润，穿金戴银，一看就是当家主母',
                favor: -5, jealousy: 25, desire: 0,
                status: '在对账本',
                npcBeauty: 100, npcScheme: 180, npcPrestige: 150,
                npcBedSkill: 80, npcSilver: 500,
                npcSkills: { music: 20, painting: 30, needlework: 40, cooking: 60, medicine: 0 },
                familyPower: 180, housekeepingAbility: 200, wifeAuthority: 180
            },
            {
                name: '白素', age: 23, gender: '女',
                role: '三姨娘', category: 'competitor',
                personality: '柔弱白莲、表面人畜无害、实际心机深沉',
                appearance: '弱柳扶风，说话细声细气',
                favor: 5, jealousy: 50, desire: 10, status: '在房中养病',
                npcBeauty: 160, npcScheme: 160, npcPrestige: 40,
                npcBedSkill: 100, npcSilver: 60,
                npcSkills: { music: 100, painting: 80, needlework: 60, cooking: 0, medicine: 0 }
            },
            {
                name: '宋掌柜', age: 40, gender: '男',
                role: '商行大掌柜', category: 'male',
                personality: '圆滑世故、如果你能帮他赚钱他就是你的人',
                favor: 0, jealousy: 0, status: '在商行忙碌',
                literacy: 150, martial: 10, power: 100, fickle: 30
            },
            {
                name: '小翠', age: 14, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '呆萌可爱、经常被你的现代话弄懵',
                favor: 65, jealousy: 0, status: '在你身边发呆'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '你偷偷在这搞"发明"', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '议事待客', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '散步思考', npcs: ['any'] },
            { id: 'kitchen', name: '厨房', desc: '你的现代菜谱施展之地', npcs: ['servant'] },
            { id: 'shop', name: '前铺', desc: '商行店面，或许可以参与', npcs: ['male'] },
            { id: 'wife_room', name: '正院', desc: '夫人的地盘', npcs: ['wife'] },
            { id: 'warehouse', name: '库房', desc: '什么材料都有', npcs: [] },
            { id: 'backgate', name: '后门', desc: '去街市的通道', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】穿越宅斗·现代VS古代
1. 主角是现代穿越者！有现代知识但不会功夫不会古代才艺
2. 她的优势：管理学思维、心理学套路、现代烹饪知识、基本科学、商业思维
3. 她的劣势：不懂古代礼仪（会闹笑话）、不会女红琴棋、偶尔蹦出现代词被人侧目
4. 商宅背景方便她搞发明赚钱（改良胭脂、做奶茶点心、写话本赚稿费）
5. 老爷是商人，对能赚钱的主意非常感兴趣
6. 夫人精明，不好糊弄，但如果能证明有价值她不会为难你
7. 白素是白莲花型选手，主角一眼识破但要找证据
8. 核心目标：赚够银子→赎身/站稳脚跟→活成爽文女主

【重要】AI描写时要体现主角的内心吐槽（现代人视角吐槽古代规矩），语气可以轻松幽默
【氛围】轻松中带紧张，爽文基调，偶尔温馨偶尔惊险。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个现代大学生一觉醒来发现自己穿越了。
她躺在一张硬邦邦的木床上，穿着古装，身边有个叫小翠的丫鬟喊她起床。
她内心两个字：卧槽。
经过疯狂适应（以及差点在院子里问"wifi密码是多少"的社死瞬间），她搞清了自己的身份——某个富商的通房丫鬟。

场景：
- 穿越醒来的懵逼
- 内心疯狂吐槽（古装好难穿、没有手机、厕所在哪）
- 迅速冷静下来分析形势（现代人的适应力）
- 给自己定了个目标：先活下去，再搞钱
- 语气可以幽默、轻松

只输出文字，不要JSON。简体中文！250-350字。风格要有趣！`,

        background: `你是一个现代大学生。
一觉醒来变成了宋朝商人的通房丫鬟。

没有手机。没有外卖。没有空调。
但你有一个现代人的大脑。

宋家状况：
· 老爷宋文渊 —— 精明商人，对能赚钱的点子来者不拒
· 夫人钱氏 —— 管家一把好手，不好惹但讲道理
· 三姨娘白素 —— 看起来柔弱？你一眼就看出白莲花本质
· 掌柜宋叔 —— 拉拢他等于拉拢半个商行

你的计划：
1. 先搞清规矩别犯傻（已经差点social death好几次）
2. 用现代知识赚钱（胭脂改良/新式点心/写话本）
3. 攒够银子要么赎身要么上位
4. 小心白莲花在背后搞你`,

        storyHints: [
            { icon: '⚡', text: '你有现代知识！可以搞发明赚钱' },
            { icon: '🤣', text: '说话注意，别蹦出现代词社死' },
            { icon: '💰', text: '老爷爱钱，用商业计划打动他' },
            { icon: '🌸', text: '白素是白莲花，一眼看穿但要找证据' },
            { icon: '🍵', text: '厨房是你的主场，古代版奶茶了解一下' },
            { icon: '📝', text: '会写字？写话本赚钱你懂的' },
            { icon: '⚠️', text: '古代礼仪多学学，闹笑话会掉威望' }
        ],

        specialEndings: [
            { title: '💰 商业女王', hint: '搞出自己的商业帝国……' },
            { title: '💕 征服商人心', hint: '让精明的老爷为你倾心……' },
            { title: '🏃 赎身自由', hint: '攒够银子回归自由身……' },
            { title: '📖 话本大家', hint: '你写的故事传遍天下……' },
            { title: '⚡ 穿越回去', hint: '也许有办法回到现代？……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'invent',
            title: '搞发明',
            icon: 'book',
            action: "executeAction('free','用现代知识搞点发明创造：改良胭脂配方、做新式点心、写话本赚钱……选一个试试')"
        },
        {
            id: 'inner_monologue',
            title: '内心吐槽',
            icon: 'free',
            action: "executeAction('free','作为现代人疯狂吐槽古代生活的各种不便和奇葩规矩，理清思路想想下一步怎么办')"
        }
    ]
}

    },
        // ===== 剧本8：真千金 =====
    'true_heiress': {
        id: 'true_heiress',
        title: '真假千金',
        subtitle: '以奴身归家，命运反转',
        icon: '🪞',
        tags: ['身世', '反转', '隐忍', '谋略'],
        difficulty: '★★★',
        preview: '你被拐卖多年，阴差阳错以丫鬟身份回到了自己的家。府中的"小姐"占了你的位置，你要隐忍查证，还是直接摊牌？',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你三岁时被人贩拐走，辗转卖了几次，最后以丫鬟身份被买入一个世家大族——进府后你越来越觉得不对劲。老爷的眉眼、院子里的桂花树、你手腕上的胎记……一切都在指向一个不敢相信的答案。',
            personality: '隐忍果敢、观察力极强、内心波涛汹涌外表不动声色',
            stats: {
                beauty: 120, scheme: 90, prestige: 0,
                bedSkill: 0, silver: 5, healthValue: 90
            },
            skills: { music: 10, painting: 20, needlework: 60, cooking: 50, medicine: 20 }
        },

        mansion: { name: '清河崔氏', type: '世家宅邸', dynasty: '唐', location: '洛阳' },

        titleConfig: {
            master: '老爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.3,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '崔敬之', age: 45, gender: '男',
                role: '崔家家主', category: 'master',
                personality: '沉稳威严、重门风、偶尔看你时恍惚、心底藏着十几年的愧疚',
                appearance: '面容方正，蓄着短须，眉目间——你照镜子时总觉得和他有几分相似',
                favor: 10, bindng: 0, desire: 10, possessiveness: 10,
                status: '在前厅议事', isMaster: true,
                literacy: 180, martial: 60, power: 200, fickle: 10,
                preferences: [
                    { type: '爱吃桂花糕（你不知道为什么自己也爱吃）', discovered: false },
                    { type: '书房里锁着一个旧荷包', discovered: false },
                    { type: '每年三月初三会去城外河边', discovered: false }
                ]
            },
            {
                name: '崔夫人·郑氏', age: 42, gender: '女',
                role: '正室夫人', category: 'wife',
                personality: '慈和温厚、但看到你手腕胎记时曾失态过一瞬、随即掩饰过去',
                appearance: '眉目温柔，鬓边已有银丝，笑容里带着化不开的哀愁',
                favor: 15, jealousy: 0, desire: 0,
                status: '在正院做针线',
                npcBeauty: 90, npcScheme: 130, npcPrestige: 180,
                npcBedSkill: 70, npcSilver: 300,
                npcSkills: { music: 60, painting: 80, needlework: 150, cooking: 40, medicine: 20 },
                familyPower: 170, housekeepingAbility: 190, wifeAuthority: 180
            },
            {
                name: '崔婉儿', age: 17, gender: '女',
                role: '崔家小姐（假千金）', category: 'competitor',
                personality: '表面娇贵天真、实则敏感多疑、发现你和她长得有几分像后开始心虚害怕',
                appearance: '五官精致但和崔家人不太像，细看之下反而和管事妈妈有几分神似',
                favor: -10, jealousy: 40, desire: 0, status: '在闺房绣花',
                npcBeauty: 130, npcScheme: 100, npcPrestige: 120,
                npcBedSkill: 0, npcSilver: 200,
                npcSkills: { music: 80, painting: 100, needlework: 40, cooking: 0, medicine: 0 }
            },
            {
                name: '崔明轩', age: 22, gender: '男',
                role: '崔家长子', category: 'male',
                personality: '正直温和、待下人有礼、对你格外关照但说不清为什么',
                appearance: '眉目清朗，和你的眉眼有五分相似',
                favor: 20, bindng: 0, desire: 0, possessiveness: 0,
                status: '在书房读书',
                literacy: 180, martial: 80, power: 140, fickle: 5
            },
            {
                name: '赵姑姑', age: 48, gender: '女',
                role: '管事妈妈（假千金生母）', category: 'servant',
                personality: '精明圆滑、紧张不安、偷偷关注你的一举一动',
                favor: -20, jealousy: 0, status: '在府中走动'
            },
            {
                name: '春杏', age: 15, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '嘴碎热心、爱打听消息',
                favor: 55, jealousy: 0, status: '在你身边叽叽喳喳'
            },
            {
                name: '严先生', age: 55, gender: '男',
                role: '崔家门客/西席', category: 'elder',
                personality: '老学究、当年亲眼见过真小姐的胎记、可能认出你',
                favor: 5, jealousy: 0, status: '在学堂教书',
                literacy: 200, martial: 0, power: 30, fickle: 0
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '偏院丫鬟住处', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '崔家议事', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '有一棵桂花树，你总想在树下坐坐', npcs: ['any'] },
            { id: 'wife_room', name: '正院', desc: '夫人的住处', npcs: ['wife'] },
            { id: 'miss_room', name: '小姐闺房', desc: '假千金的领地', npcs: ['competitor'] },
            { id: 'study', name: '书房', desc: '长子常在此', npcs: ['male'] },
            { id: 'school', name: '学堂', desc: '严先生教书的地方', npcs: ['elder'] },
            { id: 'storage', name: '库房', desc: '旧物都堆在这里，也许有线索', npcs: [] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】真假千金·身世之谜
1. 主角是崔家走失的真千金，三岁被拐，以丫鬟身份回到本家
2. 现在的"崔小姐"是管事妈妈赵姑姑的女儿，当年赵姑姑趁乱把自己女儿换了进来
3. 主角手腕内侧有月牙形胎记——和崔家走失女儿一样
4. 夫人郑氏见过胎记但不敢相信（怕空欢喜）
5. 老爷崔敬之看主角总觉得亲切，说不清为什么
6. 假千金崔婉儿察觉到危险，开始暗中打压主角
7. 赵姑姑是幕后推手，绝不能让真相暴露
8. 长子崔明轩对主角有种兄妹般的亲切感
9. 严先生可能认出胎记——关键NPC
10. 核心选择：揭露真相恢复身份 OR 保持现状暗中积蓄力量 OR 另有图谋

【线索系统】主角可以通过打探、翻找旧物、询问老仆来逐步拼凑真相
【氛围】悬疑+隐忍+步步为营。表面是宅斗，内核是身份之谜。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个17岁的少女被人牙子卖入洛阳清河崔氏做丫鬟。
走进崔府大门的那一刻，她停住了脚步——院子里那棵桂花树，她在梦里见过无数次。
管事妈妈赵姑姑看到她时脸色一变，随即恢复如常。
夫人郑氏在正院见她，目光落在她袖口不小心露出的手腕上，突然握紧了手中的念珠。
"你……手腕上这是什么？"
"回夫人，胎记。打小就有。"
夫人沉默了很久，才缓缓说："下去吧。"
那天夜里，她趴在硬邦邦的床板上，想起了一个很远很远的梦——梦里有个女人抱着她哭，喊着一个她听不清的名字。

场景：
- 入府时对桂花树的既视感
- 赵姑姑的短暂失态
- 夫人看到胎记时的反应
- 夜里的模糊记忆

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `洛阳清河崔氏，百年世家。

十四年前，崔家三岁的小女儿走失。
夫人郑氏哭瞎了一只眼，老爷崔敬之找遍天下无果。
后来管事妈妈赵姑姑"找回"了小姐——如今的崔婉儿。

你是新买的丫鬟。
但你手腕上有一个月牙形胎记。
你总梦见桂花树和一个哭泣的女人。
你长得……和崔家老爷有几分相似。

府中的人：
· 老爷崔敬之 —— 看你时总恍惚
· 夫人郑氏 —— 看到你胎记时失态了一瞬
· 崔小姐婉儿 —— 她和崔家人长得一点都不像
· 管事赵姑姑 —— 她看你的眼神，像看一个威胁
· 长子崔明轩 —— 对你莫名亲切

你不确定自己是谁。
但这个家，好像在梦里等了你很久。`,

        storyHints: [
            { icon: '🪞', text: '你手腕的月牙胎记是关键线索' },
            { icon: '👀', text: '夫人郑氏可能认出了你，但不敢相信' },
            { icon: '🐍', text: '赵姑姑是假千金的生母，她绝不会让真相暴露' },
            { icon: '🔍', text: '库房里可能有旧物证据' },
            { icon: '📚', text: '严先生当年见过真小姐，去找他谈谈' },
            { icon: '⚠️', text: '假千金已经察觉到危险，她会先下手为强' },
            { icon: '💕', text: '长子崔明轩如果知道真相——你们是亲兄妹' }
        ],

        specialEndings: [
            { title: '👑 真相大白', hint: '恢复身份，重归千金……' },
            { title: '🤝 姐妹并存', hint: '揭露真相但选择原谅假千金……' },
            { title: '🗡️ 取而代之', hint: '不声不响地取代她……' },
            { title: '🏃 带着真相离开', hint: '知道了答案但选择自由……' },
            { title: '💔 真相太残酷', hint: '也许不知道比知道更好……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'search_clue',
            title: '搜寻线索',
            icon: 'eye',
            action: "executeAction('free','偷偷去库房或老物件堆里翻找身世线索，寻找能证明你是真千金的证据')"
        },
        {
            id: 'test_birthmark',
            title: '试探身份',
            icon: 'secret',
            action: "executeAction('free','有意无意地在某人面前露出手腕上的月牙胎记，观察他们的反应')"
        }
    ]
}

    },

    // ===== 剧本9：修罗场 =====
    'shura_field': {
        id: 'shura_field',
        title: '修罗场',
        subtitle: '所有人都想要你',
        icon: '🔥',
        tags: ['雄竞', '多男', '争夺', '高能'],
        difficulty: '★★★★',
        preview: '你被送入藩王府，本以为只是一个通房。但藩王、谋士、将军、暗卫……每个男人都在暗中角力，而你是他们争夺的中心。',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是江南名妓之女,母亲去世后被卖入藩王府。你继承了母亲的绝世容颜，从进府第一天起就成了风暴中心。',
            personality: '风情天成、冷静从容、擅长在男人之间周旋、内心渴望一份真心',
            stats: {
                beauty: 160, scheme: 80, prestige: 0,
                bedSkill: 30, silver: 10, healthValue: 90
            },
            skills: { music: 80, painting: 40, needlework: 10, cooking: 20, medicine: 0 }
        },

        mansion: { name: '靖南藩王府', type: '藩王府', dynasty: '明', location: '昆明' },

        titleConfig: {
            master: '王爷', wife: '王妃', concubine: '侧妃',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','侧妃','正妃','王妃'],
            salaryMultiplier: 1.8,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','侧妃':'独立院落',
                '正妃':'正院','王妃':'王妃殿'
            }
        },

        npcs: [
            {
                name: '赵承渊', age: 32, gender: '男',
                role: '靖南藩王', category: 'master',
                personality: '霸道强势、占有欲极强、得不到的才是最好的、一旦认定就不撒手',
                appearance: '虎目鹰鼻，身形雄壮，浑身上下充满压迫感，笑起来像猎豹',
                favor: 20, bindng: 0, desire: 45, possessiveness: 50,
                status: '在议事厅', isMaster: true,
                literacy: 100, martial: 220, power: 250, fickle: 30,
                preferences: [
                    { type: '越得不到越想要', discovered: false },
                    { type: '喜欢有骨气的女人', discovered: false },
                    { type: '看到别的男人靠近你就炸', discovered: false }
                ]
            },
            {
                name: '沈鹤之', age: 28, gender: '男',
                role: '首席谋士', category: 'male',
                personality: '温润如玉的表面下藏着深不见底的心机、对你是蓄谋已久的温柔陷阱',
                appearance: '白衣执扇，面如冠玉，笑容永远恰到好处，像一件精美的瓷器',
                favor: 15, bindng: 0, desire: 30, possessiveness: 0,
                status: '在书房弈棋',
                literacy: 200, martial: 40, power: 180, fickle: 5
            },
            {
                name: '韩铁衣', age: 30, gender: '男',
                role: '亲卫统领', category: 'male',
                personality: '铁血粗犷、不善言辞、对你的感情笨拙直接、会默默挡在你前面',
                appearance: '满脸胡茬，虎背熊腰，身上总有旧伤疤，笑起来憨但眼睛很亮',
                favor: 10, bindng: 0, desire: 15, possessiveness: 0,
                status: '在校场练兵',
                literacy: 30, martial: 230, power: 140, fickle: 0
            },
            {
                name: '影', age: 24, gender: '男',
                role: '王爷暗卫', category: 'male',
                personality: '沉默如影、面无表情、奉命保护你但逐渐越界、说话极少每句都要命',
                appearance: '黑衣蒙面，露出的眼睛冷如寒潭，摘下面巾后是一张过分清秀的脸',
                favor: 5, bindng: 0, desire: 0, possessiveness: 0,
                status: '在暗处',
                literacy: 80, martial: 250, power: 50, fickle: 0
            },
            {
                name: '王妃·李氏', age: 30, gender: '女',
                role: '端庄王妃', category: 'wife',
                personality: '大家闺秀、表面贤惠、实则掌控后院、对威胁绝不手软',
                appearance: '雍容华贵，总是笑着，但笑不达眼底',
                favor: -10, jealousy: 50, desire: 0,
                status: '在正院品茶',
                npcBeauty: 140, npcScheme: 190, npcPrestige: 200,
                npcBedSkill: 100, npcSilver: 500,
                npcSkills: { music: 80, painting: 60, needlework: 40, cooking: 0, medicine: 30 },
                familyPower: 200, housekeepingAbility: 180, wifeAuthority: 190
            },
            {
                name: '阿鸢', age: 16, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '机灵八卦、消息灵通',
                favor: 60, jealousy: 0, status: '在打听八卦'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '偏院，但暗卫就在屋顶', npcs: [] },
            { id: 'main_hall', name: '议事厅', desc: '王爷议事之所', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '月夜适合"偶遇"', npcs: ['any'] },
            { id: 'study', name: '谋士书房', desc: '沈鹤之常在此', npcs: ['male'] },
            { id: 'training_ground', name: '校场', desc: '韩铁衣练兵处', npcs: ['male'] },
            { id: 'wife_room', name: '正院', desc: '王妃领地', npcs: ['wife'] },
            { id: 'rooftop', name: '阁楼天台', desc: '暗卫"影"常出没', npcs: ['male'] },
            { id: 'wine_cellar', name: '酒窖', desc: '幽暗私密之所', npcs: [] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】修罗场·多男雄竞
1. 四个男人都对主角有不同形式的感情/欲望：
   - 赵承渊（王爷）：霸道占有，你是他的通房他不允许别人觊觎，越反抗越想征服
   - 沈鹤之（谋士）：温柔圈套，每一步都是算计但情深至此，像温水煮蛙
   - 韩铁衣（统领）：笨拙直接，不会说好听的但会拿命护你
   - 影（暗卫）：冷面深情，话少但每一个动作都在越界
2. 雄竞要素：四人互相察觉对方的心思，暗中较劲
   - 王爷发现谋士对你有心→信任裂痕
   - 统领和暗卫因为你产生摩擦
   - 谋士利用信息差制造与你独处的机会
3. 王妃是后院最大威胁，她不会坐视你分走所有人的注意力
4. 主角可以心有所属也可以全部周旋

【氛围】荷尔蒙炸裂、张力拉满、每个眼神交汇都是火花。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个18岁的绝色女子被送入靖南藩王府做通房。
王爷赵承渊第一次见她，目光就钉在了她身上，当场拍板留下。
谋士沈鹤之随手收起了棋子，嘴角不自觉地弯了一下。
亲卫统领韩铁衣正好路过前院，看了她一眼就撞到了柱子上。
而暗处的某个屋顶上，一双冷淡的眼睛也多停留了三秒——这对那个从不多看任何人一眼的暗卫来说，已经是惊天动地。

场景：
- 入府时四个男人各自的反应（各有特色）
- 王妃在帘后冷冷地看着这一切
- 你意识到这个府邸暗流涌动
- 一种被猎物包围的感觉和不安

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `靖南藩王赵承渊，一方霸主。

你因绝世容颜被送入王府。
进府第一天，你就同时吸引了四个男人的目光——

· 王爷赵承渊 —— 霸道占有，你是他的，谁也不能碰
· 谋士沈鹤之 —— 温润似玉，每个笑容都是温柔陷阱
· 统领韩铁衣 —— 铁血粗犷，笨嘴拙舌但拿命护你
· 暗卫"影" —— 沉默如影，三秒对视已是他的全部告白

王妃李氏在帘后冷笑。
她见过太多想争宠的女人——
但从没见过一个人，能同时让这四个男人失态。

你站在漩涡中心。
他们都想要你。
你能全身而退吗？`,

        storyHints: [
            { icon: '👑', text: '王爷占有欲极强，和别人走太近会触发他的暴怒' },
            { icon: '🦊', text: '谋士的温柔全是计算过的，别被迷惑——或者享受它' },
            { icon: '🐻', text: '统领不会说好听的话，但他会用命证明' },
            { icon: '🌑', text: '暗卫在暗处，他知道你的一切行踪' },
            { icon: '🐍', text: '王妃是后院真正的掌控者，不要小看她' },
            { icon: '⚔️', text: '他们会因你互相撕裂，你是导火索' },
            { icon: '💕', text: '也许只有一个人是真心的——找出来' }
        ],

        specialEndings: [
            { title: '👑 王妃', hint: '成为王爷唯一……' },
            { title: '🦊 谋士之妻', hint: '和沈鹤之远走高飞……' },
            { title: '🐻 将军夫人', hint: '和韩铁衣浪迹天涯……' },
            { title: '🌑 暗卫私奔', hint: '他摘下面巾的那一刻……' },
            { title: '🔥 修罗终局', hint: '他们为你反目，血染王府……' },
            { title: '🕊️ 全身而退', hint: '谁都不选，带着自由离开……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'play_field',
            title: '挑拨雄竞',
            icon: 'secret',
            action: "executeAction('free','有意在某个男人面前提起另一个男人对你的好，看他的反应，让他们互相较劲')"
        }
    ]
}

    },

    // ===== 剧本10：心有所属 =====
    'already_in_love': {
        id: 'already_in_love',
        title: '心有所属',
        subtitle: '心里有人，身不由己',
        icon: '💔',
        tags: ['被迫', '醋意', '占有欲', '逃离'],
        difficulty: '★★★',
        preview: '你心里有一个人，却被迫成了别人的通房。你一心想逃，主人从不在意到醋意大发——你越想跑，他越不放手。',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你和青梅竹马的邻家书生两情相悦，私定了终身。但父亲赌债缠身，将你卖入提刑官府中抵债。分别那天他追着马车跑了三里路，你们的信物——半块玉佩还挂在你脖子上。',
            personality: '倔强深情、不屈服于命运、心里只有一个人、为了逃离什么都敢做',
            stats: {
                beauty: 115, scheme: 60, prestige: 0,
                bedSkill: 0, silver: 3, healthValue: 90
            },
            skills: { music: 30, painting: 50, needlework: 40, cooking: 30, medicine: 10 }
        },

        mansion: { name: '苏州提刑使府', type: '官邸', dynasty: '宋', location: '苏州' },

        titleConfig: {
            master: '大人', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.2,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '谢临渊', age: 30, gender: '男',
                role: '苏州提刑使', category: 'master',
                personality: '冷面寡情→察觉你心有旁人后醋意爆发→占有欲从零飙到满→从"无所谓"到"你是我的谁也不许碰"',
                appearance: '面容冷峻英俊，眼尾上挑透着几分凉薄，穿官服时很有压迫感',
                favor: 5, bindng: 0, desire: 15, possessiveness: 10,
                status: '在公堂审案', isMaster: true,
                literacy: 190, martial: 120, power: 180, fickle: 20,
                preferences: [
                    { type: '不喜欢哭哭啼啼的', discovered: false },
                    { type: '会被倔强不服软的态度吸引', discovered: false },
                    { type: '看到你脖子上的玉佩会不高兴', discovered: false }
                ]
            },
            {
                name: '林望', age: 19, gender: '男',
                role: '你的心上人（城中书生）', category: 'male',
                personality: '温柔深情、痴心不改、为了你想尽办法靠近提刑府',
                appearance: '清秀书生，衣着朴素但干净，眼里只有你',
                favor: 100, bindng: 80, desire: 30, possessiveness: 0,
                status: '在府外徘徊（你不知道他已追到苏州）',
                literacy: 150, martial: 20, power: 10, fickle: 0
            },
            {
                name: '谢夫人·陈氏', age: 28, gender: '女',
                role: '提刑使夫人', category: 'wife',
                personality: '高傲冷漠、但意外地不怎么为难你、因为她自己的婚姻也不幸',
                appearance: '清冷美人，不苟言笑',
                favor: 0, jealousy: 10, desire: 0,
                status: '在正院看书',
                npcBeauty: 140, npcScheme: 150, npcPrestige: 170,
                npcBedSkill: 70, npcSilver: 300,
                npcSkills: { music: 100, painting: 80, needlework: 30, cooking: 0, medicine: 0 },
                familyPower: 160, housekeepingAbility: 140, wifeAuthority: 160
            },
            {
                name: '秋娘', age: 24, gender: '女',
                role: '二姨娘', category: 'competitor',
                personality: '风骚泼辣、最擅长争宠、视你为新的竞争对手',
                appearance: '浓妆艳抹，身段妖娆',
                favor: -10, jealousy: 60, desire: 40, status: '在自己院里',
                npcBeauty: 145, npcScheme: 110, npcPrestige: 30,
                npcBedSkill: 140, npcSilver: 60,
                npcSkills: { music: 60, painting: 10, needlework: 20, cooking: 40, medicine: 0 }
            },
            {
                name: '陆沉', age: 35, gender: '男',
                role: '提刑府师爷', category: 'male',
                personality: '油滑世故、如果给他好处会帮你传信',
                favor: 0, jealousy: 0, status: '在衙门办公',
                literacy: 170, martial: 10, power: 80, fickle: 50
            },
            {
                name: '鸣笛', age: 14, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '安静细心、帮你藏东西',
                favor: 50, jealousy: 0, status: '在你身边'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '你把半块玉佩藏在枕头下', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '大人会客', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '围墙外就是街道……他也许在那边', npcs: ['any'] },
            { id: 'study', name: '书房', desc: '大人看公文的地方', npcs: ['master'] },
            { id: 'wife_room', name: '正院', desc: '夫人住处', npcs: ['wife'] },
            { id: 'courtyard', name: '前院', desc: '师爷在此办公', npcs: ['male'] },
            { id: 'wall_corner', name: '围墙角落', desc: '最矮的一段墙，也许爬得过去', npcs: [] },
            { id: 'backgate', name: '后门', desc: '有门房把守', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】心有所属·占有欲觉醒
1. 主角心里有人（书生林望），脖子上挂着定情信物半块玉佩
2. 主人谢临渊一开始对主角无所谓，通房而已
3. 关键转折：谢临渊发现主角心有旁人后，占有欲从0飙到100
   - 发现她藏玉佩→不高兴
   - 发现她想逃跑→暴怒
   - 发现有书生在府外徘徊→醋到发疯
   - 越得不到她的心越想征服
4. 书生林望已追到苏州，想方设法和主角联系（传信/偶遇/托人带话）
5. 主角在逃离和留下之间挣扎：
   - 谢临渊越来越好→是真情还是占有？
   - 林望越来越冒险→是深情还是不自量力？
6. 师爷陆沉可以被收买传信，但也可能告密
7. 夫人陈氏自己婚姻不幸，可能同情主角，也可能利用

【核心爽点】男主从"不在乎"到"为你疯"的转变过程
【氛围】压抑的深情、逃离的渴望、被囚的自由。三角拉扯。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个17岁的少女被父亲卖入苏州提刑使府做通房。
分别的那天，她的心上人——一个穷书生追着马车跑了三里路。
她把他给的半块玉佩死死攥在手心里，指甲陷进肉里都没感觉。
入了府，提刑使谢临渊只扫了她一眼，淡淡说了句"安排下去"就走了。
他甚至没记住她的名字。
夜里，她躺在硬板床上，把玉佩贴在胸口——
围墙外面好像有人在喊她的名字。她竖起耳朵，心跳如擂鼓。
不确定是风声，还是……他追来了。

场景：
- 被卖入府的悲痛
- 主人的冷淡无视
- 夜里握着玉佩的不甘
- 围墙外隐约的声音

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `苏州提刑使谢临渊，三十岁，冷面如阎罗。
他买你进府，只是因为缺个通房。
他甚至没记住你的名字。

但你心里只有一个人。
邻家书生林望，你们青梅竹马，私定终身。
分别那天他追着马车跑了三里。
你脖子上挂着他给的半块玉佩——另一半在他手里。

你的计划很简单：逃出去，找到他。

可是你不知道——
谢临渊开始注意你了。
从你第一次在他面前倔强不低头开始。
从他发现你脖子上那块不属于他的玉佩开始。
从他发现你想逃跑的那一刻开始——

这个冷面男人的占有欲，正在一点一点觉醒。`,

        storyHints: [
            { icon: '💔', text: '你的玉佩是核心道具，被主人发现会触发大事件' },
            { icon: '🏃', text: '逃跑机会有但极少，每次失败代价更大' },
            { icon: '🔥', text: '主人的占有欲会随你的反抗指数级增长' },
            { icon: '💌', text: '师爷可以帮你传信，但可能反泄密' },
            { icon: '🤝', text: '夫人可能同情你——或者利用你' },
            { icon: '⚠️', text: '林望在府外，他的冒险行为可能害了你们两个' },
            { icon: '❓', text: '谢临渊的感情是真心还是征服欲？只有走下去才知道' }
        ],

        specialEndings: [
            { title: '🏃 成功出逃', hint: '和林望一起消失在人海中……' },
            { title: '💕 征服冷面', hint: '谢临渊为你改变一切……' },
            { title: '💔 三角抉择', hint: '深情书生vs霸道主人，你选谁？' },
            { title: '👑 提刑夫人', hint: '谢临渊休妻立你为正……' },
            { title: '😢 错付深情', hint: '你逃出去了，却发现林望已经……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'wall_listen',
            title: '围墙传话',
            icon: 'secret',
            action: "executeAction('free','偷偷靠近围墙角落，看看心上人林望是否在外面等你，尝试隔墙传话')"
        },
        {
            id: 'hide_jade',
            title: '藏好玉佩',
            icon: 'eye',
            action: "executeAction('free','重新找一个更隐蔽的地方藏好半块玉佩，不能让主人发现这个定情信物')"
        },
        {
            id: 'plan_escape',
            title: '谋划出逃',
            icon: 'location',
            action: "executeAction('free','暗中观察府邸的守卫规律、围墙薄弱处、后门换班时间，为出逃做准备')"
        }
    ]
}

    },

    // ===== 剧本11：追妻火葬场 =====
    'chase_wife': {
        id: 'chase_wife',
        title: '追妻火葬场',
        subtitle: '当初不要，如今跪求',
        icon: '🔥',
        tags: ['追妻', '打脸', '火葬场', '双男主'],
        difficulty: '★★★',
        preview: '你被指给嫡次子做通房，他嫌你碍眼，把你推给了庶兄。庶兄待你真心实意。等他回过神来——晚了。',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是家中长辈安排给嫡次子顾子衡的通房。他嫌弃你出身低微，连正眼都不给，直接把你推给了庶兄顾子安去"使唤"。你咽下委屈，跟了庶兄。',
            personality: '隐忍坚韧、不卑不亢、被真心对待后会全力以赴',
            stats: {
                beauty: 110, scheme: 55, prestige: 0,
                bedSkill: 0, silver: 5, healthValue: 90
            },
            skills: { music: 20, painting: 30, needlework: 60, cooking: 50, medicine: 10 }
        },

        mansion: { name: '余杭顾府', type: '世家', dynasty: '明', location: '余杭' },

        titleConfig: {
            master: '二爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.0,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '顾子衡', age: 22, gender: '男',
                role: '嫡次子（原本的主人）', category: 'master',
                personality: '前期：高傲冷漠、嫌弃你、觉得你配不上他→中期：发现你的好开始后悔→后期：追妻火葬场、低到尘埃里求你回来',
                appearance: '面容英俊但总是冷着脸，穿戴讲究，眼高于顶',
                favor: -20, bindng: 0, desire: 5, possessiveness: 0,
                status: '在自己院中', isMaster: true,
                literacy: 150, martial: 100, power: 160, fickle: 40,
                preferences: [
                    { type: '嘴上嫌弃实际开始在意', discovered: false },
                    { type: '看到你和庶兄亲近会暴躁', discovered: false },
                    { type: '后悔但拉不下脸', discovered: false }
                ]
            },
            {
                name: '顾子安', age: 25, gender: '男',
                role: '庶兄', category: 'male',
                personality: '温柔宽厚、不争不抢、细心体贴、因庶出一直被忽视、对你是真心实意的好',
                appearance: '眉目温和，总穿洗得发白的旧衫，笑容暖得像冬天的太阳',
                favor: 40, bindng: 20, desire: 10, possessiveness: 0,
                status: '在偏院整理书册',
                literacy: 170, martial: 50, power: 40, fickle: 0
            },
            {
                name: '顾老夫人', age: 65, gender: '女',
                role: '祖母', category: 'elder',
                personality: '精明慈祥、最初安排你给次子、发现他不珍惜后默许你跟了庶孙',
                appearance: '满头银发，精神矍铄',
                favor: 20, jealousy: 0, status: '在上房',
                npcBeauty: 50, npcScheme: 180, npcPrestige: 250,
                npcBedSkill: 0, npcSilver: 500,
                npcSkills: { music: 60, painting: 40, needlework: 80, cooking: 0, medicine: 40 },
                familyPower: 200, housekeepingAbility: 180, wifeAuthority: 200
            },
            {
                name: '顾子衡妻·赵氏', age: 20, gender: '女',
                role: '嫡次子正妻', category: 'wife',
                personality: '泼辣霸道、当初也看不上你、现在丈夫开始后悔她慌了',
                appearance: '华服美人，下巴总是抬得很高',
                favor: -15, jealousy: 40, desire: 0,
                status: '在正院理事',
                npcBeauty: 130, npcScheme: 120, npcPrestige: 140,
                npcBedSkill: 80, npcSilver: 200,
                npcSkills: { music: 40, painting: 60, needlework: 20, cooking: 0, medicine: 0 },
                familyPower: 130, housekeepingAbility: 100, wifeAuthority: 120
            },
            {
                name: '小满', age: 15, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '嫉恶如仇、替你打抱不平、经常怼人',
                favor: 65, jealousy: 0, status: '在你身边生闲气'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '庶兄院·厢房', desc: '你现在跟了庶兄', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '顾府议事', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '"偶遇"的高发地', npcs: ['any'] },
            { id: 'elder_room', name: '上房', desc: '老夫人住处', npcs: ['elder'] },
            { id: 'shu_yuan', name: '庶兄书房', desc: '庶兄常在此', npcs: ['male'] },
            { id: 'di_yuan', name: '嫡次子院', desc: '他的地盘，你本该住这', npcs: ['master','wife'] },
            { id: 'kitchen', name: '厨房', desc: '做点好吃的', npcs: ['servant'] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】追妻火葬场·双男主
1. 嫡次子顾子衡嫌弃主角，把她推给庶兄顾子安
2. 庶兄是真心对主角好：会给她带吃的、怕她冷给她披衣服、尊重她的意愿
3. 核心爽点——顾子衡的心理变化：
   阶段1：嫌弃（"这种庸脂俗粉也配"）
   阶段2：无视（把你推给庶兄后不闻不问）
   阶段3：在意（无意间看到你对庶兄笑，心里不舒服）
   阶段4：后悔（发现你其实很好，但你已经不看他了）
   阶段5：追妻（放下身段来找你，但你已经对庶兄有感情）
   阶段6：火葬场（你越不理他他越疯，但你有权不原谅）
4. 老夫人是关键角色：她看出子衡不珍惜，默许你跟庶孙
5. 嫡次子正妻赵氏：慌了，丈夫突然在意你让她感到威胁
6. AI要着重刻画顾子衡从傲慢到卑微的转变！

【核心爽点】"你当初不要我，现在跪着求我也没用"
【氛围】先苦后甜、打脸爽文、但也有真情实感。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

一个17岁的少女被指给余杭顾家嫡次子顾子衡做通房。
她怀着忐忑到了嫡次子院中，还没来得及行礼，迎面就是一盆冷水——
"谁要的通房？送走。"顾子衡连看都没看她一眼。
"老夫人安排的，送不走。"管事嬷嬷为难。
"那给大哥送去。"他头也不回。
就这样，她被像个物件一样"转手"给了庶兄顾子安。
庶兄的院子很小很旧，但他给她腾了间干净的厢房，还不好意思地说："委屈你了。"
那是她进顾府后听到的第一句温暖的话。

同一晚，嫡次子院传来欢笑声——他新纳的歌姬正陪他饮酒。
你躺在木板床上，不知道该哭还是该笑。
也许被推走，反而是最好的事。

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `余杭顾府，书香门第。

你被老夫人指给嫡次子顾子衡做通房。
他嫌你出身低微——连看都没看你一眼就把你推给了庶兄。

"给大哥送去。"

就这一句话，决定了你的命运。

· 顾子衡（嫡次子）—— 高傲冷漠，当初嫌弃你
· 顾子安（庶兄）—— 温柔宽厚，真心待你好
· 老夫人 —— 精明慈祥，看在眼里
· 赵氏（子衡之妻）—— 泼辣霸道，防着你

你跟了庶兄。
他的院子虽旧，但他的温柔是真的。

只是你不知道——
嫡次子很快就会后悔。
他会放下所有傲气来找你。
但那时候，你还愿意回头吗？`,

        storyHints: [
            { icon: '💔', text: '你名义上还是嫡次子的通房，身份归属是关键' },
            { icon: '💕', text: '庶兄对你的好是真心的，珍惜' },
            { icon: '🔥', text: '嫡次子会逐渐后悔，他的转变是核心看点' },
            { icon: '👵', text: '老夫人站你这边，但她不会直接干预' },
            { icon: '🐍', text: '赵氏在嫡次子开始后悔后会疯狂针对你' },
            { icon: '⚠️', text: '你有权不原谅嫡次子——这是你的选择' },
            { icon: '🤔', text: '庶兄虽好但势弱，嫡次子虽渣但权大' }
        ],

        specialEndings: [
            { title: '💕 庶兄相守', hint: '和顾子安平淡幸福……' },
            { title: '🔥 破镜重圆', hint: '原谅顾子衡，他用余生弥补……' },
            { title: '👑 两兄弟都不要', hint: '自立自强，谁都不靠……' },
            { title: '😈 让他跪着', hint: '看着顾子衡卑微的样子真是……太爽了' },
            { title: '💔 三人纠缠', hint: '剪不断理还乱……' }
        ],
        customActions: {
    hide: [],
    labels: {
        'serve': { title: '照顾庶兄', icon: 'tea' }
    },
    extra: [
        {
            id: 'ignore_dizi',
            title: '无视嫡次子',
            icon: 'fan',
            action: "executeAction('free','故意在嫡次子顾子衡面前表现出对庶兄的亲近和对他的漠视，让他意识到你已经不在乎他了')"
        }
    ]
}

    },

    // ===== 剧本12：君夺臣妻 =====
    'emperor_steals': {
        id: 'emperor_steals',
        title: '君夺臣妻',
        subtitle: '天子觊觎，臣子不敢言',
        icon: '👑',
        tags: ['皇帝', '强取', '三角', '权力碾压'],
        difficulty: '★★★★★',
        preview: '你是朝中重臣的侍妾。一次宫宴上，皇帝看到了你——从此你成了帝王和臣子之间最危险的秘密。',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '侍妾',
            identityLevel: 4,
            customOrigin: '你是太常寺卿沈大人的侍妾，主人虽不是最宠你但待你不差。直到那次宫宴——你替夫人挡酒，一抬头对上了龙椅上那双眼睛。从此地狱之门打开。',
            personality: '聪慧识大体、内心有柔软底线、在权力漩涡中挣扎',
            stats: {
                beauty: 140, scheme: 70, prestige: 0,
                bedSkill: 40, silver: 30, healthValue: 85
            },
            skills: { music: 60, painting: 50, needlework: 30, cooking: 20, medicine: 0 }
        },

        mansion: { name: '太常寺卿府', type: '官邸', dynasty: '唐', location: '长安' },

        titleConfig: {
            master: '大人', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.3,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '沈彦卿', age: 38, gender: '男',
                role: '太常寺卿', category: 'master',
                personality: '忠君爱国、温厚正直、知道皇帝觊觎你后内心撕裂——忠君还是护你',
                appearance: '儒雅端方，常穿官服，面容正直温和',
                favor: 35, bindng: 20, desire: 20, possessiveness: 30,
                status: '在前厅处理公务', isMaster: true,
                literacy: 200, martial: 60, power: 160, fickle: 10,
                preferences: [
                    { type: '喜欢温柔体贴的', discovered: true },
                    { type: '看重忠诚', discovered: false },
                    { type: '不忍心强迫任何人', discovered: false }
                ]
            },
            {
                name: '李承乾', age: 28, gender: '男',
                role: '当今天子', category: 'male',
                personality: '天威难测、强势霸道、想要的东西从不放手、但偶有真情流露',
                appearance: '龙章凤姿，目若寒星，帝王气度压迫感极强',
                favor: 10, bindng: 0, desire: 50, possessiveness: 80,
                status: '在皇宫（会通过各种方式见你）',
                literacy: 200, martial: 160, power: 300, fickle: 30
            },
            {
                name: '沈夫人·王氏', age: 35, gender: '女',
                role: '太常寺卿夫人', category: 'wife',
                personality: '贤良淑德、知道皇帝的心思后整日惶恐、怕全家获罪',
                appearance: '端庄贤淑，最近瘦了许多',
                favor: 5, jealousy: 20, desire: 0,
                status: '在正院焦虑',
                npcBeauty: 100, npcScheme: 130, npcPrestige: 160,
                npcBedSkill: 70, npcSilver: 200,
                npcSkills: { music: 40, painting: 60, needlework: 80, cooking: 30, medicine: 0 },
                familyPower: 140, housekeepingAbility: 170, wifeAuthority: 160
            },
            {
                name: '高力', age: 40, gender: '男',
                role: '皇帝身边的太监总管', category: 'servant',
                personality: '阴柔精明、替皇帝办事、经常带皇帝的"赏赐"来沈府',
                favor: 0, jealousy: 0, status: '随时可能出现',
                literacy: 120, martial: 30, power: 150, fickle: 0
            },
            {
                name: '碧落', age: 16, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '忠心耿耿、吓得要死、替你担惊受怕',
                favor: 60, jealousy: 0, status: '在你身边发抖'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的小院', desc: '侍妾的院子', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '大人会客', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '皇帝的人可能在暗处', npcs: ['any'] },
            { id: 'study', name: '大人书房', desc: '沈大人常在此', npcs: ['master'] },
            { id: 'wife_room', name: '正院', desc: '夫人住处', npcs: ['wife'] },
            { id: 'secret_room', name: '密室', desc: '也许可以在这藏人', npcs: [] },
            { id: 'temple', name: '家庙', desc: '清净之地', npcs: [] },
            { id: 'backgate', name: '后门', desc: '太监总管走的就是这条路', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】君夺臣妻·权力碾压
1. 主角是臣子沈彦卿的侍妾，和主人感情尚可
2. 皇帝在宫宴上看中了主角，开始伸手
3. 皇帝的手段：
   - 频繁召沈彦卿入宫（趁机让太监来接触主角）
   - 赏赐华贵衣物首饰（暗示：你迟早是朕的）
   - 找借口让主角入宫觐见
   - 甚至可能微服来沈府
4. 沈彦卿的痛苦：
   - 忠君是本分：皇帝要他的女人，他不敢反抗
   - 但他有良心：不想把你推出去
   - 随着事态发展可能走向极端（抗旨/举兵/你帮我我帮你）
5. 主角心里其实对沈彦卿有情——但皇帝太强势
6. 核心张力：权力碾压下的爱情能不能存活
7. 除非沈彦卿造反称帝，否则无法正面对抗皇帝

【氛围】压迫感极强、皇权阴影笼罩、暗处的拉扯。每一次私会都是赌命。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

宫宴结束后第三天。
太监总管高力带着一匣子赏赐来到沈府。
"陛下说，那日宴上沈大人家的侍妾酒量好，特赐锦缎十匹、南珠一盒。"
沈彦卿站在堂中，接旨的手微微发抖。
你站在屏风后面，不敢呼吸。
高力走时多看了你一眼，那一眼像是在量你的尺寸——
不，像是在确认货物。

那天夜里沈彦卿沉默了很久，终于说了一句话：
"以后……宫中的赏赐，你都别碰。"
你不明白他的意思。
但你看到了他眼里的恐惧——一个三品大员，竟然在恐惧。

场景：
- 太监来赏赐的压迫感
- 沈彦卿的恐惧和无力
- 你隐约意识到危险
- 帝王阴影笼罩

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `太常寺卿沈彦卿，三品大员。
你是他的侍妾，日子过得还算安稳。

直到那次宫宴。
你替夫人挡酒，一抬头——
对上了龙椅上那双审视的眼睛。

从那天起，皇帝的赏赐开始源源不断地送到沈府。
绫罗绸缎，南珠首饰，每一件都价值连城。
太监总管高力来得越来越频繁——
每次都多看你一眼。

沈彦卿开始失眠。
他知道皇帝想要什么。
他不敢反抗——那是天子。
他不想交出你——那是他的人。

你夹在帝王与臣子之间。
一个掌握天下，一个掌握你的心。

有人问：普天之下莫非王土——
你是王土上的一粒沙，还是沈彦卿手心里的宝？`,

        storyHints: [
            { icon: '👑', text: '皇帝的手段会越来越直接，从赏赐到召见到……' },
            { icon: '💕', text: '沈彦卿对你有真心，但他是臣子，无力抗天' },
            { icon: '⚠️', text: '太监高力是皇帝的眼线，你的一切他都会汇报' },
            { icon: '🗡️', text: '唯一能对抗皇帝的方式是——沈彦卿造反' },
            { icon: '💰', text: '皇帝的赏赐别随便用，可能有暗示' },
            { icon: '🌙', text: '私会皇帝虽然危险但他能给你无上权力' },
            { icon: '💔', text: '你心里有沈彦卿，但命运让你别无选择吗？' }
        ],

        specialEndings: [
            { title: '👑 入宫为妃', hint: '成为皇帝的人……' },
            { title: '⚔️ 臣子造反', hint: '沈彦卿为你举兵……' },
            { title: '🤝 和平交出', hint: '沈彦卿忍痛献女……' },
            { title: '💕 殉情', hint: '不愿分离，以死明志……' },
            { title: '🦊 两头通吃', hint: '周旋于帝王和臣子之间……' }
        ],
       customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'deal_eunuch',
            title: '应对太监',
            icon: 'person',
            action: "executeAction('free','太监总管高力又来了，应对他带来的皇帝旨意或赏赐，小心揣摩每句话的深意')"
        },
        {
            id: 'secret_emperor',
            title: '密会皇帝',
            icon: 'secret',
            action: "executeAction('secret','皇帝通过某个渠道约你见面，去还是不去？去了会发生什么？')"
        }
    ]
},
dutyConfig: {
    '通房丫鬟': '贴身伺候',
    '侍妾': '侍奉大人起居',
    '姨娘': '管理小院',
    '侧室夫人': '协理中馈',
    '平妻': '掌管家务'
}


    },
        // ===== 剧本13：囚笼金丝雀 =====
    'caged_canary': {
        id: 'caged_canary',
        title: '囚笼金丝雀',
        subtitle: '亡国公主，仇人枕畔',
        icon: '🐦',
        tags: ['仇恨', '囚禁', '虐恋', '身份反差'],
        difficulty: '★★★★★',
        preview: '你是战败国的公主，被献给灭了你家国的敌将做妾。他恨你的血脉，却迷恋你这个人。你恨他的屠刀，却渐渐在他偶尔的温柔里沉沦……',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '侍妾',
            identityLevel: 4,
            customOrigin: '你是南越国末代公主。城破那日，父王自刎于殿上，你被敌将俘虏，以战利品的身份送入他的府邸。金步摇换了荆钗，龙袍换了布衣——但你骨子里的傲气，杀不死。',
            personality: '高傲倔强、亡国之恨刻骨铭心、被温柔对待时会动摇、内心挣扎',
            stats: {
                beauty: 160, scheme: 90, prestige: 0,
                bedSkill: 0, silver: 0, healthValue: 75
            },
            skills: { music: 100, painting: 80, needlework: 10, cooking: 0, medicine: 30 }
        },

        mansion: { name: '平南大将军府', type: '将军府', dynasty: '五代十国', location: '金陵' },

        titleConfig: {
            master: '将军', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.0,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'锁着的院子','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '霍长风', age: 30, gender: '男',
                role: '平南大将军', category: 'master',
                personality: '铁血孤傲、杀伐果断、对你态度矛盾——恨你的出身却迷恋你这个人、粗暴又偶尔温柔、酒后会说真话',
                appearance: '身形如松，面容棱角分明，剑眉入鬓，左臂有你父王近卫砍的一道旧伤',
                favor: 5, bindng: 0, desire: 40, possessiveness: 70,
                status: '在书房看军报', isMaster: true,
                literacy: 80, martial: 260, power: 240, fickle: 10,
                preferences: [
                    { type: '被你的倔强吸引', discovered: false },
                    { type: '喜欢听你弹琴但不会说', discovered: false },
                    { type: '酒后会放下铠甲', discovered: false }
                ]
            },
            {
                name: '霍夫人·秦氏', age: 28, gender: '女',
                role: '将军正室', category: 'wife',
                personality: '泼辣霸道、视你为战利品般的摆设、嫉妒将军对你的关注',
                appearance: '北方女子的高挑爽利，声音很大',
                favor: -30, jealousy: 80, desire: 0,
                status: '在正院骂丫鬟',
                npcBeauty: 100, npcScheme: 110, npcPrestige: 150,
                npcBedSkill: 90, npcSilver: 200,
                npcSkills: { music: 10, painting: 0, needlework: 30, cooking: 60, medicine: 0 },
                familyPower: 120, housekeepingAbility: 150, wifeAuthority: 140
            },
            {
                name: '萧云起', age: 24, gender: '男',
                role: '南越降将（你父王旧部）', category: 'male',
                personality: '忠心耿耿、投降只为保全残部和你、想带你逃走复国、对你有臣子对公主的忠诚——也有男人对女人的心',
                appearance: '面容英俊但总是沉郁，穿着降将的灰色军服，眼里的火没灭',
                favor: 80, bindng: 50, desire: 10, possessiveness: 0,
                status: '在营中做苦役',
                literacy: 100, martial: 200, power: 20, fickle: 0
            },
            {
                name: '霍明朗', age: 12, gender: '男',
                role: '将军幼子', category: 'male',
                personality: '天真善良、不懂大人的仇恨、喜欢听你弹琴、总偷偷给你带吃的',
                appearance: '虎头虎脑，和将军长得像',
                favor: 60, bindng: 20, desire: 0, possessiveness: 0,
                status: '在后院玩耍',
                literacy: 40, martial: 30, power: 30, fickle: 0
            },
            {
                name: '阿蛮', age: 16, gender: '女',
                role: '被分配给你的粗使丫鬟', category: 'servant',
                personality: '本地丫鬟、起初看不起你、后来被你的气度折服',
                favor: 10, jealousy: 0, status: '在打扫你的院子'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的院子（上锁的）', desc: '门外有人看守，美其名保护', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '将军议事', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '你被允许在此散步——有人跟着', npcs: ['any'] },
            { id: 'wife_room', name: '正院', desc: '夫人地盘，去了没好脸色', npcs: ['wife'] },
            { id: 'study', name: '将军书房', desc: '有时被召来弹琴', npcs: ['master'] },
            { id: 'camp', name: '军营角落', desc: '萧云起被关在这附近', npcs: ['male'] },
            { id: 'music_room', name: '琴室', desc: '将军允许你弹琴的地方', npcs: [] },
            { id: 'backgate', name: '后门', desc: '重兵把守，别想了', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】囚笼金丝雀·仇人变爱人
1. 主角是南越亡国公主，被敌将霍长风俘获为妾
2. 主角和将军之间是仇恨+吸引的矛盾体：
   - 将军灭了她的国→她恨他
   - 将军却被她的才华和傲气吸引→粗暴占有+偶尔温柔
   - 她在仇恨中渐渐被他的真心动摇
3. 南越降将萧云起是另一条线：
   - 他曾是公主的近卫，忠心不改
   - 他在暗中筹划带主角逃走/复国
   - 他对主角有超越臣子的感情
4. 主角的核心挣扎：
   - 接受仇人的温柔 = 背叛故国和父王
   - 跟萧云起走 = 复国有望但可能害死更多人
   - 留在将军府 = 囚笼中的安稳
5. 将军幼子霍明朗是软化剂，他不懂仇恨
6. 夫人秦氏觊觎你的首饰（你偷偷藏着的公主信物）

【氛围】血与火的背景下，仇恨与爱情的拉扯。每一次温柔都像背叛。
【特殊】主角院子是锁着的，行动受限，需要逐步获得信任才能解锁更多自由。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

城破的第十七天。
南越末代公主被押送到平南大将军府。
她的金步摇在路上被扯掉了，绸缎宫裙换成了粗布衣裳，手腕上还有绳索勒出的红痕。
但她走进府门时腰背挺直，目不斜视——亡国公主的骄傲，不是一根绳子能折断的。
将军霍长风站在堂中看着她。
他本以为会看到一个哭哭啼啼的柔弱女子。
但她抬起头，用一双满是恨意的眼睛直直盯着他——
"杀我父王的手，不配碰我。"
满堂寂静。
将军笑了。笑声很低，像磨刀石上的铁。
"带她下去，锁好。"

那天晚上，她被关在一个小院里。门从外面锁着。
院子里有一架古琴——是从南越宫中抢来的。
她的琴。

场景：
- 亡国公主的傲气与不屈
- 将军的第一反应（被吸引但不会说）
- 锁着的院子和那架琴
- 仇恨与陌生环境的压抑

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `城破。父王自刎。你被俘。

平南大将军霍长风——灭你南越的人。
如今你是他的战利品，被锁在将军府的一个小院里。

你恨他入骨。
他灭了你的国，杀了你的亲人，毁了你的一切。
但他没有杀你。
他甚至让人把你的琴从废墟里找了回来。

· 霍长风 —— 灭国仇人，铁血孤傲，对你粗暴又偶尔说不清的温柔
· 秦夫人 —— 将军正妻,泼辣，视你为战利品
· 萧云起 —— 你父王的旧部降将，忠心未改，想救你
· 霍明朗 —— 将军幼子，天真善良，不懂仇恨

你的院子门从外面锁着。
窗外是一片你不认识的天空。
琴弦冰凉，像你现在的命运。

恨他？可他是唯一让你活着的人。
原谅他？父王的血还没干。`,

        storyHints: [
            { icon: '🔒', text: '你的院子是锁的，获得将军信任才能解锁' },
            { icon: '🎵', text: '弹琴是你打动将军的最大武器' },
            { icon: '⚔️', text: '萧云起在暗中筹划，要不要配合他？' },
            { icon: '💀', text: '接受将军 = 背叛故国，代价是一辈子的愧疚' },
            { icon: '🧒', text: '将军幼子是软化关系的桥梁' },
            { icon: '🐍', text: '夫人可能偷你藏着的公主信物' },
            { icon: '🌙', text: '将军酒后会说真话——也许那才是他' }
        ],

        specialEndings: [
            { title: '💕 仇人变爱人', hint: '放下仇恨，与他共度余生……' },
            { title: '⚔️ 复国之路', hint: '和萧云起一起重建南越……' },
            { title: '🗡️ 以身殉国', hint: '在最后一刻选择了故国……' },
            { title: '🕊️ 远走他乡', hint: '不恨了，也不爱了，只想自由……' },
            { title: '👑 将军夫人', hint: '他为你废了正妻……' },
            { title: '🖤 囚鸟之恋', hint: '你爱上了牢笼，他爱上了囚鸟……' }
        ],customActions: {
    hide: ['outing', 'shop', 'letter'],
    labels: {
        'rest': { title: '抚琴', icon: 'fan' }
    },
    extra: [
        {
            id: 'contact_rebel',
            title: '联络旧部',
            icon: 'secret',
            action: "executeAction('free','趁看守不注意，设法与降将萧云起传递消息，商议下一步计划')"
        },
        {
            id: 'win_child',
            title: '亲近幼子',
            icon: 'person',
            action: "executeAction('free','和将军幼子霍明朗相处，用你的才学和温柔打动这个天真的孩子，借他软化将军')"
        }
    ]
},
dutyConfig: {
    '粗使丫鬟': '被囚禁',
    '二等丫鬟': '被囚禁',
    '一等丫鬟': '被看管',
    '通房丫鬟': '被看管',
    '侍妾': '陪伴将军',
    '姨娘': '侍奉起居',
    '侧室夫人': '管理院务',
    '平妻': '协理家务'
}


    },

    // ===== 剧本14：姐妹入府 =====
    'sisters_in_mansion': {
        id: 'sisters_in_mansion',
        title: '姐妹入府',
        subtitle: '血脉至亲，终成对手',
        icon: '👯',
        tags: ['姐妹', '争宠', '亲情撕裂', '虐心'],
        difficulty: '★★★',
        preview: '你和亲姐姐一同被卖入同一个府邸。姐妹情深，本该互相扶持——可这座府邸只容得下一个人上位。',

        playerNameEditable: true,

        player: {
            age: 16,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '家道中落，母亲病重无钱医治。你和姐姐被一起卖入按察使府做通房。姐姐比你大两岁，从小护着你长大——如今你们要共侍一主。',
            personality: '懂事隐忍、依赖姐姐、成长后渐渐独立、不愿伤害姐姐但也不想认输',
            stats: {
                beauty: 120, scheme: 50, prestige: 0,
                bedSkill: 0, silver: 3, healthValue: 90
            },
            skills: { music: 30, painting: 40, needlework: 50, cooking: 60, medicine: 10 }
        },

        mansion: { name: '杭州按察使府', type: '官邸', dynasty: '明', location: '杭州' },

        titleConfig: {
            master: '大人', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.2,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '孟怀远', age: 36, gender: '男',
                role: '杭州按察使', category: 'master',
                personality: '风流儒雅、多情但非薄情、对姐妹二人各有好感、并非故意挑拨',
                appearance: '面如温玉，总带微笑，文人气重，穿青衫最好看',
                favor: 10, bindng: 0, desire: 25, possessiveness: 20,
                status: '在书房品茶', isMaster: true,
                literacy: 200, martial: 40, power: 180, fickle: 50,
                preferences: [
                    { type: '喜欢性格互补的（姐姐温柔他喜欢，妹妹活泼他也喜欢）', discovered: false },
                    { type: '爱诗词', discovered: false },
                    { type: '会被不争不抢的打动', discovered: false }
                ]
            },
            {
                name: '苏婉清', age: 18, gender: '女',
                role: '你的亲姐姐（同为通房）', category: 'competitor',
                personality: '温柔善良、从小护着你、对你百般疼爱→被宠爱冲昏头后渐渐改变→最终可能反目也可能回头',
                appearance: '眉目比你多三分柔媚，身段更成熟，笑起来让人心软',
                favor: 90, jealousy: 0, desire: 20, status: '在偏院梳妆',
                npcBeauty: 140, npcScheme: 70, npcPrestige: 10,
                npcBedSkill: 20, npcSilver: 3,
                npcSkills: { music: 80, painting: 60, needlework: 40, cooking: 30, medicine: 0 }
            },
            {
                name: '孟夫人·柳氏', age: 33, gender: '女',
                role: '按察使夫人', category: 'wife',
                personality: '精明毒辣、故意挑拨姐妹关系取乐、看好戏的心态',
                appearance: '保养得宜，笑容永远恰到好处，像一把温柔的刀',
                favor: -10, jealousy: 30, desire: 0,
                status: '在正院绣花',
                npcBeauty: 120, npcScheme: 190, npcPrestige: 170,
                npcBedSkill: 100, npcSilver: 300,
                npcSkills: { music: 50, painting: 70, needlework: 100, cooking: 20, medicine: 40 },
                familyPower: 160, housekeepingAbility: 180, wifeAuthority: 180
            },
            {
                name: '陈姨娘', age: 26, gender: '女',
                role: '二姨娘', category: 'competitor',
                personality: '看热闹不嫌事大、会故意在姐妹之间煽风点火',
                appearance: '狐媚相，眼角带笑',
                favor: -5, jealousy: 50, desire: 30, status: '在院中闲逛',
                npcBeauty: 135, npcScheme: 130, npcPrestige: 40,
                npcBedSkill: 120, npcSilver: 60,
                npcSkills: { music: 60, painting: 20, needlework: 30, cooking: 50, medicine: 0 }
            },
            {
                name: '小桃', age: 14, gender: '女',
                role: '姐妹共用的丫鬟', category: 'servant',
                personality: '两面讨好、对姐妹都好、但只能忠于一个',
                favor: 40, jealousy: 0, status: '在厨房帮忙'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '和姐姐住同一个院子', npcs: [] },
            { id: 'sister_room', name: '姐姐的厢房', desc: '一墙之隔', npcs: ['competitor'] },
            { id: 'main_hall', name: '正厅', desc: '大人待客', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '散步的地方', npcs: ['any'] },
            { id: 'study', name: '大人书房', desc: '他常在此看书', npcs: ['master'] },
            { id: 'wife_room', name: '正院', desc: '夫人地盘', npcs: ['wife'] },
            { id: 'kitchen', name: '厨房', desc: '做吃的讨好人', npcs: ['servant'] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】姐妹入府·亲情vs欲望
1. 主角和亲姐姐苏婉清一同入府做通房
2. 姐妹感情极好（开局好感90），姐姐从小护着妹妹
3. 但这个府只容得下一个人上位——
4. 关系渐变过程：
   阶段1：互相扶持（刚入府，姐妹抱团取暖）
   阶段2：微妙失衡（主人更喜欢某一个，另一个开始嫉妒）
   阶段3：裂痕（被宠的那个开始变了，或者不被宠的那个黑化了）
   阶段4：正面冲突（一次大事件让姐妹摊牌）
   阶段5：结局（和好/反目/一人退出/双双离府）
5. 夫人柳氏故意挑拨姐妹关系——因为两个人团结对她威胁更大
6. 陈姨娘也在煽风点火
7. 主人孟怀远并非故意，他确实两个都喜欢
8. 丫鬟小桃是姐妹共用的，她的忠诚也是争夺对象

【核心虐点】爱情和亲情只能选一个
【氛围】温馨→微妙→撕裂→回头？每一步都在考验人性。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

两姐妹被一起卖入杭州按察使府。
在人牙子的铺子里，姐姐握着妹妹的手说："不怕，有姐在。"
入了府，管事嬷嬷安排她们住在同一个偏院，相邻的两间厢房。
姐姐帮妹妹铺好床，把唯一的厚被子让给了她。
"先睡吧，明天要给主人请安，别哭肿了眼睛。"

那是入府的第一个夜晚。
隔壁传来姐姐翻身的声音——她也没睡着。
妹妹摸了摸枕头下面藏着的东西——临走时母亲给的一个平安扣，本来有一对。
一人一个。

她不知道的是：府里的夫人透过窗户看着她们，笑了。
"两姐妹？有意思。看她们能好到什么时候。"

场景：
- 姐妹被卖时的悲伤和相互依靠
- 偏院里的温暖小细节
- 母亲给的平安扣（一人一个）
- 夫人在暗处的笑

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `家道中落，母亲病重。
你和姐姐一起被卖入杭州按察使府做通房。

姐姐苏婉清，比你大两岁。
从小到大，她总是挡在你前面——
"有姐在，不怕。"

可这座府邸……只容得下一个人获宠。

· 按察使孟怀远 —— 风流多情，对姐妹各有好感
· 夫人柳氏 —— 精明毒辣，故意挑拨你们的关系
· 陈姨娘 —— 看热闹不嫌事大
· 丫鬟小桃 —— 姐妹共用，只能忠于一个

你们手里各有一个平安扣——母亲给的。
她说："姐妹同心，其利断金。"

可如果金子只有一块呢？
你和姐姐……还能一起分吗？`,

        storyHints: [
            { icon: '👯', text: '和姐姐的感情是核心线，好感变化影响一切' },
            { icon: '🐍', text: '夫人故意挑拨你们，别中计' },
            { icon: '💕', text: '主人两个都喜欢，但最终只会选一个' },
            { icon: '⚠️', text: '陈姨娘会煽风点火，小心她' },
            { icon: '🔥', text: '姐妹反目的触发点：主人第一次侍寝选了谁' },
            { icon: '💔', text: '平安扣是亲情的象征，别弄丢了' },
            { icon: '🤝', text: '也许有办法让姐妹都幸福——也许没有' }
        ],

        specialEndings: [
            { title: '👯 姐妹同心', hint: '一起上位，谁也不落下……' },
            { title: '💔 反目成仇', hint: '亲情碎裂，再无回头路……' },
            { title: '🏃 一人退出', hint: '为了姐姐/妹妹，她选择离开……' },
            { title: '💕 独占恩宠', hint: '赢了争宠，失了姐姐……' },
            { title: '🕊️ 双双离府', hint: '带着姐姐逃离这个囚笼……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'talk_sister',
            title: '找姐姐谈心',
            icon: 'person',
            action: "executeAction('free','去隔壁找姐姐苏婉清说说心里话，聊聊你们的处境，试着维系姐妹感情')"
        }
    ]
}

    },

    // ===== 剧本15：反派女主 =====
    'villainess': {
        id: 'villainess',
        title: '反派女主',
        subtitle: '我不是来争宠的，我是来复仇的',
        icon: '🗡️',
        tags: ['复仇', '隐忍', '反派', '虐恋'],
        difficulty: '★★★★',
        preview: '你隐姓埋名入府，不是为了争宠上位——你是来报仇的。父亲被他害死，你要毁掉这个家。可你没想到会爱上仇人的儿子。',

        playerNameEditable: true,

        player: {
            age: 18,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是原工部侍郎之女。三年前父亲被都指挥使陆天成构陷谋反，满门抄斩，只有你被忠仆救出。你改名换姓，花了三年时间混入陆府——以通房丫鬟的身份。你的目标只有一个：毁掉陆家。',
            personality: '表面温顺乖巧、实则心如蛇蝎、隐忍三年只为复仇、但内心深处还残留着善良',
            stats: {
                beauty: 130, scheme: 150, prestige: 0,
                bedSkill: 10, silver: 30, healthValue: 85
            },
            skills: { music: 60, painting: 70, needlework: 20, cooking: 40, medicine: 80 }
        },

        mansion: { name: '都指挥使司·陆府', type: '武官府邸', dynasty: '明', location: '南京' },

        titleConfig: {
            master: '大人', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.3,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '陆天成', age: 50, gender: '男',
                role: '都指挥使', category: 'master',
                personality: '老辣毒狠、心思多疑、三年前构陷你父亲——他就是你要杀的人',
                appearance: '面容威严，三角眼扫人时像毒蛇，身材发福但气势压人',
                favor: 5, bindng: 0, desire: 20, possessiveness: 15,
                status: '在前厅训话', isMaster: true,
                literacy: 100, martial: 160, power: 230, fickle: 20,
                preferences: [
                    { type: '喜欢顺从听话的', discovered: false },
                    { type: '多疑，身边人都不完全信任', discovered: false },
                    { type: '书房里锁着你父亲的供词——也许有翻案的证据', discovered: false }
                ]
            },
            {
                name: '陆景渊', age: 23, gender: '男',
                role: '陆家长子', category: 'male',
                personality: '正直善良——完全不像他父亲。温润如玉，对下人宽厚，你越接近他越不忍心',
                appearance: '面容清朗，目光温和，穿青衫时像一卷春风',
                favor: 15, bindng: 0, desire: 5, possessiveness: 0,
                status: '在书房读书',
                literacy: 190, martial: 80, power: 120, fickle: 5
            },
            {
                name: '陆夫人·钱氏', age: 45, gender: '女',
                role: '都指挥使夫人', category: 'wife',
                personality: '严厉精明、参与过陷害你父亲的阴谋——你的第二个目标',
                appearance: '保养得宜，眼神冷厉，手腕上常戴着佛珠——假慈悲',
                favor: -10, jealousy: 15, desire: 0,
                status: '在佛堂念经',
                npcBeauty: 80, npcScheme: 190, npcPrestige: 200,
                npcBedSkill: 60, npcSilver: 500,
                npcSkills: { music: 30, painting: 40, needlework: 60, cooking: 0, medicine: 50 },
                familyPower: 180, housekeepingAbility: 190, wifeAuthority: 200
            },
            {
                name: '赵叔', age: 55, gender: '男',
                role: '你的暗线（忠仆赵伯之子）', category: 'servant',
                personality: '忠心耿耿、在陆府当马夫、暗中帮你传递消息和物资',
                favor: 90, jealousy: 0, status: '在马房',
                literacy: 30, martial: 60, power: 10, fickle: 0
            },
            {
                name: '翠微', age: 15, gender: '女',
                role: '和你同期的丫鬟', category: 'servant',
                personality: '天真善良、把你当好姐妹、如果知道你的目的会崩溃',
                favor: 50, jealousy: 0, status: '在做杂活'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '枕头下藏着父亲留下的玉佩碎片', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '大人议事', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '长子常来的地方', npcs: ['any'] },
            { id: 'study', name: '大人书房', desc: '锁着的柜子里——也许有你父亲案子的证据', npcs: ['master'] },
            { id: 'wife_room', name: '正院', desc: '夫人地盘，她也有罪', npcs: ['wife'] },
            { id: 'stable', name: '马房', desc: '赵叔在这，传递消息', npcs: ['servant'] },
            { id: 'buddhist_hall', name: '佛堂', desc: '夫人念经的地方，她的秘密可能在这', npcs: ['wife'] },
            { id: 'backgate', name: '后门', desc: '赵叔帮你接应的路线', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】反派女主·复仇线
1. 主角是被灭门的侍郎之女，隐姓埋名潜入仇人府中
2. 她的目标：收集父亲被构陷的证据→揭发陆天成→为全家报仇
3. 核心矛盾：她爱上了仇人的儿子陆景渊
   - 陆景渊不知道父亲的罪行，他人品极好
   - 主角越接近他越不忍心——毁掉陆家意味着毁掉他
   - 但父亲的血债必须清算
4. 暗线系统：
   - 赵叔是主角的暗线，藏在马房
   - 主角在暗中收集证据、打探秘密
   - 书房里可能有翻案的关键文件
   - 佛堂里夫人可能藏着当年的书信
5. 危险：陆天成多疑，主角身份随时可能暴露
6. 翠微是道德困境——无辜的人会被波及
7. AI要注意：主角不是小白花！她是来搞事的！但要有情感挣扎

【氛围】隐忍、暗涌、复仇者的孤独。表面温顺的通房丫鬟，内心是一把出鞘的刀。
【重要】主角的心计开局就有150，她不蠢，AI的剧情要配得上这个智商。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

她用了三年时间准备。
改名。换姓。学规矩。抹掉所有过去的痕迹。
今天她终于站在了陆府大门前——三年前抄家时她从这道门的隔壁被忠仆背出去。

进了府，管事嬷嬷领她去了偏院。
她低着眉眼，装出一副怯弱的模样。
经过正厅时她偷偷抬眼——
陆天成坐在堂上椅子里，和三年前一样。
三年前他也是这样坐着，看着她父亲被拖出去。
她的手攥紧了袖子，指甲陷入掌心。
但她的脸上——连一丝恨意都没有。
三年了。她早就学会了。

安顿下来后，她摸了摸枕头下面的东西——半块碎玉佩。
父亲的遗物。唯一的遗物。
"爹，女儿来了。"

场景：
- 三年准备后的入府（冷静、隐忍）
- 看到仇人时的克制
- 伪装温顺的外表
- 夜里对着遗物的独白

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `三年前，工部侍郎府被抄家灭门。
你是唯一的幸存者。

都指挥使陆天成——就是害死你全家的人。
你花了三年改头换面，混入他的府邸做通房。

你不是来争宠的。
你是来复仇的。

· 陆天成 —— 你的仇人，多疑毒辣
· 陆夫人 —— 参与过陷害你父亲的阴谋
· 陆景渊 —— 仇人的儿子……可他是个好人
· 赵叔 —— 你的暗线，藏在马房
· 翠微 —— 无辜的同伴

你的计划：
1. 潜伏，获取信任
2. 收集父亲被构陷的证据
3. 毁掉陆家

但你没想到——
仇人的儿子对你笑得那样温柔。
复仇和爱情，你只能选一个。`,

        storyHints: [
            { icon: '🗡️', text: '你的目标是陆天成，别忘了' },
            { icon: '💕', text: '陆景渊是你最大的心魔，他太好了' },
            { icon: '📜', text: '书房里可能有翻案的关键证据' },
            { icon: '🙏', text: '佛堂可能藏着夫人当年的书信' },
            { icon: '🐴', text: '赵叔在马房，是你唯一的盟友' },
            { icon: '⚠️', text: '陆天成多疑，任何异常都可能暴露你' },
            { icon: '😢', text: '翠微是无辜的——你准备好了吗' }
        ],

        specialEndings: [
            { title: '🗡️ 大仇得报', hint: '陆家覆灭，父亲瞑目……' },
            { title: '💔 为爱放弃', hint: '为了陆景渊放下屠刀……' },
            { title: '⚖️ 以法制裁', hint: '收集证据走正道翻案……' },
            { title: '🔥 同归于尽', hint: '玉石俱焚，和仇人一起毁灭……' },
            { title: '🕊️ 新的人生', hint: '复仇之后，你又该为谁而活？' }
        ],
        customActions: {
    hide: [],
    labels: {
        'spy': { title: '搜证', icon: 'eye' }
    },
    extra: [
        {
            id: 'search_study',
            title: '潜入书房',
            icon: 'secret',
            action: "executeAction('free','趁陆天成不在时潜入他的书房，搜寻父亲被构陷案件的关键证据文件')"
        },
        {
            id: 'contact_spy',
            title: '联络赵叔',
            icon: 'eye',
            action: "executeAction('free','去马房找赵叔碰头，交换情报，商量下一步复仇计划')"
        },
        {
            id: 'approach_son',
            title: '接近仇人之子',
            icon: 'approach',
            action: "executeAction('approach','陆景渊')"
        }
    ]
}

    },

    // ===== 剧本16：失忆开局 =====
    'amnesia_start': {
        id: 'amnesia_start',
        title: '失忆迷局',
        subtitle: '你是谁？为什么所有人都在骗你？',
        icon: '❓',
        tags: ['失忆', '悬疑', '反转', '狗血'],
        difficulty: '★★★★',
        preview: '你醒来时什么都不记得了。所有人都说你是通房丫鬟——但有人对你太好，有人看你像见了鬼，有人在你背后窃窃私语。真相到底是什么？',

        playerNameEditable: true,

        player: {
            age: 19,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你从高烧中醒来，发现自己躺在一个陌生的房间里，什么都不记得——名字、身份、过去，一片空白。身边的人说你是知州府的通房丫鬟，三天前落水发了高烧。但你总觉得事情不对劲。',
            personality: '警觉敏感、直觉极强、面对陌生世界既害怕又倔强',
            stats: {
                beauty: 135, scheme: 80, prestige: 0,
                bedSkill: 15, silver: 8, healthValue: 60
            },
            skills: { music: 50, painting: 40, needlework: 30, cooking: 20, medicine: 0 }
        },

        mansion: { name: '常州知州府', type: '知州府', dynasty: '清', location: '常州' },

        titleConfig: {
            master: '大人', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.2,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'偏院厢房','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '周临川', age: 33, gender: '男',
                role: '常州知州', category: 'master',
                personality: '温文尔雅、对你关怀备至——关怀得有些过分、像是在弥补什么、眼里有愧疚',
                appearance: '面容温润，话不多，看你时总欲言又止',
                favor: 40, bindng: 20, desire: 15, possessiveness: 30,
                status: '在书房写字', isMaster: true,
                literacy: 200, martial: 50, power: 170, fickle: 10,
                preferences: [
                    { type: '你弹琴时他会站在窗外听很久', discovered: false },
                    { type: '不让你去后院的枯井附近', discovered: false },
                    { type: '抽屉里锁着一封没寄出的信', discovered: false }
                ]
            },
            {
                name: '周夫人·方氏', age: 30, gender: '女',
                role: '知州夫人', category: 'wife',
                personality: '表面温和实则紧张、看到你醒来后松了口气又变得警惕——她怕你想起来',
                appearance: '端庄秀丽，但眼下总有黑眼圈，像很久没睡好',
                favor: 5, jealousy: 30, desire: 0,
                status: '在正院不安地踱步',
                npcBeauty: 120, npcScheme: 160, npcPrestige: 170,
                npcBedSkill: 80, npcSilver: 300,
                npcSkills: { music: 60, painting: 80, needlework: 50, cooking: 20, medicine: 40 },
                familyPower: 150, housekeepingAbility: 170, wifeAuthority: 170
            },
            {
                name: '季白', age: 27, gender: '男',
                role: '府中幕僚', category: 'male',
                personality: '看你的眼神像见了鬼→冷漠回避→但暗中保护你——他知道真相但不敢说',
                appearance: '瘦削苍白，总穿黑衣，像个影子',
                favor: -5, bindng: 0, desire: 0, possessiveness: 0,
                status: '在偏院独坐',
                literacy: 180, martial: 80, power: 80, fickle: 0
            },
            {
                name: '双喜', age: 20, gender: '女',
                role: '你"之前"的贴身丫鬟', category: 'servant',
                personality: '过于热心地帮你"回忆过去"——但她说的有些对不上号、像在编故事',
                favor: 40, jealousy: 0, status: '在你身边嘘寒问暖'
            },
            {
                name: '陈婆子', age: 60, gender: '女',
                role: '厨房老妈子', category: 'servant',
                personality: '嘴碎但心善、无意中可能说出关键信息',
                favor: 15, jealousy: 0, status: '在厨房做饭'
            },
            {
                name: '孟姨娘', age: 24, gender: '女',
                role: '二姨娘', category: 'competitor',
                personality: '冷眼旁观、你失忆前她恨你恨得牙痒→你现在失忆了她反而心虚',
                appearance: '清瘦冷艳，眼神锐利',
                favor: -20, jealousy: 60, desire: 10, status: '在自己院中',
                npcBeauty: 140, npcScheme: 140, npcPrestige: 50,
                npcBedSkill: 110, npcSilver: 40,
                npcSkills: { music: 70, painting: 50, needlework: 30, cooking: 0, medicine: 60 }
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '你的厢房', desc: '你在这醒来，什么都不认识', npcs: [] },
            { id: 'main_hall', name: '正厅', desc: '大人办公', npcs: ['master'] },
            { id: 'garden', name: '后花园', desc: '总觉得花园角落的什么地方很重要', npcs: ['any'] },
            { id: 'study', name: '大人书房', desc: '抽屉里锁着秘密', npcs: ['master'] },
            { id: 'wife_room', name: '正院', desc: '夫人在这', npcs: ['wife'] },
            { id: 'kitchen', name: '厨房', desc: '陈婆子可能知道什么', npcs: ['servant'] },
            { id: 'dry_well', name: '后院枯井', desc: '所有人都不让你去——为什么？', npcs: [] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】失忆迷局·层层反转
主角失忆了，以下是真相（随剧情逐步揭露，不要一次全说！）：

【真相（分层揭露）】
第1层（表面）：你是通房丫鬟，落水后失忆了
第2层（浅层真相）：你不是落水——你是被人推下去的
第3层（中层真相）：推你的人是孟姨娘——因为嫉妒你得宠
第4层（深层真相）：你其实不是普通通房——你是知州的青梅竹马、私奔入府、以通房身份掩饰
第5层（终极反转）：你手上掌握了知州贪墨的证据——有人想杀你灭口。夫人方氏和幕僚季白都知道

【线索分布】
- 枯井附近：你落水/被推的地方，可能有物证
- 书房抽屉：知州给你写的没寄出去的信（暴露青梅竹马关系）
- 双喜的谎言：她是夫人安插的人，编造虚假记忆
- 季白的回避：他知道真相但被夫人威胁
- 陈婆子的碎嘴：可能无意说漏"姑娘以前可不是这样的"
- 孟姨娘的心虚：她就是推你下井的人
- 你弹琴时指法纯熟——通房丫鬟怎么可能弹得这么好？

【AI指导】
- 记忆要碎片式恢复：突然闪过一个画面、闻到某种味道想起什么、做了一个梦
- 每个NPC都有隐瞒，形成信息差
- 要让玩家觉得"所有人都在骗我"
- 每次揭露一层就能产生新的疑问
- 狗血程度尽量拉满！

【氛围】悬疑、不安、处处是陷阱。你唯一能相信的是自己的直觉。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

她从高烧中醒来。
睁开眼的时候，一切都是陌生的。
天花板——不认识。床——不认识。窗外的院子——不认识。
甚至自己的手——她看着自己的手指，不确定这是不是自己的手。

"你醒了？吓死我了！"一个丫鬟扑过来，眼里有泪。"你落水后发了三天高烧，大夫说你可能醒不过来了。"
"我……我是谁？"
丫鬟愣住了。
"你是双喜啊，我是你的贴身丫鬟。你……你不记得了？"

那天来了很多人看她。
知州大人来了，握着她的手看了很久，什么也没说就走了。眼眶是红的。
夫人来了，端着药，笑容很温和："不记得不打紧，慢慢来。"但她递药的手抖了一下。
一个穿黑衣的男人从门外经过，看了她一眼就移开了——好像她是什么不该存在的东西。

那天晚上，她做了一个梦。
梦里有人叫她的名字——一个不是"丫鬟"该有的名字。

场景：
- 失忆醒来的茫然恐惧
- 各个NPC的微妙反应（都不自然）
- 梦里闪过的碎片
- "所有人都在骗我"的直觉

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `你醒来了。
什么都不记得。

他们说你是常州知州府的通房丫鬟。
三天前你落水，发了高烧，昏迷不醒。

可是——

· 知州周临川看你时眼眶发红，握你的手握了很久
  （对一个通房丫鬟至于吗？）
· 夫人方氏端药给你，手在发抖
  （在怕什么？）
· 幕僚季白看到你就绕道走
  （他在回避什么？）
· 贴身丫鬟双喜热心地帮你"回忆"
  （可她说的有些地方……对不上）
· 孟姨娘从前恨你，现在却心虚
  （她做了什么？）

后院有一口枯井。
所有人都不让你去。

你是谁？
你为什么会在这里？
那口枯井里，藏着什么？

也许不记得比记得更安全。
但你的直觉在喊——想起来。`,

        storyHints: [
            { icon: '❓', text: '你的记忆会碎片式恢复，注意每个闪回' },
            { icon: '🕳️', text: '枯井是关键地点，所有人都拦着你去' },
            { icon: '👁️', text: '双喜的"回忆"可能是编的，注意矛盾' },
            { icon: '💌', text: '知州书房抽屉里锁着关于你的秘密' },
            { icon: '🎵', text: '你弹琴弹得太好了——通房丫鬟不该会' },
            { icon: '🐍', text: '孟姨娘和你落水有关——她知道什么' },
            { icon: '⚠️', text: '也许有人不想让你想起来——他们会再动手' }
        ],

        specialEndings: [
            { title: '❓ 真相大白', hint: '想起一切，直面过去……' },
            { title: '🖤 不如忘记', hint: '真相太残酷，选择继续失忆……' },
            { title: '💕 重新开始', hint: '不管过去是什么，从今天开始活……' },
            { title: '🗡️ 复仇者', hint: '想起来之后——该清算了……' },
            { title: '🏃 逃离此地', hint: '这个府邸太可怕了，跑……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'recall',
            title: '回忆碎片',
            icon: 'eye',
            action: "executeAction('free','闭上眼集中精神，尝试回忆失去的记忆。也许某个气味、某个声音能触发碎片浮现')"
        },
        {
            id: 'explore_well',
            title: '靠近枯井',
            icon: 'location',
            action: "executeAction('free','偷偷靠近后院那口枯井——所有人都拦着你去的地方，那里一定藏着关于你的真相')"
        },
        {
            id: 'test_people',
            title: '试探众人',
            icon: 'secret',
            action: "executeAction('free','故意说一些试探性的话，观察周围人的反应，看谁在说谎谁在隐瞒')"
        }
    ]
}

    },

    // ===== 剧本17：共妻 =====
    'shared_wife': {
        id: 'shared_wife',
        title: '共妻暗斗',
        subtitle: '一女侍二夫，谁是归宿',
        icon: '⚖️',
        tags: ['双男主', '共妻', '暗斗', '禁忌'],
        difficulty: '★★★★',
        preview: '两兄弟共同继承祖产，你被安排同时"伺候"两人。兄长沉稳隐忍，弟弟霸道占有。他们表面和气，实则暗中为你争夺到头破血流。',

        playerNameEditable: true,

        player: {
            age: 17,
            identity: '通房丫鬟',
            identityLevel: 3,
            customOrigin: '你是两兄弟的祖母临终前指定给孙子们的通房——问题是她没说给哪个孙子。老太太走后两兄弟谁也不让步，于是你就这么成了两个人"共用"的通房。荒唐，但这就是你的命。',
            personality: '无奈中求生、渐渐学会在两人之间周旋、内心渴望只属于一个人',
            stats: {
                beauty: 130, scheme: 65, prestige: 0,
                bedSkill: 5, silver: 8, healthValue: 90
            },
            skills: { music: 20, painting: 40, needlework: 50, cooking: 30, medicine: 10 }
        },

        mansion: { name: '扬州薛氏', type: '盐商世家', dynasty: '清', location: '扬州' },

        titleConfig: {
            master: '大爷', wife: '夫人', concubine: '姨娘',
            levels: ['粗使丫鬟','二等丫鬟','一等丫鬟','通房丫鬟','侍妾','姨娘','侧室夫人','平妻'],
            salaryMultiplier: 1.5,
            residences: {
                '粗使丫鬟':'下人房','二等丫鬟':'下人房','一等丫鬟':'丫鬟房',
                '通房丫鬟':'中间院（两院之间）','侍妾':'小院','姨娘':'独立小院',
                '侧室夫人':'正院偏房','平妻':'正院'
            }
        },

        npcs: [
            {
                name: '薛怀瑾', age: 28, gender: '男',
                role: '兄长（嫡出）', category: 'master',
                personality: '沉稳隐忍、温润如水、不争不抢的表面下藏着极深的占有欲——他只是不说',
                appearance: '面如冠玉，气质温和，总穿青灰色长衫，笑容淡淡的',
                favor: 15, bindng: 0, desire: 20, possessiveness: 30,
                status: '在书房处理账务', isMaster: true,
                literacy: 190, martial: 40, power: 160, fickle: 5,
                preferences: [
                    { type: '喜欢安静的相处', discovered: false },
                    { type: '你在他面前笑时他会愣神', discovered: false },
                    { type: '极度讨厌你从弟弟那里回来', discovered: false }
                ]
            },
            {
                name: '薛怀璟', age: 24, gender: '男',
                role: '弟弟（庶出）', category: 'male',
                personality: '霸道张扬、占有欲写在脸上、不服气永远排在兄长后面——尤其是你',
                appearance: '眉宇间有股狠劲，桃花眼含着不服输的火，穿鲜亮衣裳',
                favor: 20, bindng: 0, desire: 35, possessiveness: 50,
                status: '在院中舞剑',
                literacy: 80, martial: 150, power: 120, fickle: 30
            },
            {
                name: '薛大嫂·温氏', age: 27, gender: '女',
                role: '兄长正妻', category: 'wife',
                personality: '贤惠持家、但你的存在让她感觉被冒犯——虽然她不会表现出来',
                appearance: '温婉端庄，永远得体',
                favor: -5, jealousy: 30, desire: 0,
                status: '在正院理中馈',
                npcBeauty: 110, npcScheme: 150, npcPrestige: 160,
                npcBedSkill: 70, npcSilver: 300,
                npcSkills: { music: 50, painting: 60, needlework: 80, cooking: 40, medicine: 0 },
                familyPower: 140, housekeepingAbility: 190, wifeAuthority: 160
            },
            {
                name: '薛管家', age: 55, gender: '男',
                role: '老管家', category: 'servant',
                personality: '两不得罪、老夫人的人、负责协调两院矛盾',
                favor: 5, jealousy: 0, status: '在府中走动',
                literacy: 100, martial: 10, power: 80, fickle: 0
            },
            {
                name: '穗儿', age: 15, gender: '女',
                role: '你的贴身丫鬟', category: 'servant',
                personality: '两头传话、谁对她好她帮谁、但本性善良',
                favor: 50, jealousy: 0, status: '在你身边'
            }
        ],

        baseLocations: [
            { id: 'own_room', name: '中间院·你的厢房', desc: '在兄弟两院之间，像一座桥', npcs: [] },
            { id: 'elder_study', name: '大爷书房', desc: '兄长常在此', npcs: ['master'] },
            { id: 'younger_yard', name: '二爷院', desc: '弟弟的地盘', npcs: ['male'] },
            { id: 'main_hall', name: '正厅', desc: '两兄弟一起议事', npcs: ['master','male'] },
            { id: 'garden', name: '后花园', desc: '散步的地方', npcs: ['any'] },
            { id: 'wife_room', name: '正院', desc: '大嫂住处', npcs: ['wife'] },
            { id: 'kitchen', name: '厨房', desc: '做夜宵的好地方', npcs: ['servant'] },
            { id: 'ancestral', name: '祠堂', desc: '老夫人牌位在此', npcs: [] },
            { id: 'backgate', name: '后门', desc: '与外界联系', npcs: [] }
        ],

        backgroundForAI: `【剧本核心】共妻暗斗·双男主
1. 两兄弟共同继承家业，祖母临终指定主角为通房但没说给谁
2. 两人谁也不让步→主角被迫在两院之间轮换
3. 兄弟对比：
   - 兄长薛怀瑾：沉稳温润，不争不抢，但内心占有欲极强，会用温水煮蛙的方式
   - 弟弟薛怀璟：霸道直接，"你今晚在我这"，会为了你和兄长翻脸
4. 暗斗方式：
   - 兄：给你布置最好的房间、送书送画、在你面前从不说弟弟坏话（但暗中安排你的时间表让你少去弟弟那）
   - 弟：直接抢人、趁兄长出门就来接你、当面对峙
5. 两人因家产已有矛盾，你的归属成了最后的导火索
6. 大嫂温氏立场微妙：如果你归了兄长，她多一个竞争者；归了弟弟，她反而安心
7. 主角可以选一个、也可以两个都玩、也可以都不要

【氛围】表面和气，暗中刀光剑影。你是他们较劲的中心——也是唯一能让他们和解或彻底决裂的人。`,

        openingStoryPrompt: `请生成开局故事（250-350字）：

薛老夫人下葬的第七天。
她临终前指着一个丫鬟说："留给我孙子们。"
问题是——她有两个孙子。她没说给哪个。

于是你就站在两个男人中间，像一件待分割的遗产。
兄长薛怀瑾温声细语："住我书房隔壁，安静。"
弟弟薛怀璟直接拉你的手腕："跟我走。"
两人对视了一眼——空气骤冷。

最后老管家打了圆场，把你安排在两个院子中间的厢房。
通往兄长院子的门在左边。通往弟弟院子的门在右边。
你站在房间正中央，不知道今晚该往左走还是往右走。
或者——哪边都不去。

场景：
- 老夫人遗命的荒唐
- 两兄弟争夺的第一次
- 你被安排在中间院的无奈
- 左边的门和右边的门

只输出文字，不要JSON。简体中文！250-350字。`,

        background: `扬州薛家，盐商世家。
老夫人去世前留下遗命：把你留给孙子。
她没说给哪个。

· 兄长薛怀瑾（28）—— 嫡出，沉稳隐忍
  温润如水的表面下藏着极深的占有欲
· 弟弟薛怀璟（24）—— 庶出，霸道张扬  
  占有欲写在脸上，不服气永远排兄长后面

你被安排在两院之间的厢房。
左边的门通往兄长。
右边的门通往弟弟。

兄长会在书房留一盏灯等你。
弟弟会直接来敲你的门。

他们表面和气。
背后已经刀光剑影。
而你——是他们最后的导火索。`,

        storyHints: [
            { icon: '⚖️', text: '你住在两院中间，今晚去哪边是你的选择' },
            { icon: '🌊', text: '兄长内敛不争，但他的冷暴力更可怕' },
            { icon: '🔥', text: '弟弟热烈直接，但容易冲动闯祸' },
            { icon: '💍', text: '大嫂的立场取决于你归谁' },
            { icon: '⚔️', text: '两兄弟本就因家产不和，你是最后的导火索' },
            { icon: '🏠', text: '祠堂里老夫人的牌位——也许她真正的意思不是你想的' },
            { icon: '🕊️', text: '也许两个人都不选才是最安全的——如果你做得到' }
        ],

        specialEndings: [
            { title: '💙 归于兄长', hint: '沉稳的爱，平静的幸福……' },
            { title: '❤️ 归于弟弟', hint: '热烈的爱，轰轰烈烈……' },
            { title: '⚔️ 兄弟决裂', hint: '他们为你拔刀相向……' },
            { title: '🤝 三人共存', hint: '荒唐的平衡，维持下去？……' },
            { title: '🕊️ 谁都不选', hint: '你不是任何人的附属品……' },
            { title: '💰 坐收渔利', hint: '他们斗，你收割……' }
        ],
        customActions: {
    hide: [],
    labels: {},
    extra: [
        {
            id: 'go_left',
            title: '去兄长院',
            icon: 'location',
            action: "executeAction('free','推开左边的门，走向兄长薛怀瑾的院子')"
        },
        {
            id: 'go_right',
            title: '去弟弟院',
            icon: 'location',
            action: "executeAction('free','推开右边的门，走向弟弟薛怀璟的院子')"
        }
    ]
}

    }




};


// ==================== 剧本选择逻辑 ====================

// 当前选中的剧本
let _selectedStoryline = null;

// 渲染剧本列表
function renderStorylineList() {
    var html = '';
    Object.values(STORYLINES).forEach(function(s) {
        var tagHtml = s.tags.map(function(t) {
            return '<span class="storyline-tag">' + t + '</span>';
        }).join('');

        html += '<div class="storyline-card" onclick="selectStoryline(\'' + s.id + '\')">' +
            '<div class="storyline-card-icon">' + s.icon + '</div>' +
            '<div class="storyline-card-body">' +
            '<div class="storyline-card-title">' + s.title + '</div>' +
            '<div class="storyline-card-subtitle">' + s.subtitle + '</div>' +
            '<div class="storyline-card-tags">' + tagHtml + '</div>' +
            '<div class="storyline-card-diff">难度：' + s.difficulty + '</div>' +
            '</div></div>';
    });
    return html;
}

// 选中剧本 → 显示详情
function selectStoryline(id) {
    var s = STORYLINES[id];
    if (!s) return;
    // ★ 必须深拷贝，否则自定义修改会污染原始数据
    _selectedStoryline = JSON.parse(JSON.stringify(s));
    renderStorylineDetail(_selectedStoryline);
}

// 渲染剧本详情
function renderStorylineDetail(s) {

    // ------ NPC列表（只读展示）------
    var npcHtml = s.npcs.map(function(n, idx) {
        var tagColor = n.category === 'master' ? 'var(--gold)' :
            n.category === 'male' ? '#4A90D9' :
            n.category === 'competitor' ? 'var(--red-main)' :
            n.category === 'wife' ? '#9C27B0' :
            n.category === 'elder' ? '#FF9800' : 'var(--text-light)';
        var tagName = n.category === 'master' ? '主人' :
            n.category === 'male' ? '男性' :
            n.category === 'competitor' ? '竞争者' :
            n.category === 'wife' ? '正室' :
            n.category === 'elder' ? '长辈' : '仆从';

        return '<div style="display:flex;gap:10px;align-items:flex-start;padding:10px;' +
            'background:var(--bg-cream);border-radius:8px;margin-bottom:8px;">' +
            '<div style="min-width:0;flex:1;">' +
            '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">' +
            '<span style="font-size:14px;font-weight:bold;color:var(--text-main);">' + n.name + '</span>' +
            '<span style="font-size:10px;padding:2px 6px;border-radius:8px;background:' + tagColor + ';color:white;">' + tagName + '</span>' +
            (n.age ? '<span style="font-size:11px;color:var(--text-light);">' + n.age + '岁</span>' : '') +
            '</div>' +
            '<div style="font-size:12px;color:var(--text-light);">' + n.role + '</div>' +
            (n.personality ? '<div style="font-size:11px;color:var(--text-main);margin-top:3px;">' + n.personality + '</div>' : '') +
            '</div></div>';
    }).join('');

    // ------ 主角预设卡片 ------
    var playerHtml = '<div style="background:linear-gradient(135deg,var(--red-light),var(--white-jade));' +
        'border-radius:10px;padding:15px;margin-bottom:15px;">' +
        '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:8px;">👤 主角预设</div>' +
        '<div style="font-size:12px;color:var(--text-main);line-height:1.8;">' +
        '身份：' + s.player.identity + '（' + s.player.age + '岁）<br>' +
        '性格：' + s.player.personality + '<br>' +
        '容貌' + s.player.stats.beauty + ' · 心计' + s.player.stats.scheme +
        ' · 银两' + s.player.stats.silver + '两</div></div>';

    // ------ 组装页面 ------
    var html = '<div id="storylineDetail">' +

        // 返回按钮 + 标题
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:15px;">' +
        '<button onclick="backToStorylineList()" style="padding:6px 12px;background:transparent;' +
        'border:1px solid var(--text-light);border-radius:6px;font-size:12px;cursor:pointer;font-family:inherit;">← 返回</button>' +
        '<span style="font-size:16px;">' + s.icon + '</span>' +
        '<span style="font-size:18px;font-weight:bold;">' + s.title + '</span></div>' +

        // 简介
        '<div style="font-size:13px;color:var(--text-main);line-height:1.8;margin-bottom:15px;' +
        'padding:12px;background:var(--bg-cream);border-radius:8px;white-space:pre-line;">' +
        s.background + '</div>' +

        // 主角卡片
        playerHtml +

        // 名字输入
        (s.playerNameEditable ? '<div style="margin-bottom:15px;">' +
            '<div style="font-size:12px;color:var(--text-light);margin-bottom:6px;">你的名字（选填，不填AI取名）</div>' +
            '<input type="text" class="text-input" id="storylinePlayerName" placeholder="不填则AI取名...">' +
            '</div>' : '') +

        // NPC列表
        '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:10px;">📋 登场人物</div>' +
        npcHtml +

        // ===== ★ 自定义修改按钮 =====
        '<div style="text-align:center;margin:20px 0 10px;">' +
        '<button onclick="toggleStorylineCustomize()" id="customizeToggleBtn" ' +
        'style="padding:10px 24px;background:transparent;border:1px dashed var(--gold);' +
        'border-radius:20px;font-size:13px;cursor:pointer;font-family:inherit;color:var(--gold);' +
        'transition:all 0.3s;">' +
        '✏️ 不满意？点击自定义修改' +
        '</button></div>' +

        // ===== ★ 自定义面板（默认隐藏）=====
        '<div id="storylineCustomizePanel" style="display:none;">' +
        renderCustomizePanel(s) +
        '</div>' +

        // 提示
        '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin:15px 0 10px;">💡 攻略提示</div>' +
        '<div style="padding:10px;background:var(--gold-light);border-radius:8px;margin-bottom:15px;">' +
        s.storyHints.map(function(h) {
            return '<div style="font-size:12px;color:var(--text-main);padding:4px 0;">' + h.icon + ' ' + h.text + '</div>';
        }).join('') + '</div>' +

        // 开始按钮
        '<button class="btn btn-primary" onclick="confirmStartStoryline()" style="width:100%;margin-top:10px;">' +
        '<svg><use href="#icon-lantern"/></svg>踏入' + s.title + '</button>' +

        '</div>';

    document.getElementById('storylineListContainer').innerHTML = html;
}

// ==================== 自定义面板内容 ====================
function renderCustomizePanel(s) {
    var html = '<div style="background:var(--gold-light);border:1px solid var(--gold);' +
        'border-radius:12px;padding:15px;margin-bottom:15px;">' +
        '<div style="font-size:14px;font-weight:bold;color:var(--gold);margin-bottom:12px;">✏️ 自定义修改</div>' +
        '<div style="font-size:11px;color:var(--text-light);margin-bottom:15px;">' +
        '修改后的内容会覆盖预设。留空 = 使用预设值。进入游戏后也能继续在【关系】面板编辑NPC。</div>';

    // ----- 主角部分 -----
    html += '<div style="margin-bottom:18px;padding-bottom:15px;border-bottom:1px dashed rgba(47,79,79,0.2);">' +
        '<div style="font-size:13px;font-weight:bold;color:var(--text-main);margin-bottom:10px;">👤 主角</div>' +

        '<div class="customize-row">' +
        '<label>年龄</label>' +
        '<input type="number" id="cust_playerAge" class="setting-input" value="' + s.player.age + '" style="width:80px;">' +
        '</div>' +

        '<div class="customize-row">' +
        '<label>性格</label>' +
        '<input type="text" id="cust_playerPersonality" class="setting-input" ' +
        'value="' + (s.player.personality || '') + '" placeholder="留空用预设">' +
        '</div>' +

        '<div class="customize-row">' +
        '<label>出身背景</label>' +
        '<textarea id="cust_playerOrigin" class="text-area" style="min-height:60px;" ' +
        'placeholder="留空用预设">' + (s.player.customOrigin || '') + '</textarea>' +
        '</div>' +

        '<div style="font-size:11px;color:var(--text-light);margin:10px 0 6px;">属性调整</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">' +
        renderStatInput('容貌', 'cust_beauty', s.player.stats.beauty) +
        renderStatInput('心计', 'cust_scheme', s.player.stats.scheme) +
        renderStatInput('银两', 'cust_silver', s.player.stats.silver) +
        renderStatInput('侍寝', 'cust_bedSkill', s.player.stats.bedSkill) +
        renderStatInput('健康', 'cust_health', s.player.stats.healthValue) +
        renderStatInput('威望', 'cust_prestige', s.player.stats.prestige) +
        '</div>' +

        '<div style="font-size:11px;color:var(--text-light);margin:10px 0 6px;">技能调整</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">' +
        renderStatInput('琴艺', 'cust_music', s.player.skills.music) +
        renderStatInput('书画', 'cust_painting', s.player.skills.painting) +
        renderStatInput('女红', 'cust_needlework', s.player.skills.needlework) +
        renderStatInput('厨艺', 'cust_cooking', s.player.skills.cooking) +
        renderStatInput('医术', 'cust_medicine', s.player.skills.medicine) +
        '</div>' +
        '</div>';

    // ----- NPC部分 -----
    html += '<div style="margin-bottom:10px;">' +
        '<div style="font-size:13px;font-weight:bold;color:var(--text-main);margin-bottom:10px;">📋 NPC修改</div>' +
        '<div style="font-size:11px;color:var(--text-light);margin-bottom:10px;">' +
        '点击展开修改，留空的字段保持预设值</div>';

    s.npcs.forEach(function(npc, idx) {
        var tagColor = npc.category === 'master' ? 'var(--gold)' :
            npc.category === 'male' ? '#4A90D9' :
            npc.category === 'competitor' ? 'var(--red-main)' :
            npc.category === 'wife' ? '#9C27B0' : 'var(--text-light)';

        html += '<div class="npc-customize-card">' +
            '<div class="npc-customize-header" onclick="toggleNpcCustomize(' + idx + ')">' +
            '<span style="font-size:13px;font-weight:bold;">' + npc.name + '</span>' +
            '<span style="font-size:10px;padding:2px 6px;border-radius:8px;background:' + tagColor + ';color:white;">' + npc.role + '</span>' +
            '<span class="npc-customize-arrow" id="npcArrow' + idx + '">▼</span>' +
            '</div>' +
            '<div class="npc-customize-body" id="npcCustomize' + idx + '" style="display:none;">' +

            '<div class="customize-row">' +
            '<label>姓名</label>' +
            '<input type="text" id="cust_npc' + idx + '_name" class="setting-input" value="' + npc.name + '">' +
            '</div>' +

            '<div class="customize-row">' +
            '<label>年龄</label>' +
            '<input type="number" id="cust_npc' + idx + '_age" class="setting-input" value="' + (npc.age || '') + '" style="width:80px;">' +
            '</div>' +

            '<div class="customize-row">' +
            '<label>身份</label>' +
            '<input type="text" id="cust_npc' + idx + '_role" class="setting-input" value="' + npc.role + '">' +
            '</div>' +

            '<div class="customize-row">' +
            '<label>性格</label>' +
            '<input type="text" id="cust_npc' + idx + '_personality" class="setting-input" value="' + (npc.personality || '') + '">' +
            '</div>' +

            '<div class="customize-row">' +
            '<label>外貌</label>' +
            '<textarea id="cust_npc' + idx + '_appearance" class="text-area" style="min-height:50px;">' + (npc.appearance || '') + '</textarea>' +
            '</div>' +

            // 删除按钮
            '<div style="text-align:right;margin-top:8px;">' +
            '<button onclick="markNpcRemoved(' + idx + ')" ' +
            'style="padding:6px 12px;background:rgba(217,83,79,0.1);border:1px solid var(--red-main);' +
            'border-radius:6px;font-size:11px;cursor:pointer;font-family:inherit;color:var(--red-main);">' +
            '🗑️ 不要这个角色</button></div>' +

            '</div></div>';
    });

    // 添加自定义NPC
    html += '<div style="text-align:center;margin-top:10px;">' +
        '<button onclick="addCustomStorylineNpc()" ' +
        'style="padding:8px 20px;background:transparent;border:1px dashed var(--green-ink);' +
        'border-radius:8px;font-size:12px;cursor:pointer;font-family:inherit;color:var(--green-ink);">' +
        '+ 添加自定义角色</button></div>';

    html += '</div>';

    // ----- 额外设定 -----
    html += '<div style="margin-bottom:10px;padding-top:15px;border-top:1px dashed rgba(47,79,79,0.2);">' +
        '<div style="font-size:13px;font-weight:bold;color:var(--text-main);margin-bottom:10px;">🎨 额外设定</div>' +

        '<div class="customize-row">' +
        '<label>写作风格</label>' +
        '<textarea id="cust_style" class="text-area" style="min-height:50px;" ' +
        'placeholder="如：描写要细腻、多心理活动、侍寝要详细..."></textarea>' +
        '</div>' +

        '<div class="customize-row">' +
        '<label>额外剧情要求</label>' +
        '<textarea id="cust_extraPlot" class="text-area" style="min-height:50px;" ' +
        'placeholder="如：我想要病娇大少爷、三少爷暗恋我..."></textarea>' +
        '</div>' +

        '</div>';

    // 恢复预设按钮
    html += '<div style="text-align:center;margin-top:15px;">' +
        '<button onclick="resetStorylineCustomize()" ' +
        'style="padding:8px 20px;background:transparent;border:1px solid var(--text-light);' +
        'border-radius:8px;font-size:12px;cursor:pointer;font-family:inherit;color:var(--text-light);">' +
        '↩ 恢复全部预设</button></div>';

    html += '</div>'; // 关闭整个面板

    return html;
}

// 属性输入框小组件
function renderStatInput(label, id, value) {
    return '<div style="text-align:center;">' +
        '<div style="font-size:10px;color:var(--text-light);margin-bottom:3px;">' + label + '</div>' +
        '<input type="number" id="' + id + '" class="setting-input" value="' + value + '" ' +
        'style="width:100%;text-align:center;padding:6px;font-size:13px;"></div>';
}


// ==================== 交互函数 ====================

// 切换自定义面板
function toggleStorylineCustomize() {
    var panel = document.getElementById('storylineCustomizePanel');
    var btn = document.getElementById('customizeToggleBtn');
    if (panel.style.display === 'none') {
        panel.style.display = '';
        btn.textContent = '🔼 收起自定义面板';
        btn.style.background = 'var(--gold)';
        btn.style.color = 'white';
        btn.style.borderStyle = 'solid';
    } else {
        panel.style.display = 'none';
        btn.textContent = '✏️ 不满意？点击自定义修改';
        btn.style.background = 'transparent';
        btn.style.color = 'var(--gold)';
        btn.style.borderStyle = 'dashed';
    }
}

// 展开/收起单个NPC编辑
function toggleNpcCustomize(idx) {
    var body = document.getElementById('npcCustomize' + idx);
    var arrow = document.getElementById('npcArrow' + idx);
    if (body.style.display === 'none') {
        body.style.display = '';
        arrow.textContent = '▲';
    } else {
        body.style.display = 'none';
        arrow.textContent = '▼';
    }
}

// 标记NPC为已删除
function markNpcRemoved(idx) {
    var card = document.getElementById('npcCustomize' + idx).parentElement;
    var nameInput = document.getElementById('cust_npc' + idx + '_name');
    if (card.classList.contains('removed')) {
        card.classList.remove('removed');
        card.style.opacity = '1';
        nameInput.dataset.removed = '';
    } else {
        if (!confirm('确定不要这个角色吗？')) return;
        card.classList.add('removed');
        card.style.opacity = '0.4';
        nameInput.dataset.removed = 'true';
    }
}

// 添加自定义NPC（在自定义面板直接添加）
function addCustomStorylineNpc() {
    if (!_selectedStoryline) return;
    // 往预设NPC数组里加一个空的
    _selectedStoryline.npcs.push({
        name: '', age: 25, gender: '女',
        role: '', category: 'other',
        personality: '', appearance: '',
        favor: 0, jealousy: 0, desire: 0,
        status: '新角色', _isCustomAdded: true
    });
    // 重新渲染详情页（保持自定义面板打开）
    renderStorylineDetail(_selectedStoryline);
    // 自动展开自定义面板
    var panel = document.getElementById('storylineCustomizePanel');
    if (panel) panel.style.display = '';
    var btn = document.getElementById('customizeToggleBtn');
    if (btn) {
        btn.textContent = '🔼 收起自定义面板';
        btn.style.background = 'var(--gold)';
        btn.style.color = 'white';
        btn.style.borderStyle = 'solid';
    }
    // 自动展开最后一个NPC的编辑
    var lastIdx = _selectedStoryline.npcs.length - 1;
    toggleNpcCustomize(lastIdx);
}

// 恢复预设
function resetStorylineCustomize() {
    if (!confirm('确定恢复所有预设？你的修改将被清除。')) return;
    // 从STORYLINES重新读取
    var original = STORYLINES[_selectedStoryline.id];
    _selectedStoryline = JSON.parse(JSON.stringify(original));
    renderStorylineDetail(_selectedStoryline);
}

function backToStorylineList() {
    _selectedStoryline = null;
    document.getElementById('storylineListContainer').innerHTML = renderStorylineList();
}

// ==================== 剧本模式开局 ====================
function confirmStartStoryline() {
    if (!_selectedStoryline) return;

    var status = GameAPI.checkCanPlay();
    if (!status.canPlay) {
        if (confirm('还没有配置API或羽翎，是否前往首页设置？')) {
            window.location.href = '../index.html#settings';
        }
        return;
    }

    var s = _selectedStoryline;

    // ===== 读取自定义修改 =====
    applyCustomizations(s);

    // ===== 写入 gameState =====
    gameState.storyline = s.id;
    gameState.storylineData = {
        title: s.title,
        icon: s.icon,
        background: s.background,
        backgroundForAI: s.backgroundForAI,
        storyHints: s.storyHints,
        specialEndings: s.specialEndings
    };

    // 主角
    var nameInput = document.getElementById('storylinePlayerName');
    gameState.playerName = (nameInput && nameInput.value.trim()) || '';
    gameState.age = s.player.age;
    gameState.identity = s.player.identity;
    gameState.identityLevel = s.player.identityLevel || 3;
    gameState.customOrigin = s.player.customOrigin || '';
    gameState.personality = s.player.personality || '';
    gameState.origin = 'custom';

    // 额外风格和剧情
    var custStyle = document.getElementById('cust_style');
    if (custStyle && custStyle.value.trim()) {
        gameState.customStyle = custStyle.value.trim();
    }
    var custPlot = document.getElementById('cust_extraPlot');
    if (custPlot && custPlot.value.trim()) {
        gameState.customPlot = custPlot.value.trim();
        // 也写入AI背景
        gameState.storylineData.backgroundForAI += '\n\n【玩家额外要求】\n' + custPlot.value.trim();
    }

    // 属性
    if (s.player.stats) {
        Object.keys(s.player.stats).forEach(function(k) {
            if (k in gameState) gameState[k] = s.player.stats[k];
        });
    }
    if (s.player.skills) {
        Object.keys(s.player.skills).forEach(function(k) {
            if (gameState.skills && k in gameState.skills) gameState.skills[k] = s.player.skills[k];
        });
    }

    // 府邸 + 称呼
    gameState.mansion = s.mansion;
    gameState.titleConfig = s.titleConfig;

    // NPC（过滤掉已删除的）
    gameState.npcs = JSON.parse(JSON.stringify(
        s.npcs.filter(function(n) { return !n._removed; })
    ));

    // 设置主人
    var masterNpc = gameState.npcs.find(function(n) { return n.isMaster; });
    if (masterNpc) gameState.master = masterNpc.name;

    // 初始化NPC默认字段
    gameState.npcs.forEach(function(npc) {
        npc.favor = npc.favor || 0;
        npc.bindng = npc.bindng || 0;
        npc.jealousy = npc.jealousy || 0;
        npc.desire = npc.desire || 0;
        npc.possessiveness = npc.possessiveness || 0;
        npc.recentBedCount = npc.recentBedCount || 0;
        npc.isDead = false;
        npc.isTemporary = false;
        npc.relations = npc.relations || {};
        npc.faction = npc.faction || null;
        if (!npc.skills && npc.npcSkills) npc.skills = npc.npcSkills;
        if (!npc.skills) npc.skills = { music:0, painting:0, needlework:0, cooking:0, medicine:0 };
        if (!npc.beauty && npc.npcBeauty) npc.beauty = npc.npcBeauty;
        if (!npc.scheme && npc.npcScheme) npc.scheme = npc.npcScheme;
        if (!npc.bedSkill && npc.npcBedSkill) npc.bedSkill = npc.npcBedSkill;
        if (!npc.silver && npc.npcSilver) npc.silver = npc.npcSilver;
        npc.conditions = npc.conditions || [];
        npc.aggressiveness = npc.aggressiveness || 50;
        npc.actionLog = npc.actionLog || [];
        npc.schedule = npc.schedule || { '早': 'main', '日': 'garden', '晚': 'room' };
        npc.discoveredByPlayer = false;
        npc._flirtBonus = 0;
    });

    initMasterFavorMap();

    // 地点处理
if (s.baseLocations) {
    // 剧本自定义了完整地点 → 完全替换
    gameState.locations = JSON.parse(JSON.stringify(s.baseLocations));
} else if (s.locations) {
    gameState.locations = gameState.locations.concat(s.locations);
}

    


    var multiplier = (s.titleConfig && s.titleConfig.salaryMultiplier) || 1;

    // ★ 初始化时间和行动点
    gameState.year = 1;
    gameState.month = 1;
    gameState.period = '上旬';
    gameState.actionPoints = 5;
    gameState.maxActionPoints = 5;
    gameState.timeSlot = '早';
    gameState.dailyGreeting = false;
    gameState.greetingStreak = 0;
    gameState.currentLocation = 'own_room';
    gameState.connections = gameState.connections || [];
    gameState.rumors = gameState.rumors || [];
    gameState.secrets = gameState.secrets || [];
    gameState.children = gameState.children || [];
    gameState.items = gameState.items || [];
    gameState.equipped = gameState.equipped || { headwear: null, jewelry: null, dress: null, shoes: null };
    gameState.selectedActions = [];
    gameState.conversationHistory = [];
    gameState.removedNpcs = gameState.removedNpcs || [];
    gameState.recruitedNpcs = gameState.recruitedNpcs || [];
    gameState.allies = gameState.allies || [];
    gameState.monthlyTask = null;
    gameState.bedCount = 0;
    gameState.isPregnant = false;
    gameState.pregnantMonth = 0;
    gameState.bodyPhase = '安全期';
    gameState.isVirgin = true;
    updatePosition(); 

        // ★ 差事必须在updatePosition之后设
    var dutyConf = s.dutyConfig || null;
    if (dutyConf && dutyConf[gameState.identity]) {
        gameState.position.duty = dutyConf[gameState.identity];
    } else {
        var defaultDuty = {
            '粗使丫鬟':'杂役', '二等丫鬟':'洒扫', '一等丫鬟':'近身伺候',
            '通房丫鬟':'贴身伺候', '侍妾':'侍奉起居', '姨娘':'管理小院',
            '答应':'侍候起居', '常在':'侍候起居', '贵人':'管理寝殿',
            '嫔':'协理宫务', '妃':'掌一宫事务', '侧妃':'管理院务',
            '贵妃':'统领后宫', '皇贵妃':'代掌凤印'
        };
        gameState.position.duty = defaultDuty[gameState.identity] || '贴身伺候';
        
    }
    gameState._storylineDuty = gameState.position.duty;

    // ★ 月例和住处也在updatePosition之后设
    var baseSalary = {
        '粗使丫鬟': 1, '二等丫鬟': 2, '一等丫鬟': 3,
        '通房丫鬟': 5, '侍妾': 8, '姨娘': 15,
        '侧室夫人': 25, '平妻': 40,
        '宫女': 1, '官女子': 2, '答应': 3,
        '常在': 5, '贵人': 10, '嫔': 20,
        '妃': 40, '贵妃': 80, '皇贵妃': 150,
        '侧妃': 15, '正妃': 30, '王妃': 60
    };
    gameState.position.salary = Math.floor((baseSalary[gameState.identity] || 5) * ((s.titleConfig && s.titleConfig.salaryMultiplier) || 1));
    gameState.position.residence = s.titleConfig.residences[gameState.identity] || '厢房';

    showPage('gamePage');
    updateStorylineNav();
    generateStorylineOpening(s);
}




// ==================== 读取自定义修改到剧本数据 ====================
function applyCustomizations(s) {

    // --- 主角 ---
    var custAge = document.getElementById('cust_playerAge');
    if (custAge) s.player.age = parseInt(custAge.value) || s.player.age;

    var custPersonality = document.getElementById('cust_playerPersonality');
    if (custPersonality && custPersonality.value.trim()) {
        s.player.personality = custPersonality.value.trim();
    }

    var custOrigin = document.getElementById('cust_playerOrigin');
    if (custOrigin && custOrigin.value.trim()) {
        s.player.customOrigin = custOrigin.value.trim();
    }

    // 属性
    var statMap = {
        'cust_beauty': 'beauty', 'cust_scheme': 'scheme', 'cust_silver': 'silver',
        'cust_bedSkill': 'bedSkill', 'cust_health': 'healthValue', 'cust_prestige': 'prestige'
    };
    Object.keys(statMap).forEach(function(elId) {
        var el = document.getElementById(elId);
        if (el) s.player.stats[statMap[elId]] = parseInt(el.value) || 0;
    });

    // 技能
    var skillMap = {
        'cust_music': 'music', 'cust_painting': 'painting',
        'cust_needlework': 'needlework', 'cust_cooking': 'cooking', 'cust_medicine': 'medicine'
    };
    Object.keys(skillMap).forEach(function(elId) {
        var el = document.getElementById(elId);
        if (el) s.player.skills[skillMap[elId]] = parseInt(el.value) || 0;
    });

    // --- NPC ---
    s.npcs.forEach(function(npc, idx) {
        var nameEl = document.getElementById('cust_npc' + idx + '_name');
        if (!nameEl) return;

        // 检查是否被标记删除
        if (nameEl.dataset.removed === 'true') {
            npc._removed = true;
            return;
        }

        var newName = nameEl.value.trim();
        if (newName && newName !== npc.name) {
            // 如果改了主人名字，同步
            if (npc.isMaster && s.master) {
                s.master = newName;
            }
            npc.name = newName;
        }

        var ageEl = document.getElementById('cust_npc' + idx + '_age');
        if (ageEl && ageEl.value) npc.age = parseInt(ageEl.value) || npc.age;

        var roleEl = document.getElementById('cust_npc' + idx + '_role');
        if (roleEl && roleEl.value.trim()) npc.role = roleEl.value.trim();

        var persEl = document.getElementById('cust_npc' + idx + '_personality');
        if (persEl && persEl.value.trim()) npc.personality = persEl.value.trim();

        var appEl = document.getElementById('cust_npc' + idx + '_appearance');
        if (appEl && appEl.value.trim()) npc.appearance = appEl.value.trim();
    });
}

async function generateStorylineOpening(s) {
    var systemPrompt = generateSystemPrompt();
    gameState.conversationHistory = [
        { role: 'system', content: systemPrompt }
    ];

    // 没名字先给默认，等AI覆盖
    if (!gameState.playerName) gameState.playerName = '若兰';

    // 默认任务兜底
    gameState.monthlyTask = {
        name: '熟悉环境',
        desc: '在府中四处走走',
        reward: '威望+5',
        rewardValue: { prestige: 5 },
        progress: 0, target: 1, completed: false
    };

    // ★ 合并prompt：故事+名字+任务 一次搞定
    var combinedPrompt = s.openingStoryPrompt + '\n\n' +
    '【重要】全文必须使用第二人称"你"来描写主角，不要用"我"或"她"！例如："你走进院子"而非"我走进院子"。\n\n' +
    '【额外要求】请在故事末尾追加一个JSON块，格式如下：\n' +
    '```json\n' +
    '{\n' +
    '  "playerName": "给主角取的名字（2-3个字，古风女名）",\n' +
    '  "monthlyTask": {\n' +
    '    "name": "本月任务名称（4-6字）",\n' +
    '    "desc": "任务描述（15字内）",\n' +
    '    "reward": "奖励描述如：威望+5、银两+10"\n' +
    '  }\n' +
    '}\n' +
    '```\n' +
    '⚠️ 先写完整的开局故事（200-350字纯文字），然后在最后附上JSON块。故事和JSON之间用空行分隔。';


    GameStreaming.startStreaming(false);

    try {
        var response = await callAIStreaming(combinedPrompt);
        GenerationControl.hide();

        // ★ 分离故事文字和JSON
        var storyText = response;
        var jsonData = null;

        try {
            var jsonMatch = response.match(/```json\s*([\s\S]*?)```/);
            if (jsonMatch) {
                jsonData = JSON.parse(jsonMatch[1]);
                // 去掉JSON块，只留故事
                storyText = response.replace(/```json[\s\S]*?```/, '').trim();
            } else {
                // 试试直接找JSON对象
                var braceMatch = response.match(/\{[\s\S]*?"playerName"\s*:[\s\S]*?\}/);
                if (braceMatch) {
                    try {
                        jsonData = JSON.parse(braceMatch[0]);
                        storyText = response.replace(braceMatch[0], '').trim();
                    } catch(e2) {}
                }
            }
        } catch(e) {
            console.warn('JSON解析失败，用默认值:', e);
        }

        // 也可能AI把story放在JSON里
        if (jsonData && jsonData.story) {
            storyText = jsonData.story;
        }

        // ★ 应用解析结果
        if (jsonData) {
            // 名字
            if (jsonData.playerName && !document.getElementById('storylinePlayerName')?.value?.trim()) {
                gameState.playerName = jsonData.playerName.replace(/[。，！？\s"']/g, '').substring(0, 4);
            }

            // 月任务
            if (jsonData.monthlyTask && jsonData.monthlyTask.name) {
                var rewardText = jsonData.monthlyTask.reward || '威望+5';
                var rewardValue = { prestige: 5 };

                // 解析奖励
                if (/银/.test(rewardText)) {
                    var silverMatch = rewardText.match(/(\d+)/);
                    rewardValue = { silver: silverMatch ? parseInt(silverMatch[1]) : 10 };
                } else if (/心计/.test(rewardText)) {
                    var schemeMatch = rewardText.match(/(\d+)/);
                    rewardValue = { scheme: schemeMatch ? parseInt(schemeMatch[1]) : 5 };
                } else if (/容貌/.test(rewardText)) {
                    var beautyMatch = rewardText.match(/(\d+)/);
                    rewardValue = { beauty: beautyMatch ? parseInt(beautyMatch[1]) : 5 };
                } else {
                    var prestigeMatch = rewardText.match(/(\d+)/);
                    rewardValue = { prestige: prestigeMatch ? parseInt(prestigeMatch[1]) : 5 };
                }

                gameState.monthlyTask = {
                    name: jsonData.monthlyTask.name,
                    desc: jsonData.monthlyTask.desc || '完成本月目标',
                    reward: rewardText,
                    rewardValue: rewardValue,
                    progress: 0,
                    target: 1,
                    completed: false
                };
            }
        }

        // ★ 清理故事文字（去掉可能残留的JSON碎片）
        storyText = storyText
            .replace(/\{[\s]*"playerName[\s\S]*$/m, '')
            .replace(/```[\s\S]*$/m, '')
            .replace(/【额外要求】[\s\S]*$/m, '')
            .trim();

        if (!storyText || storyText.length < 20) {
            storyText = s.background;
        }

        var storyHtml = formatStory(storyText);

        // 开局信息卡片
        storyHtml += '<div style="background:linear-gradient(135deg,var(--red-light),var(--white-jade));' +
            'border:1px solid var(--gold);border-radius:10px;padding:15px;margin-top:15px;">' +
            '<div style="font-size:14px;color:var(--gold);margin-bottom:8px;">' + s.icon + ' ' + s.title + '</div>' +
            '<div style="font-size:12px;color:var(--text-main);margin-bottom:6px;">你是：' +
            gameState.playerName + ' · ' + gameState.identity + '</div>' +
            '<div style="font-size:12px;color:var(--text-main);margin-bottom:10px;">容貌' + gameState.beauty +
            ' · 心计' + gameState.scheme + ' · 银两' + gameState.silver + '两</div>' +
            '<div class="guide-box" style="margin:0;">' +
            '<div class="guide-title">💡 接下来...</div><ul>' +
            '<li>点击下方【今日行动】开始探索</li>' +
            '<li>点底部【剧情】查看剧本背景和提示</li>' +
            '<li>去【关系】面板看看府中有谁</li>' +
            '</ul></div></div>';

        // 月任务预览
        if (gameState.monthlyTask) {
            storyHtml += '<div style="background:var(--gold-light);border:1px solid var(--gold);' +
                'border-radius:8px;padding:10px;margin-top:10px;">' +
                '<div style="font-size:12px;color:var(--gold);margin-bottom:4px;">📋 本月任务</div>' +
                '<div style="font-size:13px;color:var(--text-main);">' + gameState.monthlyTask.name + '</div>' +
                '<div style="font-size:11px;color:var(--text-light);">' + gameState.monthlyTask.desc + '</div>' +
                '<div style="font-size:11px;color:var(--green-ink);margin-top:4px;">🎁 ' + gameState.monthlyTask.reward + '</div>' +
                '</div>';
        }

        // ★★★ 加这两段 ★★★
        displayStory(storyHtml);

        gameState.conversationHistory.push({
            role: 'assistant',
            content: response
        });

        

    } catch (error) {
        if (error.message === 'USER_CANCELLED') return;
        console.error('剧本开局失败:', error);
        GenerationControl.hide();
        displayStory('<p>' + s.background.replace(/\n/g, '</p><p>') + '</p>' +
            '<div style="background:rgba(217,83,79,0.1);border:1px solid var(--red-main);' +
            'border-radius:8px;padding:10px;margin-top:15px;font-size:12px;color:var(--red-main);">' +
            '⚠️ AI生成失败：' + (error.message || '未知错误') + '</div>');
    }

    autoSave();
    updateAllDisplays();
}



// ==================== 剧情面板 ====================
function renderStorylinePanel() {
    var el = document.getElementById('storylineContent');
    if (!el) return;

    if (!gameState.storyline || !gameState.storylineData) {
        el.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:40px;">当前是自由模式，没有剧本信息</p>';
        return;
    }

    var sd = gameState.storylineData;
    var html = '';

    // 剧本标题
    html += '<div style="text-align:center;padding:15px;background:linear-gradient(135deg,var(--red-light),var(--white-jade));' +
        'border-radius:10px;margin-bottom:15px;">' +
        '<div style="font-size:24px;">' + (sd.icon || '📖') + '</div>' +
        '<div style="font-size:18px;font-weight:bold;color:var(--text-main);margin-top:5px;">' + sd.title + '</div></div>';

    // 背景故事
    html += '<div style="margin-bottom:15px;">' +
        '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:8px;' +
        'padding-left:10px;border-left:3px solid var(--gold);">📜 故事背景</div>' +
        '<div style="font-size:12px;color:var(--text-main);line-height:1.8;padding:12px;' +
        'background:var(--bg-cream);border-radius:8px;white-space:pre-line;">' + sd.background + '</div></div>';

    // 攻略提示
    if (sd.storyHints && sd.storyHints.length > 0) {
        html += '<div style="margin-bottom:15px;">' +
            '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:8px;' +
            'padding-left:10px;border-left:3px solid var(--green-ink);">💡 攻略提示</div>' +
            '<div style="background:var(--gold-light);border-radius:8px;padding:12px;">' +
            sd.storyHints.map(function(h) {
                return '<div style="font-size:12px;color:var(--text-main);padding:5px 0;' +
                    'border-bottom:1px dashed rgba(47,79,79,0.1);">' + h.icon + ' ' + h.text + '</div>';
            }).join('') + '</div></div>';
    }

    // 专属结局
    if (sd.specialEndings && sd.specialEndings.length > 0) {
        html += '<div style="margin-bottom:15px;">' +
            '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:8px;' +
            'padding-left:10px;border-left:3px solid var(--red-main);">🎭 专属结局线索</div>' +
            sd.specialEndings.map(function(e) {
                return '<div style="padding:10px;background:rgba(217,83,79,0.05);border:1px solid rgba(217,83,79,0.15);' +
                    'border-radius:8px;margin-bottom:8px;">' +
                    '<div style="font-size:13px;font-weight:bold;color:var(--text-main);">' + e.title + '</div>' +
                    '<div style="font-size:11px;color:var(--text-light);margin-top:4px;">' + e.hint + '</div></div>';
            }).join('') + '</div>';
    }

    // 当前进度概览
    var master = gameState.npcs.find(function(n) { return n.isMaster; });
    html += '<div style="margin-bottom:15px;">' +
        '<div style="font-size:14px;font-weight:bold;color:var(--text-main);margin-bottom:8px;' +
        'padding-left:10px;border-left:3px solid #4A90D9;">📊 当前进度</div>' +
        '<div style="background:var(--bg-cream);border-radius:8px;padding:12px;font-size:12px;line-height:2;">' +
        '入府时间：' + gameState.year + '年' + gameState.month + '月<br>' +
        '当前身份：' + gameState.identity + '<br>' +
        '主人好感：' + (master ? master.favor : 0) + ' · 羁绊：' + (master ? master.bindng : 0) + '<br>' +
        '侍寝次数：' + gameState.bedCount + '<br>' +
        '子嗣：' + gameState.children.length + '人<br>' +
        '掌握秘密：' + gameState.secrets.length + '条' +
        '</div></div>';

    el.innerHTML = html;
}

// 显示/隐藏底部导航的"剧情"按钮
function updateStorylineNav() {
    var navStoryline = document.getElementById('navStoryline');
    if (!navStoryline) return;

    if (gameState.storyline) {
        navStoryline.style.display = '';
    } else {
        navStoryline.style.display = 'none';
    }
}

// ==================== 模式切换 ====================
function switchSetupMode(mode) {
    var freeSetup = document.getElementById('freeSetupSection');
    var storylineSetup = document.getElementById('storylineSetupSection');
    var btnFree = document.getElementById('modeBtnFree');
    var btnStory = document.getElementById('modeBtnStory');

    if (mode === 'free') {
        freeSetup.style.display = '';
        storylineSetup.style.display = 'none';
        btnFree.classList.add('active');
        btnStory.classList.remove('active');
        gameState.storyline = null;
        gameState.storylineData = null;
    } else {
        freeSetup.style.display = 'none';
        storylineSetup.style.display = '';
        btnFree.classList.remove('active');
        btnStory.classList.add('active');
        // 渲染剧本列表
        document.getElementById('storylineListContainer').innerHTML = renderStorylineList();
    }
}

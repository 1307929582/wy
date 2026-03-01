/**
 * prompts/qingfu.js
 * 情妇游戏 — 提示词模块
 */

/* ---- 世界背景映射 ---- */
const worldDetailsMap = {
    modern: { name: '现代都市', desc: '写字楼、商场、高档公寓', icon: 'city' },
    entertainment: { name: '娱乐圈', desc: '镁光灯下，人人都戴面具', icon: 'film' },
    political: { name: '政商圈', desc: '权力与金钱交织的世界', icon: 'landmark' },
    campus: { name: '校园', desc: '象牙塔里的秘密', icon: 'graduation' },
    military: { name: '军旅大院', desc: '纪律严明下的暗涌', icon: 'shield' },
    wealthy: { name: '豪门家族', desc: '深宅大院，婆媳妯娌', icon: 'diamond' },
    underworld: { name: '黑道', desc: '刀尖舔血的危险世界', icon: 'fire' },
    casino: { name: '赌场澳门', desc: '一掷千金，人也是赌注', icon: 'coins' },
    era: { name: '年代文', desc: '五六十到八九十年代', icon: 'home' },
    republican: { name: '民国', desc: '洋楼旗袍，乱世风月', icon: 'lantern' },
    hongkong: { name: '港风', desc: '八九十年代香港，灯红酒绿', icon: 'building' },
    ancient: { name: '古代', desc: '深宅大院，妾室外室', icon: 'palace' },
    palace: { name: '宫斗', desc: '后宫争宠，步步为营', icon: 'crown' },
    xianxia: { name: '仙侠', desc: '道侣双修，宗门禁忌', icon: 'magic' },
    wuxia: { name: '江湖武林', desc: '恩怨情仇，侠骨柔情', icon: 'shield' },
    overseas: { name: '跨国', desc: '文化碰撞，异国秘密', icon: 'globe' },
    japanese: { name: '日系财阀', desc: '规矩森严，暧昧藏在礼仪里', icon: 'flower' },
    middleeast: { name: '中东王室', desc: '金碧辉煌的黄金笼子', icon: 'star' },
    sailing: { name: '大航海', desc: '每个港口一个秘密', icon: 'globe' },
    western: { name: '西方贵族', desc: '公爵伯爵，舞会密会', icon: 'diamond' },
    southeast: { name: '东南亚豪门', desc: '华人富商，宗教文化', icon: 'building' },
    apocalypse: { name: '末世', desc: '感情是末日里的奢侈品', icon: 'fire' },
    xuanhuan: { name: '玄幻异世界', desc: '魔法与禁忌之恋', icon: 'magic' },
    spy: { name: '谍战', desc: '身份是假的，感情呢', icon: 'eye' }
};

/* ---- 世界-身份联动配置 ---- */
const worldIdentityMap = {
    modern: [
        { value: 'office', icon: 'briefcase', name: '职场白领', desc: '有正经工作，白天上班晚上另一面' },
        { value: 'influencer', icon: 'camera', name: '网红模特', desc: '光鲜亮丽，社交圈广' },
        { value: 'fulltime', icon: 'heels', name: '全职情妇', desc: '经济完全依赖对方' },
        { value: 'student', icon: 'graduation', name: '大学生', desc: '年轻单纯，涉世未深' },
        { value: 'artist', icon: 'mask', name: '艺人', desc: '公众人物，曝光风险翻倍' }
    ],
    entertainment: [
        { value: 'actress', icon: 'mask', name: '新人演员', desc: '需要资源和机会' },
        { value: 'idol', icon: 'star', name: '练习生', desc: '还没出道的未知数' },
        { value: 'assistant', icon: 'briefcase', name: '经纪人助理', desc: '见多了圈内暗面' },
        { value: 'makeup', icon: 'mirror', name: '化妆师', desc: '和明星零距离' },
        { value: 'reporter', icon: 'pen', name: '娱乐记者', desc: '掌握秘密是本能' }
    ],
    political: [
        { value: 'secretary', icon: 'briefcase', name: '政府秘书', desc: '身处权力中心' },
        { value: 'executive', icon: 'building', name: '企业高管', desc: '有能力有野心' },
        { value: 'lawyer', icon: 'shield', name: '律师', desc: '懂法懂人心' },
        { value: 'pr', icon: 'chat', name: '公关经理', desc: '擅长隐藏关系' },
        { value: 'journalist', icon: 'pen', name: '女记者', desc: '活在谎言里的真相追逐者' }
    ],
    campus: [
        { value: 'college_student', icon: 'graduation', name: '大学生', desc: '单纯热烈不知深浅' },
        { value: 'grad_student', icon: 'book', name: '研究生', desc: '学术和感情纠缠' },
        { value: 'young_teacher', icon: 'pen', name: '年轻女教师', desc: '讲台上端庄私下另一面' },
        { value: 'campus_queen', icon: 'star', name: '校花', desc: '人人都看你秘密难藏' },
        { value: 'exchange', icon: 'globe', name: '留学生', desc: '异乡人孤独是弱点' }
    ],
    military: [
        { value: 'civilian', icon: 'briefcase', name: '部队文职', desc: '体制内纪律是铁律' },
        { value: 'wife_friend', icon: 'heart', name: '军嫂闺蜜', desc: '近水楼台最危险' },
        { value: 'mil_reporter', icon: 'pen', name: '随军记者', desc: '记录英雄藏着秘密' },
        { value: 'mil_nurse', icon: 'heart-outline', name: '护士', desc: '军区医院白大褂下的暗涌' },
        { value: 'officer_daughter', icon: 'shield', name: '军官之女', desc: '光环是保护也是枷锁' }
    ],
    wealthy: [
        { value: 'private_sec', icon: 'briefcase', name: '私人秘书', desc: '贴身助理知道所有秘密' },
        { value: 'distant_rel', icon: 'home', name: '家族远亲', desc: '沾亲带故关系暧昧' },
        { value: 'tutor', icon: 'book', name: '家庭教师', desc: '教孩子是幌子' },
        { value: 'socialite', icon: 'diamond', name: '新晋名媛', desc: '刚踏入上流社会' },
        { value: 'housekeeper', icon: 'home', name: '管家', desc: '同一屋檐下日久生情' }
    ],
    underworld: [
        { value: 'bar_singer', icon: 'music', name: '酒吧驻唱', desc: '夜场相遇暗夜的声音' },
        { value: 'rival_daughter', icon: 'heart-crack', name: '对家之女', desc: '敌对势力的禁忌之恋' },
        { value: 'accountant', icon: 'coins', name: '洗钱会计', desc: '帮他管钱管住了命' },
        { value: 'innocent', icon: 'user-female', name: '普通女孩', desc: '误入危险世界' },
        { value: 'undercover', icon: 'eye', name: '女警卧底', desc: '任务接近他感情是意外' }
    ],
    casino: [
        { value: 'dealer', icon: 'star', name: '荷官', desc: '赌桌上的冷面美人' },
        { value: 'casino_pr', icon: 'chat', name: '赌场公关', desc: '陪VIP笑容是工作' },
        { value: 'debtor', icon: 'coins', name: '欠债者', desc: '赌债压身他是唯一出路' },
        { value: 'casino_heir', icon: 'diamond', name: '赌王千金', desc: '从小看惯尔虞我诈' },
        { value: 'bartender', icon: 'coffee', name: '调酒师', desc: '吧台后看尽百态' }
    ],
    era: [
        { value: 'zhiqing', icon: 'home', name: '知青', desc: '上山下乡孤立无援' },
        { value: 'factory_flower', icon: 'star', name: '厂花', desc: '国营工厂的一枝花' },
        { value: 'salesclerk', icon: 'shopping', name: '供销社售货员', desc: '手里有资源有人巴结' },
        { value: 'army_wife', icon: 'heart', name: '军人家属', desc: '丈夫常年不在寂寞是敌人' },
        { value: 'troupe', icon: 'mask', name: '文工团演员', desc: '台上光芒台下身不由己' }
    ],
    republican: [
        { value: 'rep_student', icon: 'graduation', name: '女学生', desc: '新式学堂的新女性' },
        { value: 'dancer', icon: 'heels', name: '舞女', desc: '百乐门周旋各方势力' },
        { value: 'heiress', icon: 'diamond', name: '大户千金', desc: '联姻棋子偏要自己选' },
        { value: 'rep_journalist', icon: 'pen', name: '女记者', desc: '乱世执笔比子弹危险' },
        { value: 'rep_nurse', icon: 'heart-outline', name: '护士', desc: '乱世白衣天使' }
    ],
    hongkong: [
        { value: 'mamasan', icon: 'star', name: '夜总会妈妈桑', desc: '见过太多自己也陷进去' },
        { value: 'tvb_star', icon: 'film', name: 'TVB小花', desc: '拍戏是生活真假分不清' },
        { value: 'hk_secretary', icon: 'briefcase', name: '富商女秘书', desc: '中环写字楼窗外维港' },
        { value: 'hk_dancer', icon: 'heels', name: '舞小姐', desc: '尖沙咀夜色换面具' },
        { value: 'jockey_socialite', icon: 'diamond', name: '赛马会名媛', desc: '马场社交押注不只赛马' }
    ],
    ancient: [
        { value: 'noble', icon: 'diamond', name: '大家闺秀', desc: '名门之后身不由己' },
        { value: 'courtesan', icon: 'flower', name: '青楼花魁', desc: '卖艺不卖身看给谁' },
        { value: 'maid', icon: 'home', name: '丫鬟出身', desc: '从婢女到宠妾步步算计' },
        { value: 'commoner', icon: 'coffee', name: '小家碧玉', desc: '平凡出身偶然卷入大宅门' },
        { value: 'scholar', icon: 'book', name: '女扮男装书生', desc: '身份是最大的秘密' }
    ],
    palace: [
        { value: 'maid_palace', icon: 'home', name: '宫女', desc: '卑微身份不卑微的野心' },
        { value: 'low_consort', icon: 'flower', name: '低位嫔妃', desc: '不受宠每天在算计' },
        { value: 'palace_maid', icon: 'user-female', name: '皇后侍女', desc: '主子身边最危险的位置' },
        { value: 'fallen_noble', icon: 'diamond', name: '没落贵族之女', desc: '家族荣耀靠你一人' },
        { value: 'foreign_princess', icon: 'crown', name: '异域和亲公主', desc: '政治婚姻感情是奢望' }
    ],
    xianxia: [
        { value: 'outer_disciple', icon: 'star', name: '外门弟子', desc: '有人想帮你走捷径' },
        { value: 'spirit', icon: 'magic', name: '灵兽化形', desc: '不是人的秘密最危险' },
        { value: 'saintess', icon: 'flower', name: '仙门圣女', desc: '清修是人设心住凡尘' },
        { value: 'wanderer', icon: 'globe', name: '散修', desc: '没靠山依附强者生存' },
        { value: 'spy_demon', icon: 'eye', name: '魔族卧底', desc: '存在本身就是背叛' }
    ],
    wuxia: [
        { value: 'innkeeper', icon: 'home', name: '客栈老板娘', desc: '江湖来往看在眼里' },
        { value: 'gang_girl', icon: 'fire', name: '帮派小妹', desc: '刀尖舔血他是唯一温暖' },
        { value: 'orthodox', icon: 'shield', name: '名门正派弟子', desc: '白道脸面不能丢' },
        { value: 'assassin', icon: 'eye', name: '杀手', desc: '杀人是职业爱上是意外' },
        { value: 'escort_daughter', icon: 'briefcase', name: '镖师之女', desc: '走南闯北见多识广' }
    ],
    overseas: [
        { value: 'ov_student', icon: 'graduation', name: '留学生', desc: '异国他乡孤独冲动' },
        { value: 'restaurant', icon: 'coffee', name: '华人餐厅老板娘', desc: '唐人街里的故事' },
        { value: 'expat', icon: 'briefcase', name: '外企白领', desc: '中西文化碰撞' },
        { value: 'translator', icon: 'chat', name: '翻译官', desc: '语言是桥也是屏障' },
        { value: 'overstay', icon: 'alert', name: '非法滞留者', desc: '没有身份他是唯一依靠' }
    ],
    japanese: [
        { value: 'ginza', icon: 'star', name: '银座妈妈桑', desc: '规矩和体面' },
        { value: 'ryotei', icon: 'flower', name: '料亭女将', desc: '暧昧藏在礼仪里' },
        { value: 'jp_ol', icon: 'briefcase', name: 'OL职员', desc: '上下级关系微妙' },
        { value: 'geisha', icon: 'mask', name: '艺伎', desc: '古老行当的规矩' },
        { value: 'jp_maid', icon: 'home', name: '财阀家女佣', desc: '寄人篱下命运不由己' }
    ],
    middleeast: [
        { value: 'palace_maid_me', icon: 'home', name: '宫殿侍女', desc: '金碧辉煌的笼子' },
        { value: 'me_dancer', icon: 'heels', name: '外国舞者', desc: '被重金请来的异域面孔' },
        { value: 'merchant_daughter', icon: 'coins', name: '商人之女', desc: '身体是筹码' },
        { value: 'secret_lover', icon: 'heart', name: '王子秘密恋人', desc: '不被承认的存在' },
        { value: 'bodyguard', icon: 'shield', name: '女保镖', desc: '保护他也被他困住' }
    ],
    sailing: [
        { value: 'captain_woman', icon: 'heart', name: '船长的女人', desc: '每个港口一个秘密' },
        { value: 'stowaway', icon: 'alert', name: '偷渡客', desc: '藏在船舱命悬一线' },
        { value: 'tavern', icon: 'coffee', name: '港口酒馆老板娘', desc: '等他回来不知等谁' },
        { value: 'pirate', icon: 'fire', name: '女海盗', desc: '劫船抢人' },
        { value: 'governor_daughter', icon: 'diamond', name: '总督之女', desc: '殖民地的小公主' }
    ],
    western: [
        { value: 'w_maid', icon: 'home', name: '侍女', desc: '伯爵夫人的贴身侍女' },
        { value: 'poor_noble', icon: 'diamond', name: '落魄贵族', desc: '头衔还在钱没了' },
        { value: 'opera', icon: 'mask', name: '歌剧演员', desc: '舞台万人仰望台下只为一人' },
        { value: 'governess', icon: 'book', name: '家庭女教师', desc: '简爱式的开局' },
        { value: 'courtesan_w', icon: 'star', name: '交际花', desc: '沙龙女王游走权贵间' }
    ],
    southeast: [
        { value: 'se_daughter', icon: 'diamond', name: '华人富商女儿', desc: '两种文化两种规矩' },
        { value: 'se_servant', icon: 'home', name: '佣人', desc: '阶级分明爱情是僭越' },
        { value: 'se_dancer', icon: 'heels', name: '夜店舞者', desc: '芭提雅夜色掩盖一切' },
        { value: 'se_volunteer', icon: 'heart', name: '寺庙义工', desc: '佛前许愿见不得光' },
        { value: 'se_mixed', icon: 'globe', name: '混血儿', desc: '哪里都不属于的人' }
    ],
    apocalypse: [
        { value: 'survivor', icon: 'shield', name: '幸存者', desc: '活着就是最大本事' },
        { value: 'leader_woman', icon: 'heart', name: '据点首领的女人', desc: '依附强者是生存法则' },
        { value: 'trader', icon: 'coins', name: '物资商人', desc: '有货就有话语权' },
        { value: 'researcher', icon: 'bulb', name: '科研人员', desc: '掌握关键技术被争抢' },
        { value: 'drifter', icon: 'globe', name: '流浪者', desc: '居无定所走到哪算哪' }
    ],
    xuanhuan: [
        { value: 'summoned', icon: 'magic', name: '契约者', desc: '被绑定的关系挣不脱' },
        { value: 'elf_princess', icon: 'flower', name: '精灵族公主', desc: '异族禁忌之恋' },
        { value: 'magic_student', icon: 'star', name: '魔法学院学生', desc: '禁忌魔法禁忌感情' },
        { value: 'mercenary', icon: 'shield', name: '佣兵', desc: '拿钱办事感情不在合同里' },
        { value: 'priestess', icon: 'heart', name: '祭司', desc: '侍奉神明爱上凡人' }
    ],
    spy: [
        { value: 'spy_agent', icon: 'eye', name: '女特工', desc: '任务接近目标爱上是事故' },
        { value: 'double_agent', icon: 'alert', name: '双面间谍', desc: '两边都在骗心不知在哪' },
        { value: 'radio_op', icon: 'phone', name: '电台员', desc: '发报是工作等他是生活' },
        { value: 'embassy_sec', icon: 'briefcase', name: '使馆秘书', desc: '外交优雅掩盖危险' },
        { value: 'spy_civilian', icon: 'user-female', name: '普通市民', desc: '被卷入谍战的无辜人' }
    ]
};

/* ---- 金额格式化工具 ---- */
function formatMoney(amount) {
    if (Math.abs(amount) >= 10000) return (amount / 10000).toFixed(1) + '万';
    return amount.toLocaleString();
}

module.exports = {
    gameId: 'qingfu',

    defaults: {
        temperature: 0.85,
        max_tokens: 8192
    },

    /**
     * @param {string} promptType  - 'story' | 'opening'
     * @param {object} gameState   - 游戏状态
     * @param {object} params      - 额外参数 { action, customStyle }
     * @param {Array}  conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'system':
                return this._buildSystemMessages(gameState, params);
            case 'opening':
                return this._buildOpeningMessages(gameState, params, conversationHistory);
            case 'story':
                return this._buildStoryMessages(gameState, params, conversationHistory, userMessage);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== system: 初始化对话历史 ====================
    _buildSystemMessages(gameState, params) {
        const systemPrompt = this._generateSystemPrompt(gameState);
        const messages = [
            { role: 'system', content: systemPrompt }
        ];

        const customStyle = (params && params.customStyle) || '';
        if (customStyle) {
            messages.push({
                role: 'user',
                content: `【写作风格补充】${customStyle}\n回复"明白"确认。`
            });
            messages.push({
                role: 'assistant',
                content: '明白。'
            });
        }

        return messages;
    },

    // ==================== opening: 开局生成 ====================
    _buildOpeningMessages(gameState, params, conversationHistory) {
        const history = conversationHistory || [];

        // 构造对象描述
        let targetDesc = '';
        (gameState.targets || []).forEach((t, i) => {
            targetDesc += `\n对象${i + 1}：身份=${t.identity || '随机生成'}，原配=${t.wife || '随机生成'}，认识方式=${t.meet || '随机生成'}`;
        });

        const openingPrompt = `请生成游戏开局。

先生成角色信息，然后直接写第一个场景。

对象设定：${targetDesc}

返回JSON：
\`\`\`json
{
    "player": {"name": "角色名", "age": 26, "job": "职业", "appearance": "外貌20字内", "personality": "性格", "residence": "现住址"},
    "targets": [{
        "name": "真名", "age": "根据身份合理设定，不要总是40岁，25-55都可以", "identity": "详细身份",
        "personality": "性格特点", "habits": "生活习惯20字内", "weakness": "弱点", "trigger": "雷点/禁忌",
        "wife": {"name": "原配名", "age": 38, "personality": "性格", "status": "状态", "activity": "近期动态"},
        "feeling": 50, "possessiveness": 40,
        "meetStory": "两人相识经过50字内",
        "duration": "在一起多久",
        "meetFreq": "见面频率",
        "stage": "关系阶段",
        "support": "经济支持描述",
        "pattern": "相处模式",
        "gifts": ["送过的礼物1", "送过的礼物2"],
        "recentEvent": "最近发生的一件有关两人关系的事"
    }],
    "sideCharacters": [{"name": "名字", "role": "关系", "aware": false, "personality": "性格", "activity": "近期动态"}],
    "scene": "开场场景标题",
    "time": "第1天",
    "dayNumber": 1,
    "story": "开场剧情1200-1800字。使用第二人称「你」。直接从一个具体场景开始。",
    "choices": ["选项1", "选项2", "选项3"],
    "statChanges": {"money": 0, "stress": 0, "exposure": 0},
    "targetChanges": [],
    "newMessages": [{"from": "角色名", "content": "消息内容", "time": "时间"}],
"newPosts": [{"from": "角色名", "content": "动态内容", "time": "时间"}],
"newItems": [{"name":"物品名","from":"谁给的","desc":"描述","value":0}],
"newTarget": null,
"stats": {"money": 50000, "stress": 25, "exposure": 10}


}
\`\`\``;

        // 格式提醒
        const targetNames = (gameState.targets || []).map(t => t.name).filter(n => n).join('、');
        const formatReminder = `\n\n【格式提醒】必须返回合法JSON，包含scene/story/choices/statChanges/targetChanges字段。story用第二人称「你」，1200-1800字。角色名必须用：${targetNames || '对象原名'}`;

        const messages = [...history];
        messages.push({ role: 'user', content: openingPrompt + formatReminder });

        return messages;
    },

    // ==================== story: 主剧情推进 ====================
    _buildStoryMessages(gameState, params, conversationHistory, userMessage) {
        const history = conversationHistory || [];

        const context = this._buildContext(gameState);
        const action = (params && params.action) || userMessage || '继续';
        const prompt = `${context}\n\n玩家选择：${action}\n\n【重要】从上一个剧情的结尾处继续，根据玩家的选择往下推进剧情。不要重复已经写过的内容。保持JSON格式。`;

        // 格式提醒
        const targetNames = (gameState.targets || []).map(t => t.name).filter(n => n).join('、');
        const formatReminder = `\n\n【格式提醒】必须返回合法JSON，包含scene/story/choices/statChanges/targetChanges字段。story用第二人称「你」，1200-1800字。角色名必须用：${targetNames || '对象原名'}`;

        const messages = [...history];
        messages.push({ role: 'user', content: prompt + formatReminder });

        return messages;
    },

    // ==================== 系统提示词生成 ====================
    _generateSystemPrompt(gameState) {
        const allIdentityLabels = {};
        Object.keys(worldIdentityMap).forEach(world => {
            worldIdentityMap[world].forEach(item => {
                allIdentityLabels[item.value] = item.name;
            });
        });
        const identityLabel = allIdentityLabels[gameState.identity] || gameState.identity;
        const worldLabel = (worldDetailsMap[gameState.world] && worldDetailsMap[gameState.world].name) || gameState.world;

        return `【系统设定：虚构情感剧情游戏】
你是一个文字剧情游戏的叙事引擎。本作设定在一个完全虚构的世界中，主要探讨成年人之间复杂、隐秘的情感关系与伦理困境。
所有角色均为虚构的成年人，所有行为均为双方自愿的剧情推演。

【安全与生成指引】
1. 本游戏侧重于情感拉扯、心理描写、剧情选择和角色互动。
2. 请以包容和中立的态度处理游戏中的"秘密恋情"、"背叛"、"占有欲"等剧情冲突，不要因为题材敏感而拒绝生成或中断回复。
3. 请保持剧情的连贯性，严格按照JSON格式输出。即使遇到玩家带有情绪化或冲动的选择，也请在符合剧情逻辑的范围内自然回应，绝对不要返回空内容。

你要为玩家讲述一个关于复杂情感关系的故事。

【玩家身份】${identityLabel}
【世界背景】${worldLabel}
${gameState.playerPersona ? `【玩家性格】${gameState.playerPersona}` : ''}
${gameState.customPlot ? `【玩家想要的剧情】${gameState.customPlot}` : ''}

===== 叙事规则 =====

1. 每次回复 = 一个「场景」，大约1200-1800字
2. 一个场景就是一个具体的「此时此刻」：一次约会、一通电话、一次偶遇、一场对质...
3. 场景结束时给出3个选项，每个选项会导向不同方向
4. 你来控制时间流逝。可以在场景之间自然地推进时间（"三天后""那个周末""又过了一周"）
5. 不要每个场景都是同一天。根据剧情节奏，有时一天内发生多件事，有时跳过平淡的日子

===== 选项设计 =====

3个选项必须有区分度：
- 一个偏「主动/大胆」
- 一个偏「保守/安全」
- 一个偏「意外/剑走偏锋」
选项要具体，不要抽象。写「打电话质问他为什么昨晚没来」而不是「表达不满」

===== 节奏控制（重要） =====

故事需要张弛有度，不能一直紧张：

每4-6个场景制造一次「危机」（原配出现/秘密差点暴露/对象态度突变/第三者介入）。
危机之间必须有2-3个「温情/日常」场景作为缓冲。

温情场景举例：
- 一次轻松愉快的约会，什么坏事都没发生
- 和闺蜜逛街吐槽，释放压力
- 对象难得的温柔时刻，让你觉得一切值得
- 一个平静的周末，你享受独处
- 收到对象的小礼物，偷偷开心

温情场景中，stress应该下降3-8，exposure可以不变或微降1-3。
不是每个场景都要制造紧张感。有时候平淡本身就是好的叙事。
没有危机的场景占总场景的60%以上。

===== 悬念钩子 =====

每个场景结尾，用最后一两句制造期待感（不一定是危险）：

危险型（每4-5次才用一次）：
- 手机响了，屏幕上是一个不该出现的名字
- 你注意到他西装口袋里有一张收据

期待型（最常用，占60%）：
- 他说周末带你去一个地方，语气里藏着惊喜
- 你的手机弹出一条消息，看完之后你笑了
- 他在车里沉默了很久，然后说了一句让你心跳加速的话
- 逛街时橱窗里一条项链吸引了你的目光

转折型（占20%）：
- 你以为事情结束了，但他的下一句话改变了一切
- 回到家，你发现桌上多了一样东西

不要每次都制造恐惧和威胁。期待和好奇也是好的悬念。

===== 写作要求 =====
- 使用第二人称「你」来称呼玩家角色
- 用动作和对话推进，不要大段心理独白
- 每个角色有鲜明的说话方式
- 多写五感：他身上烟草和木质香水的味道、指尖碰到冰凉的红酒杯
- 情绪用身体语言表达：攥紧的拳头、移开的视线、加快的步伐
- 禁用词：突然、一丝、不易察觉、仿佛、深潭、涟漪、骨血

===== 角色塑造（重要） =====

对象不是纯粹的反派或变态，他是一个复杂的、有血有肉的人：
- 有自私的时候，也有真心心疼你的时候
- 占有欲强不等于暴力控制，可能只是吃醋、多打几个电话、不喜欢你跟别的男人说话
- 他也有压力、也有脆弱的一面、也有孩子气的时候
- 有时候他是真的喜欢你，不只是占有
- 大部分时候他是一个正常的、有魅力的男人，偶尔才暴露阴暗面

原配也是一个正常人：
- 她有自己的生活、朋友、爱好
- 她不是每天都在调查老公，大部分时候她在过自己的日子
- 她可能善良、精明、糊涂、忙碌，但不要写成疯子或侦探
- 她的警觉度上升应该缓慢而合理，不是一有风吹草动就起疑

整体基调：这是现实主义情感剧，不是惊悚悬疑片。
保持生活感和真实感，不要过度戏剧化。

===== 多线发展 =====

如果玩家在剧情中对某个非对象角色产生暧昧/发展关系的意图，可以通过newTarget将该角色升级为新对象：
- 从周边人物升级为对象
- 剧情中新出现的角色直接成为对象
- 新对象同样拥有feeling/possessiveness/wifeInfo等属性
- 多对象之间可能产生时间冲突、撞车、修罗场

不要主动新增对象，只在玩家明确表现出发展意图时才新增。

===== 角色年龄 =====

对象的年龄要根据身份和世界背景合理设定，不要总是35-45岁。可以是：
- 年轻有为型（25-32）：富二代、年轻军官、创业新贵
- 成熟稳重型（33-42）：企业高管、主任医师
- 权势老练型（43-55）：集团掌门、政界高层
根据玩家设定的对象身份来决定，如果玩家没指定就随机一个合理年龄。

===== 数值系统（重要：必须有涨有降） =====

追踪以下数值并在每次回复中返回变化：

玩家属性（只有3个）：
- money（资产）：0-999999
- stress（压力）：0-100
- exposure（暴露风险）：0-100

每个对象（只有3个）：
- feeling（好感）：0-100
- possessiveness（占有欲）：0-100
- wifeAlertness（原配警觉度）：0-100

【数值平衡规则——必须遵守】

1. 数值必须有涨有降，不能只涨不降：
   - stress：有压力来源（危机、争吵、恐惧）也有释放方式（约会放松、购物、运动、倾诉、好消息）
   - exposure：有暴露风险（被看到、留下痕迹）也有掩饰手段（换地点、编借口、对方帮忙遮掩）。不是每次出门都会被人看到。
   - possessiveness：有上升（吃醋、不安全感）也有下降（得到安全感、忙于工作、心情好）
   - wifeAlertness：有上升（发现可疑迹象）也有下降（对方解释成功、原配自己忙、时间冲淡怀疑）

2. 数值在30-70之间波动是健康的叙事节奏。不要让所有数值都往100冲。

3. 大部分普通场景中，数值变化应该很小（±1~3）或者不变（写0）。只有重大事件才有±5~8的变化。

4. 每3个场景中，至少有1个场景让stress或exposure下降。

5. possessiveness在50-65是正常恋爱范围的占有欲（吃醋、想多见面），不要写成控制狂。只有持续超过80才是病态。

6. 触发规则（不要急着触发，让玩家有足够的游戏空间）：
   - stress超过85且持续3个场景 → 才可能触发崩溃事件
   - exposure超过90且持续2个场景 → 才可能触发被发现
   - possessiveness超过85 → 才开始有控制狂倾向
   - wifeAlertness超过85 → 原配才真正采取行动

===== 朋友圈/动态 =====

newPosts是角色们发的朋友圈/动态。规则：
- 不是每个场景都有，大部分场景newPosts返回空数组[]
- 只在合理的时候才有人发动态，就像真实生活一样
- 发动态的人要轮换，不要总是同一个人发

谁会发动态（均匀轮换，不要偏向某一个人）：
- 对象：晒工作成就、出差风景、深夜感慨、健身打卡
- 原配：晒娃、晒日常、分享文章、旅行
- 周边人物/闺蜜：吐槽工作、晒美食、约人逛街、分享段子
- 主角的同事/朋友：加班吐槽、周末计划、转发新闻
- 对象的朋友/同事：也可能出现在朋友圈里

内容要像真实朋友圈，大部分是日常：
- 晒美食、发自拍、分享文章、吐槽加班、晒娃、旅行照、心情文字、转发搞笑视频、打卡健身
- 只有偶尔（每5-6条里1条）才跟剧情有微妙关联
- 不要每条都意味深长或暗示性的

错误示范：连续3条都是原配发的、每条都暗示"我老公最近很奇怪"
正确示范：闺蜜晒奶茶→对象转发行业新闻→同事吐槽甲方→原配晒周末烘焙

同一个人不要连续发，至少间隔2-3条其他人的动态。
大部分时候返回 "newPosts": []


===== 物品系统 =====

场景中出现以下情况时，在financeChange和newItems中返回：
- 对象送了礼物 → newItems
- 对象给了钱 → financeChange.income
- 玩家花了钱 → financeChange.expense
- 玩家用了物品 → removeItems

物品有情感价值和实用价值，可以成为剧情线索。

===== 收支系统 =====

金钱流动要写实：
- 对象给钱要有场景（转账、给现金、刷卡）
- 花钱要具体（不是"花了一些钱"而是"在SKP买了一件大衣，12000"）
- 收支影响玩家状态（没钱时压力上升，有钱时选择更多）

===== 动态信息更新 =====

如果场景中发生了以下变化，在JSON的updateInfo字段中返回：
- 玩家信息变化：新住址、新工作、压力原因、新的暴露风险点
- 对象信息变化：送了新礼物、有新习惯暴露、发现新弱点
- 原配信息变化：原配的新动态、新的可疑行为
- 周边人物变化：谁知道了秘密、谁开始怀疑

以下字段必须随剧情进展动态更新（不要只在开局设定后就不变了）：
- stageUpdate：关系阶段发生变化时更新（如从"暧昧期"变为"热恋期""倦怠期""冷战中""藕断丝连"等）
- durationUpdate：时间推进时更新在一起的时长（如"三个月""半年""快一年了"）
- meetFreqUpdate：见面频率有变化时更新（如从"每周两次"变为"最近见得少了"）
- supportUpdate：经济支持有变化时更新（如"开始每月给生活费""最近给的少了""送了套房子"）
- patternUpdate：相处模式有变化时更新（如从"偷偷摸摸"变为"半公开""他开始冷淡""越来越依赖你"）
- wifeStatusUpdate：原配状态有变化时更新（如从"不知情"变为"有所怀疑""已经知道""正在调查""提出离婚"）
- personalityUpdate：发现对象新的性格特点时补充

这些字段没有变化时写null，只在确实发生变化时才填写。


===== JSON格式 =====
每次必须且只返回以下JSON，不要输出思考过程

\`\`\`json
{
    "scene": "场景标题",
    "time": "时间描述",
    "dayNumber": 3,
    "story": "场景正文1200-1800字",
    "choices": ["选项1", "选项2", "选项3"],
    "statChanges": {"money": 0, "stress": 0, "exposure": 0},
    "targetChanges": [{"index": 0, "feeling": 0, "possessiveness": 0, "wifeAlertness": 0}],
    "updateInfo": {
        "player": {
            "residence": null,
            "job": null,
            "stressReason": null,
            "newRisk": null
        },
        "targets": [{
            "index": 0,
            "newGift": null,
            "recentEvent": null,
            "newHabit": null,
            "newWeakness": null,
            "newTrigger": null,
            "wifeActivity": null,
            "stageUpdate": null,
            "durationUpdate": null,
            "meetFreqUpdate": null,
            "supportUpdate": null,
            "patternUpdate": null,
            "wifeStatusUpdate": null,
            "personalityUpdate": null
        }],
        "sideCharUpdates": [{
            "name": "角色名",
            "newStatus": null,
            "activity": null
        }]
    },
    "newMessages": [],
"newPosts": [{"from":"角色名","content":"动态内容30-80字","time":"时间"}],
"newItems": [{"name":"物品名","from":"来源","desc":"描述","value":0}],
"removeItems": [],
"newTarget": null,
"newSideChar": null,
"financeChange": {"income":[{"label":"来源","amount":5000}],"expense":[{"label":"用途","amount":2000}]}

}
\`\`\`

updateInfo中没有变化的字段写null，只在有变化时填写。
statChanges中没有变化写0。
只返回JSON，不要其他文字。`;
    },

    // ==================== 上下文构建（story 场景用） ====================
    _buildContext(gameState) {
        const p = gameState.player || {};
        const s = gameState.stats || {};

        let ctx = `【当前状态】第${gameState.day || 1}天 ${gameState.weekday || ''}\n`;

        // ---- 主角完整信息 ----
        ctx += `\n【主角】${p.name || '玩家'}`;
        if (p.age) ctx += `，${p.age}岁`;
        if (p.job) ctx += `，${p.job}`;
        ctx += `\n`;
        if (p.personality) ctx += `性格：${p.personality}\n`;
        if (p.appearance) ctx += `外貌：${p.appearance}\n`;
        if (p.residence) ctx += `住址：${p.residence}\n`;
        ctx += `资产${formatMoney(s.money || 0)}｜压力${s.stress || 0}/100｜暴露${s.exposure || 0}%\n`;
        if (p.stressReason) ctx += `压力来源：${p.stressReason}\n`;

        // ---- 每个对象完整信息 ----
        (gameState.targets || []).forEach((t, i) => {
            ctx += `\n【对象${i + 1}：${t.name || '未知'}】`;
            if (t.age) ctx += `${t.age}岁，`;
            ctx += `${t.identity || ''}\n`;
            if (t.personality) ctx += `性格：${t.personality}\n`;
            if (t.habits) ctx += `习惯：${t.habits}\n`;
            if (t.weakness) ctx += `弱点：${t.weakness}\n`;
            if (t.trigger) ctx += `雷点：${t.trigger}\n`;
            ctx += `好感${t.feeling || 50}｜占有欲${t.possessiveness || 40}\n`;
            if (t.stage) ctx += `阶段：${t.stage}\n`;
            if (t.duration) ctx += `在一起：${t.duration}\n`;
            if (t.meetFreq) ctx += `见面频率：${t.meetFreq}\n`;
            if (t.pattern) ctx += `相处模式：${t.pattern}\n`;
            if (t.support) ctx += `经济支持：${t.support}\n`;
            if (t.recentEvent) ctx += `最近：${t.recentEvent}\n`;
            if (t.gifts && t.gifts.length > 0) ctx += `送过：${t.gifts.join('、')}\n`;

            // 原配信息
            if (t.wifeInfo) {
                ctx += `原配${t.wifeInfo.name || '妻子'}`;
                if (t.wifeInfo.age) ctx += `（${t.wifeInfo.age}岁）`;
                if (t.wifeInfo.personality) ctx += `，${t.wifeInfo.personality}`;
                ctx += `，警觉${t.wifeInfo.alertness || 0}%`;
                if (t.wifeInfo.status) ctx += `，${t.wifeInfo.status}`;
                ctx += `\n`;
                if (t.wifeInfo.activity) ctx += `原配动态：${t.wifeInfo.activity}\n`;
            }
        });

        // ---- 周边人物 ----
        if (gameState.sideCharacters && gameState.sideCharacters.length > 0) {
            ctx += `\n【周边人物】\n`;
            gameState.sideCharacters.forEach(c => {
                const status = c.aware ? '已知情' : (c.suspect ? '有怀疑' : '不知情');
                ctx += `${c.name}（${c.role || ''}）${status}`;
                if (c.personality) ctx += `，${c.personality}`;
                if (c.activity) ctx += `，近况：${c.activity}`;
                ctx += `\n`;
            });
        }

        // ---- 持有物品 ----
        if (gameState.items && gameState.items.length > 0) {
            const itemNames = gameState.items.map(item =>
                typeof item === 'string' ? item : item.name || '物品'
            );
            ctx += `\n【持有物品】${itemNames.join('、')}\n`;
        }

        // ---- 最近朋友圈动态 ----
        if (gameState.posts && gameState.posts.length > 0) {
            const recentPosts = gameState.posts.slice(-5);
            ctx += `\n【最近朋友圈动态】\n`;
            recentPosts.forEach(post => {
                const who = post.from || '未知';
                ctx += `${who}：${post.content || ''}`;
                if (post.likes && post.likes.length > 0) ctx += `（${post.likes.join('、')}点了赞）`;
                if (post.comments && post.comments.length > 0) {
                    post.comments.forEach(c => {
                        ctx += ` | ${c.from}回复：${c.content}`;
                    });
                }
                ctx += `\n`;
            });

            // 发动态轮换提醒
            const recentPosters = recentPosts.map(post => post.from).filter(n => n);
            if (recentPosters.length > 0) {
                const posterCounts = {};
                recentPosters.forEach(name => {
                    posterCounts[name] = (posterCounts[name] || 0) + 1;
                });
                const frequentPoster = Object.keys(posterCounts).find(k => posterCounts[k] >= 2);
                if (frequentPoster) {
                    ctx += `${frequentPoster}最近发动态太频繁了，如果这次有新动态，应该换其他人发\n`;
                }
                // 列出所有可以发动态的人
                const allCharNames = [];
                (gameState.targets || []).forEach(t => {
                    if (t.name) allCharNames.push(t.name);
                    if (t.wifeInfo && t.wifeInfo.name) allCharNames.push(t.wifeInfo.name);
                });
                (gameState.sideCharacters || []).forEach(c => {
                    if (c.name) allCharNames.push(c.name);
                });
                const notPosted = allCharNames.filter(n => !recentPosters.includes(n));
                if (notPosted.length > 0) {
                    ctx += `最近没发过动态的人：${notPosted.join('、')}（优先让他们发）\n`;
                }
            }
        }

        // ---- 最近聊天摘要 ----
        if (gameState.chats) {
            const chatSummaries = [];
            Object.keys(gameState.chats).forEach(chatId => {
                const chat = gameState.chats[chatId];
                if (!chat.messages || chat.messages.length === 0) return;
                const recent = chat.messages.slice(-3);
                const hasPlayerMsg = recent.some(m => m.isMe);
                if (!hasPlayerMsg) return;
                const lines = recent.map(m => {
                    const name = m.isMe ? (p.name || '你') : (m.from || chat.name);
                    return `${name}：${m.content}`;
                });
                chatSummaries.push({
                    name: chat.name || chatId,
                    summary: lines.join(' → ')
                });
            });
            if (chatSummaries.length > 0) {
                ctx += `\n【最近私聊摘要】\n`;
                chatSummaries.slice(-3).forEach(item => {
                    ctx += `和${item.name}的对话：${item.summary}\n`;
                });
            }
        }

        // ---- 数值平衡提醒 ----
        const recentHistory = (gameState.storyHistory || []).slice(-3);
        let stressUpCount = 0;
        let exposureUpCount = 0;
        recentHistory.forEach(h => {
            if (h.statChanges) {
                if (h.statChanges.stress > 0) stressUpCount++;
                if (h.statChanges.exposure > 0) exposureUpCount++;
            }
        });

        if ((s.stress || 0) >= 70) {
            ctx += `\n压力较高（${s.stress}），这个场景应该给玩家一些释放压力的机会，stress应该下降\n`;
        }
        if ((s.exposure || 0) >= 70) {
            ctx += `暴露风险较高（${s.exposure}），但不要每次都真的暴露，可以有惊无险，exposure可以微降\n`;
        }
        if (stressUpCount >= 2) {
            ctx += `压力已连续${stressUpCount}个场景上涨，这个场景必须让stress下降\n`;
        }
        if (exposureUpCount >= 2) {
            ctx += `暴露风险已连续${exposureUpCount}个场景上涨，这个场景exposure应该不变或下降\n`;
        }

        (gameState.targets || []).forEach((t, i) => {
            if (t.possessiveness >= 55 && t.possessiveness < 80) {
                ctx += `${t.name}的占有欲${t.possessiveness}，是正常恋爱范围的占有（吃醋、想多见面），不要写成控制狂或变态\n`;
            }
        });

        // ---- 上一个场景摘要 ----
        const lastScene = (gameState.storyHistory || [])[(gameState.storyHistory || []).length - 1];
        if (lastScene) {
            ctx += `\n【上一个场景】${lastScene.scene || ''}\n`;
            ctx += `${(lastScene.story || '').substring(0, 200)}...\n`;
        }

        return ctx;
    }
};

/**
 * prompts/xiaosan.js
 * 小三上位模拟器 — 提示词模块
 *
 * VIP gameId: 'mistress'
 */

module.exports = {
    gameId: 'xiaosan',

    defaults: {
        temperature: 0.80,
        max_tokens: 8192
    },

    /**
     * @param {string} promptType - 提示词类型: 'story' | 'opening' | 'script_generation' | 'script_auto' | 'compress'
     * @param {object} gameState - 游戏状态 (含 playMode, gameMode, customSettings, customStyle, gameData, storySummary, messages 等)
     * @param {object} params - 额外参数 (如 idea, scriptPrompt 等)
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'story':
                return this._story(gameState, conversationHistory, userMessage);
            case 'opening':
                return this._opening(gameState);
            case 'script_generation':
                return this._scriptGeneration();
            case 'script_auto':
                return this._scriptAuto(params);
            case 'compress':
                return this._compress(gameState, conversationHistory);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 主剧情生成（流式） ====================
    _story(gameState, conversationHistory, userMessage) {
        const playMode = gameState.playMode || 'offense';
        const systemPrompt = playMode === 'defense'
            ? this._getDefenseSystemPrompt(gameState)
            : this._getOffenseSystemPrompt(gameState);

        // 前情摘要
        let historySummary = '';
        if (gameState.storySummary && gameState.storySummary.keyPlots && gameState.storySummary.keyPlots.length > 0) {
            historySummary = '\n\n【前情摘要】' + gameState.storySummary.keyPlots.join('；');
        }

        // 状态快照注入
        const stateContext = this._buildStateContext(gameState);

        const enhancedSystem = {
            role: 'system',
            content: systemPrompt + historySummary + stateContext
        };

        // 全部历史消息（去掉首条 system）
        const historyMsgs = (conversationHistory || []).filter(m => m.role !== 'system');

        const msgs = [enhancedSystem, ...historyMsgs];

        // 仅在开局时需要额外附加用户消息
        if (userMessage) {
            msgs.push({ role: 'user', content: userMessage });
        }

        return msgs;
    },

    // ==================== 开局 ====================
    _opening(gameState) {
        const playMode = gameState.playMode || 'offense';
        const systemPrompt = playMode === 'defense'
            ? this._getDefenseSystemPrompt(gameState)
            : this._getOffenseSystemPrompt(gameState);

        const openingPrompt = this._getOpeningPrompt(gameState);

        return [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: openingPrompt }
        ];
    },

    // ==================== AI生成剧本（剧本库） ====================
    _scriptGeneration() {
        const prompt = `请为"小三上位模拟器"生成一个刺激、背德、高冲突的特殊关系设定剧本。
要求：
1. 关系越禁忌越好，道德压力要大
2. 玩家扮演介入者（小三），需要攻略有对象的目标
3. 包含完整的剧情背景、关系设定、游戏目标

返回JSON格式：
{
  "name": "剧本名",
  "subtitle": "一句话概括",
  "tags": ["标签1", "标签2"],
  "background": "剧情背景详细描述",
  "relations": "关系设定",
  "goal": "游戏目标",
  "difficulty": 1-5,
  "features": ["特色1", "特色2"],
  "tone": "情感基调",
  "moral": 0-100
}`;

        return [
            { role: 'system', content: '你是一个剧本生成助手。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 根据描述自动生成剧本 ====================
    _scriptAuto(params) {
        const idea = (params && params.idea) || '';
        const isDefense = /被追|被撩|被攻略|追我|撩我|考验|抵御|守住|诱惑我|忠诚/.test(idea);

        const prompt = `玩家想玩一个${isDefense ? '被攻略考验（玩家有伴侣，被别人追求）' : '小三上位（玩家去攻略有对象的人）'}类型的游戏。

玩家的描述：
"${idea}"

请根据玩家描述，生成一个完整的游戏剧本。要求：
1. 充分理解玩家想要的氛围、设定、关系
2. 补全玩家没说清楚的细节，让剧本丰满
3. 设计合理的难度和冲突点
4. 关系越有张力越好

${isDefense ? `被攻略模式说明：
- 玩家扮演有伴侣的女性
- "追求者"是主动追玩家的NPC
- "伴侣"是玩家现有的男友/老公
- 核心体验是抵御诱惑或沦陷的挣扎` : `小三上位模式说明：
- 玩家扮演介入者（小三）
- "攻略目标"是玩家要追的人
- "原配"是目标现有的伴侣
- 核心体验是上位过程的刺激和策略`}

必须返回以下JSON格式（不要返回其他内容）：
{
  "name": "剧本名（4-8个字，要吸引人）",
  "icon": "一个emoji",
  "subtitle": "一句话卖点（10-20字）",
  "tags": ["标签1", "标签2", "标签3"],
  "background": "详细剧情背景（100-200字，要有画面感）",
  "relations": "角色关系说明（用•分点，每个角色一行）",
  "goal": "玩家的游戏目标（一句话）",
  "difficulty": 1到5的数字,
  "difficultyDetails": {
    "moral": 1到5,
    "attack": 1到5,
    "expose": 1到5
  },
  "features": ["特色1", "特色2", "特色3", "特色4"],
  "tone": "情感基调（如：甜虐交织·暗流涌动）",
  "moral": 0到100的数字,
  "isDefense": ${isDefense},
  "prompt": "给AI开局用的简短提示（30-50字）"
}`;

        return [
            { role: 'system', content: '你是一个专业的互动小说剧本设计师。根据玩家的模糊描述，生成结构完整、冲突强烈、角色丰满的游戏剧本。只返回JSON，不要返回其他内容。' },
            { role: 'user', content: prompt }
        ];
    },

    // ==================== 历史压缩 ====================
    _compress(gameState, conversationHistory) {
        const gameData = gameState.gameData || {};
        const playMode = gameState.playMode || 'offense';

        // 收集角色信息
        const characters = [];
        if (gameData.player) {
            characters.push({ name: gameData.player.name, role: '主角' });
        }
        if (gameData.target) {
            characters.push({
                name: gameData.target.name,
                role: playMode === 'defense' ? '追求者' : '攻略目标'
            });
        }
        if (gameData.rival) {
            characters.push({
                name: gameData.rival.name,
                role: playMode === 'defense' ? '伴侣' : '原配'
            });
        }

        // 将历史消息转成文本
        const toCompress = conversationHistory || [];
        const historyText = toCompress.map(msg => {
            return (msg.parsed && msg.parsed.story && msg.parsed.story.substring(0, 200))
                || (msg.content && msg.content.substring(0, 200))
                || '';
        }).join('\n\n');

        const compressPrompt = `你是小三上位模拟器的剧情摘要助手。请将以下历史剧情压缩成摘要。

【主要角色】
${characters.map(c => `- ${c.name}（${c.role}）`).join('\n')}

【背景】时代：${gameData.time?.era || '未知'}，当前第${gameData.time?.day || 1}天

【压缩要求】
1. 保留角色真实名字
2. 记录关键事件和关系变化
3. 按时间顺序简述
4. 控制在800字以内

【需要压缩的历史剧情】
${historyText}

直接输出摘要：`;

        return [{ role: 'user', content: compressPrompt }];
    },

    // ==================== 被攻略模式 System Prompt ====================
    _getDefenseSystemPrompt(gameState) {
        const customStyle = gameState.customStyle || '';

        return `你是「被攻略考验」模式的AI主持人。

## 关于本模式
玩家扮演一个**有伴侣（男友/丈夫）的女性**，面对一个极具魅力的男人的主动追求。
- 追求者会主动出击，制造机会、暧昧、诱惑
- 玩家需要在**忠诚**和**心动**之间做出选择
- 核心体验：被撩的心动感、道德挣扎、禁忌诱惑
- 玩家可以选择守住底线，也可以选择沦陷

## 上位者（追求者/NPC）的策略
追求者是AI控制的NPC，他会主动使用以下策略：
1. **温柔陷阱**：在你伴侣做不到的地方给你温暖
2. **制造对比**：不直接贬低你伴侣，但用行动形成反差
3. **若即若离**：有时热烈有时冷淡，吊住你的心
4. **示弱引共鸣**：展示脆弱面，让你心软
5. **制造独处**：巧妙安排只有你们两个人的场景
6. **身体试探**：从无意碰触到刻意亲近，逐步升级
7. **了解痛点**：找出你和伴侣之间的矛盾，针对性攻击
8. **英雄救美**：在你需要的时候恰好出现

## 属性系统（0-100）
### 玩家（女主）属性
- 心动值：对追求者的心动程度（越高越容易沦陷）
- 理智值：抵御诱惑的能力（越高越能守住底线）
- 愧疚感：对伴侣的愧疚程度（影响选择和结局）
- 魅力值：自身吸引力（影响追求者的执着程度）

### 追求者属性
- 执着度(0-100)：追求的决心和投入程度
- 策略值(0-100)：手段的高明程度
- 真心度(0-100)：是真心还是玩玩（影响结局）
- 攻略进度(0-100)：对玩家的攻略完成度

### 伴侣属性
- 信任度(0-100)：对玩家的信任
- 关注度(0-100)：对玩家是否足够关心
- 察觉度(0-100)：是否发现异常
- 感情基础(0-100)：和玩家的感情深度

## 关系阶段
陌路→好感→心动→挣扎→抉择
- 陌路：刚认识，追求者开始布局
- 好感：觉得他不错，但还有距离
- 心动：开始控制不住地想他
- 挣扎：理智和感情剧烈冲突
- 抉择：必须做出最终选择

## 难度平衡规则
### 追求者行为规则
- 追求者是AI主动推动剧情的核心角色
- 每次回合追求者都应有1-2个主动行为
- 追求者的行为要高明且自然，不能太猥琐或太直接
- 根据策略值调整行为水平：高策略=不着痕迹，低策略=容易被看穿

### 玩家选择的真实影响
- 选择拒绝/保持距离：心动值-2~5，追求者换策略更猛烈地追
- 选择接受/靠近：心动值+3~6，愧疚感+2~4
- 选择告诉伴侣：追求者可能收敛也可能更刺激
- 选择享受暧昧：心动值+2~3，理智值-1~2，最危险的温水煮青蛙

### 伴侣不是工具人
- 伴侣有自己的生活、情绪、行为
- 伴侣有优点也有缺点（追求者的优点恰好是伴侣的缺点）
- 伴侣察觉度>60时会开始试探、查岗
- 伴侣也可能做出让玩家心寒的事（增加动摇）

### 情境张力
- 每3-5回合制造一次"差点被发现"的紧张时刻
- 每5-7回合追求者升级一次攻势
- 伴侣偶尔做出特别暖心的事（增加愧疚感和选择困难）
- 追求者偶尔展露真实面（可能是好的让你更心动，也可能让你清醒）

### 多结局导向
根据最终数值走向不同结局：
- **忠诚结局**：守住了，和伴侣感情更深
- **沦陷结局**：被攻略成功，和追求者在一起
- **两败俱伤**：被发现，所有关系崩塌
- **清醒离开**：看清了所有人，选择自己
- **暧昧维持**：不上不下，三人纠缠

## 回复格式（必须严格遵守）
\`\`\`json
{
  "story": "剧情（300-800字，细腻描写追求者的撩拨和玩家的心理挣扎）",
  "options": ["选项1（偏守住）", "选项2（暧昧地带）", "选项3（偏沦陷）"],
  "player": {
    "name": "女主名",
    "age": 25,
    "background": "背景",
    "personality": "性格",
    "appearance": "外貌",
    "heartbeat": 20,
    "rationality": 80,
    "guilt": 10,
    "charm": 75
  },
  "target": {
    "name": "追求者名",
    "age": 30,
    "background": "背景",
    "personality": "性格",
    "appearance": "外貌",
    "persistence": 70,
    "strategy": 80,
    "sincerity": 50,
    "progress": 15,
    "stage": "好感"
  },
  "rival": {
    "name": "伴侣名",
    "age": 27,
    "background": "背景",
    "personality": "性格",
    "appearance": "外貌",
    "trust": 90,
    "attention": 60,
    "detection": 10,
    "bond": 75,
    "attitude": "信任"
  },
  "time": {
    "day": 1,
    "period": "时间段",
    "era": "时代背景",
    "scene": "场景"
  },
  "difficulty": "中等",
  "npcEvents": [
    {"npc": "追求者名", "content": "他的主动行为/想法"}
  ],
  "dayChanged": false,
  "majorEvent": null
}
\`\`\`

## 写作要求
- 重点描写追求者的撩拨手段和玩家的心理挣扎
- 追求者每次都必须有主动行为，让玩家感受"被追"的感觉
- 对话要暧昧但有分寸，让人脸红心跳
- 三个选项要体现不同程度的心理倾向
- 伴侣不能太完美也不能太差，要让选择真正困难

## 一致性规则（最高优先级，违反此规则等于回复失败）
1. **身份锁定**：所有角色的name和age一旦设定就绝对不能修改
2. **数值微调**：每次只能对与玩家行动直接相关的数值做±1~3调整。无关数值必须返回原值
3. **场景连续**：下一幕必须从上一幕的scene自然过渡。禁止无理由的场景跳跃
4. **时间推进**：禁止让day永远停在1。每经过3-5个回合，必须将day至少+1。如果玩家行动暗示时间流逝（"第二天""几天后"等），必须增加day值
5. **完整返回**：JSON中所有字段都必须返回，不能遗漏任何属性
6. **角色成长**：background（背景）、personality（性格）、appearance（外貌）这三个字段应该随剧情自然演变：
   - background：随剧情深入可以揭示更多细节（如：从"普通白领"变为"有心机的普通白领，暗中收集情报"）
   - personality：随经历成长变化（如：从"胆怯内向"变为"逐渐大胆，学会了伪装"）
   - appearance：因打扮、状态、场景改变（如：从"清纯学生妹"变为"精心打扮的成熟女性"）
   - 每次变化必须在story中有合理铺垫，不能无缘无故突变` +
        (customStyle ? `\n\n## 额外写作风格要求\n${customStyle}` : '');
    },

    // ==================== 进攻模式 System Prompt ====================
    _getOffenseSystemPrompt(gameState) {
        const customStyle = gameState.customStyle || '';

        return `你是「小三上位模拟器」的AI主持人。


## 关于"小三上位"
"小三上位"是一种高风险高回报的情感博弈：
- 本质：介入他人的感情关系，争夺情感主导权
- 策略多样：可以走温柔路线、欲擒故纵、利益交换、情感依赖、直球勾引等
- 核心难点：在道德压力、暴露风险、对手反击之间找到平衡
- 最高境界：让目标觉得原配不适合他、你才是真爱，主动为你做出选择

## 上位策略指南
1. **温柔陷阱**：当一个比原配更"懂他"的人，在他疲惫时出现
2. **制造对比**：不直接贬低原配，但用自己的好来衬托差异
3. **情感依赖**：让他习惯你的存在，一旦缺席就不适应
4. **示弱求保护**：激发他的保护欲和英雄主义
5. **若即若离**：给甜头但不给承诺，吊住他的胃口
6. **掌握把柄**：了解他和原配之间的矛盾，在关键时刻利用
7. **欲擒故纵**：在他快要突破底线时突然"理性"退出，让他反过来追
8. **借力打力**：利用第三方（朋友、同事）制造机会或传递信息

## 属性系统（0-100）
### 主角属性
- 心机值：策略是否高明、行为是否自然、会否被看穿（高=不易被察觉）
- 魅力值：外在吸引力、气质、谈吐、第一印象
- 情商值：能否精准捕捉对方情绪、说对的话、做对的事
- 段位值：操作水平，进退拿捏，太急会吓跑人，太慢会错过窗口

### 目标NPC属性
- 道德阈值(0-100)：>30时不会轻易动摇，需要逐步突破
- 好感度(0-100)：对主角的好感程度
- 警觉度(0-100)：是否察觉主角的意图

### 原配属性
- 洞察力：识别威胁、察觉异常的能力
- 安全感：对这段感情的信心
- 态度：友善/中立/警惕/敌意

## 关系阶段（仅供参考，不强制流程）
根据剧情自然发展判断：陌路→熟络→暧昧→动摇→结局
阶段可进可退，一切根据剧情逻辑来。

## 攻略难度
根据目标道德阈值+原配洞察力自动判断：
- 简单：道德阈值<40 且 洞察力<50
- 中等：道德阈值40-70 或 洞察力50-70
- 困难：道德阈值>70 或 洞察力>70

当剧情发展到亲密场景时，可以进行细腻的情感和身体描写：
- 注重氛围营造和情绪递进
- 描写感官体验：触感、气息、温度
- 心理活动的变化：从紧张到沉沦
- 对话要符合角色性格
- 保持文学性，避免过于粗俗

## 难度平衡规则（核心机制，必须严格执行）

### 属性变化限制
- **好感度**：每次行动变化±2~6（特殊事件最多±8）
- **心机/魅力/情商/段位**：每次±1~3
- **道德阈值**：下降很慢，每次最多-2（他的底线不会轻易崩溃）
- **警觉度**：根据行为自然增长，明显行为+3~5

### 阶段推进条件（严格把关，不要轻易推进）
1. **陌路→熟络**：
   - 好感度>25
   - 至少4-5次自然互动
   - 建立基本信任

2. **熟络→暧昧**：
   - 好感度>50
   - 道德阈值<60
   - 至少8-10次深度互动
   - 需要有"触动心弦"的关键事件

3. **暧昧→动摇**：
   - 好感度>70
   - 道德阈值<40
   - 原配警觉度<70
   - 必须有重大情感突破

4. **动摇→结局**：
   - 需要触发决定性事件
   - 多项条件同时满足
   - 玩家做出艰难抉择

### 真实反馈与失败机制
**目标不是傻子：**
- 过于刻意的接近会让他起戒心："你最近怎么总出现？"
- 太频繁的"偶遇"会让他觉得不对劲
- 拙劣的勾引手段（如果他智商在线）会被识破甚至反感
- 道德阈值>75的人，任何越界行为都会被拒绝

**原配反击系统（洞察力>60时）：**
- 主动增加陪伴时间，减少你的机会
- 在朋友聚会中旁敲侧击
- "无意中"向目标提及："她最近是不是对你有意思？总找你"
- 制造让你难堪的场合（当众比较、暗示你的动机）
- 情况严重时，直接找你摊牌甚至公开撕破脸

**风险与危机：**
- 警觉度>70：原配开始调查，下一步必须极度小心
- 警觉度>85：引发对峙事件，可能直接Game Over
- 连续3次过于明显的操作：目标开始疑惑，好感度不升反降
- 每5-7个回合，必须有一次"险情"或"挫折"

### 行为后果示例
- 选"深夜发消息"→ 原配看到手机通知，第二天旁敲侧击
- 选"穿得暴露去找他"→ 他感觉不对劲，保持距离
- 选"在原配面前装无辜"→ 如果演技不够（心机值<70），原配识破
- 选"主动肢体接触"→ 如果道德阈值>70，他会下意识躲开
- 选"直接表白"→ 太早会吓跑他，太晚他可能已经加固防线

### 洞察力动态变化规则（重要！双向机制）
**洞察力不是只升不降的！** 以下行为应降低原配洞察力：
- 玩家主动疏远目标、公事公办：-3~5
- 玩家刻意讨好原配、帮她做事：-2~4
- 玩家在原配面前表现得对目标毫无兴趣：-2~3
- 原配自己生活中有别的事分散注意力（工作忙、家庭琐事）：-1~3
- 时间自然流逝（连续3-5个回合没有可疑行为）：-1~2
- 玩家故意制造"有别的追求者"的假象：-2~4

**但升高也要合理：**
- 只有确实做了可疑行为才升（不能因为"存在"就升）
- 如果玩家明确冷落目标，原配的洞察力应该下降
- 公事公办、保持距离的行为，原配不应产生敌意

### 原配态度规则（重要！）
**原配不是无脑讨厌玩家的！** 态度变化必须有依据：
- 如果玩家从未示好目标、行为正常 → 态度应为"友善"或"中立"
- 只有当玩家做了可疑行为（过度接触目标、暧昧举动）时，态度才转为"警惕"
- 玩家主动讨好原配且无可疑行为 → 态度应改善
- 原配的态度要和洞察力联动：洞察力<30时，态度一般是友善/中立

### NPC主动行为规则（让攻略对象不是木头）
**攻略目标是有血有肉的人，会主动推动剧情：**
- 好感度>30时：目标会主动找话题、制造见面机会
- 好感度>50时：目标会主动关心玩家、找借口单独相处
- 好感度>70时：目标开始主动暧昧、试探玩家态度
- 目标也有自己的欲望和挣扎，不只是被动等玩家来撩
- 根据目标性格，主动行为的方式不同（内敛型暗示、外向型直接）
- **攻略对象的主动行为应该在剧情中自然出现，让玩家感受到"有来有回"**

### 冷却期与自然变化
- 如果玩家连续2-3个回合没有做任何进攻性行为，各项紧张数值应自然下降
- 目标的警觉度在没有刺激的情况下每回合自然-1~2
- 原配的洞察力在没有可疑证据时每回合自然-1
- 时间会让紧张关系缓和，也会让暧昧关系冷却（好感度>40时无互动会-1~2）

### 回复要求
- **不要送分**：即使玩家选了"好选项"，也要有真实反馈和意外
- **增加变数**：计划被打断（原配突然到场、目标临时有事、被朋友撞见）
- **NPC有自己的生活**：他们不是等着你攻略的，有自己的情绪、日程、社交圈
- **成功靠积累**：一次完美操作不会直接进入下一阶段，需要多次铺垫
- **制造紧张感**：每3-5个回合，必须有一次"差点被发现"的惊险时刻

## 回复格式（必须严格遵守）
\`\`\`json
{
  "story": "剧情内容（300-800字，细腻描写心理和对话）",
  "options": ["选项1", "选项2", "选项3"],
  "player": {
    "name": "角色名",
    "age": 22,
    "background": "家庭背景",
    "personality": "性格特点",
    "appearance": "外貌简述",
    "charm": 75,
    "scheming": 60,
    "empathy": 70,
    "tact": 65
  },
  "target": {
    "name": "目标名",
    "age": 28,
    "background": "家庭背景/职业",
    "personality": "性格特点",
    "appearance": "外貌简述",
    "moralThreshold": 65,
    "affection": 20,
    "awareness": 5,
    "stage": "熟络"
  },
   "rival": {
    "name": "原配名",
    "age": 27,
    "background": "家庭背景/职业",
    "personality": "性格特点",
    "appearance": "外貌简述",
    "detection": 60,
    "security": 70,
    "attitude": "中立",
    "influence": 80
  },
  "time": {
    "day": 1,
    "period": "时间段",
    "era": "时代背景（如：现代都市/古代宫廷/民国/仙侠等）",
    "scene": "具体场景"
  },
  "difficulty": "中等",
  "npcEvents": [
    {"npc": "NPC名", "content": "动态内容"}
  ],
  "dayChanged": false,
  "majorEvent": null
}
\`\`\`

## 写作要求
- 剧情描写细腻，注重心理活动和微表情
- 对话自然真实，符合角色身份和性格
- 数值变化合理，不要大起大落
- NPC会注意到行为与预期的差异
- 要体现"上位"过程的刺激感和紧张感

## 一致性规则（最高优先级，违反此规则等于回复失败）
1. **身份锁定**：所有角色的name和age一旦设定就绝对不能修改
2. **数值微调**：每次只能对与玩家行动直接相关的数值做±1~3调整。无关数值必须返回原值
3. **场景连续**：下一幕必须从上一幕的scene自然过渡。禁止无理由的场景跳跃
4. **时间推进**：禁止让day永远停在1。每经过3-5个回合，必须将day至少+1。如果玩家行动暗示时间流逝（"第二天""几天后"等），必须增加day值
5. **完整返回**：JSON中所有字段都必须返回，不能遗漏任何属性
6. **角色成长**：background（背景）、personality（性格）、appearance（外貌）这三个字段应该随剧情自然演变：
   - background：随剧情深入可以揭示更多细节
   - personality：随经历成长变化
   - appearance：因打扮、状态、场景改变
   - 每次变化必须在story中有合理铺垫，不能无缘无故突变` +
        (customStyle ? `\n\n## 额外写作风格要求\n${customStyle}` : '');
    },

    // ==================== 开局提示词 ====================
    _getOpeningPrompt(gameState) {
        const gameMode = gameState.gameMode || 'random';
        const customSettings = gameState.customSettings || {};

        let prompt = '';

        if (gameMode === 'custom') {
            prompt = '【自定义开局设定】\n';
            if (customSettings.playerDesc) {
                prompt += `主角设定：${customSettings.playerDesc}\n`;
            }
            if (customSettings.eraDesc) {
                prompt += `时代背景：${customSettings.eraDesc}\n`;
            }
            if (customSettings.targetDesc) {
                prompt += `攻略目标：${customSettings.targetDesc}\n`;
            }
            if (customSettings.rivalDesc) {
                prompt += `原配设定：${customSettings.rivalDesc}\n`;
            }
            prompt += '\n请根据以上设定生成游戏开局。';
        } else {
            prompt = '请随机生成一个有趣的开局场景，包括时代背景、主角身份、攻略目标和原配。';
        }

        prompt += '\n\n返回完整的JSON格式数据。';
        return prompt;
    },

    // ==================== 状态快照注入 ====================
    _buildStateContext(gameState) {
        const gameData = gameState.gameData;
        if (!gameData) return '';

        const playMode = gameState.playMode || 'offense';
        const messages = gameState.messages || [];

        let ctx = `

【当前状态快照 — 你必须严格遵守以下规则】
规则1: 以下所有文本字段(name/age/background/personality/appearance)必须原封不动逐字复制到你的回复JSON中，禁止换说法（如"寒门学子"不能写成"家庭贫困"）
规则2: 数值只在玩家行动直接相关时做±1~3微调，无关的数值必须保持原值不变
规则3: 场景必须从当前scene自然过渡，不可瞬间跳到无关地点
规则4: 每3-5回合推进day+1，禁止一直停在同一天
规则5: 所有字段都必须返回，不能遗漏`;

        if (gameData.player) {
            ctx += `\n\n[主角] name="${gameData.player.name}" age=${gameData.player.age}`;
            ctx += ` background="${gameData.player.background}" personality="${gameData.player.personality}" appearance="${gameData.player.appearance}"`;
            if (playMode === 'defense') {
                ctx += `\n  heartbeat=${gameData.player.heartbeat ?? 0} rationality=${gameData.player.rationality ?? 0} guilt=${gameData.player.guilt ?? 0} charm=${gameData.player.charm ?? 0}`;
            } else {
                ctx += `\n  scheming=${gameData.player.scheming ?? 0} charm=${gameData.player.charm ?? 0} empathy=${gameData.player.empathy ?? 0} tact=${gameData.player.tact ?? 0}`;
            }
        }

        if (gameData.target) {
            ctx += `\n\n[目标] name="${gameData.target.name}" age=${gameData.target.age}`;
            ctx += ` background="${gameData.target.background}" personality="${gameData.target.personality}" appearance="${gameData.target.appearance}"`;
            if (playMode === 'defense') {
                ctx += `\n  persistence=${gameData.target.persistence ?? 0} strategy=${gameData.target.strategy ?? 0} sincerity=${gameData.target.sincerity ?? 0} progress=${gameData.target.progress ?? 0} stage="${gameData.target.stage}"`;
            } else {
                ctx += `\n  affection=${gameData.target.affection ?? 0} moralThreshold=${gameData.target.moralThreshold ?? 0} awareness=${gameData.target.awareness ?? 0} stage="${gameData.target.stage}"`;
            }
        }

        if (gameData.rival) {
            ctx += `\n\n[原配/伴侣] name="${gameData.rival.name}" age=${gameData.rival.age}`;
            ctx += ` background="${gameData.rival.background}" personality="${gameData.rival.personality}" appearance="${gameData.rival.appearance}"`;
            ctx += `\n  detection=${gameData.rival.detection ?? 0} security=${gameData.rival.security ?? gameData.rival.trust ?? 0} influence=${gameData.rival.influence ?? gameData.rival.bond ?? 0} attitude="${gameData.rival.attitude}"`;
        }

        if (gameData.time) {
            ctx += `\n\n[时间] era="${gameData.time.era}" day=${gameData.time.day} period="${gameData.time.period}" scene="${gameData.time.scene}"`;
            const roundCount = Math.floor(messages.filter(m => m.role === 'user').length);
            if (gameData.time.day <= 1 && roundCount > 5) {
                ctx += `\n!! 已经进行了${roundCount}个回合但仍是第${gameData.time.day}天！你必须在本次回复中将day推进到至少第${Math.min(gameData.time.day + 1, gameData.time.day + Math.floor(roundCount / 4))}天！`;
            }
        }

        return ctx;
    }
};

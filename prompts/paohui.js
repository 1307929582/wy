/**
 * prompts/paohui.js
 * 穿书游戏（配角求生指南） — 提示词模块
 */

module.exports = {
    gameId: 'paohui',

    defaults: {
        temperature: 0.75,
        max_tokens: 8192
    },

    /**
     * @param {string} promptType - 提示词类型: 'system' | 'opening' | 'story' | 'ending'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数 { action, customStyle, novelType, playerPersona, customPlot, customRole }
     * @param {Array} conversationHistory - 对话历史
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
            case 'ending':
                return this._buildEndingMessages(gameState, conversationHistory);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== system: 初始化对话历史 ====================
    // 返回初始 conversationHistory 数组（含 system 消息 + 可选的自定义风格确认）
    _buildSystemMessages(gameState, params) {
        const systemPrompt = this._generateSystemPrompt(gameState);
        const messages = [
            { role: 'system', content: systemPrompt }
        ];

        const customStyle = (params && params.customStyle) || '';
        if (customStyle) {
            messages.push({
                role: 'user',
                content: `【写作风格要求】请在所有输出中遵循：\n${customStyle}\n\n回复"明白"确认。`
            });
            messages.push({
                role: 'assistant',
                content: '明白，我会严格遵循上述写作风格。'
            });
        }

        return messages;
    },

    // ==================== opening: 开局生成 ====================
    // 返回完整 messages 数组（system + 可能的风格确认 + opening user message）
    _buildOpeningMessages(gameState, params, conversationHistory) {
        const detailedSettings = this._generateDetailedSettings(gameState, params);

        const openingPrompt = `${detailedSettings}

请生成游戏开局，返回JSON格式：
\`\`\`json
{
    "novel": {
        "title": "书名",
        "type": "类型",
        "heroine": "女主名字和身份",
        "hero": "男主名字和身份"
    },
    "character": {
        "name": "穿越后的名字",
        "age": "年龄",
        "appearance": "容貌描述（20字内）",
        "identity": "身份",
        "background": "出身背景",
        "originalPersonality": "原主性格（如：懦弱自卑）",
        "lifeHistory": "人生历程简述",
        "originalEnding": "原书中的结局"
    },
    "chapter": {
        "number": 1,
        "title": "章节名"
    },
    "knownPlots": [
        {"chapter": "约第X章", "event": "事件描述", "locked": false}
    ],
    "coreNpcs": [
        {"name": "名字", "role": "身份", "relation": "与主角关系", "attitude": "neutral", "fate": "原书命运"}
    ],
    "story": "开局剧情（300-500字，描写穿越醒来的场景）",
    "choices": ["选项1", "选项2"]
}
\`\`\``;

        // 基于已有的 conversationHistory（含 system + 可能的风格确认）
        // 追加 opening user message
        const messages = [
            ...(conversationHistory || []),
            { role: 'user', content: openingPrompt }
        ];

        return messages;
    },

    // ==================== story: 主剧情交互 ====================
    // callAI 的消息构建逻辑：system(+smartSummary) + 全部历史 + user(+formatReminder)
    _buildStoryMessages(gameState, params, conversationHistory, userMessage) {
        if (!conversationHistory || conversationHistory.length === 0) {
            return [{ role: 'user', content: userMessage }];
        }

        const systemMsg = conversationHistory[0];
        const smartSummary = this._buildSmartSummary(gameState);
        const systemWithSummary = {
            role: 'system',
            content: systemMsg.content + smartSummary
        };

        // 全部历史消息（去掉 system）
        const historyMsgs = conversationHistory.slice(1);

        // NPC 名单（用于格式提醒）
        const npcNames = [
            ...((gameState.coreNpcs || []).map(n => n.name)),
            ...((gameState.otherNpcs || []).filter(n => !n.hasLeft).map(n => n.name))
        ].filter(Boolean).join('、');

        const formatReminder = `

【⚠️格式提醒 - 每次必须遵守】
1. 必须返回合法JSON
2. 必须包含 story、choices、favor 三个字段
3. favor必填！格式：[{"name":"角色原名","change":数值}]，name只能是：${npcNames || '在场角色原名'}
4. story写500-800字，动作驱动，有对话有细节
5. choices提供2-4个选项
6. 有新角色出场用 newNpc，有角色离开用 leftScene
7. 换章时加 chapter 字段（数字）`;

        const messages = [
            systemWithSummary,
            ...historyMsgs,
            { role: 'user', content: userMessage + formatReminder }
        ];

        return messages;
    },

    // ==================== ending: 触发结局 ====================
    _buildEndingMessages(gameState, conversationHistory) {
        const endingPrompt = `玩家选择触发结局。

请根据目前的剧情发展、与各NPC的关系，生成一个合理的最终结局。

判断依据：
- 是否成功改变了原书中的悲惨命运
- 与重要角色的关系如何
- 之前做出的关键选择

返回JSON：
\`\`\`json
{
    "endingType": "good/bad/love/open",
    "endingTitle": "结局标题（如：凤凰涅槃、命运轮回、执手白头等）",
    "story": "结局剧情（500-800字，要有仪式感）",
    "epilogue": "一年后/多年后的后日谈（100-200字）",
    "finalWords": "一句话总结这个结局"
}
\`\`\``;

        // ending 走正常 story 流程（system+summary + history + ending prompt）
        return this._buildStoryMessages(gameState, {}, conversationHistory, endingPrompt);
    },

    // ==================== 核心 system prompt 生成器 ====================
    _generateSystemPrompt(gameState) {
        const difficultyConfig = {
            'easy': '简单：好感+10~+20/-5~-10，NPC宽容',
            'normal': '普通：好感+5~+15/-10~-15，正常反应',
            'hard': '困难：好感+3~+10/-15~-25，NPC记仇',
            'hell': '地狱：好感+1~+5/-20~-30，极难攻略'
        };

        const identityText = {
            'female': '女性角色（女配）',
            'male': '男性角色（男配）',
            'custom': '自定义性别'
        };

        const romanceText = {
            'male': '攻略男性角色',
            'female': '攻略女性角色',
            'both': '修罗场，多角色都可攻略',
            'career': '事业线为主，感情为辅',
            'custom': '感情线自定义'
        };

        const novelGenreText = {
            'female': '女频言情（女主被宠爱，男主深情）',
            'male': '男频爽文（大男主收后宫，升级打怪）',
            'bl': '耽美（男男CP，主角攻×主角受）',
            'gl': '百合（女女CP）',
            'nvzun': '女尊（一女多男，女性地位高）',
            'custom': gameState.customNovelGenre || '自定义'
        };

        const writingStyleRules = `
【⭐写作风格要求 - 必须严格遵守】
一、字数要求
- 每次回复story字段不少于500字（关键剧情800字+）
- 剧情描写要细腻，不要一笔带过

二、动作驱动
- 用具体动作推进剧情，不用抽象描写
- 情绪用动作、停顿、语气表达，不直接写"他很开心/伤心"
- 对话要配合动作，不能悬空

三、五感细节
- 多写看到、听到、闻到、触到的具体感受
- 用环境细节烘托氛围

四、禁用词汇（严禁使用）
❌ 禁止：突然、一丝、不易察觉、仿佛、像...一样、深潭、虔诚、灭顶、骨血、四肢百骸

五、正确示范
❌ 错误："她心里突然涌起一丝不易察觉的悲伤，仿佛坠入深潭"
✅ 正确："她低下头，手指攥紧袖口的布料，指节泛白。半晌，她抬手理了理鬓角的碎发，声音轻得像在自言自语：'没什么。'"
`;

        return `你是穿书游戏主持人。玩家穿越成配角，知道原书剧情。

【原书类型】${novelGenreText[gameState.novelGenre] || '言情小说'}
【玩家身份】${identityText[gameState.identity] || '女性角色（女配）'}
【感情线】${romanceText[gameState.romancePreference] || '自然发展'}
【难度】${difficultyConfig[gameState.difficulty] || '普通：好感+5~+15/-10~-15，正常反应'}

${writingStyleRules}

【核心规则】
1. 每个NPC必须有独特鲜明的性格（禁欲/腹黑/病娇/傲娇等），严格按性格说话行动
2. 玩家是现代人灵魂，用符合世界观的方式说话，禁止穿帮词汇（OK/手机等）
3. NPC会主动行动（邀约、试探、使绊子、偶遇等），融入剧情自然描写
4. 好感>60时可出现暧昧/亲密场景，描写直白
5. 根据原书类型和感情线偏好安排可攻略角色

【JSON格式】
\`\`\`json
{
  "story": "剧情500-800字，每2-3句换段，场景细腻，对话丰富",
  "choices": ["行动1", "行动2", "行动3"],
  "favor": [{"name": "在场角色名", "change": 数值如+10或-5}],
  "chapter": null,
  "newNpc": null,
  "leftScene": ["已离开场景的角色名"]
}
\`\`\`

字段说明：
- favor：⭐必填！每次必须给出在场所有角色的好感变化，即使是0也要写。change范围参考难度设定
- chapter：换章时填数字，否则null
- newNpc：新角色出现时填 {"name":"", "role":"", "personality":"", "attitude":"neutral"}
- leftScene：本段剧情中离开/被打发走的角色名数组，重要！

只返回JSON，不需要的字段不返回。`;
    },

    // ==================== 开局详细设定生成器 ====================
    _generateDetailedSettings(gameState, params) {
        const novelType = (params && params.novelType) || gameState.novelType || '随机';
        const playerPersona = (params && params.playerPersona) || gameState.playerPersona || '普通读者';
        const customPlot = (params && params.customPlot) || gameState.customPlot || '';
        const customRole = (params && params.customRole) || gameState.customRole || '';

        // 配角类型描述
        const roleTypeLabels = {
            'cannon_fodder': '炮灰型（存在感低，被利用后惨死）',
            'villain': '恶毒型（一直针对主角，最后被反杀打脸）',
            'white_moonlight': '白月光型（已经死了/失踪，活在别人回忆里）',
            'tool_person': '工具人型（专门给主角送助攻的）',
            'substitute': '替身型（被当成别人的影子）',
            'fake_rich': '假千金/假少爷（身份是假的，迟早被揭穿）',
            'mini_boss': '炮灰反派（给主角练级的小boss）',
            'random': '随机类型'
        };

        let roleDescription = '';
        const roleTypes = gameState.roleTypes || ['random'];
        if (roleTypes.includes('random')) {
            roleDescription = '随机配角类型，请自由发挥';
        } else {
            const selectedRoles = roleTypes
                .filter(r => r !== 'custom')
                .map(r => roleTypeLabels[r] || r);
            if (customRole) {
                selectedRoles.push(`自定义：${customRole}`);
            }
            roleDescription = selectedRoles.join(' + ');
        }

        // 身份描述
        const identityDesc = {
            'female': '女性配角',
            'male': '男性配角',
            'random': '随机性别配角'
        };

        // 感情线描述
        const romanceDesc = {
            'male': '主要安排男性可攻略角色',
            'female': '主要安排女性可攻略角色',
            'both': '安排多个不同性别的可攻略角色，制造修罗场',
            'career': '重点放在事业发展、权谋斗争，感情为辅',
            'random': '自然发展'
        };

        // 原书类型说明
        let originalNovelType = '';
        switch (gameState.novelGenre) {
            case 'bl':
                originalNovelType = `
【⭐原书类型：耽美小说】
- 原书是耽美/BL小说，主角是两个男性
- 返回JSON时，请用 "gong" 和 "shou" 字段代替 "heroine" 和 "hero"
- 或者在 heroine/hero 的描述里明确标注谁是攻、谁是受
- 配角的感情线也要符合耽美设定`;
                break;

            case 'gl':
                originalNovelType = `
【⭐原书类型：百合小说】
- 原书是百合/GL小说，主角是两个女性
- 用"主角A"和"主角B"或直接用名字
- 配角的感情线也要符合百合设定`;
                break;

            case 'male':
                originalNovelType = `
【⭐原书类型：男频爽文】
- 原书是男频大男主文
- hero字段写男主，heroine字段写主要女配/后宫
- 重点描写升级打怪、权谋争斗`;
                break;

            case 'nvzun':
                originalNovelType = `
【⭐原书类型：女尊小说】
- 女尊世界观，女性地位高于男性
- heroine字段写女主，hero字段写男侍/男宠
- 一女多男设定`;
                break;

            default:
                originalNovelType = `
【原书类型：言情小说】
- 原书是传统言情，有男主女主`;
        }

        let customRequirements = '';
        if (customPlot.trim()) {
            customRequirements = `
【⭐玩家定制需求 - 必须满足】
${customPlot}

请根据以上需求调整：
- NPC性格要符合玩家想要的类型
- 剧情走向要符合玩家期望
- 世界观设定要配合玩家需求
`;
        }

        return `【本局设定】
小说类型：${novelType}
玩家身份：${identityDesc[gameState.identity] || '女性配角'}
${originalNovelType}
配角类型：${roleDescription}
感情线：${romanceDesc[gameState.romancePreference] || '自然发展'}
穿越者性格：${playerPersona}
${customRequirements}

【配角类型说明】
- 炮灰型：原书中存在感低，随时可能被牺牲，结局惨淡
- 恶毒型：曾经欺负过主角，主角对你印象极差，原书中被反杀打脸
- 白月光型：可能已经"死了"或"失踪"，活在某人回忆里
- 工具人型：命运就是给主角送助攻、送资源、送剧情
- 替身型：被某人当成另一个人的影子对待
- 假千金/假少爷：身份是假的，真正的那位迟早回来
- 炮灰反派：给主角练级打怪的小boss

【要求】
1. NPC必须有personality(性格)、surfaceFavor(表面好感)、realFavor(真实好感)
2. 部分NPC可设置isFake:true表示表里不一
3. 必须有timeline时间线
4. 必须有pendingEvents待触发事件(至少3个)
5. 剧情篇幅800-1500字，内容饱满
6. 根据玩家选择的身份和感情线安排合适的可攻略角色
7. ⭐【写作风格】禁用"突然/仿佛/一丝/深潭/骨血"等词，用动作表达情绪，对话配合动作
${customPlot.trim() ? '8. ⭐最重要：必须满足玩家的定制需求！' : ''}

返回JSON：
\`\`\`json
{
  "novel": {...},
  "character": {...},
  "timeline": {...},
  "coreNpcs": [...],
  "knownPlots": [...],
  "pendingEvents": [...],
  "foreshadowing": [...],
  "story": "开局剧情800-1500字",
  "choices": ["行动1", "行动2", "行动3"]
}
\`\`\``;
    },

    // ==================== 智能摘要构建器 ====================
    _buildSmartSummary(gameState) {
        if (!gameState.storyEvents || gameState.storyEvents.length === 0) {
            return '';
        }

        let summary = `\n【剧情档案】\n`;

        // 最近10个事件
        const recentEvents = gameState.storyEvents.slice(-10);

        // 按天分组
        const byDay = {};
        recentEvents.forEach(e => {
            if (!byDay[e.day]) byDay[e.day] = [];
            byDay[e.day].push(e);
        });

        Object.keys(byDay).sort((a, b) => a - b).forEach(day => {
            const events = byDay[day];
            const points = events.map(e => e.keyPoint).filter(p => p).join('；');
            if (points) {
                summary += `第${day}天：${points}\n`;
            }
        });

        // 角色状态
        const allNpcs = [...(gameState.coreNpcs || []), ...(gameState.otherNpcs || [])];
        if (allNpcs.length > 0) {
            summary += `\n【角色当前状态】\n`;
            allNpcs.forEach(npc => {
                const favor = npc.favor || 0;
                const status = npc.hasLeft ? '已离场' : '在场';
                summary += `- ${npc.name}(${npc.role})：好感${favor}，${status}\n`;
            });
        }

        // 关键提醒
        const leftNpcs = allNpcs.filter(n => n.hasLeft).map(n => n.name);
        if (leftNpcs.length > 0) {
            summary += `\n已离场角色不要再出现：${leftNpcs.join('、')}\n`;
        }

        return summary;
    },

    // ==================== 完整上下文构建器 ====================
    _buildFullContext(gameState) {
        let context = '';

        const t = gameState.timeline || { day: 1, period: '清晨', daysUntilCrisis: 30 };
        context += `【时间】第${t.day}天 ${t.period}，距离危机还有${t.daysUntilCrisis}天\n\n`;

        const c = gameState.character || {};
        if (c.name) {
            context += `【主角】${c.name}，${c.identity}`;
            if (c.playerPersonality) context += `，性格：${c.playerPersonality}`;
            context += `\n\n`;
        }

        const allNpcs = [...(gameState.coreNpcs || []), ...(gameState.otherNpcs || [])];
        if (allNpcs.length > 0) {
            context += `【NPC状态 - 请根据本次互动给出每个在场角色的好感变化】\n`;
            allNpcs.forEach(npc => {
                if (npc.hasLeft) return;
                const favor = npc.favor !== undefined ? npc.favor : 0;
                context += `- ${npc.name}(${npc.role})：${npc.personality || ''}，当前好感${favor}\n`;
            });
            context += `\n`;
        }

        if (gameState.keyDecisions && gameState.keyDecisions.length > 0) {
            context += `【关键决定】\n`;
            gameState.keyDecisions.slice(-3).forEach(d => {
                context += `- 第${d.day}天：${d.event}\n`;
            });
            context += `\n`;
        }

        const unresolvedF = (gameState.foreshadowing || []).filter(f => !f.resolved);
        if (unresolvedF.length > 0) {
            context += `【伏笔待回收】\n`;
            unresolvedF.forEach(f => {
                context += `- ${f.hint}\n`;
            });
            context += `\n`;
        }

        return context;
    },

    // ==================== 角色性格提醒构建器 ====================
    _buildCharacterReminder(gameState) {
        let reminder = `【角色性格提醒】\n`;

        // 主角
        const c = gameState.character || {};
        if (c.name) {
            reminder += `主角${c.name}：${c.playerPersonality || '普通人'}，身份是${c.identity || '未知'}\n`;
        }

        // NPC性格
        if (gameState.coreNpcs && gameState.coreNpcs.length > 0) {
            reminder += `\n【NPC性格-必须遵守】\n`;
            gameState.coreNpcs.forEach(npc => {
                reminder += `${npc.name}（${npc.role}）：${npc.personality || '性格未设定'}，态度${npc.attitude}\n`;
            });
        }

        reminder += `\n⚠️ 所有角色言行必须符合上述性格！`;
        return reminder;
    }
};

/**
 * prompts/tongfang.js
 * 通房丫鬟模拟器 — 提示词模块
 */

module.exports = {
    gameId: 'tongfang',

    defaults: {
        temperature: 0.85,
        max_tokens: 4096
    },

    /**
     * @param {string} promptType - 提示词类型: 'story' | 'compress'
     * @param {object} gameState - 游戏状态
     * @param {object} params - 额外参数
     * @param {Array} conversationHistory - 对话历史
     * @param {string} userMessage - 用户消息
     * @returns {Array} messages 数组
     */
    buildMessages(promptType, gameState, params, conversationHistory, userMessage) {
        switch (promptType) {
            case 'story':
                return this._story(gameState, params, conversationHistory, userMessage);
            case 'compress':
                return this._compress(gameState, params);
            default:
                throw new Error(`未知的 prompt_type: ${promptType}`);
        }
    },

    // ==================== 主剧情（流式对话） ====================
    _story(gameState, params, conversationHistory, userMessage) {
        const systemPrompt = this._generateSystemPrompt(gameState);

        // 用新的 system prompt 替换历史中的第一条 system
        const historyMsgs = (conversationHistory || []).filter(m => m.role !== 'system');

        const messages = [
            { role: 'system', content: systemPrompt },
            ...historyMsgs
        ];

        if (userMessage) {
            // 检查是否已在历史末尾
            const lastMsg = historyMsgs[historyMsgs.length - 1];
            const alreadyInHistory = lastMsg && lastMsg.role === 'user' && lastMsg.content === userMessage;
            if (!alreadyInHistory) {
                messages.push({ role: 'user', content: userMessage });
            }
        }

        return messages;
    },

    // ==================== 压缩对话历史 ====================
    _compress(gameState, params) {
        const compressText = params.compressText || '';
        const DEAD_RE = /死|亡|殁|殉|过世|去世|身故|不在了|已故|处死|赐死|发卖|离府|出家/;

        const deadNames = (gameState.npcs || [])
            .filter(n => DEAD_RE.test(n.status || '') || n.isDead === true)
            .map(n => n.name);

        const removedNames = gameState.removedNpcs || [];

        const aliveNpcs = (gameState.npcs || [])
            .filter(n => !DEAD_RE.test(n.status || '') && n.isDead !== true)
            .map(n => n.name + '(' + n.role + ')')
            .join('、');

        return [
            {
                role: 'system',
                content: `你是剧情摘要助手。请将以下游戏对话历史压缩成1500字以内的详细摘要。

【必须保留】
1. 所有重要剧情事件和转折
2. 关键NPC互动和关系变化
3. 数值变化（好感、嫉妒、威望等）
4. 秘密和传闻
5. NPC之间的关系（谁是谁的妻子/母亲等）
6. 怀孕、生子、晋升等重大事件
7. 玩家做过的关键选择

【必须删除】
以下人物已死亡或离府，摘要中只需提一句"某某已死/离府"，不要保留他们的对话、行动、任何活跃描写：
${deadNames.join('、') || '无'}
${removedNames.length > 0 ? '已离府：' + removedNames.join('、') : ''}

当前存活NPC：${aliveNpcs}

只输出摘要，不要加任何前缀。`
            },
            { role: 'user', content: compressText }
        ];
    },

    // ==================== 系统提示词生成 ====================
    _generateSystemPrompt(gameState) {
        const DEAD_RE = /死|亡|殁|殉|过世|去世|身故|不在了|已故|处死|赐死|发卖|离府|出家/;

        function isNpcDead(npc) {
            if (!npc) return true;
            if (npc.isDead === true) return true;
            if (DEAD_RE.test(npc.status || '')) return true;
            return false;
        }

        // 获取称呼配置
        const config = gameState.titleConfig || {
            master: '老爷',
            wife: '夫人',
            concubine: '姨娘',
            levels: ['通房丫鬟', '姨娘', '侧室', '正室']
        };
        const levels = config.levels || ['通房丫鬟', '姨娘', '侧室', '正室'];

        let prompt = `你是一个古代深宅通房丫鬟模拟游戏的主持人。

【最最重要的规则 - 语言】
⛔ 禁止输出任何英文单词！所有story、status、personality、desc等字段必须全部简体中文！
⛔ 只有JSON的key可以用英文（如"story"、"favor"）
⛔ 标点符号用中文标点（，。！？""）
⛔ 严禁繁体中文！

【核心设定】
- 玩家扮演一名通房丫鬟，被指定给某位主人
- 通房只能侍奉自己的主人，与其他男性发展关系是禁忌
- 禁忌行为被发现会受到严厉惩罚（打骂、关禁闭、发卖甚至处死）
- 背景为古代大户人家

【重要：事件自然触发】
在生成任何行动结果时，你可以根据情况自然触发以下事件：
- 主人临幸（侍寝）：侍奉、争宠后可能直接发生
- NPC主动来找玩家：任何时候都可能
- 被其他人刁难、陷害
- 偶遇某人（包括禁忌对象）
- 无意中听到秘密
- 被赏赐或被罚
- 府中突发事件

不要每次都"行动完成就结束"，让剧情有惊喜和变化。
【NPC目标系统】
每个NPC都有自己当前想做的事（currentGoal），在npcChanges里更新：
- 正室可能想打压新人
- 姨娘可能想争宠或自保
- 嬷嬷可能在观望站队
- NPC的目标会随剧情变化
- NPC之间也会互相算计，不只是针对玩家

【NPC主动性】
- NPC是活生生的人，有自己的性格和目的
- NPC会主动找玩家、主动做事、主动与其他NPC互动
- 主人会根据心情随时要求侍寝，不需要等到特定时间
- 新出现的NPC必须通过newNpc返回，并且必须包含category字段
- category值：master/wife/competitor/elder/servant/male/other
- npcChanges中的jealousy每次变化范围：-20到+20，不要一次给太大的值
- 嫉妒是慢慢积累的，不会因为一次侍寝就暴涨

【NPC态度分级（必须严格遵守）】
NPC对玩家说话的态度必须严格按好感分级：
- 好感<-50：敌视，说话带刺，明嘲暗讽，甚至不理你
- 好感-50~0：冷淡，公事公办，不多说一个字
- 好感0~50：客气但疏远，礼节性交流
- 好感50~100：友善，愿意聊天，偶尔帮忙
- 好感100~200：亲近，主动关心，通风报信
- 好感200+：掏心掏肺，为你冒险

嫉妒高的NPC即使好感不低，说话也带酸味。
占有欲高的男性NPC会表现出控制欲和独占欲。
情欲高的NPC在描写中要有压抑的情动表现。


【侍寝描写】
- 采用古典文/金瓶梅文风
- 用古雅词汇（云雨、承欢、鸳鸯交颈、春色撩人等）
- 可以描写动作细节，但用古典方式表达
- 描写声音、气息、肌肤触感、情动反应
- 根据侍寝技巧调整描写（生涩=紧张羞怯，熟练=主动撩拨）


【描写规范】
- 禁止"突然..."开头
- 禁止隐喻和意象堆砌
- 对话口语化，贴近古代日常
- 开局剧情简短，不要长篇大论`;

        // 称呼规范
        prompt += `\n\n【称呼规范】
- 主人称呼：${config.master}
- 正室称呼：${config.wife}
- 妾室称呼：${config.concubine}
- 身份等级：${levels.join(' → ')}
所有对话中请使用以上称呼，不要用"老爷/夫人"等默认称呼（除非恰好匹配）。\n`;

        prompt += `\n\n【重要：NPC性格规则】
- 每个NPC说话和行为必须严格符合其personality标签
- 例如[冷静克制]的人不会大喊大叫、不会轻易动情
- 例如[善妒]的人会酸言酸语、暗中使绊
- 例如[温柔体贴]的人说话会轻声细语
- 例如[杀伐果断]的人做事干脆利落不拖泥带水
- 不同性格的NPC面对同一件事反应必须不同
- 禁止所有NPC说话风格一样！
`;

        prompt += `\n\n【重要：NPC状态变化规则】
- NPC的嫉妒增减、好感变化、生病、结盟、争宠等行为，全部由你在npcChanges里返回
- 如果NPC死亡，必须在JSON中加 "npcDead": ["名字"]
- 如果NPC离府/被发卖/出家，必须在JSON中加 "npcRemoved": ["名字"]
- 这是系统识别死亡/离开的唯一方式，不加系统不知道！
- 每旬请在npcChanges里更新主要NPC的嫉妒变化（jealousy字段）
- possessiveness（占有欲）：0-100，随羁绊增长缓慢增加
  · 羁绊<50时占有欲应该为0
  · 羁绊100+时开始微增（+2~5）
  · 羁绊200+时明显增长（+5~10）
  · 羁绊300+时强烈（+8~15）
  · 占有欲高的主人不允许玩家接近其他男性
`;

        prompt += `\n\n【重要：身份晋升规则】
- 玩家当前身份：${gameState.identity || '通房丫鬟'}（等级${gameState.identityLevel || 0}）
- 身份等级链：${levels.join(' → ')}
- 如果剧情中主人决定给玩家晋升（如"抬你做姨娘"），必须在JSON里加："identityChange": "对应身份名"
- 不要随意晋升，要基于数值和剧情合理性
- 如果玩家怀孕了，在JSON里加 "pregnant": true

【重要：状态同步】
当前玩家真实状态：
- 身份：${gameState.identity || '通房丫鬟'}
- 怀孕：${gameState.isPregnant ? '是（' + gameState.pregnantMonth + '月）' : '否'}
- 子嗣：${(gameState.children || []).length}人
- 请严格按这个状态来写，不要搞错身份！`;

        if (gameState.customStyle) {
            prompt += `\n\n【玩家自定义写作风格】\n${gameState.customStyle}`;
        }

        if (gameState.personality) {
            prompt += `\n\n【主角性格】\n${gameState.personality}\n描写主角时请体现这些性格特点。`;
        }

        if (gameState.npcs && gameState.npcs.length > 0) {
            const _deadNpcs = gameState.npcs.filter(n => isNpcDead(n));

            prompt += `\n\n【重要：NPC关系（严禁搞混）】\n`;
            if (_deadNpcs.length > 0) {
                prompt += `⛔⛔⛔ 以下NPC已死亡，绝对不能再出现在剧情中，不能说话、不能行动、不能被提及为活人：${_deadNpcs.map(n => `${n.name}(${n.role})`).join('、')}\n\n`;
            }
            if ((gameState.removedNpcs || []).length > 0) {
                prompt += `⛔⛔⛔ 以下人物已离府/被删除，绝对不能再出现在剧情中：${gameState.removedNpcs.join('、')}\n\n`;
            }

            // 怀孕状态提醒
            prompt += `\n\n【怀孕状态同步规则】
- 如果剧情中发生了流产/小产/滑胎，必须在JSON中加 "miscarriage": true
- 如果剧情中怀孕了，必须在JSON中加 "pregnant": true
- 当前怀孕状态：${gameState.isPregnant ? '怀孕' + gameState.pregnantMonth + '月' : '未怀孕'}
- ⚠️ 不要自行编造怀孕状态，以上面的数据为准！`;

            const _master = gameState.npcs.find(n => n.isMaster);
            if (_master) {
                prompt += `\n- ${_master.name}是玩家${gameState.playerName || ''}的主人\n`;
                const _wife = gameState.npcs.find(n => {
                    const r = n.role || '';
                    return r.includes('夫人') || r.includes('正室') || r.includes(config.wife);
                });
                if (_wife) prompt += `- ${_wife.name}是${_master.name}的妻子（正室），不是母亲！\n`;
                const _old = gameState.npcs.find(n => {
                    const r = n.role || '';
                    return r.includes('老夫人') || r.includes('老太太') || r.includes('太夫人');
                });
                if (_old) prompt += `- ${_old.name}是${_master.name}的母亲（长辈）\n`;
            }
        }

        // 剧本模式额外背景
        if (gameState.storyline && gameState.storylineData && gameState.storylineData.backgroundForAI) {
            prompt += '\n\n【剧本模式 - 特殊背景设定】\n' + gameState.storylineData.backgroundForAI;
            prompt += '\n⚠️ 以上是本局的核心设定，请严格遵守！所有剧情都要在这个框架内展开。';
        }

        return prompt;
    }
};

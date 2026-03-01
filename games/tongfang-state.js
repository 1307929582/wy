let _loadingTimer = null;
            let _loadingStartTime = 0;

    let _autoSaveTimer = null;

        let _storyLoadingTimer = null;
let gameState = {
                // 玩家基本信息
                playerName: '',
                origin: '',
                customOrigin: '',
                customPlot: '',
                customStyle: '',
                personality: '',
                mansionSetting: '', // 新增：性格标签

                // 角色属性
                age: 18,
                identity: '通房丫鬟',
                master: '',
                beauty: 75,
                scheme: 30,
                prestige: 0,
                bedSkill: 0,

                // 资源
                silver: 20,
                connections: [],

                // 技能
            skills: {
                music: 0,      // 琴艺
                painting: 0,   // 书画
                needlework: 0, // 女红
                cooking: 0,    // 厨艺
                medicine: 0    // 医术
            },
            storyLog: [],
            items: [],              // 背包物品
            equipped: {
                headwear: null,  // 头饰
                jewelry: null,   // 首饰
                dress: null,     // 衣裳
                shoes: null      // 鞋履
            },


            turnEvent: null,
            masterDiary: [], 
            memories: [],        // 回忆卡片
            playerDiary: [],     // 玩家日记
            monthlyScore: 0,     // 月度考核分
            recruitedNpcs: [],   // 已拉拢的NPC

            identityLevel: 0,
            _bedBodyPhase: null,
            _abortController: null,
            _pendingActionRefund: false,
            _lastSalaryMonth: 0,


 
         

            // 名声
            reputation: '新入府',
            honorTitle: null,   // 封号，如"柔"、"慧"、"贤"
            masterPreferences: [],      // 已解锁的主人偏好
            masterPreferenceHints: [],  // 偏好线索（集齐3条解锁）



           

            // 地点系统
            locations: [
                { id: 'room', name: '厢房', desc: '你的住处', npcs: [] },
                { id: 'main', name: '正院', desc: '主人与夫人居所', npcs: ['master', 'wife'] },
                { id: 'garden', name: '花园', desc: '府中后花园', npcs: ['any'] },
                { id: 'kitchen', name: '厨房', desc: '可以做小灶', npcs: ['servant'] },
                { id: 'storage', name: '库房', desc: '存放物资之处', npcs: ['servant'] },
                { id: 'study', name: '书房', desc: '主人读书理事之处', npcs: ['master', 'male'] },
                { id: 'backgate', name: '后门', desc: '府邸后门，可与外界联系', npcs: ['servant'] }

            ],
            currentLocation: 'room',


                // 内宅份例（新增）
                position: {
                    salary: 1,        // 月例银子（两）
                    residence: '下人房', // 住处
                    duty: '粗使丫鬟',   // 差事
                    recentBedCount: 0  // 近月侍寝次数
                },
                dailyGreeting: false, // 今日是否请安
            greetingStreak: 0, // 连续请安天数
            lastGreetingReward: null, // 上次请安奖励
            lastGreetingMissed: 0, // 连续未请安次数

         
            // gameState 里加
            worldEvents: [],        // 世界大事件记录
            titleConfig: null,  // 动态称呼配置




                // 身体状态
                health: '气血平和',
                healthValue: 80,
                bodyPhase: '安全期',
                desire: 20,          // 玩家情欲（春心）
            allies: [],
            causality: [],       // 因果链条记录
      
            playerFaction: null,   // 玩家所属派系：'wife'/'elder'/'neutral'
    // 当前盟友

                isVirgin: true,
                // 精神状态
            _mentalState: '平和',     // 平和/忧郁/抑郁/崩溃
            _mentalValue: 100,        // 100=平和，0=崩溃
            _mentalHistory: [],       // 精神状态历史

                bedCount: 0,
                lastBedPartner: null,
                isPregnant: false,
                pregnantMonth: 0,
                pregnantTwins: false,


                // 子嗣
                children: [],

             

                // 时间
                year: 1,
                month: 1,
                period: '上旬',
                weather: '晴朗',
                festival: null, // 当前节日


                // 行动点
                actionPoints: 5,
                maxActionPoints: 5,
                selectedActions: [],
                // 当前时段
            timeSlot: '早', // 早/日/晚，对应行动点3/2/1


                

                // NPC
                npcs: [],

                // 嫉妒阈值触发记录（新增）
                jealousyTriggered: {},

                // 传闻
                rumors: [],
                secrets: [],

                // 当前任务
                currentTask: null,

                // 即将发生的事件
                upcomingEvents: [],
                npcAction: null,         // 当旬NPC攻击事件
                investigations: [],      // 进行中的调查

            competitorActions: [],   // 竞争对手上旬行为（传闻）
            favorLevel: '平常',      // 宠爱等级


                // 府邸信息
                mansion: {
                    name: '',
                    type: '',
                    dynasty: '',
                    location: ''
                },

                // 对话历史
                conversationHistory: [],

                // 状态
                isGenerating: false,
                currentPanel: 'game',
                storyline: null,          // 当前剧本ID，null=自由模式
storylineData: null,      // 当前剧本的显示数据备份
            };

let apiSettings = {
            url: 'https://api.openai.com/v1',
            key: '',
            model: 'gpt-4',
            temperature: 0.85
        };

function clamp(value, min, max) {
            return Math.max(min, Math.min(max, value));
        }
const DEAD_RE = /死|亡|殁|殉|过世|去世|身故|不在了|已故|处死|赐死|发卖|离府|出家/;

function isNpcDead(npc) {
    if (!npc) return true;
    if (npc.isDead === true) return true;
    // 兜底：老存档可能没有isDead标记
    if (DEAD_RE.test(npc.status || '')) {
        npc.isDead = true;
        return true;
    }
    return false;
}

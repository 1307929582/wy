const ITEM_DATABASE = {
                // 装扮类
                jewelry: { name: '精美首饰', icon: '💍', type: 'equip', desc: '装备后+容貌', price: 50, effect: { beauty: 15 } },
                dress: { name: '华丽衣裳', icon: '👗', type: 'equip', desc: '装备后+容貌', price: 80, effect: { beauty: 20 } },
                perfume: { name: '西域香料', icon: '🌸', type: 'use', desc: '使用后+容貌（临时）', price: 30, effect: { beauty: 10 } },

                // 补品类
                tonic: { name: '上好补品', icon: '🍵', type: 'use', desc: '恢复健康', price: 25, effect: { healthValue: 30 } },
                ginseng: { name: '百年参汤', icon: '🥣', type: 'use', desc: '大幅恢复健康', price: 60, effect: { healthValue: 50 } },

                // 女性用品
                avoid_child: { name: '避子汤', icon: '🥣', type: 'use', desc: '侍寝后服用避孕', price: 15, effect: {} },
                fertility: { name: '送子药', icon: '💊', type: 'use', desc: '增加受孕几率', price: 40, effect: {} },

                // 技能书
                book_music: { name: '琴谱', icon: '📜', type: 'learn', desc: '学习琴艺+30', price: 35, effect: { music: 30 } },
                book_bed: { name: '春宫图册', icon: '📖', type: 'learn', desc: '侍寝技巧+30', price: 50, effect: { bedSkill: 30 } },
                book_cook: { name: '食谱', icon: '📒', type: 'learn', desc: '厨艺+30', price: 25, effect: { cooking: 30 } },

                // 礼物类
                gift_normal: { name: '精致礼物', icon: '🎁', type: 'gift', desc: '送人+好感', price: 20, effect: { favor: 15 } },
                gift_rare: { name: '珍贵玉佩', icon: '💎', type: 'gift', desc: '送人+大量好感', price: 80, effect: { favor: 30 } },

                // 危险物品
                aphrodisiac: { name: '春药', icon: '💗', type: 'danger', desc: '让人情动（极高风险）', price: 100, effect: {} },
                poison_slow: { name: '慢性毒', icon: '☠️', type: 'danger', desc: '让人慢慢生病（致命风险）', price: 150, effect: {} },
                poison_baby: { name: '落胎药', icon: '💀', type: 'danger', desc: '让人流产（被发现必死）', price: 200, effect: {} },
                
            
                headwear_basic: { name: '珠花步摇', icon: '', type: 'equip', desc: '装备后提升容貌', price: 40, effect: { beauty: 10 } },
                shoes_basic: { name: '绣花鞋', icon: '', type: 'equip', desc: '装备后略提气质', price: 25, effect: { beauty: 5 } },
                dress: { name: '华丽衣裳', icon: '', type: 'equip', desc: '装备后大幅提升容貌', price: 80, effect: { beauty: 20 } },

                // 防御物品
                silver_needle: { name: '银针', icon: '📍', type: 'defense', desc: '可试毒', price: 30, effect: {} },
                antidote: { name: '解毒丸', icon: '💊', type: 'defense', desc: '解毒', price: 40, effect: {} }
            };
// ==================== 技能等级体系 ====================
                const SKILL_CONFIG = {
                        beauty: {
                            name: '容貌', icon: '',
                            levels: [
                                { threshold: 0, name: '相貌平平', desc: '' },
                                { threshold: 50, name: '清秀可人', desc: '容貌被人注意' },
                                { threshold: 100, name: '姿色不凡', desc: '争宠成功率+10%' },
                                { threshold: 200, name: '倾国之色', desc: '争宠成功率+25%' },
                                { threshold: 300, name: '天姿国色', desc: '初见好感+10' },
                                { threshold: 400, name: '沉鱼落雁', desc: '侍寝概率大增' },
                            ],
                            expPerAction: 8,
                        },
                        scheme: {
                            name: '心计', icon: '',
                            levels: [
                                { threshold: 0, name: '单纯天真', desc: '容易被骗' },
                                { threshold: 50, name: '略有城府', desc: '' },
                                { threshold: 100, name: '心思玲珑', desc: '打探成功率+20%' },
                                { threshold: 200, name: '老谋深算', desc: '识破陷害+40%' },
                                { threshold: 300, name: '算无遗策', desc: '使用秘密成功率+50%' },
                                { threshold: 400, name: '运筹帷幄', desc: '几乎不会被欺骗' },
                            ],
                            expPerAction: 8,
                        },
                        bedSkill: {
                            name: '侍寝', icon: '',
                            levels: [
                                { threshold: 0, name: '生涩笨拙', desc: '' },
                                { threshold: 50, name: '略知皮毛', desc: '' },
                                { threshold: 100, name: '渐入佳境', desc: '侍寝后好感+5' },
                                { threshold: 200, name: '深谙此道', desc: '侍寝后羁绊+10' },
                                { threshold: 300, name: '销魂蚀骨', desc: '主人更频繁翻牌' },
                                { threshold: 400, name: '媚骨天成', desc: '主人欲罢不能' },
                            ],
                            expPerAction: 6,
                        },
                        music: {
                            name: '琴艺', icon: '',
                            levels: [
                                { threshold: 0, name: '不通音律', desc: '' },
                                { threshold: 30, name: '初学指法', desc: '' },
                                { threshold: 80, name: '略能弹奏', desc: '可以弹简单曲子' },
                                { threshold: 150, name: '小有所成', desc: '解锁：弹琴争宠' },
                                { threshold: 250, name: '琴艺精湛', desc: '解锁：宴会表演' },
                                { threshold: 400, name: '出神入化', desc: '名动全府' },
                            ],
                            expPerAction: 12,
                        },
                        painting: {
                            name: '书画', icon: '',
                            levels: [
                                { threshold: 0, name: '目不识丁', desc: '' },
                                { threshold: 30, name: '粗识文字', desc: '可以写简单的信' },
                                { threshold: 80, name: '能书能画', desc: '' },
                                { threshold: 150, name: '笔墨生花', desc: '解锁：赠送书画' },
                                { threshold: 250, name: '丹青妙手', desc: '解锁：帮主人理文书' },
                                { threshold: 400, name: '翰墨风流', desc: '才名远播' },
                            ],
                            expPerAction: 10,
                        },
                        needlework: {
                            name: '女红', icon: '',
                            levels: [
                                { threshold: 0, name: '笨手笨脚', desc: '' },
                                { threshold: 30, name: '勉强缝补', desc: '' },
                                { threshold: 80, name: '针线尚可', desc: '' },
                                { threshold: 150, name: '心灵手巧', desc: '解锁：制作香囊' },
                                { threshold: 250, name: '锦绣天工', desc: '解锁：绣品可送人' },
                                { threshold: 400, name: '巧夺天工', desc: '绣品名动四方' },
                            ],
                            expPerAction: 10,
                        },
                        cooking: {
                            name: '厨艺', icon: '',
                            levels: [
                                { threshold: 0, name: '厨艺全无', desc: '' },
                                { threshold: 30, name: '勉强入口', desc: '' },
                                { threshold: 80, name: '家常便饭', desc: '' },
                                { threshold: 150, name: '色香味俱', desc: '解锁：做羹汤送人' },
                                { threshold: 250, name: '庖厨圣手', desc: '送食效果翻倍' },
                                { threshold: 400, name: '食中仙品', desc: '人人想吃你做的菜' },
                            ],
                            expPerAction: 10,
                        },
                        medicine: {
                            name: '医术', icon: '',
                            levels: [
                                { threshold: 0, name: '一窍不通', desc: '' },
                                { threshold: 30, name: '略知草药', desc: '' },
                                { threshold: 80, name: '能辨药性', desc: '解锁：银针试毒' },
                                { threshold: 150, name: '悬壶济世', desc: '解锁：调理+20健康' },
                                { threshold: 250, name: '妙手回春', desc: '解锁：为他人治病' },
                                { threshold: 400, name: '药到病除', desc: '识破所有下毒' },
                            ],
                            expPerAction: 8,
                        },
                    };

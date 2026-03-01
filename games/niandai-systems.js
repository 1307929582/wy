
function canGetPregnantNow() {
        const isMale = GAME_STATE?.player_gender === 'male';
        const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
        if (!femalePerson) return false;

        const status = femalePerson.pregnancy_status || '无';

        // 条件1：当前状态必须是"无"
        if (status !== '无') return false;

        // 条件2：检查 last_birth 记录
        if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
            const year = GAME_STATE.game_info?.year || 1985;
            const month = GAME_STATE.game_info?.month || 1;
            const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                (month - GAME_STATE.last_birth_month);
            if (monthsSince < 36) return false;
        }

        // 条件3：兜底 - 有3岁以下的孩子也不行
        const children = GAME_STATE.family?.children || [];
        for (const c of children) {
            const age = typeof c.age === 'number' ? c.age : (parseInt(String(c.age)) || 999);
            if (age < 3) return false;
        }

        // 条件4：年龄限制
        const femaleAge = femalePerson.age || 25;
        if (femaleAge >= 50) return false;

        return true;
    }
function isActuallyPregnant() {
        const isMale = GAME_STATE?.player_gender === 'male';
        const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
        if (!femalePerson) return false;
        const status = femalePerson.pregnancy_status || '无';
        return status.includes('怀孕') || status === '刚怀上';
    }
function isInPostpartumPeriod() {
        const isMale = GAME_STATE?.player_gender === 'male';
        const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
        if (!femalePerson) return false;

        const status = femalePerson.pregnancy_status || '无';

        // 明确的产后状态
        if (status === '坐月子' || status.includes('产后恢复')) return true;

        // 检查 last_birth 记录
        if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
            const year = GAME_STATE.game_info?.year || 1985;
            const month = GAME_STATE.game_info?.month || 1;
            const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                (month - GAME_STATE.last_birth_month);
            if (monthsSince < 36) return true;
        }

        // 兜底：有3岁以下孩子
        const children = GAME_STATE.family?.children || [];
        for (const c of children) {
            const age = typeof c.age === 'number' ? c.age : (parseInt(String(c.age)) || 999);
            if (age < 3) return true;
        }

        return false;
    }
function forceCorrectPregnancyState() {
            const isMale = GAME_STATE?.player_gender === 'male';
            const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
            if (!femalePerson) return;

            const status = femalePerson.pregnancy_status || '无';

            // 🆕 只修正"不应该怀孕却怀孕"的情况
            // 判断标准：3年避孕期内 或 有3岁以下孩子
            if (status.includes('怀孕') || status === '刚怀上') {
                let shouldBlock = false;

                // 检查1：3年避孕期
                if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
                    const year = GAME_STATE.game_info?.year || 1985;
                    const month = GAME_STATE.game_info?.month || 1;
                    const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                        (month - GAME_STATE.last_birth_month);
                    if (monthsSince < 36) shouldBlock = true;
                }

                // 检查2：有3岁以下孩子（兜底）
                if (!shouldBlock) {
                    const children = GAME_STATE.family?.children || [];
                    for (const c of children) {
                        const age = typeof c.age === 'number' ? c.age : (parseInt(String(c.age)) || 999);
                        if (age < 3) { shouldBlock = true; break; }
                    }
                }

                // 只有确实不该怀孕才修正
                if (shouldBlock) {
                    if (GAME_STATE.last_birth_year) {
                        const year = GAME_STATE.game_info?.year || 1985;
                        const month = GAME_STATE.game_info?.month || 1;
                        const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                            (month - GAME_STATE.last_birth_month);

                        if (monthsSince < 3) {
                            femalePerson.pregnancy_status = '坐月子';
                        } else if (monthsSince < 12) {
                            femalePerson.pregnancy_status = '产后恢复中';
                        } else if (monthsSince < 36) {
                            femalePerson.pregnancy_status = '产后恢复完成';
                        } else {
                            femalePerson.pregnancy_status = '无';
                        }
                    } else {
                        femalePerson.pregnancy_status = '产后恢复中';
                    }
                    femalePerson.pregnancy_month = 0;
                    console.warn('🔧 forceCorrect：修正了产后期内的怀孕状态 →', femalePerson.pregnancy_status);
                }
                // 🆕 如果不该阻止，就什么都不做！让正常怀孕继续！
                return;
            }

            // 修正2：产后状态但有 pregnancy_month > 0
            if ((status === '坐月子' || status.includes('产后恢复')) && (femalePerson.pregnancy_month || 0) > 0) {
                femalePerson.pregnancy_month = 0;
                console.warn('🔧 forceCorrect：清除了产后期的 pregnancy_month');
            }
        }
function repairPregnancyState() {
            const isMale = GAME_STATE?.player_gender === 'male';
            const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
            if (!femalePerson) return;

            const status = femalePerson.pregnancy_status || '无';
            const pregnancyMonth = femalePerson.pregnancy_month || 0;
            let repaired = false;

            // 情况0（🆕）：有孩子但没有 last_birth 记录 → 补上
            const children = GAME_STATE.family?.children || [];
            if (children.length > 0 && !GAME_STATE.last_birth_year) {
                // 找最小的孩子，估算出生时间
                let youngestAge = 999;
                children.forEach(c => {
                    const age = typeof c.age === 'number' ? c.age : (parseInt(String(c.age)) || 0);
                    if (age < youngestAge) youngestAge = age;
                });
                if (youngestAge < 3) {
                    const currentYear = GAME_STATE.game_info?.year || 1985;
                    GAME_STATE.last_birth_year = currentYear - youngestAge;
                    GAME_STATE.last_birth_month = GAME_STATE.game_info?.month || 1;
                    console.warn('🔧 修复：补充 last_birth 记录，估算年份', GAME_STATE.last_birth_year);
                    repaired = true;
                }
            }

            // 情况1：状态是产后恢复相关，但 pregnancy_month > 0（矛盾）
            if ((status === '坐月子' || status.includes('产后恢复')) && pregnancyMonth > 0) {
                console.warn('🔧 修复：产后恢复期不应有 pregnancy_month，清除');
                femalePerson.pregnancy_month = 0;
                repaired = true;
            }

            // 情况2：状态包含"怀孕"字样，但实际在产后保护期
            if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
                const year = GAME_STATE.game_info?.year || 1985;
                const month = GAME_STATE.game_info?.month || 1;
                const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                    (month - GAME_STATE.last_birth_month);

                if (monthsSince < 36 && (status.includes('怀孕') || status === '刚怀上')) {
                    console.warn('🔧 修复：3年避孕期内不应怀孕，强制修正');
                    if (monthsSince < 3) {
                        femalePerson.pregnancy_status = '坐月子';
                        femalePerson.postpartum_month = monthsSince;
                    } else if (monthsSince < 12) {
                        femalePerson.pregnancy_status = '产后恢复中';
                        femalePerson.recovery_months_left = 12 - monthsSince;
                    } else {
                        femalePerson.pregnancy_status = '产后恢复完成';
                    }
                    femalePerson.pregnancy_month = 0;
                    repaired = true;
                }
            }

            // 情况3：pregnancy_status 是奇怪的值（AI乱写的）
            const validPatterns = ['无', '坐月子', '产后恢复', '刚怀上', '怀孕', ''];
            const isValidStatus = validPatterns.some(v => status === v || status.includes(v));
            if (!isValidStatus) {
                console.warn('🔧 修复：无效的pregnancy_status:', status);
                femalePerson.pregnancy_status = '无';
                femalePerson.pregnancy_month = 0;
                repaired = true;
            }

            // 🆕 如果修复了状态，通知AI记住
            if (repaired && MESSAGES.length > 1) {
                const realStatus = femalePerson.pregnancy_status || '无';
                const correctionMsg = `【系统修正】当前${isMale ? '妻子' : '玩家'}的生育状态为「${realStatus}」。${GAME_STATE.last_birth_year ? `上次生育：${GAME_STATE.last_birth_year}年${GAME_STATE.last_birth_month}月，3年内不会再次怀孕。` : ''
                    }请在后续剧情中遵守此设定。`;

                MESSAGES.push({ role: 'user', content: correctionMsg });
                MESSAGES.push({ role: 'assistant', content: `好的，我已记住生育状态：${realStatus}。` });
                console.log('📝 已向AI注入状态修正信息');
            }
        }

function checkPregnancyProgress() {
    const isMale = GAME_STATE?.player_gender === 'male';
    const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
    if (!femalePerson) return null;
    if (!femalePerson.pregnancy_status || femalePerson.pregnancy_status === '无') return null;

    if (!femalePerson.pregnancy_month) femalePerson.pregnancy_month = 1;

    return {
        month: femalePerson.pregnancy_month,
        status: femalePerson.pregnancy_status,
        trimester: femalePerson.pregnancy_month <= 3 ? '孕早期' : (femalePerson.pregnancy_month <= 6 ? '孕中期' : '孕晚期')
    };
}

function openChildrenManagement() {
                            const children = GAME_STATE.family?.children || [];

                            if (children.length === 0) {
                                showToast('还没有孩子');
                                return;
                            }

                            let html = `
        <div style="font-size:11px;color:#888;margin-bottom:12px;text-align:center;">
            共 ${children.length} 个孩子
        </div>
    `;

                            children.forEach((child, idx) => {
                                const age = getChildAge(child);
                                const stage = getStageInfo(age);


                                
                                const grade = generateChildGrade(child);
                                const relation = child.relationship_with_parents || 50;

                                html += `
            <div style="background:white;border:1.5px solid var(--border-color);border-radius:10px;padding:12px;margin-bottom:10px;">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                    <div style="font-size:30px;">${child.gender === '男' ? '👦' : '👧'}</div>
                    <div style="flex:1;">
                        <div style="font-size:13px;font-weight:bold;color:var(--title-color);">${child.name}</div>
                        <div style="font-size:10px;color:#888;">${child.age} · ${stage.name}</div>
                        ${child.study_status ? `<div style="font-size:10px;color:#666;">📚 ${child.study_status}</div>` : ''}
                    </div>
                    <div style="text-align:right;">
                        ${child.is_rebellious ? '<div style="font-size:9px;color:var(--danger-color);">😤 叛逆期</div>' : ''}
                        ${child.has_early_love ? '<div style="font-size:9px;color:#a05080;">💕 早恋中</div>' : ''}
                    </div>
                </div>
                
                <!-- 属性条 -->
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10px;margin-bottom:10px;">
                    <div>
                        <div style="display:flex;justify-content:space-between;"><span>💕 亲密度</span><span>${relation}</span></div>
                        <div class="progress-bar" style="height:4px;"><div class="fill love" style="width:${relation}%"></div></div>
                    </div>
                    ${age >= 6 ? `
                    <div>
                        <div style="display:flex;justify-content:space-between;"><span>📚 成绩</span><span>${grade.level}</span></div>
                        <div class="progress-bar" style="height:4px;"><div class="fill skill" style="width:${grade.score}%"></div></div>
                    </div>
                    ` : '<div></div>'}
                </div>
                
                <!-- 天赋 -->
                ${child.talent ? `
                <div style="display:flex;gap:8px;font-size:9px;color:#888;margin-bottom:10px;">
                    <span>🧠${child.talent.intelligence}</span>
                    <span>🎨${child.talent.art}</span>
                    <span>⚽${child.talent.sports}</span>
                    <span>💗${child.talent.emotion}</span>
                </div>
                ` : ''}
                
                <!-- 操作按钮 -->
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <button class="btn small secondary" onclick="closeModal('event-modal');showDetailModal('child', ${idx})">📋 详情</button>
                    ${age >= 4 && age <= 18 ? `
                        <button class="btn small secondary" onclick="closeModal('event-modal');openInterestClassModal(${idx})">📚 兴趣班</button>
                    ` : ''}
                    ${child.is_rebellious ? `
                        <button class="btn small secondary" onclick="closeModal('event-modal');handleRebellion(${idx})">😤 处理叛逆</button>
                    ` : ''}
                    ${child.has_early_love ? `
                        <button class="btn small secondary" onclick="closeModal('event-modal');showTeenProblemModal(${idx},'early_love')">💕 处理早恋</button>
                    ` : ''}
                    ${child.pending_education_choice ? `
                        <button class="btn small" onclick="closeModal('event-modal');showChildEducation(${idx})">🎓 升学选择</button>
                    ` : ''}
                </div>
            </div>
        `;
                            });

                            document.getElementById('event-modal-title').textContent = '👨‍👩‍👧‍👦 孩子管理';
                            document.getElementById('event-modal-body').innerHTML = html;
                            document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">关闭</button>
    `;
                            openModal('event-modal');
                        }

                       function openInterestClassModal(childIdx) {
    // 如果没有兴趣班数据，先调AI生成
    if (!GAME_STATE.random_interest_classes || GAME_STATE.random_interest_classes.length === 0) {
        generateAndOpen('interest', openInterestClassModal, childIdx);
        return;
    }

    const children = GAME_STATE.family?.children || [];
    const child = children[childIdx];
    if (!child) return;

    const age = getChildAge(child);

    if (age < 4) {
        showToast('孩子太小了，还不能上兴趣班');
        return;
    }

    if (age > 18) {
        showToast('孩子已经成年了');
        return;
    }

    const classes = getOptions('interest');
    const savings = GAME_STATE.game_info?.savings || 0;
    const currentClasses = child.interest_classes || [];
    const currentDetails = child.interest_class_details || [];

    let html = `
        <div style="margin-bottom:12px;padding:10px;background:#f8f8f8;border-radius:8px;">
            <div style="font-size:12px;font-weight:bold;color:var(--title-color);">${child.name}（${child.age}）</div>
            <div style="font-size:10px;color:#888;margin-top:4px;">
                当前兴趣班：${currentClasses.length}/3
            </div>
        </div>
    `;

    // ========== 🆕 已报名的兴趣班（独立显示，确保能退出）==========
    if (currentClasses.length > 0) {
        html += `<div style="font-size:11px;color:var(--title-color);font-weight:bold;margin-bottom:8px;">📌 已报名（点击可退出）</div>`;
        
        currentClasses.forEach((className, i) => {
            // 尝试从详情中找到费用信息
            const detail = currentDetails.find(d => d.name === className);
            const cost = detail?.cost || '?';
            const talent = detail?.talent || '';
            const talentText = talent === 'intelligence' ? '智力' : talent === 'art' ? '艺术' : talent === 'sports' ? '体育' : '';

            html += `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:#fff0f5;border:1.5px solid var(--highlight-color);border-radius:8px;margin-bottom:6px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="font-size:16px;">✅</span>
                        <div>
                            <div style="font-size:12px;font-weight:bold;">${className}</div>
                            <div style="font-size:9px;color:#888;">${cost}元/月${talentText ? ' · +' + talentText : ''}</div>
                        </div>
                    </div>
                    <button class="btn small secondary" style="color:var(--danger-color);border-color:var(--danger-color);" onclick="quitInterestClass(${childIdx}, '${escapeHtml(className)}')">退出</button>
                </div>
            `;
        });

        html += `<div style="height:12px;border-bottom:1px dashed var(--border-color);margin-bottom:12px;"></div>`;
    }

    // ========== 可报名的兴趣班 ==========
    html += `<div style="font-size:11px;color:#888;margin-bottom:8px;">选择兴趣班（每月扣费）</div>`;

    classes.forEach((cls, idx) => {
        const isEnrolled = currentClasses.includes(cls.name);
        
        // 🆕 已报名的在上面显示过了，这里跳过
        if (isEnrolled) return;

        const canAfford = savings >= cls.cost;
        const isFull = currentClasses.length >= 3;

        html += `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:white;border:1.5px solid var(--border-color);border-radius:8px;margin-bottom:6px;">
                <div style="display:flex;align-items:center;gap:8px;">
                    <span style="font-size:20px;">${cls.icon}</span>
                    <div>
                        <div style="font-size:12px;font-weight:bold;">${cls.name}</div>
                        <div style="font-size:10px;color:#888;">${cls.desc}</div>
                        <div style="font-size:9px;color:var(--success-color);">+${cls.boost} ${cls.talent === 'intelligence' ? '智力' : cls.talent === 'art' ? '艺术' : '体育'}</div>
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:11px;color:#c08030;">${cls.cost}元/月</div>
                    ${isFull ? `
                        <div style="font-size:9px;color:var(--danger-color);">已满3个</div>
                    ` : (canAfford ? `
                        <button class="btn small" onclick="enrollInterestClass(${childIdx}, ${idx})">报名</button>
                    ` : `
                        <div style="font-size:9px;color:#999;">钱不够</div>
                    `)}
                </div>
            </div>
        `;
    });

    document.getElementById('event-modal-title').innerHTML = `📚 ${child.name}的兴趣班 <span style="font-size:14px;cursor:pointer;margin-left:10px;" onclick="GAME_STATE.random_interest_classes=[];openInterestClassModal(${childIdx});" title="刷新班级">🔄</span>`;
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn secondary" onclick="closeModal('event-modal')">关闭</button>
    `;
    openModal('event-modal');
}

    function enrollInterestClass(childIdx, classIdx) {
        const classes = getOptions('interest');
        const cls = classes[classIdx];
        const child = GAME_STATE.family.children[childIdx];

        if (!child.interest_classes) child.interest_classes = [];

        if (child.interest_classes.includes(cls.name)) {
            showToast('已经报名了');
            return;
        }

        if (child.interest_classes.length >= 3) {
            showToast('最多报3个兴趣班');
            return;
        }

        child.interest_classes.push(cls.name);
        child.interest_class_costs = (child.interest_class_costs || 0) + cls.cost;

        // 记录兴趣班详情
        if (!child.interest_class_details) child.interest_class_details = [];
        child.interest_class_details.push({
            name: cls.name,
            talent: cls.talent,
            boost: cls.boost,
            cost: cls.cost
        });

        saveGameState();
        showToast(`${child.name}报名了${cls.name}`);
        openInterestClassModal(childIdx);
    }
function quitInterestClass(childIdx, className) {
        const child = GAME_STATE.family.children[childIdx];
        if (!child.interest_classes) return;

        const idx = child.interest_classes.indexOf(className);
        if (idx > -1) {
            child.interest_classes.splice(idx, 1);

            // 更新费用
            if (child.interest_class_details) {
                const detailIdx = child.interest_class_details.findIndex(d => d.name === className);
                if (detailIdx > -1) {
                    child.interest_class_costs -= child.interest_class_details[detailIdx].cost;
                    child.interest_class_details.splice(detailIdx, 1);
                }
            }
        }

        saveGameState();
        showToast(`${child.name}退出了${className}`);
        openInterestClassModal(childIdx);
    }
function processInterestClasses() {
    const children = GAME_STATE.family?.children || [];
    let totalCost = 0;

    children.forEach(child => {
        if (child.interest_class_details && child.interest_class_details.length > 0) {
            child.interest_class_details.forEach(cls => {
                // ✅ 修复：确保 cost 是有效数字
                const cost = parseInt(cls.cost) || 0;
                totalCost += cost;

                // ✅ 修复：确保 talent 对象存在且值有效
                if (!child.talent) {
                    child.talent = { intelligence: 50, art: 50, sports: 50, emotion: 50 };
                }
                // 确保每个属性都是有效数字
                child.talent.intelligence = parseInt(child.talent.intelligence) || 50;
                child.talent.art = parseInt(child.talent.art) || 50;
                child.talent.sports = parseInt(child.talent.sports) || 50;
                child.talent.emotion = parseInt(child.talent.emotion) || 50;

                // ✅ 修复：确保 boost 是有效数字，并限制范围
                let rawBoost = parseInt(cls.boost) || 2;
                rawBoost = Math.max(1, Math.min(rawBoost, 10)); // 限制在1-10之间
                const boost = Math.floor(rawBoost * (0.5 + Math.random() * 0.5));

                // ✅ 修复：确保 talent 类型是有效值
                const talentType = cls.talent || 'intelligence';
                if (talentType === 'intelligence') {
                    child.talent.intelligence = Math.min(100, child.talent.intelligence + boost);
                } else if (talentType === 'art') {
                    child.talent.art = Math.min(100, child.talent.art + boost);
                } else if (talentType === 'sports') {
                    child.talent.sports = Math.min(100, child.talent.sports + boost);
                } else if (talentType === 'emotion') {
                    child.talent.emotion = Math.min(100, child.talent.emotion + boost);
                }
            });
        }
    });

    // 扣费
    if (totalCost > 0) {
        GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - totalCost);

        if (!GAME_STATE.ledger) GAME_STATE.ledger = { income: [], expense: [], balance: 0 };
        if (!GAME_STATE.ledger.expense) GAME_STATE.ledger.expense = [];
        GAME_STATE.ledger.expense.push({ item: '兴趣班费用', amount: totalCost });
    }

    return totalCost;
}

function checkTeenProblems(child, age) {
        if (age < 12 || age > 18) return null;

        // 叛逆期检测（12-16岁）
        if (age >= 12 && age <= 16 && !child.is_rebellious && !child.rebellion_checked_this_year) {
            child.rebellion_checked_this_year = true;
            if (Math.random() < 0.15) {
                child.is_rebellious = true;
                child.rebellion_level = 1;
                return 'rebellion';
            }
        }

        // 早恋检测（14-18岁）
        if (age >= 14 && age <= 18 && !child.has_early_love && !child.early_love_checked) {
            child.early_love_checked = true;
            if (Math.random() < 0.1) {
                child.has_early_love = true;
                return 'early_love';
            }
        }

        return null;
    }
function showTeenProblemModal(childIdx, problemType) {
        const child = GAME_STATE.family.children[childIdx];

        const config = {
            rebellion: {
                title: '😤 叛逆期',
                icon: '😤',
                desc: `${child.name}进入叛逆期了`,
                levelText: `叛逆程度：${'🔥'.repeat(child.rebellion_level || 1)}`,
                choices: [
                    { id: 'strict', text: '👊 严厉管教（可能适得其反）' },
                    { id: 'talk', text: '💬 耐心沟通（需要时间）' },
                    { id: 'space', text: '🚪 给空间（顺其自然）' },
                    { id: 'activity', text: '🎯 一起做事（培养感情）' }
                ]
            },
            early_love: {
                title: '💕 发现早恋',
                icon: '💕',
                desc: `发现${child.name}好像有喜欢的人了`,
                levelText: '',
                choices: [
                    { id: 'forbid', text: '🚫 坚决反对，要求分手' },
                    { id: 'talk', text: '💬 找孩子谈谈，了解情况' },
                    { id: 'meet', text: '👀 见见对方，再做决定' },
                    { id: 'ignore', text: '🤷 假装不知道，观察一段时间' }
                ]
            }
        };

        const cfg = config[problemType];

        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">${cfg.icon}</div>
            <div style="font-size:14px;font-weight:bold;color:var(--title);margin-top:8px;">${cfg.desc}</div>
            ${cfg.levelText ? `<div style="font-size:11px;color:#888;margin-top:4px;">${cfg.levelText}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:15px;">
            ${cfg.choices.map(c => `
                <button class="btn secondary" onclick="handleTeenProblemChoice(${childIdx}, '${problemType}', '${c.id}')">${c.text}</button>
            `).join('')}
        </div>
    `;

        document.getElementById('event-modal-title').textContent = cfg.title;
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = '';
        openModal('event-modal');
    }
async function handleTeenProblemChoice(childIdx, problemType, choice) {
            closeModal('event-modal');
            const child = GAME_STATE.family.children[childIdx];

            let relationChange = 0, problemChange = 0, problemEnds = false, studyEffect = 0;

            if (problemType === 'rebellion') {
                if (choice === 'strict') { if (Math.random() < 0.3) { relationChange = -15; problemChange = 1; } else if (Math.random() < 0.5) { relationChange = 5; problemChange = -1; } else relationChange = -5; }
                else if (choice === 'talk') { relationChange = 5; if (Math.random() < 0.4) problemChange = -1; }
                else if (choice === 'space') { if (Math.random() < 0.5) problemChange = -1; else relationChange = -3; }
                else if (choice === 'activity') { relationChange = 8; if (Math.random() < 0.5) problemChange = -1; }
            } else {
                if (choice === 'forbid') { relationChange = -20; problemEnds = Math.random() < 0.4; studyEffect = problemEnds ? 5 : -10; }
                else if (choice === 'talk') { relationChange = 5; problemEnds = Math.random() < 0.3; }
                else if (choice === 'meet') { relationChange = 3; problemEnds = Math.random() < 0.2; }
                else if (choice === 'ignore') { problemEnds = Math.random() < 0.5; studyEffect = Math.random() < 0.5 ? -5 : 0; }
            }

            child.relationship_with_parents = Math.max(0, Math.min(100, (child.relationship_with_parents || 50) + relationChange));
            if (problemType === 'rebellion') {
                child.rebellion_level = Math.max(0, (child.rebellion_level || 1) + problemChange);
                if (child.rebellion_level <= 0) { child.is_rebellious = false; child.rebellion_level = 0; }
            } else {
                child.has_early_love = !problemEnds;
                if (studyEffect && child.talent) child.talent.intelligence = Math.max(0, Math.min(100, child.talent.intelligence + studyEffect));
            }

            if (!useActionPoint(1)) { child.relationship_with_parents -= relationChange; if (problemType === 'rebellion') child.rebellion_level -= problemChange; return; }

           const choiceNames = { 'strict': '严厉管教', 'talk': '耐心沟通', 'space': '给空间', 'activity': '一起做事', 'forbid': '坚决反对', 'meet': '见见对方', 'ignore': '假装不知道' };
         const resultDesc = problemType === 'rebellion' ? (problemChange < 0 ? '有效果' : '效果不明显') : (problemEnds ? '分手了' : '还在继续');

         const prompt = buildPrompt('event', {
             type: 'teen_problem',
             extra: { child, problemType, choice, resultDesc, relationChange }
         });


            const result = await callAISimple(prompt, '和孩子相处中...');

            if (result) {
                saveGameState();
                let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
                if (result.child_reaction) content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;"><span style="color:#c08030;">${child.gender === '男' ? '👦' : '👧'} ${child.name}：</span>${result.child_reaction}</div>`;

                let effects = [`💕 亲子关系 ${relationChange > 0 ? '+' : ''}${relationChange}`];
                if (problemType === 'rebellion') {
                    if (problemChange < 0) effects.push(`✨ 叛逆程度降低`);
                    if (child.rebellion_level <= 0) effects.push(`🎉 叛逆期结束了！`);
                } else {
                    if (problemEnds) effects.push(`💔 早恋结束了`);
                    if (studyEffect !== 0) effects.push(studyEffect > 0 ? `📚 学习好转` : `📉 学习受影响`);
                }
                content += `<div style="margin-top:8px;font-size:11px;color:#888;">${effects.join(' · ')}</div>`;
                showEventModal(result.title, content, null, null, null, null, result.your_feeling);
            }
        }

            function handleRebellion(childIdx) {
        showTeenProblemModal(childIdx, 'rebellion');
    }

function processPendingChildEvents() {
        if (!GAME_STATE.pending_child_events || GAME_STATE.pending_child_events.length === 0) return;

        const event = GAME_STATE.pending_child_events.shift();

        setTimeout(() => {
            switch (event.type) {
                case 'rebellion':
                    showTeenProblemModal(event.childIdx, 'rebellion');
                    break;
                case 'early_love':
                    showTeenProblemModal(event.childIdx, 'early_love');
                    break;
            }
        }, 500);
    }
function addGrandchild(childIdx) {
                            const child = GAME_STATE.family.children[childIdx];

                            if (!GAME_STATE.grandchildren) GAME_STATE.grandchildren = [];

                            const isBoy = Math.random() < 0.5;
                            const grandchild = {
                                name: isBoy ? '小宝' : '小花',
                                gender: isBoy ? '男' : '女',
                                age: '0岁',
                                parent: child.name,
                                parent_idx: childIdx,
                                birth_year: GAME_STATE.game_info?.year || 1985
                            };

                            GAME_STATE.grandchildren.push(grandchild);
                            child.has_children = true;

                            return grandchild;
                        }
function openGrandchildrenView() {
    if (!GAME_STATE.grandchildren || GAME_STATE.grandchildren.length === 0) {
        showToast('还没有孙子孙女');
        return;
    }
    
    const currentYear = GAME_STATE.game_info?.year || 1985;
    
    let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">👵</div>
            <div style="font-size:12px;color:#888;margin-top:4px;">
                共 ${GAME_STATE.grandchildren.length} 个孙辈
            </div>
        </div>
    `;
    
    GAME_STATE.grandchildren.forEach((gc, idx) => {
        const age = currentYear - (gc.birth_year || currentYear);
        const parent = GAME_STATE.family.children.find(c => c.name === gc.parent);
        
        html += `
            <div style="display:flex;align-items:center;padding:10px;background:white;border:1px solid var(--border-color);border-radius:8px;margin-bottom:8px;">
                <div style="font-size:24px;margin-right:10px;">${gc.gender === '男' ? '👦' : '👧'}</div>
                <div style="flex:1;">
                    <div style="font-size:12px;font-weight:bold;color:var(--title-color);">${gc.name}</div>
                    <div style="font-size:10px;color:#888;">${age}岁 · ${gc.parent}的孩子</div>
                </div>
                <button class="btn small secondary" onclick="interactWithGrandchild(${idx})">💕 互动</button>
            </div>
        `;
    });
    
    document.getElementById('event-modal-title').textContent = '👶 孙子孙女';
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">关闭</button>
    `;
    openModal('event-modal');
}
async function interactWithGrandchild(gcIdx) {
            const grandchild = GAME_STATE.grandchildren[gcIdx];
            if (!grandchild) return;
            closeModal('event-modal');
            if (!useActionPoint(1)) return;

            const currentYear = GAME_STATE.game_info?.year || 1985;
            const age = currentYear - (grandchild.birth_year || currentYear);

            const prompt = buildPrompt('event', {
                type: 'grandchild',
                extra: { grandchild, age }
            });

            const result = await callAISimple(prompt, `和${grandchild.name}玩...`);

            if (result) {
                GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 15);
                saveGameState();

                let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
                if (result.grandchild_words) {
                    content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;"><span style="color:#c08030;">${grandchild.gender === '男' ? '👦' : '👧'} ${grandchild.name}：</span>"${result.grandchild_words}"</div>`;
                }
                content += `<div style="margin-top:8px;font-size:11px;color:var(--success);">😊 心情 +15</div>`;
                showEventModal(result.title, content, null, null, null, null, result.your_feeling);
            } else {
                ACTION_POINTS += 1;
                updateStatusBar();
            }
        }
async function goToHospital() {
        const you = GAME_STATE.you;
        const year = GAME_STATE.game_info?.year || 1985;
        const locationType = GAME_STATE.game_info?.location?.type || '城市';
        const isRural = locationType === '农村' || locationType === '乡镇';
        const hasJob = you.job && !you.job.includes('家庭主妇') && !you.job.includes('无业');
        

        if (!you.health_detail?.diseases || you.health_detail.diseases.length === 0) {
            showToast('你现在没生病呀');
            return;
        }
                const hasHerbSkill = (you.skills || []).some(s => (s.name || '').includes('草药'));


        let html = `
        <div style="margin-bottom:15px;font-size:12px;color:#666;">
            你得了：${you.health_detail.diseases.join('、')}
            <br>选择去哪里看病：
        </div>
    `;
            if (hasHerbSkill) {
            const herbLv = (you.skills || []).find(s => (s.name || '').includes('草药'))?.level || 1;
            html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('selfheal')">
                🌿 自己用草药治（免费，Lv${herbLv}）
            </button>`;
        }


        // 根据年代和地点动态生成选项
        if (year < 1965) {
            // 1965年前没有赤脚医生
            if (isRural) {
                
                html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('herbalist')">
                🌿 找土郎中（3元，靠运气）
            </button>`;
                html += `<button class="btn secondary" style="width:100%;" onclick="seeDoctor('county')">
                🏥 去县城医院（远，15元）
            </button>`;
            } else {
                html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('clinic')">
                💊 街道诊所（5元）
            </button>`;
                html += `<button class="btn secondary" style="width:100%;" onclick="seeDoctor('hospital')">
                🏥 大医院（15-30元）
            </button>`;
            }
        } else {
            // 1965年后
            if (isRural) {
                html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('barefoot')">
                🌾 赤脚医生（便宜，2元）
            </button>`;
                html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('township')">
                🏥 乡镇卫生院（5元）
            </button>`;
                html += `<button class="btn secondary" style="width:100%;" onclick="seeDoctor('county')">
                🚌 去县城医院（远，20元）
            </button>`;
            } else {
                // 城市
                html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('clinic')">
                💊 街道诊所（5元）
            </button>`;
                if (hasJob) {
                    html += `<button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="seeDoctor('factory')">
                    🏭 单位医务室（免费，但药少）
                </button>`;
                }
                html += `<button class="btn secondary" style="width:100%;" onclick="seeDoctor('hospital')">
                🏥 大医院（${year < 1980 ? '15-30' : '30-80'}元）
            </button>`;
            }
        }

        document.getElementById('event-modal-title').textContent = '🏥 看病';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">算了</button>`;
        openModal('event-modal');
    }
async function seeDoctor(type) {
            closeModal('event-modal');
            const you = GAME_STATE.you;
            const year = GAME_STATE.game_info?.year || 1985;
            const diseases = you.health_detail?.diseases || [];
            if (diseases.length === 0) { showToast('你没生病呀'); return; }

            const doctorInfo = {
                                'selfheal': { name: '自己用草药', cost: 0, cureRate: 0.3 },

                'herbalist': { name: '土郎中', cost: 3, cureRate: 0.4 },
                'barefoot': { name: '赤脚医生', cost: 2, cureRate: 0.55 },
                'clinic': { name: '街道诊所', cost: 5, cureRate: 0.6 },
                'township': { name: '乡镇卫生院', cost: 5, cureRate: 0.65 },
                'factory': { name: '单位医务室', cost: 0, cureRate: 0.7 },
                'county': { name: '县城医院', cost: 20, cureRate: 0.85 },
                'hospital': { name: '大医院', cost: year < 1980 ? 25 : 50, cureRate: 0.95 }
            };

            const info = doctorInfo[type];
            if ((GAME_STATE.game_info.savings || 0) < info.cost) { showToast(`钱不够！需要 ${info.cost} 元`); return; }

            GAME_STATE.game_info.savings -= info.cost;
            let isCured = Math.random() < info.cureRate;
                        // 草药技能提高自愈率
            if (type === 'selfheal') {
                const herbLevel = (GAME_STATE.you?.skills || []).find(s => (s.name || '').includes('草药'))?.level || 1;
                isCured = Math.random() < Math.min(0.3 + herbLevel * 0.1, 0.8);
            }

            if (isCured) { GAME_STATE.you.health_detail.diseases = []; GAME_STATE.you.health = '健康'; }

            const prompt = buildPrompt('event', {
                type: 'hospital',
                extra: { isCured, diseases, doctorType: info.name, cost: info.cost }
            });

            const result = await callAISimple(prompt, '看病中...');

            if (result) {
                updateStatusBar();
                saveGameState();
                let extraInfo = (info.cost > 0 ? `<div style="font-size:11px;color:var(--danger);margin-top:8px;">💰 花费：${info.cost}元</div>` : '');
                extraInfo += isCured
                    ? `<div style="margin-top:8px;padding:8px;background:#e8f5e8;border-radius:8px;font-size:11px;color:#4a7c4a;">✅ 病好了！</div>`
                    : `<div style="margin-top:8px;padding:8px;background:#fff8f0;border-radius:8px;font-size:11px;color:#c08030;">⚠️ 还需调养，下月再来看看</div>`;
                showEventModal(result.title, result.content + extraInfo, null, null, null, info.cost > 0 ? -info.cost : null, result.your_feeling);
            } else {
                GAME_STATE.game_info.savings += info.cost;
                if (!isCured) { GAME_STATE.you.health_detail.diseases = diseases; GAME_STATE.you.health = '生病'; }
            }
        }
// ========================================
// 怀孕进度推进
// ========================================
function advancePregnancy() {
    const isMale = GAME_STATE?.player_gender === 'male';
    const pregnantPerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
    if (!pregnantPerson) return null;

    forceCorrectPregnancyState();

    if (!isActuallyPregnant()) return null;

    pregnantPerson.pregnancy_month = (pregnantPerson.pregnancy_month || 1) + 1;

    const m = pregnantPerson.pregnancy_month;
    if (m <= 3) pregnantPerson.pregnancy_status = `怀孕${m}个月（孕早期）`;
    else if (m <= 6) pregnantPerson.pregnancy_status = `怀孕${m}个月（孕中期）`;
    else if (m <= 9) pregnantPerson.pregnancy_status = `怀孕${m}个月（孕晚期）`;

    if (m >= 9) return 'due';
    if (Math.random() < 0.3) return 'event';
    return 'normal';
}

// ========================================
// 产后恢复进度
// ========================================
function advancePostpartum() {
    const isMale = GAME_STATE?.player_gender === 'male';
    const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
    if (!femalePerson) return;

    if (femalePerson.recovery_from_abortion) {
        femalePerson.recovery_from_abortion -= 1;
        if (femalePerson.recovery_from_abortion <= 0) {
            delete femalePerson.recovery_from_abortion;
            if (femalePerson.health === '虚弱') {
                femalePerson.health = '健康';
                if (femalePerson.health_detail?.diseases) {
                    femalePerson.health_detail.diseases = femalePerson.health_detail.diseases.filter(d => !d.includes('术后'));
                }
            }
            showToast(isMale ? '她的身体恢复了' : '身体恢复了');
        }
        return;
    }

    if (femalePerson.pregnancy_status === '坐月子') {
        femalePerson.postpartum_month = (femalePerson.postpartum_month || 1) + 1;
        if (femalePerson.postpartum_month > 3) {
            femalePerson.pregnancy_status = '产后恢复中';
            femalePerson.postpartum_month = 0;
            femalePerson.recovery_months_left = 9;
            showToast(isMale ? '她出月子啦，但还需要恢复身体' : '出月子啦，但身体还需要恢复');
        }
        return;
    }

    if (femalePerson.pregnancy_status === '产后恢复中') {
        femalePerson.recovery_months_left = (femalePerson.recovery_months_left || 9) - 1;
        if (femalePerson.recovery_months_left <= 0) {
            femalePerson.pregnancy_status = '产后恢复完成';
            delete femalePerson.recovery_months_left;
            delete femalePerson.postpartum_month;
        }
    }
}

// ========================================
// 生孩子
// ========================================
async function giveBirth() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const pregnantPerson = isMale ? GAME_STATE.wife : GAME_STATE.you;

    const year = GAME_STATE.game_info?.year || 1985;
    const isSmooth = Math.random() < 0.85;
    const isBoy = Math.random() < 0.52;

    const roleDesc = isMale ? '你陪着妻子' : '你';
    const prompt = `${roleDesc}要生孩子了！年份：${year}年，生产情况：${isSmooth ? '顺产' : '难产但最终平安'}，孩子性别：${isBoy ? '男孩' : '女孩'}，已有孩子：${(GAME_STATE?.family?.children || []).length}个。\n生成生产剧情（150-200字），第二人称视角，描写紧张、期待、家人反应。\n返回JSON：{"title":"新生命降临","content":"剧情","baby_name":"孩子名字","baby_weight":"体重如6斤8两","${isMale ? 'wife' : 'husband'}_reaction":"${g.partnerRole}反应","family_reaction":"家人反应","your_feeling":"感受"}`;

    const result = await callAISimple(prompt, '🤰 生产中...');

    if (result) {
        let actualGender = isBoy ? '男' : '女';
        if (result.content) {
            if (result.content.includes('儿子') || result.content.includes('男孩')) actualGender = '男';
            else if (result.content.includes('女儿') || result.content.includes('女孩')) actualGender = '女';
        }

        const newChild = {
            name: result.baby_name || (actualGender === '男' ? '大宝' : '小花'),
            gender: actualGender,
            age: '0岁',
            health: '健康',
            birth_year: year,
            birth_weight: result.baby_weight || '6斤',
            personality: [],
            talent: {
                intelligence: 40 + Math.floor(Math.random() * 30),
                art: 40 + Math.floor(Math.random() * 30),
                sports: 40 + Math.floor(Math.random() * 30),
                emotion: 40 + Math.floor(Math.random() * 30)
            },
            relationship_with_parents: 80
        };

        if (!GAME_STATE.family) GAME_STATE.family = {};
        if (!GAME_STATE.family.children) GAME_STATE.family.children = [];
        GAME_STATE.family.children.push(newChild);

        GAME_STATE.last_birth_year = year;
        GAME_STATE.last_birth_month = GAME_STATE.game_info?.month || 1;

        pregnantPerson.pregnancy_status = '坐月子';
        pregnantPerson.pregnancy_month = 0;
        pregnantPerson.postpartum_month = 1;

        if (GAME_STATE.relationship) {
            GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 10);
        }

        saveGameState();

        const partnerReaction = result[isMale ? 'wife_reaction' : 'husband_reaction'] || result.husband_reaction || result.wife_reaction;

        showSimpleModal(`🎉 ${result.title || '新生命降临'}`,
            `<div style="text-align:center;margin-bottom:15px;">
                <div style="font-size:50px;">${actualGender === '男' ? '👶' : '👧'}</div>
                <div style="font-size:16px;font-weight:bold;color:var(--title);margin-top:8px;">${newChild.name}</div>
                <div style="font-size:11px;color:#888;">${actualGender === '男' ? '男孩' : '女孩'} · ${result.baby_weight || '6斤'}</div>
            </div>
            <div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
            <div style="margin-top:12px;padding:10px;background:#fff0f5;border-radius:8px;font-size:11px;color:#a05080;">
                ${g.partnerEmoji} ${GAME_STATE[isMale ? 'wife' : 'husband']?.name || g.partnerShort}：${partnerReaction}
            </div>
            ${result.family_reaction ? `<div style="margin-top:8px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;color:#888;">👨‍👩‍👧 家人：${result.family_reaction}</div>` : ''}`,
            `<button class="btn glow" onclick="closeModal('event-modal');checkAchievements();">太幸福了！</button>`
        );
    }
}

// ========================================
// 产检（女性视角）
// ========================================
async function goForPrenatalCheckup() {
    const isMale = GAME_STATE?.player_gender === 'male';
    
    // 男线应该用 accompanyPrenatalCheckup
    if (isMale) {
        accompanyPrenatalCheckup();
        return;
    }
    
    if (!GAME_STATE.you?.pregnancy_status || GAME_STATE.you.pregnancy_status === '无') {
        showToast('你没有怀孕呀');
        return;
    }

    const year = GAME_STATE.game_info?.year || 1985;
    const cost = year < 1980 ? 2 : (year < 1990 ? 10 : 30);

    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast(`钱不够！产检需要${cost}元`); return; }
    if (!useActionPoint(1)) return;

    GAME_STATE.game_info.savings -= cost;
    const month = GAME_STATE.you.pregnancy_month || 1;

    const prompt = buildPrompt('event', {
        type: 'prenatal',
        extra: { month }
    });

    const result = await callAISimple(prompt, '🏥 产检中...');

    if (result) {
        updateStatusBar();
        saveGameState();
        showSimpleModal(`🏥 ${result.title || '产检'}`,
            `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
            <div style="margin-top:12px;padding:10px;background:#e8f5e8;border-radius:8px;">
                <div style="font-size:11px;color:#4a7c4a;margin-bottom:4px;">👶 胎儿状况：</div>
                <div style="font-size:12px;color:#666;">${result.baby_status || '一切正常'}</div>
            </div>
            <div style="margin-top:8px;padding:10px;background:#f0f8ff;border-radius:8px;">
                <div style="font-size:11px;color:#6080a0;margin-bottom:4px;">👨‍⚕️ 医生建议：</div>
                <div style="font-size:11px;color:#666;">${result.doctor_advice || '注意休息'}</div>
            </div>
            <div style="margin-top:10px;font-size:11px;color:#888;">💰 花费：${cost}元</div>`
        );
    } else {
        GAME_STATE.game_info.savings += cost;
        ACTION_POINTS += 1;
        updateStatusBar();
    }
}

// ========================================
// 陪产检（男性视角）
// ========================================
async function accompanyPrenatalCheckup() {
    const year = GAME_STATE.game_info?.year || 1985;
    const cost = year < 1980 ? 2 : (year < 1990 ? 10 : 30);
    const wife = GAME_STATE.wife || {};

    if ((GAME_STATE.game_info?.savings || 0) < cost) {
        showToast(`钱不够！产检需要${cost}元`);
        return;
    }
    if (!useActionPoint(1)) return;

    GAME_STATE.game_info.savings -= cost;
    const month = wife.pregnancy_month || 1;

    const g = gc();
    const prompt = `玩家（丈夫）陪妻子去产检，怀孕第${month}个月。年份：${year}年。生成产检剧情（80-100字），第二人称视角，体现丈夫的关心和紧张。返回JSON：{"title":"陪她产检","content":"产检过程","baby_status":"胎儿状况","doctor_advice":"医生建议","wife_feeling":"妻子的感受"}`;

    const result = await callAISimple(prompt, '🏥 陪她产检中...');

    if (result) {
        GAME_STATE.relationship.love_value = Math.min(100, (GAME_STATE.relationship.love_value || 50) + 3);
        updateStatusBar();
        saveGameState();

        showSimpleModal(`🏥 ${result.title || '陪她产检'}`,
            `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>
            <div style="margin-top:12px;padding:10px;background:#e8f5e8;border-radius:8px;">
                <div style="font-size:11px;color:#4a7c4a;margin-bottom:4px;">👶 胎儿状况：</div>
                <div style="font-size:12px;color:#666;">${result.baby_status || '一切正常'}</div>
            </div>
            <div style="margin-top:8px;padding:10px;background:#f0f8ff;border-radius:8px;">
                <div style="font-size:11px;color:#6080a0;margin-bottom:4px;">👨‍⚕️ 医生建议：</div>
                <div style="font-size:11px;color:#666;">${result.doctor_advice || '注意休息'}</div>
            </div>
            ${result.wife_feeling ? `<div style="margin-top:8px;font-size:11px;color:#a05080;">👩 她说：${result.wife_feeling}</div>` : ''}
            <div style="margin-top:10px;font-size:11px;color:#888;">💰 花费：${cost}元 · 💕 感情+3</div>`
        );
    } else {
        GAME_STATE.game_info.savings += cost;
        ACTION_POINTS += 1;
        updateStatusBar();
    }
}

// ========================================
// 切换生育策略
// ========================================
function changeBirthStrategy(strategy) {
    GAME_STATE.you.birth_strategy = strategy;
    saveGameState();
    const tips = {
        'natural': '顺其自然，正常概率',
        'avoid': '努力避孕，怀孕率降低80%',
        'trying': '努力造人，怀孕率提高200%'
    };
    showToast('已设置：' + tips[strategy]);
}

// ========================================
// 考虑终止妊娠
// ========================================
async function considerAbortion() {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
    const year = GAME_STATE.game_info?.year || 1985;
    const pregnancyMonth = femalePerson?.pregnancy_month || 1;
    const childCount = (GAME_STATE.family?.children || []).length;

    if (pregnancyMonth >= 7) {
        showToast('月份太大了，医院不会做...');
        return;
    }

    let baseCost = 0;
    let riskLevel = '低';
    let isLegal = true;

    if (year < 1957) {
        baseCost = 10; riskLevel = '高'; isLegal = false;
    } else if (year < 1971) {
        baseCost = 15; riskLevel = '中'; isLegal = pregnancyMonth <= 3;
    } else {
        baseCost = year < 1990 ? 20 : 50;
        riskLevel = pregnancyMonth <= 3 ? '低' : '中';
        isLegal = true;
    }

    const cost = Math.floor(baseCost * (1 + pregnancyMonth * 0.3));

    let html = `
    <div style="text-align:center;margin-bottom:15px;">
        <div style="font-size:40px;">⚠️</div>
        <div style="font-size:14px;font-weight:bold;color:var(--danger);margin-top:8px;">
            ${isMale ? `和她商量终止妊娠` : '考虑终止妊娠'}
        </div>
    </div>
    <div style="padding:12px;background:#fff8f0;border-radius:8px;margin-bottom:15px;font-size:11px;line-height:1.8;">
        <div style="color:#a08050;">📋 当前情况：</div>
        <div style="margin-top:6px;color:#666;">
            • 怀孕时间：${pregnancyMonth}个月<br>
            • 费用估算：约${cost}元<br>
            • 风险等级：${riskLevel}<br>
            • 已有孩子：${childCount}个
        </div>
    </div>
    ${!isLegal ? `<div style="padding:10px;background:#fff5f5;border-radius:8px;margin-bottom:15px;font-size:10px;color:#a05050;">
        ⚠️ ${year}年这个操作风险很大，可能找不到正规医院，要小心...
    </div>` : ''}
    <div style="padding:10px;background:#f8f8f8;border-radius:8px;margin-bottom:15px;font-size:10px;color:#888;line-height:1.7;">
        💡 可能的后果：<br>
        • 身体需要恢复时间<br>
        • ${isMale ? '她的' : '你的'}心情会受影响<br>
        • ${isMale ? '和她的关系可能受影响' : '和他的关系可能受影响'}<br>
        ${riskLevel === '高' ? '• <span style="color:#a05050;">有并发症风险</span><br>' : ''}
    </div>
    <div style="font-size:11px;color:#666;text-align:center;">确定要这么做吗？</div>`;

    document.getElementById('event-modal-title').textContent = '⚠️ 重要决定';
    document.getElementById('event-modal-body').innerHTML = html;
    document.getElementById('event-modal-footer').innerHTML = `
    <button class="btn secondary" onclick="closeModal('event-modal')">算了</button>
    <button class="btn" style="background:var(--danger);" onclick="confirmAbortion(${cost}, '${riskLevel}', ${isLegal})">确定</button>`;
    openModal('event-modal');
}

// ========================================
// 确认终止妊娠
// ========================================
async function confirmAbortion(cost, riskLevel, isLegal) {
    const g = gc();
    const isMale = GAME_STATE?.player_gender === 'male';
    const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
    const year = GAME_STATE.game_info?.year || 1985;
    const pregnancyMonth = femalePerson?.pregnancy_month || 1;

    if ((GAME_STATE.game_info?.savings || 0) < cost) { showToast('钱不够！'); return; }
    closeModal('event-modal');

    GAME_STATE.game_info.savings -= cost;

    const complicationRate = riskLevel === '高' ? 0.25 : (riskLevel === '中' ? 0.1 : 0.05);
    const hasComplication = Math.random() < complicationRate;

    femalePerson.pregnancy_status = '无';
    femalePerson.pregnancy_month = 0;
    femalePerson.postpartum_month = 0;
    femalePerson.recovery_from_abortion = 3;

    if (isMale) {
        GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) - Math.floor(Math.random() * 10) - 5);
        GAME_STATE.wife.mood_value = Math.max(0, (GAME_STATE.wife.mood_value || 50) - Math.floor(Math.random() * 20) - 10);
    } else {
        GAME_STATE.you.mood_value = Math.max(0, (GAME_STATE.you.mood_value || 50) - Math.floor(Math.random() * 20) - 10);
        if (Math.random() < 0.3) {
            GAME_STATE.relationship.love_value = Math.max(0, (GAME_STATE.relationship.love_value || 50) - Math.floor(Math.random() * 10) - 3);
        }
    }

    if (hasComplication) {
        if (!femalePerson.health_detail) femalePerson.health_detail = { diseases: [] };
        if (!femalePerson.health_detail.diseases) femalePerson.health_detail.diseases = [];
        femalePerson.health_detail.diseases.push('术后身体虚弱');
        femalePerson.health = '虚弱';
    }

    const prompt = `${isMale ? '玩家和妻子' : '玩家'}决定终止妊娠。背景：年份${year}年，怀孕${pregnancyMonth}个月，方式${isLegal ? '正规医院' : '私人诊所'}，结果${hasComplication ? '有并发症需调养' : '过程还算顺利'}，花费${cost}元。生成剧情（100-150字），第二人称视角。返回JSON：{"title":"标题","content":"剧情","partner_words":"${isMale ? '她' : '他'}说的话","doctor_advice":"医生叮嘱","your_feeling":"感受"}`;

    const result = await callAISimple(prompt, '💊 处理中...');

    if (result) {
        updateStatusBar();
        saveGameState();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        if (result.partner_words) {
            content += `<div style="margin-top:10px;padding:10px;background:#fff8f0;border-radius:8px;font-size:11px;">
            <span style="color:#c08030;">${isMale ? `${g.partnerEmoji} ${GAME_STATE.wife?.name || '她'}` : `${g.partnerEmoji} ${GAME_STATE.husband?.name || '他'}`}：</span>"${result.partner_words}"</div>`;
        }
        if (result.doctor_advice) {
            content += `<div style="margin-top:8px;padding:10px;background:#f0f8ff;border-radius:8px;font-size:11px;color:#6080a0;">👨‍⚕️ ${result.doctor_advice}</div>`;
        }
        content += `<div style="margin-top:12px;padding:10px;background:#fff5f5;border-radius:8px;font-size:11px;color:#888;">
        💰 花费：${cost}元<br>💊 需要休养3个月<br>
        ${hasComplication ? '<span style="color:var(--danger);">⚠️ 身体比较虚弱，要好好调养</span>' : ''}</div>`;
        if (result.your_feeling) {
            content += `<div style="margin-top:8px;font-size:11px;color:#888;font-style:italic;">💭 ${result.your_feeling}</div>`;
        }
        showSimpleModal(result.title || '艰难的决定', content);
    } else {
        GAME_STATE.game_info.savings += cost;
        femalePerson.pregnancy_status = '怀孕' + pregnancyMonth + '个月';
        femalePerson.pregnancy_month = pregnancyMonth;
        updateStatusBar();
    }
}

// ========================================
// 计划生育政策
// ========================================
function checkBirthPolicy() {
    const year = GAME_STATE.game_info?.year || 1985;
    const childCount = (GAME_STATE.family?.children || []).length;
    const locationType = GAME_STATE.game_info?.location?.type || '城市';
    const isRural = locationType === '农村' || locationType === '乡镇';
    const noOneChildRegions = ['香港', '澳门', '台湾'];
    const locationCity = GAME_STATE.game_info?.location?.city || '';
    if (noOneChildRegions.some(r => locationCity.includes(r))) {
        return { allowed: true, policy: '无限制', fine: 0 };
    }

    if (year < 1971) return { allowed: true, policy: '鼓励生育', fine: 0 };

    if (year >= 1971 && year < 1980) {
        if (childCount >= 3) return { allowed: false, policy: '三个多了', fine: 50 + (year - 1971) * 10 };
        return { allowed: true, policy: '两个正好', fine: 0 };
    }

    if (year >= 1980 && year < 2016) {
        if (isRural) {
            if (childCount === 0) return { allowed: true, policy: '可以生育', fine: 0 };
            else if (childCount === 1) {
                const firstChild = GAME_STATE.family.children[0];
                if (firstChild.gender === '女') return { allowed: true, policy: '农村二胎政策', fine: 0 };
                else return { allowed: false, policy: '超生', fine: calculateFine(year, 2) };
            } else return { allowed: false, policy: '超生', fine: calculateFine(year, childCount + 1) };
        } else {
            if (childCount === 0) return { allowed: true, policy: '可以生育', fine: 0 };
            else return { allowed: false, policy: '超生', fine: calculateFine(year, childCount + 1) };
        }
    }

    if (year >= 2016) {
        if (childCount < 2) return { allowed: true, policy: '二孩政策', fine: 0 };
        else return { allowed: false, policy: '超生', fine: calculateFine(year, childCount + 1) };
    }

    return { allowed: true, policy: '无限制', fine: 0 };
}

function calculateFine(year, childNumber) {
    const baseFine = year < 1990 ? 500 : (year < 2000 ? 2000 : 10000);
    return baseFine * (childNumber - 1);
}

// ========================================
// 计生警告
// ========================================
function showBirthPolicyWarning() {
    const policy = checkBirthPolicy();
    if (!policy.allowed) {
        const year = GAME_STATE.game_info?.year || 1985;
        let html = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">⚠️</div>
            <div style="font-size:14px;font-weight:bold;color:var(--danger-color);margin-top:8px;">计划生育政策提醒</div>
        </div>
        <div style="font-size:12px;color:#666;line-height:1.8;margin-bottom:15px;">
            根据当前政策，你已经不能再生育了。<br>如果超生，将面临：
        </div>
        <div style="padding:12px;background:#fff5f5;border-radius:8px;margin-bottom:15px;">
            <div style="font-size:12px;color:var(--danger-color);">
                💰 罚款：约 ${policy.fine} 元<br>
                ${year < 2000 ? '👔 可能影响工作（开除公职）<br>' : ''}
                ${year < 1990 ? '🏠 可能被强制措施' : ''}
            </div>
        </div>
        <div style="font-size:11px;color:#888;">你确定要冒险吗？</div>`;

        document.getElementById('event-modal-title').textContent = '⚠️ 计划生育';
        document.getElementById('event-modal-body').innerHTML = html;
        document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn secondary" onclick="closeModal('event-modal')">算了</button>
        <button class="btn" style="background:var(--danger-color);" onclick="closeModal('event-modal');riskPregnancy()">冒险</button>`;
        openModal('event-modal');
        return true;
    }
    return false;
}

function riskPregnancy() {
    GAME_STATE.you.birth_strategy = 'trying';
    GAME_STATE.you.risking_overpopulation = true;
    showToast('已设置为努力造人（有超生风险）');
}

// ========================================
// 超生处罚
// ========================================
async function handleOverpopulationPenalty() {
    const policy = checkBirthPolicy();
    if (policy.allowed) return;

    const year = GAME_STATE.game_info?.year || 1985;
    const fine = policy.fine;

    GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - fine);

    let lostJob = false;
    if (year < 1995 && GAME_STATE.you.job && !GAME_STATE.you.job.includes('农民')) {
        if (Math.random() < 0.5) {
            lostJob = true;
            GAME_STATE.you.previous_job = GAME_STATE.you.job;
            GAME_STATE.you.job = '无业（因超生被开除）';
            GAME_STATE.you.salary = 0;
        }
    }

    const prompt = buildPrompt('event', {
        type: 'overpopulation',
        extra: { fine, lostJob }
    });

    const result = await callAISimple(prompt, '计生办来人了...');

    if (result) {
        GAME_STATE.you.risking_overpopulation = false;
        saveGameState();
        updateStatusBar();

        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        content += `<div style="margin-top:12px;padding:10px;background:#fff5f5;border-radius:8px;"><div style="font-size:12px;color:var(--danger);margin-bottom:6px;">处罚结果：</div><div style="font-size:11px;color:#666;">💰 罚款：${fine}元${lostJob ? '<br>👔 被单位开除' : ''}</div></div>`;

        showSimpleModal(`⚠️ ${result.title}`, content, `<button class="btn" onclick="closeModal('event-modal')">唉...</button>`);
    }
}

// ========================================
// 每月处理孩子事件
// ========================================
function processChildrenMonthly() {
    const children = GAME_STATE.family?.children || [];
    if (children.length === 0) return;

    children.forEach((child, idx) => {
        const age = getChildAge(child);

        updateChildEducation(child, age);

        if (GAME_STATE.game_info?.month === 1) {
            child.rebellion_checked_this_year = false;
            child.early_love_checked = false;
        }

        const problem = checkTeenProblems(child, age);
        if (problem === 'rebellion') {
            if (!GAME_STATE.pending_child_events) GAME_STATE.pending_child_events = [];
            GAME_STATE.pending_child_events.push({ type: 'rebellion', childIdx: idx });
        }
        if (problem === 'early_love') {
            if (!GAME_STATE.pending_child_events) GAME_STATE.pending_child_events = [];
            GAME_STATE.pending_child_events.push({ type: 'early_love', childIdx: idx });
        }
    });

    processInterestClasses();
}

// ========================================
// 更新教育状态
// ========================================
function updateChildEducation(child, age) {
    const year = GAME_STATE.game_info?.year || 1985;

    const locationCity = GAME_STATE.game_info?.location?.city || '';
    const isHKMTW = ['香港', '澳门', '台湾'].some(r => locationCity.includes(r));

    if (year >= 1966 && year <= 1968 && age >= 6 && !isHKMTW) {
        child.study_status = '停课闹革命';
        return;
    }
    if (year >= 1969 && year <= 1976 && age >= 6 && !isHKMTW) {
        if (!child.study_status?.includes('复课')) {
            child.study_status = (child.study_status || '') + '（复课）';
        }
    }

    // ✅ 已毕业/工作/下乡的不再处理
    if (['work', 'xiaxiang', 'graduated'].includes(child.education_level)) {
        return;
    }

    // ✅ 技校自动毕业（3年）
    if (child.education_level === 'tech') {
        if (!child.tech_start_age) child.tech_start_age = age;
        const techYear = age - child.tech_start_age + 1;
        if (techYear >= 1 && techYear <= 3) {
            child.study_status = `技校第${techYear}年`;
        }
        if (techYear > 3) {
            child.education_level = 'work';
            child.study_status = '技校毕业，已参加工作';
        }
        return;
    }

    // === 升学逻辑 ===
    if (!child.education_level || child.education_level === 'none') {
        if (age >= 3 && age < 6) {
            child.education_level = 'kindergarten';
            child.study_status = '上幼儿园';
        } else if (age >= 6) {
            child.education_level = 'primary';
            child.study_status = '小学一年级';
        }
    } else if (child.education_level === 'kindergarten' && age >= 6) {
        child.education_level = 'primary';
        child.study_status = '小学一年级';
    } else if (child.education_level === 'primary' && age >= 12) {
        child.education_level = 'middle';
        child.study_status = '初中一年级';
    } else if (child.education_level === 'middle' && age >= 15) {
        // ✅ 修复：只设一次，显示"初中毕业"
        if (!child.pending_education_choice) {
            child.pending_education_choice = 'middle_graduate';
            child.study_status = '初中毕业，等待选择';
        }
        return; // ✅ 直接返回，不要再覆盖 study_status
    } else if (child.education_level === 'high' && age >= 18) {
        if (!child.pending_education_choice) {
            child.pending_education_choice = 'high_graduate';
            child.study_status = '高中毕业，等待选择';
        }
        return; // ✅ 直接返回
    }

    // === 年级显示（只在正常在读时更新）===
    // ✅ 加了 pending_education_choice 检查，有待选择时不覆盖
    if (child.pending_education_choice) return;

    if (child.education_level === 'primary') {
        const grade = age - 5;
        if (grade >= 1 && grade <= 6) {
            child.study_status = `小学${['一', '二', '三', '四', '五', '六'][grade - 1]}年级`;
        }
    } else if (child.education_level === 'middle') {
        const grade = age - 11;
        if (grade >= 1 && grade <= 3) {
            child.study_status = `初${['一', '二', '三'][grade - 1]}`;
        }
    } else if (child.education_level === 'high') {
        const grade = age - 14;
        if (grade >= 1 && grade <= 3) {
            child.study_status = `高${['一', '二', '三'][grade - 1]}`;
        }
    } else if (child.education_level === 'college') {
        const grade = age - 17;
        if (grade >= 1 && grade <= 4) {
            child.study_status = `大${['一', '二', '三', '四'][grade - 1]}`;
        }
        if (grade > 4) {
            child.education_level = 'work';
            child.study_status = '大学毕业';
        }
    }
}

// ========================================
// 生成成绩
// ========================================
function generateChildGrade(child) {
    const intelligence = child.talent?.intelligence || 50;
    const hasInterestClass = (child.interest_classes?.length || 0) > 0;

    // ✅ 修复：智力占70%权重，随机只占30%，结果稳定得多
    let baseScore = intelligence * 0.7 + Math.random() * 30;
    if (hasInterestClass) baseScore += 5;
    if (child.is_key_school) baseScore += 8;

    const relation = child.relationship_with_parents || 50;
    if (relation >= 70) baseScore += 5;
    else if (relation < 30) baseScore -= 8;

    if (child.is_rebellious) baseScore -= 10;
    if (child.has_early_love) baseScore -= 5;

    baseScore = Math.max(10, Math.min(100, Math.round(baseScore)));

    if (baseScore >= 85) return { score: baseScore, level: '优秀', icon: '🌟' };
    if (baseScore >= 70) return { score: baseScore, level: '良好', icon: '👍' };
    if (baseScore >= 55) return { score: baseScore, level: '中等', icon: '📝' };
    if (baseScore >= 40) return { score: baseScore, level: '及格', icon: '😐' };
    return { score: baseScore, level: '不及格', icon: '😰' };
}


// ========================================
// 教育选择弹窗
// ========================================
function showChildEducation(childIdx) {
    const children = GAME_STATE.family?.children || GAME_STATE.children || [];
    const child = children[childIdx];
    if (!child) return;

    const age = getChildAge(child);
    const year = GAME_STATE.game_info?.year || 1985;
    const pending = child.pending_education_choice;
    const grade = generateChildGrade(child);

    let options = '';

    if (pending === 'middle_graduate') {
        // ✅ 初中毕业选择
        options = `
            <div style="margin-bottom:15px;font-size:12px;color:#666;">
                ${child.name}初中毕业了！成绩：${grade.level}（${Math.round(grade.score)}分）
            </div>
            <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'high_school')">📚 继续读高中（准备高考）</button>
            <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'tech_school')">🔧 读技校/中专（学门手艺）</button>
            <button class="btn secondary" style="width:100%;" onclick="makeEducationChoice(${childIdx}, 'work_early')">💼 早点工作（赚钱补贴家用）</button>
        `;
    } else if (pending === 'high_graduate') {
        // ✅ 高中毕业选择
        if (year < 1977) {
            options = `
                <div style="margin-bottom:15px;font-size:12px;color:#666;">${child.name}高中毕业了，现在没有高考，你打算：</div>
                <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'xiaxiang')">🌾 响应号召下乡插队</button>
                <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'jieban')">🏭 接班进你的单位</button>
                <button class="btn secondary" style="width:100%;" onclick="makeEducationChoice(${childIdx}, 'zhaogong')">💼 想办法找个招工名额</button>
            `;
        } else {
            const attempts = child.gaokao_attempts || 0;
            options = `
                <div style="margin-bottom:15px;font-size:12px;color:#666;">
                    ${child.name}高中毕业了，成绩：${grade.level}（${Math.round(grade.score)}分）
                    <br>智力：${child.talent?.intelligence || 50}/100
                    ${attempts > 0 ? `<br>已考过${attempts}次高考` : ''}
                </div>
                <button class="btn" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'gaokao')">📚 参加高考${attempts > 0 ? '（复读再考）' : ''}</button>
                <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'work')">💼 不考了，直接工作</button>
                ${year >= 1985 ? `<button class="btn secondary" style="width:100%;" onclick="makeEducationChoice(${childIdx}, 'business')">💰 下海经商</button>` : ''}
            `;
        }
    } else if (pending === 'gaokao_failed') {
        // ✅ 高考落榜后的选择
        const attempts = child.gaokao_attempts || 1;
        options = `
            <div style="margin-bottom:15px;font-size:12px;color:#666;">
                ${child.name}高考落榜了（第${attempts}次）...
                ${attempts < 3 ? '还可以复读再考。' : ''}
            </div>
            ${attempts < 3 ? `
                <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'gaokao')">📚 复读再考（第${attempts + 1}次）</button>
            ` : ''}
            <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'work')">💼 算了，去工作</button>
            <button class="btn secondary" style="width:100%;margin-bottom:8px;" onclick="makeEducationChoice(${childIdx}, 'tech_school')">🔧 去读技校</button>
            ${year >= 1985 ? `<button class="btn secondary" style="width:100%;" onclick="makeEducationChoice(${childIdx}, 'business')">💰 下海经商</button>` : ''}
        `;
    } else {
        // ✅ 通用：根据年龄显示
        options = `
            <div style="text-align:center;padding:20px;color:#888;font-size:12px;">
                ${child.name}目前没有需要做的教育决定
            </div>
        `;
    }

    document.getElementById('event-modal-title').textContent = `🎓 ${child.name}的教育`;
    document.getElementById('event-modal-body').innerHTML = options;
    document.getElementById('event-modal-footer').innerHTML = `<button class="btn secondary" onclick="closeModal('event-modal')">取消</button>`;
    openModal('event-modal');
}


// ========================================
// 做教育决定
// ========================================
async function makeEducationChoice(childIdx, choice) {
    closeModal('event-modal');

    const children = GAME_STATE.family?.children || [];
    const child = children[childIdx];
    if (!child) return;
    const year = GAME_STATE.game_info?.year || 1985;

    const intelligence = child.talent?.intelligence || 50;
    let successRate = 50;
    successRate += Math.min((GAME_STATE.you?.work_years || 0) * 3, 20);

    const charm = GAME_STATE.you?.charm || 50;
    if (charm >= 70) successRate += 10;
    if (charm >= 90) successRate += 10;

    const classInfluence = getClassInfluence('job');
    successRate = Math.floor(successRate * classInfluence.modifier);

    if (choice === 'gaokao') successRate = intelligence * 0.8 + (Math.random() * 20);
    else if (choice === 'key_school') successRate = (intelligence * 0.6 + (child.talent?.emotion || 50) * 0.4) * 0.8;
    else if (choice === 'tech_school') successRate = 85;
    else if (choice === 'high_school') successRate = 80;

    const isSuccess = Math.random() * 100 < successRate;

    // ✅ 关键修复：立即清除 pending，防止重复触发
    child.pending_education_choice = null;

    // ✅ 关键修复：根据选择立即更新 education_level 和 study_status
    switch (choice) {
        case 'high_school':
            child.education_level = 'high';
            child.study_status = '高一';
            break;
                case 'tech_school':
            child.education_level = 'tech';
            child.study_status = '技校第1年';
            child.tech_start_age = getChildAge(child);  // ✅ 记录入学年龄，否则updateChildEducation算不准毕业时间
            break;

        case 'work_early':
        case 'work':
            child.education_level = 'work';
            child.study_status = '已参加工作';
            break;
        case 'business':
            child.education_level = 'work';
            child.study_status = '经商';
            break;
        case 'xiaxiang':
            child.education_level = 'xiaxiang';
            child.study_status = '下乡插队';
            break;
        case 'jieban':
            child.education_level = 'work';
            child.study_status = '接班进厂';
            break;
        case 'zhaogong':
            child.education_level = 'work';
            child.study_status = '招工进厂';
            break;
        case 'gaokao':
            if (!child.gaokao_attempts) child.gaokao_attempts = 0;
            child.gaokao_attempts += 1;
            if (isSuccess) {
                child.education_level = 'college';
                child.study_status = '考上大学';
            } else {
                child.study_status = '高考落榜';
                // 最多考3次
                if (child.gaokao_attempts < 3) {
                    child.pending_education_choice = 'gaokao_failed';
                } else {
                    child.education_level = 'work';
                    child.study_status = '多次落榜，参加工作';
                }
            }
            break;
        case 'normal_school':
        case 'key_school':
        case 'extra_class':
            // 不改变教育级别，只是加成
            if (choice === 'key_school' && isSuccess) {
                child.is_key_school = true;
                child.study_status = (child.study_status || '') + '（重点）';
            }
            break;
    }

    // 保存状态
    saveGameState();

    const prompt = buildPrompt('event', {
        type: 'education_choice',
        extra: { child, choice, isSuccess }
    });

    const result = await callAISimple(prompt, '做决定中...');

    if (result) {
        // ✅ 不再依赖AI返回education_change，上面已经处理了
        if (result.money_cost) {
            GAME_STATE.game_info.savings = Math.max(0, (GAME_STATE.game_info.savings || 0) - result.money_cost);
        }
        updateStatusBar();
        saveGameState();
        showEventModal(result.title, result.content, null, null, null, result.money_cost ? -result.money_cost : null, result.your_feeling);
    }
}


// ========================================
// 高考
// ========================================
async function takeGaokao(childIdx) {
    const child = GAME_STATE.family.children[childIdx];
    const year = GAME_STATE.game_info?.year || 1985;
    if (year < 1977) { showToast('现在没有高考'); return; }

    const intelligence = child.talent?.intelligence || 50;
    let admitRate = intelligence * 0.8 + Math.random() * 20;
    if (child.interest_classes?.some(c => c.includes('奥数') || c.includes('英语'))) admitRate += 10;

    const isAdmitted = admitRate >= 65;
    const isKeyUniversity = admitRate >= 85;

    const prompt = buildPrompt('event', {
        type: 'gaokao',
        extra: { child, isAdmitted, isKeyUniversity }
    });

    const result = await callAISimple(prompt, '📚 高考中...');

    if (result) {
                if (!child.gaokao_attempts) child.gaokao_attempts = 0;
        child.gaokao_attempts += 1;

        if (isAdmitted) {
            child.education_level = 'college';
            child.study_status = '大学新生';
            child.university = result.university_name || '某大学';
            child.is_key_university = isKeyUniversity;
            child.pending_education_choice = null;  // ✅ 考上了，清除待选择
            GAME_STATE.you.mood_value = Math.min(100, (GAME_STATE.you.mood_value || 50) + 20);
            checkAchievements();
        } else {
            child.study_status = '高考落榜';
            if (child.gaokao_attempts < 3) {
                child.pending_education_choice = 'gaokao_failed';  // ✅ 可以复读
            } else {
                child.education_level = 'work';
                child.study_status = '多次落榜，参加工作';
                child.pending_education_choice = null;  // ✅ 考3次了，不能再考
            }
        }
    
        saveGameState();


        let content = `<div style="line-height:1.9;font-size:12px;">${formatContent(result.content)}</div>`;
        if (isAdmitted) {
            content += `<div style="margin-top:12px;padding:12px;background:linear-gradient(135deg,#fff8e0,#fff0c0);border-radius:10px;text-align:center;"><div style="font-size:24px;">🎓</div><div style="font-size:14px;font-weight:bold;color:#c08030;margin-top:4px;">考上了${result.university_name || '大学'}！</div>${isKeyUniversity ? '<div style="font-size:11px;color:#a06020;">重点大学！</div>' : ''}</div>`;
        }
        content += `<div style="margin-top:10px;padding:10px;background:#f8f8f8;border-radius:8px;font-size:11px;color:#888;">👨‍👩‍👧 ${result.family_reaction}</div>`;

        showSimpleModal(`📚 ${result.title}`, content, `<button class="btn ${isAdmitted ? 'glow' : ''}" onclick="closeModal('event-modal')">${isAdmitted ? '太棒了！' : '继续努力'}</button>`);
    }
}



function safeJSONParse(str) {
                if (!str || typeof str !== 'string') return null;
                try {
                    let s = String(str).trim();

                    // 1. 去除各种思考标签
                    s = s.replace(/<thinking>[\s\S]*?<\/thinking>/gi, '').trim();
                    s = s.replace(/<\|thinking\|>[\s\S]*?<\|\/thinking\|>/gi, '').trim();
                    s = s.replace(/^\*\*Thinking[\s\S]*?\*\*/gi, '').trim();

                    // 2. 去除非JSON前缀文字
                    if (!s.startsWith('{') && !s.startsWith('```')) {
                        const braceIdx = s.indexOf('{');
                        if (braceIdx > 0) {
                            s = s.substring(braceIdx);
                        }
                    }

                    // 3. 去掉 ```json / ``` 包裹
                    if (s.startsWith('```')) {
                        s = s.replace(/^```json/i, '').replace(/^```/, '').trim();
                    }
                    if (s.endsWith('```')) {
                        s = s.slice(0, -3).trim();
                    }

                    // 4. 直接尝试解析（最优先！大部分情况在这里就成功了）
                    const tryParse = (text) => {
                        if (!text) return null;
                        try { return JSON.parse(text); } catch { return null; }
                    };

                    let result = tryParse(s);
                    if (result) return result;

                    // 5. 状态机提取第一个完整 {...}
                    const firstBrace = s.indexOf('{');
                    if (firstBrace !== -1) {
                        let depth = 0;
                        let inString = false;
                        let escapeNext = false;
                        let endIndex = -1;

                        for (let i = firstBrace; i < s.length; i++) {
                            const ch = s[i];
                            if (escapeNext) { escapeNext = false; continue; }
                            if (ch === '\\') { escapeNext = true; continue; }
                            if (ch === '"') { inString = !inString; }
                            if (inString) continue;
                            if (ch === '{') depth++;
                            if (ch === '}') {
                                depth--;
                                if (depth === 0) { endIndex = i; break; }
                            }
                        }

                        if (endIndex !== -1) {
                            const jsonSlice = s.slice(firstBrace, endIndex + 1);
                            result = tryParse(jsonSlice);
                            if (result) return result;
                        }

                        // JSON不完整，尝试补全
                        if (depth > 0) {
                            console.warn(`JSON不完整，缺少 ${depth} 个 }，尝试补全...`);
                            result = tryRepairIncompleteJSON(s.slice(firstBrace));
                            if (result) {
                                console.log('✅ JSON补全成功');
                                return result;
                            }
                        }
                    }

                    // 6. 修复常见错误（尾逗号等）
                    const fixJsonErrors = (text) => {
                        let fixed = text;
                        fixed = fixed.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]+/g, ' ');
                        fixed = fixed.replace(/,(\s*[}\]])/g, '\$1');
                        fixed = fixed.replace(/([{[])\s*,/g, '\$1');
                        fixed = fixed.replace(/,+/g, ',');
                        return fixed;
                    };

                    result = tryParse(fixJsonErrors(s));
                    if (result) return result;

                    // 7. 首尾截取尝试
                    const jsonStart = s.indexOf('{');
                    const jsonEnd = s.lastIndexOf('}');
                    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
                        let jsonCandidate = s.slice(jsonStart, jsonEnd + 1);
                        jsonCandidate = jsonCandidate.replace(/,(\s*[}\]])/g, '\$1');
                        result = tryParse(jsonCandidate);
                        if (result) return result;
                    }

                    // 8. 🆕 思考模型兜底：前面全失败了，才用"从后往前找最大JSON"
                    // 这样正常返回不会被误截取子对象
                    const allBracePositions = [];
                    for (let i = 0; i < s.length; i++) {
                        if (s[i] === '{') allBracePositions.push(i);
                    }

                    if (allBracePositions.length > 1) {
                        let bestResult = null;
                        let bestKeyCount = 0;

                        for (let pi = allBracePositions.length - 1; pi >= 0; pi--) {
                            const startIdx = allBracePositions[pi];
                            let dpth = 0, inStr = false, esc = false, endIdx = -1;
                            for (let i = startIdx; i < s.length; i++) {
                                const ch = s[i];
                                if (esc) { esc = false; continue; }
                                if (ch === '\\') { esc = true; continue; }
                                if (ch === '"') { inStr = !inStr; continue; }
                                if (inStr) continue;
                                if (ch === '{') dpth++;
                                if (ch === '}') { dpth--; if (dpth === 0) { endIdx = i; break; } }
                            }
                            if (endIdx !== -1) {
                                const candidate = s.slice(startIdx, endIdx + 1);
                                try {
                                    const parsed = JSON.parse(candidate);
                                    if (parsed && typeof parsed === 'object') {
                                        const keyCount = Object.keys(parsed).length;
                                        // 🆕 要求至少3个键，且优先选键最多的
                                        if (keyCount > bestKeyCount && keyCount >= 3) {
                                            bestResult = parsed;
                                            bestKeyCount = keyCount;
                                        }
                                    }
                                } catch (e) { /* 继续 */ }
                            }
                        }

                        if (bestResult && bestKeyCount >= 3) {
                            console.log(`✅ 思考模型兜底解析成功，JSON有${bestKeyCount}个键`);
                            return bestResult;
                        }
                    }

                    // 9. 从不完整JSON中提取字段构造对象
                    result = buildObjectFromBrokenJSON(s);
                    if (result && Object.keys(result).length > 3) {
                        console.log('✅ 从不完整JSON中重建对象成功');
                        return result;
                    }

                    // 10. 全失败
                    return null;
                } catch (e) {
                    console.error('JSON解析失败', e);
                    return null;
                }
            }
function tryRepairIncompleteJSON(jsonStr) {
            const tryParse = (text) => {
                try { return JSON.parse(text); } catch { return null; }
            };

            // 清理末尾不完整的内容
            let cleaned = jsonStr
                .replace(/,\s*"[^"]*"?\s*:\s*"[^"]*$/, '')      // 不完整的字符串值
                .replace(/,\s*"[^"]*"?\s*:\s*\[(?:[^\[\]]*)?$/, '') // 不完整的数组
                .replace(/,\s*"[^"]*"?\s*:\s*\{(?:[^{}]*)?$/, '')   // 不完整的对象  
                .replace(/,\s*"[^"]*"?\s*:\s*$/, '')            // 只有键没有值
                .replace(/,\s*"[^"]*"?\s*$/, '')                // 不完整的键
                .replace(/,\s*$/, '');                          // 末尾逗号

            // 重新计算需要补全的括号
            let braceCount = 0, bracketCount = 0;
            let inString = false, escape = false;
            for (const ch of cleaned) {
                if (escape) { escape = false; continue; }
                if (ch === '\\') { escape = true; continue; }
                if (ch === '"') { inString = !inString; continue; }
                if (inString) continue;
                if (ch === '{') braceCount++;
                if (ch === '}') braceCount--;
                if (ch === '[') bracketCount++;
                if (ch === ']') bracketCount--;
            }

            // 补全括号
            if (braceCount > 0 || bracketCount > 0) {
                cleaned += ']'.repeat(Math.max(0, bracketCount));
                cleaned += '}'.repeat(Math.max(0, braceCount));
            }

            let result = tryParse(cleaned);
            if (result) return result;

            // 更激进：逐步回退内容
            for (let cut = 30; cut < 800; cut += 30) {
                let truncated = jsonStr.slice(0, Math.max(50, jsonStr.length - cut));

                // 清理末尾
                truncated = truncated
                    .replace(/,\s*"[^"]*"?\s*:\s*"[^"]*$/, '')
                    .replace(/,\s*"[^"]*"?\s*:\s*\[?[^\]]*$/, '')
                    .replace(/,\s*"[^"]*"?\s*$/, '')
                    .replace(/,\s*$/, '');

                // 重新计算括号
                let bc = 0, bkc = 0;
                let inStr = false, esc = false;
                for (const ch of truncated) {
                    if (esc) { esc = false; continue; }
                    if (ch === '\\') { esc = true; continue; }
                    if (ch === '"') { inStr = !inStr; continue; }
                    if (inStr) continue;
                    if (ch === '{') bc++;
                    if (ch === '}') bc--;
                    if (ch === '[') bkc++;
                    if (ch === ']') bkc--;
                }

                truncated += ']'.repeat(Math.max(0, bkc));
                truncated += '}'.repeat(Math.max(0, bc));

                result = tryParse(truncated);
                if (result) return result;
            }

            return null;
        }
function extractJsonField(jsonStr, fieldName) {
                const pattern = new RegExp(`"${fieldName}"\\s*:\\s*`);
                const match = jsonStr.match(pattern);
                if (!match) return null;

                const startIdx = match.index + match[0].length;
                const firstChar = jsonStr[startIdx];

                if (firstChar === '{') {
                    return extractBalanced(jsonStr, startIdx, '{', '}');
                } else if (firstChar === '[') {
                    return extractBalanced(jsonStr, startIdx, '[', ']');
                } else if (firstChar === '"') {
                    return extractString(jsonStr, startIdx);
                } else {
                    return extractPrimitive(jsonStr, startIdx);
                }
            }

            function extractBalanced(str, startIdx, openChar, closeChar) {
                let depth = 0;
                let inString = false;
                let escape = false;

                for (let i = startIdx; i < str.length; i++) {
                    const ch = str[i];

                    if (escape) { escape = false; continue; }
                    if (ch === '\\') { escape = true; continue; }
                    if (ch === '"') { inString = !inString; continue; }
                    if (inString) continue;

                    if (ch === openChar) depth++;
                    if (ch === closeChar) {
                        depth--;
                        if (depth === 0) {
                            const content = str.slice(startIdx, i + 1);
                            try { return JSON.parse(content); } catch { return null; }
                        }
                    }
                }

                // 被截断了，尝试补全
                if (depth > 0) {
                    let content = str.slice(startIdx);
                    content = content
                        .replace(/,\s*"[^"]*"?\s*:\s*"[^"]*$/, '')
                        .replace(/,\s*"[^"]*"?\s*:\s*\{[^}]*$/, '')
                        .replace(/,\s*"[^"]*"?\s*:\s*\[[^\]]*$/, '')
                        .replace(/,\s*"[^"]*"?\s*:\s*$/, '')
                        .replace(/,\s*"[^"]*"?\s*$/, '')
                        .replace(/,\s*$/, '');

                    // 重新计算需要补的括号
                    let bc = 0, bkc = 0;
                    let inStr = false, esc = false;
                    for (const c of content) {
                        if (esc) { esc = false; continue; }
                        if (c === '\\') { esc = true; continue; }
                        if (c === '"') { inStr = !inStr; continue; }
                        if (inStr) continue;
                        if (c === '{') bc++;
                        if (c === '}') bc--;
                        if (c === '[') bkc++;
                        if (c === ']') bkc--;
                    }

                    content += ']'.repeat(Math.max(0, bkc));
                    content += '}'.repeat(Math.max(0, bc));

                    try { return JSON.parse(content); } catch { return null; }
                }

                return null;
            }

            function extractString(str, startIdx) {
                let escape = false;
                for (let i = startIdx + 1; i < str.length; i++) {
                    if (escape) { escape = false; continue; }
                    if (str[i] === '\\') { escape = true; continue; }
                    if (str[i] === '"') {
                        return str.slice(startIdx + 1, i).replace(/\\n/g, '\n').replace(/\\"/g, '"');
                    }
                }
                return str.slice(startIdx + 1).replace(/\\n/g, '\n').replace(/\\"/g, '"');
            }

            function extractPrimitive(str, startIdx) {
                let endIdx = startIdx;
                while (endIdx < str.length && !/[,}\]\n]/.test(str[endIdx])) {
                    endIdx++;
                }
                const value = str.slice(startIdx, endIdx).trim();

                if (value === 'true') return true;
                if (value === 'false') return false;
                if (value === 'null') return null;
                if (!isNaN(value) && value !== '') return Number(value);
                return value;
            }
function buildObjectFromBrokenJSON(s) {
                const obj = {};

                // 用状态机提取各字段
                const playerGender = extractJsonField(s, 'player_gender');
                if (playerGender) obj.player_gender = playerGender;

                const gameInfo = extractJsonField(s, 'game_info');
                if (gameInfo) obj.game_info = gameInfo;

                const you = extractJsonField(s, 'you');
                if (you) obj.you = you;

                const husband = extractJsonField(s, 'husband');
                if (husband) obj.husband = husband;

                const wife = extractJsonField(s, 'wife');
                if (wife) obj.wife = wife;

                const relationship = extractJsonField(s, 'relationship');
                if (relationship) obj.relationship = relationship;

                const home = extractJsonField(s, 'home');
                if (home) obj.home = home;

                const monthlyStory = extractJsonField(s, 'monthly_story');
                if (monthlyStory) obj.monthly_story = monthlyStory;

                const family = extractJsonField(s, 'family');
                if (family) obj.family = family;

                const changes = extractJsonField(s, 'changes');
                if (changes) obj.changes = changes;

                const randomFamilyInteractions = extractJsonField(s, 'random_family_interactions');
                if (randomFamilyInteractions) obj.random_family_interactions = randomFamilyInteractions;
                const randomInteractions = extractJsonField(s, 'random_interactions');
                if (randomInteractions) obj.random_interactions = randomInteractions;
                const randomTonightInteractions = extractJsonField(s, 'random_tonight_interactions');
                if (randomTonightInteractions) obj.random_tonight_interactions = randomTonightInteractions;
                const randomChildInteractions = extractJsonField(s, 'random_child_interactions');
                if (randomChildInteractions) obj.random_child_interactions = randomChildInteractions;



                console.log('🔧 状态机提取结果:', Object.keys(obj));

                // 只要提取到2个以上字段就算成功
                return Object.keys(obj).length >= 2 ? obj : null;
            }
function deepMergeGameState(oldState, newData) {
            // 完全由JS控制的字段，AI返回的直接忽略
            const jsControlledFields = ['achievements'];

            // 需要保护的固定字段（开局生成后不应该变）
            const protectedPersonFields = ['name', 'personality', 'appearance', 'family_background'];
            const protectedChildFields = ['name', 'gender', 'birth_year', 'birth_weight'];
            const protectedRelationshipFields = ['wedding_date', 'how_we_met', 'first_date', 'love_story'];
            const protectedLocationFields = ['province', 'city', 'district', 'type'];

            // 需要保护的数组字段（AI返回空数组时不覆盖）
            const protectedArrayFields = ['backpack', 'wardrobe', 'favor_ledger', 'letters', 'neighbors', 'gossip', 'husband_siblings', 'wife_siblings', 'my_siblings'];

            // 需要保护的数值字段（由JS计算，AI返回的忽略）
const jsCalculatedFields = ['savings', 'action_points'];

// 需要保护的工作相关字段（只能通过换工作/升职等专门功能修改）
const protectedJobFields = ['salary', 'job', 'job_level', 'work_years', 'laid_off', 'previous_job'];


            for (const key in newData) {
                if (newData[key] === null || newData[key] === undefined) continue;
                if (jsControlledFields.includes(key)) continue;

                // game_info 特殊处理
                if (key === 'game_info' && oldState.game_info) {
                    const oldSavings = oldState.game_info.savings;
                    const oldTickets = oldState.game_info.ticket_inventory;
                    // ✅ 改成 !== undefined，防止0被误判
                    const oldYear = oldState.game_info.year;
                    const oldMonth = oldState.game_info.month;
                    const oldLocation = oldState.game_info.location ? JSON.parse(JSON.stringify(oldState.game_info.location)) : null;

                    for (const gKey in newData.game_info) {
                        if (jsCalculatedFields.includes(gKey)) continue;
                        if (gKey === 'location' && oldLocation) continue;
                        // ✅ 年月不覆盖
                        if (gKey === 'year' || gKey === 'month' || gKey === 'date') continue;
                        oldState.game_info[gKey] = newData.game_info[gKey];
                    }

                    if (oldSavings !== undefined) oldState.game_info.savings = oldSavings;
                    if (oldTickets) oldState.game_info.ticket_inventory = oldTickets;
                    // ✅ 改成 !== undefined
                    if (oldYear !== undefined) oldState.game_info.year = oldYear;
                    if (oldMonth !== undefined) oldState.game_info.month = oldMonth;
                    if (oldLocation) oldState.game_info.location = oldLocation;
                    continue;
                }

                // you 特殊处理
                if (key === 'you' && oldState.you) {
                    const protected = {};
                    protectedPersonFields.forEach(f => { if (oldState.you[f] !== undefined) protected[f] = oldState.you[f]; });
                    const oldAge = oldState.you.age;
                    const oldSkills = oldState.you.skills ? [...oldState.you.skills] : [];

                    for (const yKey in newData.you) {
    if (yKey === 'age') continue;
    if (protectedPersonFields.includes(yKey)) continue;
    if (protectedJobFields.includes(yKey) && oldState.you[yKey] !== undefined) continue;
    if (yKey === 'skills') {

                            if (newData.you.skills && newData.you.skills.length > 0) {
                                if (!oldState.you.skills) oldState.you.skills = [];
                                newData.you.skills.forEach(newSkill => {
                                    const existIdx = oldState.you.skills.findIndex(s => s.name === newSkill.name);
                                    if (existIdx === -1) {
                                        oldState.you.skills.push(newSkill);
                                    } else if (newSkill.level > oldState.you.skills[existIdx].level) {
                                        oldState.you.skills[existIdx].level = newSkill.level;
                                    }
                                });
                            }
                        } else {
                            oldState.you[yKey] = newData.you[yKey];
                        }
                    }

                    Object.assign(oldState.you, protected);
                    if (oldAge !== undefined) oldState.you.age = oldAge;
                    continue;
                }

                // husband 特殊处理
                if (key === 'husband' && oldState.husband) {
                    const protected = {};
                    protectedPersonFields.forEach(f => { if (oldState.husband[f] !== undefined) protected[f] = oldState.husband[f]; });
                    const oldAge = oldState.husband.age;

                    for (const hKey in newData.husband) {
    if (hKey === 'age') continue;
    if (protectedPersonFields.includes(hKey)) continue;
    if (protectedJobFields.includes(hKey) && oldState.husband[hKey] !== undefined) continue;
    oldState.husband[hKey] = newData.husband[hKey];
}


                    Object.assign(oldState.husband, protected);
                    if (oldAge !== undefined) oldState.husband.age = oldAge;
                    continue;
                }

                // wife 特殊处理
                if (key === 'wife' && oldState.wife) {
                    const protected = {};
                    protectedPersonFields.forEach(f => { if (oldState.wife[f] !== undefined) protected[f] = oldState.wife[f]; });
                    const oldAge = oldState.wife.age;

                   for (const wKey in newData.wife) {
    if (wKey === 'age') continue;
    if (protectedPersonFields.includes(wKey)) continue;
    if (protectedJobFields.includes(wKey) && oldState.wife[wKey] !== undefined) continue;
    oldState.wife[wKey] = newData.wife[wKey];
}



                    Object.assign(oldState.wife, protected);
                    if (oldAge !== undefined) oldState.wife.age = oldAge;
                    continue;
                }

                // relationship 特殊处理
                if (key === 'relationship') {
                    if (!oldState.relationship) oldState.relationship = {};

                    const protected = {};
                    // 只有旧值存在且不为空时才保护
                    protectedRelationshipFields.forEach(f => {
                        if (oldState.relationship[f] !== undefined && oldState.relationship[f] !== null && oldState.relationship[f] !== '') {
                            protected[f] = oldState.relationship[f];
                        }
                    });

                    for (const rKey in newData.relationship) {
                        // 如果是保护字段且旧值已存在，就跳过
                        if (protectedRelationshipFields.includes(rKey) && protected[rKey]) continue;
                        oldState.relationship[rKey] = newData.relationship[rKey];
                    }

                    Object.assign(oldState.relationship, protected);
                    continue;
                }


                // family 特殊处理
                if (key === 'family' && oldState.family) {
                    const oldChildren = oldState.family.children ? JSON.parse(JSON.stringify(oldState.family.children)) : [];

                    for (const fKey in newData.family) {
                        if (fKey === 'children') {
                            if (newData.family.children && newData.family.children.length > 0) {
                                newData.family.children.forEach((newChild, idx) => {
                                    if (oldChildren[idx]) {
                                        // 更新已有孩子（保护固定字段）
                                        const protectedChild = {};
                                        protectedChildFields.forEach(f => { if (oldChildren[idx][f] !== undefined) protectedChild[f] = oldChildren[idx][f]; });
                                        const oldAge = oldChildren[idx].age;

                                        oldState.family.children[idx] = { ...oldChildren[idx], ...newChild };
                                        Object.assign(oldState.family.children[idx], protectedChild);
                                        if (oldAge) oldState.family.children[idx].age = oldAge;
                                    } else {
                                        // ✅ 新增保护：添加孩子前检查怀孕状态
                                        const isMale = oldState?.player_gender === 'male';
                                        const femalePerson = isMale ? oldState.wife : oldState.you;
                                        const pregnancyMonth = femalePerson?.pregnancy_month || 0;
                                        const pregnancyStatus = femalePerson?.pregnancy_status || '无';

                                        // 只有怀孕满9个月且状态正常才允许添加
                                        const canAdd = pregnancyMonth >= 9 &&
                                            pregnancyStatus &&
                                            pregnancyStatus !== '无' &&
                                            pregnancyStatus !== '坐月子';

                                        if (canAdd) {
                                            if (!oldState.family.children) oldState.family.children = [];
                                            oldState.family.children.push(newChild);
                                            console.log('✅ 允许添加孩子：', newChild.name);

                                            // 🆕 关键修复：记录生育时间，启动3年避孕期
                                            oldState.last_birth_year = oldState.game_info?.year || 1985;
                                            oldState.last_birth_month = oldState.game_info?.month || 1;

                                            // 🆕 同时设置产后状态
                                            const isMaleCheck = oldState.player_gender === 'male';
                                            const femaleCheck = isMaleCheck ? oldState.wife : oldState.you;
                                            if (femaleCheck) {
                                                femaleCheck.pregnancy_status = '坐月子';
                                                femaleCheck.pregnancy_month = 0;
                                                femaleCheck.postpartum_month = 1;
                                            }
                                        }
else {
                                            console.warn('🛡️ deepMerge保护：阻止添加孩子', {
                                                pregnancyMonth,
                                                pregnancyStatus,
                                                childName: newChild.name
                                            });
                                        }
                                    }
                                });
                            }
                        

                        } else if (fKey === 'in_laws' || fKey === 'parents') {
                            if (!oldState.family[fKey]) oldState.family[fKey] = {};
                            const oldData = oldState.family[fKey];
                            const newFamilyData = newData.family[fKey];

                            for (const memberKey in newFamilyData) {
                                if (['father_in_law', 'mother_in_law', 'father', 'mother'].includes(memberKey)) {
                                    if (!oldData[memberKey]) oldData[memberKey] = {};
                                    const oldMemberName = oldData[memberKey].name;
                                    const oldMemberAge = oldData[memberKey].age;
                                    const oldMemberPersonality = oldData[memberKey].personality;

                                    Object.assign(oldData[memberKey], newFamilyData[memberKey]);

                                    if (oldMemberName !== undefined) oldData[memberKey].name = oldMemberName;
                                    if (oldMemberAge !== undefined) oldData[memberKey].age = oldMemberAge;
                                    if (oldMemberPersonality !== undefined) oldData[memberKey].personality = oldMemberPersonality;
                                } else {
                                    oldData[memberKey] = newFamilyData[memberKey];
                                }
                            }
                        } else {
                            oldState.family[fKey] = newData.family[fKey];
                        }
                    }
                    continue;
                }

                // 兄弟姐妹保护
                if (['husband_siblings', 'wife_siblings', 'my_siblings'].includes(key)) {
                    if (!oldState[key] || oldState[key].length === 0) {
                        oldState[key] = newData[key];
                    }
                    continue;
                }

                // 保护的数组字段
                if (protectedArrayFields.includes(key)) {
                    if (Array.isArray(newData[key]) && newData[key].length > 0) {
                        oldState[key] = newData[key];
                    }
                    continue;
                }

                // 普通对象递归合并
                if (typeof newData[key] === 'object' && !Array.isArray(newData[key])) {
                    if (!oldState[key]) oldState[key] = {};
                    deepMergeGameState(oldState[key], newData[key]);
                } else {
                    oldState[key] = newData[key];
                }
            }

            return oldState;
        }

function showStreamingCard(tipText) {
                const content = document.getElementById('main-content');

                // 移除旧的流式卡片
                cleanupStreamingCard();

                // ✅ 滚动到顶部
                content.scrollTop = 0;

                const streamCard = document.createElement('div');
                streamCard.id = 'streaming-card';
                streamCard.className = 'card';
                streamCard.style.cssText = 'background:linear-gradient(135deg,#fff8f5,#fff0f0);border:2px solid var(--highlight-color);position:relative;overflow:hidden;';
                streamCard.innerHTML = `
        <div class="card-title">
            <span class="icon">✨</span>
            <span>故事展开中...</span>
            <span class="stream-timer" id="stream-timer" style="margin-left:auto;font-size:10px;color:#999;">0秒</span>
        </div>
        <div id="stream-content" style="font-size:12px;line-height:1.9;min-height:80px;color:var(--text-color);">
            <div style="text-align:center;padding:20px;color:#ccc;">
                <div style="font-size:20px;margin-bottom:8px;">💭</div>
                <div>${tipText || '正在构思剧情...'}</div>
            </div>
        </div>
    `;

                content.insertBefore(streamCard, content.firstChild);

                // 计时器
                let streamSeconds = 0;
                window.streamCardTimerId = setInterval(() => {
                    streamSeconds++;
                    const timerEl = document.getElementById('stream-timer');
                    if (timerEl) timerEl.textContent = streamSeconds + '秒';
                }, 1000);
            }
function applyAIResponse(aiData) {
                if (!GAME_STATE) return;
                const savedSavings = GAME_STATE.game_info?.savings;
                if (aiData.game_info) {
                    delete aiData.game_info.year;
                    delete aiData.game_info.month;
                    delete aiData.game_info.date;
                    delete aiData.game_info.savings;  // 🆕 也删掉savings，不让AI直接覆盖
                }
                const isMale = GAME_STATE?.player_gender === 'male'; 
                const partnerObj = isMale ? GAME_STATE.wife : GAME_STATE.husband; 
                // 🆕 只在产后保护期内才阻止AI修改怀孕状态
                // 不用 canGetPregnantNow()，因为它在已怀孕时也返回false
                const shouldBlockPregnancy = (() => {
                    // 检查3年避孕期
                    if (GAME_STATE.last_birth_year && GAME_STATE.last_birth_month) {
                        const year = GAME_STATE.game_info?.year || 1985;
                        const month = GAME_STATE.game_info?.month || 1;
                        const monthsSince = (year - GAME_STATE.last_birth_year) * 12 +
                            (month - GAME_STATE.last_birth_month);
                        if (monthsSince < 36) return true;
                    }
                    // 检查有3岁以下孩子
                    const children = GAME_STATE.family?.children || [];
                    for (const c of children) {
                        const age = typeof c.age === 'number' ? c.age : (parseInt(String(c.age)) || 999);
                        if (age < 3) return true;
                    }
                    return false;
                })();

                if (shouldBlockPregnancy) {
                    if (aiData.you) {
                        delete aiData.you.pregnancy_status;
                        delete aiData.you.pregnancy_month;
                    }
                    if (aiData.wife) {
                        delete aiData.wife.pregnancy_status;
                        delete aiData.wife.pregnancy_month;
                    }
                    if (aiData.husband) {
                        delete aiData.husband.pregnancy_status;
                        delete aiData.husband.pregnancy_month;
                    }
                    console.log('🛡️ applyAIResponse：产后保护期，阻止AI修改怀孕状态');
                }


                


                // ✅ 新增：兼容diary的多种位置
                if (aiData.diary && !aiData.you?.diary) {
                    if (!GAME_STATE.you) GAME_STATE.you = {};
                    GAME_STATE.you.diary = aiData.diary;
                }
                if (isMale && aiData.wife) {
    if (!GAME_STATE.wife) GAME_STATE.wife = {};
    // 保护关键字段不被AI覆盖
    const oldAge = GAME_STATE.wife.age;
    const oldSalary = GAME_STATE.wife.salary;
    const oldJob = GAME_STATE.wife.job;
    const oldJobLevel = GAME_STATE.wife.job_level;
    const oldWorkYears = GAME_STATE.wife.work_years;
    const oldName = GAME_STATE.wife.name;
    const oldPersonality = GAME_STATE.wife.personality;
    const oldAppearance = GAME_STATE.wife.appearance;
    const oldLaidOff = GAME_STATE.wife.laid_off;
    const oldPregnancy = GAME_STATE.wife.pregnancy_status;
    const oldPregnancyMonth = GAME_STATE.wife.pregnancy_month;

    Object.assign(GAME_STATE.wife, aiData.wife);

    // 恢复被保护的字段
    if (oldAge !== undefined) GAME_STATE.wife.age = oldAge;
    if (oldName !== undefined) GAME_STATE.wife.name = oldName;
    if (oldPersonality !== undefined) GAME_STATE.wife.personality = oldPersonality;
    if (oldAppearance !== undefined) GAME_STATE.wife.appearance = oldAppearance;
    // 工资和职业只能通过 changes 或专门的换工作功能修改
    if (oldSalary !== undefined && oldSalary > 0) GAME_STATE.wife.salary = oldSalary;
    if (oldJob !== undefined && oldJob !== '') GAME_STATE.wife.job = oldJob;
    if (oldJobLevel !== undefined) GAME_STATE.wife.job_level = oldJobLevel;
    if (oldWorkYears !== undefined) GAME_STATE.wife.work_years = oldWorkYears;
    if (oldLaidOff !== undefined) GAME_STATE.wife.laid_off = oldLaidOff;
    if (shouldBlockPregnancy) {
        if (oldPregnancy !== undefined) GAME_STATE.wife.pregnancy_status = oldPregnancy;
        if (oldPregnancyMonth !== undefined) GAME_STATE.wife.pregnancy_month = oldPregnancyMonth;
    }
}

if (!isMale && aiData.husband) {
    if (!GAME_STATE.husband) GAME_STATE.husband = {};
    const oldAge = GAME_STATE.husband.age;
    const oldSalary = GAME_STATE.husband.salary;
    const oldJob = GAME_STATE.husband.job;
    const oldJobLevel = GAME_STATE.husband.job_level;
    const oldWorkYears = GAME_STATE.husband.work_years;
    const oldName = GAME_STATE.husband.name;
    const oldPersonality = GAME_STATE.husband.personality;
    const oldAppearance = GAME_STATE.husband.appearance;
    const oldLaidOff = GAME_STATE.husband.laid_off;

    Object.assign(GAME_STATE.husband, aiData.husband);

    if (oldAge !== undefined) GAME_STATE.husband.age = oldAge;
    if (oldName !== undefined) GAME_STATE.husband.name = oldName;
    if (oldPersonality !== undefined) GAME_STATE.husband.personality = oldPersonality;
    if (oldAppearance !== undefined) GAME_STATE.husband.appearance = oldAppearance;
    if (oldSalary !== undefined && oldSalary > 0) GAME_STATE.husband.salary = oldSalary;
    if (oldJob !== undefined && oldJob !== '') GAME_STATE.husband.job = oldJob;
    if (oldJobLevel !== undefined) GAME_STATE.husband.job_level = oldJobLevel;
    if (oldWorkYears !== undefined) GAME_STATE.husband.work_years = oldWorkYears;
    if (oldLaidOff !== undefined) GAME_STATE.husband.laid_off = oldLaidOff;
}


                // 1. 应用剧情内容
                if (aiData.monthly_story) {
                    GAME_STATE.monthly_story = aiData.monthly_story;
                }

            


                // 2. 应用日记
                if (aiData.diary) {
                    if (!GAME_STATE.you) GAME_STATE.you = {};
                    GAME_STATE.you.diary = aiData.diary;
                }

                                // 🆕 2.5 应用伴侣日记
                if (aiData.partner_diary) {
                    GAME_STATE.partner_diary = aiData.partner_diary;
                }


                // 3. 应用本月要事
                if (aiData.daily_events) {
                    GAME_STATE.daily_events = aiData.daily_events;
                }

                // 4. 应用数值变化
                if (aiData.changes) {
                    const changes = aiData.changes;

                    // 感情值变化
                    if (changes.love_change !== undefined && GAME_STATE.relationship) {
                        GAME_STATE.relationship.love_value = Math.max(0, Math.min(100,
                            (GAME_STATE.relationship.love_value || 50) + changes.love_change
                        ));
                    }

                    // 默契值变化
                    if (changes.harmony_change !== undefined && GAME_STATE.relationship) {
                        GAME_STATE.relationship.harmony_value = Math.max(0, Math.min(100,
                            (GAME_STATE.relationship.harmony_value || 50) + changes.harmony_change
                        ));
                    }

                    // 心情值
                    if (changes.mood_value !== undefined && GAME_STATE.you) {
                        GAME_STATE.you.mood_value = Math.max(0, Math.min(100, changes.mood_value));
                    }

                    // 亲密次数
                    if (changes.intimacy_count !== undefined && GAME_STATE.relationship) {
                        GAME_STATE.relationship.intimacy_this_month = changes.intimacy_count;
                    }
                }

                // 10. 应用闺房私语（兼容多种返回格式）
                if (aiData.intimacy_detail) {
                    if (!GAME_STATE.relationship) GAME_STATE.relationship = {};
                    GAME_STATE.relationship.intimacy_detail = aiData.intimacy_detail;
                }
                if (aiData.relationship?.intimacy_detail) {
                    if (!GAME_STATE.relationship) GAME_STATE.relationship = {};
                    GAME_STATE.relationship.intimacy_detail = aiData.relationship.intimacy_detail;
                }
                if (aiData.descriptions?.intimacy_detail) {
                    if (!GAME_STATE.relationship) GAME_STATE.relationship = {};
                    GAME_STATE.relationship.intimacy_detail = aiData.descriptions.intimacy_detail;
                }


                // 5. 应用描述性内容
                if (aiData.descriptions) {
                    const desc = aiData.descriptions;

                    if (GAME_STATE.you) {
                        if (desc.mood_text) GAME_STATE.you.mood_text = desc.mood_text;
                        if (desc.mood_emoji) GAME_STATE.you.mood = desc.mood_emoji;
                    }

                    if (GAME_STATE.husband) {
                        if (desc.husband_observation) GAME_STATE.husband.observation = desc.husband_observation;
                        if (desc.husband_mood) GAME_STATE.husband.mood = desc.husband_mood;
                        if (desc.husband_mood_text) GAME_STATE.husband.mood_text = desc.husband_mood_text;
                    }
                    if (GAME_STATE.wife) {
                        if (desc.wife_observation) GAME_STATE.wife.observation = desc.wife_observation;
                        if (desc.wife_mood) GAME_STATE.wife.mood = desc.wife_mood;
                        if (desc.wife_mood_text) GAME_STATE.wife.mood_text = desc.wife_mood_text;
                    }


                    if (GAME_STATE.relationship) {
                        if (desc.relationship_status) GAME_STATE.relationship.status = desc.relationship_status;
                        if (desc.intimacy_detail) GAME_STATE.relationship.intimacy_detail = desc.intimacy_detail;
                    }
                }

                if (aiData.relationship?.intimacy_detail) {
                    if (!GAME_STATE.relationship) GAME_STATE.relationship = {};
                    GAME_STATE.relationship.intimacy_detail = aiData.relationship.intimacy_detail;
                }

                // 🆕 5.5 合并新认识的NPC（追加不覆盖）
                if (aiData.new_neighbors && Array.isArray(aiData.new_neighbors)) {
                    if (!GAME_STATE.neighbors) GAME_STATE.neighbors = [];
                    aiData.new_neighbors.forEach(function(n) {
                        if (n.name && !GAME_STATE.neighbors.some(function(old) { return old.name === n.name; })) {
                            GAME_STATE.neighbors.push(n);
                        }
                    });
                }
                if (aiData.new_friends && Array.isArray(aiData.new_friends)) {
                    if (!GAME_STATE.friends) GAME_STATE.friends = [];
                    aiData.new_friends.forEach(function(f) {
                        if (f.name && !GAME_STATE.friends.some(function(old) { return old.name === f.name; })) {
                            GAME_STATE.friends.push(f);
                        }
                    });
                }

                // 6. 应用八卦
                if (aiData.gossip && Array.isArray(aiData.gossip)) {
                    GAME_STATE.gossip = aiData.gossip;
                }

                // 7. 应用时代新闻
                if (aiData.era_news && Array.isArray(aiData.era_news)) {
                    GAME_STATE.era_news = aiData.era_news;
                }

              // 8. 应用随机互动选项           
                // ✅ 修复：先备份旧值，AI没返回时恢复，不再清空成null
                const s = MONTHLY_GENERATE_SETTINGS;
                
                const backupInteractions = GAME_STATE.random_interactions ? [...GAME_STATE.random_interactions] : null;
                const backupTonight = GAME_STATE.random_tonight_interactions ? [...GAME_STATE.random_tonight_interactions] : null;
                const backupFamily = GAME_STATE.random_family_interactions ? JSON.parse(JSON.stringify(GAME_STATE.random_family_interactions)) : null;
                const backupChild = GAME_STATE.random_child_interactions ? JSON.parse(JSON.stringify(GAME_STATE.random_child_interactions)) : null;

                // 兼容旧格式 random_options
                if (aiData.random_options) {
                    const opts = aiData.random_options;
                    if (opts.husband && Array.isArray(opts.husband) && opts.husband.length > 0) {
                        GAME_STATE.random_interactions = opts.husband;
                    }
                    if (opts.tonight && Array.isArray(opts.tonight) && opts.tonight.length > 0) {
                        GAME_STATE.random_tonight_interactions = opts.tonight;
                    }
                    if (opts.in_laws || opts.parents) {
                        GAME_STATE.random_family_interactions = {
                            in_laws: opts.in_laws || [],
                            parents: opts.parents || []
                        };
                    }
                }

                // 新格式：直接字段
                if (aiData.random_interactions && Array.isArray(aiData.random_interactions) && aiData.random_interactions.length > 0) {
                    GAME_STATE.random_interactions = aiData.random_interactions;
                    console.log('✅ 配偶互动选项已刷新，共', aiData.random_interactions.length, '个');
                } else if (s.random_interactions && backupInteractions && backupInteractions.length > 0) {
                    // AI没返回但用户勾选了刷新 → 保留旧的，不清空
                    GAME_STATE.random_interactions = backupInteractions;
                    console.warn('⚠️ AI未返回配偶互动选项，保留上月的');
                }

                if (aiData.random_tonight_interactions && Array.isArray(aiData.random_tonight_interactions) && aiData.random_tonight_interactions.length > 0) {
                    GAME_STATE.random_tonight_interactions = aiData.random_tonight_interactions;
                    console.log('✅ 今晚互动选项已刷新，共', aiData.random_tonight_interactions.length, '个');
                } else if (s.random_tonight_interactions && backupTonight && backupTonight.length > 0) {
                    GAME_STATE.random_tonight_interactions = backupTonight;
                    console.warn('⚠️ AI未返回今晚互动选项，保留上月的');
                }

                // ✅ 关键修复：家人互动选项（对象格式，不是数组）
                if (aiData.random_family_interactions) {
                    const fam = aiData.random_family_interactions;
                    // 验证格式是否正确
                    const hasInLaws = fam.in_laws && Array.isArray(fam.in_laws) && fam.in_laws.length > 0;
                    const hasParents = fam.parents && Array.isArray(fam.parents) && fam.parents.length > 0;
                    
                    if (hasInLaws || hasParents) {
                        GAME_STATE.random_family_interactions = {
                            in_laws: hasInLaws ? fam.in_laws : (backupFamily?.in_laws || []),
                            parents: hasParents ? fam.parents : (backupFamily?.parents || [])
                        };
                        console.log('✅ 家人互动选项已刷新',
                            hasInLaws ? `公婆${fam.in_laws.length}个` : '公婆保留旧的',
                            hasParents ? `娘家${fam.parents.length}个` : '娘家保留旧的');
                    } else {
                        // AI返回了但格式不对，保留旧的
                        if (backupFamily) GAME_STATE.random_family_interactions = backupFamily;
                        console.warn('⚠️ AI返回的家人互动格式不对，保留上月的', fam);
                    }
                } else if (s.random_family_interactions && backupFamily) {
                    // 用户勾选了刷新但AI没返回 → 保留旧的
                    GAME_STATE.random_family_interactions = backupFamily;
                    console.warn('⚠️ AI未返回家人互动选项，保留上月的');
                }

                if (aiData.random_child_interactions && Array.isArray(aiData.random_child_interactions) && aiData.random_child_interactions.length > 0) {
                    GAME_STATE.random_child_interactions = aiData.random_child_interactions;
                    console.log('✅ 孩子互动选项已刷新，共', aiData.random_child_interactions.length, '个');
                } else if (s.random_child_interactions && backupChild && backupChild.length > 0) {
                    GAME_STATE.random_child_interactions = backupChild;
                    console.warn('⚠️ AI未返回孩子互动选项，保留上月的');
                }



                // 9. 应用商店物品
                if (aiData.shop_items && Array.isArray(aiData.shop_items)) {
                    GAME_STATE.shop_items = aiData.shop_items;
                }

                // ✅ 保护：AI不能直接添加孩子（但开局时允许）
                if (aiData.family?.children && Array.isArray(aiData.family.children)) {
                    const localChildCount = GAME_STATE.family?.children?.length || 0;
                    const aiChildCount = aiData.family.children.length;

                    // ✅ 修复：根据性别获取正确的怀孕状态
                    const isMale = GAME_STATE?.player_gender === 'male';
                    const femalePerson = isMale ? GAME_STATE.wife : GAME_STATE.you;
                    const pregnancyMonth = femalePerson?.pregnancy_month || 0;
                    const pregnancyStatus = femalePerson?.pregnancy_status || '无';

                    // 开局时（本地没孩子且没日期）允许AI直接设置孩子
                    const isNewGame = localChildCount === 0 && !GAME_STATE.game_info?.year;

                    // ✅ 只有以下情况才能添加孩子：
                    // 1. 是新游戏开局
                    // 2. 怀孕满9个月且不是"无"或"坐月子"状态
                    const isReadyToBirth = pregnancyMonth >= 9 &&
                        pregnancyStatus &&
                        pregnancyStatus !== '无' &&
                        pregnancyStatus !== '坐月子';

                    const canAddChild = isNewGame || isReadyToBirth;

                    if (aiChildCount > localChildCount && !canAddChild) {
                        console.warn('🛡️ 保护触发：阻止AI随意添加孩子', {
                            localChildCount,
                            aiChildCount,
                            pregnancyMonth,
                            pregnancyStatus,
                            isNewGame,
                            isReadyToBirth
                        });
                        // 保留本地孩子数据，忽略AI返回的
                        aiData.family.children = GAME_STATE.family?.children || [];
                    }
                }



                // ========== 新增：AI返回的状态变化 ==========
                const changes = aiData.changes || {};

                // ========== 新增：处理孩子事件 ==========
                if (changes.child_events && Array.isArray(changes.child_events)) {
                    changes.child_events.forEach(evt => {
                        const child = GAME_STATE.family?.children?.[evt.child_index];
                        if (!child) return;

                        switch (evt.event) {
                            case 'rebellion_start':
                                child.is_rebellious = true;
                                child.rebellion_level = evt.level || 1;
                                break;
                            case 'rebellion_end':
                                child.is_rebellious = false;
                                child.rebellion_level = 0;
                                break;
                            case 'early_love_start':
                                child.has_early_love = true;
                                break;
                            case 'early_love_end':
                                child.has_early_love = false;
                                break;
                            case 'married':
                                child.is_married = true;
                                child.marriage_year = GAME_STATE.game_info?.year || 1985;
                                child.spouse_name = evt.spouse_name || '配偶';
                                break;
                            case 'had_baby':
                                if (!GAME_STATE.grandchildren) GAME_STATE.grandchildren = [];
                                GAME_STATE.grandchildren.push({
                                    name: evt.baby_name || '小宝',
                                    gender: evt.baby_gender || '男',
                                    age: '0岁',
                                    parent: child.name,
                                    parent_idx: evt.child_index,
                                    birth_year: GAME_STATE.game_info?.year || 1985
                                });
                                child.has_children = true;
                                break;
                        }
                    });
                }

                // 配偶涨工资（AI返回的）
                if (changes.husband_raise && partnerObj) {
                    partnerObj.salary = (partnerObj.salary || 0) + changes.husband_raise;
                }



                // 10. 兼容旧格式（如果AI返回了旧格式的数据）
if (!aiData.changes && !aiData.descriptions) {
    // 保存当前的 monthly_story，防止 deepMerge 意外覆盖
    const currentStory = GAME_STATE.monthly_story;
    deepMergeGameState(GAME_STATE, aiData);
    // 如果 deepMerge 后 monthly_story 变空了，恢复
    if (currentStory?.content && (!GAME_STATE.monthly_story?.content)) {
        GAME_STATE.monthly_story = currentStory;
        console.warn('🛡️ deepMerge 覆盖了 monthly_story，已恢复');
    }
}


                    // 应用新的动态字段
                if (aiData.random_entertainment) {
                    GAME_STATE.random_entertainment = aiData.random_entertainment;
                }
                if (aiData.random_clothing) {
                    GAME_STATE.random_clothing = aiData.random_clothing;
                }
                if (aiData.random_learn_options) {
                    GAME_STATE.random_learn_options = aiData.random_learn_options;
                }
                if (aiData.random_locations) {
                    GAME_STATE.random_locations = aiData.random_locations;
                }
                if (aiData.random_houses) {
                    GAME_STATE.random_houses = aiData.random_houses;
                }
                if (aiData.random_travel_destinations) {
                    GAME_STATE.random_travel_destinations = aiData.random_travel_destinations;
                }
                if (aiData.random_interest_classes) {
                    GAME_STATE.random_interest_classes = aiData.random_interest_classes;
                }
                if (aiData.random_neighbor_interactions) {
                    GAME_STATE.random_neighbor_interactions = aiData.random_neighbor_interactions;
                }
                if (aiData.random_job_opportunities) {
                    GAME_STATE.random_job_opportunities = aiData.random_job_opportunities;
                }
                if (aiData.random_invest_options) {
                    GAME_STATE.random_invest_options = aiData.random_invest_options;
                }
                if (aiData.random_farm_options) {
                    GAME_STATE.random_farm_options = aiData.random_farm_options;
                }

                

                // 工作变化
                if (changes.you_job) {
                    GAME_STATE.you.job = changes.you_job;
                }
                if (changes.you_salary !== undefined && changes.you_salary !== null) {
                    // 防止AI把工资设成不合理的值
                    const newSalary = changes.you_salary;
                    if (newSalary >= 0 && newSalary < 99999) {
                        GAME_STATE.you.salary = newSalary;
                    } else {
                        console.warn('🛡️ 阻止不合理工资:', newSalary);
                    }
                }

                if (changes.husband_job && partnerObj) {
                    partnerObj.job = changes.husband_job;
                }
                if (changes.husband_salary !== undefined && changes.husband_salary !== null && partnerObj) {
                    const newSalary = changes.husband_salary;
                    if (newSalary >= 0 && newSalary < 99999) {
                        partnerObj.salary = newSalary;
                    }
                }


                // 下岗
                if (changes.you_laid_off) {
                    GAME_STATE.you.laid_off = true;
                    GAME_STATE.you.previous_job = GAME_STATE.you.job;
                    GAME_STATE.you.job = '下岗待业';
                    GAME_STATE.you.salary = 0;
                }
                if (changes.husband_laid_off && partnerObj) {
                    partnerObj.laid_off = true;
                    partnerObj.previous_job = partnerObj.job;
                    partnerObj.job = '下岗待业';
                    partnerObj.salary = 0;
                }

                // 存款变化（额外的收入/支出）- 🆕 限制单月最大变动幅度
                if (changes.savings_change) {
                    const currentSavings = GAME_STATE.game_info.savings || 0;
                    let change = changes.savings_change;

                    // 防止AI乱写巨额变动：单月最大损失不超过存款的30%或500元（取大的）
                    const maxLoss = -Math.max(currentSavings * 0.3, 500);
                    if (change < maxLoss) {
                        console.warn(`🛡️ 限制AI存款变动：${change} → ${maxLoss}`);
                        change = maxLoss;
                    }
                    // 单月最大收入不超过当前存款的50%或1000元
                    const maxGain = Math.max(currentSavings * 0.5, 1000);
                    if (change > maxGain) {
                        console.warn(`🛡️ 限制AI存款变动：${change} → ${maxGain}`);
                        change = maxGain;
                    }

                    GAME_STATE.game_info.savings = Math.max(0, currentSavings + change);
                }


                // 成分变化
                if (changes.you_class_change) {
                    if (!GAME_STATE.you.family_background) GAME_STATE.you.family_background = {};
                    GAME_STATE.you.family_background.class_status = changes.you_class_change;
                }
                
                if (changes.husband_class_change && partnerObj) {
                    if (!partnerObj.family_background) partnerObj.family_background = {};
                    partnerObj.family_background.class_status = changes.husband_class_change;
                }

               // 加强存款保护：任何金额都不允许被意外清零
if (savedSavings !== undefined && savedSavings !== null) {
    const currentSavings = GAME_STATE.game_info.savings;
    // 情况1：存款被清零
    if (savedSavings > 0 && (currentSavings === 0 || currentSavings === undefined || currentSavings === null)) {
        console.error('🚨 存款被意外清零！恢复为', savedSavings);
        GAME_STATE.game_info.savings = savedSavings;
    }
    // 情况2：存款突然暴跌超过50%（排除正常买房等大额支出）
    if (savedSavings > 100 && currentSavings < savedSavings * 0.3) {
        // 检查是否有合理的大额支出记录
        const hasLargeExpense = (GAME_STATE.ledger?.expense || []).some(e => e.amount > savedSavings * 0.3);
        if (!hasLargeExpense) {
            console.error('🚨 存款异常暴跌！', savedSavings, '→', currentSavings, '恢复');
            GAME_STATE.game_info.savings = savedSavings;
        }
    }
}

            }

 function updateStreamingDisplay(fullText, isFinal = false) {
            const el = document.getElementById('stream-content');
            if (!el) return;

            let displayText = '';

            // 尝试提取 monthly_story.content
            const storyMatch = fullText.match(/"monthly_story"\s*:\s*\{[^}]*"content"\s*:\s*"((?:[^"\\]|\\.)*)"/);
            if (storyMatch) {
                displayText = storyMatch[1];
            }

            // 尝试提取普通 content
            if (!displayText) {
                const contentMatch = fullText.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                if (contentMatch) {
                    displayText = contentMatch[1];
                }
            }

            // 尝试提取 title
            if (!displayText) {
                const titleMatch = fullText.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
                if (titleMatch) {
                    displayText = '📖 ' + titleMatch[1];
                }
            }

            if (displayText) {
                // 处理转义字符
                displayText = displayText
                    .replace(/\\n/g, '<br>')
                    .replace(/\\"/g, '"')
                    .replace(/\\\\/g, '\\');

                if (isFinal) {
                    el.innerHTML = displayText;
                } else {
                    el.innerHTML = displayText + '<span class="typing-cursor">|</span>';
                }
            } else if (!isFinal) {
                // 显示正在生成的提示
                const dots = '.'.repeat((Date.now() / 500 % 3) + 1);
                el.innerHTML = `<span style="color:#999;">正在生成剧情${dots}</span>`;
            }
        }

        function cleanupStreamingCard() {
                // 清理计时器
                if (window.streamCardTimerId) {
                    clearInterval(window.streamCardTimerId);
                    window.streamCardTimerId = null;
                }
                // 移除卡片
                const card = document.getElementById('streaming-card');
                if (card) card.remove();
            }


        function showStreamingError(rawContent) {
            cleanupStreamingCard();  // ✅ 确保清理计时器
            document.getElementById('event-modal-title').textContent = '⚠️ 解析出错';
            document.getElementById('event-modal-body').innerHTML = `
        <div style="font-size:11px;color:#888;margin-bottom:10px;">
            AI返回的内容格式有误，但故事内容如下：
        </div>
        <div style="background:#f5f5f5;padding:10px;border-radius:8px;font-size:11px;max-height:200px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;">
            ${rawContent.substring(0, 1000)}${rawContent.length > 1000 ? '...' : ''}
        </div>
    `;
            document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn" onclick="closeModal('event-modal')">知道了</button>
    `;
            openModal('event-modal');
        }

        function showRetryModal(errorMsg, userPrompt, loadingText) {
            cleanupStreamingCard();  // ✅ 确保清理计时器
            document.getElementById('event-modal-title').textContent = '❌ 请求失败';
            document.getElementById('event-modal-body').innerHTML = `
        <div style="text-align:center;margin-bottom:15px;">
            <div style="font-size:40px;">😵</div>
        </div>
        <div style="font-size:12px;color:#666;margin-bottom:10px;">
            请求出错了：${errorMsg}
        </div>
        <div style="font-size:11px;color:#999;">
            可能是网络问题或API配置有误，请检查后重试
        </div>
    `;
            document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn secondary" onclick="closeModal('event-modal')">取消</button>
        <button class="btn" onclick="closeModal('event-modal');retryLastRequest()">🔄 重试</button>
    `;

            // 保存重试信息
            window.lastFailedRequest = { prompt: userPrompt, loadingText: loadingText };

            openModal('event-modal');
        }

        function retryLastRequest() {
            if (window.lastFailedRequest) {
                // 移除失败的消息
                if (MESSAGES.length > 0 && MESSAGES[MESSAGES.length - 1].role === 'user') {
                    MESSAGES.pop();
                }
                callAI(window.lastFailedRequest.prompt, window.lastFailedRequest.loadingText);
            }
        }
 async function compressHistory() {
    const oldCount = MESSAGES.length;
    if (oldCount <= 30) {
        showToast('对话还不多（' + oldCount + '条），暂时不需要压缩');
        return;
    }

    showLoading(true, '🗜️ 压缩历史中...');

    try {
        // 尝试AI智能摘要
        if (typeof GameAPI !== 'undefined' && typeof GameAPI.compressSmart === 'function' && oldCount > 52) {
            const toCompress = MESSAGES.slice(1, -50);
            if (toCompress.length > 0) {
                const summary = await GameAPI.compressSmart(toCompress, { maxLength: 1500 });
                if (summary) {
                    const recentMessages = MESSAGES.slice(-50);
                    MESSAGES = [
                        MESSAGES[0],
                        { role: 'assistant', content: '【剧情回顾】\n' + summary },
                        ...recentMessages
                    ];
                    saveGameState(true);
                    updateHistoryCount();
                    showLoading(false);
                    showToast(`AI智能压缩！${oldCount}条 → ${MESSAGES.length}条`, 'success');
                    return;
                }
            }
        }
    } catch (e) {
        console.warn('AI压缩失败，降级为简单裁剪', e);
    }

    // 降级：直接保留 system prompt + 最近50条
    MESSAGES = [MESSAGES[0], ...MESSAGES.slice(-50)];
    saveGameState(true);
    updateHistoryCount();
    showLoading(false);
    showToast(`压缩完成！${oldCount}条 → ${MESSAGES.length}条`, 'success');
}

async function autoCompressHistory() {
    if (MESSAGES.length <= 200) return;

    console.log('🗜️ 自动压缩历史（超过200条）...');

    try {
        if (typeof GameAPI !== 'undefined' && typeof GameAPI.compressSmart === 'function') {
            const toCompress = MESSAGES.slice(1, -50);
            if (toCompress.length > 0) {
                const summary = await GameAPI.compressSmart(toCompress, { maxLength: 1500 });
                if (summary) {
                    const recentMessages = MESSAGES.slice(-50);
                    MESSAGES = [
                        MESSAGES[0],
                        { role: 'assistant', content: '【剧情回顾】\n' + summary },
                        ...recentMessages
                    ];
                    saveGameState(true);
                    console.log('✅ AI自动压缩完成，当前消息数:', MESSAGES.length);
                    return;
                }
            }
        }
    } catch (e) {
        console.warn('AI自动压缩失败，降级', e);
    }

    // 降级：直接裁剪
    MESSAGES = [MESSAGES[0], ...MESSAGES.slice(-50)];
    saveGameState(true);
    console.log('✅ 自动压缩完成（降级裁剪），当前消息数:', MESSAGES.length);
}


async function callAI(userPrompt, loadingText) {
            // 防卡死
            if (IS_REQUESTING && window.REQUEST_START_TIME) {
                const elapsed = Date.now() - window.REQUEST_START_TIME;
                if (elapsed > 120000) {
                    console.warn('请求超时，强制重置');
                    IS_REQUESTING = false;
                    cleanupStreamingCard();
                }
            }

            if (IS_REQUESTING) {
                showToast('正在处理中，请稍候...');
                return;
            }
            IS_REQUESTING = true;
            window.REQUEST_START_TIME = Date.now();

            showStreamingCard(loadingText || '命运的齿轮转动中...');

            // ✅ 检查配置（支持自定义API和羽翎）
            const canPlay = GameAPI.checkCanPlay();
            if (!canPlay.canPlay) {
                cleanupStreamingCard();
                IS_REQUESTING = false;
                GameAPI.handleError(new Error('NO_CONFIG'));
                return;
            }

            // 初始化消息
            if (MESSAGES.length === 0) {
                let fullSystemPrompt = getSystemPrompt();
                if (STORY_STYLE === 'custom' && CUSTOM_STYLE_TEXT) {
                    fullSystemPrompt += '\n\n【文风：自定义】' + CUSTOM_STYLE_TEXT;
                } else if (STYLE_PROMPTS[STORY_STYLE]) {
                    fullSystemPrompt += '\n\n' + STYLE_PROMPTS[STORY_STYLE];
                }
                MESSAGES.push({ role: 'system', content: fullSystemPrompt });
            }

            MESSAGES.push({ role: 'user', content: userPrompt });

            // ✅ 只在超过200条时自动压缩（Gemini Flash上下文足够大）
if (MESSAGES.length > 200 && !GAME_STATE?._isCompressing) {
    GAME_STATE._isCompressing = true;
    autoCompressHistory().finally(() => {
        if (GAME_STATE) delete GAME_STATE._isCompressing;
    });
}


            try {
                // ✅ 使用 GameAPI.call() 流式模式
                let fullContent = '';

                const content = await GameAPI.call(MESSAGES, {
                    stream: true,
                    temperature: 0.88,      // 保持原值
                    maxTokens: 16384,        // 保持原值
                    antiRepeat: true,
                    onChunk: (chunk) => {
                        fullContent = chunk;
                        updateStreamingDisplay(fullContent);
                    }
                });

                fullContent = content || fullContent;
                updateStreamingDisplay(fullContent, true);

                MESSAGES.push({ role: 'assistant', content: fullContent });

                // 解析JSON
                try {
                    const newData = safeJSONParse(fullContent);

                    if (!newData) {
                        throw new Error('解析结果为空');
                    }

                    const isNewGame = !GAME_STATE?.you?.name && !GAME_STATE?.game_info?.year;

if (!GAME_STATE || isNewGame) {
    const savedGender = GAME_STATE?.player_gender || newData.player_gender || 'female';
    GAME_STATE = newData;
    GAME_STATE.player_gender = savedGender;
} else {
    // 🆕 补救在这里，只对非新游戏生效
       const rescueFields = [
        'monthly_story', 'diary', 'partner_diary',
        'descriptions', 'changes', 'daily_events',
        'gossip', 'era_news',
        'random_family_interactions', 'random_interactions',
        'random_tonight_interactions', 'random_child_interactions'
    ];

            rescueFields.forEach(field => {
        if (!newData[field] && fullContent.includes('"' + field + '"')) {
            const extracted = extractJsonField(fullContent, field);
            if (extracted) {
                newData[field] = extracted;
                console.log('🔧 补救提取', field, '成功');
            }
        }
    });

    // ✅ 新增：diary 也可能以 you.diary 的形式嵌套
    if (!newData.diary && newData.you?.diary) {
        newData.diary = newData.you.diary;
    }
    // ✅ 新增：monthly_story 的content可能被截断，单独再提取一次
    if (newData.monthly_story && !newData.monthly_story.content) {
        // 尝试从原文中直接提取 monthly_story 的 content
        const contentInStory = fullContent.match(/"monthly_story"\s*:\s*\{[\s\S]*?"content"\s*:\s*"((?:[^"\\]|\\[\s\S])*)"/);
        if (contentInStory && contentInStory[1].length > 10) {
            newData.monthly_story.content = contentInStory[1]
                .replace(/\\n/g, '\n')
                .replace(/\\"/g, '"');
            console.log('🔧 补救提取 monthly_story.content 成功（正则），长度:', newData.monthly_story.content.length);
        }
    }


    // ✅ 关键验证：monthly_story 必须有 content
    if (newData.monthly_story && !newData.monthly_story.content) {
        const contentExtracted = extractJsonField(fullContent, 'content');
        if (contentExtracted && typeof contentExtracted === 'string' && contentExtracted.length > 10) {
            newData.monthly_story.content = contentExtracted;
            console.log('🔧 补救提取 monthly_story.content 成功');
        }
    }

    // ✅ 终极兜底：还是没有故事，从流式原文中恢复
    if (!newData.monthly_story || !newData.monthly_story.content) {
        const storyText = extractStoryFromPartialJSON(fullContent);
        if (storyText && storyText.length > 20) {
            newData.monthly_story = {
                title: newData.monthly_story?.title || '本月故事',
                content: storyText
            };
            console.log('🔧 从流式原文中恢复故事内容，长度:', storyText.length);
        }
    }

    // ✅ 最后防线：如果解析数据太残缺，显示原文而不是静默丢弃
    const hasStory = newData.monthly_story?.content;
    const hasChanges = newData.changes;
    const hasDesc = newData.descriptions;
    if (!hasStory && !hasChanges && !hasDesc && fullContent.length > 100) {
        console.warn('⚠️ 解析数据过于残缺，显示原文');
        showStreamingError(fullContent);
        cleanupStreamingCard();
        IS_REQUESTING = false;
        return;
    }

    applyAIResponse(newData);
}

                        // ✅ 关键修复：检查 monthly_story 是否成功更新
    // Claude 模型经常因为JSON太长导致 monthly_story 被截断
    if (!newData.monthly_story || !newData.monthly_story.content) {
        console.warn('⚠️ monthly_story 丢失，尝试多种方式恢复...');
        
        let recovered = false;
        
        // 方法1：从原文中用 extractJsonField 提取
        if (!recovered) {
            const extractedStory = extractJsonField(fullContent, 'monthly_story');
            if (extractedStory && typeof extractedStory === 'object' && extractedStory.content) {
                GAME_STATE.monthly_story = extractedStory;
                recovered = true;
                console.log('✅ 方法1恢复成功：extractJsonField');
            }
        }
        
        // 方法2：直接提取 content 字段的长文本
        if (!recovered) {
            // 找 "monthly_story" 后面的 "content" : "..."
            const storyBlockMatch = fullContent.match(/"monthly_story"\s*:\s*\{[^}]*?"content"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
            if (storyBlockMatch && storyBlockMatch[1].length > 10) {
                const recoveredContent = storyBlockMatch[1]
                    .replace(/\\n/g, '\n')
                    .replace(/\\"/g, '"')
                    .replace(/\\\\/g, '\\');
                
                // 提取 title
                const titleMatch = fullContent.match(/"monthly_story"\s*:\s*\{[^}]*?"title"\s*:\s*"((?:[^"\\]|\\.)*)"/s);
                
                GAME_STATE.monthly_story = {
                    title: titleMatch ? titleMatch[1] : '本月故事',
                    content: recoveredContent
                };
                recovered = true;
                console.log('✅ 方法2恢复成功：正则提取，长度', recoveredContent.length);
            }
        }
        
        // 方法3：用 extractStoryFromPartialJSON 兜底
        if (!recovered) {
            const storyText = extractStoryFromPartialJSON(fullContent);
            if (storyText && storyText.length > 20) {
                GAME_STATE.monthly_story = {
                    title: '本月故事',
                    content: storyText
                };
                recovered = true;
                console.log('✅ 方法3恢复成功：extractStoryFromPartialJSON');
            }
        }
        
        // 方法4：流式显示中已经看到的内容
        if (!recovered) {
            const streamEl = document.getElementById('stream-content');
            if (streamEl && streamEl.textContent && streamEl.textContent.length > 20) {
                const streamText = streamEl.textContent.replace(/\|$/, '').trim();
                if (streamText.length > 20 && !streamText.includes('正在生成')) {
                    GAME_STATE.monthly_story = {
                        title: '本月故事',
                        content: streamText
                    };
                    recovered = true;
                    console.log('✅ 方法4恢复成功：从流式卡片提取');
                }
            }
        }
        
        if (!recovered) {
            console.error('❌ monthly_story 恢复全部失败');
            // 给用户一个提示而不是静默
            GAME_STATE.monthly_story = {
                title: '本月故事',
                content: '（本月剧情生成失败，请点击"下一月"重新生成，或到设置中压缩历史后重试）'
            };
        }
    }

                    if (!GAME_STATE.relationship) GAME_STATE.relationship = { love_value: 50, harmony_value: 50 };
                    if (!GAME_STATE.you) GAME_STATE.you = {};
                    if (!GAME_STATE.husband) GAME_STATE.husband = {};
                    if (!GAME_STATE.game_info) GAME_STATE.game_info = {};
                    if (!GAME_STATE.family) GAME_STATE.family = {};

                    saveGameState(true);
                    cleanupStreamingCard();
                    enterGame();
                    checkAchievements();

                } catch (parseError) {
                    console.error('JSON解析失败:', parseError);
                    cleanupStreamingCard();
                    showStreamingError(fullContent);
                }

            } catch (error) {
                console.error('API调用错误:', error);
                cleanupStreamingCard();

                // ✅ 使用通用错误处理
                GameAPI.handleError(error);

                // 移除失败的消息
                if (MESSAGES.length > 0 && MESSAGES[MESSAGES.length - 1].role === 'user') {
                    MESSAGES.pop();
                }

            } finally {
                IS_REQUESTING = false;
                setTimeout(() => {
                    const streamCard = document.getElementById('streaming-card');
                    if (streamCard) {
                        cleanupStreamingCard();
                        console.warn('⚠️ finally清理：移除残留的流式卡片');
                    }
                }, 3000);
            }

        }
async function callAISimple(prompt, loadingText = '处理中...', temp = 0.85) {
    // 防卡死
    if (IS_REQUESTING && window.REQUEST_START_TIME) {
        const elapsed = Date.now() - window.REQUEST_START_TIME;
        if (elapsed > 120000) {
            console.warn('请求超时，强制重置');
            IS_REQUESTING = false;
        }
    }

    if (IS_REQUESTING) {
        showToast('正在处理中，请稍候...');
        return null;
    }
    IS_REQUESTING = true;
    window.REQUEST_START_TIME = Date.now();

    // ✅ 检查配置
    const canPlay = GameAPI.checkCanPlay();
    if (!canPlay.canPlay) {
        IS_REQUESTING = false;
        GameAPI.handleError(new Error('NO_CONFIG'));
        return null;
    }

    // 🆕 改为流式显示弹窗（替代原来的静态loading）
    document.getElementById('event-modal-title').textContent = '⏳ 请稍候';
    document.getElementById('event-modal-body').innerHTML = `
        <div id="simple-stream-content" style="font-size:12px;line-height:1.9;min-height:60px;color:var(--text-color);word-break:break-word;">
            <div style="text-align:center;padding:20px;color:#ccc;">
                <div style="font-size:20px;margin-bottom:8px;">💭</div>
                <div>${loadingText}</div>
            </div>
        </div>
        <div id="simple-stream-status" style="font-size:10px;color:#aaa;text-align:center;margin-top:10px;">正在生成中...</div>
    `;
    document.getElementById('event-modal-footer').innerHTML = `
        <button class="btn secondary" onclick="closeModal('event-modal');IS_REQUESTING=false;">取消</button>
    `;
    openModal('event-modal');

    // 🆕 思考计时器（显示已用时间 + 随机小贴士）
    let thinkingSeconds = 0;
    const tips = (typeof THINKING_TIPS !== 'undefined') ? THINKING_TIPS : ['思考中...'];
    const thinkingTimer = setInterval(() => {
        thinkingSeconds++;
        const statusEl = document.getElementById('simple-stream-status');
        if (statusEl) {
            const tip = tips[Math.floor(Math.random() * tips.length)];
            statusEl.textContent = `${tip} (${thinkingSeconds}s)`;
        }
    }, 1000);

    try {
        // ✅ 只在超过200条时自动压缩
if (MESSAGES.length > 200 && !GAME_STATE?._isCompressing) {
    GAME_STATE._isCompressing = true;
    autoCompressHistory().finally(() => {
        if (GAME_STATE) delete GAME_STATE._isCompressing;
    });
}


        MESSAGES.push({ role: 'user', content: prompt });

        // 🆕 改为流式调用（原来是 stream: false）
        let fullContent = '';

        const content = await GameAPI.call(MESSAGES, {
            stream: true,           // 🆕 改为流式
            temperature: temp,
            maxTokens: 12288,
            antiRepeat: true,
            onChunk: (chunk) => {   // 🆕 流式回调
                fullContent = chunk;
                updateSimpleStreamDisplay(fullContent);
            }
        });

        clearInterval(thinkingTimer);
        fullContent = content || fullContent;

        // 🆕 最终更新显示，隐藏状态栏
        updateSimpleStreamDisplay(fullContent);
        const statusEl = document.getElementById('simple-stream-status');
        if (statusEl) statusEl.style.display = 'none';

        if (!fullContent) {
            closeModal('event-modal');
            showToast('AI返回内容为空，请重试', 'error');
            return null;
        }

        MESSAGES.push({ role: 'assistant', content: fullContent });

        // 解析JSON
        const result = safeJSONParse(fullContent);
        if (!result) {
            closeModal('event-modal');
            // 🆕 打印实际返回内容，方便调试
            console.error('❌ JSON解析失败，原始内容：', fullContent?.substring(0, 500));

            // 🆕 尝试更激进的清理
            let lastTry = fullContent || '';
            lastTry = lastTry.replace(/<thinking>[\s\S]*?<\/thinking>/g, '').trim();
            lastTry = lastTry.replace(/^[\s\S]*?(?=\{)/m, '').trim();

            const retryResult = safeJSONParse(lastTry);
            if (retryResult) {
                console.log('✅ 二次解析成功');
                return retryResult;
            }

            showToast('AI返回格式有误，请重试', 'error');
            return null;
        }
        if (result && typeof handleNewNPC === 'function') {
            handleNewNPC(result);
        }

        // 🆕 不在这里关闭弹窗！让调用方的 showSimpleModal 自然替换内容
        return result;

    } catch (error) {
        clearInterval(thinkingTimer);
        console.error('API调用错误:', error);
        closeModal('event-modal');

        // ✅ 使用通用错误处理
        GameAPI.handleError(error);

        // 移除失败的消息
        if (MESSAGES.length > 0 && MESSAGES[MESSAGES.length - 1].role === 'user') {
            MESSAGES.pop();
        }
        return null;

        } finally {
        IS_REQUESTING = false;
        // ✅ 不再用定时器关弹窗！让调用方自己决定何时关/替换
    }

}

    // ========================================
// 从不完整JSON中实时提取故事文本（用于流式弹窗）
// ========================================
function extractStoryFromPartialJSON(partialText) {
    // 按优先级尝试提取常见的剧情字段
    const storyFields = ['content', 'story', 'narrative', 'event_story',
        'interaction_story', 'journey', 'description', 'text'];

    for (const field of storyFields) {
        const regex = new RegExp(`"${field}"\\s*:\\s*"`, 'i');
        const match = partialText.match(regex);
        if (match) {
            const startIdx = match.index + match[0].length;
            let extracted = '';
            let escaped = false;

            for (let i = startIdx; i < partialText.length; i++) {
                const ch = partialText[i];
                if (escaped) {
                    if (ch === 'n') extracted += '\n';
                    else if (ch === '"') extracted += '"';
                    else if (ch === '\\') extracted += '\\';
                    else if (ch === 't') extracted += '\t';
                    else extracted += ch;
                    escaped = false;
                } else if (ch === '\\') {
                    escaped = true;
                } else if (ch === '"') {
                    break; // 字符串结束
                } else {
                    extracted += ch;
                }
            }

            if (extracted.length > 3) {
                return extracted;
            }
        }
    }
    return '';
}
// ========================================
// 更新弹窗中的流式内容显示
// ========================================
function updateSimpleStreamDisplay(fullText) {
    const el = document.getElementById('simple-stream-content');
    if (!el) return;

    const displayText = extractStoryFromPartialJSON(fullText);

    if (displayText) {
        const formatted = displayText.replace(/\n/g, '<br>');
        el.innerHTML = formatted + '<span class="typing-cursor">|</span>';
        // 自动滚动到底部
        const modalBody = el.closest('.modal-body');
        if (modalBody) modalBody.scrollTop = modalBody.scrollHeight;
    }
}

async function submitStoryCorrection() {
        const correction = document.getElementById('story-correction').value.trim();
        if (!correction) {
            showToast('请输入修正内容');
            return;
        }

        showLoading(true, '更新记忆中...');

        // 直接添加到消息记录中，让 AI 记住
        MESSAGES.push({
            role: 'user',
            content: `【玩家修正】请记住以下信息，之后的剧情要据此调整：${correction}`
        });

        MESSAGES.push({
            role: 'assistant',
            content: `好的，我已记住：${correction}。之后的剧情会据此调整。`
        });

        // 如果是涉及物品的修正，尝试本地也更新
        if (correction.includes('缝纫机') && correction.includes('买')) {
            if (!GAME_STATE.home.appliances) GAME_STATE.home.appliances = [];
            if (!GAME_STATE.home.appliances.includes('缝纫机')) {
                GAME_STATE.home.appliances.push('缝纫机');
            }
        }

        saveGameState();
        showLoading(false);
        document.getElementById('story-correction').value = '';
        closeModal('settings-modal');
        showToast('修正已提交，AI 会记住这些信息 ✓');
    }

    
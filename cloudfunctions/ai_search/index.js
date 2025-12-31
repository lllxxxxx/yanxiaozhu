/**
 * AI 智能问答云函数 - 使用 OpenAI SDK (Qwen Flash 适配)
 * 
 * 功能：
 * - 基于 Qwen Flash 的 RAG 问答（速度更快）
 * - Tool Calling 工具调用
 * - 结构化卡片输出
 */

const fs = require('fs');
const path = require('path');
const OpenAI = require('openai');
const dayjs = require('dayjs');

// ============================================================
// 配置
// ============================================================

// 使用 qwen-flash，速度更快（与 scripts 中的配置保持一致）
const API_KEY = process.env.LLM_API_KEY || 'sk-9b269e0b1d8d410f9bcd8373e48c0842';
const BASE_URL = process.env.LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
const MODEL = process.env.LLM_MODEL || 'qwen-flash';

const client = new OpenAI({
  baseURL: BASE_URL,
  apiKey: API_KEY.trim(),
});

// ============================================================
// 数据加载与兜底（带缓存）
// ============================================================

// 模拟数据（当本地文件缺失时使用）
const MOCK_SCHOOLS = [
  { code: "10001", name: "北京大学", province: "北京", city: "北京", tags: ["985", "211", "双一流"], desc: "北京大学是全国顶尖学府", rank: 1 },
  { code: "10003", name: "清华大学", province: "北京", city: "北京", tags: ["985", "211", "双一流"], desc: "清华大学是世界著名理工科大学", rank: 2 },
  { code: "10335", name: "浙江大学", province: "浙江", city: "杭州", tags: ["985", "211", "双一流"], desc: "浙江大学是江南著名的综合性大学", rank: 3 }
];

let schoolsCache = null;
let scoresCache = null;
let lastLoadTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

function loadSchools() {
  const now = Date.now();
  if (schoolsCache && (now - lastLoadTime) < CACHE_TTL) {
    return schoolsCache;
  }

  try {
    const dataPath = path.join(__dirname, 'data', 'database_schools.json');
    if (fs.existsSync(dataPath)) {
      const raw = fs.readFileSync(dataPath, 'utf-8');
      schoolsCache = JSON.parse(raw);
    } else {
      schoolsCache = MOCK_SCHOOLS;
    }
    lastLoadTime = now;
    return schoolsCache;
  } catch (error) {
    console.error('加载院校数据失败:', error.message);
    return MOCK_SCHOOLS;
  }
}

function loadScores() {
  const now = Date.now();
  if (scoresCache && (now - lastLoadTime) < CACHE_TTL) {
    return scoresCache;
  }

  try {
    const dataPath = path.join(__dirname, 'data', 'database_scores_full.jsonl');
    if (!fs.existsSync(dataPath)) {
      return { map: new Map(), list: [] };
    }
    const raw = fs.readFileSync(dataPath, 'utf-8');
    const lines = raw.split('\n').filter(line => line.trim());
    
    const scoresMap = new Map();
    const scoresList = [];

    for (const line of lines) {
      try {
        const record = JSON.parse(line);
        const key = `${record.school_code}_${record.major_code}`;
        scoresMap.set(key, record);
        scoresList.push(record);
      } catch (e) {}
    }

    scoresCache = { map: scoresMap, list: scoresList };
    lastLoadTime = now;
    return scoresCache;
  } catch (error) {
    console.error('加载分数线数据失败:', error.message);
    return { map: new Map(), list: [] };
  }
}

// ============================================================
// 工具函数实现
// ============================================================

function findSchool(name) {
  const schools = loadSchools();
  let school = schools.find(s => s.name === name);
  if (!school) {
    school = schools.find(s => s.name.includes(name) || name.includes(s.name));
  }
  if (!school) return { found: false, message: `未找到学校: ${name}` };
  return { found: true, data: school };
}

function searchSchools(params) {
  const { province, tags = [], limit = 50 } = params; // 增加limit，不限制只返回5个
  const schools = loadSchools();
  
  let filtered = schools;
  
  // 省份筛选（严格匹配）
  if (province) {
    // 严格匹配省份，排除包含"考点"等字样的学校
    filtered = filtered.filter(s => {
      const schoolProvince = s.province || '';
      const schoolName = s.name || '';
      // 只返回省份完全匹配的学校，排除外地院校的考点
      return schoolProvince === province && !schoolName.includes('考点');
    });
  }
  
  // 标签筛选（包含任意一个标签即可）
  if (tags.length > 0) {
    filtered = filtered.filter(s => {
      const schoolTags = s.tags || [];
      return tags.some(tag => schoolTags.includes(tag));
    });
  }
  
  // 按排名排序
  filtered.sort((a, b) => (a.rank || 999) - (b.rank || 999));
  
  // 限制数量
  const results = filtered.slice(0, limit).map(school => ({
    code: school.code,
    name: school.name,
    province: school.province,
    city: school.city,
    tags: school.tags || [],
    rank: school.rank
  }));
  
  return {
    success: true,
    count: results.length,
    total: filtered.length,
    schools: results
  };
}

function compareScores(major, schoolNames) {
  const schools = loadSchools();
  const { list } = loadScores();
  const results = [];

  for (const schoolName of schoolNames) {
    const school = schools.find(s => s.name === schoolName || s.name.includes(schoolName) || schoolName.includes(s.name));
    if (!school) {
      results.push({ school_name: schoolName, found: false, message: '未找到该学校' });
      continue;
    }
    const majorRecords = list.filter(r => r.school_code === school.code && (r.major_name.includes(major) || major.includes(r.major_name)));
    if (majorRecords.length === 0) {
      results.push({ school_name: school.name, found: false, message: `该校未找到 ${major} 相关专业` });
      continue;
    }
    const record = majorRecords[0];
    results.push({
      school_name: school.name,
      school_code: school.code,
      major_name: record.major_name,
      history_scores: record.history_scores,
      tags: school.tags
    });
  }
  return { results };
}

function predictProbability(score, targetSchool, targetMajor) {
  const schools = loadSchools();
  const { list } = loadScores();
  const school = schools.find(s => s.name === targetSchool || s.name.includes(targetSchool));
  if (!school) return { success: false, message: `未找到学校: ${targetSchool}` };
  const majorRecords = list.filter(r => r.school_code === school.code && (r.major_name.includes(targetMajor) || targetMajor.includes(r.major_name)));
  if (majorRecords.length === 0) return { success: false, message: `${school.name} 未找到 ${targetMajor} 相关专业` };
  const record = majorRecords[0];
  const historyScores = (record.history_scores || []).filter(s => s !== null).sort((a, b) => b.year - a.year);
  if (historyScores.length === 0) return { success: false, message: '无历史分数数据' };
  
  const totals = historyScores.map(s => s.total).filter(t => t > 0);
  const avgScore = totals.reduce((a, b) => a + b, 0) / totals.length;
  const diff = score - avgScore;
  let probability = diff >= 20 ? 90 : diff >= 0 ? 70 : diff >= -20 ? 40 : 15;

  return {
    success: true,
    data: {
      school_name: school.name,
      major_name: record.major_name,
      probability: probability,
      suggestion: probability >= 70 ? '建议冲刺' : probability >= 50 ? '建议稳妥' : '建议保底'
    }
  };
}

// ============================================================
// 工具定义 (OpenAI SDK 格式)
// ============================================================

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'find_school',
      description: '根据学校名称查找单个学校的详细信息（用于查找特定学校）',
      parameters: {
        type: 'object',
        properties: { name: { type: 'string', description: '学校名称' } },
        required: ['name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_schools',
      description: '按省份、标签等条件搜索符合条件的学校列表（用于"XX有哪些XX院校"这类问题）',
      parameters: {
        type: 'object',
        properties: {
          province: { type: 'string', description: '省份名称，如"北京"、"上海"等' },
          tags: { type: 'array', items: { type: 'string' }, description: '标签列表，如["985", "211", "双一流"]' },
          limit: { type: 'number', description: '返回数量限制，默认20' }
        },
        required: []
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'compare_scores',
      description: '对比多个学校同一专业的历年分数线',
      parameters: {
        type: 'object',
        properties: {
          major: { type: 'string', description: '专业名称' },
          schools: { type: 'array', items: { type: 'string' }, description: '学校名称列表' }
        },
        required: ['major', 'schools']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'predict_probability',
      description: '预测被目标学校录取的概率',
      parameters: {
        type: 'object',
        properties: {
          score: { type: 'number', description: '考生分数' },
          target_school: { type: 'string', description: '目标学校' },
          target_major: { type: 'string', description: '目标专业' }
        },
        required: ['score', 'target_school', 'target_major']
      }
    }
  }
];

function executeTool(toolName, args) {
  switch (toolName) {
    case 'find_school': return findSchool(args.name);
    case 'search_schools': return searchSchools(args);
    case 'compare_scores': return compareScores(args.major, args.schools);
    case 'predict_probability': return predictProbability(args.score, args.target_school, args.target_major);
    default: return { error: `未知工具: ${toolName}` };
  }
}

/**
 * 生成兜底回复（当AI没有生成有效回复时使用）
 * 这是一个通用的、基于工具结果的简单回复生成器
 */
function generateFallbackReply(toolResult, messages) {
  if (!toolResult) {
    return '已为您查询相关数据，但未找到匹配结果。';
  }

  // search_schools 结果
  if (toolResult.success && toolResult.schools && Array.isArray(toolResult.schools)) {
    const schools = toolResult.schools;
    if (schools.length > 0) {
      const schoolNames = schools.map(s => s.name).filter(Boolean).join('、');
      const tags = schools[0]?.tags || [];
      const province = schools[0]?.province || '';
      const tagStr = tags.length > 0 ? tags.join('、') : '院校';
      return `${province ? `在${province}` : '共'}找到${schools.length}所${tagStr}，包括：${schoolNames}。`;
    }
    return '未找到符合条件的院校。';
  }

  // find_school 结果
  if (toolResult.found && toolResult.data) {
    const school = toolResult.data;
    return `找到了${school.name}的信息。这是一所位于${school.province || '未知地区'}的${(school.tags || []).join('、') || '院校'}。${school.desc ? school.desc.slice(0, 100) + '...' : ''}`;
  }

  // compare_scores 结果
  if (toolResult.results && Array.isArray(toolResult.results)) {
    const validResults = toolResult.results.filter(r => r.found !== false);
    if (validResults.length > 0) {
      const summary = validResults.map(r => {
        const latestScore = r.history_scores && r.history_scores.length > 0 
          ? r.history_scores.sort((a, b) => b.year - a.year)[0]?.total || '暂无'
          : '暂无';
        return `${r.school_name}的${r.major_name}专业，最新分数线${latestScore}分`;
      }).join('；');
      return `已查询到以下院校的分数线数据：${summary}。`;
    }
    return '未找到匹配的院校分数线数据。';
  }

  // predict_probability 结果
  if (toolResult.success && toolResult.data) {
    const data = toolResult.data;
    return `根据您的分数${data.score || ''}分，预测${data.school_name || ''}的${data.major_name || ''}专业录取概率为${data.probability || 0}%，${data.suggestion || '建议稳妥'}。`;
  }

  // 其他情况
  if (toolResult.message) {
    return toolResult.message;
  }

  return '已为您查询相关数据，但未找到匹配结果。';
}

// ============================================================
// 主处理流程
// ============================================================

async function processQuery(prompt) {
  const systemPrompt = `你是考研咨询助手"研小助"。自然、专业地回答用户问题。当需要具体数据时调用工具获取准确信息，然后基于工具返回的数据进行回答。推荐学校时嵌入卡片：<card type="school" data='{"code":"代码","name":"名称","tags":["标签"],"province":"省份"}' />。当前日期：${dayjs().format('YYYY年MM月DD日')}`;

  let messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt }
  ];

  try {
    // 第一次调用
    let response = await client.chat.completions.create({
      model: MODEL,
      messages: messages,
      tools: TOOLS,
      tool_choice: 'auto',
      max_tokens: 2000, // 恢复合理的token数量，保证回复质量
      temperature: 0.8, // 恢复合理的温度，保证回答自然
    });

    let responseMessage = response.choices[0].message;

    // 处理工具调用
    let toolCallCount = 0;
    const MAX_TOOL_CALLS = 2; // 减少工具调用次数，加快响应
    let lastToolResults = []; // 记录最后一次工具调用结果
    
    while (responseMessage.tool_calls && toolCallCount < MAX_TOOL_CALLS) {
      toolCallCount++;
      
      // 只添加消息，不添加content（避免显示工具调用标记）
      const toolCallMessage = {
        role: responseMessage.role,
        tool_calls: responseMessage.tool_calls
      };
      messages.push(toolCallMessage);
      
      lastToolResults = []; // 清空上次结果
      
      for (const toolCall of responseMessage.tool_calls) {
        const toolName = toolCall.function.name;
        let toolArgs = {};
        
        try {
          toolArgs = JSON.parse(toolCall.function.arguments);
        } catch (e) {
          console.error('解析工具参数失败:', e);
          toolArgs = {};
        }
        
        const toolResult = executeTool(toolName, toolArgs);
        lastToolResults.push(toolResult);

        messages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(toolResult),
        });
      }

      // 优化：如果工具已经返回了足够的数据，直接让AI生成回复，不再继续调用工具
      // 这样可以减少不必要的工具调用，加快响应速度
      const hasEnoughData = lastToolResults.some(r => 
        (r.success && r.schools && r.schools.length > 0) || // search_schools有结果
        (r.found && r.data) || // find_school有结果
        (r.results && r.results.length > 0) // compare_scores有结果
      );
      
      // 如果已经有足够数据，强制不使用工具，直接生成回复
      const toolChoice = (toolCallCount >= MAX_TOOL_CALLS || hasEnoughData) ? 'none' : 'auto';
      
      response = await client.chat.completions.create({
        model: MODEL,
        messages: messages,
        tools: TOOLS,
        tool_choice: toolChoice,
        max_tokens: 2000, // 恢复合理的token数量，保证回复质量
        temperature: 0.8, // 恢复合理的温度，保证回答自然
      });
      responseMessage = response.choices[0].message;
    }
    
    // 如果达到最大工具调用次数，记录警告
    if (toolCallCount >= MAX_TOOL_CALLS) {
      console.warn('工具调用次数达到上限，强制返回结果');
    }

    let finalContent = responseMessage.content || '';
    
    // 检查是否包含DSML标记（包括全角和半角字符）
    const hasDSML = finalContent && (
      finalContent.includes('DSML') || 
      finalContent.includes('｜DSML') || 
      finalContent.includes('|DSML') ||
      finalContent.includes('function_calls') ||
      finalContent.includes('invoke')
    );
    
    // 如果达到工具调用上限且内容包含DSML标记，清理DSML但保留AI回复
    // 不要强制清空，让AI的回复有机会被使用
    if (toolCallCount >= MAX_TOOL_CALLS && hasDSML) {
      console.log('检测到DSML标记且达到工具调用上限，清理DSML标记');
      // 不清空finalContent，只清理DSML标记
    }
    
    // 清理工具调用标记（DSML格式）- 支持全角和半角字符
    if (finalContent) {
      finalContent = finalContent
        // 清理DSML标记（支持全角｜和半角|）
        .replace(/<[｜|]DSML[｜|]function_calls[｜|]>/gi, '')
        .replace(/<\/[｜|]DSML[｜|]function_calls>/gi, '')
        .replace(/<[｜|]DSML[｜|]invoke[^>]*>/gi, '')
        .replace(/<\/[｜|]DSML[｜|]invoke>/gi, '')
        .replace(/<[｜|]DSML[｜|]parameter[^>]*>.*?<\/[｜|]DSML[｜|]parameter>/gis, '')
        .replace(/<[｜|]DSML[｜|][^>]*>/g, '')
        .replace(/<\/[｜|]DSML[｜|][^>]*>/g, '')
        .replace(/<[｜|]DSML[｜|][^｜|]*[｜|]>/g, '')
        // 清理可能的其他格式
        .replace(/<[｜|][^>]*[｜|]>/g, '')
        .replace(/<invoke[^>]*>/gi, '')
        .replace(/<\/invoke>/gi, '')
        .replace(/<parameter[^>]*>.*?<\/parameter>/gis, '')
        // 只清理多余空行（保留Markdown格式）
        .replace(/\n{4,}/g, '\n\n\n') // 4个以上换行合并为3个
        .replace(/[ \t]{3,}/g, ' ') // 3个以上空格/制表符合并为一个
        .replace(/^\s+|\s+$/gm, '') // 每行首尾空白
        .replace(/^\s+|\s+$/g, '') // 整体首尾空白
        .trim();
    }
    
    // 通用兜底逻辑：只有当AI完全没有生成回复时，才使用兜底
    // 重要：不要因为回复短就覆盖，AI可能已经生成了有效回复
    if (!finalContent || finalContent.trim().length === 0) {
      // AI完全没有生成回复，使用兜底
      if (lastToolResults.length > 0) {
        finalContent = generateFallbackReply(lastToolResults[0], messages);
      } else {
        finalContent = '抱歉，我无法处理您的请求，请稍后重试。';
      }
    }
    // 如果AI已经生成了回复（即使很短），也使用它，不要覆盖
    
    const cards = [];
    
    // 从回复文本中提取卡片
    const cardRegex = /<card\s+type="(\w+)"\s+data='([^']+)'\s*\/>/g;
    let match;
    while ((match = cardRegex.exec(finalContent)) !== null) {
      try { cards.push({ type: match[1], data: JSON.parse(match[2]) }); } catch (e) {}
    }
    
    // 如果工具返回了学校列表且没有卡片，自动生成卡片
    if (cards.length === 0 && lastToolResults.length > 0) {
      const firstResult = lastToolResults[0];
      if (firstResult.success && firstResult.schools && Array.isArray(firstResult.schools)) {
        // 为所有学校生成卡片（不限制数量）
        firstResult.schools.forEach(school => {
          try {
            // 确保数据完整
            if (school && school.name) {
              cards.push({
                type: 'school',
                data: {
                  code: school.code || '',
                  name: school.name || '未知学校',
                  tags: Array.isArray(school.tags) ? school.tags : [],
                  province: school.province || ''
                }
              });
            }
          } catch (e) {
            console.error('生成卡片失败:', e, school);
          }
        });
      }
      
      // 如果find_school返回了单个学校，也生成卡片
      if (firstResult.found && firstResult.data && firstResult.data.name) {
        try {
          cards.push({
            type: 'school',
            data: {
              code: firstResult.data.code || '',
              name: firstResult.data.name || '未知学校',
              tags: Array.isArray(firstResult.data.tags) ? firstResult.data.tags : [],
              province: firstResult.data.province || ''
            }
          });
        } catch (e) {
          console.error('生成单个学校卡片失败:', e);
        }
      }
    }

    return { success: true, reply: finalContent, cards };

  } catch (error) {
    console.error('SDK 处理错误:', error);
    return { success: false, error: error.message };
  }
}

// 云函数入口
exports.main = async (event) => {
  const { prompt, action } = event;
  if (action === 'health') return { success: true, status: 'ok' };
  if (!API_KEY) return { success: false, error: '未配置 LLM_API_KEY' };
  if (!prompt) return { success: false, error: '缺少 prompt 参数' };
  return await processQuery(prompt);
};

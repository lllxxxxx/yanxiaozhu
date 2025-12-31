/**
 * 考研数据结构化查询接口
 * 
 * 功能：
 * - getSchools: 按省份、标签分页筛选院校
 * - getScoreTrend: 查询专业分数线趋势
 * - searchMajors: 模糊搜索专业
 */

const fs = require('fs');
const path = require('path');

// ============================================================
// MOCK 数据（兜底数据，用于开发调试）
// ============================================================

const MOCK_SCHOOLS = [
  {
    code: '10001',
    name: '北京大学',
    province: '北京',
    city: '北京',
    tags: ['985', '211', '双一流', '自划线'],
    desc: '北京大学是中国第一所国立综合性大学，也是中国最高学府之一。学校在理学、医学、工学、法学、经济学等领域具有突出优势，考研竞争激烈，分数线较高。',
    rank: 1
  },
  {
    code: '10003',
    name: '清华大学',
    province: '北京',
    city: '北京',
    tags: ['985', '211', '双一流', '自划线'],
    desc: '清华大学是中国著名高等学府，以工科见长，在计算机、电子、机械等专业领域享有盛誉。考研难度极高，对考生综合素质要求严格。',
    rank: 2
  },
  {
    code: '10335',
    name: '浙江大学',
    province: '浙江',
    city: '杭州',
    tags: ['985', '211', '双一流', '自划线'],
    desc: '浙江大学是综合性研究型大学，在工学、医学、农学等领域实力强劲。学校位于杭州，环境优美，是考研热门院校之一。',
    rank: 3
  }
];

const MOCK_SCORES = [
  {
    school_code: '10001',
    school_name: '北京大学',
    major_code: '081200',
    major_name: '计算机科学与技术',
    type: '学硕',
    college: '信息科学技术学院',
    exam_subjects: ['101政治', '201英语一', '301数学一', '408计算机学科专业基础'],
    history_scores: [
      {
        year: 2024,
        total: 380,
        politics: 55,
        english: 55,
        math: 90,
        pro_course: 90,
        remarks: '复试线'
      }
    ]
  },
  {
    school_code: '10001',
    school_name: '北京大学',
    major_code: '025100',
    major_name: '金融',
    type: '专硕',
    college: '光华管理学院',
    exam_subjects: ['101政治', '204英语二', '303数学三', '431金融学综合'],
    history_scores: [
      {
        year: 2024,
        total: 385,
        politics: 60,
        english: 60,
        math: 90,
        pro_course: 90,
        remarks: '复试线'
      }
    ]
  },
  {
    school_code: '10003',
    school_name: '清华大学',
    major_code: '081200',
    major_name: '计算机科学与技术',
    type: '学硕',
    college: '计算机科学与技术系',
    exam_subjects: ['101政治', '201英语一', '301数学一', '912计算机专业基础综合'],
    history_scores: [
      {
        year: 2024,
        total: 385,
        politics: 55,
        english: 55,
        math: 90,
        pro_course: 90,
        remarks: '复试线'
      }
    ]
  },
  {
    school_code: '10003',
    school_name: '清华大学',
    major_code: '080200',
    major_name: '机械工程',
    type: '学硕',
    college: '机械工程系',
    exam_subjects: ['101政治', '201英语一', '301数学一', '905机械设计基础'],
    history_scores: [
      {
        year: 2024,
        total: 360,
        politics: 50,
        english: 50,
        math: 80,
        pro_course: 80,
        remarks: '复试线'
      }
    ]
  },
  {
    school_code: '10335',
    school_name: '浙江大学',
    major_code: '081200',
    major_name: '计算机科学与技术',
    type: '学硕',
    college: '计算机科学与技术学院',
    exam_subjects: ['101政治', '201英语一', '301数学一', '408计算机学科专业基础'],
    history_scores: [
      {
        year: 2024,
        total: 365,
        politics: 55,
        english: 55,
        math: 85,
        pro_course: 85,
        remarks: '复试线'
      }
    ]
  },
  {
    school_code: '10335',
    school_name: '浙江大学',
    major_code: '025100',
    major_name: '金融',
    type: '专硕',
    college: '经济学院',
    exam_subjects: ['101政治', '204英语二', '303数学三', '431金融学综合'],
    history_scores: [
      {
        year: 2024,
        total: 370,
        politics: 55,
        english: 55,
        math: 85,
        pro_course: 85,
        remarks: '复试线'
      }
    ]
  }
];

// ============================================================
// 数据缓存
// ============================================================

let schoolsCache = null;
let scoresCache = null;
let lastLoadTime = 0;
let useMockData = false; // 标记是否使用 Mock 数据
const CACHE_TTL = 5 * 60 * 1000; // 缓存 5 分钟

/**
 * 加载院校数据（带缓存和兜底逻辑）
 */
function loadSchools() {
  const now = Date.now();
  if (schoolsCache && (now - lastLoadTime) < CACHE_TTL) {
    return schoolsCache;
  }

  try {
    const dataPath = path.join(__dirname, 'data', 'database_schools.json');
    console.log('加载学校数据路径:', dataPath);
    
    // 检查文件是否存在
    if (!fs.existsSync(dataPath)) {
      console.warn('院校数据文件不存在，使用内置 MOCK 数据');
      useMockData = true;
      schoolsCache = MOCK_SCHOOLS;
    } else {
      const raw = fs.readFileSync(dataPath, 'utf-8');
      const parsed = JSON.parse(raw);
      
      if (!Array.isArray(parsed) || parsed.length === 0) {
        console.warn('院校数据格式不正确，使用内置 MOCK 数据');
        useMockData = true;
        schoolsCache = MOCK_SCHOOLS;
      } else {
        schoolsCache = parsed;
        useMockData = false;
      }
    }
    lastLoadTime = now;
    return schoolsCache;
  } catch (error) {
    console.error('加载院校数据失败:', error.message);
    useMockData = true;
    schoolsCache = MOCK_SCHOOLS;
    lastLoadTime = now;
    return schoolsCache;
  }
}

/**
 * 加载分数线数据
 */
function loadScores() {
  const now = Date.now();
  if (scoresCache && (now - lastLoadTime) < CACHE_TTL) {
    return scoresCache;
  }

  try {
    const dataPath = path.join(__dirname, 'data', 'database_scores_full.jsonl');
    console.log('加载分数数据路径:', dataPath);
    
    const mockMap = new Map();
    const mockList = [];
    for (const record of MOCK_SCORES) {
      const key = `${record.school_code}_${record.major_code}`;
      mockMap.set(key, record);
      mockList.push(record);
    }

    if (!fs.existsSync(dataPath)) {
      console.warn('分数线数据文件不存在，使用内置 MOCK 数据');
      useMockData = true;
      scoresCache = { map: mockMap, list: mockList };
    } else {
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

      if (scoresMap.size === 0) {
        console.warn('解析后分数数据为空，使用内置 MOCK 数据');
        useMockData = true;
        scoresCache = { map: mockMap, list: mockList };
      } else {
        scoresCache = { map: scoresMap, list: scoresList };
        useMockData = false;
      }
    }
    lastLoadTime = now;
    return scoresCache;
  } catch (error) {
    console.error('加载分数数据失败:', error.message);
    useMockData = true;
    const mockMap = new Map();
    const mockList = [];
    for (const record of MOCK_SCORES) {
      const key = `${record.school_code}_${record.major_code}`;
      mockMap.set(key, record);
      mockList.push(record);
    }
    scoresCache = { map: mockMap, list: mockList };
    lastLoadTime = now;
    return scoresCache;
  }
}

// ============================================================
// API 实现
// ============================================================

/**
 * 获取院校列表
 * @param {Object} params
 * @param {string} [params.province] - 省份筛选
 * @param {string[]} [params.tags] - 标签筛选 (985, 211, 双一流等)
 * @param {number} [params.page=1] - 页码
 * @param {number} [params.pageSize=20] - 每页数量
 */
function getSchools(params = {}) {
  const { province, tags = [], page = 1, pageSize = 20 } = params;
  let schools = loadSchools();

  // 省份筛选
  if (province) {
    schools = schools.filter(s => s.province === province);
  }

  // 标签筛选（包含任意一个标签即可）
  if (tags.length > 0) {
    schools = schools.filter(s => {
      const schoolTags = s.tags || [];
      return tags.some(tag => schoolTags.includes(tag));
    });
  }

  // 按排名排序
  schools.sort((a, b) => (a.rank || 999) - (b.rank || 999));

  // 分页
  const total = schools.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const pageData = schools.slice(start, start + pageSize);

  // 为每个学校附加一个热门专业的最新分数
  const { list: scoresList } = loadScores();
  const data = pageData.map(school => {
    // 找到该学校的第一个有分数的专业
    const schoolScores = scoresList.filter(r => r.school_code === school.code);
    let topMajor = null;
    let latestScore = null;

    if (schoolScores.length > 0) {
      // 取第一个有效分数的专业
      for (const record of schoolScores) {
        const validScores = (record.history_scores || []).filter(s => s && s.total > 0);
        if (validScores.length > 0) {
          validScores.sort((a, b) => b.year - a.year);
          topMajor = {
            major_code: record.major_code,
            major_name: record.major_name,
            type: record.type
          };
          latestScore = validScores[0];
          break;
        }
      }
    }

    return {
      ...school,
      top_major: topMajor,
      latest_score: latestScore
    };
  });

  return {
    success: true,
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages
    },
    isMockData: useMockData // 标识是否使用 Mock 数据
  };
}

/**
 * 获取专业分数线趋势
 * @param {Object} params
 * @param {string} params.school_code - 院校代码
 * @param {string} params.major_code - 专业代码
 */
function getScoreTrend(params = {}) {
  const { school_code, major_code } = params;

  if (!school_code || !major_code) {
    return {
      success: false,
      error: '缺少 school_code 或 major_code 参数'
    };
  }

  const { map } = loadScores();
  const key = `${school_code}_${major_code}`;
  let record = map.get(key);

  // 如果找不到数据，尝试从 Mock 数据中查找
  if (!record && useMockData) {
    record = MOCK_SCORES.find(r => 
      r.school_code === school_code && r.major_code === major_code
    );
  }

  if (!record) {
    return {
      success: false,
      error: '未找到对应的分数线数据',
      hint: useMockData ? '当前使用 Mock 数据，请检查学校代码和专业代码是否正确' : ''
    };
  }

  // 确保历史数据按年份降序排列
  const historyScores = (record.history_scores || [])
    .filter(s => s !== null)
    .sort((a, b) => b.year - a.year);

  return {
    success: true,
    data: {
      school_code: record.school_code,
      school_name: record.school_name,
      major_code: record.major_code,
      major_name: record.major_name,
      type: record.type,
      college: record.college,
      exam_subjects: record.exam_subjects,
      history_scores: historyScores,
      // 计算趋势
      trend: calculateTrend(historyScores)
    },
    isMockData: useMockData // 标识是否使用 Mock 数据
  };
}

/**
 * 计算分数线趋势
 */
function calculateTrend(historyScores) {
  if (historyScores.length < 2) {
    return { direction: 'stable', change: 0 };
  }

  const recent = historyScores[0]?.total || 0;
  const previous = historyScores[1]?.total || 0;
  const change = recent - previous;

  let direction = 'stable';
  if (change > 10) direction = 'up';
  else if (change < -10) direction = 'down';

  return {
    direction,
    change,
    recent,
    previous
  };
}

/**
 * 模糊搜索专业（支持无关键词时返回所有专业）
 * @param {Object} params
 * @param {string} [params.keyword] - 搜索关键词（可选，为空时返回所有专业）
 * @param {number} [params.limit=1000] - 返回数量限制
 * @param {string} [params.province] - 省份筛选
 * @param {string[]} [params.tags] - 标签筛选
 * @param {number} [params.page=1] - 页码（当keyword为空时使用）
 * @param {number} [params.pageSize=20] - 每页数量
 */
function searchMajors(params = {}) {
  const { keyword = '', limit = 1000, province, tags = [], page = 1, pageSize = 20 } = params;

  const { list } = loadScores();
  const schools = loadSchools();
  
  // 构建学校信息 Map
  const schoolMap = new Map();
  for (const s of schools) {
    schoolMap.set(s.code, s);
  }

  // 筛选数据
  let matched = list;
  
  // 如果有关键词，进行模糊匹配
  if (keyword && keyword.trim()) {
    matched = list.filter(record => {
      const majorName = record.major_name || '';
      const schoolName = record.school_name || '';
      return majorName.includes(keyword) || schoolName.includes(keyword);
    });
  }

  // 应用省份筛选
  if (province) {
    matched = matched.filter(record => {
      const schoolInfo = schoolMap.get(record.school_code);
      return schoolInfo && schoolInfo.province === province;
    });
  }

  // 应用标签筛选
  if (tags.length > 0) {
    matched = matched.filter(record => {
      const schoolInfo = schoolMap.get(record.school_code);
      const schoolTags = schoolInfo?.tags || [];
      return tags.some(tag => schoolTags.includes(tag));
    });
  }

  // 去重并聚合
  const resultMap = new Map();
  for (const record of matched) {
    const key = `${record.school_code}_${record.major_code}`;
    if (!resultMap.has(key)) {
      const schoolInfo = schoolMap.get(record.school_code) || {};
      resultMap.set(key, {
        school_code: record.school_code,
        school_name: record.school_name,
        major_code: record.major_code,
        major_name: record.major_name,
        type: record.type,
        college: record.college,
        province: schoolInfo.province,
        tags: schoolInfo.tags || [],
        // 最新分数
        latest_score: getLatestScore(record.history_scores)
      });
    }
  }

  const allResults = Array.from(resultMap.values());
  
  // 如果有关键词，直接返回（不分页）
  if (keyword && keyword.trim()) {
    const results = allResults.slice(0, limit);
    return {
      success: true,
      data: results,
      total: allResults.length,
      isMockData: useMockData
    };
  }
  
  // 如果没有关键词，使用分页
  const total = allResults.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  const results = allResults.slice(start, start + pageSize);
  
  return {
    success: true,
    data: results,
    total: total,
    pagination: {
      page,
      pageSize,
      total,
      totalPages
    },
    isMockData: useMockData
  };
}

/**
 * 获取最新年份的分数
 */
function getLatestScore(historyScores) {
  if (!historyScores || historyScores.length === 0) {
    return null;
  }

  const validScores = historyScores.filter(s => s !== null);
  if (validScores.length === 0) {
    return null;
  }

  validScores.sort((a, b) => b.year - a.year);
  return validScores[0];
}

// ============================================================
// 云函数入口
// ============================================================

exports.main = async (event, context) => {
  const { action, params = {} } = event;

  switch (action) {
    case 'getSchools':
      return getSchools(params);
    
    case 'getScoreTrend':
      return getScoreTrend(params);
    
    case 'searchMajors':
      return searchMajors(params);
    
    default:
      return {
        success: false,
        error: `未知的 action: ${action}`,
        available_actions: ['getSchools', 'getScoreTrend', 'searchMajors']
      };
  }
};

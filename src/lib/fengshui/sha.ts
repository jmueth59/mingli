// 煞气识别核心引擎 — 外煞 + 内煞
// 源自 mingli 堪舆子 skill (references: 常见外煞/内煞表)
//
// 输入: 用户用自然语言描述的户型/周边环境
// 输出: 识别到的煞气 + 化解方案 + 严重度评分
//
// v1 简化: 关键词匹配 (外煞/内煞都有特征词)
//   未来可升级到 AI 直接从描述提取 (Day 14 P4 后)

export type Severity = 'minor' | 'moderate' | 'severe';

export interface ShaInput {
  /** 户型/周边描述 (用户自然语言, 200-1000 字) */
  description: string;
  /** (可选) 主要居住人出生年, 用于本命年检查 */
  residentBirthYear?: number;
}

export interface ShaHit {
  /** 煞名 */
  name: string;
  /** 类型: external (外煞/峦头) / internal (内煞/格局) */
  type: 'external' | 'internal';
  /** 严重度 */
  severity: Severity;
  /** 形态描述 */
  form: string;
  /** 化解方案 (按移形易位 > 摆件 优先级) */
  remedy: string[];
  /** 命中的关键词 (在用户描述里找到的) */
  matchedKeywords: string[];
}

/** 外煞表 (8 大常见) */
const EXTERNAL_SHA: { name: string; keywords: string[]; form: string; remedy: string[]; severity: Severity }[] = [
  {
    name: '路冲煞 (弓箭煞)',
    keywords: ['路冲', '直路', '正对路', '笔直', '大门对着路', '路正对', '马路直冲'],
    form: '道路笔直正冲你家大门 (路相当于水, 直来直去为冲)',
    remedy: ['门前立泰山石敢当', '门上挂凸镜', '在门内 1 米处设屏风/玄关'],
    severity: 'severe',
  },
  {
    name: '天斩煞',
    keywords: ['天斩', '两楼', '缝隙', '楼缝', '两栋楼', '楼之间'],
    form: '两栋高楼之间的狭窄缝隙正对你家窗户',
    remedy: ['窗台放铜貔貅 (头朝外)', '挂铜葫芦', '加厚窗帘挡煞气'],
    severity: 'severe',
  },
  {
    name: '壁刀煞',
    keywords: ['壁刀', '墙角', '邻楼', '隔壁', '对面楼角'],
    form: '邻楼墙角像刀一样切向你家',
    remedy: ['朝外凸镜化解', '挂山海镇'],
    severity: 'moderate',
  },
  {
    name: '反弓煞',
    keywords: ['反弓', '弯道', '弧形', '高架', '弯过来', '弯的'],
    form: '弯道或高架的弓背对着你家, 气场被弹走',
    remedy: ['如能搬最好', '高墙/密植树木遮挡', '凸镜'],
    severity: 'severe',
  },
  {
    name: '开口煞',
    keywords: ['开口', '停车场', '车库', '地下车库'],
    form: '停车场/车库出入口正对你家',
    remedy: ['屏风', '假山/灌木丛遮挡'],
    severity: 'moderate',
  },
  {
    name: '枯树烂木',
    keywords: ['枯树', '死树', '烂木', '枯木', '树死了'],
    form: '门前或窗前有枯死的树木',
    remedy: ['直接移除', '在原位种新树覆盖'],
    severity: 'minor',
  },
  {
    name: '尖角煞',
    keywords: ['尖角', '烟囱', '塔', '尖塔', '建筑尖角'],
    form: '邻建筑/烟囱尖角冲射你家',
    remedy: ['凸镜', '挂化煞符'],
    severity: 'moderate',
  },
];

/** 内煞表 (6 大常见) */
const INTERNAL_SHA: { name: string; keywords: string[]; form: string; remedy: string[]; severity: Severity }[] = [
  {
    name: '穿堂风',
    keywords: ['穿堂', '大门对后门', '大门对窗', '前后通透'],
    form: '大门正对后门或窗户, 气场直来直去不留财',
    remedy: ['设玄关', '屏风阻隔', '半高柜', '珠帘'],
    severity: 'moderate',
  },
  {
    name: '厕所冲财位',
    keywords: ['厕所在财位', '厕所对大门', '厕所门对门'],
    form: '财位 (向星旺位) 上是厕所, 秽气压财',
    remedy: ['保持厕所洁净', '常关厕所门', '加强通风', '放铜葫芦吸秽'],
    severity: 'severe',
  },
  {
    name: '厨厕相邻',
    keywords: ['厨房挨厕所', '厨厕相邻', '厨厕门对'],
    form: '厨房与厕所门相对/相邻, 水火交冲',
    remedy: ['错开门向', '常关其一', '用储物柜阻隔'],
    severity: 'moderate',
  },
  {
    name: '床头靠厕',
    keywords: ['床头靠墙后是厕所', '卧室墙后是厕', '床头贴厕所'],
    form: '卧室床头那面墙另一边是厕所, 秽气入脑',
    remedy: ['换床头方向', '此卧室不宜长住', '床头挂葫芦'],
    severity: 'severe',
  },
  {
    name: '横梁压床',
    keywords: ['横梁', '梁压', '梁在床'],
    form: '横梁正压床头或睡眠区, 压力大',
    remedy: ['换床位', '做假天花遮盖', '床头挂葫芦'],
    severity: 'moderate',
  },
  {
    name: '镜对床',
    keywords: ['镜子对床', '镜对床', '穿衣镜对床'],
    form: '卧室镜子正对睡床, 影响睡眠',
    remedy: ['移开', '夜间用布遮盖', '镜子靠墙不要对床'],
    severity: 'minor',
  },
];

/** 煞气识别主入口 */
export function identifySha(input: ShaInput): { hits: ShaHit[]; description: string } {
  const desc = input.description;
  const hits: ShaHit[] = [];

  for (const ext of EXTERNAL_SHA) {
    const matched = ext.keywords.filter((k) => desc.includes(k));
    if (matched.length > 0) {
      hits.push({
        name: ext.name,
        type: 'external',
        severity: ext.severity,
        form: ext.form,
        remedy: ext.remedy,
        matchedKeywords: matched,
      });
    }
  }

  for (const int of INTERNAL_SHA) {
    const matched = int.keywords.filter((k) => desc.includes(k));
    if (matched.length > 0) {
      hits.push({
        name: int.name,
        type: 'internal',
        severity: int.severity,
        form: int.form,
        remedy: int.remedy,
        matchedKeywords: matched,
      });
    }
  }

  return { hits, description: desc };
}

export interface ShaResult {
  /** 命中数量 */
  hitCount: number;
  /** 命中的煞 (按严重度排序) */
  hits: ShaHit[];
  /** 用户原始描述 */
  description: string;
  /** 整体严重度 (按命中最高) */
  overallSeverity: Severity;
}

/** 包装识别结果, 输出 sha 报告 */
export function calcSha(input: ShaInput): ShaResult {
  const { hits, description } = identifySha(input);
  const order: Severity[] = ['severe', 'moderate', 'minor'];
  const sorted = [...hits].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
  const overallSeverity = sorted[0]?.severity || 'minor';
  return {
    hitCount: hits.length,
    hits: sorted,
    description,
    overallSeverity,
  };
}

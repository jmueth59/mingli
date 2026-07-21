export const SHA_METHOD_VERSION = 'space-observation-keywords-v1' as const;

export type ReviewPriority = 'low' | 'medium' | 'high';

export interface ShaInput {
  description: string;
}

export interface ShaHit {
  traditionalLabel: string;
  category: 'external' | 'internal';
  reviewPriority: ReviewPriority;
  observation: string;
  matchedKeywords: string[];
  verificationQuestions: string[];
  practicalChecks: string[];
}

interface ObservationRule extends Omit<ShaHit, 'matchedKeywords'> {
  keywords: string[];
}

const OBSERVATION_RULES: ObservationRule[] = [
  {
    traditionalLabel: '路冲', category: 'external', reviewPriority: 'high',
    keywords: ['路冲', '直路', '正对路', '大门对着路', '路正对', '马路直冲'],
    observation: '描述中可能存在道路轴线直对出入口或窗户的情况。',
    verificationQuestions: ['道路与门窗是否真的处于同一轴线？', '车速、车流、夜间灯光和出入口距离是多少？'],
    practicalChecks: ['现场核对交通安全、噪声、灯光与隐私', '必要时咨询物业或交通/建筑专业人员'],
  },
  {
    traditionalLabel: '楼间窄缝', category: 'external', reviewPriority: 'medium',
    keywords: ['天斩', '两楼', '缝隙', '楼缝', '两栋楼', '楼之间'],
    observation: '描述中可能存在两栋建筑之间窄缝正对门窗的情况。',
    verificationQuestions: ['窄缝是否正对主要门窗？', '强风、噪声、眩光或采光变化是否可测？'],
    practicalChecks: ['在不同时段记录风、光和噪声', '以窗帘、玻璃和通风方案解决可观察问题'],
  },
  {
    traditionalLabel: '建筑尖角', category: 'external', reviewPriority: 'low',
    keywords: ['壁刀', '墙角', '对面楼角', '尖角', '烟囱', '尖塔', '建筑尖角'],
    observation: '描述中可能有建筑边角或突出物进入主要视线。',
    verificationQuestions: ['是否影响采光、视线、隐私或形成眩光？'],
    practicalChecks: ['只按实际采光、视线和隐私影响评估', '不要用文化标签代替建筑安全结论'],
  },
  {
    traditionalLabel: '弯道或高架外侧', category: 'external', reviewPriority: 'high',
    keywords: ['反弓', '弯道', '高架', '弯过来'],
    observation: '描述中可能靠近弯道或高架外侧。',
    verificationQuestions: ['是否存在车辆冲出风险、噪声、振动、尾气或强光？'],
    practicalChecks: ['核对防撞设施、退界距离与夜间噪声', '重大安全问题咨询物业、道路或建筑专业人员'],
  },
  {
    traditionalLabel: '车库出入口', category: 'external', reviewPriority: 'high',
    keywords: ['开口', '停车场', '车库', '地下车库'],
    observation: '描述中可能有车库或停车场出入口正对居住空间。',
    verificationQuestions: ['车辆灯光、噪声、尾气和行人动线是否影响使用？'],
    practicalChecks: ['分早晚高峰记录噪声与灯光', '核对通风和行人安全设施'],
  },
  {
    traditionalLabel: '枯树', category: 'external', reviewPriority: 'high',
    keywords: ['枯树', '死树', '烂木', '枯木', '树死了'],
    observation: '描述中可能有枯死或结构不稳定的树木。',
    verificationQuestions: ['树干、根系或枝条是否有倒伏风险？'],
    practicalChecks: ['由物业或合格树艺师现场评估', '不要自行处理大型树木'],
  },
  {
    traditionalLabel: '门窗直通', category: 'internal', reviewPriority: 'medium',
    keywords: ['穿堂', '大门对后门', '大门对窗', '前后通透'],
    observation: '描述中可能存在入口与门窗直接贯通。',
    verificationQuestions: ['是否产生明显穿堂风、隐私暴露或空调能耗问题？'],
    practicalChecks: ['实测风感、隐私与温度', '按需要使用普通隔断、窗帘或家具组织动线'],
  },
  {
    traditionalLabel: '卫生间邻近主要空间', category: 'internal', reviewPriority: 'medium',
    keywords: ['厕所在财位', '厕所对大门', '厕所门对门', '床头靠墙后是厕所', '卧室墙后是厕', '床头贴厕所'],
    observation: '描述中可能存在卫生间邻近入口、卧室或主要活动区。',
    verificationQuestions: ['是否有潮气、异味、排水噪声或渗漏迹象？'],
    practicalChecks: ['检查防水、排风、地漏与管道噪声', '渗漏或霉变交由维修专业人员处理'],
  },
  {
    traditionalLabel: '厨卫相邻', category: 'internal', reviewPriority: 'medium',
    keywords: ['厨房挨厕所', '厨厕相邻', '厨厕门对'],
    observation: '描述中厨房与卫生间可能相邻或门口相对。',
    verificationQuestions: ['防水、排风、异味和清洁动线是否相互影响？'],
    practicalChecks: ['核对独立排风和防水状况', '按食品卫生和维修标准处理，不作吉凶判断'],
  },
  {
    traditionalLabel: '梁位邻近睡眠区', category: 'internal', reviewPriority: 'medium',
    keywords: ['横梁', '梁压', '梁在床'],
    observation: '描述中梁位可能邻近床或主要活动区。',
    verificationQuestions: ['净高、碰撞风险和视觉压迫是否影响实际使用？'],
    practicalChecks: ['优先调整家具以保证净高和动线', '任何结构改动先咨询建筑专业人员'],
  },
  {
    traditionalLabel: '镜面正对睡眠区', category: 'internal', reviewPriority: 'low',
    keywords: ['镜子对床', '镜对床', '穿衣镜对床'],
    observation: '描述中镜面可能直接反射床或夜间光源。',
    verificationQuestions: ['夜间反光、眩光或隐私感是否实际影响使用？'],
    practicalChecks: ['按实际反光情况调整角度或遮挡', '不把睡眠问题归因于单一文化标签'],
  },
];

export interface ShaResult {
  method: {
    id: typeof SHA_METHOD_VERSION;
    evidenceGrade: 'keyword-match-only';
    visualConfirmation: false;
    outcomeClaims: false;
  };
  hitCount: number;
  hits: ShaHit[];
  description: string;
  overallReviewPriority: ReviewPriority | 'none';
  limitations: string[];
}

export function identifySha(input: ShaInput): { hits: ShaHit[]; description: string } {
  const hits = OBSERVATION_RULES.flatMap<ShaHit>((rule) => {
    const matchedKeywords = rule.keywords.filter((keyword) => input.description.includes(keyword));
    return matchedKeywords.length ? [{
      traditionalLabel: rule.traditionalLabel,
      category: rule.category,
      reviewPriority: rule.reviewPriority,
      observation: rule.observation,
      matchedKeywords,
      verificationQuestions: [...rule.verificationQuestions],
      practicalChecks: [...rule.practicalChecks],
    }] : [];
  });
  return { hits, description: input.description };
}

export function calcSha(input: ShaInput): ShaResult {
  const { hits, description } = identifySha(input);
  const priorityOrder: ReviewPriority[] = ['high', 'medium', 'low'];
  const sorted = [...hits].sort((a, b) => priorityOrder.indexOf(a.reviewPriority) - priorityOrder.indexOf(b.reviewPriority));
  return {
    method: {
      id: SHA_METHOD_VERSION,
      evidenceGrade: 'keyword-match-only',
      visualConfirmation: false,
      outcomeClaims: false,
    },
    hitCount: sorted.length,
    hits: sorted,
    description,
    overallReviewPriority: sorted[0]?.reviewPriority || 'none',
    limitations: [
      'keyword-match-is-not-site-diagnosis',
      'traditional-labels-do-not-prove-causation-or-outcomes',
      'safety-structural-moisture-and-traffic-issues-require-qualified-inspection',
    ],
  };
}

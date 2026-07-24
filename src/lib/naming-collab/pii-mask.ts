// PII 脱敏中间件
// D1: 用于 "公开分享" 场景 — owner 分享 session 给家庭以外的人时
// - 自动把姓名 / 出生日期 / 出生时辰 / 经度 替换成 [已隐藏]
// - 保留通用建议 / 候选名字 / 投票等非 PII 信息

const HAN_NAME_PATTERN = /[\u4e00-\u9fa5]{2,4}/g;        // 2-4 汉字
const DATE_PATTERN = /\d{4}\s*[-/年]\s*\d{1,2}\s*[-/月]\s*\d{1,2}\s*[日]?/g;
const TIME_PATTERN = /\d{1,2}\s*:\s*\d{2}|\d{1,2}\s*时\s*\d{0,2}\s*分?/g;
const PHONE_PATTERN = /(?<!\d)1[3-9]\d{9}(?!\d)/g;     // 中国大陆手机号 11 位, 前后不能接数字
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
// 中国大陆身份证 18 位: 地区码 6 + 生日 8 + 顺序 3 + 校验 1 — 用 word boundary
const ID_CARD_PATTERN = /(?<!\d)[1-9]\d{5}(?:18|19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g;

export type PiiMaskLevel = 'off' | 'light' | 'medium' | 'strict';

export interface PiiMaskOptions {
  level?: PiiMaskLevel;
  /** 已知要保留的姓氏 (例: "陈") — 不被当作姓名脱敏 */
  keepSurname?: string;
}

/**
 * 对一段文本做 PII 脱敏
 *
 * level:
 *   - 'off'    原样返回
 *   - 'light'  只脱敏 手机号 / 邮箱 / 身份证 (通用 web 暴露)
 *   - 'medium' + 出生日期 / 时间 (命理行业标准)
 *   - 'strict' + 姓名 (最严, 默认公开分享用 medium, 不暴露姓名)
 */
export function maskPii(text: string, options: PiiMaskOptions = {}): string {
  const level = options.level ?? 'medium';
  if (level === 'off') return text;

  let masked = text;

  // light+ 都要脱的 (顺序重要: 先长后短, 先 ID card 后 phone, 避免身份证前 11 位被当手机号)
  if (level === 'light' || level === 'medium' || level === 'strict') {
    masked = masked.replace(ID_CARD_PATTERN, '[身份证已隐藏]');
    masked = masked.replace(PHONE_PATTERN, '[手机号已隐藏]');
    masked = masked.replace(EMAIL_PATTERN, '[邮箱已隐藏]');
  }

  // medium+ 要脱的
  if (level === 'medium' || level === 'strict') {
    masked = masked.replace(DATE_PATTERN, ' [日期已隐藏] ');
    masked = masked.replace(TIME_PATTERN, ' [时辰已隐藏] ');
    // 折叠多余空格
    masked = masked.replace(/\s+/g, ' ').trim();
  }

  // strict 才脱姓名 (容易被误伤, 默认不开)
  if (level === 'strict' && !options.keepSurname) {
    masked = masked.replace(HAN_NAME_PATTERN, '[姓名已隐藏]');
  } else if (level === 'strict' && options.keepSurname) {
    // 保留姓氏, 脱名
    const surname = options.keepSurname;
    masked = masked.replace(
      new RegExp(`${surname}([\u4e00-\u9fa5]{1,3})`, 'g'),
      `${surname}[名已隐藏]`,
    );
  }

  return masked;
}

/**
 * 脱敏一个起名 session (供公开分享的 API 用)
 * - 保留: 候选名字 (candidates), 投票, 时间线, 讨论
 * - 脱敏: surname, gender, birth info, longitude
 *
 * 注意: candidates 内部包含每个字的 meaning, 不含 PII, 可直接透传
 */
export interface MaskedSession {
  id: string;
  visibility: 'public' | 'unlisted';
  status: 'open' | 'locked' | 'decided' | 'expired';
  candidates: unknown;        // 透传, 已经不含 PII
  decidedName: string | null;
  members: Array<{
    guestNickname: string;     // 例 "发起人"、"家人 A"、"家人 B"
    role: 'owner' | 'editor' | 'voter' | 'viewer';
    avatarSeed: string;
  }>;
  votes: Array<{
    candidateIndex: number;
    comment: string | null;
  }>;
  // 显式不放: ownerUserId, surname, gender, birth*, longitude
}

export interface RawSession {
  id: string;
  ownerUserId: string;
  surname: string;
  gender: 'male' | 'female';
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  birthHour: number;
  birthMinute: number;
  longitude: string | null;
  candidates: string | null;
  status: 'open' | 'locked' | 'decided' | 'expired';
  decidedName: string | null;
  inviteCode: string;
  visibility: 'private' | 'unlisted' | 'public';
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  trueSolarTime: boolean;
}

export function maskSessionForPublic(session: RawSession): MaskedSession {
  let candidates: unknown = null;
  if (session.candidates) {
    try {
      candidates = JSON.parse(session.candidates);
    } catch {
      candidates = null;
    }
  }
  return {
    id: session.id,
    visibility: session.visibility === 'private' ? 'unlisted' : session.visibility,
    status: session.status,
    candidates,
    decidedName: session.decidedName,
    members: [], // 由 caller 单独查并 mask nickname
    votes: [],
  };
}

/**
 * 成员昵称脱敏 — 父亲 / 母亲 / 奶奶 这种关系词保留, 其他全部替换
 */
const KEEP_RELATIONS = new Set([
  '发起人',
  '父亲', '母亲', '爸爸', '妈妈',
  '爷爷', '奶奶', '外公', '外婆',
  '伯父', '伯母', '叔父', '婶婶',
  '舅舅', '舅妈', '姑姑', '姑父',
  '姨夫', '姨妈',
]);

export function maskMemberNickname(nickname: string): string {
  if (KEEP_RELATIONS.has(nickname)) return nickname;
  // 数字后缀 — 例 "家人 A"、"客人 3" 保留
  if (/^(家人|朋友|客人|亲人)\s*[A-Za-z0-9]$/.test(nickname)) return nickname;
  // 其余: 替换为 "家人 X" 形式 (X = A-Z 随机)
  return `家人${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`;
}
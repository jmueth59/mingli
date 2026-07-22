import * as lunar from 'lunar-javascript';

export type HuangliLanguage = 'zh' | 'en';

export interface HourlyLuck {
  index: number;
  zhi: string;
  range: string;
  ganZhi: string;
  tianShen: string;
  tianShenType: string;
  yi: string[];
  ji: string[];
  luck: string;
}

export interface HuangliResult {
  locale: HuangliLanguage;
  solar: { year: number; month: number; day: number };
  lunar: {
    yearInChinese: string;
    monthInChinese: string;
    dayInChinese: string;
    monthNumber: number;
    dayNumber: number;
    yearShengXiao: string;
    monthShengXiao: string;
    dayShengXiao: string;
    ganzhi: string;
  };
  yi: string[];
  ji: string[];
  chong: string;
  sha: string;
  xiu: { name: string; luck: string };
  pengzu: { gan: string; zhi: string };
  position: { tai: string; fu: string; fuDescription: string };
  wuxing: string;
  hours: HourlyLuck[];
  method: {
    id: 'lunar-javascript-almanac-reference-v1';
    source: 'lunar-javascript';
    sourceVersion: '1.7.7';
    outcomeClaims: false;
  };
  limitations: string[];
}

const ZHI_RANGE = [
  '23:00-01:00', '01:00-03:00', '03:00-05:00', '05:00-07:00',
  '07:00-09:00', '09:00-11:00', '11:00-13:00', '13:00-15:00',
  '15:00-17:00', '17:00-19:00', '19:00-21:00', '21:00-23:00',
];

const ENGLISH_TERM_OVERRIDES: Record<string, string> = {
  Consecretion: 'Consecration',
  'Paint sculptural': 'Paint religious images',
  'Earth gratitude': 'Earth-thanking rite',
  'Expel the flame': 'Relocate a household fire',
  'Bed placing': 'Install a bed',
  'Make up accounts': 'Prepare a nuptial canopy',
  Cosmeticsurgery: 'Facial grooming',
  'Open coffin': 'Commence burial works',
  'Tombstone erecting': 'Erect a tombstone',
  'Formation of clothes': 'Put on mourning attire',
  'Mourning clothes removal': 'End the mourning-attire period',
  'Body placing': 'Place the body in a coffin',
  'Move coffin': 'Relocate a coffin',
  'Save soul': 'Conduct a universal-salvation rite',
  'Incenst placement': 'Install an incense altar',
  Digging: 'Foundation work',
  'Smash house': 'Dismantle a structure',
  'Break house': 'Demolish a structure',
  Mending: 'Repair walls or structures',
  'Make stove': 'Install a stove',
  'Block nest': 'Fill holes',
  Fill: 'Build an embankment',
  'Livestock thickening': 'Build a livestock enclosure',
  'Fix stone': 'Arrange funeral matters',
  'Erect horse': 'Set roof trusses',
  Opening: 'Open for business',
  'Accept wealth': 'Receive payments',
  Covenant: 'Sign an agreement',
  'Covenant trade': 'Sign a trade agreement',
  'Build rub': 'Install a millstone',
  Learn: 'Learn a craft',
  Visiting: 'Visit the sick',
  'Meet noble': 'Meet benefactors',
  'Go post': 'Assume office',
  Manicure: 'Trim nails',
  'Train horse': 'Train livestock',
  Treat: 'Treat an illness',
  'Everything Sucks': 'No activities advised in this traditional table',
  'Do nothing else': 'No other activities advised',
  'Block ant hole': 'Block burrows',
};

const TIAN_SHEN_EN: Record<string, string> = {
  青龙: 'Azure Dragon',
  明堂: 'Bright Hall',
  天刑: 'Heavenly Punishment',
  朱雀: 'Vermilion Bird',
  金匮: 'Golden Coffer',
  天德: 'Heavenly Virtue',
  白虎: 'White Tiger',
  玉堂: 'Jade Hall',
  天牢: 'Heavenly Prison',
  玄武: 'Black Tortoise',
  司命: 'Life Commissioner',
  勾陈: 'Hooked Array',
};

const XIU_EN: Record<string, string> = {
  角: 'Horn Mansion',
  亢: 'Neck Mansion',
  氐: 'Root Mansion',
  房: 'Room Mansion',
  心: 'Heart Mansion',
  尾: 'Tail Mansion',
  箕: 'Winnowing Basket Mansion',
  斗: 'Dipper Mansion',
  牛: 'Ox Mansion',
  女: 'Girl Mansion',
  虚: 'Emptiness Mansion',
  危: 'Rooftop Mansion',
  室: 'Encampment Mansion',
  壁: 'Wall Mansion',
  奎: 'Legs Mansion',
  娄: 'Bond Mansion',
  胃: 'Stomach Mansion',
  昴: 'Hairy Head Mansion',
  毕: 'Net Mansion',
  觜: 'Turtle Beak Mansion',
  参: 'Three Stars Mansion',
  井: 'Well Mansion',
  鬼: 'Ghost Mansion',
  柳: 'Willow Mansion',
  星: 'Star Mansion',
  张: 'Extended Net Mansion',
  翼: 'Wings Mansion',
  轸: 'Chariot Mansion',
};

const PENGZU_GAN_EN = [
  'Do not open a storehouse; possessions may be dispersed.',
  'Do not plant; the crop may not grow well.',
  'Do not repair a stove; tradition associates it with mishap.',
  'Do not cut hair; tradition associates it with sores.',
  'Do not accept land; tradition associates it with an unfavorable owner.',
  'Do not tear up contracts; tradition associates it with loss to both parties.',
  'Do not set up a loom; the weaving may come to nothing.',
  'Do not make sauces; the owner may not taste them.',
  'Do not draw water; tradition advises extra caution.',
  'Do not litigate; the weaker case may prevail.',
];

const PENGZU_ZHI_EN = [
  'Do not seek divination; tradition associates it with inviting trouble.',
  'Do not hold a capping ceremony; tradition associates it with delayed return.',
  'Do not conduct sacrifices; tradition says the spirits may not receive them.',
  'Do not dig a well; tradition associates it with poor water.',
  'Do not weep ceremonially; tradition associates it with repeated mourning.',
  'Do not travel far; keep possessions secured.',
  'Do not thatch a roof; the structure may require alteration.',
  'Do not take medicine solely on this almanac basis; seek medical advice.',
  'Do not place a bed; tradition associates it with disturbed rest.',
  'Do not host a banquet; tradition associates it with disorder from drinking.',
  'Do not eat dog meat; this is a historical almanac taboo.',
  'Do not hold a wedding; tradition associates it with disadvantage to the groom.',
];

function withLunarLanguage<T>(language: 'chs' | 'en', read: () => T): T {
  const I18n = (lunar as any).I18n;
  const previous = I18n.getLanguage();
  I18n.setLanguage(language);
  try {
    return read();
  } finally {
    I18n.setLanguage(previous);
  }
}

function readChinese(read: () => string): string {
  return withLunarLanguage('chs', read);
}

function normalizeEnglishPosition(value: string): string {
  return value
    .replace(/房内/g, ' · inside, ')
    .replace(/外/g, ' · outside, ')
    .replace(/正/g, 'due ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function polishEnglishTerm(value: string): string {
  return ENGLISH_TERM_OVERRIDES[value] || value;
}

function formatDayWuXing(value: string, language: HuangliLanguage): string {
  if (language === 'en') return value.replace(/([a-z])([A-Z])/g, '$1 · $2');
  return Array.from(value).join(' · ');
}

function assertValidSolarDate(year: number, month: number, day: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new Error('date must use integer year/month/day');
  }
  if (year < 1900 || year > 2100) {
    throw new Error('year must be between 1900 and 2100');
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  const isValid = date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
  if (!isValid) {
    throw new Error('invalid Gregorian date');
  }
}

export function getHuangliDateKey(date: Date = new Date(), timeZone = 'Asia/Shanghai'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) {
    throw new Error('failed to format huangli date key');
  }
  return `${year}-${month}-${day}`;
}

export function getHuangli(
  year: number,
  month: number,
  day: number,
  language: HuangliLanguage = 'zh',
): HuangliResult {
  assertValidSolarDate(year, month, day);

  return withLunarLanguage(language === 'en' ? 'en' : 'chs', () => {
    const Solar = (lunar as any).Solar;
    const lunarDate = Solar.fromYmd(year, month, day).getLunar();
    const times = lunarDate.getTimes?.().slice(0, 12) || [];
    if (times.length !== 12) {
      throw new Error('lunar-javascript did not return 12 shichen records');
    }

    const hours: HourlyLuck[] = times.map((time: any, index: number) => {
      const tianShenSource = readChinese(() => time.getTianShen?.() || '');
      const luckSource = readChinese(() => time.getTianShenLuck?.() || '');
      return {
        index,
        zhi: time.getZhi?.() || '',
        range: ZHI_RANGE[index],
        ganZhi: time.getGanZhi?.() || '',
        tianShen: language === 'en' ? TIAN_SHEN_EN[tianShenSource] || tianShenSource : tianShenSource,
        tianShenType: language === 'en'
          ? (readChinese(() => time.getTianShenType?.() || '') === '黄道' ? 'Yellow Path' : 'Black Path')
          : readChinese(() => time.getTianShenType?.() || ''),
        yi: (time.getYi?.() || []).map((item: string) => language === 'en' ? polishEnglishTerm(item) : item),
        ji: (time.getJi?.() || []).map((item: string) => language === 'en' ? polishEnglishTerm(item) : item),
        luck: language === 'en' ? (luckSource === '吉' ? 'Favorable' : 'Unfavorable') : luckSource,
      };
    });

    const xiuSource = readChinese(() => lunarDate.getXiu?.() || '');
    const xiuLuckSource = readChinese(() => lunarDate.getXiuLuck?.() || '');
    const dayGanIndex = lunarDate.getDayGanIndex?.() ?? 0;
    const dayZhiIndex = lunarDate.getDayZhiIndex?.() ?? 0;
    const tai = lunarDate.getDayPositionTai?.() || '';

    return {
      locale: language,
      solar: { year, month, day },
      lunar: {
        yearInChinese: lunarDate.getYearInChinese?.() || '',
        monthInChinese: lunarDate.getMonthInChinese?.() || '',
        dayInChinese: lunarDate.getDayInChinese?.() || '',
        monthNumber: Math.abs(lunarDate.getMonth?.() || 0),
        dayNumber: lunarDate.getDay?.() || 0,
        yearShengXiao: lunarDate.getYearShengXiao?.() || '',
        monthShengXiao: lunarDate.getMonthShengXiao?.() || '',
        dayShengXiao: lunarDate.getDayShengXiao?.() || '',
        ganzhi: language === 'en'
          ? `${lunarDate.getYearInGanZhi?.() || ''} year · ${lunarDate.getMonthInGanZhi?.() || ''} month · ${lunarDate.getDayInGanZhi?.() || ''} day`
          : `${lunarDate.getYearInGanZhi?.() || ''}年 ${lunarDate.getMonthInGanZhi?.() || ''}月 ${lunarDate.getDayInGanZhi?.() || ''}日`,
      },
      yi: (lunarDate.getDayYi?.() || []).map((item: string) => language === 'en' ? polishEnglishTerm(item) : item),
      ji: (lunarDate.getDayJi?.() || []).map((item: string) => language === 'en' ? polishEnglishTerm(item) : item),
      chong: lunarDate.getDayChongDesc?.() || '',
      sha: lunarDate.getDaySha?.() || '',
      xiu: {
        name: language === 'en' ? XIU_EN[xiuSource] || xiuSource : xiuSource,
        luck: language === 'en' ? (xiuLuckSource === '吉' ? 'Favorable' : 'Unfavorable') : xiuLuckSource,
      },
      pengzu: {
        gan: language === 'en'
          ? PENGZU_GAN_EN[dayGanIndex] || 'No stem aphorism available.'
          : lunarDate.getPengZuGan?.() || '',
        zhi: language === 'en'
          ? PENGZU_ZHI_EN[dayZhiIndex] || 'No branch aphorism available.'
          : lunarDate.getPengZuZhi?.() || '',
      },
      position: {
        tai: language === 'en' ? normalizeEnglishPosition(tai) : tai,
        fu: lunarDate.getDayPositionFu?.() || '',
        fuDescription: lunarDate.getDayPositionFuDesc?.() || '',
      },
      wuxing: formatDayWuXing(lunarDate.getEightChar?.().getDayWuXing?.() || '', language),
      hours,
      method: {
        id: 'lunar-javascript-almanac-reference-v1',
        source: 'lunar-javascript',
        sourceVersion: '1.7.7',
        outcomeClaims: false,
      },
      limitations: language === 'en'
        ? [
            'Traditional almanac categories supplied by lunar-javascript 1.7.7.',
            'They are cultural reference fields, not predictions or recommendations.',
          ]
        : [
            '传统历法字段由 lunar-javascript 1.7.7 提供。',
            '这些字段仅作文化参考，不构成结果预测或现实建议。',
          ],
    };
  });
}

export function getTodayHuangli(language: HuangliLanguage = 'zh'): HuangliResult {
  const [year, month, day] = getHuangliDateKey().split('-').map(Number);
  return getHuangli(year, month, day, language);
}

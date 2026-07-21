export type Gender = 'male' | 'female';

export type MingguaNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Gongwei = '坎' | '坤' | '震' | '巽' | '中' | '乾' | '兑' | '艮' | '离';
export type Direction = '北' | '西南' | '东' | '东南' | '中' | '西北' | '西' | '东北' | '南';
export type CardinalDirection = Exclude<Direction, '中'>;
export type MingGroup = 'east' | 'west';
export type ZhaiGua = '坎宅' | '离宅' | '震宅' | '巽宅' | '乾宅' | '坤宅' | '艮宅' | '兑宅';
export type YouNian = '生气' | '延年' | '天医' | '伏位' | '祸害' | '六煞' | '五鬼' | '绝命';

export interface BazhaiInput {
  gender: Gender;
  year: number;
  sittingMountain?: CardinalDirection;
  question?: string;
}

export interface BazhaiResult {
  method: {
    id: 'bazhai-gregorian-year-v1';
    evidenceGrade: 'named-cultural-method';
    yearBoundary: 'gregorian-calendar-year';
    outcomeClaims: false;
  };
  minggua: MingguaNumber;
  mingguaName: Exclude<Gongwei, '中'>;
  group: MingGroup;
  sameGroupHouses: ZhaiGua[];
  otherGroupHouses: ZhaiGua[];
  selectedHouse: {
    sittingMountain: CardinalDirection;
    facing: CardinalDirection;
    zhaiGua: ZhaiGua;
    sameGroup: boolean;
    categoryDirections: Record<YouNian, Direction>;
  } | null;
  limitations: string[];
}

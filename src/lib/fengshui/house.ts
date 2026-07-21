import { calcMinggua, oppositeDirection, zhaiForSitting } from './bazhai';
import type { CardinalDirection, MingGroup, ZhaiGua } from './types';

export const HOUSE_METHOD_VERSION = 'house-orientation-checklist-v1' as const;

export interface HouseInput {
  sittingMountain: CardinalDirection;
  facing?: CardinalDirection;
  residentBirthYear?: number;
  residentGender?: 'male' | 'female';
  layoutDescription?: string;
  question?: string;
}

export interface HouseResult {
  method: {
    id: typeof HOUSE_METHOD_VERSION;
    evidenceGrade: 'input-structure-only';
    flyingStarComputed: false;
    outcomeClaims: false;
  };
  sittingMountain: CardinalDirection;
  expectedFacing: CardinalDirection;
  reportedFacing: CardinalDirection | null;
  facing: CardinalDirection;
  orientationConsistency: 'derived-opposite' | 'reported-opposite' | 'needs-measurement-review';
  zhaiGua: ZhaiGua;
  residentMinggua: {
    minggua: number;
    mingguaName: string;
    group: MingGroup;
    sameHouseGroup: boolean;
  } | null;
  checklist: Array<{
    id: 'compass-degree' | 'building-period' | 'floor-plan' | 'site-conditions';
    required: true;
  }>;
  limitations: string[];
}

function mingguaGroup(value: number): MingGroup {
  return [1, 3, 4, 9].includes(value) ? 'east' : 'west';
}

function houseGroup(zhaiGua: ZhaiGua): MingGroup {
  return ['坎宅', '震宅', '巽宅', '离宅'].includes(zhaiGua) ? 'east' : 'west';
}

const MINGGUA_NAMES: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' };

export function calcHouse(input: HouseInput): HouseResult {
  const expectedFacing = oppositeDirection(input.sittingMountain);
  const facing = input.facing || expectedFacing;
  const zhaiGua = zhaiForSitting(input.sittingMountain);
  let residentMinggua: HouseResult['residentMinggua'] = null;

  if (input.residentBirthYear !== undefined || input.residentGender !== undefined) {
    if (!input.residentBirthYear || !input.residentGender) {
      throw new Error('resident birth year and gender must be provided together');
    }
    const minggua = calcMinggua(input.residentBirthYear, input.residentGender);
    const group = mingguaGroup(minggua);
    residentMinggua = {
      minggua,
      mingguaName: MINGGUA_NAMES[minggua],
      group,
      sameHouseGroup: group === houseGroup(zhaiGua),
    };
  }

  return {
    method: {
      id: HOUSE_METHOD_VERSION,
      evidenceGrade: 'input-structure-only',
      flyingStarComputed: false,
      outcomeClaims: false,
    },
    sittingMountain: input.sittingMountain,
    expectedFacing,
    reportedFacing: input.facing || null,
    facing,
    orientationConsistency: input.facing
      ? input.facing === expectedFacing ? 'reported-opposite' : 'needs-measurement-review'
      : 'derived-opposite',
    zhaiGua,
    residentMinggua,
    checklist: [
      { id: 'compass-degree', required: true },
      { id: 'building-period', required: true },
      { id: 'floor-plan', required: true },
      { id: 'site-conditions', required: true },
    ],
    limitations: [
      'no-24-mountain-compass-degree',
      'no-verified-completion-or-major-renovation-date',
      'no-floor-plan-or-site-survey',
      'flying-star-board-intentionally-not-computed',
    ],
  };
}

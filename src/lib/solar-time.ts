export interface SolarClockInput {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export interface SolarTimeAdjustment {
  enabled: boolean;
  longitude: number;
  standardMeridian: number;
  equationOfTimeMinutes: number;
  longitudeCorrectionMinutes: number;
  totalCorrectionMinutes: number;
  dayOffset: number;
  method: 'mean-solar-longitude-eot';
}

function assertLongitude(value: number, field: string) {
  if (!Number.isFinite(value) || value < -180 || value > 180) {
    throw new Error(`${field} 必须在 -180 到 180 之间`);
  }
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86400000) + 1;
}

export function equationOfTimeMinutes(year: number, month: number, day: number): number {
  const n = dayOfYear(year, month, day);
  const b = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

export function adjustToTrueSolarTime(
  input: SolarClockInput,
  longitude: number,
  standardMeridian: number
): { solar: SolarClockInput; adjustment: SolarTimeAdjustment } {
  assertLongitude(longitude, 'longitude');
  assertLongitude(standardMeridian, 'standardMeridian');

  const equation = equationOfTimeMinutes(input.year, input.month, input.day);
  const longitudeCorrection = (longitude - standardMeridian) * 4;
  const totalCorrection = equation + longitudeCorrection;
  const inputUtcMs = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute);
  const adjusted = new Date(inputUtcMs + Math.round(totalCorrection) * 60000);
  const inputDayStart = Date.UTC(input.year, input.month - 1, input.day);
  const adjustedDayStart = Date.UTC(adjusted.getUTCFullYear(), adjusted.getUTCMonth(), adjusted.getUTCDate());

  return {
    solar: {
      year: adjusted.getUTCFullYear(),
      month: adjusted.getUTCMonth() + 1,
      day: adjusted.getUTCDate(),
      hour: adjusted.getUTCHours(),
      minute: adjusted.getUTCMinutes(),
    },
    adjustment: {
      enabled: true,
      longitude,
      standardMeridian,
      equationOfTimeMinutes: Math.round(equation * 100) / 100,
      longitudeCorrectionMinutes: Math.round(longitudeCorrection * 100) / 100,
      totalCorrectionMinutes: Math.round(totalCorrection * 100) / 100,
      dayOffset: Math.round((adjustedDayStart - inputDayStart) / 86400000),
      method: 'mean-solar-longitude-eot',
    },
  };
}

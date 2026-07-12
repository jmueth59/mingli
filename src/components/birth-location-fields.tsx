"use client";

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BIRTH_COUNTRIES, findBirthCity } from '@/lib/ziwei/locations';

export interface BirthLocationValue {
  countryCode: string;
  cityId: string;
  direction: 'E' | 'W';
  longitudeDegrees: string;
}

export interface ResolvedBirthLocation {
  longitude: number;
  timeZone: number;
  standardMeridian: number;
}

export function resolveBirthLocation(value: BirthLocationValue): ResolvedBirthLocation | null {
  const selectedCity = findBirthCity(value.countryCode, value.cityId);
  if (selectedCity) {
    return {
      longitude: selectedCity.longitude,
      timeZone: selectedCity.utcOffset,
      standardMeridian: selectedCity.utcOffset * 15,
    };
  }

  if (!value.longitudeDegrees.trim()) return null;
  const degrees = Number(value.longitudeDegrees);
  if (!Number.isFinite(degrees) || degrees < 0 || degrees > 180) return null;
  const longitude = value.direction === 'W' ? -degrees : degrees;
  const country = BIRTH_COUNTRIES.find((item) => item.code === value.countryCode);
  const timeZone = country?.defaultUtcOffset ?? Math.max(-12, Math.min(14, Math.round(longitude / 15)));
  return { longitude, timeZone, standardMeridian: timeZone * 15 };
}

function text(lang: string, zh: string, zhTW: string, en: string) {
  return lang === 'en' ? en : lang === 'zh-TW' ? zhTW : zh;
}

export function BirthLocationFields({
  value,
  onChange,
  lang,
  idPrefix,
}: {
  value: BirthLocationValue;
  onChange: (value: BirthLocationValue) => void;
  lang: string;
  idPrefix: string;
}) {
  const country = BIRTH_COUNTRIES.find((item) => item.code === value.countryCode);
  const selectedCity = findBirthCity(value.countryCode, value.cityId);

  return (
    <div className="border-t border-border/60 pt-5">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <div className="font-heading text-sm text-foreground">
            {text(lang, '出生地点与真太阳时', '出生地點與真太陽時', 'Birthplace and true solar time')}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {text(
              lang,
              '可选择城市自动填写经度，也可直接输入东经或西经。留空时由后台自动校正。',
              '可選擇城市自動填寫經度，也可直接輸入東經或西經。留空時由後台自動校正。',
              'Choose a city to fill longitude, or enter east/west longitude manually. Blank values are corrected server-side.'
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1.05fr_1.25fr_.58fr_.8fr]">
        <div>
          <Label htmlFor={`${idPrefix}-country`} className="mb-1 block text-xs">
            {text(lang, '国家（地区）', '國家（地區）', 'Country / region')}
          </Label>
          <select
            id={`${idPrefix}-country`}
            value={value.countryCode}
            onChange={(event) => onChange({
              countryCode: event.target.value,
              cityId: '',
              direction: 'E',
              longitudeDegrees: '',
            })}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">{text(lang, '不选择', '不選擇', 'Not selected')}</option>
            {BIRTH_COUNTRIES.map((item) => (
              <option key={item.code} value={item.code}>
                {lang === 'en' ? item.nameEn : item.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor={`${idPrefix}-city`} className="mb-1 block text-xs">
            {text(lang, '城市', '城市', 'City')}
          </Label>
          <select
            id={`${idPrefix}-city`}
            value={value.cityId}
            disabled={!country}
            onChange={(event) => {
              const city = findBirthCity(value.countryCode, event.target.value);
              onChange({
                ...value,
                cityId: event.target.value,
                direction: city && city.longitude < 0 ? 'W' : 'E',
                longitudeDegrees: city ? String(Math.abs(city.longitude)) : value.longitudeDegrees,
              });
            }}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
          >
            <option value="">{text(lang, '手动填写经度', '手動填寫經度', 'Enter longitude manually')}</option>
            {country?.cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.region ? `${city.region} / ` : ''}{lang === 'en' ? city.nameEn : city.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor={`${idPrefix}-direction`} className="mb-1 block text-xs">
            {text(lang, '方向', '方向', 'Direction')}
          </Label>
          <select
            id={`${idPrefix}-direction`}
            value={value.direction}
            onChange={(event) => onChange({ ...value, cityId: '', direction: event.target.value as 'E' | 'W' })}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="E">{text(lang, '东经', '東經', 'East')}</option>
            <option value="W">{text(lang, '西经', '西經', 'West')}</option>
          </select>
        </div>

        <div>
          <Label htmlFor={`${idPrefix}-longitude`} className="mb-1 block text-xs">
            {text(lang, '经度', '經度', 'Longitude')}
          </Label>
          <div className="relative">
            <Input
              id={`${idPrefix}-longitude`}
              type="number"
              min={0}
              max={180}
              step="0.01"
              placeholder={text(lang, '例如 109.00', '例如 109.00', 'e.g. 109.00')}
              value={value.longitudeDegrees}
              onChange={(event) => onChange({ ...value, cityId: '', longitudeDegrees: event.target.value })}
              className="pr-8"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">°</span>
          </div>
        </div>
      </div>

      {selectedCity && (
        <p className="mt-2 text-xs text-jade">
          {text(lang, '已采用', '已採用', 'Using')} {value.direction === 'E' ? text(lang, '东经', '東經', 'E') : text(lang, '西经', '西經', 'W')}
          {value.longitudeDegrees}°
        </p>
      )}
    </div>
  );
}

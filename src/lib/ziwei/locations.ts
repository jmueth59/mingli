import { PROVINCES } from './cities';

export interface BirthCityOption {
  id: string;
  name: string;
  nameEn: string;
  region?: string;
  longitude: number;
  utcOffset: number;
}

export interface BirthCountryOption {
  code: string;
  name: string;
  nameEn: string;
  defaultUtcOffset: number;
  cities: BirthCityOption[];
}

const chinaCities: BirthCityOption[] = PROVINCES.flatMap((province) =>
  province.cities.map((city) => ({
    id: `CN-${province.name}-${city.name}`,
    name: city.name,
    nameEn: city.name,
    region: province.name,
    longitude: city.longitude,
    utcOffset: 8,
  }))
);

export const BIRTH_COUNTRIES: BirthCountryOption[] = [
  { code: 'CN', name: '中国大陆', nameEn: 'Mainland China', defaultUtcOffset: 8, cities: chinaCities },
  { code: 'HK', name: '中国香港', nameEn: 'Hong Kong SAR', defaultUtcOffset: 8, cities: [
    { id: 'HK-HKG', name: '香港', nameEn: 'Hong Kong', longitude: 114.17, utcOffset: 8 },
  ] },
  { code: 'MO', name: '中国澳门', nameEn: 'Macao SAR', defaultUtcOffset: 8, cities: [
    { id: 'MO-MFM', name: '澳门', nameEn: 'Macao', longitude: 113.54, utcOffset: 8 },
  ] },
  { code: 'TW', name: '中国台湾', nameEn: 'Taiwan', defaultUtcOffset: 8, cities: [
    { id: 'TW-TPE', name: '台北', nameEn: 'Taipei', longitude: 121.56, utcOffset: 8 },
    { id: 'TW-TXG', name: '台中', nameEn: 'Taichung', longitude: 120.68, utcOffset: 8 },
    { id: 'TW-TNN', name: '台南', nameEn: 'Tainan', longitude: 120.23, utcOffset: 8 },
    { id: 'TW-KHH', name: '高雄', nameEn: 'Kaohsiung', longitude: 120.3, utcOffset: 8 },
  ] },
  { code: 'SG', name: '新加坡', nameEn: 'Singapore', defaultUtcOffset: 8, cities: [
    { id: 'SG-SIN', name: '新加坡', nameEn: 'Singapore', longitude: 103.85, utcOffset: 8 },
  ] },
  { code: 'MY', name: '马来西亚', nameEn: 'Malaysia', defaultUtcOffset: 8, cities: [
    { id: 'MY-KUL', name: '吉隆坡', nameEn: 'Kuala Lumpur', longitude: 101.69, utcOffset: 8 },
    { id: 'MY-PEN', name: '槟城', nameEn: 'Penang', longitude: 100.33, utcOffset: 8 },
    { id: 'MY-JHB', name: '新山', nameEn: 'Johor Bahru', longitude: 103.76, utcOffset: 8 },
  ] },
  { code: 'JP', name: '日本', nameEn: 'Japan', defaultUtcOffset: 9, cities: [
    { id: 'JP-TYO', name: '东京', nameEn: 'Tokyo', longitude: 139.69, utcOffset: 9 },
    { id: 'JP-OSA', name: '大阪', nameEn: 'Osaka', longitude: 135.5, utcOffset: 9 },
    { id: 'JP-NGO', name: '名古屋', nameEn: 'Nagoya', longitude: 136.91, utcOffset: 9 },
    { id: 'JP-FUK', name: '福冈', nameEn: 'Fukuoka', longitude: 130.4, utcOffset: 9 },
  ] },
  { code: 'KR', name: '韩国', nameEn: 'South Korea', defaultUtcOffset: 9, cities: [
    { id: 'KR-SEL', name: '首尔', nameEn: 'Seoul', longitude: 126.98, utcOffset: 9 },
    { id: 'KR-PUS', name: '釜山', nameEn: 'Busan', longitude: 129.08, utcOffset: 9 },
  ] },
  { code: 'TH', name: '泰国', nameEn: 'Thailand', defaultUtcOffset: 7, cities: [
    { id: 'TH-BKK', name: '曼谷', nameEn: 'Bangkok', longitude: 100.5, utcOffset: 7 },
    { id: 'TH-CNX', name: '清迈', nameEn: 'Chiang Mai', longitude: 98.99, utcOffset: 7 },
  ] },
  { code: 'VN', name: '越南', nameEn: 'Vietnam', defaultUtcOffset: 7, cities: [
    { id: 'VN-HAN', name: '河内', nameEn: 'Hanoi', longitude: 105.85, utcOffset: 7 },
    { id: 'VN-SGN', name: '胡志明市', nameEn: 'Ho Chi Minh City', longitude: 106.63, utcOffset: 7 },
  ] },
  { code: 'PH', name: '菲律宾', nameEn: 'Philippines', defaultUtcOffset: 8, cities: [
    { id: 'PH-MNL', name: '马尼拉', nameEn: 'Manila', longitude: 120.98, utcOffset: 8 },
    { id: 'PH-CEB', name: '宿务', nameEn: 'Cebu', longitude: 123.89, utcOffset: 8 },
  ] },
  { code: 'ID', name: '印度尼西亚', nameEn: 'Indonesia', defaultUtcOffset: 7, cities: [
    { id: 'ID-CGK', name: '雅加达', nameEn: 'Jakarta', longitude: 106.85, utcOffset: 7 },
    { id: 'ID-DPS', name: '巴厘岛', nameEn: 'Bali', longitude: 115.19, utcOffset: 8 },
  ] },
  { code: 'IN', name: '印度', nameEn: 'India', defaultUtcOffset: 5.5, cities: [
    { id: 'IN-DEL', name: '新德里', nameEn: 'New Delhi', longitude: 77.21, utcOffset: 5.5 },
    { id: 'IN-BOM', name: '孟买', nameEn: 'Mumbai', longitude: 72.88, utcOffset: 5.5 },
    { id: 'IN-BLR', name: '班加罗尔', nameEn: 'Bengaluru', longitude: 77.59, utcOffset: 5.5 },
  ] },
  { code: 'AE', name: '阿联酋', nameEn: 'United Arab Emirates', defaultUtcOffset: 4, cities: [
    { id: 'AE-DXB', name: '迪拜', nameEn: 'Dubai', longitude: 55.27, utcOffset: 4 },
    { id: 'AE-AUH', name: '阿布扎比', nameEn: 'Abu Dhabi', longitude: 54.38, utcOffset: 4 },
  ] },
  { code: 'AU', name: '澳大利亚', nameEn: 'Australia', defaultUtcOffset: 10, cities: [
    { id: 'AU-SYD', name: '悉尼', nameEn: 'Sydney', longitude: 151.21, utcOffset: 10 },
    { id: 'AU-MEL', name: '墨尔本', nameEn: 'Melbourne', longitude: 144.96, utcOffset: 10 },
    { id: 'AU-BNE', name: '布里斯班', nameEn: 'Brisbane', longitude: 153.03, utcOffset: 10 },
    { id: 'AU-PER', name: '珀斯', nameEn: 'Perth', longitude: 115.86, utcOffset: 8 },
  ] },
  { code: 'NZ', name: '新西兰', nameEn: 'New Zealand', defaultUtcOffset: 12, cities: [
    { id: 'NZ-AKL', name: '奥克兰', nameEn: 'Auckland', longitude: 174.76, utcOffset: 12 },
    { id: 'NZ-WLG', name: '惠灵顿', nameEn: 'Wellington', longitude: 174.78, utcOffset: 12 },
  ] },
  { code: 'US', name: '美国', nameEn: 'United States', defaultUtcOffset: -5, cities: [
    { id: 'US-NYC', name: '纽约', nameEn: 'New York', longitude: -74.01, utcOffset: -5 },
    { id: 'US-LAX', name: '洛杉矶', nameEn: 'Los Angeles', longitude: -118.24, utcOffset: -8 },
    { id: 'US-SFO', name: '旧金山', nameEn: 'San Francisco', longitude: -122.42, utcOffset: -8 },
    { id: 'US-CHI', name: '芝加哥', nameEn: 'Chicago', longitude: -87.63, utcOffset: -6 },
    { id: 'US-SEA', name: '西雅图', nameEn: 'Seattle', longitude: -122.33, utcOffset: -8 },
    { id: 'US-HNL', name: '檀香山', nameEn: 'Honolulu', longitude: -157.86, utcOffset: -10 },
  ] },
  { code: 'CA', name: '加拿大', nameEn: 'Canada', defaultUtcOffset: -5, cities: [
    { id: 'CA-YVR', name: '温哥华', nameEn: 'Vancouver', longitude: -123.12, utcOffset: -8 },
    { id: 'CA-YYZ', name: '多伦多', nameEn: 'Toronto', longitude: -79.38, utcOffset: -5 },
    { id: 'CA-YUL', name: '蒙特利尔', nameEn: 'Montreal', longitude: -73.57, utcOffset: -5 },
  ] },
  { code: 'GB', name: '英国', nameEn: 'United Kingdom', defaultUtcOffset: 0, cities: [
    { id: 'GB-LON', name: '伦敦', nameEn: 'London', longitude: -0.13, utcOffset: 0 },
    { id: 'GB-MAN', name: '曼彻斯特', nameEn: 'Manchester', longitude: -2.24, utcOffset: 0 },
  ] },
  { code: 'FR', name: '法国', nameEn: 'France', defaultUtcOffset: 1, cities: [
    { id: 'FR-PAR', name: '巴黎', nameEn: 'Paris', longitude: 2.35, utcOffset: 1 },
    { id: 'FR-LYS', name: '里昂', nameEn: 'Lyon', longitude: 4.84, utcOffset: 1 },
  ] },
  { code: 'DE', name: '德国', nameEn: 'Germany', defaultUtcOffset: 1, cities: [
    { id: 'DE-BER', name: '柏林', nameEn: 'Berlin', longitude: 13.41, utcOffset: 1 },
    { id: 'DE-MUC', name: '慕尼黑', nameEn: 'Munich', longitude: 11.58, utcOffset: 1 },
    { id: 'DE-FRA', name: '法兰克福', nameEn: 'Frankfurt', longitude: 8.68, utcOffset: 1 },
  ] },
  { code: 'IT', name: '意大利', nameEn: 'Italy', defaultUtcOffset: 1, cities: [
    { id: 'IT-ROM', name: '罗马', nameEn: 'Rome', longitude: 12.5, utcOffset: 1 },
    { id: 'IT-MIL', name: '米兰', nameEn: 'Milan', longitude: 9.19, utcOffset: 1 },
  ] },
  { code: 'ES', name: '西班牙', nameEn: 'Spain', defaultUtcOffset: 1, cities: [
    { id: 'ES-MAD', name: '马德里', nameEn: 'Madrid', longitude: -3.7, utcOffset: 1 },
    { id: 'ES-BCN', name: '巴塞罗那', nameEn: 'Barcelona', longitude: 2.17, utcOffset: 1 },
  ] },
  { code: 'NL', name: '荷兰', nameEn: 'Netherlands', defaultUtcOffset: 1, cities: [
    { id: 'NL-AMS', name: '阿姆斯特丹', nameEn: 'Amsterdam', longitude: 4.9, utcOffset: 1 },
  ] },
  { code: 'CH', name: '瑞士', nameEn: 'Switzerland', defaultUtcOffset: 1, cities: [
    { id: 'CH-ZRH', name: '苏黎世', nameEn: 'Zurich', longitude: 8.54, utcOffset: 1 },
    { id: 'CH-GVA', name: '日内瓦', nameEn: 'Geneva', longitude: 6.14, utcOffset: 1 },
  ] },
  { code: 'SE', name: '瑞典', nameEn: 'Sweden', defaultUtcOffset: 1, cities: [
    { id: 'SE-STO', name: '斯德哥尔摩', nameEn: 'Stockholm', longitude: 18.07, utcOffset: 1 },
  ] },
  { code: 'ZA', name: '南非', nameEn: 'South Africa', defaultUtcOffset: 2, cities: [
    { id: 'ZA-JNB', name: '约翰内斯堡', nameEn: 'Johannesburg', longitude: 28.05, utcOffset: 2 },
    { id: 'ZA-CPT', name: '开普敦', nameEn: 'Cape Town', longitude: 18.42, utcOffset: 2 },
  ] },
  { code: 'BR', name: '巴西', nameEn: 'Brazil', defaultUtcOffset: -3, cities: [
    { id: 'BR-SAO', name: '圣保罗', nameEn: 'Sao Paulo', longitude: -46.63, utcOffset: -3 },
    { id: 'BR-RIO', name: '里约热内卢', nameEn: 'Rio de Janeiro', longitude: -43.17, utcOffset: -3 },
  ] },
];

export function findBirthCity(countryCode: string, cityId: string): BirthCityOption | undefined {
  return BIRTH_COUNTRIES.find((country) => country.code === countryCode)?.cities.find((city) => city.id === cityId);
}

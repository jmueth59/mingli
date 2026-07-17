export interface CachedBirthProfile {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  location: {
    countryCode: string;
    cityId: string;
    direction: 'E' | 'W';
    longitudeDegrees: string;
  };
}

const STORAGE_KEY_PREFIX = 'mingli_birth_profile_v1';

function storageKey(userId: string) {
  return `${STORAGE_KEY_PREFIX}:${userId}`;
}

function isCachedBirthProfile(value: unknown): value is CachedBirthProfile {
  if (!value || typeof value !== 'object') return false;
  const profile = value as CachedBirthProfile;
  const location = profile.location;

  return Number.isInteger(profile.year) && profile.year >= 1900 && profile.year <= 2100
    && Number.isInteger(profile.month) && profile.month >= 1 && profile.month <= 12
    && Number.isInteger(profile.day) && profile.day >= 1 && profile.day <= 31
    && Number.isInteger(profile.hour) && profile.hour >= 0 && profile.hour <= 23
    && Number.isInteger(profile.minute) && profile.minute >= 0 && profile.minute <= 59
    && (profile.gender === 'male' || profile.gender === 'female')
    && !!location
    && typeof location.countryCode === 'string'
    && typeof location.cityId === 'string'
    && (location.direction === 'E' || location.direction === 'W')
    && typeof location.longitudeDegrees === 'string';
}

export function loadCachedBirthProfile(userId: string): CachedBirthProfile | null {
  if (typeof window === 'undefined' || !userId) return null;

  try {
    const stored = window.localStorage.getItem(storageKey(userId));
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    return isCachedBirthProfile(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedBirthProfile(userId: string, profile: CachedBirthProfile) {
  if (typeof window === 'undefined' || !userId || !isCachedBirthProfile(profile)) return;

  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(profile));
  } catch {
    // Browsers may disable local storage; form submission should still continue.
  }
}

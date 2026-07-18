import { DREAM_LIBRARY_VERSION, matchDreamEntries } from './dream-list';

interface StoredDreamPayload {
  dreamText?: unknown;
}

export function restoreDreamReadingSnapshot(payload: unknown, question: unknown) {
  const parsed = typeof payload === 'string' ? JSON.parse(payload) as StoredDreamPayload : payload as StoredDreamPayload;
  const dreamText = typeof parsed?.dreamText === 'string' ? parsed.dreamText.trim() : '';
  const normalizedQuestion = typeof question === 'string' ? question.trim().slice(0, 200) : '';

  if (!dreamText || dreamText.length > 1000) {
    throw new Error('Invalid stored dream text');
  }

  return {
    dreamText,
    question: normalizedQuestion || '这个梦可以怎样理解？',
    matches: matchDreamEntries(dreamText),
    libraryVersion: DREAM_LIBRARY_VERSION,
  };
}

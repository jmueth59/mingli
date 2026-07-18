import { z } from 'zod';
import { getQian, QIAN_LIBRARY_VERSION, type Qian } from './qian-list';

const storedQianReadingSchema = z.object({
  qian: z.object({
    id: z.number().int().min(1).max(50),
  }),
  libraryVersion: z.string().optional(),
  drawnAt: z.string().optional(),
});

export interface QianReadingSnapshot {
  qian: Omit<Qian, 'interpretation'>;
  question: string;
  libraryVersion: string;
  drawnAt: string;
}

export function createQianReadingSnapshot(
  qianId: number,
  rawQuestion: string,
  rawDrawnAt: string = new Date().toISOString()
): QianReadingSnapshot {
  const question = rawQuestion.trim();
  if (!question || question.length > 200) {
    throw new Error('问题长度必须在1-200字之间');
  }
  if (Number.isNaN(Date.parse(rawDrawnAt))) {
    throw new Error('抽签时间无效');
  }
  const qian = getQian(qianId);
  if (!qian) {
    throw new Error('签号不存在');
  }

  return {
    qian: {
      id: qian.id,
      number: qian.number,
      category: qian.category,
      title: qian.title,
      poem: qian.poem,
      element: qian.element,
      scenarios: [...qian.scenarios],
    },
    question,
    libraryVersion: QIAN_LIBRARY_VERSION,
    drawnAt: new Date(rawDrawnAt).toISOString(),
  };
}

export function restoreQianReadingSnapshot(
  storedPayload: unknown,
  question: string
): QianReadingSnapshot {
  const decoded = typeof storedPayload === 'string' ? JSON.parse(storedPayload) : storedPayload;
  const stored = storedQianReadingSchema.parse(decoded);
  if (stored.libraryVersion && stored.libraryVersion !== QIAN_LIBRARY_VERSION) {
    throw new Error('签库版本不受支持');
  }
  return createQianReadingSnapshot(stored.qian.id, question, stored.drawnAt);
}

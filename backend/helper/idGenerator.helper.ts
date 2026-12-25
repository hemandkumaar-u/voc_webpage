import type { UserRole } from '../middleware/role.middleware';
import { Counter } from '../models/counter.model';

const SCOUT_ID_PREFIX_BY_ROLE: Record<UserRole, string> = {
  admin: 'VOC-ADMIN',
  scouter_leader: 'VOC-LEADER',
  scout_guide: 'VOC-SCOUT',
  rover_ranger: 'VOC-ROVER',
  cub_bulbul: 'VOC-CUB',
};

async function nextSequence(key: string): Promise<number> {
  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  );
  return counter.seq;
}

export async function generateApplicationId(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await nextSequence(`application_${year}`);
  return `VOC-APP-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateDevApplicationId(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await nextSequence(`dev_application_${year}`);
  return `VOC-DEV-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateScoutId(
  role: UserRole = 'scout_guide',
  date = new Date(),
): Promise<string> {
  const year = date.getFullYear();
  const prefix = SCOUT_ID_PREFIX_BY_ROLE[role] ?? 'VOC-SCOUT';
  const counterKey = `${prefix.toLowerCase().replace(/-/g, '_')}_${year}`;
  const seq = await nextSequence(counterKey);
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateLoanId(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await nextSequence(`loan_${year}`);
  return `VOC-QM-${year}-${String(seq).padStart(4, '0')}`;
}

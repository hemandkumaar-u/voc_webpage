import { Counter } from '../models/counter.model';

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

export async function generateScoutId(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await nextSequence(`scout_${year}`);
  return `ICF-${year}-${String(seq).padStart(4, '0')}`;
}

export async function generateLoanId(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await nextSequence(`loan_${year}`);
  return `VOC-QM-${year}-${String(seq).padStart(4, '0')}`;
}

import type { Rng } from './rng';

export type Letter = 'A+' | 'A0' | 'B+' | 'B0' | 'C+' | 'C0' | 'D+' | 'D0' | 'F';

/** 4.5 scale, the usual Korean university system. */
export const GRADE_POINTS: Record<Letter, number> = {
  'A+': 4.5, A0: 4.0, 'B+': 3.5, B0: 3.0, 'C+': 2.5, C0: 2.0, 'D+': 1.5, D0: 1.0, F: 0,
};
const LETTERS = Object.keys(GRADE_POINTS) as Letter[];

export interface Subject {
  id: string;
  name: string;
  professor: string;
}

export type Grades = Record<string, Letter>;

export function rollGrades(subjects: Subject[], rng: Rng): Grades {
  return Object.fromEntries(subjects.map(s => [s.id, LETTERS[Math.floor(rng() * LETTERS.length)]]));
}

/** Every subject has the same credits, so GPA is the plain mean, rounded to 2 decimals. */
export function gpa(grades: Grades): number {
  const pts = Object.values(grades).map(l => GRADE_POINTS[l]);
  if (pts.length === 0) return 0;
  return Math.round((pts.reduce((a, b) => a + b, 0) / pts.length) * 100) / 100;
}

export type Tier = 'full' | 'half' | 'national' | 'none';

export function scholarshipTier(g: number): Tier {
  if (g >= 4.0) return 'full';
  if (g >= 3.5) return 'half';
  if (g >= 3.0) return 'national';
  return 'none';
}

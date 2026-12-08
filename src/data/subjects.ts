import type { Subject } from '../rules/grades';

// Professors are fictional characters on purpose: never use real names here.
export const SUBJECTS: Subject[] = [
  { id: 'math', name: '공업수학', professor: '김가상 교수' },
  { id: 'circuit', name: '회로이론', professor: '이허구 교수' },
  { id: 'prog', name: '프로그래밍', professor: '박임시 교수' },
  { id: 'phys', name: '물리', professor: '최가명 교수' },
];

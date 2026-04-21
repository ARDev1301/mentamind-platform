import { describe, expect, it } from 'vitest';
import { bandForScore, getScreeningTest, totalScore } from '@/lib/screening';

describe('screening scoring', () => {
  it('computes PHQ-9 severe band at high scores', () => {
    const test = getScreeningTest('phq9');
    const answers = new Array(test.questions.length).fill(3) as Array<0 | 1 | 2 | 3>;
    const score = totalScore(answers);
    expect(score).toBe(27);
    expect(bandForScore('phq9', score)).toBe('severe');
  });

  it('computes GAD-7 mild band for score 7', () => {
    expect(bandForScore('gad7', 7)).toBe('mild');
  });
});


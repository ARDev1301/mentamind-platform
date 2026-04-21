import { describe, expect, it } from 'vitest';
import { companionReply } from '@/lib/companionReplies';

describe('companion replies', () => {
  it('triggers crisis flow when self-harm phrase appears', () => {
    const out = companionReply('I want to die right now', 0);
    expect(out.kind).toBe('crisis');
  });

  it('returns anxiety grounding guidance for stress prompts', () => {
    const out = companionReply('I feel anxious and stressed every day', 0);
    expect(out.kind).toBe('text');
    if (out.kind === 'text') {
      expect(out.message.toLowerCase()).toContain('anchor');
    }
  });
});


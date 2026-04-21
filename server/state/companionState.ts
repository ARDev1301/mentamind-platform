export type CompanionMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  sentiment?: 'distressed' | 'anxious' | 'neutral' | 'positive';
};

export type SessionState = {
  messages: CompanionMessage[];
};

export type CrisisEvent = {
  id: string;
  userId: string;
  source: 'companion';
  excerpt: string;
  createdAt: string;
  status: 'open' | 'resolved';
  resolvedAt?: string;
};

export const companionSessions = new Map<string, SessionState>();
export const crisisEvents: CrisisEvent[] = [];


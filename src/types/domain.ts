export type CommunityPost = {
  id: string;
  authorId?: string;
  author: string;
  body: string;
  createdAt: string;
  likes?: number;
  replyCount?: number;
  likedByMe?: boolean;
};

export type CommunityReply = {
  id: string;
  postId: string;
  authorId?: string;
  author: string;
  body: string;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  sentiment?: string;
};

export type JournalEntry = {
  id: string;
  text: string;
  createdAt: string;
};

export type MoodEntry = {
  date: string;
  value: number;
};

export type ScreeningHistoryItem = {
  id: string;
  testId: 'phq9' | 'gad7';
  testTitle: string;
  score: number;
  band: string;
  createdAt: string;
};

export type InstitutionalLead = {
  id: string;
  organization: string;
  email: string;
  message: string;
  createdAt: string;
};

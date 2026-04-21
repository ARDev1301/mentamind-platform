export type MemoryPost = {
  id: string;
  content: string;
  authorId: string;
  createdAt: string;
  likes: number;
  replyCount: number;
};

export type MemoryReply = {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type MemoryFlag = {
  id: string;
  postId: string;
  userId: string;
  reason: string;
  createdAt: string;
  resolvedAt?: string;
  status: 'open' | 'resolved';
};

export const memoryPosts: MemoryPost[] = [];
export const memoryReplies: MemoryReply[] = [];
export const memoryLikes = new Map<string, Set<string>>();
export const memoryFlags: MemoryFlag[] = [];
export const displayNameByUser = new Map<string, string>();


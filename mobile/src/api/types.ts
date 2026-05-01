export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type InterestedIn = 'MEN' | 'WOMEN' | 'EVERYONE';
export type Choice = 'A' | 'B';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export interface MyProfile {
  id: string;
  email: string;
  displayName: string;
  birthDate: string;
  age: number;
  gender: Gender;
  interestedIn: InterestedIn;
  bio: string | null;
  avatarUrl: string | null;
  city: string | null;
  answersCount: number;
}

export interface CompatibilityBreakdown {
  score: number;
  commonAnswers: number;
  matchingAnswers: number;
  perCategory: Record<string, { common: number; matching: number; score: number }>;
}

export interface DiscoveryUser {
  id: string;
  displayName: string;
  age: number;
  gender: Gender;
  bio: string | null;
  avatarUrl: string | null;
  city: string | null;
  compatibility: CompatibilityBreakdown;
}

export interface QuestionnaireSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string | null;
  emoji: string | null;
  questionsCount: number;
  answeredCount: number;
}

export interface QuestionOption {
  text: string;
  emoji: string | null;
  image: string | null;
}

export interface QuestionDetail {
  id: string;
  order: number;
  prompt: string;
  optionA: QuestionOption;
  optionB: QuestionOption;
  myChoice: Choice | null;
}

export interface QuestionnaireDetail {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string | null;
  emoji: string | null;
  questions: QuestionDetail[];
}

export interface MatchSummary {
  matchId: string;
  conversationId?: string;
  compatibility: number;
  matchedAt: string | null;
  lastMessageAt?: string;
  user: { id: string; displayName: string; avatarUrl: string | null };
}

export interface ConversationSummary {
  id: string;
  matchId: string;
  otherUser: { id: string; displayName: string; avatarUrl: string | null };
  lastMessageAt: string;
  lastMessage: {
    id: string;
    senderId: string;
    content: string;
    createdAt: string;
    readAt: string | null;
  } | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

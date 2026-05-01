import { api } from './client';
import { ChatMessage, ConversationSummary } from './types';

export async function listConversations(): Promise<ConversationSummary[]> {
  const { data } = await api.get<{ items: ConversationSummary[] }>('/conversations');
  return data.items;
}

export async function listMessages(
  conversationId: string,
  options: { before?: string; limit?: number } = {},
): Promise<ChatMessage[]> {
  const { data } = await api.get<{ items: ChatMessage[] }>(
    `/conversations/${conversationId}/messages`,
    { params: options },
  );
  return data.items;
}

export async function sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
  const { data } = await api.post<ChatMessage>(
    `/conversations/${conversationId}/messages`,
    { content },
  );
  return data;
}

export async function markRead(conversationId: string): Promise<void> {
  await api.post(`/conversations/${conversationId}/read`);
}

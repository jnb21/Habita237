import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type Conversation = Database['public']['Functions']['my_conversations']['Returns'][number];
export type Message = Database['public']['Tables']['messages']['Row'];

export async function startConversation(listingId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_conversation', { p_listing_id: listingId });
  if (error) throw error;
  return data;
}

export async function getConversations(): Promise<Conversation[]> {
  const { data, error } = await supabase.rpc('my_conversations', {});
  if (error) throw error;
  return data ?? [];
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const { data, error } = await supabase.rpc('my_conversations', { p_conversation_id: id });
  if (error) throw error;
  return data?.[0] ?? null;
}

export async function getMessages(conversationId: string, before?: string, limit = 40): Promise<Message[]> {
  let query = supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(conversationId: string, body: string): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, body: body.trim() })
    .select('*')
    .single();
  if (error) throw error;
  // Push notification to the other person; failures must never block the chat.
  supabase.functions.invoke('notify-new-message', { body: { message_id: data.id } }).catch(() => {});
  return data;
}

export async function markConversationRead(conversationId: string) {
  await supabase.rpc('mark_conversation_read', { p_conversation_id: conversationId });
}

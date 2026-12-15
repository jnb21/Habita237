import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';

import {
  getConversation,
  getConversations,
  getMessages,
  markConversationRead,
  sendMessage,
  type Message,
} from './api';

export const chatKeys = {
  list: (userId: string | undefined) => ['conversations', userId] as const,
  one: (id: string) => ['conversations', 'one', id] as const,
  messages: (id: string) => ['messages', id] as const,
};

export function useConversations() {
  const { userId } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: chatKeys.list(userId),
    queryFn: getConversations,
    enabled: !!userId,
  });

  // Any new message or read marker in my conversations refreshes the list (RLS filters the stream).
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`conversations:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => {
        qc.invalidateQueries({ queryKey: ['conversations'] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, qc]);

  return query;
}

export function useUnreadCount() {
  const { data } = useConversations();
  return (data ?? []).filter((c) => c.unread).length;
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: chatKeys.one(id ?? ''),
    queryFn: () => getConversation(id!),
    enabled: !!id,
  });
}

type MessagePages = InfiniteData<Message[], string | undefined>;

export function useMessages(conversationId: string | undefined) {
  const qc = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId ?? ''),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => getMessages(conversationId!, pageParam),
    getNextPageParam: (last) => (last.length < 40 ? undefined : last[last.length - 1]?.created_at),
    enabled: !!conversationId,
  });

  // Live: append incoming messages to the first (newest) page.
  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          qc.setQueryData<MessagePages>(chatKeys.messages(conversationId), (data) => {
            if (!data) return data;
            if (data.pages.some((p) => p.some((m) => m.id === msg.id))) return data;
            const [first = [], ...rest] = data.pages;
            return { ...data, pages: [[msg, ...first], ...rest] };
          });
          markConversationRead(conversationId).catch(() => {});
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, qc]);

  // Opening a conversation marks it as read.
  useEffect(() => {
    if (!conversationId) return;
    markConversationRead(conversationId)
      .then(() => qc.invalidateQueries({ queryKey: ['conversations'] }))
      .catch(() => {});
  }, [conversationId, qc]);

  return query;
}

export function useSendMessage(conversationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => sendMessage(conversationId, body),
    onSuccess: (msg) => {
      qc.setQueryData<MessagePages>(chatKeys.messages(conversationId), (data) => {
        if (!data) return data;
        if (data.pages.some((p) => p.some((m) => m.id === msg.id))) return data;
        const [first = [], ...rest] = data.pages;
        return { ...data, pages: [[msg, ...first], ...rest] };
      });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

// Sends an Expo push notification to the other person in a conversation.
// Called by the app right after a message is inserted: { message_id }.
// Only the message's sender can trigger it, and only for a fresh message,
// so it cannot be used to spam someone with notifications.
import { adminClient, callerId, corsHeaders, json } from '../_shared/clients.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const FRESH_MS = 2 * 60_000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const admin = adminClient();
  const uid = await callerId(req, admin);
  if (!uid) return json({ error: 'unauthorized' }, 401);

  const { message_id } = await req.json().catch(() => ({}));
  if (typeof message_id !== 'number' && typeof message_id !== 'string') {
    return json({ error: 'message_id_required' }, 400);
  }

  const { data: message } = await admin
    .from('messages')
    .select('id, body, sender_id, conversation_id, created_at')
    .eq('id', message_id)
    .maybeSingle();
  if (!message || message.sender_id !== uid) return json({ error: 'forbidden' }, 403);
  if (Date.now() - new Date(message.created_at).getTime() > FRESH_MS)
    return json({ sent: false, reason: 'stale' });

  const { data: conversation } = await admin
    .from('conversations')
    .select('seeker_id, publisher_id')
    .eq('id', message.conversation_id)
    .single();
  if (!conversation) return json({ sent: false });
  const recipientId = conversation.seeker_id === uid ? conversation.publisher_id : conversation.seeker_id;

  const [{ data: recipient }, { data: sender }] = await Promise.all([
    admin.from('profiles').select('push_token').eq('id', recipientId).single(),
    admin.from('profiles').select('full_name, business_name').eq('id', uid).single(),
  ]);
  if (!recipient?.push_token) return json({ sent: false, reason: 'no_token' });

  const body = message.body.length > 140 ? `${message.body.slice(0, 137)}…` : message.body;
  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        to: recipient.push_token,
        title: sender?.business_name || sender?.full_name || 'Habita237',
        body,
        sound: 'default',
        channelId: 'messages',
        data: { url: `/chat/${message.conversation_id}` },
      }),
    });

    // An unregistered device: forget its token so we stop trying.
    const result = await res.json().catch(() => null);
    if (result?.data?.details?.error === 'DeviceNotRegistered') {
      await admin.from('profiles').update({ push_token: null }).eq('id', recipientId);
    }
    return json({ sent: res.ok });
  } catch (error) {
    console.error('expo push failed', error);
    return json({ sent: false, reason: 'push_failed' });
  }
});

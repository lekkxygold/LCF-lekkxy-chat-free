import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const ONLINE_WINDOW_MS = 2 * 60 * 1000;
const HEARTBEAT_MS = 60 * 1000;

export function getVapidPublicKey() {
  if (typeof process !== 'undefined' && process.env?.REACT_APP_VAPID_PUBLIC_KEY) {
    return process.env.REACT_APP_VAPID_PUBLIC_KEY.trim();
  }
  return '';
}

export function sortFriendsByPresence(friends = [], now = Date.now()) {
  return [...friends].sort((a, b) => {
    const aTime = a?.last_seen ? new Date(a.last_seen).getTime() : 0;
    const bTime = b?.last_seen ? new Date(b.last_seen).getTime() : 0;
    const aOnline = Boolean(a?.is_online) || (aTime > 0 && now - aTime < ONLINE_WINDOW_MS);
    const bOnline = Boolean(b?.is_online) || (bTime > 0 && now - bTime < ONLINE_WINDOW_MS);

    if (aOnline !== bOnline) return aOnline ? -1 : 1;
    return bTime - aTime;
  });
}

function getPeerId(msg, currentUserId) {
  return msg.sender_id === currentUserId ? msg.receiver_id : msg.sender_id;
}

function sortThreadsByLatest(threadsMap) {
  return Array.from(threadsMap.values()).sort((a, b) => {
    const aTime = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
    const bTime = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
    return bTime - aTime;
  });
}

export function useChatAndPresence({
  supabase,
  currentUserId,
  activePeerId,
  messagesTable = 'messages',
  profilesTable = 'profiles',
  friendsTable = 'friends',
}) {
  const [messages, setMessages] = useState([]);
  const [friends, setFriends] = useState([]);
  const [profilesById, setProfilesById] = useState({});
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const threadsMapRef = useRef(new Map());
  const profilesMapRef = useRef(new Map());

  const upsertThreadFromMessage = useCallback(
    (msg, { incrementUnread = false } = {}) => {
      if (!currentUserId || !msg) return;
      const peerId = getPeerId(msg, currentUserId);
      if (!peerId) return;

      const prev = threadsMapRef.current.get(peerId);
      const msgTime = msg.created_at ? new Date(msg.created_at).getTime() : Date.now();
      const prevTime = prev?.last_message_at ? new Date(prev.last_message_at).getTime() : 0;
      const isNewer = !prev || msgTime >= prevTime;

      const nextUnread =
        incrementUnread && msg.sender_id !== currentUserId && peerId !== activePeerId
          ? (prev?.unread_count || 0) + 1
          : peerId === activePeerId
          ? 0
          : prev?.unread_count || 0;

      const profile = profilesMapRef.current.get(peerId);

      threadsMapRef.current.set(peerId, {
        peer_id: peerId,
        peer_name: profile?.full_name || profile?.username || prev?.peer_name || peerId,
        peer_avatar: profile?.avatar_url || prev?.peer_avatar || '',
        last_message_id: isNewer ? msg.id : prev.last_message_id,
        last_message_body: isNewer
          ? msg.body ?? msg.content ?? msg.text ?? ''
          : prev.last_message_body,
        last_message_at: isNewer ? msg.created_at || new Date().toISOString() : prev.last_message_at,
        last_sender_id: isNewer ? msg.sender_id : prev.last_sender_id,
        unread_count: nextUnread,
      });

      setThreads(sortThreadsByLatest(threadsMapRef.current));
    },
    [activePeerId, currentUserId]
  );

  const loadFriendsAndProfiles = useCallback(async () => {
    if (!supabase || !currentUserId) return;

    const { data: friendRows, error: friendErr } = await supabase
      .from(friendsTable)
      .select('*')
      .or(`user_id.eq.${currentUserId},friend_id.eq.${currentUserId}`);

    if (friendErr) {
      setError(friendErr.message);
      return;
    }

    const peerIds = Array.from(
      new Set(
        (friendRows || [])
          .map((row) => (row.user_id === currentUserId ? row.friend_id : row.user_id))
          .filter(Boolean)
      )
    );

    if (peerIds.length === 0) {
      setFriends([]);
      return;
    }

    const { data: profileRows, error: profileErr } = await supabase
      .from(profilesTable)
      .select('id, username, full_name, avatar_url, last_seen, is_online')
      .in('id', peerIds);

    if (profileErr) {
      setError(profileErr.message);
      return;
    }

    const nextProfiles = new Map(profilesMapRef.current);
    (profileRows || []).forEach((p) => nextProfiles.set(p.id, p));
    profilesMapRef.current = nextProfiles;
    setProfilesById(Object.fromEntries(nextProfiles));

    // Hydrate any existing threads with fresh profile metadata
    threadsMapRef.current.forEach((thread, peerId) => {
      const p = nextProfiles.get(peerId);
      if (p) {
        threadsMapRef.current.set(peerId, {
          ...thread,
          peer_name: p.full_name || p.username || thread.peer_name,
          peer_avatar: p.avatar_url || thread.peer_avatar,
        });
      }
    });
    setThreads(sortThreadsByLatest(threadsMapRef.current));

    setFriends(sortFriendsByPresence(profileRows || []));
  }, [currentUserId, friendsTable, profilesTable, supabase]);

  const loadInboxAndActiveThread = useCallback(async () => {
    if (!supabase || !currentUserId) return;
    setLoading(true);
    setError(null);

    try {
      const { data: recentMsgs, error: msgErr } = await supabase
        .from(messagesTable)
        .select('*')
        .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false })
        .limit(300);

      if (msgErr) throw msgErr;

      const map = new Map();
      const ordered = [...(recentMsgs || [])].reverse();

      for (const msg of ordered) {
        const peerId = getPeerId(msg, currentUserId);
        if (!peerId) continue;
        const profile = profilesMapRef.current.get(peerId);
        map.set(peerId, {
          peer_id: peerId,
          peer_name: profile?.full_name || profile?.username || peerId,
          peer_avatar: profile?.avatar_url || '',
          last_message_id: msg.id,
          last_message_body: msg.body ?? msg.content ?? msg.text ?? '',
          last_message_at: msg.created_at,
          last_sender_id: msg.sender_id,
          unread_count: 0,
        });
      }

      threadsMapRef.current = map;
      setThreads(sortThreadsByLatest(map));

      if (activePeerId) {
        const threadMsgs = (recentMsgs || [])
          .filter(
            (m) =>
              (m.sender_id === currentUserId && m.receiver_id === activePeerId) ||
              (m.sender_id === activePeerId && m.receiver_id === currentUserId)
          )
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        setMessages(threadMsgs);
      } else {
        setMessages([]);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [activePeerId, currentUserId, messagesTable, supabase]);

  // Initial load + reconnect sync
  useEffect(() => {
    if (!currentUserId) return;
    loadFriendsAndProfiles().then(() => loadInboxAndActiveThread());

    const onReconnect = () => {
      if (document.visibilityState === 'visible') {
        loadFriendsAndProfiles();
        loadInboxAndActiveThread();
      }
    };

    window.addEventListener('online', onReconnect);
    document.addEventListener('visibilitychange', onReconnect);
    return () => {
      window.removeEventListener('online', onReconnect);
      document.removeEventListener('visibilitychange', onReconnect);
    };
  }, [currentUserId, loadFriendsAndProfiles, loadInboxAndActiveThread]);

  // Presence heartbeat for currentUserId
  useEffect(() => {
    if (!supabase || !currentUserId) return;

    const touchPresence = async () => {
      await supabase
        .from(profilesTable)
        .update({ last_seen: new Date().toISOString() })
        .eq('id', currentUserId);
    };

    touchPresence();
    const interval = setInterval(touchPresence, HEARTBEAT_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') touchPresence();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [currentUserId, profilesTable, supabase]);

  // Realtime subscription: instant DMs, inbox reordering, and live friend presence
  useEffect(() => {
    if (!supabase || !currentUserId) return;

    const channel = supabase
      .channel(`hub-realtime:${currentUserId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: messagesTable },
        (payload) => {
          const msg = payload.new;
          if (!msg) return;
          const involvesUser =
            msg.sender_id === currentUserId || msg.receiver_id === currentUserId;
          if (!involvesUser) return;

          upsertThreadFromMessage(msg, { incrementUnread: true });

          const isActiveThread =
            activePeerId &&
            ((msg.sender_id === currentUserId && msg.receiver_id === activePeerId) ||
              (msg.sender_id === activePeerId && msg.receiver_id === currentUserId));

          if (isActiveThread) {
            setMessages((prev) => {
              const withoutTemp = prev.filter(
                (m) => !(m._optimistic && m.receiver_id === msg.receiver_id && m.body === msg.body)
              );
              if (withoutTemp.some((m) => m.id === msg.id)) return withoutTemp;
              return [...withoutTemp, msg];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: profilesTable },
        (payload) => {
          const updated = payload.new;
          if (!updated?.id) return;

          const nextProfiles = new Map(profilesMapRef.current);
          nextProfiles.set(updated.id, { ...(nextProfiles.get(updated.id) || {}), ...updated });
          profilesMapRef.current = nextProfiles;
          setProfilesById(Object.fromEntries(nextProfiles));

          setFriends((prev) => {
            const exists = prev.some((f) => f.id === updated.id);
            const merged = exists
              ? prev.map((f) => (f.id === updated.id ? { ...f, ...updated } : f))
              : prev;
            return sortFriendsByPresence(merged);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activePeerId, currentUserId, messagesTable, profilesTable, supabase, upsertThreadFromMessage]);

  const sendMessage = useCallback(
    async (receiverId, body) => {
      const trimmed = (body || '').trim();
      if (!supabase || !currentUserId || !receiverId || !trimmed) return null;

      const tempId = `temp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticMsg = {
        id: tempId,
        sender_id: currentUserId,
        receiver_id: receiverId,
        body: trimmed,
        created_at: nowIso,
        _optimistic: true,
      };

      if (receiverId === activePeerId) {
        setMessages((prev) => [...prev, optimisticMsg]);
      }
      upsertThreadFromMessage(optimisticMsg, { incrementUnread: false });

      const { data, error: insertErr } = await supabase
        .from(messagesTable)
        .insert({
          sender_id: currentUserId,
          receiver_id: receiverId,
          body: trimmed,
        })
        .select('*')
        .single();

      if (insertErr) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setError(insertErr.message);
        return null;
      }

      setMessages((prev) => prev.map((m) => (m.id === tempId ? data : m)));
      upsertThreadFromMessage(data, { incrementUnread: false });
      return data;
    },
    [activePeerId, currentUserId, messagesTable, supabase, upsertThreadFromMessage]
  );

  const openThread = useCallback(
    async (peerId) => {
      if (!supabase || !currentUserId || !peerId) return;
      const existing = threadsMapRef.current.get(peerId);
      if (existing) {
        threadsMapRef.current.set(peerId, { ...existing, unread_count: 0 });
        setThreads(sortThreadsByLatest(threadsMapRef.current));
      }

      const { data, error: fetchErr } = await supabase
        .from(messagesTable)
        .select('*')
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true });

      if (!fetchErr) {
        setMessages(data || []);
      }
    },
    [currentUserId, messagesTable, supabase]
  );

  const sortedFriends = useMemo(() => sortFriendsByPresence(friends), [friends]);

  return {
    messages,
    threads,
    friends: sortedFriends,
    profilesById,
    loading,
    error,
    sendMessage,
    openThread,
    refreshAll: async () => {
      await loadFriendsAndProfiles();
      await loadInboxAndActiveThread();
    },
  };
}

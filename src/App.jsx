import React, { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabaseClient';

const CLOUDINARY_CLOUD_NAME = 'xis4bzwm';
const CLOUDINARY_UPLOAD_PRESET = 'lcf_hub_unsigned';

const createId = (prefix = 'item') => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
};

const getDisplayName = (record, fallbackProfile) => {
  const candidate =
    record?.user_name ||
    record?.author_name ||
    record?.username ||
    record?.full_name ||
    fallbackProfile?.full_name ||
    fallbackProfile?.username ||
    fallbackProfile?.user_name ||
    '';

  const trimmed = String(candidate).trim();
  if (!trimmed || trimmed.toLowerCase() === 'john') {
    return 'Member';
  }
  return trimmed;
};

const formatLastSeen = (timestamp) => {
  if (!timestamp) return 'Last seen recently';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Last seen recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 90) return 'Online now';
  if (diffSec < 3600) return `Last seen ${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `Last seen ${Math.floor(diffSec / 3600)}h ago`;
  return `Last seen ${date.toLocaleDateString()}`;
};

const getReelMediaUrl = (reel) =>
  reel?.video_url ||
  reel?.media_url ||
  reel?.image_url ||
  reel?.url ||
  reel?.src ||
  reel?.reel_url ||
  reel?.cloudinary_url ||
  reel?.video ||
  '';

const isVideoUrl = (url, record) => {
  if (!url) return false;
  if (record?.media_type === 'video' || record?.type === 'video' || record?.video_url) {
    return true;
  }
  const clean = String(url).toLowerCase();
  return (
    clean.includes('/video/upload/') ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|$)/.test(clean)
  );
};

const uploadToCloudinary = async (file) => {
  const resourceType = file.type?.startsWith('video/') ? 'video' : 'image';
  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudinary upload failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return {
    url: data.secure_url,
    resourceType,
  };
};

const PublicAuthorBadge = ({ authorName, avatarUrl, verified = false, subtitle = '' }) => (
  <div className="flex items-center gap-2.5 min-w-0">
    {avatarUrl ? (
      <img
        src={avatarUrl}
        alt={authorName}
        className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
      />
    ) : (
      <div className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center text-xs font-bold text-amber-400 shrink-0">
        {authorName.slice(0, 1).toUpperCase()}
      </div>
    )}
    <div className="min-w-0 leading-tight">
      <div className="text-sm font-semibold text-white flex items-center gap-1 truncate">
        <span className="truncate">{authorName}</span>
        {verified && <span className="text-amber-400 text-xs shrink-0">✓</span>}
      </div>
      {subtitle && <div className="text-[11px] text-slate-400 truncate">{subtitle}</div>}
    </div>
  </div>
);

const ReelSlide = ({ reel, ownerProfile, isMuted, onToggleMute, onLike, onOpenComments }) => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isActive, setIsActive] = useState(false);

  const authorName = getDisplayName(reel, ownerProfile);
  const avatarUrl = reel.author_avatar || reel.avatar_url || ownerProfile?.avatar_url || '';
  const mediaUrl = getReelMediaUrl(reel);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video || !mediaUrl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting && entry.intersectionRatio >= 0.6;
          setIsActive(visible);
          if (visible) {
            video.play().catch(() => {});
          } else {
            video.pause();
            video.currentTime = 0;
          }
        });
      },
      { threshold: [0.6] }
    );

    observer.observe(container);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [mediaUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const handleVideoTap = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full h-full snap-start flex items-center justify-center bg-black overflow-hidden"
    >
      {mediaUrl ? (
        <video
          ref={videoRef}
          src={mediaUrl}
          className="w-full h-full object-cover"
          playsInline
          loop
          muted={isMuted}
          preload="metadata"
          onClick={handleVideoTap}
        />
      ) : (
        <div className="text-slate-400 text-sm">Video unavailable</div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

      <button
        type="button"
        onClick={onToggleMute}
        className="absolute top-3 right-3 z-20 rounded-full bg-black/70 border border-white/15 px-3 py-1 text-xs text-white"
      >
        {isMuted ? '🔇 Unmute' : '🔊 Sound'}
      </button>

      <div className="absolute left-4 right-16 bottom-5 z-10 space-y-2">
        <PublicAuthorBadge
          authorName={authorName}
          avatarUrl={avatarUrl}
          verified={Boolean(ownerProfile?.is_verified)}
          subtitle={isActive ? 'Playing' : 'Paused'}
        />
        {reel.caption && (
          <p className="text-sm text-slate-100 line-clamp-3">{reel.caption}</p>
        )}
      </div>

      <div className="absolute right-3 bottom-6 z-10 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => onLike(reel)}
          className="w-11 h-11 rounded-full bg-slate-900/80 border border-white/15 text-white flex flex-col items-center justify-center text-xs hover:border-amber-400"
        >
          <span>♥</span>
          <span>{reel.likes_count ?? 0}</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenComments('reel', reel)}
          className="w-11 h-11 rounded-full bg-slate-900/80 border border-white/15 text-white flex flex-col items-center justify-center text-xs hover:border-amber-400"
        >
          <span>💬</span>
          <span>{reel.comments_count ?? 0}</span>
        </button>
      </div>
    </section>
  );
};

const ReelsFeed = ({
  reels,
  profilesById,
  onLike,
  onOpenComments,
  onUploadReel,
  uploadingReel,
}) => {
  const fileInputRef = useRef(null);
  const [caption, setCaption] = useState('');
  const [isMuted, setIsMuted] = useState(true);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await onUploadReel(file, caption.trim());
    setCaption('');
    e.target.value = '';
  };

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a reel caption..."
          className="flex-1 min-w-0 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploadingReel}
          onClick={() => fileInputRef.current?.click()}
          className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-2 text-sm hover:bg-amber-300 disabled:opacity-50 shrink-0"
        >
          {uploadingReel ? 'Uploading Reel...' : 'Upload Reel'}
        </button>
      </div>

      {!reels?.length ? (
        <div className="h-[65vh] rounded-2xl border border-slate-800 bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
          No reels yet. Upload the first video above.
        </div>
      ) : (
        <div className="w-full h-[calc(100vh-13rem)] min-h-[520px] max-w-md mx-auto overflow-y-scroll overflow-x-hidden snap-y snap-mandatory rounded-2xl bg-black border border-slate-800">
          {reels.map((reel) => (
            <ReelSlide
              key={reel.id}
              reel={reel}
              ownerProfile={profilesById?.[reel.user_id]}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted((prev) => !prev)}
              onLike={onLike}
              onOpenComments={onOpenComments}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const PrivateAccountSettings = ({
  sessionUser,
  profile,
  onSaveProfile,
  onSignOut,
}) => {
  const [fullName, setFullName] = useState(profile?.full_name || profile?.username || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || profile?.username || '');
    setUsername(profile?.username || '');
    setBio(profile?.bio || '');
  }, [profile]);

  if (!sessionUser?.id) return null;

  const ownerName = getDisplayName(profile, {
    username: sessionUser.user_metadata?.username,
    full_name: sessionUser.user_metadata?.full_name,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        full_name: fullName.trim() || ownerName,
        username: username.trim().replace(/^@+/, ''),
        bio: bio.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
        <div className="text-sm font-semibold text-amber-400">
          Private Account Credentials (Visible Only to You)
        </div>
        <div className="text-xs text-slate-300">
          Display Name: <span className="text-white font-medium">{ownerName}</span>
        </div>
        <div className="text-xs text-slate-300">
          Email: <span className="text-white font-mono">{sessionUser.email || 'Not set'}</span>
        </div>
        <div className="text-xs text-slate-300">
          User ID: <span className="text-white font-mono">{sessionUser.id}</span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
      >
        <div className="text-sm font-semibold text-white">Public Profile Settings</div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Display Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-400">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-2 text-sm hover:bg-amber-300 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-xl border border-slate-700 text-slate-200 px-4 py-2 text-sm hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </form>
    </div>
  );
};

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState('home');
  const [profilesById, setProfilesById] = useState({});
  const [posts, setPosts] = useState([]);
  const [reels, setReels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [likedPostIds, setLikedPostIds] = useState({});

  const [postText, setPostText] = useState('');
  const [postMediaFile, setPostMediaFile] = useState(null);
  const [postMediaPreview, setPostMediaPreview] = useState('');
  const [publishingPost, setPublishingPost] = useState(false);
  const [uploadingReel, setUploadingReel] = useState(false);

  const [selectedFriendId, setSelectedFriendId] = useState('');
  const [messageText, setMessageText] = useState('');
  const [messageImageFile, setMessageImageFile] = useState(null);
  const [sendingMessage, setSendingMessage] = useState(false);

  const [commentTarget, setCommentTarget] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');

  const postFileRef = useRef(null);
  const messageFileRef = useRef(null);

  const sessionUser = session?.user || null;
  const myProfile = sessionUser ? profilesById[sessionUser.id] : null;
  const myDisplayName = useMemo(
    () =>
      getDisplayName(myProfile, {
        username: sessionUser?.user_metadata?.username,
        full_name: sessionUser?.user_metadata?.full_name,
      }),
    [myProfile, sessionUser]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session || null);
        setAuthLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadProfiles = async () => {
    const { data, error } = await supabase.from('profiles').select('*');
    if (!error && Array.isArray(data)) {
      const map = {};
      data.forEach((p) => {
        if (p?.id) map[p.id] = p;
      });
      setProfilesById(map);
    }
  };

  const loadPosts = async () => {
    const { data, error } = await supabase
      .from('posts')
      .select('id,user_id,user_name,username,author_name,author_avatar,content,image_url,created_at')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setPosts(data);
  };

  const loadReels = async () => {
    const { data, error } = await supabase
      .from('reels')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setReels(data);
  };

  const loadMessages = async (uid) => {
    if (!uid) return;
    const { data, error } = await supabase
      .from('messages')
      .select('id,sender_id,recipient_id,text,image,is_read,read_at,created_at')
      .or(`sender_id.eq.${uid},recipient_id.eq.${uid}`)
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data)) setMessages(data);
  };

  const loadFriendships = async (uid) => {
    if (!uid) return;
    const { data, error } = await supabase
      .from('friendships')
      .select('*')
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);
    if (!error && Array.isArray(data)) setFriendships(data);
  };

  const loadNotifications = async (uid) => {
    if (!uid) return;
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setNotifications(data);
  };

  const createNotification = async (targetUserId, type, text) => {
    if (!targetUserId || targetUserId === sessionUser?.id) return;
    await supabase.from('notifications').insert([
      {
        id: createId('notif'),
        user_id: targetUserId,
        actor_id: sessionUser?.id || null,
        type,
        message: text,
        is_read: false,
      },
    ]);
  };

  const touchLastSeen = async (uid) => {
    if (!uid) return;
    await supabase
      .from('profiles')
      .update({ last_seen: new Date().toISOString() })
      .eq('id', uid);
  };

  useEffect(() => {
    if (!sessionUser?.id) return;
    touchLastSeen(sessionUser.id);
    loadProfiles();
    loadPosts();
    loadReels();
    loadMessages(sessionUser.id);
    loadFriendships(sessionUser.id);
    loadNotifications(sessionUser.id);

    const heartbeat = setInterval(() => touchLastSeen(sessionUser.id), 60000);

    const channel = supabase
      .channel(`lcf-hub-${sessionUser.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => loadPosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reels' }, () => loadReels())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => loadProfiles())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () =>
        loadFriendships(sessionUser.id)
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const row = payload.new || payload.old;
        if (row?.sender_id === sessionUser.id || row?.recipient_id === sessionUser.id) {
          loadMessages(sessionUser.id);
        }
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${sessionUser.id}` },
        () => loadNotifications(sessionUser.id)
      )
      .subscribe();

    return () => {
      clearInterval(heartbeat);
      supabase.removeChannel(channel);
    };
  }, [sessionUser?.id]);

  // Mark incoming messages in the active chat thread as READ
  useEffect(() => {
    if (!sessionUser?.id || !selectedFriendId || activeTab !== 'messages') return;
    const unreadIncoming = messages.filter(
      (m) => m.sender_id === selectedFriendId && m.recipient_id === sessionUser.id && !m.is_read
    );
    if (!unreadIncoming.length) return;

    const nowIso = new Date().toISOString();
    const ids = unreadIncoming.map((m) => m.id);
    setMessages((prev) =>
      prev.map((m) => (ids.includes(m.id) ? { ...m, is_read: true, read_at: nowIso } : m))
    );
    supabase
      .from('messages')
      .update({ is_read: true, read_at: nowIso })
      .in('id', ids)
      .then(() => {});
  }, [activeTab, selectedFriendId, sessionUser?.id, messages]);

  const openChatWith = (personId) => {
    setSelectedFriendId(personId);
    setActiveTab('messages');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: signupName.trim() || 'Member',
            username: signupName.trim().toLowerCase().replace(/\s+/g, '_') || 'member',
          },
        },
      });
      if (error) {
        setAuthError(error.message);
      } else if (data.user?.id) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: signupName.trim() || 'Member',
          username: signupName.trim().toLowerCase().replace(/\s+/g, '_') || 'member',
          last_seen: new Date().toISOString(),
        });
      }
    }
  };

  const handleSelectPostMedia = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (postMediaPreview) URL.revokeObjectURL(postMediaPreview);
    setPostMediaFile(file);
    setPostMediaPreview(URL.createObjectURL(file));
  };

  const clearPostMedia = () => {
    if (postMediaPreview) URL.revokeObjectURL(postMediaPreview);
    setPostMediaFile(null);
    setPostMediaPreview('');
    if (postFileRef.current) postFileRef.current.value = '';
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    if (!sessionUser?.id || (!postText.trim() && !postMediaFile)) return;
    setPublishingPost(true);
    try {
      let uploadedUrl = null;
      if (postMediaFile) {
        const uploaded = await uploadToCloudinary(postMediaFile);
        uploadedUrl = uploaded.url;
      }

      const { error } = await supabase.from('posts').insert([
        {
          id: createId('post'),
          user_id: sessionUser.id,
          user_name: myDisplayName,
          username: myProfile?.username || sessionUser.user_metadata?.username || null,
          author_name: myDisplayName,
          author_avatar: myProfile?.avatar_url || null,
          content: postText.trim(),
          image_url: uploadedUrl,
        },
      ]);
      if (error) {
        alert(`Failed to publish post: ${error.message}`);
        return;
      }
      setPostText('');
      clearPostMedia();
      await loadPosts();
    } catch (err) {
      alert(`Failed to publish post: ${err.message}`);
    } finally {
      setPublishingPost(false);
    }
  };

  const handleDeletePost = async (postId) => {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleTogglePostLike = (post) => {
    setLikedPostIds((prev) => {
      const nextLiked = !prev[post.id];
      if (nextLiked) createNotification(post.user_id, 'like', `${myDisplayName} liked your post.`);
      return { ...prev, [post.id]: nextLiked };
    });
  };

  const handleUploadReel = async (file, caption) => {
    if (!sessionUser?.id) return;
    setUploadingReel(true);
    try {
      const uploaded = await uploadToCloudinary(file);
      const { error } = await supabase.from('reels').insert([
        {
          id: createId('reel'),
          user_id: sessionUser.id,
          author_name: myDisplayName,
          username: myProfile?.username || sessionUser.user_metadata?.username || null,
          author_avatar: myProfile?.avatar_url || null,
          video_url: uploaded.url,
          media_url: uploaded.url,
          caption,
          likes_count: 0,
          comments_count: 0,
        },
      ]);
      if (error) {
        alert(`Failed to publish reel: ${error.message}`);
        return;
      }
      await loadReels();
    } catch (err) {
      alert(`Reel upload failed: ${err.message}`);
    } finally {
      setUploadingReel(false);
    }
  };

  const handleLikeReel = async (reel) => {
    const nextCount = (reel.likes_count || 0) + 1;
    setReels((prev) => prev.map((r) => (r.id === reel.id ? { ...r, likes_count: nextCount } : r)));
    await supabase.from('reels').update({ likes_count: nextCount }).eq('id', reel.id);
    await createNotification(reel.user_id, 'reel_like', `${myDisplayName} liked your reel.`);
  };

  const openComments = async (kind, item) => {
    setCommentTarget({ kind, item });
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('target_id', item.id)
      .order('created_at', { ascending: true });
    setComments(Array.isArray(data) ? data : []);
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!sessionUser?.id || !commentTarget || !commentInput.trim()) return;
    const payload = {
      id: createId('cmt'),
      target_id: commentTarget.item.id,
      target_type: commentTarget.kind,
      user_id: sessionUser.id,
      author_name: myDisplayName,
      content: commentInput.trim(),
    };
    const { error } = await supabase.from('comments').insert([payload]);
    if (!error) {
      setComments((prev) => [...prev, payload]);
      setCommentInput('');
      await createNotification(
        commentTarget.item.user_id,
        'comment',
        `${myDisplayName} commented on your ${commentTarget.kind}.`
      );
    }
  };

  const handleSendFriendRequest = async (targetUserId) => {
    if (!sessionUser?.id || targetUserId === sessionUser.id) return;
    const existing = friendships.some(
      (f) =>
        (f.user_id === sessionUser.id && f.friend_id === targetUserId) ||
        (f.friend_id === sessionUser.id && f.user_id === targetUserId)
    );
    if (existing) return;

    const { error } = await supabase.from('friendships').insert([
      {
        id: createId('fr'),
        user_id: sessionUser.id,
        friend_id: targetUserId,
        status: 'pending',
      },
    ]);
    if (error) {
      alert(`Failed to send friend request: ${error.message}`);
      return;
    }
    await loadFriendships(sessionUser.id);
    await createNotification(targetUserId, 'friend_request', `${myDisplayName} sent you a friend request.`);
  };

  const handleAcceptFriendRequest = async (requestRow) => {
    const { error } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', requestRow.id);
    if (error) {
      alert(`Failed to accept request: ${error.message}`);
      return;
    }
    await loadFriendships(sessionUser.id);
    await createNotification(requestRow.user_id, 'friend_accepted', `${myDisplayName} accepted your friend request.`);
  };

  const handleDeclineFriendRequest = async (requestRow) => {
    const { error } = await supabase
      .from('friendships')
      .delete()
      .eq('id', requestRow.id);
    if (error) {
      alert(`Failed to decline request: ${error.message}`);
      return;
    }
    await loadFriendships(sessionUser.id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!sessionUser?.id || !selectedFriendId || (!messageText.trim() && !messageImageFile)) return;
    setSendingMessage(true);
    try {
      let imageUrl = null;
      if (messageImageFile) {
        const uploaded = await uploadToCloudinary(messageImageFile);
        imageUrl = uploaded.url;
      }

      const payload = {
        id: createId('msg'),
        sender_id: sessionUser.id,
        recipient_id: selectedFriendId,
        text: messageText.trim(),
        image: imageUrl,
        is_read: false,
      };

      const { data, error } = await supabase
        .from('messages')
        .insert([payload])
        .select()
        .single();

      if (error) {
        alert(`Failed to send message: ${error.message}`);
        return;
      }

      const saved = data || payload;
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setMessageText('');
      setMessageImageFile(null);
      if (messageFileRef.current) messageFileRef.current.value = '';
      await createNotification(selectedFriendId, 'message', `${myDisplayName} sent you a message.`);
    } catch (err) {
      alert(`Failed to send message: ${err.message}`);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleMarkNotificationRead = async (notif) => {
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
    await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id);
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!sessionUser?.id) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', sessionUser.id)
      .eq('is_read', false);
  };

  const handleSaveProfile = async (updates) => {
    if (!sessionUser?.id) return;
    const { error } = await supabase.from('profiles').upsert({
      id: sessionUser.id,
      ...updates,
      last_seen: new Date().toISOString(),
    });
    if (error) {
      alert(`Failed to update profile: ${error.message}`);
      return;
    }
    await loadProfiles();
  };

  const handleSignOut = async () => {
    await touchLastSeen(sessionUser?.id);
    await supabase.auth.signOut();
    setSession(null);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0b0f17] text-slate-200 flex items-center justify-center text-sm">
        Loading LCF Hub...
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0b0f17] text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleAuthSubmit}
          className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4"
        >
          <div className="text-xl font-bold text-amber-400">LCF HUB</div>
          <div className="text-xs text-slate-400">
            {authMode === 'login' ? 'Sign in to your account' : 'Create your LCF Hub account'}
          </div>
          {authMode === 'signup' && (
            <input
              type="text"
              required
              value={signupName}
              onChange={(e) => setSignupName(e.target.value)}
              placeholder="Display name or username"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
          />
          {authError && <div className="text-xs text-rose-400">{authError}</div>}
          <button
            type="submit"
            className="w-full rounded-xl bg-amber-400 text-slate-950 font-semibold py-2 text-sm hover:bg-amber-300"
          >
            {authMode === 'login' ? 'Sign In' : 'Sign Up'}
          </button>
          <button
            type="button"
            onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
            className="w-full text-xs text-slate-400 hover:text-white"
          >
            {authMode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
          </button>
        </form>
      </div>
    );
  }

  const allProfiles = Object.values(profilesById).filter((p) => p.id !== sessionUser.id);
  const selectedPartner = selectedFriendId ? profilesById[selectedFriendId] : null;
  const threadMessages = messages.filter(
    (m) =>
      (m.sender_id === sessionUser.id && m.recipient_id === selectedFriendId) ||
      (m.sender_id === selectedFriendId && m.recipient_id === sessionUser.id)
  );
  const lastThreadMessage = threadMessages[threadMessages.length - 1] || null;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0b0f17] text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/60 p-4 flex md:flex-col justify-between gap-3 overflow-x-hidden">
        <div className="space-y-4 min-w-0">
          <div className="text-xl font-extrabold tracking-wide text-amber-400">LCF HUB</div>
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto max-w-full pb-1">
            {[
              ['home', 'Home', 0],
              ['reels', 'Reels', 0],
              ['notifications', 'Notifications', unreadNotificationsCount],
              ['messages', 'Messages', 0],
              ['friends', 'Friends', 0],
              ['profile', 'Profile', 0],
              ['settings', 'Settings', 0],
            ].map(([key, label, badge]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center justify-between text-left px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 ${
                  activeTab === key
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>{label}</span>
                {badge > 0 && (
                  <span
                    className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      activeTab === key ? 'bg-slate-950 text-amber-400' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden md:block pt-3 border-t border-slate-800">
          <PublicAuthorBadge
            authorName={myDisplayName}
            avatarUrl={myProfile?.avatar_url}
            subtitle={myProfile?.username ? `@${myProfile.username}` : 'Member'}
          />
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-x-hidden p-4 md:p-6 max-w-4xl w-full mx-auto space-y-5">
        {activeTab === 'home' && (
          <>
            <form
              onSubmit={handlePublishPost}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3"
            >
              <PublicAuthorBadge authorName={myDisplayName} avatarUrl={myProfile?.avatar_url} />
              <textarea
                rows={3}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Share an update with LCF Hub..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              {postMediaPreview && (
                <div className="relative rounded-xl overflow-hidden border border-slate-800 max-h-80">
                  {postMediaFile?.type?.startsWith('video/') ? (
                    <video src={postMediaPreview} controls playsInline className="w-full max-h-80 object-cover" />
                  ) : (
                    <img src={postMediaPreview} alt="Preview" className="w-full max-h-80 object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={clearPostMedia}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white text-xs"
                  >
                    ✕
                  </button>
                </div>
              )}
              <div className="flex items-center justify-between">
                <input
                  ref={postFileRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleSelectPostMedia}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => postFileRef.current?.click()}
                  className="rounded-xl border border-slate-700 px-3.5 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                >
                  Photo / Video
                </button>
                <button
                  type="submit"
                  disabled={publishingPost}
                  className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-5 py-1.5 text-sm hover:bg-amber-300 disabled:opacity-50"
                >
                  {publishingPost ? 'Posting...' : 'Post'}
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {posts.map((post) => {
                const owner = profilesById[post.user_id];
                const authorName = getDisplayName(post, owner);
                const avatarUrl = post.author_avatar || owner?.avatar_url || '';
                const isLiked = Boolean(likedPostIds[post.id]);
                const mediaUrl = post.image_url || post.video_url || post.media_url || '';

                return (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <PublicAuthorBadge
                        authorName={authorName}
                        avatarUrl={avatarUrl}
                        verified={Boolean(owner?.is_verified)}
                        subtitle={post.created_at ? new Date(post.created_at).toLocaleString() : ''}
                      />
                      {post.user_id === sessionUser.id && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="text-xs text-slate-400 hover:text-rose-400 shrink-0"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    {post.content && (
                      <p className="text-sm text-slate-100 whitespace-pre-wrap break-words">{post.content}</p>
                    )}
                    {mediaUrl &&
                      (isVideoUrl(mediaUrl, post) ? (
                        <video
                          src={mediaUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full rounded-xl max-h-[460px] object-cover border border-slate-800 bg-black"
                        />
                      ) : (
                        <img
                          src={mediaUrl}
                          alt={authorName}
                          className="w-full rounded-xl max-h-[460px] object-cover border border-slate-800"
                        />
                      ))}
                    <div className="pt-2 border-t border-slate-800/80 flex gap-5">
                      <button
                        type="button"
                        onClick={() => handleTogglePostLike(post)}
                        className={`text-xs ${
                          isLiked ? 'text-rose-400 font-semibold' : 'text-slate-300 hover:text-amber-400'
                        }`}
                      >
                        {isLiked ? '♥ Liked' : '♡ Like'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openComments('post', post)}
                        className="text-xs text-slate-300 hover:text-amber-400"
                      >
                        Comments
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'reels' && (
          <ReelsFeed
            reels={reels}
            profilesById={profilesById}
            onLike={handleLikeReel}
            onOpenComments={openComments}
            onUploadReel={handleUploadReel}
            uploadingReel={uploadingReel}
          />
        )}

        {activeTab === 'notifications' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Notifications</div>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllNotificationsRead}
                  className="text-xs text-amber-400 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="text-sm text-slate-400 py-6 text-center">No notifications yet.</div>
            ) : (
              <div className="space-y-2">
                {notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleMarkNotificationRead(notif)}
                    className={`w-full text-left rounded-xl border p-3 transition ${
                      notif.is_read
                        ? 'border-slate-800 bg-slate-950/60 text-slate-400'
                        : 'border-amber-400/40 bg-slate-950 text-white'
                    }`}
                  >
                    <div className="text-sm">{notif.message || 'Activity update'}</div>
                    {notif.created_at && (
                      <div className="text-[11px] text-slate-500 mt-1">
                        {new Date(notif.created_at).toLocaleString()}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 min-h-[500px]">
            <div
              className={`space-y-1.5 border-b md:border-b-0 md:border-r border-slate-800 pb-3 md:pb-0 md:pr-3 ${
                selectedFriendId ? 'hidden md:block' : 'block'
              }`}
            >
              <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Chats</div>
              {allProfiles.map((person) => {
                const peerMsgs = messages.filter(
                  (m) =>
                    (m.sender_id === sessionUser.id && m.recipient_id === person.id) ||
                    (m.sender_id === person.id && m.recipient_id === sessionUser.id)
                );
                const lastMsg = peerMsgs[peerMsgs.length - 1];
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => openChatWith(person.id)}
                    className={`w-full text-left p-2.5 rounded-xl space-y-1 ${
                      selectedFriendId === person.id ? 'bg-slate-800' : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <PublicAuthorBadge
                      authorName={getDisplayName(person)}
                      avatarUrl={person.avatar_url}
                      subtitle={formatLastSeen(person.last_seen || person.updated_at)}
                    />
                    {lastMsg && (
                      <div className="text-xs text-slate-400 truncate pl-11">
                        {lastMsg.text || (lastMsg.image ? 'Photo attachment' : '')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div
              className={`md:col-span-2 flex flex-col justify-between min-w-0 ${
                selectedFriendId ? 'flex' : 'hidden md:flex'
              }`}
            >
              {selectedPartner && (
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedFriendId('')}
                      className="md:hidden rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200"
                    >
                      ← Back
                    </button>
                    <PublicAuthorBadge
                      authorName={getDisplayName(selectedPartner)}
                      avatarUrl={selectedPartner.avatar_url}
                      subtitle={`${formatLastSeen(
                        selectedPartner.last_seen || selectedPartner.updated_at
                      )}${
                        lastThreadMessage
                          ? ` • Last msg: ${
                              lastThreadMessage.text ||
                              (lastThreadMessage.image ? 'Photo' : '')
                            }`
                          : ''
                      }`}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 overflow-y-auto max-h-[360px] pr-1 flex-1">
                {!selectedFriendId ? (
                  <div className="text-sm text-slate-400">Select a member to chat.</div>
                ) : (
                  threadMessages.map((m) => {
                    const mine = m.sender_id === sessionUser.id;
                    const statusLabel = mine
                      ? m.is_read
                        ? 'Read ✓✓'
                        : selectedPartner?.last_seen
                        ? 'Delivered ✓✓'
                        : 'Sent ✓'
                      : '';

                    return (
                      <div
                        key={m.id}
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm space-y-1 ${
                          mine
                            ? 'ml-auto bg-amber-400 text-slate-950 font-medium'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {m.image && (
                          <img
                            src={m.image}
                            alt="Attachment"
                            className="rounded-xl max-h-56 w-full object-cover"
                          />
                        )}
                        {m.text && <div className="break-words">{m.text}</div>}
                        <div
                          className={`text-[10px] flex items-center justify-end gap-1.5 ${
                            mine ? 'text-slate-900/80' : 'text-slate-400'
                          }`}
                        >
                          {m.created_at && (
                            <span>
                              {new Date(m.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                          {mine && <span>{statusLabel}</span>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {selectedFriendId && (
                <form
                  onSubmit={handleSendMessage}
                  className="flex flex-wrap gap-2 pt-3 mt-3 border-t border-slate-800"
                >
                  <input
                    ref={messageFileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => setMessageImageFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => messageFileRef.current?.click()}
                    className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    {messageImageFile ? 'Photo Ready' : 'Photo'}
                  </button>
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 min-w-[140px] rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={sendingMessage}
                    className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-2 text-sm disabled:opacity-50"
                  >
                    {sendingMessage ? 'Sending...' : 'Send'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {activeTab === 'friends' && (
          <div className="space-y-3">
            {allProfiles.map((person) => {
              const relation = friendships.find(
                (f) =>
                  (f.user_id === sessionUser.id && f.friend_id === person.id) ||
                  (f.friend_id === sessionUser.id && f.user_id === person.id)
              );
              const isAccepted = relation?.status === 'accepted';
              const incomingPending =
                relation?.status === 'pending' && relation?.friend_id === sessionUser.id;
              const outgoingPending =
                relation?.status === 'pending' && relation?.user_id === sessionUser.id;

              return (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5"
                >
                  <PublicAuthorBadge
                    authorName={getDisplayName(person)}
                    avatarUrl={person.avatar_url}
                    subtitle={formatLastSeen(person.last_seen || person.updated_at)}
                  />
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openChatWith(person.id)}
                      className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                    >
                      Message
                    </button>

                    {incomingPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAcceptFriendRequest(relation)}
                          className="rounded-xl bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs hover:bg-emerald-300"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineFriendRequest(relation)}
                          className="rounded-xl bg-rose-500 text-white font-semibold px-3 py-1.5 text-xs hover:bg-rose-400"
                        >
                          Decline
                        </button>
                      </>
                    ) : isAccepted ? (
                      <span className="rounded-xl bg-slate-800 text-amber-400 font-semibold px-3 py-1.5 text-xs">
                        Friends
                      </span>
                    ) : outgoingPending ? (
                      <span className="rounded-xl bg-slate-800 text-slate-400 px-3 py-1.5 text-xs">
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendFriendRequest(person.id)}
                        className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 text-xs hover:bg-amber-300"
                      >
                        Add Friend
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
              <PublicAuthorBadge
                authorName={myDisplayName}
                avatarUrl={myProfile?.avatar_url}
                verified={Boolean(myProfile?.is_verified)}
                subtitle={myProfile?.username ? `@${myProfile.username}` : 'Member'}
              />
              {myProfile?.bio && <p className="text-sm text-slate-300 pt-2">{myProfile.bio}</p>}
            </div>

            <div className="space-y-3">
              {posts
                .filter((p) => p.user_id === sessionUser.id)
                .map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2"
                  >
                    {p.content && <p className="text-sm text-slate-100">{p.content}</p>}
                    {p.image_url &&
                      (isVideoUrl(p.image_url, p) ? (
                        <video
                          src={p.image_url}
                          controls
                          playsInline
                          preload="metadata"
                          className="w-full rounded-xl max-h-96 object-cover bg-black"
                        />
                      ) : (
                        <img
                          src={p.image_url}
                          alt={myDisplayName}
                          className="w-full rounded-xl max-h-96 object-cover"
                        />
                      ))}
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <PrivateAccountSettings
            sessionUser={sessionUser}
            profile={myProfile}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {commentTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Comments</div>
              <button
                type="button"
                onClick={() => setCommentTarget(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-950 p-2.5 text-xs">
                  <div className="font-semibold text-amber-400">
                    {getDisplayName(c, profilesById[c.user_id])}
                  </div>
                  <div className="text-slate-200 mt-0.5">{c.content}</div>
                </div>
              ))}
            </div>
            <form onSubmit={submitComment} className="flex gap-2">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-3.5 py-2 text-sm"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import {
  FiHome,
  FiMessageSquare,
  FiVideo,
  FiUsers,
  FiUser,
  FiHeart,
  FiSend,
  FiImage,
  FiLogOut,
  FiCheckCircle,
  FiSearch,
  FiEdit3,
  FiX,
  FiCamera,
  FiSave,
  FiBell,
  FiUserPlus,
  FiMessageCircle,
  FiDownload,
  FiMic,
  FiSquare,
  FiPlus,
  FiGift,
  FiShare2,
  FiCreditCard,
  FiCheck,
  FiCopy,
  FiTrash2,
  FiVolume2,
  FiVolumeX,
  FiCornerDownRight,
  FiArrowLeft
} from 'react-icons/fi';

const CLOUDINARY_CLOUD_NAME = 'xis4bzwm';
const CLOUDINARY_UPLOAD_PRESET = 'lcf_hub_unsigned';

export default function App() {
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);

  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-refresh on new deployment
  useEffect(() => {
    const checkVersion = async () => {
      try {
        const res = await fetch('/index.html?t=' + Date.now(), { cache: 'no-store' });
        const htmlText = await res.text();
        const match = htmlText.match(/<title>(.*?)<\/title>/);
        const currentVersionTag = match ? match[1] : null;

        const storedVersion = localStorage.getItem('lcf_app_version');
        if (storedVersion && currentVersionTag && storedVersion !== currentVersionTag) {
          localStorage.setItem('lcf_app_version', currentVersionTag);
          window.location.reload();
        } else if (currentVersionTag && !storedVersion) {
          localStorage.setItem('lcf_app_version', currentVersionTag);
        }
      } catch {
        // Ignore network check errors
      }
    };

    const interval = setInterval(checkVersion, 60000);
    return () => clearInterval(interval);
  }, []);

  // Auth & Referral State
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  useEffect(() => {
    const getParam = (param) => {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has(param)) return urlParams.get(param);
      const hash = window.location.hash;
      if (hash.includes('?')) {
        const hashParams = new URLSearchParams(hash.substring(hash.indexOf('?')));
        if (hashParams.has(param)) return hashParams.get(param);
      }
      return null;
    };

    const refCode = getParam('ref');
    if (refCode) {
      setReferredBy(refCode);
      setAuthMode('signup');
      localStorage.setItem('lcf_referred_by', refCode);
    } else {
      const savedRef = localStorage.getItem('lcf_referred_by');
      if (savedRef) setReferredBy(savedRef);
    }
  }, []);

  // PWA Install Prompt State
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [showInstallModal, setShowInstallModal] = useState(false);

  // User Profile & Points Economy State
  const [currentUser, setCurrentUser] = useState(null);
  const [viewingUserProfile, setViewingUserProfile] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [lcfPoints, setLcfPoints] = useState(0);
  const [lastClaimDate, setLastClaimDate] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmountPoints, setWithdrawAmountPoints] = useState(2000);
  const [payoutDetails, setPayoutDetails] = useState('');

  // Directory & Friends
  const [dbUsers, setDbUsers] = useState([]);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequestMap, setSentRequestMap] = useState({});
  const [friendCount, setFriendCount] = useState(0);

  // Posts & Comments
  const [posts, setPosts] = useState([]);
  const [newPostText, setNewPostText] = useState('');
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [openCommentsPostId, setOpenCommentsPostId] = useState(null);
  const [postCommentsMap, setPostCommentsMap] = useState({});
  const [commentInputMap, setCommentInputMap] = useState({});
  const [replyInputMap, setReplyInputMap] = useState({});
  const [activeReplyCommentId, setActiveReplyCommentId] = useState(null);
  const [likedPostsMap, setLikedPostsMap] = useState({});

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Reels
  const [reels, setReels] = useState([]);
  const [likedReelsMap, setLikedReelsMap] = useState({});
  const [mutedReelsMap, setMutedReelsMap] = useState({});
  const [activeReelId, setActiveReelId] = useState(null);
  const [openReelCommentsId, setOpenReelCommentsId] = useState(null);
  const [reelCommentsMap, setReelCommentsMap] = useState({});
  const [reelCommentInput, setReelCommentInput] = useState('');
  const [reelReplyInput, setReelReplyInput] = useState('');
  const [activeReelReplyId, setActiveReelReplyId] = useState(null);

  const [isCreatingReel, setIsCreatingReel] = useState(false);
  const [newReelTitle, setNewReelTitle] = useState('');
  const [newReelMediaUrl, setNewReelMediaUrl] = useState('');
  const [isReelVideoType, setIsReelVideoType] = useState(false);

  // Messaging & Voice
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatPhotoUrl, setChatPhotoUrl] = useState('');
  const [unreadCounts, setUnreadCounts] = useState({});
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const messagesEndRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [audioBlobUrl, setAudioBlobUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    const diffMinutes = Math.floor((new Date() - new Date(dateString)) / 60000);
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  // Direct Cloudinary Upload (no Base64 in Supabase)
  const uploadToCloudinary = async (file) => {
    const isVideo = file.type.startsWith('video/');
    const maxBytes = isVideo ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error(`File too large. Max size is ${isVideo ? '25MB' : '10MB'}.`);
    }

    const resourceType = isVideo ? 'video' : 'image';
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`,
      { method: 'POST', body: formData }
    );

    if (!res.ok) {
      throw new Error('Cloudinary upload failed. Check preset and file type.');
    }

    const data = await res.json();
    return {
      url: data.secure_url.replace('/upload/', '/upload/f_auto,q_auto/'),
      isVideo,
    };
  };

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }) => {
        setSession(currentSession);
        if (currentSession) {
          fetchUserProfile(currentSession.user);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        fetchUserProfile(nextSession.user);
      }
    });

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    if (!session) return;

    const updatePresence = async () => {
      try {
        await supabase
          .from('profiles')
          .update({ last_seen: new Date().toISOString() })
          .eq('id', session.user.id);
      } catch {
        // Ignore presence errors
      }
    };

    updatePresence();
    const interval = setInterval(updatePresence, 30000);
    return () => clearInterval(interval);
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchAllRegisteredUsers();
      fetchPosts();
      fetchReels();
      fetchFriendRequests();
      fetchUnreadMessageCounts();
      fetchUserLikes();
    }
  }, [session]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const fetchUserLikes = async () => {
    if (!session) return;
    try {
      const { data: rLikes } = await supabase
        .from('reel_likes')
        .select('reel_id')
        .eq('user_id', session.user.id);

      if (rLikes) {
        const rMap = {};
        rLikes.forEach((l) => {
          rMap[l.reel_id] = true;
        });
        setLikedReelsMap(rMap);
      }

      const { data: pLikes } = await supabase
        .from('post_likes')
        .select('post_id')
        .eq('user_id', session.user.id);

      if (pLikes) {
        const pMap = {};
        pLikes.forEach((l) => {
          pMap[l.post_id] = true;
        });
        setLikedPostsMap(pMap);
      }
    } catch {
      // Ignore likes errors
    }
  };

  const fetchUnreadMessageCounts = async () => {
    if (!session) return;
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('sender_id')
        .eq('recipient_id', session.user.id)
        .limit(200);

      if (!error && data) {
        const counts = {};
        data.forEach((m) => {
          if (!selectedChatUser || selectedChatUser.id !== m.sender_id) {
            counts[m.sender_id] = (counts[m.sender_id] || 0) + 1;
          }
        });
        setUnreadCounts(counts);
      }
    } catch {
      // Ignore unread errors
    }
  };

  const handleInstallClick = async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      if (outcome === 'accepted') setInstallPromptEvent(null);
    } else {
      setShowInstallModal(true);
    }
  };

  const fetchUserProfile = async (user) => {
    const isVerifiedSpecial = user.email?.toLowerCase() === 'omoopeola1@gmail.com';
    try {
      let { data, error } = await supabase
        .from('profiles')
        .select(
          'id, email, username, full_name, bio, avatar_url, cover_url, verified, lcf_points, last_claim_date, last_seen'
        )
        .eq('id', user.id)
        .single();

      if (error || !data) {
        data = {
          id: user.id,
          email: user.email,
          username: user.user_metadata?.username || user.email.split('@')[0],
          full_name:
            user.user_metadata?.full_name ||
            (isVerifiedSpecial ? 'Omoopeola' : 'lekkxygold'),
          bio: isVerifiedSpecial
            ? 'Verified Official LCF Pioneer Account.'
            : 'Am lekkxygold and needed more friends here',
          avatar_url:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
          cover_url:
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1000',
          verified: isVerifiedSpecial,
          lcf_points: 5,
          last_claim_date: new Date().toISOString(),
          last_seen: new Date().toISOString(),
        };
        await supabase.from('profiles').upsert([data]);
      }

      setCurrentUser(data);
      setLcfPoints(data.lcf_points || 0);
      setLastClaimDate(data.last_claim_date || null);
      setEditName(data.full_name || '');
      setEditBio(data.bio || '');
    } catch {
      // Ignore profile errors
    }
  };

  const fetchReels = async () => {
    try {
      const { data, error } = await supabase
        .from('reels')
        .select('id, user_id, user, title, url, isvideo, likes, views, created_at')
        .order('created_at', { ascending: false })
        .range(0, 9);

      if (data && !error) {
        setReels(data);
        if (data.length > 0 && !activeReelId) {
          setActiveReelId(data[0].id);
        }
        data.forEach((r) => fetchCommentsForReel(r.id));
      }
    } catch {
      // Ignore reels errors
    }
  };

  const fetchCommentsForReel = async (reelId) => {
    try {
      const { data } = await supabase
        .from('reel_comments')
        .select('id, reel_id, parent_id, user_id, user_name, avatar, comment, created_at')
        .eq('reel_id', reelId)
        .order('created_at', { ascending: true });
      if (data) {
        setReelCommentsMap((prev) => ({ ...prev, [reelId]: data }));
      }
    } catch {
      // Ignore reel comments errors
    }
  };

  const handleToggleReelLike = async (reel) => {
    if (!session) return;
    const isLiked = likedReelsMap[reel.id];
    const currentLikes = Number(reel.likes) || 0;
    const newLikesCount = isLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1;

    setLikedReelsMap((prev) => ({ ...prev, [reel.id]: !isLiked }));
    setReels((prev) =>
      prev.map((r) => (r.id === reel.id ? { ...r, likes: newLikesCount } : r))
    );

    try {
      if (isLiked) {
        await supabase
          .from('reel_likes')
          .delete()
          .eq('reel_id', reel.id)
          .eq('user_id', session.user.id);
      } else {
        await supabase
          .from('reel_likes')
          .insert([{ reel_id: reel.id, user_id: session.user.id }]);
      }
      await supabase.from('reels').update({ likes: newLikesCount }).eq('id', reel.id);
    } catch {
      // Ignore like sync errors
    }
  };

  const handleToggleReelSound = (reelId) => {
    setMutedReelsMap((prev) => ({ ...prev, [reelId]: !prev[reelId] }));
  };

  const handleAddReelComment = async (reelId, parentId = null) => {
    const textToPost = parentId ? reelReplyInput : reelCommentInput;
    if (!textToPost || !textToPost.trim()) return;

    const newCommentObj = {
      reel_id: reelId,
      parent_id: parentId,
      user_id: session.user.id,
      user_name: currentUser?.full_name || 'You',
      avatar: currentUser?.avatar_url,
      comment: textToPost.trim(),
    };

    if (parentId) {
      setReelReplyInput('');
      setActiveReelReplyId(null);
    } else {
      setReelCommentInput('');
    }

    try {
      const { data, error } = await supabase
        .from('reel_comments')
        .insert([newCommentObj])
        .select()
        .single();
      if (error) throw error;
      if (data) {
        setReelCommentsMap((prev) => ({
          ...prev,
          [reelId]: [...(prev[reelId] || []), data],
        }));
      }
    } catch {
      // Ignore comment error
    }
  };

  const handlePublishReel = async () => {
    if (!newReelMediaUrl) {
      alert('Please upload a video or photo first.');
      return;
    }

    const newReelObj = {
      user_id: session.user.id,
      user: currentUser?.username || 'user',
      title: newReelTitle || 'My Reel',
      url: newReelMediaUrl,
      isvideo: isReelVideoType,
      likes: 0,
      views: '1 view',
    };

    try {
      const { data, error } = await supabase
        .from('reels')
        .insert([newReelObj])
        .select()
        .single();
      if (error) throw error;

      if (data) {
        setReels((prev) => [data, ...prev]);
        setActiveReelId(data.id);
      }

      setIsCreatingReel(false);
      setNewReelTitle('');
      setNewReelMediaUrl('');
      alert('Reel published successfully!');
    } catch (err) {
      alert('Failed to publish reel: ' + err.message);
    }
  };

  const handleDeleteReel = async (reelId) => {
    if (!window.confirm('Are you sure you want to delete this reel?')) return;
    try {
      const { error } = await supabase.from('reels').delete().eq('id', reelId);
      if (error) throw error;
      setReels((prev) => prev.filter((r) => r.id !== reelId));
      alert('Reel deleted successfully.');
    } catch (err) {
      alert('Failed to delete reel: ' + err.message);
    }
  };

  const handleClaimDailyBonus = async () => {
    if (!session || !currentUser) return;
    const now = new Date();

    if (lastClaimDate) {
      const lastClaim = new Date(lastClaimDate);
      const isSameDay =
        now.getFullYear() === lastClaim.getFullYear() &&
        now.getMonth() === lastClaim.getMonth() &&
        now.getDate() === lastClaim.getDate();

      if (isSameDay) {
        alert(
          'You have already claimed your +5 LCF points today! The daily reward resets automatically at 12:00 AM midnight.'
        );
        return;
      }
    }

    const updatedPoints = lcfPoints + 5;
    const todayIso = now.toISOString();

    setLcfPoints(updatedPoints);
    setLastClaimDate(todayIso);

    try {
      await supabase
        .from('profiles')
        .update({ lcf_points: updatedPoints, last_claim_date: todayIso })
        .eq('id', session.user.id);
      alert('Daily Bonus Claimed! You earned +5 LCF Points for today.');
    } catch {
      // Ignore claim error
    }
  };

  const handleCopyReferralLink = () => {
    const inviteLink = `${window.location.origin}/?ref=${currentUser?.username || 'user'}`;
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
    alert(
      `Invite link copied to clipboard!\nShare this link to earn +80 LCF Points for every friend who signs up.`
    );
  };

  const handleSharePost = (post) => {
    if (navigator.share) {
      navigator
        .share({
          title: 'LCF Post',
          text: post.content || 'Check out this content on LCF Social Hub',
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(post.content || window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const handleRequestWithdrawal = (e) => {
    e.preventDefault();
    if (withdrawAmountPoints < 2000) {
      alert('Minimum withdrawal is 2,000 LCF Points (₦1,000 Naira).');
      return;
    }
    if (withdrawAmountPoints > lcfPoints) {
      alert('Insufficient LCF Points balance.');
      return;
    }
    const nairaValue = (withdrawAmountPoints / 2000) * 1000;
    alert(
      `Withdrawal request of ${withdrawAmountPoints} LCF Points (₦${nairaValue.toLocaleString()} Naira) submitted to ${payoutDetails}! Processing timeframe: 24h.`
    );
    setShowWithdrawModal(false);
  };

  const fetchAllRegisteredUsers = async (query = '') => {
    try {
      let req = supabase
        .from('profiles')
        .select('id, username, full_name, bio, avatar_url, verified, last_seen');
      if (query && query.trim().length > 0) {
        req = req.or(
          `username.ilike.%${query}%,full_name.ilike.%${query}%,email.ilike.%${query}%`
        );
      }
      const { data, error } = await req.limit(50);
      if (!error && data) setDbUsers(data);
    } catch {
      // Ignore directory error
    }
  };

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, author_name, author_avatar, content, image_url, likes, created_at')
        .order('created_at', { ascending: false })
        .range(0, 9);
      if (!error && data) {
        setPosts(data);
        data.forEach((p) => fetchCommentsForPost(p.id));
      }
    } catch {
      // Ignore posts error
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!session || (!newPostText.trim() && !newPostImageUrl)) return;

    try {
      const { data, error } = await supabase
        .from('posts')
        .insert([
          {
            user_id: session.user.id,
            author_name: currentUser?.full_name || 'LCF Member',
            author_avatar: currentUser?.avatar_url,
            content: newPostText.trim(),
            image_url: newPostImageUrl || null,
            likes: 0,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      setPosts((prev) => [data, ...prev]);
      setNewPostText('');
      setNewPostImageUrl('');
    } catch (err) {
      alert('Failed to publish post: ' + err.message);
    }
  };

  const fetchCommentsForPost = async (postId) => {
    try {
      const { data } = await supabase
        .from('post_comments')
        .select('id, post_id, parent_id, user_id, user_name, avatar, comment, created_at')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });
      if (data) {
        setPostCommentsMap((prev) => ({ ...prev, [postId]: data }));
      }
    } catch {
      // Ignore comments error
    }
  };

  const handleToggleLike = async (post) => {
    if (!session) return;
    const isCurrentlyLiked = likedPostsMap[post.id];
    const currentLikes = Number(post.likes) || 0;
    const updatedLikes = isCurrentlyLiked ? Math.max(0, currentLikes - 1) : currentLikes + 1;

    setLikedPostsMap((prev) => ({ ...prev, [post.id]: !isCurrentlyLiked }));
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, likes: updatedLikes } : p))
    );

    try {
      if (isCurrentlyLiked) {
        await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', session.user.id);
      } else {
        await supabase
          .from('post_likes')
          .insert([{ post_id: post.id, user_id: session.user.id }]);
      }
      await supabase.from('posts').update({ likes: updatedLikes }).eq('id', post.id);
    } catch {
      // Ignore like sync error
    }
  };

  const handleAddComment = async (postId, parentId = null) => {
    const textToPost = parentId ? replyInputMap[parentId] : commentInputMap[postId];
    if (!textToPost || !textToPost.trim()) return;

    const newCommentObj = {
      post_id: postId,
      parent_id: parentId,
      user_id: session.user.id,
      user_name: currentUser?.full_name || 'You',
      avatar: currentUser?.avatar_url,
      comment: textToPost.trim(),
    };

    if (parentId) {
      setReplyInputMap((prev) => ({ ...prev, [parentId]: '' }));
      setActiveReplyCommentId(null);
    } else {
      setCommentInputMap((prev) => ({ ...prev, [postId]: '' }));
    }

    try {
      const { data, error } = await supabase
        .from('post_comments')
        .insert([newCommentObj])
        .select()
        .single();
      if (error) throw error;
      if (data) {
        setPostCommentsMap((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), data],
        }));
      }
    } catch {
      // Ignore comment error
    }
  };

  const handleViewCreatorProfile = async (userId, usernameVal) => {
    if (userId === session.user.id) {
      setActiveTab('profile');
      setViewingUserProfile(null);
      return;
    }

    const found = dbUsers.find((u) => u.id === userId || u.username === usernameVal);
    if (found) {
      setViewingUserProfile(found);
    } else {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('id, username, full_name, bio, avatar_url, verified, last_seen')
          .eq('id', userId)
          .single();
        if (data) setViewingUserProfile(data);
      } catch {
        // Ignore profile error
      }
    }
  };

  const fetchFriendRequests = async () => {
    if (!session) return;
    try {
      const { data: incoming } = await supabase
        .from('friend_requests')
        .select('id, sender_id, recipient_id, status, sender:sender_id(*)')
        .eq('recipient_id', session.user.id)
        .eq('status', 'pending');

      if (incoming) setIncomingRequests(incoming);

      const { data: sent } = await supabase
        .from('friend_requests')
        .select('id, sender_id, recipient_id, status')
        .or(`sender_id.eq.${session.user.id},recipient_id.eq.${session.user.id}`)
        .eq('status', 'accepted');

      if (sent) setFriendCount(sent.length);

      const { data: allUserRequests } = await supabase
        .from('friend_requests')
        .select('sender_id, recipient_id, status')
        .or(`sender_id.eq.${session.user.id},recipient_id.eq.${session.user.id}`);

      if (allUserRequests) {
        const map = {};
        allUserRequests.forEach((r) => {
          const otherId = r.sender_id === session.user.id ? r.recipient_id : r.sender_id;
          if (r.status === 'accepted') {
            map[otherId] = 'accepted';
          } else if (r.sender_id === session.user.id) {
            map[otherId] = r.status;
          }
        });
        setSentRequestMap(map);
      }
    } catch {
      // Ignore friend request error
    }
  };

  const handleSendFriendRequest = async (targetUser) => {
    if (!session) return;
    if (targetUser.id === session.user.id) {
      alert('You cannot send a friend request to yourself.');
      return;
    }
    try {
      await supabase.from('friend_requests').insert([
        {
          sender_id: session.user.id,
          recipient_id: targetUser.id,
          status: 'pending',
        },
      ]);
      setSentRequestMap((prev) => ({ ...prev, [targetUser.id]: 'pending' }));
      alert(`Friend request sent to ${targetUser.full_name}!`);
    } catch {
      // Ignore error
    }
  };

  const handleRespondFriendRequest = async (requestId, newStatus) => {
    try {
      await supabase
        .from('friend_requests')
        .update({ status: newStatus })
        .eq('id', requestId);

      setIncomingRequests((prev) => prev.filter((req) => req.id !== requestId));
      fetchFriendRequests();
      alert(`Friend request ${newStatus}!`);
    } catch {
      // Ignore error
    }
  };

  // Global realtime notifications
  useEffect(() => {
    if (!session) return;

    const channel = supabase
      .channel('public:global_chat_stream')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `recipient_id=eq.${session.user.id}`,
        },
        (payload) => {
          const msg = payload.new;
          if (!selectedChatUser || selectedChatUser.id !== msg.sender_id) {
            setUnreadCounts((prev) => ({
              ...prev,
              [msg.sender_id]: (prev[msg.sender_id] || 0) + 1,
            }));
          }
          const sender = dbUsers.find((u) => u.id === msg.sender_id) || { full_name: 'Someone' };
          setNotifications((prev) => [
            {
              id: Date.now(),
              text: `New message from ${sender.full_name || 'Someone'}`,
              time: 'Just now',
              type: 'message',
            },
            ...prev,
          ]);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'friend_requests' },
        (payload) => {
          if (payload.new.recipient_id === session.user.id) {
            fetchFriendRequests();
            setNotifications((prev) => [
              {
                id: Date.now(),
                text: 'You received a new friend request!',
                time: 'Just now',
                type: 'friend',
              },
              ...prev,
            ]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, dbUsers, selectedChatUser]);

  // Direct chat realtime room
  useEffect(() => {
    if (!session || !selectedChatUser) return;

    setUnreadCounts((prev) => ({ ...prev, [selectedChatUser.id]: 0 }));

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, recipient_id, text, image_url, audio_url, created_at')
        .or(
          `and(sender_id.eq.${session.user.id},recipient_id.eq.${selectedChatUser.id}),and(sender_id.eq.${selectedChatUser.id},recipient_id.eq.${session.user.id})`
        )
        .order('created_at', { ascending: true })
        .limit(50);

      if (!error && data) setMessages(data);
    };

    fetchMessages();

    const chatChannel = supabase
      .channel(`chat_room_${session.user.id}_${selectedChatUser.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new;
          if (
            (msg.sender_id === session.user.id && msg.recipient_id === selectedChatUser.id) ||
            (msg.sender_id === selectedChatUser.id && msg.recipient_id === session.user.id)
          ) {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'messages' },
        (payload) => {
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chatChannel);
    };
  }, [session, selectedChatUser]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!session || !selectedChatUser) return;
    if (!newMessage.trim() && !chatPhotoUrl && !audioBlobUrl) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([
          {
            sender_id: session.user.id,
            recipient_id: selectedChatUser.id,
            text: newMessage.trim() || null,
            image_url: chatPhotoUrl || null,
            audio_url: audioBlobUrl || null,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      setNewMessage('');
      setChatPhotoUrl('');
      setAudioBlobUrl(null);
    } catch (err) {
      alert('Failed to send message: ' + err.message);
    }
  };

  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      await supabase.from('messages').delete().eq('id', msgId);
    } catch {
      alert('Failed to delete message.');
    }
  };

  // Voice Note Recording -> Cloudinary
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
        setUploadingMedia(true);
        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
          const res = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`,
            { method: 'POST', body: formData }
          );
          const data = await res.json();
          if (data.secure_url) setAudioBlobUrl(data.secure_url);
        } catch {
          alert('Voice upload failed.');
        } finally {
          setUploadingMedia(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      alert('Microphone permission denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setLoading(true);

    try {
      if (authMode === 'signup') {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username, full_name: fullName } },
        });
        if (error) throw error;

        if (data?.user) {
          const isVerifiedSpecial = email.toLowerCase() === 'omoopeola1@gmail.com';
          await supabase.from('profiles').upsert([
            {
              id: data.user.id,
              email,
              username,
              full_name: fullName,
              bio: isVerifiedSpecial ? 'Verified Official LCF Pioneer Account.' : 'LCF Member',
              avatar_url:
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
              cover_url:
                'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1000',
              verified: isVerifiedSpecial,
              lcf_points: 5,
              last_claim_date: new Date().toISOString(),
              last_seen: new Date().toISOString(),
            },
          ]);

          const activeRefCode = referredBy || localStorage.getItem('lcf_referred_by');
          if (activeRefCode) {
            const { error: rpcError } = await supabase.rpc('credit_referral_points', {
              inviter_code: activeRefCode,
            });
            if (!rpcError) localStorage.removeItem('lcf_referred_by');
          }
        }

        setAuthSuccess('Registration successful! You can now sign in.');
        setAuthMode('login');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setCurrentUser(null);
  };

  // Unified Cloudinary file handler for posts, reels, chat photos, avatar, and cover
  const handleDeviceFileUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    try {
      const { url, isVideo } = await uploadToCloudinary(file);

      if (field === 'newPostImageBase64') {
        setNewPostImageUrl(url);
      } else if (field === 'newReelMediaBase64') {
        setNewReelMediaUrl(url);
        setIsReelVideoType(isVideo);
      } else if (field === 'chatPhotoBase64') {
        setChatPhotoUrl(url);
      } else if (currentUser) {
        const updated = { ...currentUser, [field]: url };
        setCurrentUser(updated);
        await supabase.from('profiles').update({ [field]: url }).eq('id', currentUser.id);
        alert('Photo uploaded to Cloudinary and saved!');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSaveProfileChanges = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: editName, bio: editBio })
        .eq('id', currentUser.id);
      if (error) throw error;
      setCurrentUser((prev) => ({ ...prev, full_name: editName, bio: editBio }));
      setIsEditingProfile(false);
      alert('Profile successfully saved to Supabase database!');
    } catch (err) {
      alert('Failed to save profile: ' + err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading LCF Hub...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleAuth}
          className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <h1 className="text-2xl font-bold text-yellow-500 text-center">LCF HUB</h1>
          {authError && <p className="text-sm text-red-400">{authError}</p>}
          {authSuccess && <p className="text-sm text-emerald-400">{authSuccess}</p>}

          {authMode === 'signup' && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Referral code (optional)"
                value={referredBy}
                onChange={(e) => setReferredBy(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
          />

          <button
            type="submit"
            className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2.5 rounded-xl text-sm"
          >
            {authMode === 'login' ? 'Sign In' : 'Create Account'}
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

  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);
  const filteredUsers = dbUsers.filter((u) => {
    if (u.id === session.user.id) return false;
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.full_name?.toLowerCase().includes(q) || u.username?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-20 md:pb-8">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl font-extrabold text-yellow-500 tracking-wide">LCF HUB</span>
          {uploadingMedia && (
            <span className="text-xs text-yellow-400 animate-pulse">Uploading media...</span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleClaimDailyBonus}
            className="flex items-center gap-1 bg-yellow-500 text-black font-bold text-xs px-3 py-1.5 rounded-xl"
          >
            <FiGift /> {lcfPoints} PTS
          </button>

          <button
            onClick={() => setShowNotifications((s) => !s)}
            className="relative p-2 bg-slate-800 rounded-xl"
            title="Notifications"
          >
            <FiBell />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-[10px] px-1 rounded-full">
                {notifications.length}
              </span>
            )}
          </button>

          <button
            onClick={handleInstallClick}
            className="hidden sm:flex items-center gap-1 bg-slate-800 text-xs px-3 py-1.5 rounded-xl"
          >
            <FiDownload /> App
          </button>

          <button
            onClick={handleSignOut}
            className="p-2 bg-slate-800 hover:bg-red-900/60 rounded-xl"
            title="Sign Out"
          >
            <FiLogOut />
          </button>
        </div>
      </header>

      {/* Notifications Dropdown */}
      {showNotifications && (
        <div className="fixed right-4 top-16 z-40 w-72 bg-slate-900 border border-slate-700 rounded-2xl p-3 shadow-xl">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold">Notifications</span>
            <button onClick={() => setShowNotifications(false)}>
              <FiX />
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-400">No new alerts.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="text-xs bg-slate-950 p-2 rounded-xl">
                  <p>{n.text}</p>
                  <span className="text-[10px] text-slate-500">{n.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Viewing Another User's Profile Modal */}
      {viewingUserProfile && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">{viewingUserProfile.full_name}</h3>
              <button onClick={() => setViewingUserProfile(null)}>
                <FiX />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <img
                src={viewingUserProfile.avatar_url}
                alt={viewingUserProfile.full_name}
                className="w-16 h-16 rounded-full object-cover"
              />
              <div>
                <p className="text-sm text-slate-400">@{viewingUserProfile.username}</p>
                <p className="text-xs text-slate-300 mt-1">{viewingUserProfile.bio}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setSelectedChatUser(viewingUserProfile);
                  setViewingUserProfile(null);
                  setActiveTab('chat');
                }}
                className="flex-1 bg-yellow-500 text-black font-bold py-2 rounded-xl text-sm"
              >
                Message
              </button>
              <button
                onClick={() => handleSendFriendRequest(viewingUserProfile)}
                className="flex-1 bg-slate-800 py-2 rounded-xl text-sm"
              >
                {sentRequestMap[viewingUserProfile.id] === 'accepted'
                  ? 'Friends'
                  : sentRequestMap[viewingUserProfile.id] === 'pending'
                  ? 'Requested'
                  : 'Add Friend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-5 grid grid-cols-1 md:grid-cols-12 gap-6">
        {!isMobile && (
          <aside className="md:col-span-3 space-y-2">
            {[
              { id: 'home', label: 'Home', icon: FiHome },
              { id: 'reels', label: 'Reels', icon: FiVideo },
              { id: 'chat', label: 'Messages', icon: FiMessageSquare, badge: totalUnread },
              { id: 'friends', label: 'Friends', icon: FiUsers, badge: incomingRequests.length },
              { id: 'profile', label: 'Profile', icon: FiUser },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-yellow-500 text-black font-bold'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon /> {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>
        )}

        <section className={isMobile ? 'col-span-1' : 'md:col-span-9'}>
          {/* HOME TAB */}
          {activeTab === 'home' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreatePost}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
              >
                <textarea
                  rows={3}
                  placeholder="Share an update with LCF Hub..."
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm focus:outline-none focus:border-yellow-500"
                />
                {newPostImageUrl && (
                  <div className="relative">
                    <img
                      src={newPostImageUrl}
                      alt="Preview"
                      className="w-full max-h-60 object-cover rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setNewPostImageUrl('')}
                      className="absolute top-2 right-2 bg-black/70 p-1.5 rounded-full"
                    >
                      <FiX />
                    </button>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <label className="flex items-center gap-2 text-xs text-yellow-400 cursor-pointer">
                    <FiImage /> Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleDeviceFileUpload(e, 'newPostImageBase64')}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={uploadingMedia}
                    className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    Post
                  </button>
                </div>
              </form>

              {posts.map((post) => {
                const comments = postCommentsMap[post.id] || [];
                const isOpen = openCommentsPostId === post.id;
                return (
                  <article
                    key={post.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => handleViewCreatorProfile(post.user_id, post.author_name)}
                        className="flex items-center gap-2.5 text-left"
                      >
                        <img
                          src={
                            post.author_avatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'
                          }
                          alt={post.author_name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                        <div>
                          <p className="text-sm font-semibold">{post.author_name}</p>
                          <p className="text-[11px] text-slate-400">
                            {formatTimeAgo(post.created_at)}
                          </p>
                        </div>
                      </button>
                    </div>

                    {post.content && <p className="text-sm text-slate-200">{post.content}</p>}
                    {post.image_url && (
                      <img
                        src={post.image_url}
                        alt="Post media"
                        loading="lazy"
                        className="w-full max-h-96 object-cover rounded-xl"
                      />
                    )}

                    <div className="flex items-center gap-5 pt-2 border-t border-slate-800 text-xs text-slate-300">
                      <button
                        onClick={() => handleToggleLike(post)}
                        className={`flex items-center gap-1.5 ${
                          likedPostsMap[post.id] ? 'text-rose-500 font-bold' : ''
                        }`}
                      >
                        <FiHeart /> {post.likes || 0}
                      </button>
                      <button
                        onClick={() => setOpenCommentsPostId(isOpen ? null : post.id)}
                        className="flex items-center gap-1.5"
                      >
                        <FiMessageCircle /> {comments.length}
                      </button>
                      <button
                        onClick={() => handleSharePost(post)}
                        className="flex items-center gap-1.5"
                      >
                        <FiShare2 /> Share
                      </button>
                    </div>

                    {isOpen && (
                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        {comments.map((c) => (
                          <div key={c.id} className="bg-slate-950 rounded-xl p-2.5 text-xs">
                            <span className="font-semibold text-yellow-400">{c.user_name}: </span>
                            <span>{c.comment}</span>
                            <button
                              onClick={() =>
                                setActiveReplyCommentId(
                                  activeReplyCommentId === c.id ? null : c.id
                                )
                              }
                              className="block text-[10px] text-slate-400 mt-1"
                            >
                              Reply
                            </button>
                            {activeReplyCommentId === c.id && (
                              <div className="flex gap-2 mt-1.5">
                                <input
                                  type="text"
                                  placeholder="Write a reply..."
                                  value={replyInputMap[c.id] || ''}
                                  onChange={(e) =>
                                    setReplyInputMap((prev) => ({
                                      ...prev,
                                      [c.id]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                                />
                                <button
                                  onClick={() => handleAddComment(post.id, c.id)}
                                  className="bg-yellow-500 text-black font-bold px-2.5 rounded-lg text-xs"
                                >
                                  Send
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={commentInputMap[post.id] || ''}
                            onChange={(e) =>
                              setCommentInputMap((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs"
                          />
                          <button
                            onClick={() => handleAddComment(post.id)}
                            className="bg-yellow-500 text-black font-bold px-3 py-1.5 rounded-xl text-xs"
                          >
                            Send
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* REELS TAB */}
          {activeTab === 'reels' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold">Reels</h2>
                <button
                  onClick={() => setIsCreatingReel((v) => !v)}
                  className="flex items-center gap-1 bg-yellow-500 text-black font-bold px-3 py-1.5 rounded-xl text-xs"
                >
                  <FiPlus /> {isCreatingReel ? 'Close' : 'Create Reel'}
                </button>
              </div>

              {isCreatingReel && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <input
                    type="text"
                    placeholder="Reel caption..."
                    value={newReelTitle}
                    onChange={(e) => setNewReelTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    type="file"
                    accept="video/*,image/*"
                    onChange={(e) => handleDeviceFileUpload(e, 'newReelMediaBase64')}
                    className="text-xs text-slate-300"
                  />
                  {newReelMediaUrl && (
                    <p className="text-xs text-emerald-400">Media ready on Cloudinary.</p>
                  )}
                  <button
                    onClick={handlePublishReel}
                    disabled={uploadingMedia}
                    className="bg-yellow-500 text-black font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    Publish Reel
                  </button>
                </div>
              )}

              {reels.map((reel) => {
                const isMuted = mutedReelsMap[reel.id] ?? true;
                const rComments = reelCommentsMap[reel.id] || [];
                const showComments = openReelCommentsId === reel.id;
                return (
                  <div
                    key={reel.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold">@{reel.user} — {reel.title}</span>
                      {reel.user_id === session.user.id && (
                        <button
                          onClick={() => handleDeleteReel(reel.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <FiTrash2 />
                        </button>
                      )}
                    </div>

                    {reel.isvideo ? (
                      <div className="relative">
                        <video
                          src={reel.url}
                          controls
                          muted={isMuted}
                          playsInline
                          preload="metadata"
                          className="w-full max-h-[420px] rounded-xl bg-black object-cover"
                        />
                        <button
                          onClick={() => handleToggleReelSound(reel.id)}
                          className="absolute bottom-3 right-3 bg-black/70 p-2 rounded-full"
                        >
                          {isMuted ? <FiVolumeX /> : <FiVolume2 />}
                        </button>
                      </div>
                    ) : (
                      <img
                        src={reel.url}
                        alt={reel.title}
                        loading="lazy"
                        className="w-full max-h-[420px] rounded-xl object-cover"
                      />
                    )}

                    <div className="flex items-center gap-4 text-xs">
                      <button
                        onClick={() => handleToggleReelLike(reel)}
                        className={`flex items-center gap-1 ${
                          likedReelsMap[reel.id] ? 'text-rose-500 font-bold' : ''
                        }`}
                      >
                        <FiHeart /> {reel.likes || 0}
                      </button>
                      <button
                        onClick={() =>
                          setOpenReelCommentsId(showComments ? null : reel.id)
                        }
                        className="flex items-center gap-1"
                      >
                        <FiMessageCircle /> {rComments.length}
                      </button>
                    </div>

                    {showComments && (
                      <div className="space-y-2 pt-2 border-t border-slate-800">
                        {rComments.map((c) => (
                          <div key={c.id} className="bg-slate-950 rounded-xl p-2 text-xs">
                            <span className="font-semibold text-yellow-400">{c.user_name}: </span>
                            <span>{c.comment}</span>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Comment on reel..."
                            value={reelCommentInput}
                            onChange={(e) => setReelCommentInput(e.target.value)}
                            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs"
                          />
                          <button
                            onClick={() => handleAddReelComment(reel.id)}
                            className="bg-yellow-500 text-black font-bold px-3 py-1.5 rounded-xl text-xs"
                          >
                            Send
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* CHAT TAB */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-4 min-h-[520px]">
              <div className="sm:col-span-4 border-b sm:border-b-0 sm:border-r border-slate-800 pb-3 sm:pb-0 sm:pr-3 space-y-2">
                <h3 className="text-sm font-bold mb-2">Chats</h3>
                {filteredUsers.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedChatUser(u)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs ${
                      selectedChatUser?.id === u.id ? 'bg-yellow-500 text-black font-bold' : 'hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{u.full_name}</span>
                    {unreadCounts[u.id] > 0 && (
                      <span className="bg-red-500 text-white text-[10px] px-1.5 rounded-full">
                        {unreadCounts[u.id]}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="sm:col-span-8 flex flex-col">
                {selectedChatUser ? (
                  <>
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-800 mb-3">
                      <button
                        onClick={() => setSelectedChatUser(null)}
                        className="sm:hidden p-1"
                      >
                        <FiArrowLeft />
                      </button>
                      <span className="font-bold text-sm">{selectedChatUser.full_name}</span>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2 max-h-80 pr-1">
                      {messages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2.5 rounded-xl text-xs max-w-[80%] ${
                            m.sender_id === session.user.id
                              ? 'bg-yellow-500 text-black ml-auto'
                              : 'bg-slate-800 text-white'
                          }`}
                        >
                          {m.text && <p>{m.text}</p>}
                          {m.image_url && (
                            <img
                              src={m.image_url}
                              alt="Chat attachment"
                              className="rounded-lg max-h-40 mt-1"
                            />
                          )}
                          {m.audio_url && (
                            <audio src={m.audio_url} controls className="w-full mt-1 h-8" />
                          )}
                          {m.sender_id === session.user.id && (
                            <button
                              onClick={() => handleDeleteMessage(m.id)}
                              className="text-[10px] opacity-70 mt-1 block"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-3">
                      <label className="p-2 bg-slate-800 rounded-xl cursor-pointer">
                        <FiImage />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleDeviceFileUpload(e, 'chatPhotoBase64')}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`p-2 rounded-xl ${isRecording ? 'bg-red-600' : 'bg-slate-800'}`}
                      >
                        {isRecording ? <FiSquare /> : <FiMic />}
                      </button>
                      <input
                        type="text"
                        placeholder={
                          chatPhotoUrl
                            ? 'Photo attached...'
                            : audioBlobUrl
                            ? 'Voice note ready...'
                            : 'Type a message...'
                        }
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={uploadingMedia}
                        className="bg-yellow-500 text-black font-bold p-2.5 rounded-xl"
                      >
                        <FiSend />
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="text-sm text-slate-400 m-auto">Select a user to start chatting.</p>
                )}
              </div>
            </div>
          )}

          {/* FRIENDS TAB */}
          {activeTab === 'friends' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">
                <FiSearch className="text-slate-400" />
                <input
                  type="text"
                  placeholder="Search members..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="bg-transparent flex-1 text-sm focus:outline-none"
                />
              </div>

              {incomingRequests.length > 0 && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                  <h3 className="text-sm font-bold">Incoming Requests</h3>
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="flex justify-between items-center text-xs">
                      <span>{req.sender?.full_name || 'Member'}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRespondFriendRequest(req.id, 'accepted')}
                          className="bg-emerald-500 text-black font-bold px-3 py-1 rounded-lg"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleRespondFriendRequest(req.id, 'declined')}
                          className="bg-slate-700 px-3 py-1 rounded-lg"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredUsers.map((u) => (
                  <div
                    key={u.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between"
                  >
                    <button
                      onClick={() => setViewingUserProfile(u)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <img
                        src={u.avatar_url}
                        alt={u.full_name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold">{u.full_name}</p>
                        <p className="text-xs text-slate-400">@{u.username}</p>
                      </div>
                    </button>
                    <button
                      onClick={() => handleSendFriendRequest(u)}
                      className="bg-slate-800 hover:bg-yellow-500 hover:text-black text-xs px-3 py-1.5 rounded-xl"
                    >
                      {sentRequestMap[u.id] === 'accepted'
                        ? 'Friends'
                        : sentRequestMap[u.id] === 'pending'
                        ? 'Pending'
                        : 'Add'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROFILE TAB */}
          {activeTab === 'profile' && currentUser && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="relative h-36 bg-slate-800">
                <img
                  src={currentUser.cover_url}
                  alt="Cover"
                  className="w-full h-full object-cover"
                />
                <label className="absolute bottom-3 right-3 bg-black/70 p-2 rounded-xl cursor-pointer text-xs flex items-center gap-1">
                  <FiCamera /> Cover
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleDeviceFileUpload(e, 'cover_url')}
                  />
                </label>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-end justify-between -mt-14">
                  <label className="relative cursor-pointer">
                    <img
                      src={currentUser.avatar_url}
                      alt={currentUser.full_name}
                      className="w-20 h-20 rounded-full border-4 border-slate-900 object-cover"
                    />
                    <span className="absolute bottom-0 right-0 bg-yellow-500 text-black p-1 rounded-full">
                      <FiCamera size={12} />
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleDeviceFileUpload(e, 'avatar_url')}
                    />
                  </label>
                  <button
                    onClick={() => setIsEditingProfile((v) => !v)}
                    className="bg-slate-800 text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                  >
                    <FiEdit3 /> Edit
                  </button>
                </div>

                {isEditingProfile ? (
                  <form onSubmit={handleSaveProfileChanges} className="space-y-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={2}
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="bg-yellow-500 text-black font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1"
                    >
                      <FiSave /> {savingProfile ? 'Saving...' : 'Save Profile'}
                    </button>
                  </form>
                ) : (
                  <div>
                    <h2 className="text-lg font-bold flex items-center gap-1.5">
                      {currentUser.full_name}
                      {currentUser.verified && <FiCheckCircle className="text-yellow-400" />}
                    </h2>
                    <p className="text-xs text-slate-400">@{currentUser.username}</p>
                    <p className="text-sm text-slate-300 mt-2">{currentUser.bio}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-slate-950 p-3 rounded-xl">
                    <p className="text-lg font-extrabold text-yellow-400">{lcfPoints}</p>
                    <p className="text-xs text-slate-400">LCF Points</p>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl">
                    <p className="text-lg font-extrabold">{friendCount}</p>
                    <p className="text-xs text-slate-400">Friends</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleCopyReferralLink}
                    className="flex-1 bg-slate-800 py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    {copiedLink ? <FiCheck /> : <FiCopy />} Invite Link
                  </button>
                  <button
                    onClick={() => setShowWithdrawModal(true)}
                    className="flex-1 bg-yellow-500 text-black font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <FiCreditCard /> Withdraw
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Withdraw Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleRequestWithdrawal}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Withdraw Points</h3>
              <button type="button" onClick={() => setShowWithdrawModal(false)}>
                <FiX />
              </button>
            </div>
            <input
              type="number"
              min={2000}
              step={100}
              value={withdrawAmountPoints}
              onChange={(e) => setWithdrawAmountPoints(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Bank / OPay account details"
              value={payoutDetails}
              onChange={(e) => setPayoutDetails(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full bg-yellow-500 text-black font-bold py-2 rounded-xl text-sm"
            >
              Submit Request
            </button>
          </form>
        </div>
      )}

      {/* Install Modal */}
      {showInstallModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold">Install LCF Hub</h3>
              <button onClick={() => setShowInstallModal(false)}>
                <FiX />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Open your browser menu and select <strong>Add to Home Screen</strong> or{' '}
              <strong>Install App</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      {isMobile && (
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-slate-900 border-t border-slate-800 flex justify-around py-2">
          {[
            { id: 'home', icon: FiHome },
            { id: 'reels', icon: FiVideo },
            { id: 'chat', icon: FiMessageSquare, badge: totalUnread },
            { id: 'friends', icon: FiUsers, badge: incomingRequests.length },
            { id: 'profile', icon: FiUser },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative p-2.5 rounded-xl ${
                  activeTab === item.id ? 'text-yellow-400' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                {item.badge > 0 && (
                  <span className="absolute top-1 right-1 bg-red-500 text-white text-[9px] px-1 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

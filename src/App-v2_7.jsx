import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import LegalModal from './legal';

import { Home, Clapperboard, UsersRound, MessageCircle, Wallet, Bell, UserRound, Settings, ShieldCheck, UserPlus, Search, MoreVertical, Download } from 'lucide-react';


// ── LCF Hub Global UI Feedback System (Toasts & Custom Modals) ──────────────
const LCFUIContext = createContext(null);

const useLCFUI = () => {
  const ctx = useContext(LCFUIContext);
  if (!ctx) {
    return {
      showToast: () => {},
      showModal: () => {},
      closeModal: () => {},
    };
  }
  return ctx;
};

const TOAST_STYLES = {
  success: {
    border: 'border-[#D4AF37]/80',
    icon: '✓',
    iconBg: 'bg-[#D4AF37]/20 text-[#F5C518]',
    label: 'Success',
  },
  error: {
    border: 'border-rose-500/80',
    icon: '!',
    iconBg: 'bg-rose-500/20 text-rose-300',
    label: 'Error',
  },
  warning: {
    border: 'border-amber-400/80',
    icon: '⚠',
    iconBg: 'bg-amber-400/20 text-amber-300',
    label: 'Notice',
  },
  info: {
    border: 'border-[#D4AF37]/60',
    icon: 'i',
    iconBg: 'bg-[#D4AF37]/15 text-[#F5C518]',
    label: 'Info',
  },
};

const LCFUIProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 2800) => {
      const id = createId('toast');
      const text = String(message ?? '').trim();
      if (!text) return id;
      setToasts((prev) => [...prev.slice(-3), { id, message: text, type }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
      return id;
    },
    [dismissToast]
  );

  const closeModal = useCallback(() => {
    setModal(null);
  }, []);

  const showModal = useCallback((options) => {
    if (typeof options === 'string') {
      setModal({
        title: 'LCF Hub',
        message: options,
        type: 'info',
        confirmText: 'OK',
        cancelText: null,
        onConfirm: null,
      });
      return;
    }
    setModal({
      title: options?.title || 'LCF Hub',
      message: String(options?.message ?? ''),
      type: options?.type || 'info',
      confirmText: options?.confirmText || 'OK',
      cancelText: options?.cancelText ?? null,
      onConfirm: typeof options?.onConfirm === 'function' ? options.onConfirm : null,
      onCancel: typeof options?.onCancel === 'function' ? options.onCancel : null,
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modal) {
          modal.onCancel?.();
          closeModal();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, closeModal]);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const contextValue = useMemo(
    () => ({ showToast, showModal, closeModal }),
    [showToast, showModal, closeModal]
  );

  return (
    <LCFUIContext.Provider value={contextValue}>
      {children}

      {/* Floating Auto-Closing Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="fixed top-4 inset-x-0 z-[120] flex flex-col items-center gap-2 px-3 pointer-events-none"
        >
          {toasts.map((t) => {
            const style = TOAST_STYLES[t.type] || TOAST_STYLES.info;
            return (
              <div
                key={t.id}
                role="status"
                className={`pointer-events-auto w-full max-w-sm rounded-2xl border ${style.border} bg-[#121212]/95 px-4 py-3 text-slate-100 shadow-2xl shadow-black/60 backdrop-blur-md flex items-center gap-3 transition-all duration-300`}
              >
                <span
                  className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${style.iconBg}`}
                >
                  {style.icon}
                </span>
                <div className="min-w-0 flex-1 text-xs sm:text-sm font-medium leading-snug break-words">
                  {t.message}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 text-slate-400 hover:text-[#F5C518] text-xs px-1"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Centered Backdrop-Blurred Dark & Gold Modal */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lcf-modal-title"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => {
            modal.onCancel?.();
            closeModal();
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D4AF37]/70 bg-[#1A1A1A] p-5 sm:p-6 shadow-2xl shadow-black/80 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black ${
                    modal.type === 'error'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : modal.type === 'warning'
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                      : 'bg-[#D4AF37]/15 text-[#F5C518] border border-[#D4AF37]/40'
                  }`}
                >
                  {modal.type === 'error' ? '!' : modal.type === 'warning' ? '⚠' : modal.type === 'success' ? '✓' : 'i'}
                </span>
                <h2
                  id="lcf-modal-title"
                  className="text-base sm:text-lg font-extrabold text-[#F5C518] leading-tight break-words"
                >
                  {modal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  modal.onCancel?.();
                  closeModal();
                }}
                aria-label="Close modal"
                className="shrink-0 w-8 h-8 rounded-full border border-slate-700 bg-[#121212] text-slate-300 hover:border-[#D4AF37] hover:text-[#F5C518] text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
              {modal.message}
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              {modal.cancelText && (
                <button
                  type="button"
                  onClick={() => {
                    modal.onCancel?.();
                    closeModal();
                  }}
                  className="w-full sm:w-auto rounded-xl border border-[#D4AF37]/50 bg-[#121212] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
                >
                  {modal.cancelText}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const cb = modal.onConfirm;
                  closeModal();
                  cb?.();
                }}
                className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F5C518] px-5 py-2.5 text-sm font-extrabold text-[#121212] hover:brightness-110 shadow-lg shadow-[#D4AF37]/20"
              >
                {modal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </LCFUIContext.Provider>
  );
};
// ────────────────────────────────────────────────────────────────────────────

const CLOUDINARY_CLOUD_NAME = 'xis4bzwm';
const CLOUDINARY_UPLOAD_PRESET = 'lcf_hub_unsigned';
const MAX_GROUP_MEMBERS = 400;

// Set this to the owner's Supabase Auth UUID in the deployment environment.
const LCF_OWNER_USER_ID = process.env.REACT_APP_LCF_OWNER_USER_ID || '';

const DAILY_POINTS = 5;
const REFERRAL_POINTS = 80;
const REDEEM_POINTS_COST = 2000;
const REDEEM_NAIRA_VALUE = 1000;
const VERIFIED_BADGE_COST = 500;
const REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '👏'];

const VAPID_PUBLIC_KEY = process.env.REACT_APP_VAPID_PUBLIC_KEY || '';
const BANK_RESOLVE_ENDPOINT = process.env.REACT_APP_BANK_RESOLVE_ENDPOINT || '';

const STARTER_GROUP_NAMES = [
  'Campus Life',
  'Comedy Skits',
  'Football Banter',
  'Creator Collabs',
];

const NIGERIAN_BANKS = [
  { code: '999992', name: 'OPay' },
  { code: '058', name: 'GTBank' },
  { code: '011', name: 'First Bank' },
  { code: '057', name: 'Zenith Bank' },
  { code: '033', name: 'UBA' },
  { code: '044', name: 'Access Bank' },
];

const normalizeHandle = (value) =>
  String(value || '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();

const isLekkxygoldProfile = (_profile, sessionUser) =>
  Boolean(LCF_OWNER_USER_ID && sessionUser?.id === LCF_OWNER_USER_ID);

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

const isVerifiedMember = (record, fallbackProfile) =>
  Boolean(record?.is_verified || fallbackProfile?.is_verified);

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

const toCloudinary720p = (url) => {
  if (!url || !url.includes('/video/upload/')) return url;
  // Request MP4 explicitly: f_auto can negotiate an unsupported stream/container
  // in some browsers when the URL is used directly in an HTML video element.
  if (url.includes('/video/upload/c_limit,w_720')) {
    return url.replace(/f_auto/g, 'f_mp4');
  }
  return url.replace('/video/upload/', '/video/upload/c_limit,w_720,q_auto:eco,f_mp4/');
};

const toCloudinaryWatermarked = (url, mediaType = 'image', creatorUsername = '') => {
  if (!url || typeof url !== 'string') return url;
  const resourcePath = mediaType === 'video' ? '/video/upload/' : '/image/upload/';
  if (!url.includes(resourcePath)) return url;
  // Encode the creator handle as Cloudinary text-overlay content. Both layers
  // are baked into the delivered/downloaded asset, not the player UI.
  const handle = String(creatorUsername || 'creator').replace(/^@+/, '').trim().slice(0, 32);
  const encodedHandle = encodeURIComponent(`@${handle}`).replace(/%20/g, '%20');
  const brandLayer = 'l_text:Arial_36_bold:LCF%20HUB,co_white,o_75/';
  const creatorLayer = `l_text:Arial_22_bold:${encodedHandle},co_white,o_90/`;
  return url.replace(resourcePath, `${resourcePath}${brandLayer}fl_layer_apply,g_south_east,x_24,y_54/${creatorLayer}fl_layer_apply,g_south_east,x_24,y_24/`);
};

// Cloudinary bakes the LCF HUB text into the actual delivered media. fl_attachment
// asks the browser to download that transformed file instead of opening the stream.
const toCloudinaryDownloadUrl = (url, mediaType = 'video', creatorUsername = '') => {
  const watermarked = toCloudinaryWatermarked(url, mediaType, creatorUsername);
  if (!watermarked || typeof watermarked !== 'string') return watermarked;
  const resourcePath = mediaType === 'video' ? '/video/upload/' : '/image/upload/';
  if (!watermarked.includes(resourcePath)) return watermarked;
  if (watermarked.includes('/fl_attachment/')) return watermarked;
  return watermarked.replace(resourcePath, `${resourcePath}fl_attachment/`);
};

const WatermarkOverlay = () => (
  <div className="pointer-events-none absolute bottom-3 right-3 z-20 rounded-md border border-white/25 bg-black/45 px-2 py-1 text-[10px] font-extrabold tracking-[0.16em] text-white/90 shadow-lg">LCF HUB</div>
);

const isVideoUrl = (url, record) => {
  if (!url) return false;
  if (record?.media_type === 'video' || record?.type === 'video' || record?.video_url) {
    return true;
  }
  const clean = String(url).toLowerCase();
  return clean.includes('/video/upload/') || /\.(mp4|webm|mov|m4v|ogg)(\?|$)/.test(clean);
};

const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
};

const uploadToCloudinary = async (fileOrBlob, forcedType = null) => {
  if (!fileOrBlob) {
    throw new Error('No file was provided for upload.');
  }

  const mime = fileOrBlob.type || '';
  const resourceType =
    forcedType ||
    (mime.startsWith('video/') || mime.startsWith('audio/')
      ? 'video'
      : 'image');

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append(
    'file',
    fileOrBlob,
    fileOrBlob.name || `upload_${Date.now()}`
  );
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const res = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data?.error?.message || `Cloudinary upload failed (${res.status}).`
    );
  }

  if (
    !data.secure_url ||
    !data.secure_url.startsWith('https://res.cloudinary.com/') ||
    data.resource_type !== resourceType
  ) {
    throw new Error('Cloudinary returned an invalid upload response.');
  }

  return {
    url: data.secure_url,
    resourceType: data.resource_type,
  };
};


const storeFlaggedContentInSupabase = async ({
  contentType,
  contentId,
  text,
  decision,
  guardianData,
  notifyFn = null,
  ownerUserId = '',
}) => {
  try {
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id || null;
    const reasons = Array.isArray(guardianData?.reasons)
      ? guardianData.reasons
      : guardianData?.reason
      ? [guardianData.reason]
      : [];

    const flagId = createId('flag');
    const payload = {
      id: flagId,
      user_id: userId,
      content_type: contentType,
      content_id: contentId || null,
      text_excerpt: String(text || '').slice(0, 1000),
      decision,
      reasons,
      status: 'forwarded',
      forwarded_to_moderator: true,
    };

    const { error } = await supabase.from('flagged_content').insert([payload]);
    if (error) {
      console.error('Could not store flagged content:', error);
    }

    const reasonSummary = reasons.length ? reasons.join(', ') : 'policy check';
    const alertText = `LCF Guardian flagged ${contentType} (${decision}): "${String(text || '').slice(0, 140)}" [${reasonSummary}]`;

    // Also insert into reports so it appears in the @lekkxygold Moderation queue
    const reportPayload = {
      id: createId('rep'),
      reporter_id: userId,
      target_type: contentType || 'content',
      target_id: contentId || flagId,
      target_user_id: userId,
      reason: `[Auto-Guardian ${decision}] ${String(text || '').slice(0, 300)} (${reasonSummary})`,
      forwarded_to: 'lekkxygold',
      status: 'pending',
    };
    const { error: repErr } = await supabase.from('reports').insert([reportPayload]);
    if (repErr) {
      console.error('Could not insert guardian report:', repErr);
    }

    // Forward notification via notifyFn if available
    if (typeof notifyFn === 'function') {
      await notifyFn(null, 'report', alertText, true, contentId || flagId);
    }

    // Direct fallback forwarding to lekkxygold / LCF_OWNER_USER_ID in notifications
    const recipientIds = new Set();
    const resolvedOwnerId = ownerUserId || (typeof window !== 'undefined' ? window.__lcfOwnerUserId : '');
    if (resolvedOwnerId && resolvedOwnerId !== userId) {
      recipientIds.add(resolvedOwnerId);
    }
    const profileMap = typeof window !== 'undefined' ? window.__lcfProfilesById : null;
    if (profileMap && typeof profileMap === 'object') {
      Object.values(profileMap).forEach((p) => {
        if (normalizeHandle(p?.username) === 'lekkxygold' && p?.id && p.id !== userId) {
          recipientIds.add(p.id);
        }
      });
    }

    for (const uid of recipientIds) {
      await supabase.from('notifications').insert([
        {
          id: createId('notif'),
          user_id: uid,
          actor_id: userId,
          sender_id: userId,
          type: 'report',
          target_id: contentId ? String(contentId) : flagId,
          message: alertText,
          is_read: false,
        },
      ]);
    }
  } catch (err) {
    console.error('Flagged content forwarding error:', err);
  }
};

const moderateLCFContent = async (contentType, text, contentId = null) => {
  const cleanText = String(text || '').trim();

  if (!cleanText) {
    return { decision: 'approved', skipped: true };
  }

  const { data, error } = await supabase.functions.invoke(
    'lcf-guardian',
    {
      body: {
        content_type: contentType,
        text: cleanText,
        content_id: contentId,
      },
    }
  );

  if (error) {
    console.error('LCF Guardian request failed:', error);
    throw new Error(
      'Content moderation is unavailable. Please try again.'
    );
  }

  if (!data || data.success === false || !data.decision) {
    throw new Error(
      'LCF Guardian could not verify this content. Please try again.'
    );
  }

  if (data.decision === 'blocked') {
    await storeFlaggedContentInSupabase({
      contentType,
      contentId,
      text: cleanText,
      decision: 'blocked',
      guardianData: data,
      notifyFn: typeof window !== 'undefined' ? window.__lcfNotifyModerator : null,
      ownerUserId: typeof window !== 'undefined' ? window.__lcfOwnerUserId : '',
    });
    const err = new Error(
      'This content was flagged and forwarded to a moderator for review. It was not published.'
    );
    err.code = 'GUARDIAN_FLAGGED_STORED';
    err.decision = 'blocked';
    throw err;
  }

  if (data.decision === 'review') {
    await storeFlaggedContentInSupabase({
      contentType,
      contentId,
      text: cleanText,
      decision: 'review',
      guardianData: data,
      notifyFn: typeof window !== 'undefined' ? window.__lcfNotifyModerator : null,
      ownerUserId: typeof window !== 'undefined' ? window.__lcfOwnerUserId : '',
    });
    const err = new Error(
      'This content was flagged for review and forwarded to a moderator. It was not published.'
    );
    err.code = 'GUARDIAN_FLAGGED_STORED';
    err.decision = 'review';
    throw err;
  }

  if (data.decision !== 'approved') {
    throw new Error('Content moderation did not approve this submission.');
  }

  return data;
};

const VerifiedBadge = () => (
  <span
    title="Verified"
    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-500 text-white text-[10px] font-black shrink-0"
  >
    ✓
  </span>
);

const PublicAuthorBadge = ({
  authorName,
  avatarUrl,
  verified = false,
  subtitle = '',
  roleTag = '',
  onClick,
}) => (
  <div onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined} className={`flex items-center gap-2.5 min-w-0 ${onClick ? 'cursor-pointer hover:opacity-80' : ''}`}>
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
        {verified && <VerifiedBadge />}
        {roleTag && (
          <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] uppercase font-semibold shrink-0">
            {roleTag}
          </span>
        )}
      </div>
      {subtitle && <div className="text-[11px] text-slate-400 truncate">{subtitle}</div>}
    </div>
  </div>
);

const CashoutProgressCard = ({ points, postCount, isVerified }) => {
  const rawPct = Math.min(100, Math.max(0, (Number(points) / REDEEM_POINTS_COST) * 100));
  const pctLabel = rawPct > 0 && rawPct < 1 ? rawPct.toFixed(2) : rawPct.toFixed(1).replace(/\.0$/, '');
  const barPct = rawPct > 0 ? Math.max(0.5, rawPct) : 0;
  const remaining = Math.max(0, REDEEM_POINTS_COST - points);
  const estReferralsLeft = Math.ceil(remaining / REFERRAL_POINTS);
  const unlocked = Boolean(isVerified || postCount >= 1);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white">Cashout Progress (₦{REDEEM_NAIRA_VALUE.toLocaleString()})</span>
        <span className="text-amber-300 font-bold tabular-nums">{pctLabel}%</span>
      </div>
      <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
          style={{ width: `${barPct}%` }}
        />
      </div>
      <div className="text-xs text-slate-300">
        {points.toLocaleString()} / {REDEEM_POINTS_COST.toLocaleString()} pts —{' '}
        {remaining === 0
          ? 'Ready to redeem!'
          : `~${estReferralsLeft} referrals away from ₦${REDEEM_NAIRA_VALUE.toLocaleString()}`}
      </div>
      {!unlocked && (
        <div className="text-[11px] text-amber-300/90">
          Share at least 1 real post or verify your account to unlock referral bonuses and cashout.
        </div>
      )}
    </div>
  );
};

const ReelSlide = ({
  reel,
  ownerProfile,
  isMuted,
  onToggleMute,
  onLike,
  onOpenComments,
  onReport,
  onOpenProfile,
  currentUserId,
  onUpdateReel,
}) => {
  const { showToast, showModal } = useLCFUI();
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [playbackUrl, setPlaybackUrl] = useState('');
  const [playbackError, setPlaybackError] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showEditReel, setShowEditReel] = useState(false);
  const [editCaption, setEditCaption] = useState(reel.caption || '');
  const [editAllowDownloads, setEditAllowDownloads] = useState(reel.allow_downloads !== false);

  const authorName = getDisplayName(reel, ownerProfile);
  const isCreator = Boolean(currentUserId && currentUserId === reel.user_id);
  const canDownload = isCreator || reel.allow_downloads !== false;
  const creatorUsername = ownerProfile?.username || reel.username || reel.user || 'creator';
  const avatarUrl = reel.author_avatar || reel.avatar_url || ownerProfile?.avatar_url || '';
  const rawUrl = getReelMediaUrl(reel);
  const mediaUrl = toCloudinary720p(rawUrl);

  useEffect(() => {
    setPlaybackUrl(mediaUrl || rawUrl || '');
    setPlaybackError(false);
  }, [mediaUrl, rawUrl]);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video || !playbackUrl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const visible = entry.isIntersecting && entry.intersectionRatio >= 0.65;
          setIsActive(visible);
          if (visible && video.readyState >= 2) {
            video.play().catch(() => {});
          } else if (!visible) {
            video.pause();
            video.currentTime = 0;
          }
        });
      },
      { threshold: [0.65] }
    );

    observer.observe(container);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [playbackUrl]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  const handleVideoError = () => {
    // Never fall back to an unwatermarked source URL: that would expose the
    // original media. Show a retry state instead if the transformed file fails.
    setPlaybackError(true);
  };

  const handleDownloadReel = () => {
    if (!canDownload) return;
    const downloadUrl = toCloudinaryDownloadUrl(toCloudinary720p(rawUrl), 'video', creatorUsername);
    if (!downloadUrl || !downloadUrl.includes('res.cloudinary.com')) {
      showModal({ title: 'Download Unavailable', message: 'This Reel cannot be downloaded with an embedded LCF watermark because its source is not hosted on Cloudinary.', type: 'warning' });
      setShowMoreMenu(false);
      return;
    }
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', `LCF-HUB-Reel-${reel.id || 'video'}.mp4`);
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setShowMoreMenu(false);
  };

  const handleVideoReady = () => {
    setPlaybackError(false);
    const video = videoRef.current;
    if (video && isActive) video.play().catch(() => {});
  };

  const handleRetryVideo = () => {
    setPlaybackError(false);
    const video = videoRef.current;
    if (video) {
      video.load();
      if (isActive) video.play().catch(() => {});
    }
  };

  const handleVideoTap = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full h-full snap-start flex items-center justify-center bg-black overflow-hidden select-none"
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (event.target === event.currentTarget || event.target === videoRef.current) handleVideoTap();
      }}
      style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
    >
      {playbackUrl ? (
        <video
          ref={videoRef}
          key={playbackUrl}
          src={playbackUrl}
          className="w-full h-full object-cover pointer-events-none"
          playsInline
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(event) => event.preventDefault()}
          loop
          muted={isMuted}
          autoPlay={false}
          controls={false}
          preload="auto"
          onLoadedData={handleVideoReady}
          onCanPlay={handleVideoReady}
          onError={handleVideoError}
        />
      ) : (
        <div className="text-slate-400 text-sm">This reel has no video URL.</div>
      )}


      {playbackError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950/90 px-6 text-center">
          <div className="text-sm font-semibold text-white">This video could not be played.</div>
          <div className="text-xs text-slate-400">Check your connection or try loading the original video again.</div>
          <button
            type="button"
            onClick={handleRetryVideo}
            className="rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
          >
            Retry video
          </button>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

      <button
        type="button"
        onClick={onToggleMute}
        className="absolute top-3 right-14 z-20 rounded-full bg-black/70 border border-white/15 px-3 py-1 text-xs text-white"
      >
        {isMuted ? '🔇 Unmute' : '🔊 Sound'}
      </button>

      <div className="absolute top-3 right-3 z-30">
        <button
          type="button"
          aria-label="More Reel options"
          aria-expanded={showMoreMenu}
          onClick={() => setShowMoreMenu((open) => !open)}
          className="w-9 h-9 rounded-full bg-black/75 border border-white/20 text-white flex items-center justify-center"
        >
          <MoreVertical size={19} />
        </button>
        {showMoreMenu && (
          <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 shadow-2xl">
            {isCreator && (
              <button type="button" onClick={() => { setEditCaption(reel.caption || ''); setEditAllowDownloads(reel.allow_downloads !== false); setShowEditReel(true); setShowMoreMenu(false); }} className="w-full px-4 py-3 text-left text-sm font-semibold text-white hover:bg-slate-800">
                Edit Reel settings
              </button>
            )}
            {canDownload && <button
              type="button"
              onClick={handleDownloadReel}
              disabled={!canDownload}
              className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Download size={16} /> Download watermarked Reel
            </button>}
            {!canDownload && <div className="px-4 py-3 text-xs text-slate-400">Creator has disabled downloads.</div>}
          </div>
        )}
      </div>

      {showEditReel && isCreator && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowEditReel(false)}>
          <form className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-700 bg-slate-950 p-4" onClick={(e) => e.stopPropagation()} onSubmit={async (e) => { e.preventDefault(); await onUpdateReel?.(reel.id, { caption: editCaption.trim(), allow_downloads: editAllowDownloads }); setShowEditReel(false); }}>
            <div className="font-bold text-white">Edit Reel</div>
            <textarea value={editCaption} onChange={(e) => setEditCaption(e.target.value)} maxLength={500} placeholder="Reel caption" className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm text-white" />
            <label className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 p-3 text-sm text-white"><span>Allow Downloads</span><input type="checkbox" checked={editAllowDownloads} onChange={(e) => setEditAllowDownloads(e.target.checked)} className="h-5 w-5 accent-amber-400" /></label>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowEditReel(false)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300">Cancel</button><button type="submit" className="rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950">Save changes</button></div>
          </form>
        </div>
      )}

      <div className="absolute left-4 right-16 bottom-5 z-10 space-y-2">
        <PublicAuthorBadge
          authorName={authorName}
          avatarUrl={avatarUrl}
          verified={isVerifiedMember(reel, ownerProfile)}
          subtitle={isActive ? 'Playing (720p)' : 'Paused'}
          onClick={() => onOpenProfile?.(reel.user_id)}
        />
        {reel.caption && <p className="text-sm text-slate-100 line-clamp-3">{reel.caption}</p>}
      </div>

      <div className="absolute right-3 bottom-20 z-10 flex flex-col items-center gap-3">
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
        <button
          type="button"
          onClick={() =>
            onReport({
              targetType: 'reel',
              targetId: reel.id,
              targetUserId: reel.user_id,
              label: `Reel by ${authorName}`,
            })
          }
          className="w-11 h-11 rounded-full bg-slate-900/80 border border-white/15 text-rose-300 text-[10px] font-semibold hover:border-rose-400"
        >
          Report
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
  onReport,
  uploadingReel,
  onOpenProfile,
  currentUserId,
  onUpdateReel,
}) => {
  const fileInputRef = useRef(null);
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [allowDownloads, setAllowDownloads] = useState(true);

  const handleSubmitReel = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    await onUploadReel(selectedFile, caption.trim(), allowDownloads);
    setCaption('');
    setAllowDownloads(true);
    setSelectedFile(null);
    setShowCreateModal(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="relative w-full max-w-full overflow-x-hidden">
      {!reels?.length ? (
        <div className="h-[72vh] rounded-2xl border border-slate-800 bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
          No reels yet. Tap + to upload the first video.
        </div>
      ) : (
        <div className="w-full h-[calc(100vh-9.5rem)] min-h-[540px] max-w-md mx-auto overflow-y-scroll overflow-x-hidden snap-y snap-mandatory rounded-2xl bg-black border border-slate-800">
          {reels.map((reel) => (
            <ReelSlide
              key={reel.id}
              reel={reel}
              ownerProfile={profilesById?.[reel.user_id]}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted((prev) => !prev)}
              onLike={onLike}
              onOpenComments={onOpenComments}
              onReport={onReport}
              onOpenProfile={onOpenProfile}
              currentUserId={currentUserId}
              onUpdateReel={onUpdateReel}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowCreateModal(true)}
        aria-label="Create Reel"
        className="fixed right-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 z-30 w-13 h-13 rounded-full bg-amber-400 text-slate-950 font-black text-2xl shadow-xl flex items-center justify-center hover:bg-amber-300"
      >
        +
      </button>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReel}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-amber-400">Upload Reel (Auto 720p)</div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a reel caption..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
            />
            

            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3 py-3 text-sm text-white">
              <span><span className="block font-semibold">Allow Downloads</span><span className="block text-xs text-slate-400">Viewers can download your Reel with LCF creator watermark.</span></span>
              <input type="checkbox" checked={allowDownloads} onChange={(e) => setAllowDownloads(e.target.checked)} className="h-5 w-5 accent-amber-400" />
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-300"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedFile || uploadingReel}
                className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-1.5 text-xs disabled:opacity-50"
              >
                {uploadingReel ? 'Uploading...' : 'Publish Reel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const ChatComposer = ({
  text,
  setText,
  mediaFile,
  setMediaFile,
  voiceBlob,
  setVoiceBlob,
  sending,
  onSubmit,
  placeholder = 'Write a message...',
}) => {
  const { showToast, showModal } = useLCFUI();
  const fileRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [recording, setRecording] = useState(false);

  const toggleVoiceRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data?.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setVoiceBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (err) {
      showModal({ title: 'Microphone Error', message: `Microphone access failed: ${err.message}`, type: 'error' });
    }
  };

  return (
    <form onSubmit={onSubmit} className="sticky bottom-[calc(58px+env(safe-area-inset-bottom))] z-20 mt-2 border-t border-slate-700 bg-slate-950/95 backdrop-blur-xl px-2 py-2 rounded-t-2xl">
      {(mediaFile || voiceBlob) && (
        <div className="flex items-center justify-between text-xs bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
          <span className="text-amber-300 truncate">
            {mediaFile ? `Media: ${mediaFile.name}` : 'Voice note ready'}
          </span>
          <button
            type="button"
            onClick={() => {
              setMediaFile(null);
              setVoiceBlob(null);
              if (fileRef.current) fileRef.current.value = '';
            }}
            className="text-rose-400 ml-2"
          >
            Remove
          </button>
        </div>
      )}
      <div className="flex items-center gap-1.5 min-w-0">
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Attach photo or video"
          className="shrink-0 h-10 w-10 rounded-full border border-slate-700 text-base text-slate-200 hover:bg-slate-800"
        >
          +
        </button>
        <button
          type="button"
          onClick={toggleVoiceRecording}
          className={`shrink-0 h-10 w-10 rounded-full border text-sm font-medium ${
            recording
              ? 'border-rose-500 bg-rose-500/20 text-rose-200'
              : 'border-slate-700 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {recording ? '■' : '🎙'}
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 h-10 rounded-full bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={sending || recording}
          className="shrink-0 h-10 w-10 rounded-full bg-amber-400 text-slate-950 font-black text-lg disabled:opacity-50"
          aria-label="Send message"
        >
          {sending ? '…' : '➤'}
        </button>
      </div>
    </form>
  );
};

const PrivateAccountSettings = ({
  sessionUser,
  profile,
    privatePayout,
  isLekkxygold,
  points,
  postCount,
  redemptions,
  pushEnabled,
  onEnablePush,
  onClaimDaily,
  onBuyVerified,
  onVerifyPayoutAccount,
  onRequestRedeem,
  onSaveProfile,
  onSignOut,
  onOpenLegal,
  activeTab = 'settings',
}) => {
  const { showToast, showModal } = useLCFUI();
  const [fullName, setFullName] = useState(profile?.full_name || profile?.username || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [bankCode, setBankCode] = useState(privatePayout?.payout_bank_code || '999992');
const [accountNumber, setAccountNumber] = useState(privatePayout?.payout_account_number || '');
const [accountName, setAccountName] = useState(privatePayout?.payout_account_name || '');
  const [resolvingBank, setResolvingBank] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.full_name || profile?.username || '');
    setUsername(profile?.username || '');
    setBio(profile?.bio || '');
    setBankCode(privatePayout?.payout_bank_code || '999992');
setAccountNumber(privatePayout?.payout_account_number || '');
   setAccountName(privatePayout?.payout_account_name || '');
}, [profile, privatePayout]);
  if (!sessionUser?.id) return null;

  const ownerName = getDisplayName(profile, {
    username: sessionUser.user_metadata?.username,
    full_name: sessionUser.user_metadata?.full_name,
  });
  const hasBadge = Boolean(profile?.is_verified || isLekkxygold);
 const myRefCode = profile?.referral_code || sessionUser.id.slice(0, 8);
const myReferralLink = `${window.location.origin}/?ref=${encodeURIComponent(myRefCode)}`;
  const canRedeem = points >= REDEEM_POINTS_COST && (hasBadge || postCount >= 1);

  const handleResolveAccount = async () => {
    if (accountNumber.trim().length < 10) {
      showModal({ title: 'Invalid Account Number', message: 'Enter a valid 10-digit Nigerian account or OPay number.', type: 'warning' });
      return;
    }
    setResolvingBank(true);
    try {
      const resolved = await onVerifyPayoutAccount(bankCode, accountNumber.trim());
      if (resolved?.accountName) {
        setAccountName(resolved.accountName);
      }
    } finally {
      setResolvingBank(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanHandle = username.trim().replace(/^@+/, '');
      await onSaveProfile({
        full_name: fullName.trim() || ownerName,
        username: cleanHandle,
        bio: bio.trim(),
        is_verified: Boolean(profile?.is_verified),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      {activeTab === 'settings' && <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
        <div className="text-sm font-semibold text-amber-400 flex items-center gap-2">
          <span>Private Account Credentials (Visible Only to You)</span>
          {hasBadge && <VerifiedBadge />}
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
        <div className="text-xs text-slate-300">
          Referral Code: <span className="text-amber-300 font-mono">{myRefCode}</span> (80 pts after verification/1st post)
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onEnablePush}
            className="rounded-xl border border-sky-500/50 bg-sky-500/15 text-sky-200 px-3.5 py-1.5 text-xs font-semibold hover:bg-sky-500/25"
          >
            {pushEnabled ? 'Lock-Screen Push Enabled ✓' : 'Enable Lock-Screen Push Alerts'}
          </button>
        </div>
      </div>}

      {activeTab === 'wallet' && <>
        <CashoutProgressCard points={points} postCount={postCount} isVerified={hasBadge} />
        
<div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-slate-800 via-slate-900 to-amber-950/40 p-4 space-y-3">
  <div>
    <div className="text-xs text-slate-400">Invite &amp; Earn</div>
    <div className="text-sm font-bold text-amber-300">+{REFERRAL_POINTS} PTS per successful referral</div>
    <div className="text-xs text-slate-300 font-mono mt-1">Referral Code: {myRefCode}</div>
  </div>

  <div className="rounded-xl bg-slate-950/80 border border-slate-700 p-3">
    <div className="text-[10px] text-slate-400 mb-1">Your Personal Referral Link</div>
    <div className="text-xs text-amber-200 break-all">{myReferralLink}</div>
  </div>

  <div className="flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(myRefCode);
        showToast('Referral code copied!', 'success');
      }}
      className="rounded-xl bg-slate-700 text-white px-3 py-2 text-xs font-bold"
    >
      Copy Code
    </button>

    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(myReferralLink);
        showToast('Referral link copied!', 'success');
      }}
      className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950"
    >
      Copy Link
    </button>

    <button
      type="button"
      onClick={() => {
        const message = `Join me on LCF! Register using my referral link: ${myReferralLink}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
      }}
      className="rounded-xl bg-emerald-500 text-white px-3 py-2 text-xs font-bold"
    >
      Share on WhatsApp
    </button>
  </div>
</div>
</>}


      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">Points Wallet &amp; OPay Payouts</div>
            <div className="text-xs text-slate-400">
              Balance: <span className="text-amber-400 font-bold">{points} pts</span> • Lagos Daily +{DAILY_POINTS} pts
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClaimDaily}
              className="rounded-xl bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs hover:bg-emerald-300"
            >
              Claim Daily +{DAILY_POINTS}
            </button>
            {!hasBadge && (
              <button
                type="button"
                onClick={onBuyVerified}
                className="rounded-xl bg-sky-500 text-white font-semibold px-3 py-1.5 text-xs hover:bg-sky-400"
              >
                Buy Verified ({VERIFIED_BADGE_COST} pts)
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800">
          <select
            value={bankCode}
            onChange={(e) => setBankCode(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          >
            {NIGERIAN_BANKS.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="10-digit OPay / bank acct"
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
          <button
            type="button"
            disabled={resolvingBank}
            onClick={handleResolveAccount}
            className="rounded-xl border border-amber-400/50 text-amber-300 font-semibold px-3 py-2 text-xs hover:bg-amber-400/10"
          >
            {resolvingBank ? 'Verifying...' : 'Verify Account Name'}
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const bankLabel = NIGERIAN_BANKS.find((b) => b.code === bankCode)?.name || bankCode;
            const summary = `${bankLabel} • ${accountNumber.trim()} • ${accountName.trim()}`;
            onRequestRedeem(summary);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            required
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="Verified account holder name"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={!canRedeem || !accountNumber.trim() || !accountName.trim()}
            className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-2 text-xs disabled:opacity-40"
          >
            Redeem {REDEEM_POINTS_COST} pts = ₦{REDEEM_NAIRA_VALUE}
          </button>
        </form>

        {redemptions.length > 0 && (
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="text-xs font-semibold text-slate-200">Redemption history</div>
            <div className="space-y-1.5 text-xs">
              {redemptions.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-950 px-3 py-2 text-slate-300">
                  <div className="min-w-0">
                    <div>{Number(r.points_spent || 0).toLocaleString()} pts → ₦{Number(r.naira_amount || 0).toLocaleString()}</div>
                    {r.created_at && <div className="mt-0.5 text-[10px] text-slate-500">{new Date(r.created_at).toLocaleString()}</div>}
                  </div>
                  <span className="shrink-0 text-amber-300 uppercase">{r.status || 'pending'}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeTab === 'settings' && <form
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
      </form>}

      {activeTab === 'settings' && <div className="flex items-center justify-center gap-4 pt-2 text-[11px] text-slate-400">
        <button type="button" onClick={() => onOpenLegal('tos')} className="hover:text-amber-400 underline">
          Terms of Service
        </button>
        <span>•</span>
        <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-amber-400 underline">
          Privacy Policy
        </button>
      </div>}
    </div>
  );
};

const waitForIceGatheringComplete = (pc, timeoutMs = 15000) => {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      clearTimeout(timer);
      resolve();
    };
    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onStateChange);
  });
};

const PostViewCounter = ({ postId, authorId, userId, initialCount = 0 }) => {
  const [count, setCount] = useState(Number(initialCount) || 0);
  const recordedRef = useRef(false);
  const cardRef = useRef(null);

  useEffect(() => {
    setCount(Number(initialCount) || 0);
  }, [initialCount]);

  useEffect(() => {
    if (!postId || !userId || userId === authorId || recordedRef.current) return undefined;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(async (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5);
      if (!visible || recordedRef.current) return;
      recordedRef.current = true;
      observer.disconnect();
      const { data, error } = await supabase.rpc('record_post_view', { p_post_id: postId });
      if (!error && Number.isFinite(Number(data))) setCount(Number(data));
      else if (error) console.warn('Post view could not be recorded:', error.message);
    }, { threshold: [0.5] });
    observer.observe(node);
    return () => observer.disconnect();
  }, [postId, authorId, userId]);

  return <span ref={cardRef} className="inline-flex items-center gap-1 text-xs text-slate-400" aria-label={`${count} views`}><span aria-hidden="true">◉</span>{count} views</span>;
};

const VoiceCalling = ({ sessionUser, profilesById, startTarget, onTargetConsumed, onIncoming }) => {
  const [call, setCall] = useState(null);
  const [muted, setMuted] = useState(false);
  const [callError, setCallError] = useState('');
  const [elapsed, setElapsed] = useState(0);

  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const callRef = useRef(null);
  const profilesByIdRef = useRef(profilesById);

  const seenSignalIdsRef = useRef(new Set());
  const processingAnswersRef = useRef(new Set());
  const onIncomingRef = useRef(onIncoming);

  useEffect(() => {
    profilesByIdRef.current = profilesById;
  }, [profilesById]);

  useEffect(() => {
    onIncomingRef.current = onIncoming;
  }, [onIncoming]);

  const sendSignal = async (callId, recipientId, signalType, payload = {}) => {
    const { error } = await supabase.from('lcf_call_signals').insert({
      call_id: callId,
      sender_id: sessionUser.id,
      recipient_id: recipientId,
      signal_type: signalType,
      payload,
    });
    if (error) throw error;
  };

  const cleanupCall = () => {
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    callRef.current = null;
    processingAnswersRef.current.clear();
    setCall(null);
    setMuted(false);
    setElapsed(0);
  };

  // Retrieve the credential-scoped Metered ICE server list through the
  // authenticated Supabase Edge Function. Never place Metered keys in App.jsx.
  const fetchIceServers = async () => {
    const { data, error } = await supabase.functions.invoke('lcf-ice-servers', {
      body: {},
    });
    if (error) throw new Error(`Could not load voice connection servers: ${error.message}`);
    if (!Array.isArray(data?.iceServers) || data.iceServers.length === 0) {
      throw new Error('Voice connection servers were not returned. Please try again.');
    }
    return data.iceServers;
  };

  const makePeer = (stream, iceServers) => {
    const pc = new RTCPeerConnection({ iceServers });
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.ontrack = (event) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCall((prev) => prev ? { ...prev, status: 'active', connectedAt: prev.connectedAt || Date.now() } : prev);
      } else if (pc.connectionState === 'failed') {
        setCallError('The call could not connect. A TURN server may be required for these networks.');
      }
    };
    peerRef.current = pc;
    return pc;
  };

  const startCall = async (person) => {
    if (!person?.id || person.id === sessionUser.id || callRef.current) return;
    setCallError('');
    try {
      const iceServers = await fetchIceServers();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }, video: false });
      localStreamRef.current = stream;
      const pc = makePeer(stream, iceServers);
      const nextCall = {
        id: crypto.randomUUID(),
        peerId: person.id,
        peerName: getDisplayName(person),
        direction: 'outgoing',
        status: 'calling',
        connectedAt: null,
      };
      callRef.current = nextCall;
      setCall(nextCall);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await waitForIceGatheringComplete(pc);
      await sendSignal(nextCall.id, person.id, 'offer', { sdp: pc.localDescription });
      const { data: recipientPresence } = await supabase
        .from('profiles')
        .select('last_seen')
        .eq('id', person.id)
        .maybeSingle();
      const lastSeen = recipientPresence?.last_seen;
      const recipientOnline = Boolean(lastSeen && Date.now() - new Date(lastSeen).getTime() < 90000);
      const outgoingStatus = recipientOnline ? 'ringing' : 'calling';
      const ringingCall = { ...nextCall, status: outgoingStatus };
      callRef.current = ringingCall;
      setCall(ringingCall);
    } catch (error) {
      setCallError(error?.message || 'Could not start the call. Check microphone permission.');
      cleanupCall();
    }
  };

  const acceptCall = async () => {
    const incoming = callRef.current;
    if (!incoming?.offer) return;
    setCallError('');
    try {
      const iceServers = await fetchIceServers();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false }, video: false });
      localStreamRef.current = stream;
      const pc = makePeer(stream, iceServers);
      await pc.setRemoteDescription(new RTCSessionDescription(incoming.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await waitForIceGatheringComplete(pc);
      await sendSignal(incoming.id, incoming.peerId, 'answer', { sdp: pc.localDescription });
      const updated = { ...incoming, status: 'connecting', offer: null };
      callRef.current = updated;
      setCall(updated);
    } catch (error) {
      setCallError(error?.message || 'Could not accept the call.');
      cleanupCall();
    }
  };

  const rejectCall = async () => {
    const current = callRef.current;
    if (!current) return;
    try { await sendSignal(current.id, current.peerId, 'reject'); } catch (_) {}
    cleanupCall();
  };

  const endCall = async () => {
    const current = callRef.current;
    if (!current) return;
    try { await sendSignal(current.id, current.peerId, 'end'); } catch (_) {}
    cleanupCall();
  };

  useEffect(() => {
    if (!sessionUser?.id) return undefined;
    const channel = supabase
      .channel(`lcf-call-signals-${sessionUser.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'lcf_call_signals', filter: `recipient_id=eq.${sessionUser.id}` },
        async ({ new: signal }) => {
          if (!signal?.id || seenSignalIdsRef.current.has(signal.id)) return;
          seenSignalIdsRef.current.add(signal.id);
         const sender = profilesByIdRef.current?.[signal.sender_id];
          if (signal.signal_type === 'offer') {
            if (callRef.current) {
              try { await sendSignal(signal.call_id, signal.sender_id, 'busy'); } catch (_) {}
              return;
            }
            const incoming = {
              id: signal.call_id,
              peerId: signal.sender_id,
              peerName: getDisplayName(sender),
              direction: 'incoming',
              status: 'incoming',
              offer: signal.payload?.sdp,
              connectedAt: null,
            };
            callRef.current = incoming;
            setCall(incoming);
            onIncomingRef.current?.(signal.sender_id);
            return;
          }
          const current = callRef.current;
          if (!current || current.id !== signal.call_id) return;
          if (signal.signal_type === 'answer' && peerRef.current && signal.payload?.sdp) {
            const answerKey = signal.call_id;
            const activePeer = peerRef.current;
            // Duplicate Realtime/polling deliveries can race. Only apply one answer,
            // and only while this peer is waiting for its remote answer.
            if (processingAnswersRef.current.has(answerKey) || activePeer.signalingState !== 'have-local-offer') return;
            processingAnswersRef.current.add(answerKey);
            try {
              await activePeer.setRemoteDescription(new RTCSessionDescription(signal.payload.sdp));
              if (peerRef.current === activePeer) {
                setCall((prev) => prev ? { ...prev, status: 'connecting' } : prev);
              }
            } catch (error) {
              if (activePeer.signalingState !== 'stable') {
                setCallError(error?.message || 'Could not complete call setup.');
                cleanupCall();
              }
            }
          } else if (signal.signal_type === 'reject') {
            setCallError(`${current.peerName} declined the call.`);
            cleanupCall();
          } else if (signal.signal_type === 'busy') {
            setCallError(`${current.peerName} is on another call.`);
            cleanupCall();
          } else if (signal.signal_type === 'end') {
            cleanupCall();
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
 }, [sessionUser?.id]);

  useEffect(() => {
    if (!startTarget) return;
    startCall(startTarget);
    onTargetConsumed?.();
  }, [startTarget]);

  useEffect(() => {
    if (!call?.connectedAt) return undefined;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - call.connectedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [call?.connectedAt]);

  useEffect(() => () => {
    if (peerRef.current) peerRef.current.close();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const toggleMute = () => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  };
  const timeLabel = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline />
      {callError && !call && (
        <div className="fixed bottom-20 right-4 z-[80] max-w-sm rounded-xl border border-rose-400/30 bg-slate-900 px-4 py-3 text-xs text-rose-200 shadow-2xl">
          <div className="flex items-start justify-between gap-3"><span>{callError}</span><button type="button" onClick={() => setCallError('')} aria-label="Dismiss call message">✕</button></div>
        </div>
      )}
      {call && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-amber-400/40 bg-slate-800 text-2xl font-bold text-amber-300">
              {profilesById[call.peerId]?.avatar_url ? <img src={profilesById[call.peerId].avatar_url} alt="" className="h-full w-full object-cover" /> : call.peerName?.slice(0, 1)?.toUpperCase() || 'LCF'}
            </div>
            <div className="text-lg font-bold text-white">{call.peerName}</div>
            <div className="mt-1 text-sm text-slate-400">
              {call.status === 'incoming' ? 'Incoming voice call' : call.status === 'calling' ? 'Calling…' : call.status === 'ringing' ? 'Ringing…' : call.status === 'active' ? timeLabel : 'Connecting…'}
            </div>
            {callError && <div className="mt-3 text-xs text-rose-300">{callError}</div>}
            {call.status === 'incoming' ? (
              <div className="mt-7 flex justify-center gap-8">
                <button type="button" onClick={rejectCall} className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500 text-2xl text-white" aria-label="Decline call">✕</button>
                <button type="button" onClick={acceptCall} className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-2xl text-white" aria-label="Accept call">☎</button>
              </div>
            ) : (
              <div className="mt-7 flex justify-center gap-8">
                <button type="button" onClick={toggleMute} className={`flex h-14 w-14 items-center justify-center rounded-full border text-xl ${muted ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-slate-600 bg-slate-800 text-white'}`} aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}>{muted ? '🔇' : '🎙'}</button>
                <button type="button" onClick={endCall} className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500 text-2xl text-white" aria-label="End call">✕</button>
              </div>
            )}
            <div className="mt-5 text-[10px] text-slate-500">LCF voice calling • One-to-one</div>
          </div>
        </div>
      )}
    </>
  );
};

function AppContent() {
  const { showToast, showModal } = useLCFUI();
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [referralInput, setReferralInput] = useState('');
        
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const refCode = params.get('ref');

  if (refCode) {
    setReferralInput(refCode.trim());
    setAuthMode('signup');
  }
}, []);

  const [authError, setAuthError] = useState('');

  const [legalDoc, setLegalDoc] = useState(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [selectedStarterIds, setSelectedStarterIds] = useState([]);

  const [activeTab, setActiveTab] = useState('home');
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [viewingProfileId, setViewingProfileId] = useState('');
  const [profilesById, setProfilesById] = useState({});
  const [privatePayout, setPrivatePayout] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postLikes, setPostLikes] = useState([]);
  const [reels, setReels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [groups, setGroups] = useState([]);
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupBans, setGroupBans] = useState([]);
  const [reports, setReports] = useState([]);
  const [flaggedContent, setFlaggedContent] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [typingUsersByThread, setTypingUsersByThread] = useState({});
  const liveMessageChannelRef = useRef(null);
  const groupMembersRef = useRef([]);
  const groupMessagesEndRef = useRef(null);
  const dmMessagesEndRef = useRef(null);
  useEffect(() => { groupMembersRef.current = groupMembers; }, [groupMembers]);
  const [postText, setPostText] = useState('');
  const [postMediaFile, setPostMediaFile] = useState(null);
  const [postMediaPreview, setPostMediaPreview] = useState('');
  const [publishingPost, setPublishingPost] = useState(false);
  const [uploadingReel, setUploadingReel] = useState(false);

  const [selectedFriendId, setSelectedFriendId] = useState('');
  const [dmText, setDmText] = useState('');
  const [dmMediaFile, setDmMediaFile] = useState(null);
  const [dmVoiceBlob, setDmVoiceBlob] = useState(null);
  const [sendingDm, setSendingDm] = useState(false);
  const [voiceCallTarget, setVoiceCallTarget] = useState(null);

  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [viewingGroupProfileId, setViewingGroupProfileId] = useState('');

  // Keep these effects after their state declarations to avoid temporal-dead-zone errors.
  useEffect(() => {
    if (activeTab === 'groups' && selectedGroupId) {
      groupMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeTab, selectedGroupId, messages.length]);

  useEffect(() => {
    if (activeTab === 'messages' && selectedFriendId) {
      dmMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeTab, selectedFriendId, messages.length]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupPrivacy, setNewGroupPrivacy] = useState('public');
  const [newGroupAvatarFile, setNewGroupAvatarFile] = useState(null);
  const [newGroupAvatarPreview, setNewGroupAvatarPreview] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupText, setGroupText] = useState('');
  const [groupMediaFile, setGroupMediaFile] = useState(null);
  const [groupVoiceBlob, setGroupVoiceBlob] = useState(null);
  const [sendingGroupMsg, setSendingGroupMsg] = useState(false);
  const [showGroupActivity, setShowGroupActivity] = useState(false);
  const [groupEditName, setGroupEditName] = useState('');
  const [groupEditDescription, setGroupEditDescription] = useState('');
  const [groupEditAvatarFile, setGroupEditAvatarFile] = useState(null);
  const [groupEditAvatarPreview, setGroupEditAvatarPreview] = useState('');

  useEffect(() => () => { if (newGroupAvatarPreview) URL.revokeObjectURL(newGroupAvatarPreview); }, [newGroupAvatarPreview]);
  useEffect(() => () => { if (groupEditAvatarPreview) URL.revokeObjectURL(groupEditAvatarPreview); }, [groupEditAvatarPreview]);
  const [savingGroupSettings, setSavingGroupSettings] = useState(false);
  const [groupPhotoToast, setGroupPhotoToast] = useState('');
  const [inviteFriendId, setInviteFriendId] = useState('');
  
const [createdGroupInvite, setCreatedGroupInvite] = useState(null);
const [creatingGroupInvite, setCreatingGroupInvite] = useState(false);

const [groupInvitePreview, setGroupInvitePreview] = useState(null);
const [loadingGroupInvite, setLoadingGroupInvite] = useState(false);
const [groupInviteError, setGroupInviteError] = useState('');
    useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteToken = params.get('groupInvite');

    if (!inviteToken) return;

    const loadInvitation = async () => {
      setLoadingGroupInvite(true);
      setGroupInviteError('');

      try {
        const { data, error } = await supabase.rpc('preview_group_invite', {
          p_invite_token: inviteToken,
        });

        if (error) throw error;

        setGroupInvitePreview({
          ...data,
          invite_token: inviteToken,
        });
      } catch (error) {
        setGroupInviteError(error.message || 'Invalid invitation link.');
      } finally {
        setLoadingGroupInvite(false);
      }
    };

    loadInvitation();
  }, []);
  const [commentTarget, setCommentTarget] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');

  const [reportDraft, setReportDraft] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const postFileRef = useRef(null);
  const presenceChannelRef = useRef(null);

  const sessionUser = session?.user || null;
  useEffect(() => { if (typeof window !== 'undefined') window.__lcfProfilesById = profilesById; }, [profilesById]);
  const myProfile = sessionUser
    ? (profilesById[sessionUser.id] || {
        id: sessionUser.id,
        full_name: sessionUser.user_metadata?.full_name || sessionUser.user_metadata?.name || 'Member',
        username: sessionUser.user_metadata?.username || '',
        avatar_url: sessionUser.user_metadata?.avatar_url || null,
      })
    : null;
  const isLekkxygold = useMemo(
    () => isLekkxygoldProfile(myProfile, sessionUser),
    [myProfile, sessionUser]
  );

  const myDisplayName = useMemo(
    () =>
      getDisplayName(myProfile, {
        username: sessionUser?.user_metadata?.username,
        full_name: sessionUser?.user_metadata?.full_name,
      }),
    [myProfile, sessionUser]
  );

  const myPoints = Number(myProfile?.points ?? 0);
  const myPostCount = useMemo(
    () => posts.filter((p) => p.user_id === sessionUser?.id).length,
    [posts, sessionUser?.id]
  );
  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );
  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'pending').length,
    [reports]
  );

  const starterGroups = useMemo(() => {
    const matched = groups.filter((g) =>
      STARTER_GROUP_NAMES.some((name) => g.name?.toLowerCase().includes(name.toLowerCase()))
    );
    return (matched.length ? matched : groups).slice(0, 5);
  }, [groups]);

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

  const ensureCurrentUserProfile = async (user) => {
    if (!user?.id) return;
    const { data: existing, error: readError } = await supabase
      .from('profiles').select('id,full_name,username').eq('id', user.id).maybeSingle();
    if (readError) return;
    const metadata = user.user_metadata || {};
    const fullName = String(metadata.full_name || metadata.name || '').trim();
    const username = String(metadata.username || (fullName ? fullName.toLowerCase().replace(/\s+/g, '_') : '')).trim();
    // Repair only an obvious shared-owner placeholder when this user's own Auth metadata
    // contains a distinct identity. Never overwrite a normal profile edit.
    if (existing) {
      const looksLikeSharedOwner = [existing.full_name, existing.username]
        .some((value) => String(value || '').trim().toLowerCase().replace(/^@+/, '') === 'lekkxygold');
      const ownNameIsDifferent = Boolean(fullName && fullName.toLowerCase() !== 'lekkxygold');
      const ownHandleIsDifferent = Boolean(username && username.toLowerCase() !== 'lekkxygold');
      if (looksLikeSharedOwner && (ownNameIsDifferent || ownHandleIsDifferent)) {
        await supabase.from('profiles').update({
          ...(ownNameIsDifferent ? { full_name: fullName } : {}),
          ...(ownHandleIsDifferent ? { username } : {}),
        }).eq('id', user.id);
      }
      return;
    }
    const { error } = await supabase.from('profiles').insert([{
      id: user.id,
      full_name: fullName || 'Member',
      username: username || `member_${String(user.id).slice(0, 8)}`,
      referral_code: String(user.id).slice(0, 8),
      points: 0,
      is_verified: false,
      last_seen: new Date().toISOString(),
    }]);
    if (error && !String(error.message || '').toLowerCase().includes('duplicate')) {
      console.error('Could not initialize the signed-in user profile:', error);
    }
  };

const loadProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        id,
        full_name,
        username,
        avatar_url,
        cover_url,
        verified,
        is_verified,
        last_seen,
        updated_at,
        bio,
        points,
        lcf_points,
        referral_code,
        onboarding_groups_done
      `);

    if (error || !Array.isArray(data)) {
      console.error('Could not load profiles:', error);
      return;
    }

    const map = {};
    data.forEach((p) => {
      if (p?.id) map[p.id] = p;
    });

    // Load private payout details only for the signed-in user.
    if (sessionUser?.id) {
      const { data: privateProfile, error: privateError } = await supabase
        .from('profiles')
        .select('id, payout_bank_code, payout_account_number, payout_account_name')
        .eq('id', sessionUser.id)
        .maybeSingle();

      if (!privateError && privateProfile?.id) {
        map[privateProfile.id] = {
          ...map[privateProfile.id],
          ...privateProfile,
        };
      }
    }

    setProfilesById(map);
  };
  const loadPosts = async () => {
    // Fetch the complete row to support posts created by older app versions
    // whose media/content columns may differ from the current composer.
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setPosts(data);
  };
  const loadPrivatePayout = async () => {
    if (!sessionUser?.id) {
      setPrivatePayout(null);
      return;
    }

    const { data, error } = await supabase
      .from('profile_private')
      .select('payout_bank_code, payout_account_number, payout_account_name, payout_verified')
      .eq('user_id', sessionUser.id)
      .maybeSingle();

    if (error) {
      console.error('Could not load private payout details:', error);
      return;
    }

    setPrivatePayout(data || null);
  };
  const loadPostLikes = async () => {
    const { data, error } = await supabase.from('post_likes').select('*');
    if (!error && Array.isArray(data)) setPostLikes(data);
  };

  const loadReels = async () => {
    const { data, error } = await supabase.from('reels').select('*').order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setReels(data);
  };

  const loadMessages = async () => {
    if (!sessionUser?.id) return;
    const columns = 'id,sender_id,recipient_id,group_id,text,image,audio_url,media_type,is_read,read_at,created_at';
    const { data: directMessages, error: directError } = await supabase
      .from('messages')
      .select(columns)
      .or(`sender_id.eq.${sessionUser.id},recipient_id.eq.${sessionUser.id}`)
      .order('created_at', { ascending: true });
    if (directError) return;

    const { data: memberships, error: membershipError } = await supabase
      .from('group_members')
      .select('group_id')
      .eq('user_id', sessionUser.id);
    if (membershipError) {
      setMessages(Array.isArray(directMessages) ? directMessages : []);
      return;
    }

    const groupIds = [...new Set((memberships || []).map((row) => row.group_id).filter(Boolean))];
    let groupMessages = [];
    if (groupIds.length) {
      const { data, error } = await supabase
        .from('messages')
        .select(columns)
        .in('group_id', groupIds)
        .order('created_at', { ascending: true });
      if (!error && Array.isArray(data)) groupMessages = data;
    }

    const merged = [...(directMessages || []), ...groupMessages];
    const unique = Array.from(new Map(merged.map((message) => [message.id, message])).values());
    unique.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
    setMessages(unique);
  };

  const loadReactions = async () => {
    const { data, error } = await supabase.from('message_reactions').select('*');
    if (!error && Array.isArray(data)) setReactions(data);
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

  const loadGroups = async () => {
    const { data, error } = await supabase.from('groups').select('*').order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setGroups(data);
  };

  const loadGroupMembers = async () => {
    const { data, error } = await supabase.from('group_members').select('*');
    if (!error && Array.isArray(data)) setGroupMembers(data);
  };

  const loadGroupBans = async () => {
    const { data, error } = await supabase.from('group_bans').select('*');
    if (!error && Array.isArray(data)) setGroupBans(data);
  };

  const loadReports = async () => {
    const { data, error } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setReports(data);
  };

  const loadFlaggedContent = async () => {
    const { data, error } = await supabase
      .from('flagged_content')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setFlaggedContent(data);
  };

  const loadRedemptions = async (uid) => {
    if (!uid) return;
    const { data, error } = await supabase
      .from('point_redemptions')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) setRedemptions(data);
  };

  const notifyUserAndLekkxygold = async (targetUserId, type, text, includeLekkxygold = false, targetId = null) => {
    const recipients = new Set();
    if (targetUserId && targetUserId !== sessionUser?.id) recipients.add(targetUserId);
    if (includeLekkxygold) {
      Object.values(profilesById).forEach((p) => {
        if (normalizeHandle(p?.username) === 'lekkxygold' && p.id !== sessionUser?.id) {
          recipients.add(p.id);
        }
      });
    }
    for (const uid of recipients) {
      await supabase.from('notifications').insert([
        {
          id: createId('notif'),
          user_id: uid,
          actor_id: sessionUser?.id || null,
          sender_id: sessionUser?.id || null,
          type: type === 'like' || type === 'comment' ? 'post' : type === 'reel_like' ? 'reel' : type,
          target_id: targetId ? String(targetId) : null,
          message: text,
          is_read: false,
        },
      ]);
    }
  };

 const touchLastSeen = async (uid) => {
  if (!uid) return;

  const now = Date.now();
  const lastTouch = Number(localStorage.getItem(`lcf_last_seen_${uid}`) || 0);

  // Only update last_seen once every 5 minutes.
  if (now - lastTouch < 5 * 60 * 1000) return;

  const { error } = await supabase
    .from('profiles')
    .update({ last_seen: new Date(now).toISOString() })
    .eq('id', uid);

  if (!error) {
    localStorage.setItem(`lcf_last_seen_${uid}`, String(now));
  }
};
  const handleEnablePush = async () => {
    if (!sessionUser?.id) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      showModal({ title: 'Not Supported', message: 'Push notifications are not supported on this browser.', type: 'warning' });
      return;
    }
    if (!VAPID_PUBLIC_KEY) {
      showModal({ title: 'Configuration Required', message: 'Set REACT_APP_VAPID_PUBLIC_KEY in your environment to enable Web Push.', type: 'warning' });
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      showModal({ title: 'Permission Needed', message: 'Notification permission was not granted.', type: 'warning' });
      return;
    }
    const reg = await navigator.serviceWorker.register('/sw.js');
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    const json = sub.toJSON();
    await supabase.from('push_subscriptions').upsert({
      id: createId('push'),
      user_id: sessionUser.id,
      endpoint: sub.endpoint,
      p256dh: json.keys?.p256dh || '',
      auth: json.keys?.auth || '',
    });
    setPushEnabled(true);
    showToast('Lock-screen push alerts enabled!', 'success');
  };

  useEffect(() => {
    if (!sessionUser?.id) return;
    ensureCurrentUserProfile(sessionUser).then(() => loadProfiles());
    loadPrivatePayout();
    touchLastSeen(sessionUser.id);
    loadPosts();
    loadPostLikes();
    loadReels();
    loadMessages();
    loadReactions();
    loadFriendships(sessionUser.id);
    loadNotifications(sessionUser.id);
    loadGroups();
    loadGroupMembers();
    loadGroupBans();
    loadReports();
    loadFlaggedContent();
    loadRedemptions(sessionUser.id);

    supabase.rpc('claim_referral_bonus_if_eligible', { referee_id: sessionUser.id }).then(() => {});
    window.__lcfNotifyModerator = notifyUserAndLekkxygold;
    window.__lcfOwnerUserId = LCF_OWNER_USER_ID;

    const heartbeat = setInterval(() => touchLastSeen(sessionUser.id), 60000);

    const channel = supabase
      .channel(`lcf-hub-v3-${sessionUser.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => loadPosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, () => loadPostLikes())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reels' }, () => loadReels())
     .on(
  'postgres_changes',
  { event: '*', schema: 'public', table: 'profiles' },
  (payload) => {
    const profile = payload.new;
    const oldProfile = payload.old;

    if (payload.eventType === 'DELETE') {
      if (!oldProfile?.id) return;

      setProfilesById((prev) => {
        const updated = { ...prev };
        delete updated[oldProfile.id];
        return updated;
      });

      return;
    }

    if (!profile?.id) return;

    setProfilesById((prev) => ({
      ...prev,
      [profile.id]: {
        ...prev[profile.id],
        ...profile,
      },
    }));
  }
)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () =>
        loadFriendships(sessionUser.id)
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'groups' }, () => loadGroups())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members' }, () =>
        loadGroupMembers()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'group_bans' }, () => loadGroupBans())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => loadReports())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'flagged_content' }, () => loadFlaggedContent())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: incoming }) => {
        if (!incoming?.id) return;
        setMessages((prev) => prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming].sort((a,b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, () =>
        loadReactions()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${sessionUser.id}` },
        () => loadNotifications(sessionUser.id)
      )
      .subscribe();

    const liveMessageChannel = supabase.channel('lcf-live-messages-v1').on('broadcast', { event: 'new_msg' }, ({ payload }) => {
      const incoming = payload?.message;
      if (!incoming?.id || incoming.sender_id === sessionUser.id) return;
      const isDirectRecipient = !incoming.group_id && incoming.recipient_id === sessionUser.id;
      const isGroupMember = Boolean(incoming.group_id && groupMembersRef.current.some((m) => m.group_id === incoming.group_id && m.user_id === sessionUser.id));
      if (isDirectRecipient || isGroupMember) loadMessages();
    });
    liveMessageChannel.subscribe();
    liveMessageChannelRef.current = liveMessageChannel;

    const typingChannel = supabase.channel('lcf-typing').on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (!payload?.userId || payload.userId === sessionUser.id) return;
      setTypingUsersByThread((prev) => ({
        ...prev,
        [payload.threadKey]: payload.isTyping ? payload.name || 'Member' : '',
      }));
    });
    typingChannel.subscribe();
    presenceChannelRef.current = typingChannel;

    return () => {
      clearInterval(heartbeat);
      supabase.removeChannel(channel);
      supabase.removeChannel(typingChannel);
      supabase.removeChannel(liveMessageChannel);
      liveMessageChannelRef.current = null;
    };
  }, [sessionUser?.id]);

  useEffect(() => {
    const ch = presenceChannelRef.current;
    if (!ch || !sessionUser?.id) return;
    const activeThread =
      activeTab === 'messages' && selectedFriendId
        ? `dm:${[sessionUser.id, selectedFriendId].sort().join(':')}`
        : activeTab === 'groups' && selectedGroupId
        ? `grp:${selectedGroupId}`
        : '';
    if (!activeThread) return;

    ch.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId: sessionUser.id,
        name: myDisplayName,
        threadKey: activeThread,
        isTyping: Boolean(dmText.trim() || groupText.trim()),
      },
    });
  }, [dmText, groupText, activeTab, selectedFriendId, selectedGroupId, sessionUser?.id, myDisplayName]);

  // Keep this hook above all conditional returns so React's hook order stays stable.
  useEffect(() => {
    const currentGroup = groups.find((group) => group.id === selectedGroupId) || null;
    if (!currentGroup) {
      setGroupEditName('');
      setGroupEditDescription('');
      setGroupEditAvatarFile(null);
      setGroupEditAvatarPreview('');
      return;
    }
    setGroupEditName(currentGroup.name || '');
    setGroupEditDescription(currentGroup.description || '');
    setGroupEditAvatarFile(null);
    setGroupEditAvatarPreview('');
  }, [selectedGroupId, groups]);

  useEffect(() => {
    if (!sessionUser?.id || !selectedFriendId || activeTab !== 'messages') return;
    const unreadIncoming = messages.filter(
      (m) =>
        !m.group_id &&
        m.sender_id === selectedFriendId &&
        m.recipient_id === sessionUser.id &&
        !m.is_read
    );
    if (!unreadIncoming.length) return;
    const nowIso = new Date().toISOString();
    const ids = unreadIncoming.map((m) => m.id);
    setMessages((prev) =>
      prev.map((m) => (ids.includes(m.id) ? { ...m, is_read: true, read_at: nowIso } : m))
    );
    supabase.from('messages').update({ is_read: true, read_at: nowIso }).in('id', ids).then(() => {});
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
      const cleanHandle = signupName.trim().toLowerCase().replace(/\s+/g, '_') || 'member';
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: signupName.trim() || 'Member', username: cleanHandle } },
      });
      if (error) {
        setAuthError(error.message);
      } else if (data.user?.id) {
        const refCode = referralInput.trim().toLowerCase();
        const referrer = Object.values(profilesById).find(
          (p) => (p.referral_code || p.id?.slice(0, 8))?.toLowerCase() === refCode
        );
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: signupName.trim() || 'Member',
          username: cleanHandle,
          referral_code: data.user.id.slice(0, 8),
          referred_by: referrer?.id || null,
          points: 0,
          referral_bonus_awarded: false,
          onboarding_groups_done: false,
          is_verified: false,
          last_seen: new Date().toISOString(),
        });
      }
    }
  };

  const handleClaimDailyPoints = async () => {
    if (!sessionUser?.id) return;
    const { data, error } = await supabase.rpc('claim_daily_points_lagos');
    if (error) {
      showModal({ title: 'Claim Failed', message: `Claim failed: ${error.message}`, type: 'error' });
      return;
    }
    if (!data?.ok) {
      showToast('Already claimed today (Africa/Lagos time). Come back tomorrow.', 'info');
      return;
    }
    await loadProfiles();
    showToast(`Claimed +${DAILY_POINTS} daily points! Balance: ${data.points} pts.`, 'success');
  };

  const handleBuyVerifiedBadge = async () => {
    if (!sessionUser?.id) return;
    if (myPoints < VERIFIED_BADGE_COST) {
      showModal({ title: 'Insufficient Points', message: `You need ${VERIFIED_BADGE_COST} points to buy the Verified badge.`, type: 'warning' });
      return;
    }
    const { error } = await supabase
      .from('profiles')
      .update({ points: myPoints - VERIFIED_BADGE_COST, is_verified: true })
      .eq('id', sessionUser.id);
    if (error) {
      showModal({ title: 'Purchase Failed', message: `Purchase failed: ${error.message}`, type: 'error' });
      return;
    }
    await supabase.rpc('claim_referral_bonus_if_eligible', { referee_id: sessionUser.id });
    await loadProfiles();
    showToast('Verified badge unlocked!', 'success');
  };

 
  const handleVerifyPayoutAccount = async (bankCode, accountNumber) => {
    if (!BANK_RESOLVE_ENDPOINT) {
      showModal({ title: 'Configuration Required', message: 'Configure REACT_APP_BANK_RESOLVE_ENDPOINT (Paystack/Flutterwave server proxy) for auto-verification.', type: 'warning' });
      return null;
    }

    const res = await fetch(
      `${BANK_RESOLVE_ENDPOINT}?bank_code=${encodeURIComponent(bankCode)}&account_number=${encodeURIComponent(accountNumber)}`
    );

    if (!res.ok) {
      showModal({ title: 'Verification Failed', message: 'Could not verify account name.', type: 'error' });
      return null;
    }

    const payload = await res.json();
    const resolvedName = payload?.account_name || payload?.data?.account_name || '';

    if (resolvedName && sessionUser?.id) {
      const { error } = await supabase
        .from('profile_private')
        .upsert({
          user_id: sessionUser.id,
          payout_bank_code: bankCode,
          payout_account_number: accountNumber,
          payout_account_name: resolvedName,
          payout_verified: true,
          updated_at: new Date().toISOString(),
        });

      if (error) {
        showModal({ title: 'Save Failed', message: `Could not save payout details: ${error.message}`, type: 'error' });
        return null;
      }

      await loadPrivatePayout();
    }

    return { accountName: resolvedName };
  };

  const handleRequestRedeem = async (payoutSummary) => {
    if (!sessionUser?.id) return;
    const { data, error } = await supabase.rpc('redeem_points_naira', {
      payout_summary: payoutSummary,
    });
    if (error) {
      showModal({ title: 'Redemption Failed', message: `Redemption failed: ${error.message}`, type: 'error' });
      return;
    }
    if (!data?.ok) {
      if (data?.reason === 'verify_or_post_first') {
        showModal({ title: 'Eligibility Required', message: 'Publish at least 1 real post or verify your account before redeeming.', type: 'warning' });
      } else {
        showModal({ title: 'Insufficient Points', message: `Need ${REDEEM_POINTS_COST} points to redeem ₦${REDEEM_NAIRA_VALUE}.`, type: 'warning' });
      }
      return;
    }
    await notifyUserAndLekkxygold(
      null,
      'redemption',
      `${myDisplayName} requested ₦${REDEEM_NAIRA_VALUE} redemption (${payoutSummary}).`,
      true
    );
    await loadProfiles();
    await loadRedemptions(sessionUser.id);
    showToast(`Redemption requested for ₦${REDEEM_NAIRA_VALUE}.`, 'success');
  };

  const handleCompleteStarterGroups = async () => {
    if (!sessionUser?.id) return;
    for (const gid of selectedStarterIds) {
      const exists = groupMembers.some((m) => m.group_id === gid && m.user_id === sessionUser.id);
      if (!exists) {
        await supabase.from('group_members').insert([
          { id: createId('gm'), group_id: gid, user_id: sessionUser.id, role: 'member' },
        ]);
      }
    }
    await supabase
      .from('profiles')
      .update({ onboarding_groups_done: true })
      .eq('id', sessionUser.id);
    await loadGroupMembers();
    await loadProfiles();
  };

  
const handleTogglePostLike = async (post) => {
  if (!sessionUser?.id) return;

  const existing = postLikes.find(
    (l) => l.post_id === post.id && l.user_id === sessionUser.id
  );

  if (existing) {
    setPostLikes((prev) => prev.filter((l) => l.id !== existing.id));

    const { error } = await supabase
      .from('post_likes')
      .delete()
      .eq('id', existing.id);

    if (error) {
      setPostLikes((prev) =>
        prev.some((l) => l.id === existing.id) ? prev : [...prev, existing]
      );
      showToast(`Could not remove like: ${error.message}`, 'error');
    }
  } else {
    const temporaryId = createId('like');

    const temporaryRow = {
      id: temporaryId,
      post_id: post.id,
      user_id: sessionUser.id,
    };

    setPostLikes((prev) => [...prev, temporaryRow]);

    const { data: savedLike, error } = await supabase
      .from('post_likes')
      .insert({
        post_id: post.id,
        user_id: sessionUser.id,
      })
      .select()
      .single();

    if (error) {
      setPostLikes((prev) =>
        prev.filter((l) => l.id !== temporaryId)
      );
      showToast(`Could not like post: ${error.message}`, 'error');
    } else {
      setPostLikes((prev) =>
        prev.map((l) => l.id === temporaryId ? savedLike : l)
      );

      await notifyUserAndLekkxygold(
        post.user_id,
        'like',
        `${myDisplayName} liked your post.`,
        false,
        post.id
      );
    }
  }
};

 const handleSelectPostMedia = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
  const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

  const isImage = file.type.startsWith('image/');
  const isVideo = ['video/mp4', 'video/webm'].includes(file.type);

  if (!isImage && !isVideo) {
    showModal({ title: 'Unsupported File', message: 'Please select a supported image, MP4, or WebM video.', type: 'warning' });
    e.target.value = '';
    return;
  }

  const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

  if (file.size > maxSize) {
    showModal({
      title: 'File Too Large',
      message: isVideo
        ? 'Videos must not exceed 50 MB.'
        : 'Images must not exceed 10 MB.',
      type: 'warning',
    });
    e.target.value = '';
    return;
  }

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
    // Generate the post ID before moderation.
    const postId = createId('post');

    // Check the post text before uploading any media.
    await moderateLCFContent(
      'post',
      postText.trim(),
      postId
    );

    // Upload media only after Guardian approves the text.
    let uploadedUrl = null;

    if (postMediaFile) {
      const uploaded = await uploadToCloudinary(postMediaFile);
      uploadedUrl = uploaded.url;
    }

    // Publish the approved post.
    const { error } = await supabase.from('posts').insert([
      {
        id: postId,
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
      showModal({ title: 'Post Failed', message: `Failed to publish post: ${error.message}`, type: 'error' });
      return;
    }

    setPostText('');
    clearPostMedia();

    await supabase.rpc('claim_referral_bonus_if_eligible', {
      referee_id: sessionUser.id,
    });

    await loadPosts();
    await loadProfiles();

  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Post Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Failed to publish post: ${err.message}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  } finally {
    setPublishingPost(false);
  }
};

  const handleDeletePost = async (postId) => {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const handleSharePost = async (post) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?post=${encodeURIComponent(post.id)}`;
    const shareData = {
      title: `Post by ${getDisplayName(post, profilesById[post.user_id])} on LCF Hub`,
      text: post.content?.trim() || 'Check out this post on LCF Hub.',
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareData.text} ${shareUrl}`);
        showToast('Post link copied. You can share it anywhere.', 'success');
      } else {
        showModal({ title: 'Share Post Link', message: `Copy this post link:
${shareUrl}`, type: 'info' });
      }
    } catch (err) {
      if (err?.name !== 'AbortError') showToast(`Could not share this post: ${err.message}`, 'error');
    }
  };

  
const handleUploadReel = async (file, caption, allowDownloads = true) => {
  if (!sessionUser?.id || !file) return;

  // Reject oversized or unsupported files before sending anything to Cloudinary.
  const MAX_REEL_BYTES = 50 * 1024 * 1024;
  const MAX_REEL_SECONDS = 90;
  const allowedMimeTypes = ['video/mp4', 'video/webm'];
  const fileExtension = (file.name || '').split('.').pop()?.toLowerCase();
  const allowedExtensions = ['mp4', 'webm'];

  if (file.size > MAX_REEL_BYTES) {
    showModal({ title: 'Reel Too Large', message: 'This Reel is too large. Please choose a video that is 50 MB or smaller.', type: 'warning' });
    return;
  }

  if (
    !(allowedMimeTypes.includes(file.type) ||
      (!file.type && allowedExtensions.includes(fileExtension)))
  ) {
    showModal({ title: 'Unsupported Format', message: 'Unsupported video format. Please upload an MP4 or WebM video.', type: 'warning' });
    return;
  }

  // Read video metadata locally so duration is checked before upload.
  let duration;

  try {
    duration = await new Promise((resolve, reject) => {
      const previewUrl = URL.createObjectURL(file);
      const video = document.createElement('video');

      const cleanup = () => {
        URL.revokeObjectURL(previewUrl);
        video.removeAttribute('src');
        video.load();
      };

      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        const seconds = video.duration;
        cleanup();
        resolve(seconds);
      };

      video.onerror = () => {
        cleanup();
        reject(
          new Error('The video could not be read. Please choose a valid MP4 or WebM file.')
        );
      };

      video.src = previewUrl;
    });
  } catch (err) {
    showModal({ title: 'Video Validation Failed', message: err.message || 'Could not validate this video.', type: 'error' });
    return;
  }

  if (!Number.isFinite(duration) || duration <= 0) {
    showModal({ title: 'Invalid Video', message: 'This video has an invalid duration. Please choose another video.', type: 'warning' });
    return;
  }

  if (duration > MAX_REEL_SECONDS) {
    showModal({ title: 'Reel Too Long', message: 'Reels can be up to 90 seconds long. Please trim this video and try again.', type: 'warning' });
    return;
  }

  setUploadingReel(true);

  try {
    // Generate the Reel ID and moderate its caption before uploading.
    const reelId = createId('reel');

    await moderateLCFContent(
      'reel',
      caption || '',
      reelId
    );

    // Upload only after Guardian approves the caption.
    const uploaded = await uploadToCloudinary(file, 'video');
    const streamedUrl = toCloudinary720p(uploaded.url);

    const { error } = await supabase.from('reels').insert([
      {
        id: reelId,
        user_id: sessionUser.id,
        user: myDisplayName,
        caption: caption || '',
        url: streamedUrl,
        isvideo: true,
        likes_count: 0,
        comments_count: 0,
        allow_downloads: allowDownloads !== false,
      },
    ]);

    if (error) {
      showModal({ title: 'Reel Upload Failed', message: `Failed to publish reel: ${error.message}`, type: 'error' });
      return;
    }

    await loadReels();

  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Reel Upload Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Reel upload failed: ${err.message}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  } finally {
    setUploadingReel(false);
  }
};

const handleUpdateReel = async (reelId, changes) => {
  if (!sessionUser?.id) return;

  try {
    // Moderate the new caption before saving changes.
    await moderateLCFContent(
      'reel',
      changes.caption || '',
      reelId
    );

    const { data, error } = await supabase
      .from('reels')
      .update({
        caption: changes.caption,
        allow_downloads: changes.allow_downloads !== false,
      })
      .eq('id', reelId)
      .eq('user_id', sessionUser.id)
      .select('*')
      .single();

    if (error) {
      showModal({ title: 'Update Failed', message: `Could not update Reel: ${error.message}`, type: 'error' });
      return;
    }

    setReels((prev) =>
      prev.map((item) =>
        item.id === reelId ? { ...item, ...data } : item
      )
    );
  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Update Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Could not update Reel: ${err.message}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  }
};


  const handleLikeReel = async (reel) => {
    const nextCount = (reel.likes_count || 0) + 1;
    setReels((prev) => prev.map((r) => (r.id === reel.id ? { ...r, likes_count: nextCount } : r)));
    await supabase.from('reels').update({ likes_count: nextCount }).eq('id', reel.id);
    await notifyUserAndLekkxygold(reel.user_id, 'reel_like', `${myDisplayName} liked your reel.`, false, reel.id);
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

  try {
    const commentId = createId('cmt');

    await moderateLCFContent(
      'comment',
      commentInput.trim(),
      commentId
    );

    const payload = {
      id: commentId,
      target_id: commentTarget.item.id,
      target_type: commentTarget.kind,
      user_id: sessionUser.id,
      author_name: myDisplayName,
      content: commentInput.trim(),
    };

    const { error } = await supabase
      .from('comments')
      .insert([payload]);

    if (error) {
      showModal({ title: 'Comment Failed', message: `Failed to publish comment: ${error.message}`, type: 'error' });
      return;
    }

    setComments((prev) => [...prev, payload]);
    setCommentInput('');

    await notifyUserAndLekkxygold(
      commentTarget.item.user_id,
      'comment',
      `${myDisplayName} commented on your ${commentTarget.kind}.`,
      false,
      commentTarget.item.id
    );
  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Comment Blocked', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Comment was not published: ${err.message}`, type: 'warning' });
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
      { id: createId('fr'), user_id: sessionUser.id, friend_id: targetUserId, status: 'pending' },
    ]);
    if (error) {
      showModal({ title: 'Request Failed', message: `Failed to send friend request: ${error.message}`, type: 'error' });
      return;
    }
    await loadFriendships(sessionUser.id);
    await notifyUserAndLekkxygold(targetUserId, 'friend_request', `${myDisplayName} sent you a friend request.`, false, targetUserId);
  };

  const handleAcceptFriendRequest = async (requestRow) => {
    const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', requestRow.id);
    if (!error) {
      await loadFriendships(sessionUser.id);
      await notifyUserAndLekkxygold(requestRow.user_id, 'friend_accepted', `${myDisplayName} accepted your friend request.`);
    }
  };

  const handleDeclineFriendRequest = async (requestRow) => {
    const { error } = await supabase.from('friendships').delete().eq('id', requestRow.id);
    if (!error) await loadFriendships(sessionUser.id);
  };

  const handleToggleReaction = async (messageId, emoji) => {
    if (!sessionUser?.id) return;
    const existing = reactions.find(
      (r) => r.message_id === messageId && r.user_id === sessionUser.id && r.emoji === emoji
    );
    if (existing) {
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
      await supabase.from('message_reactions').delete().eq('id', existing.id);
    } else {
      const row = { id: createId('rxn'), message_id: messageId, user_id: sessionUser.id, emoji };
      setReactions((prev) => [...prev, row]);
      await supabase.from('message_reactions').insert([row]);
    }
  };

  const handleSendDirectMessage = async (e) => {
    e.preventDefault();
    if (!sessionUser?.id || !selectedFriendId) return;
    if (!dmText.trim() && !dmMediaFile && !dmVoiceBlob) return;
    setSendingDm(true);
    try {
      let imageUrl = null;
      let audioUrl = null;
      let mediaType = 'text';
      if (dmMediaFile) {
        const up = await uploadToCloudinary(dmMediaFile);
        imageUrl = up.url;
        mediaType = up.resourceType;
      }
      if (dmVoiceBlob) {
        const up = await uploadToCloudinary(dmVoiceBlob, 'video');
        audioUrl = up.url;
        mediaType = 'audio';
      }
      const payload = {
        id: createId('msg'),
        sender_id: sessionUser.id,
        recipient_id: selectedFriendId,
        group_id: null,
        text: dmText.trim(),
        image: imageUrl,
        audio_url: audioUrl,
        media_type: mediaType,
        is_read: false,
      };
      const { data, error } = await supabase.from('messages').insert([payload]).select().single();
      if (error) {
        showModal({ title: 'Message Failed', message: `Failed to send message: ${error.message}`, type: 'error' });
        return;
      }
      const saved = data || payload;
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      liveMessageChannelRef.current?.send({ type: 'broadcast', event: 'new_msg', payload: { message: { id: saved.id, sender_id: saved.sender_id, recipient_id: saved.recipient_id, group_id: saved.group_id } } });
      setDmText('');
      setDmMediaFile(null);
      setDmVoiceBlob(null);
      await notifyUserAndLekkxygold(selectedFriendId, 'message', `${myDisplayName} sent you a message.`, false, saved.id);
    } catch (err) {
      showModal({ title: 'Message Failed', message: `Failed to send message: ${err.message}`, type: 'error' });
    } finally {
      setSendingDm(false);
    }
  };

  
const handleCreateGroup = async (e) => {
  e.preventDefault();

  if (!sessionUser?.id || !newGroupName.trim() || creatingGroup) return;

  setCreatingGroup(true);

  try {
    const groupId = createId('grp');

    // Check the group name and description before uploading its avatar.
    await moderateLCFContent(
      'group_content',
      `${newGroupName.trim()}\n${newGroupDesc.trim()}`,
      groupId
    );

    let avatarUrl = null;

    if (newGroupAvatarFile) {
      const uploaded = await uploadToCloudinary(newGroupAvatarFile, 'image');
      avatarUrl = uploaded?.secure_url || uploaded?.url;

      if (!avatarUrl) {
        throw new Error('The image upload did not return a usable URL.');
      }
    }

    const groupRecord = {
      id: groupId,
      name: newGroupName.trim(),
      description: newGroupDesc.trim(),
      avatar_url: avatarUrl,
      privacy: newGroupPrivacy,
      creator_id: sessionUser.id,
      max_members: MAX_GROUP_MEMBERS,
    };

    const { data: savedGroup, error } = await supabase
      .from('groups')
      .insert([groupRecord])
      .select('*')
      .single();

    if (error) {
      throw new Error(
        `Could not save the group (check groups.avatar_url and RLS): ${error.message}`
      );
    }

    const persistedGroup = savedGroup || groupRecord;

    const { error: memberError } = await supabase
      .from('group_members')
      .insert([
        {
          id: createId('gm'),
          group_id: groupId,
          user_id: sessionUser.id,
          role: 'admin',
        },
      ]);

    if (memberError) throw memberError;

    setGroups((prev) => [
      persistedGroup,
      ...prev.filter((g) => g.id !== groupId),
    ]);

    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupAvatarFile(null);
    setNewGroupAvatarPreview('');
    setSelectedGroupId(groupId);

    await loadGroups();
    await loadGroupMembers();

    showToast('Group created successfully!', 'success');

  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Create Group Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Failed to create group: ${err.message || err}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  } finally {
    setCreatingGroup(false);
  }
};

  
const handleSaveGroupSettings = async (e) => {
  e.preventDefault();

  if (!selectedGroup?.id || !isGroupAdminOrMod) return;

  if (!groupEditName.trim()) {
    showToast('Enter a group name.', 'warning');
    return;
  }

  setSavingGroupSettings(true);

  try {
    await moderateLCFContent(
      'group_content',
      `${groupEditName.trim()}\n${groupEditDescription.trim()}`,
      selectedGroup.id
    );

    let avatarUrl = selectedGroup.avatar_url || null;

    if (groupEditAvatarFile) {
      const uploaded = await uploadToCloudinary(groupEditAvatarFile, 'image');
      avatarUrl = uploaded?.secure_url || uploaded?.url;

      if (!avatarUrl) {
        throw new Error('The image upload did not return a usable URL.');
      }
    }

    const updates = {
      name: groupEditName.trim(),
      description: groupEditDescription.trim(),
      avatar_url: avatarUrl,
    };

    const { data: savedGroup, error } = await supabase
      .from('groups')
      .update(updates)
      .eq('id', selectedGroup.id)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Could not save group changes: ${error.message}`);
    }

    if (!savedGroup) {
      const { data: visibleGroup, error: verifyError } = await supabase
        .from('groups')
        .select('id, name, description, avatar_url')
        .eq('id', selectedGroup.id)
        .maybeSingle();

      if (verifyError || !visibleGroup) {
        throw new Error(
          'No updated group row was returned. Check that this group exists, that your account is its admin/owner, and that the groups SELECT and UPDATE RLS policies allow this account.'
        );
      }
    }

    const updatedGroup = savedGroup || { ...selectedGroup, ...updates };

    setGroups((prev) =>
      prev.map((g) =>
        g.id === selectedGroup.id ? { ...g, ...updatedGroup } : g
      )
    );

    setGroupEditAvatarFile(null);
    setGroupEditAvatarPreview('');

    await loadGroups();

    setGroupPhotoToast(
      groupEditAvatarFile ? 'Group photo updated!' : 'Group settings updated!'
    );

    window.setTimeout(() => setGroupPhotoToast(''), 3200);

  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Update Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Could not update group settings: ${err.message || err}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  } finally {
    setSavingGroupSettings(false);
  }
};

  const handleJoinGroup = async (group) => {
    if (!sessionUser?.id) return;
    const isBanned = groupBans.some((b) => b.group_id === group.id && b.user_id === sessionUser.id);
    if (isBanned) {
      showModal({ title: 'Access Denied', message: 'You are banned from this group.', type: 'error' });
      return;
    }
    const count = groupMembers.filter((m) => m.group_id === group.id).length;
    const capacity = group.max_members || MAX_GROUP_MEMBERS;
    if (count >= capacity) {
      showModal({ title: 'Group Full', message: `This group has reached its ${capacity}-member limit.`, type: 'warning' });
      return;
    }
    const { error } = await supabase.from('group_members').insert([
      { id: createId('gm'), group_id: group.id, user_id: sessionUser.id, role: isLekkxygold ? 'moderator' : 'member' },
    ]);
    if (error) {
      showModal({ title: 'Join Failed', message: `Failed to join group: ${error.message}`, type: 'error' });
      return;
    }
    setSelectedGroupId(group.id);
    await loadGroupMembers();
  };

  const handleAddFriendToGroup = async (e) => {
    e.preventDefault();
    if (!selectedGroupId || !inviteFriendId) return;
    const isBanned = groupBans.some((b) => b.group_id === selectedGroupId && b.user_id === inviteFriendId);
    if (isBanned) {
      showModal({ title: 'Cannot Add Member', message: 'That friend is banned from this group.', type: 'warning' });
      return;
    }
    const count = groupMembers.filter((m) => m.group_id === selectedGroupId).length;
    if (count >= MAX_GROUP_MEMBERS) {
      showModal({ title: 'Group Full', message: `Group reached ${MAX_GROUP_MEMBERS} members.`, type: 'warning' });
      return;
    }
    const { error } = await supabase.from('group_members').insert([
      { id: createId('gm'), group_id: selectedGroupId, user_id: inviteFriendId, role: 'member' },
    ]);
    if (error) {
      showModal({ title: 'Add Failed', message: `Could not add friend: ${error.message}`, type: 'error' });
      return;
    }
    setInviteFriendId('');
    await loadGroupMembers();
  };

    const handleCreateGroupInvite = async () => {
    if (!selectedGroupId) {
      showToast('Select a group first.', 'warning');
      return;
    }

    setCreatingGroupInvite(true);

    try {
      const { data, error } = await supabase.rpc('create_group_invite', {
        p_group_id: selectedGroupId,
        p_expires_in_days: 30,
        p_max_uses: null,
      });

      if (error) throw error;

      const inviteLink =
        `${window.location.origin}/?groupInvite=${encodeURIComponent(data.invite_token)}`;

      setCreatedGroupInvite({
        ...data,
        invite_link: inviteLink,
      });

    } catch (error) {
      showModal({ title: 'Invitation Error', message: `Could not create invitation: ${error.message}`, type: 'error' });
    } finally {
      setCreatingGroupInvite(false);
    }
  };

    const handleAcceptGroupInvite = async () => {
    if (!groupInvitePreview?.invite_token) {
      showModal({ title: 'Invalid Invitation', message: 'Invalid group invitation.', type: 'error' });
      return;
    }

    if (!sessionUser?.id) {
      showModal({ title: 'Sign In Required', message: 'Please log in or create an LCF account to join this group.', type: 'info' });
      return;
    }

    setLoadingGroupInvite(true);

    try {
      const { data, error } = await supabase.rpc('redeem_group_invite', {
        p_invite_token: groupInvitePreview.invite_token,
        p_invite_code: null,
      });

      if (error) throw error;

      await loadGroupMembers();
      await loadGroups();

      setSelectedGroupId(data.group_id);
      setActiveTab('groups');
      setGroupInvitePreview(null);

      const url = new URL(window.location.href);
      url.searchParams.delete('groupInvite');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);

      showToast(
        data.already_member
          ? `You are already a member of ${data.group_name}.`
          : `Welcome! You have joined ${data.group_name}.`,
        'success'
      );
    } catch (error) {
      showModal({ title: 'Join Failed', message: `Could not join group: ${error.message}`, type: 'error' });
    } finally {
      setLoadingGroupInvite(false);
    }
  };

  const handleRemoveGroupMember = async (memberRow) => {
    await supabase.from('group_members').delete().eq('id', memberRow.id);
    await loadGroupMembers();
  };

  const handleBanGroupMember = async (memberRow) => {
    await supabase.from('group_bans').insert([
      {
        id: createId('ban'),
        group_id: memberRow.group_id,
        user_id: memberRow.user_id,
        banned_by: sessionUser.id,
        reason: 'Banned by group admin/moderator',
      },
    ]);
    await supabase.from('group_members').delete().eq('id', memberRow.id);
    await loadGroupBans();
    await loadGroupMembers();
  };

 
const handleSendGroupMessage = async (e) => {
  e.preventDefault();

  if (!sessionUser?.id || !selectedGroupId) return;
  if (!groupText.trim() && !groupMediaFile && !groupVoiceBlob) return;

  setSendingGroupMsg(true);

  try {
    const messageId = createId('gmsg');

    // Moderate group text before uploading any media.
    await moderateLCFContent(
      'group_content',
      groupText.trim(),
      messageId
    );

    let imageUrl = null;
    let audioUrl = null;
    let mediaType = 'text';

    if (groupMediaFile) {
      const up = await uploadToCloudinary(groupMediaFile);
      imageUrl = up.url;
      mediaType = up.resourceType;
    }

    if (groupVoiceBlob) {
      const up = await uploadToCloudinary(groupVoiceBlob, 'video');
      audioUrl = up.url;
      mediaType = 'audio';
    }

    const payload = {
      id: messageId,
      sender_id: sessionUser.id,
      recipient_id: null,
      group_id: selectedGroupId,
      text: groupText.trim(),
      image: imageUrl,
      audio_url: audioUrl,
      media_type: mediaType,
      is_read: false,
    };

    const { data, error } = await supabase
      .from('messages')
      .insert([payload])
      .select()
      .single();

    if (error) {
      showModal({ title: 'Message Failed', message: `Failed to send group message: ${error.message}`, type: 'error' });
      return;
    }

    const saved = data || payload;

    setMessages((prev) =>
      prev.some((m) => m.id === saved.id)
        ? prev
        : [...prev, saved]
    );

    liveMessageChannelRef.current?.send({
      type: 'broadcast',
      event: 'new_msg',
      payload: {
        message: {
          id: saved.id,
          sender_id: saved.sender_id,
          recipient_id: saved.recipient_id,
          group_id: saved.group_id,
        },
      },
    });

    const currentGroupMembers = groupMembersRef.current.filter(
      (member) => member.group_id === selectedGroupId
    );
    for (const member of currentGroupMembers) {
      if (member.user_id !== sessionUser.id) {
        await notifyUserAndLekkxygold(
          member.user_id,
          'group',
          `${myDisplayName} sent a message in ${selectedGroup?.name || 'your group'}.`,
          false,
          selectedGroupId
        );
      }
    }

    setGroupText('');
    setGroupMediaFile(null);
    setGroupVoiceBlob(null);

  } catch (err) {
    showModal({ title: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'Flagged & Forwarded' : 'Message Failed', message: err?.code === 'GUARDIAN_FLAGGED_STORED' ? err.message : `Failed to send group message: ${err.message}`, type: err?.code === 'GUARDIAN_FLAGGED_STORED' ? 'warning' : 'error' });
  } finally {
    setSendingGroupMsg(false);
  }
};
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!sessionUser?.id || !reportDraft || !reportReason.trim()) return;
    setSubmittingReport(true);
    try {
      const payload = {
        id: createId('rep'),
        reporter_id: sessionUser.id,
        target_type: reportDraft.targetType,
        target_id: reportDraft.targetId,
        target_user_id: reportDraft.targetUserId || null,
        group_id: reportDraft.groupId || null,
        reason: reportReason.trim(),
        forwarded_to: 'lekkxygold',
        status: 'pending',
      };
      const { error } = await supabase.from('reports').insert([payload]);
      if (error) {
        showModal({ title: 'Report Failed', message: `Failed to submit report: ${error.message}`, type: 'error' });
        return;
      }
      await notifyUserAndLekkxygold(
        null,
        'report',
        `New ${reportDraft.targetType} report forwarded to @lekkxygold: "${reportReason.trim()}"`,
        true
      );
      setReportDraft(null);
      setReportReason('');
      await loadReports();
      showToast('Report forwarded to a moderator for review.', 'success');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleModerationAction = async (report, nextStatus, deleteTarget = false) => {
    if (!isLekkxygold) return;
    if (deleteTarget) {
      if (report.target_type === 'post') await supabase.from('posts').delete().eq('id', report.target_id);
      else if (report.target_type === 'reel') await supabase.from('reels').delete().eq('id', report.target_id);
      else if (report.target_type === 'private_chat' || report.target_type === 'group_chat') {
        await supabase.from('messages').delete().eq('id', report.target_id);
      }
    }
    await supabase.from('reports').update({ status: nextStatus }).eq('id', report.id);
    await loadReports();
    await loadPosts();
    await loadReels();
    await loadMessages();
  };

  const handleFlaggedAction = async (flag, nextStatus, deleteTarget = false) => {
    if (!isLekkxygold) return;
    if (deleteTarget && flag.content_id) {
      if (flag.content_type === 'post') await supabase.from('posts').delete().eq('id', flag.content_id);
      else if (flag.content_type === 'reel') await supabase.from('reels').delete().eq('id', flag.content_id);
      else if (flag.content_type === 'comment') await supabase.from('comments').delete().eq('id', flag.content_id);
      else if (flag.content_type === 'group_content' || flag.content_type === 'message') {
        await supabase.from('messages').delete().eq('id', flag.content_id);
      }
    }
    await supabase.from('flagged_content').update({ status: nextStatus }).eq('id', flag.id);
    await supabase
      .from('reports')
      .update({ status: nextStatus })
      .eq('target_id', flag.id)
      .eq('status', 'pending');
    if (flag.content_id) {
      await supabase
        .from('reports')
        .update({ status: nextStatus })
        .eq('target_id', flag.content_id)
        .eq('status', 'pending');
    }
    await loadFlaggedContent();
    await loadReports();
    await loadPosts();
    await loadReels();
    await loadMessages();
  };

  const handleMarkNotificationRead = async (notif) => {
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
    await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id);
    const kind = String(notif.type || '').toLowerCase();
    const targetId = notif.target_id;
    const senderId = notif.sender_id || notif.actor_id;
    if (kind === 'message' || kind === 'dm') {
      if (senderId) openChatWith(senderId);
    } else if (kind === 'friend_request' || kind === 'friend-request') {
      if (senderId) openPublicProfile(senderId); else setActiveTab('friends');
    } else if (kind.includes('reel')) {
      setActiveTab('reels');
      if (targetId) window.setTimeout(() => document.getElementById(`reel-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
    } else if (kind.includes('group')) {
      if (targetId) setSelectedGroupId(targetId);
      setActiveTab('groups');
    } else if (kind === 'like' || kind === 'comment' || kind.includes('post')) {
      setActiveTab('home');
      if (targetId) window.setTimeout(() => document.getElementById(`post-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 180);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!sessionUser?.id) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', sessionUser.id).eq('is_read', false);
  };

  const handleSaveProfile = async (updates) => {
    if (!sessionUser?.id) return;
    const { error } = await supabase.from('profiles').upsert({
      id: sessionUser.id,
      ...updates,
      last_seen: new Date().toISOString(),
    });
    if (error) {
      showModal({ title: 'Profile Update Failed', message: `Failed to update profile: ${error.message}`, type: 'error' });
      return;
    }
    await supabase.rpc('claim_referral_bonus_if_eligible', { referee_id: sessionUser.id });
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
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#0b0f17] text-white flex items-center justify-center p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <form
          onSubmit={handleAuthSubmit}
          className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4"
        >
          <div className="text-xl font-bold text-amber-400">LCF HUB</div>
          <div className="text-xs text-slate-400">
            {authMode === 'login' ? 'Sign in to your account' : 'Create your LCF Hub account'}
          </div>
          {authMode === 'signup' && (
            <>
              <input
                type="text"
                required
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="Display name or username"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value)}
                placeholder="Referral code (optional, +80 pts after post/verify)"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
              />
            </>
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
          
{authMode === 'login' && (
  <div className="flex justify-end">
    <button
      type="button"
      onClick={async () => {
        if (!email.trim()) {
          showToast('Enter your email address first.', 'warning');
          return;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: `${window.location.origin}/` }
        );

        if (error) {
          showModal({ title: 'Password Reset Failed', message: `Password reset failed: ${error.message}`, type: 'error' });
        } else {
          showModal({ title: 'Check Your Email', message: 'Password reset instructions have been sent to your email.', type: 'success' });
        }
      }}
      className="text-xs text-amber-400 hover:text-amber-300 font-medium"
    >
      Forgot Password?
    </button>
  </div>
)}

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
          <div className="flex items-center justify-center gap-4 pt-2 text-[11px] text-slate-400 border-t border-slate-800">
            <button type="button" onClick={() => setLegalDoc('tos')} className="hover:text-amber-400 underline">
              Terms of Service
            </button>
            <span>•</span>
            <button type="button" onClick={() => setLegalDoc('privacy')} className="hover:text-amber-400 underline">
              Privacy Policy
            </button>
          </div>
        </form>
        <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
      </div>
    );
  }

  const allProfiles = Object.values(profilesById).filter((p) => p.id !== sessionUser.id);
  const incomingRequests = friendships.filter(
    (f) => f.status === 'pending' && f.friend_id === sessionUser.id
  );
  const acceptedFriendIds = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => (f.user_id === sessionUser.id ? f.friend_id : f.user_id));
  const acceptedFriends = allProfiles.filter((p) => acceptedFriendIds.includes(p.id));
  const filteredDirectoryProfiles = allProfiles.filter((person) => {
    const query = directoryQuery.trim().toLowerCase();
    if (!query) return true;
    return [person.full_name, person.username, person.user_name, person.bio]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const openPublicProfile = (userId) => {
    if (!userId) return;
    setViewingProfileId(userId);
    setActiveTab('profile');
  };

  const selectedPartner = selectedFriendId ? profilesById[selectedFriendId] : null;
  const threadMessages = messages.filter(
    (m) =>
      !m.group_id &&
      ((m.sender_id === sessionUser.id && m.recipient_id === selectedFriendId) ||
        (m.sender_id === selectedFriendId && m.recipient_id === sessionUser.id))
  );
  const lastThreadMessage = threadMessages[threadMessages.length - 1] || null;
  const dmTypingName = typingUsersByThread[`dm:${[sessionUser.id, selectedFriendId].sort().join(':')}`] || '';

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || null;
  const viewingGroupProfile = groups.find((g) => g.id === viewingGroupProfileId) || null;
  const viewingGroupMembers = groupMembers.filter((gm) => gm.group_id === viewingGroupProfileId);
  const viewingGroupIsMember = viewingGroupMembers.some((gm) => gm.user_id === sessionUser.id);
  const viewingGroupIsBanned = groupBans.some((b) => b.group_id === viewingGroupProfileId && b.user_id === sessionUser.id);
  const selectedGroupMembers = groupMembers.filter((gm) => gm.group_id === selectedGroupId);
  const myGroupMembership = selectedGroupMembers.find((gm) => gm.user_id === sessionUser.id);
  const isGroupAdminOrMod =
    isLekkxygold ||
    selectedGroup?.creator_id === sessionUser.id ||
    ['admin', 'moderator', 'owner'].includes(String(myGroupMembership?.role || '').toLowerCase());
  const groupMessages = messages.filter((m) => m.group_id === selectedGroupId);
  const grpTypingName = typingUsersByThread[`grp:${selectedGroupId}`] || '';

  const showStarterOnboarding =
    Boolean(myProfile) && !myProfile.onboarding_groups_done && starterGroups.length > 0;

  const renderReactionsBar = (messageId, mine) => {
    const msgRxns = reactions.filter((r) => r.message_id === messageId);
    return (
      <div className="flex flex-wrap items-center gap-1 pt-1">
        {REACTION_EMOJIS.map((emoji) => {
          const count = msgRxns.filter((r) => r.emoji === emoji).length;
          const active = msgRxns.some((r) => r.emoji === emoji && r.user_id === sessionUser.id);
          return (
            <button
              key={emoji}
              type="button"
              onClick={() => handleToggleReaction(messageId, emoji)}
              className={`px-1.5 py-0.5 rounded-full text-[10px] border ${
                active
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : mine
                  ? 'border-slate-900/30 bg-slate-950/15 text-slate-950'
                  : 'border-slate-700 bg-slate-950/60 text-slate-200'
              }`}
            >
              {emoji}
              {count > 0 ? ` ${count}` : ''}
            </button>
          );
        })}
      </div>
    );
  };

  const renderMessageMedia = (m) => (
    <>
      {m.image && (
        <div className="lcf-protected-media relative inline-block max-w-full overflow-hidden rounded-xl" onContextMenu={(event) => event.preventDefault()}>
          {isVideoUrl(m.image, m) ? (
            <video src={toCloudinaryWatermarked(toCloudinary720p(m.image), 'video')} controls controlsList="nodownload noplaybackrate" disablePictureInPicture disableRemotePlayback playsInline preload="none" onContextMenu={(event) => event.preventDefault()} className="rounded-xl max-h-56 w-full object-cover bg-black" />
          ) : (
            <img src={toCloudinaryWatermarked(m.image, 'image')} alt="Attachment" draggable="false" className="rounded-xl max-h-56 w-full object-cover" />
          )}
          <WatermarkOverlay />
        </div>
      )}
      {m.audio_url && <audio controls src={m.audio_url} className="w-full max-w-[240px] h-9" />}
      {m.text && <div className="break-words">{m.text}</div>}
    </>
  );

  return (
    <div
      className="lcf-shell min-h-screen w-full max-w-full overflow-x-hidden bg-[#0F172A] text-slate-100 flex flex-col md:flex-row"
      onContextMenu={(event) => {
        if (event.target?.closest?.('img, video, .lcf-protected-media')) event.preventDefault();
      }}
    >
      <style>{`
        .lcf-shell img,.lcf-shell video{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
        .lcf-shell{background:radial-gradient(ellipse at 50% -15%,rgba(245,158,11,.10),transparent 42%),#0F172A;font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,sans-serif}
        .lcf-shell button,.lcf-shell a{transition:background-color .18s ease,border-color .18s ease,color .18s ease,transform .18s ease}
        .lcf-topbar{background:rgba(15,23,42,.88);backdrop-filter:blur(18px);border-bottom:1px solid #334155}
        .lcf-bottomnav{background:rgba(10,16,30,.97);backdrop-filter:blur(22px);border-top:1px solid rgba(148,163,184,.18);padding:6px 7px calc(6px + env(safe-area-inset-bottom));box-shadow:0 -12px 32px rgba(2,6,23,.28)}
        .lcf-bottomnav button{min-height:57px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex:1;color:#8492a8;font-size:10px;font-weight:700;letter-spacing:.01em;border-radius:15px;margin:0 2px;position:relative}
        .lcf-bottomnav button .lcf-navicon{width:36px;height:29px;display:grid;place-items:center;border-radius:11px;transition:all .2s ease}
        .lcf-bottomnav button.active{color:#FBBF24}
        .lcf-bottomnav button.active .lcf-navicon{background:rgba(245,158,11,.16);color:#FBBF24;box-shadow:0 4px 14px rgba(245,158,11,.10);transform:translateY(-1px)}
        .lcf-bottomnav button.active:after{content:'';position:absolute;bottom:1px;width:4px;height:4px;border-radius:50%;background:#F59E0B}
        .lcf-main{width:100%;max-width:760px;margin:0 auto}
        .lcf-chip{white-space:nowrap;border:1px solid #334155;background:#1E293B;border-radius:999px;padding:8px 12px;font-size:12px;color:#E2E8F0}
        .lcf-chat-panel{background:linear-gradient(180deg,rgba(30,41,59,.82),rgba(15,23,42,.94));border:1px solid rgba(71,85,105,.55);border-radius:22px;overflow:hidden;box-shadow:0 18px 50px rgba(2,6,23,.18)}
        .lcf-chat-list{background:rgba(2,6,23,.28)}
        .lcf-chat-row{border:1px solid transparent;transition:all .18s ease}
        .lcf-chat-row:hover{background:rgba(51,65,85,.45);border-color:rgba(148,163,184,.12)}
        .lcf-chat-row.selected{background:rgba(245,158,11,.10);border-color:rgba(245,158,11,.25)}
        .lcf-chat-thread{background:radial-gradient(ellipse at 50% 0%,rgba(245,158,11,.055),transparent 50%),rgba(2,6,23,.16)}
        .lcf-message-bubble{box-shadow:0 5px 16px rgba(2,6,23,.12);line-height:1.45}
        @media(min-width:768px){.lcf-main{max-width:820px}.lcf-bottomnav{display:none!important}}
        @media(max-width:767px){.lcf-main{padding-bottom:calc(82px + env(safe-area-inset-bottom))}.lcf-chat-panel{min-height:calc(100dvh - 154px)}.lcf-chat-thread{min-height:48vh}.lcf-chat-thread:has(.lcf-message-bubble){min-height:calc(100dvh - 160px)}.lcf-chat-thread .overflow-y-auto{overscroll-behavior:contain;scrollbar-width:thin}}
      `}</style>
      <header className="lcf-topbar fixed top-0 left-0 right-0 z-30 h-[68px] flex items-center justify-between px-4 md:pl-72 md:pr-8">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 grid place-items-center font-black text-sm shadow-lg shadow-amber-500/10">LC</div>
          <div><div className="font-extrabold tracking-tight text-white">LCF Hub</div><div className="text-[10px] text-slate-400 -mt-0.5">Connect. Chat. Stay Connected.</div></div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setActiveTab('wallet')} className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-300">{myPoints} PTS <span className="text-amber-100/70">(₦{(myPoints * 0.5).toLocaleString('en-NG',{maximumFractionDigits:1})})</span></button>
          <button type="button" aria-label="Notifications" onClick={() => setActiveTab('notifications')} className="relative grid place-items-center w-10 h-10 rounded-full border border-slate-700 bg-slate-800/90 text-slate-200 hover:border-amber-400/50 hover:text-amber-300"><Bell size={18} strokeWidth={2.1}/>{unreadNotificationsCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-slate-800"/>}</button>
          <button type="button" aria-label="Settings" title="Settings" onClick={() => setActiveTab('settings')} className={`grid place-items-center w-10 h-10 rounded-full border ${activeTab === 'settings' ? 'border-amber-400 bg-amber-400/15 text-amber-300' : 'border-slate-700 bg-slate-800/90 text-slate-200'} hover:border-amber-400/50 hover:text-amber-300`}><Settings size={18} strokeWidth={2.1}/></button>
          <button type="button" aria-label="Profile" onClick={() => setActiveTab('profile')} className="w-9 h-9 rounded-full overflow-hidden border border-slate-600 bg-slate-700">{myProfile?.avatar_url ? <img src={myProfile.avatar_url} alt="Profile" className="w-full h-full object-cover"/> : <span className="text-xs font-bold">{myDisplayName.slice(0,1).toUpperCase()}</span>}</button>
        </div>
      </header>
      <aside className="hidden md:flex w-64 shrink-0 fixed left-0 top-[68px] bottom-0 border-r border-slate-800 bg-slate-900/70 p-4 flex-col justify-between gap-3 overflow-y-auto">
        <div className="space-y-4 min-w-0">
          <div className="flex items-center justify-between">
            <div className="text-xl font-extrabold tracking-wide text-amber-400">LCF HUB</div>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">
              {myPoints} pts
            </span>
          </div>
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto max-w-full pb-1" aria-label="Main navigation">
            {[
              ['home', 'Home', 0, Home],
              ['reels', 'Reels', 0, Clapperboard],
              ['groups', `Groups (${groups.length})`, 0, UsersRound],
              ['notifications', 'Notifications', unreadNotificationsCount, Bell],
              ['messages', 'Chats', 0, MessageCircle],
              ['friends', 'Friends', incomingRequests.length, UserPlus],
              ['directory', 'Search Directory', 0, Search],
              ['profile', 'Profile', 0, UserRound],
              ...(isLekkxygold ? [['moderation', 'Moderation', pendingReportsCount, ShieldCheck]] : []),
              ['settings', 'Settings', 0, Settings],
            ].map(([key, label, badge, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={activeTab === key ? 'page' : undefined}
                className={`flex items-center gap-3 text-left px-3.5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 ${
                  activeTab === key
                    ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-950/20'
                    : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
                }`}
              >
                <Icon size={18} strokeWidth={2.1} />
                <span className="flex-1">{label}</span>
                {badge > 0 && (
                  <span className={`ml-auto min-w-5 text-center px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${activeTab === key ? 'bg-slate-950 text-amber-400' : 'bg-rose-500 text-white'}`}>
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
            verified={isLekkxygold || Boolean(myProfile?.is_verified)}
            subtitle={myProfile?.username ? `@${myProfile.username}` : 'Member'}
          />
        </div>
      </aside>

      <main className="lcf-main flex-1 min-w-0 overflow-x-hidden px-3 pt-[84px] md:ml-64 md:px-6 md:pt-[92px] pb-[calc(6.2rem+env(safe-area-inset-bottom))] md:pb-8 space-y-5">
        {activeTab === 'home' && (
          <>
            <section className="rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 p-4 shadow-xl shadow-black/10 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div><div className="text-xs text-slate-300">Daily Login Reward</div><div className="text-xl font-extrabold text-amber-400">+5 PTS <span className="text-sm font-semibold text-amber-200">(₦2.5)</span></div></div>
                <button type="button" onClick={handleClaimDailyPoints} className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/10">Claim +5 PTS</button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-300"><span>{myPoints.toLocaleString()} / {REDEEM_POINTS_COST.toLocaleString()} pts</span><span>₦1,000 cashout threshold</span></div>
              <div className="h-2 rounded-full bg-slate-950/80 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300" style={{width:`${Math.min(100,(myPoints/REDEEM_POINTS_COST)*100)}%`}}/></div>
            </section>
            <section className="space-y-2">
              <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-white">Starter Communities</h2><button type="button" onClick={() => setActiveTab('groups')} className="text-xs font-semibold text-amber-400">See All</button></div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {['Campus Life','Comedy Skits','Football Banter','Creator Collabs'].map((name, index) => {
                  const group = groups.find((g) => String(g.name || '').toLowerCase() === name.toLowerCase());
                  const emoji = ['🏫','🎭','⚽','🎬'][index];
                  return <button key={name} type="button" onClick={() => { if (group) setSelectedGroupId(group.id); setActiveTab('groups'); }} className="lcf-chip inline-flex items-center gap-2">
                    {(group?.photo || group?.image_url || group?.avatar || group?.group_photo || group?.avatar_url) ? <img src={group.photo || group.image_url || group.avatar || group.group_photo || group.avatar_url} alt="" className="h-6 w-6 rounded-full object-cover" /> : <span>{emoji}</span>}{name}
                  </button>;
                })}
              </div>
            </section>

            <form
              onSubmit={handlePublishPost}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3"
            >
              <PublicAuthorBadge
                authorName={myDisplayName}
                avatarUrl={myProfile?.avatar_url}
                verified={isLekkxygold || Boolean(myProfile?.is_verified)}
              />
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
                    <video src={postMediaPreview} controls controlsList="nodownload" disablePictureInPicture playsInline onContextMenu={(event) => event.preventDefault()} className="w-full max-h-80 object-cover" />
                  ) : (
                    <img src={postMediaPreview} alt="Preview" draggable="false" onContextMenu={(event) => event.preventDefault()} className="w-full max-h-80 object-cover" />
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
                const likesForPost = postLikes.filter((l) => l.post_id === post.id);
                const isLikedByMe = likesForPost.some((l) => l.user_id === sessionUser.id);
                const mediaUrl = post.image_url || post.video_url || post.media_url || '';

                return (
                  <article
                    key={post.id}
                    id={`post-${post.id}`}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <PublicAuthorBadge
                        authorName={authorName}
                        avatarUrl={avatarUrl}
                        verified={isVerifiedMember(post, owner)}
                        subtitle={post.created_at ? new Date(post.created_at).toLocaleString() : ''}
                        onClick={() => openPublicProfile(post.user_id)}
                      />
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setReportDraft({
                              targetType: 'post',
                              targetId: post.id,
                              targetUserId: post.user_id,
                              label: `Post by ${authorName}`,
                            })
                          }
                          className="text-xs text-slate-400 hover:text-rose-400"
                        >
                          Report
                        </button>
                        {post.user_id === sessionUser.id && (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            className="text-xs text-slate-400 hover:text-rose-400"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    {post.content && (
                      <p className="text-sm text-slate-100 whitespace-pre-wrap break-words">{post.content}</p>
                    )}
                    {mediaUrl &&
                      (isVideoUrl(mediaUrl, post) ? (
                        <div className="lcf-protected-media relative overflow-hidden rounded-xl" onContextMenu={(event) => event.preventDefault()}>
                          <video
                            src={toCloudinaryWatermarked(toCloudinary720p(mediaUrl), 'video')}
                            controls
                            controlsList="nodownload noplaybackrate"
                            disablePictureInPicture
                            disableRemotePlayback
                            onContextMenu={(event) => event.preventDefault()}
                            playsInline
                            preload="none"
                            className="w-full rounded-xl max-h-[460px] object-cover border border-slate-800 bg-black"
                          />
                          <WatermarkOverlay />
                        </div>
                      ) : (
                        <div className="lcf-protected-media relative overflow-hidden rounded-xl" onContextMenu={(event) => event.preventDefault()}>
                          <img
                            src={toCloudinaryWatermarked(mediaUrl, 'image')}
                            alt={authorName}
                            draggable="false"
                            onContextMenu={(event) => event.preventDefault()}
                            className="w-full rounded-xl max-h-[460px] object-cover border border-slate-800"
                          />
                          <WatermarkOverlay />
                        </div>
                      ))}
                    <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-5">
                      <PostViewCounter postId={post.id} authorId={post.user_id} userId={sessionUser.id} initialCount={post.view_count || 0} />
                      <button
                        type="button"
                        onClick={() => handleTogglePostLike(post)}
                        className={`text-xs font-semibold ${
                          isLikedByMe ? 'text-emerald-400' : 'text-slate-300 hover:text-emerald-400'
                        }`}
                      >
                        {isLikedByMe ? '♥ Liked' : '♡ Like'} ({likesForPost.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => openComments('post', post)}
                        className="text-xs text-slate-300 hover:text-amber-400"
                      >
                        Comments
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSharePost(post)}
                        className="text-xs text-slate-300 hover:text-sky-400"
                      >
                        Share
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
            onReport={(draft) => setReportDraft(draft)}
            uploadingReel={uploadingReel}
            onOpenProfile={openPublicProfile}
            currentUserId={sessionUser?.id}
            onUpdateReel={handleUpdateReel}
          />
        )}

     {(loadingGroupInvite || groupInviteError || groupInvitePreview) && (
  <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

      {loadingGroupInvite && (
        <div className="py-10 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-white font-semibold">Loading group invitation...</p>
        </div>
      )}

      {!loadingGroupInvite && groupInviteError && (
        <div className="text-center py-6">
          <h2 className="text-xl font-bold text-white mb-3">
            Invitation Unavailable
          </h2>
          <p className="text-sm text-red-400 mb-5">
            {groupInviteError}
          </p>
          <button
            type="button"
            onClick={() => {
              setGroupInviteError('');
              const url = new URL(window.location.href);
              url.searchParams.delete('groupInvite');
              window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            }}
            className="rounded-lg bg-slate-700 px-5 py-2 text-white"
          >
            Close
          </button>
        </div>
      )}

      {!loadingGroupInvite && groupInvitePreview && (
        <div className="text-center">
          {groupInvitePreview.avatar_url ? (
            <img
              src={groupInvitePreview.avatar_url}
              alt={groupInvitePreview.group_name}
              className="w-24 h-24 rounded-2xl object-cover mx-auto mb-4"
            />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-indigo-600 flex items-center justify-center text-3xl font-bold text-white mx-auto mb-4">
              {groupInvitePreview.group_name?.charAt(0)?.toUpperCase() || 'G'}
            </div>
          )}

          <h2 className="text-2xl font-bold text-white mb-2">
            {groupInvitePreview.group_name}
          </h2>

          <p className="text-sm text-slate-400 mb-4">
            {groupInvitePreview.description || 'Welcome to this LCF group.'}
          </p>

          <div className="text-xs text-slate-400 mb-6">
            {groupInvitePreview.privacy === 'private'
              ? 'Private LCF Group'
              : 'Public LCF Group'}
          </div>

          {sessionUser?.id ? (
            <button
              type="button"
              onClick={handleAcceptGroupInvite}
              disabled={loadingGroupInvite}
              className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-3 font-bold text-white"
            >
              {loadingGroupInvite ? 'Joining Group...' : 'Accept Invitation & Join'}
            </button>
          ) : (
            <p className="text-sm text-amber-400">
              Please log in or create an LCF account to join this group.
            </p>
          )}
        </div>
      )}

    </div>
  </div>
)}   
        {activeTab === 'groups' && (
          <div className="lcf-chat-panel grid grid-cols-1 md:grid-cols-3 gap-0 min-h-[540px] md:min-h-[620px]">
            <div className={`lcf-chat-list space-y-3 border-b md:border-b-0 md:border-r border-slate-800/90 p-3 md:p-4 pb-4 md:pb-4 ${selectedGroupId ? 'hidden md:block' : 'block'}`}>
              <form onSubmit={handleCreateGroup} className="space-y-2">
                <div className="text-xs font-semibold uppercase text-amber-400">
                  Create Group (Max {MAX_GROUP_MEMBERS})
                </div>
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Group name"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={newGroupPrivacy}
                    onChange={(e) => setNewGroupPrivacy(e.target.value)}
                    className="rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                  <label className="flex-1 rounded-xl border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer truncate">
                    {newGroupAvatarFile ? newGroupAvatarFile.name : 'Group Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => { const file = e.target.files?.[0] || null; setNewGroupAvatarFile(file); setNewGroupAvatarPreview(file ? URL.createObjectURL(file) : ''); }}
                      className="hidden"
                    />
                  </label>
                </div>
                {newGroupAvatarPreview && (
                  <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-950 p-2">
                    <img src={newGroupAvatarPreview} alt="Selected group photo preview" className="h-14 w-14 rounded-xl object-cover" />
                    <span className="text-xs text-slate-300 truncate">Photo preview: {newGroupAvatarFile?.name}</span>
                  </div>
                )}
                <button type="submit" disabled={creatingGroup} className="w-full rounded-xl bg-amber-400 text-slate-950 font-semibold py-2 text-xs hover:bg-amber-300 disabled:opacity-60">
                  {creatingGroup ? 'Saving...' : 'Create Group'}
                </button>
              </form>

              <div className="space-y-1.5">
                {groups.map((grp) => {
                  const membersCount = groupMembers.filter((m) => m.group_id === grp.id).length;
                  const isMember = groupMembers.some((m) => m.group_id === grp.id && m.user_id === sessionUser.id);
                  const isBanned = groupBans.some((b) => b.group_id === grp.id && b.user_id === sessionUser.id);
                  return (
                    <div
                      key={grp.id}
                      className={`rounded-xl border p-2.5 space-y-1.5 ${
                        selectedGroupId === grp.id ? 'border-amber-400 bg-slate-800/90' : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <button type="button" onClick={() => setViewingGroupProfileId(grp.id)} className="w-full text-left">
                        <PublicAuthorBadge
                          authorName={grp.name}
                          avatarUrl={grp.photo || grp.image_url || grp.avatar || grp.group_photo || grp.avatar_url}
                          subtitle={`${grp.privacy || 'public'} • ${membersCount} members`}
                        />
                      </button>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button type="button" onClick={() => setViewingGroupProfileId(grp.id)} className="rounded-lg border border-slate-700 text-slate-200 px-2.5 py-1 text-[11px] font-semibold hover:border-amber-400/60">
                          View Profile
                        </button>
                        {isMember && <button type="button" onClick={() => setSelectedGroupId(grp.id)} className="rounded-lg bg-amber-400 text-slate-950 px-2.5 py-1 text-[11px] font-bold">Open Chat</button>}
                        {!isMember && !isBanned && String(grp.privacy || 'public').toLowerCase() !== 'private' && (
                          <button type="button" onClick={() => handleJoinGroup(grp)} className="rounded-lg bg-amber-400/20 text-amber-300 px-2.5 py-1 text-[11px] font-semibold">Join Group</button>
                        )}
                        {!isMember && String(grp.privacy || 'public').toLowerCase() === 'private' && <span className="text-[10px] text-slate-400">Private · invitation required</span>}
                        {isBanned && <span className="text-[11px] text-rose-400">Banned from group</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={`lcf-chat-thread md:col-span-2 flex flex-col justify-between min-w-0 p-3 md:p-4 ${selectedGroupId ? 'flex h-[calc(100dvh-160px)] min-h-[calc(100dvh-160px)] md:h-auto md:min-h-0' : 'hidden md:flex'}`}>
              {!selectedGroup ? (
                <div className="text-sm text-slate-400">Select or create a group chat.</div>
              ) : !myGroupMembership && !isLekkxygold ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center gap-3 p-6">
                  <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/20 grid place-items-center text-3xl">🔒</div>
                  <div className="text-lg font-bold text-white">Private group conversation</div>
                  <p className="max-w-sm text-sm text-slate-400">You can view this group’s profile, but its messages are only available to approved members.</p>
                  <button type="button" onClick={() => { setViewingGroupProfileId(selectedGroup.id); setSelectedGroupId(''); }} className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950">View Group Profile</button>
                </div>
              ) : (
                <>
                  <div className="space-y-2 pb-3 mb-3 border-b border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <button type="button" onClick={() => setSelectedGroupId('')} aria-label="Back to groups" className="md:hidden shrink-0 grid place-items-center w-9 h-9 rounded-xl border border-slate-700 bg-slate-900 text-slate-200"><span className="text-xl leading-none">‹</span></button>
                        <PublicAuthorBadge
                        authorName={selectedGroup.name}
                        avatarUrl={selectedGroup.photo || selectedGroup.image_url || selectedGroup.avatar || selectedGroup.group_photo || selectedGroup.avatar_url}
                        subtitle={`${selectedGroup.privacy || 'public'} • ${selectedGroupMembers.length}/${
                          selectedGroup.max_members || MAX_GROUP_MEMBERS
                        } members`}
                      />
                      </div>
                      {isGroupAdminOrMod && (
                        <button
                          type="button"
                          onClick={() => setShowGroupActivity((prev) => !prev)}
                          className="rounded-lg border border-amber-400/50 text-amber-300 px-3 py-1 text-xs"
                        >
                          {showGroupActivity ? '✕ Close Admin Settings' : '⚙️ Admin Settings'}
                        </button>
                      )}
                    </div>

                    {myGroupMembership && acceptedFriends.length > 0 && (
                      <form onSubmit={handleAddFriendToGroup} className="flex gap-2">
                        <select
                          value={inviteFriendId}
                          onChange={(e) => setInviteFriendId(e.target.value)}
                          className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-white"
                        >
                          <option value="">Add a friend to group...</option>
                          {acceptedFriends
                            .filter((f) => !selectedGroupMembers.some((gm) => gm.user_id === f.id))
                            .map((f) => (
                              <option key={f.id} value={f.id}>
                                {getDisplayName(f)}
                              </option>
                            ))}
                        </select>
                        <button
                          type="submit"
                          className="rounded-xl bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs"
                        >
                          Add Friend
                        </button>
                      </form>
                    )}<div className="mb-5 rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4">
  <h3 className="text-sm font-bold text-white mb-2">
    Group Invitation Link
  </h3>

  <p className="text-xs text-slate-400 mb-3">
    Generate a private link to invite people directly into this group.
  </p>

  <button
    type="button"
    onClick={handleCreateGroupInvite}
    disabled={creatingGroupInvite}
    className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white"
  >
    {creatingGroupInvite ? 'Generating Link...' : 'Generate Invitation Link'}
  </button>

  {createdGroupInvite?.group_id === selectedGroupId && (
    <div className="mt-4 space-y-3">
      <input
        type="text"
        readOnly
        value={createdGroupInvite.invite_link}
        className="w-full rounded-lg bg-slate-900 border border-slate-700 p-3 text-xs text-white"
      />

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(createdGroupInvite.invite_link);
            showToast('Invitation link copied!', 'success');
          }}
          className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-2 text-sm text-white"
        >
          Copy Link
        </button>

        <button
          type="button"
          onClick={() => {
            const message = `Join my LCF group "${selectedGroup?.name}" using this invitation link: ${createdGroupInvite.invite_link}`;
            window.open(
              `https://wa.me/?text=${encodeURIComponent(message)}`,
              '_blank',
              'noopener,noreferrer'
            );
          }}
          className="rounded-lg bg-green-600 hover:bg-green-500 px-3 py-2 text-sm font-semibold text-white"
        >
          Share on WhatsApp
        </button>
      </div>
    </div>
  )}
</div>

                    {showGroupActivity && isGroupAdminOrMod && (
                  
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs space-y-3">
                        <div className="font-semibold text-amber-400">Group Settings & Admin Controls ({groupMessages.length} msgs)</div>
                        <form onSubmit={handleSaveGroupSettings} className="space-y-2 border-b border-slate-800 pb-3">
                          <label className="block space-y-1"><span className="text-slate-300">Group name</span>
                            <input value={groupEditName} onChange={(e) => setGroupEditName(e.target.value)} maxLength={80} required className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white" />
                          </label>
                          <label className="block space-y-1"><span className="text-slate-300">Group description</span>
                            <textarea value={groupEditDescription} onChange={(e) => setGroupEditDescription(e.target.value)} maxLength={500} rows={3} className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white" />
                          </label>
                          <label className="block space-y-1"><span className="text-slate-300">Change group photo</span>
                            <input type="file" accept="image/*" onChange={(e) => { const file = e.target.files?.[0] || null; setGroupEditAvatarFile(file); setGroupEditAvatarPreview(file ? URL.createObjectURL(file) : ''); }} className="block w-full text-slate-300" />
                          </label>
                          {groupEditAvatarPreview && <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-2"><img src={groupEditAvatarPreview} alt="New group photo preview" className="h-14 w-14 rounded-xl object-cover" /><span className="text-emerald-300 truncate">Preview: {groupEditAvatarFile?.name}</span></div>}
                          <button type="submit" disabled={savingGroupSettings} className="rounded-lg bg-amber-400 text-slate-950 font-semibold px-3 py-2 disabled:opacity-50">{savingGroupSettings ? 'Saving...' : 'Save Group Changes'}</button>
                        </form>
                        <div className="space-y-1.5 max-h-36 overflow-y-auto">
                          {selectedGroupMembers.map((gm) => {
                            const memberProfile = profilesById[gm.user_id];
                            return (
                              <div key={gm.id} className="flex items-center justify-between gap-2">
                                <button type="button" onClick={() => openPublicProfile(gm.user_id)} className="text-slate-200 truncate text-left hover:text-amber-300 hover:underline">
                                  {getDisplayName(memberProfile)} ({gm.role})
                                </button>
                                {gm.user_id !== selectedGroup.creator_id && gm.user_id !== sessionUser.id && (
                                  <div className="flex gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveGroupMember(gm)}
                                      className="rounded bg-slate-800 px-2 py-0.5 text-slate-200"
                                    >
                                      Remove
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleBanGroupMember(gm)}
                                      className="rounded bg-rose-500 px-2 py-0.5 text-white"
                                    >
                                      Ban
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 overflow-y-auto max-h-[calc(100dvh-390px)] md:max-h-[340px] min-h-0 pr-1 flex-1">
                    {groupMessages.map((m) => {
                      const sender = profilesById[m.sender_id];
                      const mine = m.sender_id === sessionUser.id;
                      return (
                        <div key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                          {!mine && (
                            <button type="button" onClick={() => openPublicProfile(m.sender_id)} className="shrink-0 mb-1" aria-label={`Open ${getDisplayName(sender)} profile`}>
                              {sender?.avatar_url ? <img src={sender.avatar_url} alt={getDisplayName(sender)} className="w-7 h-7 rounded-full object-cover border border-slate-600" /> : <span className="w-7 h-7 rounded-full grid place-items-center bg-slate-700 text-[10px] font-bold text-white">{getDisplayName(sender).slice(0,1).toUpperCase()}</span>}
                            </button>
                          )}
                          <div className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm space-y-1 ${mine ? 'bg-amber-400 text-slate-950 font-medium rounded-br-md' : 'bg-slate-800/95 text-white rounded-bl-md border border-slate-700/70'}`}>
                            {!mine && (
                              <button type="button" onClick={() => openPublicProfile(m.sender_id)} className="text-[11px] font-semibold text-amber-300 flex items-center gap-1 hover:underline">
                                <span>{getDisplayName(sender)}</span>{isVerifiedMember(sender) && <VerifiedBadge />}
                              </button>
                            )}
                            {renderMessageMedia(m)}
                          {renderReactionsBar(m.id, mine)}
                          <div className="flex items-center justify-end gap-2 text-[10px] opacity-80">
                            {m.created_at && (
                              <span>
                                {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setReportDraft({
                                  targetType: 'group_chat',
                                  targetId: m.id,
                                  targetUserId: m.sender_id,
                                  groupId: selectedGroup.id,
                                  label: `Group message by ${getDisplayName(sender)}`,
                                })
                              }
                              className="underline"
                            >
                              Report
                            </button>
                          </div>
                        </div>
                        </div>
                      );
                    })}
                    {grpTypingName && <div className="text-xs text-amber-300 italic">{grpTypingName} is typing...</div>}
                    <div ref={groupMessagesEndRef} />
                  </div>

                  {myGroupMembership || isLekkxygold ? (
                    <ChatComposer
                      text={groupText}
                      setText={setGroupText}
                      mediaFile={groupMediaFile}
                      setMediaFile={setGroupMediaFile}
                      voiceBlob={groupVoiceBlob}
                      setVoiceBlob={setGroupVoiceBlob}
                      sending={sendingGroupMsg}
                      onSubmit={handleSendGroupMessage}
                      placeholder={`Message ${selectedGroup.name}...`}
                    />
                  ) : (
                    <div className="pt-3 text-xs text-slate-400">Join this group to send messages.</div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === 'groups' && viewingGroupProfile && (
          <div className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center" role="dialog" aria-modal="true" aria-label={`${viewingGroupProfile.name} group profile`}>
            <div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
              <div className="relative h-36 sm:h-44 bg-gradient-to-br from-amber-500/25 via-slate-800 to-indigo-900/50">
                <button type="button" onClick={() => setViewingGroupProfileId('')} aria-label="Close group profile" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-950/70 text-white text-xl">×</button>
                <div className="absolute -bottom-10 left-5 w-20 h-20 rounded-2xl border-4 border-slate-900 bg-slate-800 overflow-hidden grid place-items-center text-2xl font-black text-amber-300">
                  {(viewingGroupProfile.photo || viewingGroupProfile.image_url || viewingGroupProfile.avatar || viewingGroupProfile.group_photo || viewingGroupProfile.avatar_url) ? <img src={viewingGroupProfile.photo || viewingGroupProfile.image_url || viewingGroupProfile.avatar || viewingGroupProfile.group_photo || viewingGroupProfile.avatar_url} alt={`${viewingGroupProfile.name} group`} className="w-full h-full object-cover" /> : (viewingGroupProfile.name || 'G').slice(0,1).toUpperCase()}
                </div>
              </div>
              <div className="px-5 pt-14 pb-5 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-extrabold text-white">{viewingGroupProfile.name}</h2><span className="rounded-full border border-slate-600 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">{viewingGroupProfile.privacy || 'public'}</span></div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{viewingGroupProfile.description || 'This group has not added a description yet.'}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3"><div className="text-[10px] uppercase tracking-wider text-slate-500">Members</div><div className="mt-1 text-lg font-bold text-white">{viewingGroupMembers.length}</div></div>
                  <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3"><div className="text-[10px] uppercase tracking-wider text-slate-500">Group type</div><div className="mt-1 text-lg font-bold capitalize text-white">{viewingGroupProfile.privacy || 'Public'}</div></div>
                </div>
                {viewingGroupProfile.creator_id && <div className="text-xs text-slate-400">Created by <span className="text-slate-200">{getDisplayName(profilesById[viewingGroupProfile.creator_id])}</span></div>}
                {viewingGroupIsMember && <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3"><div className="text-xs font-semibold text-emerald-300 mb-2">Group members</div><div className="flex flex-wrap gap-2">{viewingGroupMembers.map((gm) => <button key={gm.id} type="button" onClick={() => { setViewingGroupProfileId(''); openPublicProfile(gm.user_id); }} className="rounded-full bg-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:text-amber-300">{getDisplayName(profilesById[gm.user_id])}</button>)}</div></div>}
                {!viewingGroupIsMember && String(viewingGroupProfile.privacy || 'public').toLowerCase() === 'private' && <p className="rounded-xl border border-slate-700 bg-slate-950/50 p-3 text-xs text-slate-400">This is a private group. Its member list and conversations are visible only to members.</p>}
                {viewingGroupIsBanned ? <div className="text-sm text-rose-400">You cannot join this group because you have been banned.</div> : viewingGroupIsMember ? <button type="button" onClick={() => { setSelectedGroupId(viewingGroupProfile.id); setViewingGroupProfileId(''); }} className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950">Open Group Chat</button> : String(viewingGroupProfile.privacy || 'public').toLowerCase() === 'private' ? <div className="rounded-xl bg-slate-800 px-4 py-3 text-center text-sm text-slate-300">Ask a group admin for an invitation to join.</div> : <button type="button" onClick={() => { handleJoinGroup(viewingGroupProfile); setViewingGroupProfileId(''); }} className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950">Join Group</button>}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Notifications</div>
              {unreadNotificationsCount > 0 && (
                <button type="button" onClick={handleMarkAllNotificationsRead} className="text-xs text-amber-400 hover:underline">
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
                    className={`w-full text-left rounded-xl border p-3 transition cursor-pointer hover:border-amber-400/70 hover:bg-slate-800/80 ${notif.is_read ? 'border-slate-800 bg-slate-950/60 text-slate-400' : 'border-amber-400/40 bg-slate-950 text-white'}`}
                  >
                    <div className="text-sm">{notif.message || 'Activity update'}</div>
                    {notif.created_at && (
                      <div className="text-[11px] text-slate-500 mt-1">{new Date(notif.created_at).toLocaleString()}</div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="lcf-chat-panel grid grid-cols-1 md:grid-cols-3 gap-0 min-h-[500px] md:min-h-[620px]">
            <div
              className={`lcf-chat-list p-3 md:p-4 border-b md:border-b-0 md:border-r border-slate-800/90 ${
                selectedFriendId ? 'hidden md:block' : 'block'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div><div className="text-lg font-extrabold text-white tracking-tight">Messages</div><div className="text-[11px] text-slate-400">Your conversations</div></div>
                <span className="rounded-full bg-amber-400/10 text-amber-300 px-2.5 py-1 text-[10px] font-bold">LCF CHAT</span>
              </div>
              {[...allProfiles].sort((a, b) => {
                const latestFor = (person) => messages.reduce((latest, m) => {
                  const belongs = !m.group_id && ((m.sender_id === sessionUser.id && m.recipient_id === person.id) || (m.sender_id === person.id && m.recipient_id === sessionUser.id));
                  return belongs && new Date(m.created_at || 0).getTime() > latest ? new Date(m.created_at || 0).getTime() : latest;
                }, 0);
                const aLast = latestFor(a), bLast = latestFor(b);
                if (aLast !== bLast) return bLast - aLast;
                return new Date(b.last_seen || b.updated_at || 0) - new Date(a.last_seen || a.updated_at || 0);
              }).map((person) => {
                const peerMsgs = messages.filter(
                  (m) =>
                    !m.group_id &&
                    ((m.sender_id === sessionUser.id && m.recipient_id === person.id) ||
                      (m.sender_id === person.id && m.recipient_id === sessionUser.id))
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
                      verified={isVerifiedMember(person)}
                      subtitle={formatLastSeen(person.last_seen || person.updated_at)}
                      onClick={() => openPublicProfile(person.id)}
                    />
                    <div className="flex items-center justify-between gap-2 pl-11">
                      {lastMsg && <div className="text-xs text-slate-400 truncate">{lastMsg.text || (lastMsg.audio_url ? 'Voice message' : lastMsg.image ? 'Media' : '')}</div>}
                      {peerMsgs.filter((m) => m.sender_id === person.id && m.recipient_id === sessionUser.id && !m.is_read).length > 0 && <span className="shrink-0 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold grid place-items-center">{peerMsgs.filter((m) => m.sender_id === person.id && m.recipient_id === sessionUser.id && !m.is_read).length}</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className={`lcf-chat-thread md:col-span-2 flex flex-col justify-between min-w-0 ${selectedFriendId ? 'flex' : 'hidden md:flex'}`}>
              {selectedPartner && (
                <div className="flex items-center justify-between gap-2 px-3 md:px-4 py-3 mb-1 border-b border-slate-800/90 bg-slate-950/35">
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
                      verified={isVerifiedMember(selectedPartner)}
                      onClick={() => openPublicProfile(selectedPartner.id)}
                      subtitle={`${formatLastSeen(selectedPartner.last_seen || selectedPartner.updated_at)}${
                        lastThreadMessage ? ` • Last: ${lastThreadMessage.text || (lastThreadMessage.audio_url ? 'Voice' : 'Media')}` : ''
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSelectedFriendId(selectedPartner.id); setActiveTab('messages'); setVoiceCallTarget(selectedPartner); }}
                    className="group shrink-0 inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-950/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-emerald-400 hover:to-teal-400 hover:shadow-emerald-500/20 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-slate-950"
                    aria-label={`Start voice call with ${getDisplayName(selectedPartner)}`}
                    title="Start voice call"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-sm">☎</span>
                    <span>Voice call</span>
                  </button>
                </div>
              )}

              <div className="space-y-3 overflow-y-auto max-h-[calc(100dvh-270px)] min-h-[300px] px-3 md:px-4 py-4 pr-3 flex-1">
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
                        className={`lcf-message-bubble max-w-[84%] rounded-2xl px-3.5 py-2.5 text-sm space-y-1.5 ${
                          mine ? 'ml-auto bg-amber-400 text-slate-950 font-medium rounded-br-md' : 'bg-slate-800/95 text-white rounded-bl-md border border-slate-700/70'
                        }`}
                      >
                        {renderMessageMedia(m)}
                        {renderReactionsBar(m.id, mine)}
                        <div className={`text-[10px] flex items-center justify-end gap-2 ${mine ? 'text-slate-900/80' : 'text-slate-400'}`}>
                          {m.created_at && (
                            <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          )}
                          {mine && <span>{statusLabel}</span>}
                          {!mine && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportDraft({
                                  targetType: 'private_chat',
                                  targetId: m.id,
                                  targetUserId: m.sender_id,
                                  label: `DM from ${getDisplayName(selectedPartner)}`,
                                })
                              }
                              className="underline text-rose-300"
                            >
                              Report
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                {dmTypingName && <div className="text-xs text-amber-300 italic">{dmTypingName} is typing...</div>}
                <div ref={dmMessagesEndRef} />
              </div>

              {selectedFriendId && (
                <ChatComposer
                  text={dmText}
                  setText={setDmText}
                  mediaFile={dmMediaFile}
                  setMediaFile={setDmMediaFile}
                  voiceBlob={dmVoiceBlob}
                  setVoiceBlob={setDmVoiceBlob}
                  sending={sendingDm}
                  onSubmit={handleSendDirectMessage}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'directory' && (
          <section className="space-y-4">
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold text-white">Search Directory</h1>
              <p className="text-xs text-slate-400">Find LCF members, view profiles and connect.</p>
            </div>
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={directoryQuery}
                onChange={(e) => setDirectoryQuery(e.target.value)}
                placeholder="Search by name, username or bio..."
                aria-label="Search LCF member directory"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-400"
              />
            </div>
            <div className="text-[11px] text-slate-500">{filteredDirectoryProfiles.length} member{filteredDirectoryProfiles.length === 1 ? '' : 's'} found</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredDirectoryProfiles.map((person) => {
                const relation = friendships.find((f) =>
                  (f.user_id === sessionUser.id && f.friend_id === person.id) ||
                  (f.friend_id === sessionUser.id && f.user_id === person.id)
                );
                const isAccepted = relation?.status === 'accepted';
                const incomingPending = relation?.status === 'pending' && relation?.friend_id === sessionUser.id;
                const outgoingPending = relation?.status === 'pending' && relation?.user_id === sessionUser.id;
                return (
                  <article key={person.id} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-3">
                    <button type="button" onClick={() => openPublicProfile(person.id)} className="w-full text-left">
                      <PublicAuthorBadge authorName={getDisplayName(person)} avatarUrl={person.avatar_url} verified={isVerifiedMember(person)} subtitle={person.username ? `@${person.username}` : formatLastSeen(person.last_seen || person.updated_at)} />
                    </button>
                    {person.bio && <p className="text-xs text-slate-400 line-clamp-2">{person.bio}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => openChatWith(person.id)} className="flex-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800">Message</button>
                      {isAccepted ? (
                        <span className="rounded-xl bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">Friends</span>
                      ) : incomingPending ? (
                        <button type="button" onClick={() => handleAcceptFriendRequest(relation)} className="rounded-xl bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950">Accept</button>
                      ) : outgoingPending ? (
                        <span className="rounded-xl bg-slate-800 px-3 py-2 text-xs text-slate-400">Pending</span>
                      ) : (
                        <button type="button" onClick={() => handleSendFriendRequest(person.id)} className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950">Add Friend</button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            {filteredDirectoryProfiles.length === 0 && <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">No members match that search.</div>}
          </section>
        )}

        {activeTab === 'friends' && (
          <div className="space-y-4">
            {incomingRequests.length > 0 && (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-400/10 p-3.5 space-y-2.5">
                <div className="text-xs font-bold uppercase text-amber-300">Incoming Friend Requests</div>
                {incomingRequests.map((req) => {
                  const sender = profilesById[req.user_id];
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/70 p-2.5"
                    >
                      <PublicAuthorBadge
                        authorName={getDisplayName(sender)}
                        avatarUrl={sender?.avatar_url}
                        verified={isVerifiedMember(sender)}
                        subtitle="Sent you a friend request"
                      />
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAcceptFriendRequest(req)}
                          className="rounded-xl bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineFriendRequest(req)}
                          className="rounded-xl bg-rose-500 text-white font-semibold px-3 py-1.5 text-xs"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              {allProfiles.map((person) => {
                const relation = friendships.find(
                  (f) =>
                    (f.user_id === sessionUser.id && f.friend_id === person.id) ||
                    (f.friend_id === sessionUser.id && f.user_id === person.id)
                );
                const isAccepted = relation?.status === 'accepted';
                const incomingPending = relation?.status === 'pending' && relation?.friend_id === sessionUser.id;
                const outgoingPending = relation?.status === 'pending' && relation?.user_id === sessionUser.id;

                return (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5"
                  >
                    <PublicAuthorBadge
                      authorName={getDisplayName(person)}
                      avatarUrl={person.avatar_url}
                      verified={isVerifiedMember(person)}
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
                            className="rounded-xl bg-emerald-400 text-slate-950 font-semibold px-3 py-1.5 text-xs"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineFriendRequest(relation)}
                            className="rounded-xl bg-rose-500 text-white font-semibold px-3 py-1.5 text-xs"
                          >
                            Decline
                          </button>
                        </>
                      ) : isAccepted ? (
                        <span className="rounded-xl bg-slate-800 text-emerald-400 font-semibold px-3 py-1.5 text-xs">
                          Friends
                        </span>
                      ) : outgoingPending ? (
                        <span className="rounded-xl bg-slate-800 text-slate-400 px-3 py-1.5 text-xs">Pending</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSendFriendRequest(person.id)}
                          className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 text-xs"
                        >
                          Add Friend
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            {viewingProfileId && viewingProfileId !== sessionUser.id && (
              <button type="button" onClick={() => setViewingProfileId('')} className="text-xs text-amber-300 hover:underline">← Back to my profile</button>
            )}
            {(() => {
              const profileId = viewingProfileId || sessionUser.id;
              const profile = profilesById[profileId] || (profileId === sessionUser.id ? myProfile : null);
              const ownProfile = profileId === sessionUser.id;
              return (
                <>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-2">
                    <PublicAuthorBadge
                      authorName={getDisplayName(profile)}
                      avatarUrl={profile?.avatar_url}
                      verified={isVerifiedMember(profile)}
                      subtitle={`${profile?.username ? `@${profile.username}` : 'Member'}${ownProfile ? ` • ${myPoints} pts` : ''}`}
                    />
                    {profile?.bio && <p className="text-sm text-slate-300 pt-2">{profile.bio}</p>}
                    <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-300">
                      <span><strong className="text-white">{posts.filter((p) => p.user_id === profileId).length}</strong> Posts</span>
                      <span><strong className="text-white">{reels.filter((r) => r.user_id === profileId).length}</strong> Reels</span>
                      <span><strong className="text-white">{groupMembers.filter((m) => m.user_id === profileId).length}</strong> Communities</span>
                    </div>
                    {!ownProfile && <button type="button" onClick={() => openChatWith(profileId)} className="mt-2 rounded-xl bg-amber-400 text-slate-950 px-3 py-1.5 text-xs font-semibold">Message</button>}
                  </div>
                  <div className="space-y-3">
                    {reels.filter((r) => r.user_id === profileId).length > 0 && <div className="text-xs font-bold uppercase tracking-wide text-amber-300">Reels</div>}
                    {reels.filter((r) => r.user_id === profileId).map((r) => {
                      const media = getReelMediaUrl(r);
                      return <div key={r.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
                        {media && <div className="lcf-protected-media relative overflow-hidden rounded-xl"><video src={toCloudinaryWatermarked(toCloudinary720p(media), 'video')} controls controlsList="nodownload noplaybackrate" disablePictureInPicture disableRemotePlayback onContextMenu={(event) => event.preventDefault()} playsInline preload="none" className="w-full max-h-80 rounded-xl bg-black object-contain" /><WatermarkOverlay /></div>}
                        {r.caption && <p className="text-sm text-slate-200">{r.caption}</p>}
                      </div>;
                    })}
                    {posts.filter((p) => p.user_id === profileId)
                .map((p) => (
                  <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                    {p.content && <p className="text-sm text-slate-100">{p.content}</p>}
                    {(p.image_url || p.video_url || p.media_url) &&
                      (isVideoUrl(p.image_url || p.video_url || p.media_url, p) ? (
                        <div className="lcf-protected-media relative overflow-hidden rounded-xl"><video src={toCloudinaryWatermarked(toCloudinary720p(p.image_url || p.video_url || p.media_url), 'video')} controls controlsList="nodownload noplaybackrate" disablePictureInPicture disableRemotePlayback onContextMenu={(event) => event.preventDefault()} playsInline preload="none" className="w-full rounded-xl max-h-96 object-cover bg-black" /><WatermarkOverlay /></div>
                      ) : (
                        <div className="lcf-protected-media relative overflow-hidden rounded-xl"><img src={toCloudinaryWatermarked(p.image_url || p.video_url || p.media_url, 'image')} alt={myDisplayName} draggable="false" onContextMenu={(event) => event.preventDefault()} className="w-full rounded-xl max-h-96 object-cover" /><WatermarkOverlay /></div>
                      ))}
                  </div>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {activeTab === 'moderation' && isLekkxygold && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-amber-400">Auto-Guardian Bot Flags Queue (Moderator)</div>
                <span className="text-xs text-slate-400">{flaggedContent.length} total</span>
              </div>
              {flaggedContent.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-sm text-slate-400">
                  No Guardian bot flags yet.
                </div>
              ) : (
                flaggedContent.map((flag) => {
                  const reasonsList = Array.isArray(flag.reasons)
                    ? flag.reasons
                    : flag.reasons
                    ? [String(flag.reasons)]
                    : [];
                  return (
                    <div key={flag.id} className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-amber-300 uppercase">{flag.content_type || 'content'}</span>
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 uppercase">{flag.decision || 'flagged'}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300">{flag.status || 'forwarded'}</span>
                      </div>
                      {flag.text_excerpt && (
                        <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 text-sm text-slate-100 break-words">
                          &ldquo;{flag.text_excerpt}&rdquo;
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400">
                        User: {getDisplayName(profilesById[flag.user_id])} • Reasons: {reasonsList.length ? reasonsList.join(', ') : 'policy check'}
                        {flag.content_id ? ` • Content ID: ${flag.content_id}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleFlaggedAction(flag, 'reviewed', false)}
                          className="rounded-lg bg-slate-800 text-white px-3 py-1 text-xs"
                        >
                          Mark Reviewed
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFlaggedAction(flag, 'dismissed', false)}
                          className="rounded-lg border border-slate-700 text-slate-300 px-3 py-1 text-xs"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFlaggedAction(flag, 'actioned', true)}
                          className="rounded-lg bg-rose-500 text-white font-semibold px-3 py-1 text-xs"
                        >
                          Delete Content &amp; Action
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-3">
              <div className="text-sm font-semibold text-amber-400">Forwarded Reports Queue (Moderator)</div>
            {reports.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-sm text-slate-400">
                No reports forwarded yet.
              </div>
            ) : (
              reports.map((rep) => (
                <div key={rep.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white uppercase">{rep.target_type}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300">{rep.status}</span>
                  </div>
                  <div className="text-sm text-slate-200">Reason: {rep.reason}</div>
                  <div className="text-[11px] text-slate-400">
                    Reporter: {getDisplayName(profilesById[rep.reporter_id])} • Target ID: {rep.target_id}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleModerationAction(rep, 'reviewed', false)}
                      className="rounded-lg bg-slate-800 text-white px-3 py-1 text-xs"
                    >
                      Mark Reviewed
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerationAction(rep, 'dismissed', false)}
                      className="rounded-lg border border-slate-700 text-slate-300 px-3 py-1 text-xs"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerationAction(rep, 'actioned', true)}
                      className="rounded-lg bg-rose-500 text-white font-semibold px-3 py-1 text-xs"
                    >
                      Delete Content &amp; Action
                    </button>
                  </div>
                </div>
              ))
            )}
            </div>
          </div>
        )}

        {(activeTab === 'settings' || activeTab === 'wallet') && (
          <PrivateAccountSettings
            sessionUser={sessionUser}
            profile={myProfile}
            privatePayout={privatePayout}
            isLekkxygold={isLekkxygold}
            points={myPoints}
            postCount={myPostCount}
            redemptions={redemptions}
            pushEnabled={pushEnabled}
            onEnablePush={handleEnablePush}
            onClaimDaily={handleClaimDailyPoints}
            onBuyVerified={handleBuyVerifiedBadge}
            onVerifyPayoutAccount={handleVerifyPayoutAccount}
            onRequestRedeem={handleRequestRedeem}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
            onOpenLegal={setLegalDoc}
            activeTab={activeTab}
          />
        )}
      </main>

      {groupPhotoToast && <div role="status" className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[70] rounded-full border border-emerald-400/30 bg-slate-900 px-4 py-2 text-sm font-semibold text-emerald-300 shadow-2xl">✓ {groupPhotoToast}</div>}

      <nav
        aria-label="Main navigation"
        className={`lcf-bottomnav md:hidden fixed bottom-0 left-0 right-0 z-40 grid ${
          isLekkxygold ? 'grid-cols-7' : 'grid-cols-6'
        } px-1 ${activeTab === 'groups' && selectedGroupId ? 'hidden' : ''}`}
      >
        {[
          ['home', 'Home', Home, 0],
          ['reels', 'Reels', Clapperboard, 0],
          ['groups', 'Groups', UsersRound, 0],
          ['messages', 'Chats', MessageCircle, 0],
          ['friends', 'Friends', UserPlus, incomingRequests.length],
          ['directory', 'Search', Search, 0],
          ...(isLekkxygold
            ? [['moderation', 'Mod', ShieldCheck, pendingReportsCount + flaggedContent.length]]
            : []),
        ].map(([key, label, Icon, badge]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={activeTab === key ? 'active' : ''}
            aria-current={activeTab === key ? 'page' : undefined}
          >
            <span className="lcf-navicon relative">
              <Icon size={20} strokeWidth={activeTab === key ? 2.5 : 2.1} />
              {badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold grid place-items-center">
                  {badge}
                </span>
              )}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {showStarterOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
            <div className="text-sm font-bold text-amber-400">Join Active Starter Communities</div>
            <div className="text-xs text-slate-300">
              Pick a few lively groups to populate your feed right away.
            </div>
            <div className="space-y-2">
              {starterGroups.map((grp) => {
                const checked = selectedStarterIds.includes(grp.id);
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() =>
                      setSelectedStarterIds((prev) =>
                        prev.includes(grp.id) ? prev.filter((id) => id !== grp.id) : [...prev, grp.id]
                      )
                    }
                    className={`w-full text-left rounded-xl border p-3 flex items-center justify-between ${
                      checked ? 'border-amber-400 bg-amber-400/10' : 'border-slate-800 bg-slate-950'
                    }`}
                  >
                    <PublicAuthorBadge
                      authorName={grp.name}
                      avatarUrl={grp.photo || grp.image_url || grp.avatar || grp.group_photo || grp.avatar_url}
                      subtitle={grp.description || 'Active community'}
                    />
                    <span className="text-xs font-bold text-amber-300">{checked ? '✓' : '+'}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleCompleteStarterGroups}
              className="w-full rounded-xl bg-amber-400 text-slate-950 font-semibold py-2 text-sm hover:bg-amber-300"
            >
              {selectedStarterIds.length ? `Join (${selectedStarterIds.length}) & Continue` : 'Continue to LCF Hub'}
            </button>
          </div>
        </div>
      )}

      {commentTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Comments</div>
              <button type="button" onClick={() => setCommentTarget(null)} className="text-slate-400 hover:text-white text-sm">
                ✕
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-950 p-2.5 text-xs">
                  <div className="font-semibold text-amber-400">{getDisplayName(c, profilesById[c.user_id])}</div>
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
              <button type="submit" className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-3.5 py-2 text-sm">
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {reportDraft && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-rose-400">Report to moderator</div>
              <button
                type="button"
                onClick={() => {
                  setReportDraft(null);
                  setReportReason('');
                }}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <div className="text-xs text-slate-300">Target: {reportDraft.label}</div>
            <textarea
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe why this should be reviewed..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReportDraft(null);
                  setReportReason('');
                }}
                className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="rounded-xl bg-rose-500 text-white font-semibold px-4 py-1.5 text-xs disabled:opacity-50"
              >
                {submittingReport ? 'Sending...' : 'Forward Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {sessionUser && (
        <VoiceCalling
          sessionUser={sessionUser}
          profilesById={profilesById}
          startTarget={voiceCallTarget}
          onTargetConsumed={() => setVoiceCallTarget(null)}
          onIncoming={(peerId) => { setSelectedFriendId(peerId); setActiveTab('messages'); }}
        />
      )}
      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}

export default function App() {
  return (
    <LCFUIProvider>
      <AppContent />
    </LCFUIProvider>
  );
}

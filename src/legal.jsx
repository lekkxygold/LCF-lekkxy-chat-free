import React from 'react';

export function LegalModal({ docType, onClose }) {
  if (!docType) return null;
  const isTos = docType === 'tos';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="text-sm font-bold text-amber-400">
            {isTos ? 'LCF Hub — Terms of Service' : 'LCF Hub — Privacy Policy'}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm px-2"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-300">
          <div className="text-[11px] text-slate-400">
            Last updated: December 2026 • Platform: LCF Hub
          </div>

          {isTos ? (
            <>
              <section className="space-y-1.5">
                <div className="font-semibold text-white">1. Acceptance &amp; Accounts</div>
                <p>
                  By creating an account on LCF Hub, you agree to follow these Terms. You are
                  responsible for keeping your login credentials secure and ensuring your display
                  name and profile details do not impersonate others or violate applicable laws.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">2. User Content &amp; Chats</div>
                <p>
                  You keep ownership of posts, reels, comments, photos, videos, voice notes, and
                  messages you share, but grant LCF Hub permission to host and display them within
                  the platform. Hate speech, scams, harassment, illegal content, and spam are
                  strictly prohibited in feeds, private chats, and 400-member group chats.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">3. Points, Referrals &amp; ₦1,000 Payouts</div>
                <p>
                  Members can earn 5 points per daily check-in and 80 points per valid referral.
                  2,000 points may be requested for redemption at ₦1,000 Naira, subject to manual
                  review and valid payout details. Fraudulent accounts, fake referrals, or automated
                  farming will result in point forfeiture, payout rejection, or permanent bans.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">4. Verified Badges &amp; Moderation</div>
                <p>
                  Verified badges may be earned or unlocked with points (500 pts) and can be
                  revoked for violations. Group creators act as admins/moderators and may remove or
                  ban members from their groups. All user reports (posts, reels, private chats,
                  and group messages) are forwarded to <strong>@lekkxygold</strong> for review,
                  content removal, or account action.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1.5">
                <div className="font-semibold text-white">1. Data We Collect</div>
                <p>
                  We collect your email address and account ID (visible only to you in Settings),
                  display name, username, bio, profile photo, friendship connections, points
                  balance, referral history, and last-seen timestamps.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">2. Media, Voice &amp; Cloud Storage</div>
                <p>
                  Photos, videos, reels, and in-browser voice notes uploaded in posts or chats are
                  stored securely via Cloudinary, while account profiles, messages, likes, group
                  rosters, and notifications are stored in Supabase.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">3. Payout Details &amp; Reports</div>
                <p>
                  Bank, OPay, or Payoneer details submitted for ₦1,000 point redemptions are used
                  strictly to process your payout. When content or messages are reported, the
                  reported item ID, reason, and reporter details are forwarded to{' '}
                  <strong>@lekkxygold</strong> for moderation review.
                </p>
              </section>

              <section className="space-y-1.5">
                <div className="font-semibold text-white">4. Privacy &amp; Account Deletion</div>
                <p>
                  We do not display your email address or user ID on public cards, feeds, or
                  profiles. You may delete your own posts or request full account/data removal at
                  any time by contacting platform moderation via <strong>@lekkxygold</strong>.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-400 text-slate-950 font-semibold px-4 py-1.5 text-xs hover:bg-amber-300"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default LegalModal;

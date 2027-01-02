
import React from 'react';

const LAST_UPDATED = 'January 2, 2027';

export function LegalModal({ docType, onClose }) {
  if (!docType) return null;

  const isTos = docType === 'tos';

  const Section = ({ title, children }) => (
    <section className="space-y-1.5">
      <div className="font-semibold text-white">{title}</div>
      <div>{children}</div>
    </section>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lcf-legal-title"
    >
      <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-slate-800 bg-slate-900 text-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div
            id="lcf-legal-title"
            className="text-sm font-bold text-amber-400"
          >
            {isTos
              ? 'LCF Hub — Terms of Service'
              : 'LCF Hub — Privacy Policy'}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="text-slate-400 hover:text-white text-sm px-2"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-300">
          <div className="text-[11px] text-slate-400">
            Last updated: {LAST_UPDATED} • Platform: LCF Hub
          </div>

          {isTos ? (
            <>
              <p>
                Welcome to LCF Hub. These Terms of Service govern your
                access to and use of LCF Hub, including its social feeds,
                messaging, Reels, groups, voice features, profiles,
                notifications, rewards and related services.
              </p>

              <Section title="1. Acceptance and Eligibility">
                <p>
                  By registering, accessing or using LCF Hub, you agree
                  to these Terms and applicable laws. If you do not agree,
                  do not use the platform. You must meet the minimum age
                  requirements applicable to the service and provide
                  accurate registration information. You are responsible
                  for protecting your login credentials and activity
                  carried out through your account.
                </p>
              </Section>

              <Section title="2. Accounts and Account Security">
                <p>
                  You must not impersonate another person, create accounts
                  for fraudulent purposes, misuse another person's
                  credentials or attempt to bypass account restrictions.
                  You should promptly report suspected unauthorised access.
                  LCF Hub may take reasonable security measures to protect
                  accounts and the platform.
                </p>
              </Section>

              <Section title="3. User Content and Ownership">
                <p>
                  You retain ownership of content you lawfully create and
                  share, including posts, comments, photographs, videos,
                  Reels, profile information and other submissions.
                  You grant LCF Hub a non-exclusive, worldwide,
                  royalty-free licence to host, store, reproduce,
                  technically process, display and distribute that content
                  as reasonably necessary to operate, secure and provide
                  the features you use.
                </p>
                <p>
                  This licence ends when your content is deleted or your
                  account is removed, except where limited retention is
                  reasonably necessary for legal compliance, security,
                  dispute resolution, backups or enforcement of these
                  Terms. Content already shared by others may remain
                  visible where technically or legally necessary.
                </p>
                <p>
                  You are responsible for ensuring that you have the
                  necessary rights and permissions to upload or share
                  material.
                </p>
              </Section>

              <Section title="4. Community Standards and Prohibited Content">
                <p>
                  LCF Hub does not permit content or behaviour involving:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Credible threats, violence or encouragement of harm.</li>
                  <li>Harassment, targeted abuse, bullying or intimidation.</li>
                  <li>Hateful content or unlawful discrimination.</li>
                  <li>Fraud, scams, phishing and deceptive impersonation.</li>
                  <li>Spam, malicious links and coordinated manipulation.</li>
                  <li>Sexual exploitation or abuse, especially involving minors.</li>
                  <li>Illegal material or content that violates another person's rights.</li>
                  <li>Malware, attempts to compromise accounts or platform systems.</li>
                  <li>Other material prohibited by applicable law or these Terms.</li>
                </ul>
                <p>
                  Users must not use LCF Hub to facilitate unlawful
                  activities or interfere with another person's safe use
                  of the platform.
                </p>
              </Section>

              <Section title="5. LCF Guardian and Automated Moderation">
                <p>
                  LCF Hub may use automated moderation systems, including
                  AI-assisted tools referred to as LCF Guardian, to help
                  identify potentially harmful, prohibited, suspicious or
                  spam-related public content.
                </p>
                <p>
                  Depending on the feature and moderation configuration,
                  public posts, comments, Reels, group content, profile
                  information and associated media may be checked.
                  These systems may classify content, identify patterns,
                  flag submissions and recommend or apply proportionate
                  safety measures.
                </p>
                <p>
                  Automated results may be inaccurate. Significant
                  adverse decisions, including permanent account
                  termination, should not be based solely on an
                  automated classification without appropriate human
                  review. Users may request a review or challenge
                  moderation decisions through the available appeal
                  process.
                </p>
                <p>
                  Private messages are not routinely scanned by the
                  initial public-content moderation system. If a user
                  reports a private conversation, relevant reported
                  material may be made available to authorised
                  moderators for investigation, subject to applicable
                  privacy requirements.
                </p>
              </Section>

              <Section title="6. Reports, Moderation and Appeals">
                <p>
                  Users may report content or accounts they believe
                  violate these Terms. Reports may be reviewed by
                  authorised moderators and supported by automated
                  detection tools.
                </p>
                <p>
                  Depending on the circumstances, LCF Hub may issue
                  warnings, restrict features, hide or remove content,
                  temporarily suspend accounts or permanently disable
                  accounts. Serious safety concerns may require urgent
                  action.
                </p>
                <p>
                  Users may appeal eligible moderation decisions by
                  contacting the moderation team through the platform.
                  Appeals will be reviewed in accordance with the
                  available review process. Abusive or knowingly false
                  reports may themselves violate these Terms.
                </p>
              </Section>

              <Section title="7. Groups and Community Administrators">
                <p>
                  Group administrators may manage membership, enforce
                  reasonable group rules and remove inappropriate
                  submissions from their groups. Group administrators
                  must not misuse administrative privileges, expose
                  private information or discriminate unlawfully.
                  Platform-level moderation decisions remain subject
                  to LCF Hub's policies.
                </p>
              </Section>

              <Section title="8. Points, Referrals and Rewards">
                <p>
                  LCF Hub may provide points or other promotional
                  rewards for eligible activities. Current reward
                  examples include 5 points for a qualifying daily
                  check-in and 80 points for a valid referral.
                  The current redemption arrangement provides that
                  2,000 eligible points may be submitted for a
                  ₦1,000 redemption request.
                </p>
                <p>
                  Rewards are subject to eligibility, verification,
                  fraud checks, available programme rules and
                  applicable law. A displayed points balance does
                  not guarantee a cash payment. LCF Hub may reject
                  fraudulent referrals, duplicate accounts,
                  automated farming or manipulated activity.
                </p>
                <p>
                  Any changes to reward rates, eligibility or
                  redemption conditions will be communicated through
                  the platform where reasonably practicable.
                  Users should review the current programme rules
                  before requesting a redemption.
                </p>
              </Section>

              <Section title="9. Verification Badges">
                <p>
                  Verification badges are platform indicators and
                  do not necessarily represent government approval,
                  professional accreditation or an endorsement of
                  every statement made by a user. Where badge access
                  is linked to points, the applicable programme
                  conditions will apply. Badges may be removed
                  following misuse, impersonation or policy violations.
                </p>
              </Section>

              <Section title="10. Third-Party Services">
                <p>
                  LCF Hub uses third-party services to support
                  infrastructure, authentication, database operations,
                  media hosting and other platform functions.
                  These services may have their own terms and privacy
                  practices. LCF Hub is not responsible for
                  independent third-party services outside its
                  reasonable control.
                </p>
              </Section>

              <Section title="11. Availability and Service Changes">
                <p>
                  We may update, suspend, restrict or discontinue
                  features for security, maintenance, legal,
                  operational or business reasons. We cannot guarantee
                  uninterrupted service, permanent storage of every
                  item or compatibility with every device or browser.
                </p>
              </Section>

              <Section title="12. Intellectual Property and Misuse">
                <p>
                  LCF Hub's platform software, branding, design and
                  original platform materials are protected by
                  applicable intellectual property laws. Users may
                  not copy, reverse engineer, exploit or interfere
                  with platform systems except where expressly
                  permitted by law.
                </p>
              </Section>

              <Section title="13. Account Suspension and Termination">
                <p>
                  You may stop using LCF Hub and request account
                  deletion. We may restrict or terminate access for
                  serious or repeated violations, security threats,
                  fraudulent activity or legal obligations. Where
                  appropriate, users will have an opportunity to
                  understand and challenge a decision.
                </p>
                <p>
                  Outstanding reward requests, disputes and
                  information that must lawfully be retained may
                  be handled separately from account deletion.
                </p>
              </Section>

              <Section title="14. Limitation of Liability">
                <p>
                  To the extent permitted by applicable law, LCF Hub
                  is not liable for indirect or consequential losses
                  arising from ordinary service interruptions,
                  user-generated content or third-party services.
                  Nothing in these Terms excludes liability that
                  cannot lawfully be excluded, including applicable
                  consumer or statutory rights.
                </p>
              </Section>

              <Section title="15. Changes to These Terms">
                <p>
                  We may revise these Terms as the platform develops.
                  The updated version and revision date will be
                  published here. Material changes will be
                  communicated through appropriate platform
                  notifications where reasonably practicable.
                </p>
              </Section>

              <Section title="16. Applicable Law and Contact">
                <p>
                  These Terms are intended to operate in accordance
                  with applicable laws of Nigeria and any other
                  mandatory laws applicable to users. Questions,
                  complaints or appeals may be directed to
                  <strong> @lekkxygold</strong> through LCF Hub.
                </p>
              </Section>
            </>
          ) : (
            <>
              <p>
                This Privacy Policy explains how LCF Hub collects,
                uses, stores, shares and protects personal information
                when you use the platform. It should be read together
                with our Terms of Service.
              </p>

              <Section title="1. Information We Collect">
                <p>
                  Depending on the features you use, we may collect:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Email address and account identifier.</li>
                  <li>Display name, username, biography and profile photo.</li>
                  <li>Posts, comments, Reels, uploaded photographs and videos.</li>
                  <li>Messages, voice notes and group interactions necessary to provide communication features.</li>
                  <li>Friendship connections, group membership and interaction records.</li>
                  <li>Points balances, referral activity and redemption information.</li>
                  <li>Last-seen information, notification preferences and service activity.</li>
                  <li>Reports, moderation records, appeals and relevant security information.</li>
                  <li>Technical information such as browser, device and diagnostic information where collected.</li>
                </ul>
              </Section>

              <Section title="2. How We Use Information">
                <p>
                  We use information to create and manage accounts,
                  provide communication and social features, display
                  content, operate groups, process eligible rewards,
                  respond to reports, prevent fraud, maintain security,
                  troubleshoot technical issues and comply with legal
                  obligations.
                </p>
              </Section>

              <Section title="3. Automated Moderation and LCF Guardian">
                <p>
                  LCF Hub may use automated systems and AI-assisted
                  moderation tools to help detect spam, scams,
                  harassment, prohibited material and other potential
                  policy violations in public platform content.
                </p>
                <p>
                  Public posts, comments, Reels, group content,
                  profile information and associated media may be
                  analysed for content safety. Depending on the
                  moderation technology used, relevant content or
                  technical information may be processed by
                  third-party service providers acting on our behalf.
                </p>
                <p>
                  Automated tools may flag content, recommend
                  moderation actions or block content that meets
                  configured high-confidence safety rules.
                  Automated systems can make mistakes. Users may
                  request human review and challenge eligible
                  moderation decisions. Permanent account
                  termination and other significant adverse
                  decisions should receive appropriate human review.
                </p>
                <p>
                  The initial LCF Guardian implementation is designed
                  for public content. Private messages are not
                  routinely scanned by that public-content system.
                  If a private conversation is reported, the
                  relevant reported material may be reviewed by
                  authorised moderators.
                </p>
              </Section>

              <Section title="4. Messages, Voice and Communication">
                <p>
                  LCF Hub processes messages, voice notes, call
                  signalling information and related technical data
                  to provide communication features. Depending on
                  the feature, information may be stored or
                  temporarily processed by our infrastructure
                  providers.
                </p>
                <p>
                  We do not describe LCF Hub as an end-to-end
                  encrypted messaging service unless that feature
                  has been specifically implemented and verified.
                  Users should avoid sharing highly sensitive
                  information through the platform.
                </p>
                <p>
                  If a user reports a conversation, relevant
                  reported content and report information may be
                  accessed by authorised moderators for review.
                </p>
              </Section>

              <Section title="5. Media and Cloud Storage">
                <p>
                  Photos, videos, Reels and other media may be
                  uploaded to Cloudinary for media hosting and
                  delivery. Account information, messages,
                  notifications, group records and other application
                  data may be stored using Supabase infrastructure.
                </p>
                <p>
                  These providers process information as needed
                  to provide their services. Their own security,
                  retention and processing terms may also apply.
                  Media deletion and backup removal may take
                  additional time depending on provider systems
                  and legitimate retention requirements.
                </p>
              </Section>

              <Section title="6. Reports and Moderation Records">
                <p>
                  When a user submits a report, we may collect the
                  reported content identifier, report category,
                  explanation, relevant content and information
                  about the reporting account. Moderation records
                  may include decisions, reasons, timestamps,
                  appeals and enforcement history.
                </p>
                <p>
                  Access to these records is restricted to
                  authorised personnel and systems that need
                  the information for safety, security,
                  investigations or legal compliance.
                </p>
              </Section>

              <Section title="7. Points and Payout Information">
                <p>
                  If you request a reward redemption, we may
                  process the payout information you provide,
                  such as bank, OPay or Payoneer details,
                  where applicable. This information is used
                  to verify and process eligible requests,
                  prevent fraud and maintain necessary
                  transaction records.
                </p>
                <p>
                  Users should submit accurate payout details
                  and avoid sharing payment credentials,
                  passwords or one-time verification codes.
                </p>
              </Section>

              <Section title="8. Legal Bases for Processing">
                <p>
                  Where required by applicable data protection
                  law, we process personal information on
                  appropriate legal grounds. Depending on
                  the purpose, these may include providing
                  the services requested by you, complying
                  with legal obligations, pursuing legitimate
                  interests such as platform safety and fraud
                  prevention, or obtaining consent where
                  consent is required.
                </p>
              </Section>

              <Section title="9. Sharing and Third-Party Processors">
                <p>
                  We may share necessary information with
                  infrastructure and service providers,
                  including Supabase and Cloudinary, and
                  with authorised personnel handling support,
                  security and moderation.
                </p>
                <p>
                  Information may also be disclosed where
                  required by law, valid legal process,
                  protection of users or investigation of
                  serious security incidents. We do not
                  sell personal information as a commercial
                  data-broker service.
                </p>
              </Section>

              <Section title="10. International Data Transfers">
                <p>
                  Some service providers may process or store
                  information outside Nigeria. Where
                  applicable, LCF Hub will take steps
                  required by relevant data protection law
                  to ensure appropriate safeguards for
                  international transfers.
                </p>
              </Section>

              <Section title="11. Data Retention">
                <p>
                  We retain personal information for as long
                  as reasonably necessary to provide the
                  platform, maintain accounts, process
                  transactions, resolve disputes, enforce
                  policies, protect users and comply with
                  legal obligations.
                </p>
                <p>
                  Retention periods vary depending on the
                  type of information, purpose and applicable
                  legal requirements. Information may remain
                  in backups for a limited period after
                  deletion from active systems.
                </p>
              </Section>

              <Section title="12. Security">
                <p>
                  We use reasonable technical and
                  organisational measures to protect
                  information against unauthorised access,
                  loss, misuse or disclosure. No online
                  service can guarantee absolute security.
                  Users should protect their passwords
                  and report suspected account compromise.
                </p>
              </Section>

              <Section title="13. Your Privacy Rights">
                <p>
                  Subject to applicable law and relevant
                  exceptions, you may have the right to:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Request access to personal information about you.</li>
                  <li>Request correction of inaccurate information.</li>
                  <li>Request deletion of personal information.</li>
                  <li>Object to or request restriction of certain processing.</li>
                  <li>Request a copy of eligible information in a portable format.</li>
                  <li>Withdraw consent where processing relies on consent.</li>
                  <li>Request human intervention and challenge eligible automated decisions.</li>
                  <li>Lodge a complaint with the relevant data protection authority.</li>
                </ul>
                <p>
                  These rights may be subject to lawful
                  limitations, including information that
                  must be retained for legal, security
                  or dispute purposes.
                </p>
              </Section>

              <Section title="14. Account and Data Deletion">
                <p>
                  You may delete eligible content through
                  available platform controls or request
                  account and personal data deletion by
                  contacting <strong>@lekkxygold</strong>.
                  We may need to verify your identity
                  before acting on a request.
                </p>
                <p>
                  Deletion requests will be handled in
                  accordance with applicable law. Certain
                  transaction, security, fraud-prevention
                  or legal records may need to be retained
                  for an appropriate period.
                </p>
              </Section>

              <Section title="15. Children's Privacy">
                <p>
                  LCF Hub is not intended to be used in
                  violation of applicable child-protection
                  or minimum-age requirements. We do not
                  knowingly permit unlawful exploitation
                  of children. If we become aware that
                  personal information has been collected
                  unlawfully from a child, we will take
                  appropriate steps in accordance with
                  applicable law.
                </p>
              </Section>

              <Section title="16. Cookies and Local Storage">
                <p>
                  The platform may use browser storage,
                  cookies or similar technologies to
                  maintain authentication, remember
                  preferences, support application
                  functionality and improve security.
                  Browser settings may allow you to
                  control certain storage technologies,
                  although disabling them may affect
                  platform functionality.
                </p>
              </Section>

              <Section title="17. Changes to This Policy">
                <p>
                  We may update this Privacy Policy as
                  our services, moderation systems,
                  infrastructure or legal requirements
                  change. The latest version and its
                  revision date will be displayed here.
                  Material changes will be communicated
                  through appropriate platform channels
                  where reasonably practicable.
                </p>
              </Section>

              <Section title="18. Contact and Complaints">
                <p>
                  For privacy questions, access requests,
                  deletion requests or complaints,
                  contact <strong>@lekkxygold</strong>
                  through LCF Hub. You may also contact
                  the relevant data protection authority
                  where applicable.
                </p>
              </Section>
            </>
          )}

          <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-400">
            LCF Hub — Connect. Chat. Stay Connected.
            <br />
            These documents are platform policy drafts and
            should be reviewed by a qualified Nigerian
            privacy/legal professional before formal
            publication.
          </div>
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

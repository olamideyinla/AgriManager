/** AgriManagerX — shared email template registry (send-notice + send-welcome-email). */

import { escapeHtml } from './email-shell.ts'

export const APP_URL = 'https://www.agrimanagerx.com'

export type TemplateName = 'sync-fixed' | 'login-to-resync' | 'welcome' | 'password-reset' | 'complete-profile' | 'sponsorship-request' | 'sponsorship-active' | 'institution-invite'

export interface TemplateResult {
  subject: string
  subheading?: string
  heading: string
  bodyHtml: string
  ctaText?: string
  ctaUrl?: string
}

export const TEMPLATES: Record<TemplateName, (vars: Record<string, string>) => TemplateResult> = {
  'sync-fixed': (vars) => ({
    subject: 'Fixed — your stuck record can now sync',
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p>We found and fixed a bug that was blocking a record from saving to the server in your account. It wasn't anything you did wrong.</p>
      <p>To finish syncing it: open the app, go to <strong>Sync Status</strong>, and tap <strong>Retry</strong> next to the record listed under "Needs attention." It should sync right away.</p>
      <p>Sorry for the inconvenience — reply to this email if you still see an error after retrying.</p>
    `,
    ctaText: 'Open Sync Status',
    ctaUrl: `${APP_URL}/sync`,
  }),
  'login-to-resync': (vars) => ({
    subject: 'Fixed — just open the app to finish syncing your records',
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p>We found and fixed a bug that was blocking some of your older records from saving to the server. It wasn't anything you did wrong, and there's nothing you need to set up.</p>
      <p>Just open the AgriManagerX app and make sure you're logged in — it will pick up and sync those records automatically in the background the next time it connects.</p>
      <p>Reply to this email if anything still looks stuck after that.</p>
    `,
    ctaText: 'Open AgriManagerX',
    ctaUrl: APP_URL,
  }),
  welcome: (vars) => ({
    subject: 'Welcome to AgriManagerX 🌾',
    subheading: 'Your farm, finally in one place',
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p>Welcome to AgriManagerX! Your farm is set up and ready. Here's how to get the most out of it in your first week:</p>
      <ul style="margin:0 0 0 1.1em;padding:0">
        <li style="margin-bottom:8px">Record daily production each morning: eggs, feed, mortality, whatever applies to your enterprises.</li>
        <li style="margin-bottom:8px">Add your team so workers can enter their own data from their phones.</li>
        <li style="margin-bottom:8px">Check your Dashboard for real-time cost-per-unit and profit numbers as records come in.</li>
      </ul>
      <p>AgriManagerX works fully offline. Everything syncs automatically once you're back online, so don't worry about spotty signal in the field.</p>
      <p><strong>Everything you can do in AgriManagerX:</strong></p>
      <ul style="margin:0 0 0 1.1em;padding:0">
        <li style="margin-bottom:8px">Livestock & crop tracking: health, feed, growth, and per-batch cost, for every flock or field.</li>
        <li style="margin-bottom:8px">Inventory: real-time stock levels with low-stock alerts, so you never run out or over-order.</li>
        <li style="margin-bottom:8px">Health records & reminders: vaccination and treatment schedules that build themselves, plus medication withdrawal tracking.</li>
        <li style="margin-bottom:8px">Task management: daily checklists for workers and a live completion view for supervisors.</li>
        <li style="margin-bottom:8px">Invoicing & receipts: bill customers, record payments, and chase what's owed with an aging report.</li>
        <li style="margin-bottom:8px">Procurement: purchase orders that update your inventory and books the moment stock arrives.</li>
        <li style="margin-bottom:8px">Payroll: country-aware statutory deductions and one-click monthly pay runs.</li>
        <li style="margin-bottom:8px">Machinery & equipment: service schedules, fuel logs, and true running cost per machine.</li>
        <li style="margin-bottom:8px">Reports & decision tools: live dashboards, break-even pricing, and sell-or-wait calculators driven by your own numbers.</li>
      </ul>
      <p><strong>Know a farmer who'd benefit from AgriManagerX?</strong> Share your referral link and earn a 20% commission whenever someone you invite upgrades to Pro. Find your link under <strong>Refer & Earn</strong> in Settings.</p>
      <p>Questions? Just reply to this email. A real person reads these.</p>
    `,
    ctaText: 'Open Your Dashboard',
    ctaUrl: `${APP_URL}/dashboard`,
  }),
  'complete-profile': (vars) => ({
    subject: 'Finish setting up your AgriManagerX farm',
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p>You started creating an AgriManagerX account, but your farm profile never finished setting up on our servers.</p>
      <p>If you're opening the app on the <strong>same phone or browser</strong> you first signed up with, just sign in again — it should pick up right where you left off and finish syncing automatically.</p>
      <p>If you've switched devices, or cleared the app's data since then, you'll need to redo the quick farm setup — sorry for the hassle. Either way, reply to this email and we're happy to help directly.</p>
    `,
    ctaText: 'Open AgriManagerX',
    ctaUrl: APP_URL,
  }),
  'password-reset': (vars) => ({
    subject: 'Reset your AgriManagerX password',
    heading: 'Reset your password',
    bodyHtml: `
      <p>We received a request to reset the password on your AgriManagerX account${vars.email ? ` (${escapeHtml(vars.email)})` : ''}.</p>
      <p>Tap the button below to choose a new password. This link expires in 1 hour and can only be used once.</p>
      <p style="color:#888;font-size:13px">If you didn't request this, you can safely ignore this email — your password won't be changed.</p>
    `,
    ctaText: 'Reset Password',
    ctaUrl: vars.resetLink ?? APP_URL,
  }),
  'sponsorship-request': (vars) => ({
    subject: `${vars.institutionName ?? 'An institution'} wants to sponsor your AgriManagerX subscription`,
    subheading: 'Action needed — approve in the app',
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p><strong>${escapeHtml(vars.institutionName ?? 'An institution')}</strong> would like to sponsor your AgriManagerX <strong>${escapeHtml(vars.tier ?? 'Pro')}</strong> subscription — they'll cover the billing, at no cost to you.</p>
      <p>Nothing changes yet. Open the app and go to <strong>Settings → Subscription</strong> to review and approve (or decline) the request.</p>
      <p style="color:#888;font-size:13px">If you weren't expecting this, you can safely decline it in the app, or reply to this email with any questions.</p>
    `,
    ctaText: 'Review Request',
    ctaUrl: `${APP_URL}/settings/subscription`,
  }),
  'sponsorship-active': (vars) => ({
    subject: `You're now enrolled in ${vars.tier ?? 'Pro'}, sponsored by ${vars.institutionName ?? 'your institution'}`,
    heading: `Hi ${escapeHtml(vars.name ?? 'there')},`,
    bodyHtml: `
      <p>Your AgriManagerX <strong>${escapeHtml(vars.tier ?? 'Pro')}</strong> subscription is now active, sponsored by <strong>${escapeHtml(vars.institutionName ?? 'your institution')}</strong>. They're billed directly — there's nothing for you to pay.</p>
      <p>You can see your sponsorship details any time under <strong>Settings → Subscription</strong>, including an option to end it if you ever need to.</p>
      <p style="color:#888;font-size:13px">If you didn't expect this, reply to this email and we'll look into it.</p>
    `,
    ctaText: 'View Subscription',
    ctaUrl: `${APP_URL}/settings/subscription`,
  }),
  'institution-invite': (vars) => ({
    subject: `You're invited to join ${vars.institutionName ?? 'an institution'} on AgriManagerX`,
    heading: 'You’ve been invited',
    bodyHtml: `
      <p><strong>${escapeHtml(vars.institutionName ?? 'An institution')}</strong> has invited you to join their AgriManagerX Institution Portal as an <strong>${escapeHtml(vars.role ?? 'owner')}</strong>.</p>
      <p>From there you can sponsor farmers' subscriptions, manage programmes and cohorts, and assign field officers.</p>
      <p>Tap the button below to create your account. This link can only be used once, so don't forward it.</p>
    `,
    ctaText: 'Accept Invite',
    ctaUrl: vars.inviteLink ?? APP_URL,
  }),
}

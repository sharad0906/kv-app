import { en } from '@kv/i18n';
const errors = en.errors as Record<string, string>;
/** Problem.code -> friendly message (shared with mobile i18n) */
export const friendly = (code?: string) => (code && errors[code]) || errors.UNKNOWN;
export const t = {
  title: 'Whistle-Up Admin', phone: 'Mobile number', sendOtp: 'Send OTP', otp: 'One-time code', signIn: 'Sign in', signOut: 'Sign out',
  notAdmin: 'This console is for platform admins only.', invalidPhone: 'Enter a valid 10-digit mobile number', loading: 'Loading', retry: 'Retry',
  nav: { verification: 'Verification queue', users: 'Users', refunds: 'Refunds & disputes', sports: 'Sports & config', moderation: 'Moderation', payouts: 'Payouts', academies: 'Academies', tournaments: 'Tournaments', disputes: 'Match disputes', selectors: 'Selector approvals', selector: 'Selector workspace' },
  soon: 'Coming in a later milestone',
};

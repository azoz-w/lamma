/**
 * Privacy policy version the user consents to. Bump when /privacy changes materially; users
 * with an older (or no) consentVersion are asked again.
 */
export const CONSENT_VERSION = "2026-12-01";

export const hasCurrentConsent = (u: { consentedAt: Date | null; consentVersion: string | null }) =>
  u.consentedAt !== null && u.consentVersion === CONSENT_VERSION;

/**
 * Centralized environment-driven configuration for monetization, analytics,
 * and search engine verification. Never hardcode private credentials or IDs here.
 */

export type AdPlacementKey =
  | 'home-mid-leaderboard'
  | 'monthly-below-grid'
  | 'month-detail-leaderboard'
  | 'yearly-below-grid'
  | 'templates-bottom'
  | 'builder-bottom'
  | 'excel-bottom'
  | 'holidays-bottom'
  | 'staff-bottom'
  | 'es-bottom'
  | 'printable-hub-mid'
  | 'blank-calendar-mid'
  | 'birthday-calendar-mid'
  | 'academic-calendar-mid'
  | 'fiscal-calendar-mid'
  | 'weekly-planner-mid'
  | 'habit-tracker-mid'
  | 'custom-planner-bottom'
  | 'holiday-hub-bottom'
  | 'guide-mid-article'
  | `holiday-${string}-mid`;

const env = import.meta.env;

export const SITE_CONFIG = {
  siteUrl: (env.PUBLIC_SITE_URL || 'https://daypress.app').replace(/\/$/, ''),

  // Display Advertising (Google AdSense) — completely inactive unless PUBLIC_ADSENSE_CLIENT is set
  adsenseClient: (env.PUBLIC_ADSENSE_CLIENT || '').trim(),
  adSlots: {
    leaderboard: (env.PUBLIC_ADSENSE_SLOT_LEADERBOARD || '').trim(),
    inContent: (env.PUBLIC_ADSENSE_SLOT_IN_CONTENT || '').trim(),
    sidebar: (env.PUBLIC_ADSENSE_SLOT_SIDEBAR || '').trim(),
    mobileBanner: (env.PUBLIC_ADSENSE_SLOT_MOBILE || '').trim(),
  },

  // Analytics (optional, zero scripts rendered unless configured via environment)
  ga4MeasurementId: (env.PUBLIC_GA4_MEASUREMENT_ID || '').trim(),
  plausibleDomain: (env.PUBLIC_PLAUSIBLE_DOMAIN || '').trim(),

  // Search Engine Verification (Google Search Console & Bing Webmaster Tools)
  googleSiteVerification: (env.PUBLIC_GSC_VERIFICATION || '').trim(),
  bingSiteVerification: (env.PUBLIC_BING_VERIFICATION || '').trim(),
} as const;

export function isAdSenseConfigured(): boolean {
  return /^ca-pub-\d{10,20}$/.test(SITE_CONFIG.adsenseClient);
}

export function resolveAdSlotId(
  size: 'leaderboard' | 'skyscraper' | 'rectangle' | 'mobile-banner',
  explicitSlotId?: string
): string {
  if (explicitSlotId && /^\d{6,20}$/.test(explicitSlotId)) return explicitSlotId;
  switch (size) {
    case 'skyscraper':
      return SITE_CONFIG.adSlots.sidebar;
    case 'rectangle':
      return SITE_CONFIG.adSlots.inContent;
    case 'mobile-banner':
      return SITE_CONFIG.adSlots.mobileBanner;
    default:
      return SITE_CONFIG.adSlots.leaderboard;
  }
}

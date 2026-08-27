/**
 * LexGuard AI — Application Metadata & Global Constants
 */

export const APP_CONFIG = {
  name: 'LexGuard AI',
  tagline: 'AI-Powered Legal Document Risk & Compliance Analyzer',
  version: '1.0.0-prototype',
  description: 'AI-assisted first-pass contract risk and compliance review system.',

  // Product Positioning Constants (PRD Mandated)
  positioning: {
    systemRole: 'AI-assisted first-pass legal/compliance contract review system',
    isNotLegalAdvice: true,
    disclaimerText: 'AI-assisted review only. Human legal review is required for all material findings.',
    phrasingGuidelines: {
      allowed: ['Potential compliance issue identified', 'Weak retention language surfaced', 'Review recommended'],
      prohibited: ['This contract is legally non-compliant', 'This agreement is legally invalid', 'Safe to sign'],
    },
  },

  support: {
    contactEmail: 'compliance-support@lexguard.ai',
    documentationUrl: '/docs',
  },
} as const;

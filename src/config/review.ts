/**
 * LexGuard AI — Review Domain & Contract Configuration
 */

export const REVIEW_CONFIG = {
  // Phase 0 Scope Constraints
  primaryScope: {
    contractType: 'Vendor Service Agreement',
    reviewProfile: 'Contract Risk + Data Protection',
    complianceSources: [
      'EU GDPR Article 28 (Data Processor Obligations)',
      'EU GDPR Article 32 (Security of Processing)',
      'EU GDPR Article 33 (Data Breach Notification)',
      'Controlled Procurement Risk Playbook',
    ],
  },

  supportedFileTypes: {
    allowedExtensions: ['.pdf', '.docx', '.txt'],
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ],
    maxFileSizeBytes: 10 * 1024 * 1024, // 10MB
    maxPageCount: 50,
  },

  severityWeights: {
    CRITICAL: 1.0,
    HIGH: 0.75,
    MEDIUM: 0.50,
    LOW: 0.25,
    INFORMATIONAL: 0.0,
  },

  clauseTaxonomy: [
    'parties',
    'definitions',
    'scope',
    'fees_and_payment',
    'confidentiality',
    'data_protection',
    'information_security',
    'intellectual_property',
    'liability',
    'indemnification',
    'warranty',
    'insurance',
    'audit_rights',
    'subcontracting',
    'term_and_renewal',
    'termination',
    'data_retention',
    'dispute_resolution',
    'governing_law',
    'force_majeure',
    'notices',
    'assignment',
  ] as const,

  issueTypes: [
    'missing_clause',
    'weak_clause',
    'ambiguous_clause',
    'conflict',
    'exposure',
    'compliance_gap',
    'unusual_provision',
  ] as const,

  statusStateMachine: {
    NEW: ['IN_REVIEW', 'CONFIRMED', 'DISMISSED'],
    IN_REVIEW: ['CONFIRMED', 'DISMISSED', 'EDITED', 'ESCALATED'],
    CONFIRMED: ['IN_REVIEW', 'EDITED', 'ESCALATED'],
    DISMISSED: ['IN_REVIEW'],
    EDITED: ['CONFIRMED', 'ESCALATED'],
    ESCALATED: ['IN_REVIEW', 'CONFIRMED', 'DISMISSED'],
  },
} as const;

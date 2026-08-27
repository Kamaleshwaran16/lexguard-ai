import { LLMProvider, ClauseIntelligenceInput, LLMProviderResult } from './provider';
import { ClauseCategory, ClauseType, ClauseAttributes } from '@/types';
import { ClauseIntelligenceSchema } from './schemas/clause-intelligence';

/**
 * Deterministic heuristic Mock LLM Provider for offline testing & benchmark suite.
 * Evaluates contract clause text against standard legal keyword patterns.
 */
export class MockLLMProvider implements LLMProvider {
  id = 'mock';
  modelName = 'mock-heuristic-v1';

  async analyzeClause(input: ClauseIntelligenceInput): Promise<LLMProviderResult> {
    const startTime = Date.now();
    const text = input.rawText.toLowerCase();

    let category: ClauseCategory = 'scope';
    let clauseType: ClauseType = 'obligation';

    // Heuristic Category Detection
    if (/\b(data protection|gdpr|personal data|data controller|data processor)\b/.test(text)) {
      category = 'data_protection';
    } else if (/\b(indemnif|hold harmless)\b/.test(text)) {
      category = 'indemnification';
    } else if (/\b(liab|consequential damage|aggregate liability|cap on liability)\b/.test(text)) {
      category = 'liability';
    } else if (/\b(confidential|non-disclosure|proprietary information)\b/.test(text)) {
      category = 'confidentiality';
    } else if (/\b(intellectual property|copyright|patent|trademark|ownership of work)\b/.test(text)) {
      category = 'intellectual_property';
    } else if (/\b(terminat|cancel agreement|expiration)\b/.test(text)) {
      category = 'termination';
    } else if (/\b(governing law|jurisdiction|courts of|delaware|venue)\b/.test(text)) {
      category = 'governing_law';
    } else if (/\b(audit|inspect records|examination)\b/.test(text)) {
      category = 'audit_rights';
    } else if (/\b(subcontract|sub-processor|assign)\b/.test(text)) {
      category = 'subcontracting';
    } else if (/\b(warrant|guarantee|merchantability)\b/.test(text)) {
      category = 'warranty';
    } else if (/\b(fee|payment|invoice|pricing)\b/.test(text)) {
      category = 'fees_and_payment';
    } else if (/\b(insurance|policy|coverage)\b/.test(text)) {
      category = 'insurance';
    } else if (/\b(security|technical and organizational measures|encryption)\b/.test(text)) {
      category = 'information_security';
    } else if (/\b(retention|retain records|store data)\b/.test(text)) {
      category = 'data_retention';
    } else if (/\b(force majeure|act of god|unforeseen)\b/.test(text)) {
      category = 'force_majeure';
    } else if (/\b(notice|written notice|communication)\b/.test(text)) {
      category = 'notices';
    } else if (/\b(definition|means|shall have the meaning)\b/.test(text)) {
      category = 'definitions';
      clauseType = 'definition';
    } else if (/\b(parties|between|agreement by)\b/.test(text)) {
      category = 'parties';
    }

    // Heuristic Clause Type Detection
    if (clauseType !== 'definition') {
      if (/\b(shall not|must not|prohibited|neither party shall)\b/.test(text)) {
        clauseType = 'prohibition';
      } else if (/\b(may|entitled to|right to|option)\b/.test(text)) {
        clauseType = 'permission';
      } else if (/\b(subject to|provided that|in the event|if)\b/.test(text)) {
        clauseType = 'condition';
      } else if (/\b(represents and warrants|represents that)\b/.test(text)) {
        clauseType = 'representation';
      } else if (/\b(warrants|guarantees)\b/.test(text)) {
        clauseType = 'warranty';
      } else if (/\b(remedy|sole remedy|liquidated damages)\b/.test(text)) {
        clauseType = 'remedy';
      } else if (/\b(shall|must|agrees to|obligated to)\b/.test(text)) {
        clauseType = 'obligation';
      }
    }

    const attributes: ClauseAttributes = {
      containsDataProcessing: /\b(data|personal data|process|processor)\b/.test(text),
      containsSecurityObligation: /\b(security|encrypt|firewall|iso 27001|tom)\b/.test(text),
      containsRetentionRequirement: /\b(retention|retain|store for|archive)\b/.test(text),
      containsDeletionRequirement: /\b(delete|destroy|return data|purge)\b/.test(text),
      containsAuditRight: /\b(audit|inspect|access to books|verify)\b/.test(text),
      containsSubcontractingProvision: /\b(subcontract|sub-processor|delegate)\b/.test(text),
      containsLiabilityAllocation: /\b(liability|cap|consequential|aggregate)\b/.test(text),
      containsIndemnity: /\b(indemnif|hold harmless)\b/.test(text),
      containsTerminationRight: /\b(terminat|cancel|expire|notice of termination)\b/.test(text),
      containsIPOwnership: /\b(intellectual property|patent|copyright|ownership)\b/.test(text),
    };

    const output = ClauseIntelligenceSchema.parse({
      category,
      clauseType,
      confidence: 0.92,
      attributes,
    });

    const durationMs = Date.now() - startTime;

    return {
      output,
      promptTokens: Math.floor(input.rawText.length / 4) + 150,
      completionTokens: 80,
      durationMs,
    };
  }
}

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { ingestKnowledgeSourcePipeline } from '../src/lib/rag/ingestion';
import { RawLegalSection } from '../src/lib/rag/chunking';

async function seedKnowledgeBase() {
  console.log('📚 LexGuard AI — Seeding Compliance Knowledge Base...\n');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:54321';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'mock-service-role-key';
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // ---------------------------------------------------------
  // 1. Tier 1: Primary Legal Source — EU GDPR Article 28
  // ---------------------------------------------------------
  const gdprArt28Sections: RawLegalSection[] = [
    {
      sectionReference: "EU GDPR Article 28(1) Processor Guarantees",
      text: "Where processing is to be carried out on behalf of a controller, the controller shall use only processors providing sufficient guarantees to implement appropriate technical and organizational measures in such a manner that processing will meet the requirements of this Regulation and ensure the protection of the rights of the data subject."
    },
    {
      sectionReference: "EU GDPR Article 28(2) Subprocessor Authorization",
      text: "The processor shall not engage another processor without prior specific or general written authorization of the controller. In the case of general written authorization, the processor shall inform the controller of any intended changes concerning the addition or replacement of other processors, thereby giving the controller the opportunity to object to such changes."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(a) Documented Instructions",
      text: "Processing by a processor shall be governed by a contract or other legal act under Union or Member State law. That contract shall set out the subject-matter, duration, nature and purpose of processing. The processor processes personal data only on documented instructions from the controller, including with regard to transfers of personal data to a third country or international organization."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(b) Confidentiality Obligation",
      text: "The processor shall ensure that persons authorized to process the personal data have committed themselves to confidentiality or are under an appropriate statutory obligation of confidentiality."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(c) Security Measures",
      text: "The processor shall take all measures required pursuant to Article 32 regarding the security of processing."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(e) Data Subject Rights Assistance",
      text: "The processor shall assist the controller by appropriate technical and organizational measures, insofar as this is possible, for the fulfillment of the controller's obligation to respond to requests for exercising the data subject's rights."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(g) Data Deletion & Return",
      text: "At the choice of the controller, the processor shall delete or return all the personal data to the controller after the end of the provision of services relating to processing, and delete existing copies unless Union or Member State law requires storage of the personal data."
    },
    {
      sectionReference: "EU GDPR Article 28(3)(h) Audit & Inspection Rights",
      text: "The processor shall make available to the controller all information necessary to demonstrate compliance with the obligations laid down in this Article and allow for and contribute to audits, including inspections, conducted by the controller or another auditor mandated by the controller."
    }
  ];

  await ingestKnowledgeSourcePipeline(supabase, {
    authorityTier: 'TIER_1',
    title: 'EU GDPR Article 28 — Processor Obligations',
    authority: 'European Parliament & Council (EUR-Lex)',
    jurisdiction: 'EU-GDPR',
    documentType: 'REGULATION',
    version: 'v2016/679',
    effectiveDate: '2018-05-25',
    canonicalUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679',
    sections: gdprArt28Sections,
    providerOverride: 'mock',
  });

  // ---------------------------------------------------------
  // 2. Tier 1: Primary Legal Source — EU GDPR Article 32
  // ---------------------------------------------------------
  const gdprArt32Sections: RawLegalSection[] = [
    {
      sectionReference: "EU GDPR Article 32(1) Security of Processing Technical Measures",
      text: "Taking into account the state of the art, the costs of implementation and the nature, scope, context and purposes of processing as well as the risk of varying likelihood and severity for the rights and freedoms of natural persons, the controller and the processor shall implement appropriate technical and organizational measures to ensure a level of security appropriate to the risk, including inter alia: (a) the pseudonymization and encryption of personal data; (b) the ability to ensure the ongoing confidentiality, integrity, availability and resilience of processing systems and services; (c) the ability to restore the availability and access to personal data in a timely manner in the event of a physical or technical incident; (d) a process for regularly testing, assessing and evaluating the effectiveness of technical and organizational measures for ensuring the security of the processing."
    },
    {
      sectionReference: "EU GDPR Article 32(2) Risk Evaluation Criteria",
      text: "In assessing the appropriate level of security, account shall be taken in particular of the risks that are presented by processing, in particular from accidental or unlawful destruction, loss, alteration, unauthorized disclosure of, or access to personal data transmitted, stored or otherwise processed."
    }
  ];

  await ingestKnowledgeSourcePipeline(supabase, {
    authorityTier: 'TIER_1',
    title: 'EU GDPR Article 32 — Security of Processing',
    authority: 'European Parliament & Council (EUR-Lex)',
    jurisdiction: 'EU-GDPR',
    documentType: 'REGULATION',
    version: 'v2016/679',
    effectiveDate: '2018-05-25',
    canonicalUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679',
    sections: gdprArt32Sections,
    providerOverride: 'mock',
  });

  // ---------------------------------------------------------
  // 3. Tier 1: Primary Legal Source — EU GDPR Article 33
  // ---------------------------------------------------------
  const gdprArt33Sections: RawLegalSection[] = [
    {
      sectionReference: "EU GDPR Article 33(1) Controller Breach Notification Timeline",
      text: "In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons."
    },
    {
      sectionReference: "EU GDPR Article 33(2) Processor Breach Notification Mandate",
      text: "The processor shall notify the controller without undue delay after becoming aware of a personal data breach."
    }
  ];

  await ingestKnowledgeSourcePipeline(supabase, {
    authorityTier: 'TIER_1',
    title: 'EU GDPR Article 33 — Data Breach Notification',
    authority: 'European Parliament & Council (EUR-Lex)',
    jurisdiction: 'EU-GDPR',
    documentType: 'REGULATION',
    version: 'v2016/679',
    effectiveDate: '2018-05-25',
    canonicalUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679',
    sections: gdprArt33Sections,
    providerOverride: 'mock',
  });

  // ---------------------------------------------------------
  // 4. Tier 3: Internal Playbook Fixture — LexGuard Procurement Playbook
  // ---------------------------------------------------------
  const fixturePath = path.join(process.cwd(), 'tests', 'fixtures', 'knowledge', 'commercial_procurement_risk_playbook_v1.json');
  if (fs.existsSync(fixturePath)) {
    const fixtureData = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

    await ingestKnowledgeSourcePipeline(supabase, {
      authorityTier: 'TIER_3',
      title: fixtureData.title,
      authority: fixtureData.authority, // LexGuard Demonstration Policy
      jurisdiction: fixtureData.jurisdiction,
      documentType: fixtureData.documentType,
      version: fixtureData.version,
      effectiveDate: fixtureData.effectiveDate,
      canonicalUrl: null,
      sections: fixtureData.sections,
      providerOverride: 'mock',
    });
  }

  console.log('✅ Knowledge Base Seeding Complete!');
}

seedKnowledgeBase().catch((err) => {
  console.error('Failed to seed Knowledge Base:', err);
});

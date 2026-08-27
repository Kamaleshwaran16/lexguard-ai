# LexGuard AI — AICL Requirements & Report Submission Mapping

> **Document Purpose:** Explicitly map all LexGuard AI architectural components, implementation phases, and evaluation plans to the AI Engineering Project Report Template (AICL Report Requirements).  
> **Source Documents:** AICL AI Engineering Project Report Template (pp. 2–10), `Docs/LexGuard_AI_Product_Requirements_Document.docx` (Section 37 & Section 48).

---

## 1. AICL Submission Structure Mapping

| AICL Report Section | AICL Required Content | LexGuard AI Project Mapping | Implementation Evidence & File Location |
| ------------------- | --------------------- | --------------------------- | --------------------------------------- |
| **Project Title** | Official Project Name & Subtitle | **LexGuard AI — AI-Powered Legal Document Risk & Compliance Analyzer** | `docs/ARCHITECTURE.md`, `README.md` |
| **Problem Statement** | Clearly define the business problem, current manual review pain points, and risks of generic ungrounded AI summaries. | Slow, expensive manual contract review; lack of clause-level evidence in generic LLM legal tools; risk of hallucinated legal advice. | `Docs/LexGuard_AI_Product_Requirements_Document.docx` (Sec 43), `docs/REQUIREMENTS_TRACEABILITY.md` |
| **Solution Statement** | Concise 2-3 sentence overview of the evidence-grounded AI solution. | An evidence-grounded AI review workspace combining structured document parsing, hybrid RAG retrieval, bounded LLM analysis, deterministic risk scoring, and human oversight. | `docs/ARCHITECTURE.md` (Sec 1), `docs/IMPLEMENTATION_ROADMAP.md` |
| **What Is the Solution?** | Detailed breakdown of core product capabilities (3–7 key features). | 1. Document Intelligence Engine<br>2. Clause Classification (22 categories)<br>3. Hybrid RAG Compliance Retrieval<br>4. Evidence Graph Traceability<br>5. Deterministic Risk Prioritization Score<br>6. Human Review Workspace & Override<br>7. Executive Review Report Generator | `docs/UX_SCREEN_MAP.md`, `docs/AI_ARCHITECTURE.md` |
| **How Have You Built It?** | Technical implementation details, languages, frameworks, AI providers, and vector tools. | **Frontend:** Next.js + TypeScript + Tailwind CSS + shadcn/ui<br>**Backend:** Next.js Server API Routes<br>**Database:** Supabase PostgreSQL + `pgvector`<br>**AI Adapter:** Managed LLM Provider Abstraction<br>**Parser:** Local Node.js PDF/DOCX Parser | `docs/TECHNOLOGY_DECISIONS.md`, `docs/DATABASE_DESIGN.md`, `docs/API_DESIGN.md` |
| **System Architecture** | End-to-end architecture description and data flow diagram. | Architectural decoupling of AI observations, deterministic application scoring, human decisions, and third-party services. | **ASCII & Data Flow Diagram:** `docs/ARCHITECTURE.md` (Sec 2) |
| **Target Audience** | User personas, operational workflows, and targeted organization profiles. | 1. Legal / Compliance Reviewers (Primary)<br>2. Procurement / Commercial Managers<br>3. Contract Operations Analysts | `docs/REQUIREMENTS_TRACEABILITY.md`, `docs/UX_SCREEN_MAP.md` |
| **Testing & Results** | Comprehensive testing breakdown: Unit, Integration, RAG, AI Gold Dataset Evaluation, and Security Red-Teaming. | 5-level test strategy evaluating Precision, Recall, F1 against a 25-contract Gold Dataset, alongside 4 red-team security tests. | `docs/TESTING_STRATEGY.md` (Sec 2 & 3) |
| **Limitations** | Honest, transparent engineering boundaries and system constraints. | 1. Does NOT provide formal legal representation or legal advice.<br>2. Scanned image PDF parsing requires pre-OCR text layer.<br>3. Grounding is constrained by ingested knowledge base versions. | `docs/AI_ARCHITECTURE.md` (Sec 1.1), `docs/SECURITY_AND_PRIVACY.md` |
| **Future Scope** | Post-prototype enterprise feature roadmap. | Contract version diffing, multi-jurisdiction rule engines, CLM integrations, private self-hosted LLM deployment. | `docs/IMPLEMENTATION_ROADMAP.md` (Future Phases) |
| **Conclusion** | Technical synthesis and final project takeaway. | LexGuard AI demonstrates a credible AI engineering paradigm by replacing opaque single-prompt LLM wrappers with a verifiable, evidence-linked, human-in-the-loop decision system. | `docs/PROJECT_CHANGELOG.md`, `docs/CURRENT_STATUS.md` |
| **References** | Authoritative technical, regulatory, and security guidelines. | 1. NIST AI Risk Management Framework 1.0 & GenAI Profile<br>2. OWASP Top 10 for LLM Applications 2025<br>3. ICO Guidance on Meaningful Human Review<br>4. PostgreSQL `pgvector` Documentation | `Docs/LexGuard_AI_Product_Requirements_Document.docx` (Sec 50) |

---

## 2. Submission Artifact & Evidence Capture Plan

The AICL submission template requires concrete visual and empirical evidence captured during project execution. The plan below outlines when each piece of evidence will be generated and stored:

```
+-----------------------------------------------------------------------------------------------+
|                                 AICL EVIDENCE CAPTURE PLAN                                    |
|                                                                                               |
|  [ ARTIFACT 1: ARCHITECTURE DIAGRAM ] Generated in docs/ARCHITECTURE.md (Phase 0)             |
|  [ ARTIFACT 2: USER FLOW DIAGRAM ]    Generated in docs/UX_SCREEN_MAP.md (Phase 0)               |
|  [ ARTIFACT 3: INGESTION SCREENSHOT ]  Captured after Phase 3 completion                       |
|  [ ARTIFACT 4: CLAUSE & FINDING UI ]  Captured after Phase 10 completion                      |
|  [ ARTIFACT 5: EVIDENCE VIEWER UI ]   Captured after Phase 10 completion                      |
|  [ ARTIFACT 6: REPORT EXPORT UI ]     Captured after Phase 11 completion                      |
|  [ ARTIFACT 7: GOLD TEST RESULTS ]    Populated in docs/TESTING_STRATEGY.md after Phase 13    |
|  [ ARTIFACT 8: SECURITY RED-TEAM ]    Captured in docs/SECURITY_AND_PRIVACY.md after Phase 12 |
+-----------------------------------------------------------------------------------------------+
```

### Evidence Location Registry
* **Screenshots Directory:** `docs/evidence/screenshots/`
* **Sample AI Input/Output JSON Logs:** `docs/evidence/ai_samples/`
* **Test Execution Logs:** `docs/evidence/test_logs/`

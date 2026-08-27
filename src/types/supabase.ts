export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string
          name: string
          slug: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          id: string
          organization_id: string
          email: string
          full_name: string | null
          role: 'ADMIN' | 'LEGAL_REVIEWER' | 'PROCUREMENT_MANAGER' | 'AUDITOR'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          organization_id: string
          email: string
          full_name?: string | null
          role?: 'ADMIN' | 'LEGAL_REVIEWER' | 'PROCUREMENT_MANAGER' | 'AUDITOR'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          organization_id?: string
          email?: string
          full_name?: string | null
          role?: 'ADMIN' | 'LEGAL_REVIEWER' | 'PROCUREMENT_MANAGER' | 'AUDITOR'
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          }
        ]
      }
      review_profiles: {
        Row: {
          id: string
          organization_id: string | null
          name: string
          version: string
          contract_type: string
          jurisdiction: string
          review_domains: Json
          required_clauses: Json
          severity_policy: Json
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          organization_id?: string | null
          name: string
          version?: string
          contract_type: string
          jurisdiction: string
          review_domains?: Json
          required_clauses?: Json
          severity_policy?: Json
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string | null
          name?: string
          version?: string
          contract_type?: string
          jurisdiction?: string
          review_domains?: Json
          required_clauses?: Json
          severity_policy?: Json
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_profiles_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          }
        ]
      }
      reviews: {
        Row: {
          id: string
          organization_id: string
          created_by: string
          profile_id: string
          title: string
          status: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'ANALYZED' | 'IN_REVIEW' | 'COMPLETED' | 'FAILED'
          overall_risk_score: number | null
          risk_band: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          organization_id: string
          created_by: string
          profile_id: string
          title: string
          status?: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'ANALYZED' | 'IN_REVIEW' | 'COMPLETED' | 'FAILED'
          overall_risk_score?: number | null
          risk_band?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          organization_id?: string
          created_by?: string
          profile_id?: string
          title?: string
          status?: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'ANALYZED' | 'IN_REVIEW' | 'COMPLETED' | 'FAILED'
          overall_risk_score?: number | null
          risk_band?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | null
          created_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_created_by_fkey"
            columns: ["created_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "review_profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      documents: {
        Row: {
          id: string
          review_id: string
          filename: string
          file_size_bytes: number
          content_type: string
          storage_key: string
          sha256_checksum: string
          page_count: number | null
          language: string
          processing_status: 'PENDING' | 'EXTRACTED' | 'FAILED'
          created_at: string
        }
        Insert: {
          id?: string
          review_id: string
          filename: string
          file_size_bytes: number
          content_type: string
          storage_key: string
          sha256_checksum: string
          page_count?: number | null
          language?: string
          processing_status?: 'PENDING' | 'EXTRACTED' | 'FAILED'
          created_at?: string
        }
        Update: {
          id?: string
          review_id?: string
          filename?: string
          file_size_bytes?: number
          content_type?: string
          storage_key?: string
          sha256_checksum?: string
          page_count?: number | null
          language?: string
          processing_status?: 'PENDING' | 'EXTRACTED' | 'FAILED'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_review_id_fkey"
            columns: ["review_id"]
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          }
        ]
      }
      document_pages: {
        Row: {
          id: string
          document_id: string
          page_number: number
          raw_text: string
          character_count: number
        }
        Insert: {
          id?: string
          document_id: string
          page_number: number
          raw_text: string
          character_count: number
        }
        Update: {
          id?: string
          document_id?: string
          page_number?: number
          raw_text?: string
          character_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_pages_document_id_fkey"
            columns: ["document_id"]
            referencedRelation: "documents"
            referencedColumns: ["id"]
          }
        ]
      }
      document_sections: {
        Row: {
          id: string
          document_id: string
          section_number: string | null
          heading_title: string
          sequence_order: number
        }
        Insert: {
          id?: string
          document_id: string
          section_number?: string | null
          heading_title: string
          sequence_order: number
        }
        Update: {
          id?: string
          document_id?: string
          section_number?: string | null
          heading_title?: string
          sequence_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_sections_document_id_fkey"
            columns: ["document_id"]
            referencedRelation: "documents"
            referencedColumns: ["id"]
          }
        ]
      }
      clauses: {
        Row: {
          id: string
          section_id: string
          document_id: string
          stable_clause_id: string
          raw_text: string
          page_start: number
          page_end: number
          classified_category: string | null
          classification_confidence: number | null
          created_at: string
        }
        Insert: {
          id?: string
          section_id: string
          document_id: string
          stable_clause_id: string
          raw_text: string
          page_start: number
          page_end: number
          classified_category?: string | null
          classification_confidence?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          section_id?: string
          document_id?: string
          stable_clause_id?: string
          raw_text?: string
          page_start?: number
          page_end?: number
          classified_category?: string | null
          classification_confidence?: number | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clauses_section_id_fkey"
            columns: ["section_id"]
            referencedRelation: "document_sections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clauses_document_id_fkey"
            columns: ["document_id"]
            referencedRelation: "documents"
            referencedColumns: ["id"]
          }
        ]
      }
      findings: {
        Row: {
          id: string
          review_id: string
          primary_clause_id: string | null
          category: string
          issue_type: 'missing_clause' | 'weak_clause' | 'ambiguous_clause' | 'conflict' | 'exposure' | 'compliance_gap' | 'unusual_provision'
          severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL'
          confidence: number
          finding_statement: string
          rationale: string
          recommendation: string
          status: 'NEW' | 'IN_REVIEW' | 'CONFIRMED' | 'DISMISSED' | 'EDITED' | 'ESCALATED'
          remediation_draft: string | null
          prioritization_score: number
          created_at: string
        }
        Insert: {
          id?: string
          review_id: string
          primary_clause_id?: string | null
          category: string
          issue_type: 'missing_clause' | 'weak_clause' | 'ambiguous_clause' | 'conflict' | 'exposure' | 'compliance_gap' | 'unusual_provision'
          severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL'
          confidence: number
          finding_statement: string
          rationale: string
          recommendation: string
          status?: 'NEW' | 'IN_REVIEW' | 'CONFIRMED' | 'DISMISSED' | 'EDITED' | 'ESCALATED'
          remediation_draft?: string | null
          prioritization_score?: number
          created_at?: string
        }
        Update: {
          id?: string
          review_id?: string
          primary_clause_id?: string | null
          category?: string
          issue_type?: 'missing_clause' | 'weak_clause' | 'ambiguous_clause' | 'conflict' | 'exposure' | 'compliance_gap' | 'unusual_provision'
          severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL'
          confidence?: number
          finding_statement?: string
          rationale?: string
          recommendation?: string
          status?: 'NEW' | 'IN_REVIEW' | 'CONFIRMED' | 'DISMISSED' | 'EDITED' | 'ESCALATED'
          remediation_draft?: string | null
          prioritization_score?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "findings_review_id_fkey"
            columns: ["review_id"]
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "findings_primary_clause_id_fkey"
            columns: ["primary_clause_id"]
            referencedRelation: "clauses"
            referencedColumns: ["id"]
          }
        ]
      }
      finding_evidence: {
        Row: {
          id: string
          finding_id: string
          clause_id: string | null
          knowledge_chunk_id: string | null
          evidence_type: 'CONTRACT_EXCERPT' | 'COMPLIANCE_SOURCE' | 'PLAYBOOK_RULE'
          page_number: number | null
          excerpt: string
          relevance_score: number | null
        }
        Insert: {
          id?: string
          finding_id: string
          clause_id?: string | null
          knowledge_chunk_id?: string | null
          evidence_type: 'CONTRACT_EXCERPT' | 'COMPLIANCE_SOURCE' | 'PLAYBOOK_RULE'
          page_number?: number | null
          excerpt: string
          relevance_score?: number | null
        }
        Update: {
          id?: string
          finding_id?: string
          clause_id?: string | null
          knowledge_chunk_id?: string | null
          evidence_type?: 'CONTRACT_EXCERPT' | 'COMPLIANCE_SOURCE' | 'PLAYBOOK_RULE'
          page_number?: number | null
          excerpt?: string
          relevance_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "finding_evidence_finding_id_fkey"
            columns: ["finding_id"]
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finding_evidence_clause_id_fkey"
            columns: ["clause_id"]
            referencedRelation: "clauses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finding_evidence_knowledge_chunk_id_fkey"
            columns: ["knowledge_chunk_id"]
            referencedRelation: "knowledge_chunks"
            referencedColumns: ["id"]
          }
        ]
      }
      knowledge_sources: {
        Row: {
          id: string
          organization_id: string | null
          title: string
          authority: string
          jurisdiction: string
          document_type: string
          version: string
          effective_date: string
          status: 'ACTIVE' | 'DRAFT' | 'DEPRECATED'
          canonical_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          organization_id?: string | null
          name?: string
          title: string
          authority: string
          jurisdiction: string
          document_type: string
          version: string
          effective_date: string
          status?: 'ACTIVE' | 'DRAFT' | 'DEPRECATED'
          canonical_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          organization_id?: string | null
          title?: string
          authority?: string
          jurisdiction?: string
          document_type?: string
          version?: string
          effective_date?: string
          status?: 'ACTIVE' | 'DRAFT' | 'DEPRECATED'
          canonical_url?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_sources_organization_id_fkey"
            columns: ["organization_id"]
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          }
        ]
      }
      knowledge_chunks: {
        Row: {
          id: string
          source_id: string
          section_reference: string
          chunk_text: string
          embedding: string | null
          tsv_content: unknown | null
          token_count: number
        }
        Insert: {
          id?: string
          source_id: string
          section_reference: string
          chunk_text: string
          embedding?: string | null
          tsv_content?: unknown | null
          token_count: number
        }
        Update: {
          id?: string
          source_id?: string
          section_reference?: string
          chunk_text?: string
          embedding?: string | null
          tsv_content?: unknown | null
          token_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_chunks_source_id_fkey"
            columns: ["source_id"]
            referencedRelation: "knowledge_sources"
            referencedColumns: ["id"]
          }
        ]
      }
      compliance_requirements: {
        Row: {
          id: string
          profile_id: string
          source_id: string
          requirement_code: string
          description: string
          mandatory: boolean
          target_clause_categories: Json
        }
        Insert: {
          id?: string
          profile_id: string
          source_id: string
          requirement_code: string
          description: string
          mandatory?: boolean
          target_clause_categories?: Json
        }
        Update: {
          id?: string
          profile_id?: string
          source_id?: string
          requirement_code?: string
          description?: string
          mandatory?: boolean
          target_clause_categories?: Json
        }
        Relationships: [
          {
            foreignKeyName: "compliance_requirements_profile_id_fkey"
            columns: ["profile_id"]
            referencedRelation: "review_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_requirements_source_id_fkey"
            columns: ["source_id"]
            referencedRelation: "knowledge_sources"
            referencedColumns: ["id"]
          }
        ]
      }
      analysis_runs: {
        Row: {
          id: string
          review_id: string
          model_provider: string
          model_name: string
          prompt_version: string
          knowledge_base_version: string
          total_prompt_tokens: number | null
          total_completion_tokens: number | null
          estimated_cost_usd: number | null
          execution_time_ms: number | null
          status: 'RUNNING' | 'COMPLETED' | 'FAILED'
          error_log: string | null
          started_at: string
        }
        Insert: {
          id?: string
          review_id: string
          model_provider: string
          model_name: string
          prompt_version: string
          knowledge_base_version: string
          total_prompt_tokens?: number | null
          total_completion_tokens?: number | null
          estimated_cost_usd?: number | null
          execution_time_ms?: number | null
          status: 'RUNNING' | 'COMPLETED' | 'FAILED'
          error_log?: string | null
          started_at?: string
        }
        Update: {
          id?: string
          review_id?: string
          model_provider?: string
          model_name?: string
          prompt_version?: string
          knowledge_base_version?: string
          total_prompt_tokens?: number | null
          total_completion_tokens?: number | null
          estimated_cost_usd?: number | null
          execution_time_ms?: number | null
          status?: 'RUNNING' | 'COMPLETED' | 'FAILED'
          error_log?: string | null
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_runs_review_id_fkey"
            columns: ["review_id"]
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          }
        ]
      }
      prompt_versions: {
        Row: {
          id: string
          prompt_key: string
          version: string
          template_body: string
          system_instruction: string
          created_at: string
        }
        Insert: {
          id?: string
          prompt_key: string
          version: string
          template_body: string
          system_instruction: string
          created_at?: string
        }
        Update: {
          id?: string
          prompt_key?: string
          version?: string
          template_body?: string
          system_instruction?: string
          created_at?: string
        }
        Relationships: []
      }
      reviewer_actions: {
        Row: {
          id: string
          finding_id: string
          user_id: string
          action: 'CONFIRM' | 'DISMISS' | 'EDIT_SEVERITY' | 'ADD_COMMENT' | 'ESCALATE' | 'REQUEST_REMEDIATION'
          previous_status: string | null
          new_status: string
          previous_severity: string | null
          new_severity: string | null
          reviewer_comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          finding_id: string
          user_id: string
          action: 'CONFIRM' | 'DISMISS' | 'EDIT_SEVERITY' | 'ADD_COMMENT' | 'ESCALATE' | 'REQUEST_REMEDIATION'
          previous_status?: string | null
          new_status: string
          previous_severity?: string | null
          new_severity?: string | null
          reviewer_comment?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          finding_id?: string
          user_id?: string
          action?: 'CONFIRM' | 'DISMISS' | 'EDIT_SEVERITY' | 'ADD_COMMENT' | 'ESCALATE' | 'REQUEST_REMEDIATION'
          previous_status?: string | null
          new_status?: string
          previous_severity?: string | null
          new_severity?: string | null
          reviewer_comment?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviewer_actions_finding_id_fkey"
            columns: ["finding_id"]
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviewer_actions_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      reports: {
        Row: {
          id: string
          review_id: string
          generated_by: string
          report_version: string
          format: 'PDF' | 'DOCX' | 'JSON'
          storage_key: string
          snapshot_data: Json
          created_at: string
        }
        Insert: {
          id?: string
          review_id: string
          generated_by: string
          report_version?: string
          format: 'PDF' | 'DOCX' | 'JSON'
          storage_key: string
          snapshot_data: Json
          created_at?: string
        }
        Update: {
          id?: string
          review_id?: string
          generated_by?: string
          report_version?: string
          format?: 'PDF' | 'DOCX' | 'JSON'
          storage_key?: string
          snapshot_data?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_review_id_fkey"
            columns: ["review_id"]
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_generated_by_fkey"
            columns: ["generated_by"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_organization_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

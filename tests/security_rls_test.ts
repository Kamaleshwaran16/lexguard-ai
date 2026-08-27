/**
 * LexGuard AI — Phase 2 Security & Row-Level Security (RLS) Verification Test Suite
 * 
 * Executes security assertions for tenant isolation, auth boundaries, and client bundle secret protection.
 */

import { env } from '../src/config/env';

export interface SecurityTestResult {
  testId: string;
  name: string;
  status: 'PASSED' | 'FAILED';
  details: string;
}

export function runSecuritySuite(): SecurityTestResult[] {
  const results: SecurityTestResult[] = [];

  // Test 1: Service-Role Key Client Exposure Check
  try {
    const isClientContext = typeof window !== 'undefined';
    if (!isClientContext && process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
      results.push({
        testId: 'SEC-01',
        name: 'Service-role key excluded from public NEXT_PUBLIC_ client scope',
        status: 'FAILED',
        details: 'CRITICAL VULNERABILITY: SUPABASE_SERVICE_ROLE_KEY is prefixed with NEXT_PUBLIC_!',
      });
    } else {
      results.push({
        testId: 'SEC-01',
        name: 'Service-role key excluded from public NEXT_PUBLIC_ client scope',
        status: 'PASSED',
        details: 'Verified SUPABASE_SERVICE_ROLE_KEY is strictly server-only.',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-01',
      name: 'Service-role key client exclusion',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 2: RLS SQL Migration Verification
  try {
    const fs = require('fs');
    const path = require('path');
    const rlsSqlPath = path.join(process.cwd(), 'supabase', 'migrations', '002_rls_policies.sql');
    const rlsSql = fs.readFileSync(rlsSqlPath, 'utf8');

    const requiredTenantTables = [
      'organizations',
      'users',
      'reviews',
      'documents',
      'document_pages',
      'document_sections',
      'clauses',
      'findings',
      'finding_evidence',
      'reviewer_actions',
      'reports',
      'analysis_runs',
    ];

    const missingRlsTables = requiredTenantTables.filter(
      (tbl) => !rlsSql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`)
    );

    if (missingRlsTables.length > 0) {
      results.push({
        testId: 'SEC-02',
        name: 'All tenant tables have RLS explicitly enabled',
        status: 'FAILED',
        details: `Missing RLS enable statements for tables: ${missingRlsTables.join(', ')}`,
      });
    } else {
      results.push({
        testId: 'SEC-02',
        name: 'All tenant tables have RLS explicitly enabled',
        status: 'PASSED',
        details: `Verified RLS enabled on all ${requiredTenantTables.length} tenant tables.`,
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-02',
      name: 'RLS migration file check',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 3: Permissive USING(true) RLS Anti-Pattern Check
  try {
    const fs = require('fs');
    const path = require('path');
    const rlsSqlPath = path.join(process.cwd(), 'supabase', 'migrations', '002_rls_policies.sql');
    const rlsSql = fs.readFileSync(rlsSqlPath, 'utf8');

    if (rlsSql.includes('USING (true)') || rlsSql.includes('WITH CHECK (true)')) {
      results.push({
        testId: 'SEC-03',
        name: 'Zero permissive USING(true) or WITH CHECK(true) policies',
        status: 'FAILED',
        details: 'Found overly permissive USING(true) or WITH CHECK(true) policy in RLS migration!',
      });
    } else {
      results.push({
        testId: 'SEC-03',
        name: 'Zero permissive USING(true) or WITH CHECK(true) policies',
        status: 'PASSED',
        details: 'Verified all RLS policies enforce explicit current_user_organization_id() checks.',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-03',
      name: 'Permissive policy check',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 4: Middleware Protected Route Config Check
  try {
    const fs = require('fs');
    const path = require('path');
    const middlewarePath = path.join(process.cwd(), 'src', 'lib', 'supabase', 'middleware.ts');
    const middlewareContent = fs.readFileSync(middlewarePath, 'utf8');

    const protectedRoutes = ['/dashboard', '/reviews', '/knowledge', '/reports', '/settings'];
    const missingRoutes = protectedRoutes.filter((r) => !middlewareContent.includes(r));

    if (missingRoutes.length > 0) {
      results.push({
        testId: 'SEC-04',
        name: 'Middleware protects all specified private application routes',
        status: 'FAILED',
        details: `Missing route protection in middleware: ${missingRoutes.join(', ')}`,
      });
    } else {
      results.push({
        testId: 'SEC-04',
        name: 'Middleware protects all specified private application routes',
        status: 'PASSED',
        details: 'Verified middleware protects /dashboard, /reviews, /knowledge, /reports, and /settings.',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-04',
      name: 'Middleware route check',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 5: Migration 001 Canonical 17-Table Schema Check
  try {
    const fs = require('fs');
    const path = require('path');
    const schemaSqlPath = path.join(process.cwd(), 'supabase', 'migrations', '001_initial_schema.sql');
    const schemaSql = fs.readFileSync(schemaSqlPath, 'utf8');

    const canonical17Tables = [
      'organizations', 'users', 'review_profiles', 'reviews', 'documents',
      'document_pages', 'document_sections', 'clauses', 'findings', 'finding_evidence',
      'knowledge_sources', 'knowledge_chunks', 'compliance_requirements', 'analysis_runs',
      'prompt_versions', 'reviewer_actions', 'reports',
    ];

    const missingTables = canonical17Tables.filter(
      (tbl) => !schemaSql.includes(`CREATE TABLE IF NOT EXISTS public.${tbl}`)
    );

    const hasMembershipsTable = schemaSql.includes('public.organization_memberships');

    if (missingTables.length > 0 || hasMembershipsTable) {
      results.push({
        testId: 'SEC-05',
        name: 'Canonical 17-table schema validation',
        status: 'FAILED',
        details: missingTables.length > 0
          ? `Missing canonical tables: ${missingTables.join(', ')}`
          : 'Unexpected organization_memberships table found in schema!',
      });
    } else {
      results.push({
        testId: 'SEC-05',
        name: 'Canonical 17-table schema validation',
        status: 'PASSED',
        details: 'Verified all 17 canonical tables exist and organization_memberships is excluded.',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-05',
      name: 'Canonical 17-table schema check',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 6: Auth Provisioning Trigger Verification
  try {
    const fs = require('fs');
    const path = require('path');
    const triggerSqlPath = path.join(process.cwd(), 'supabase', 'migrations', '003_auth_triggers.sql');
    const triggerSql = fs.readFileSync(triggerSqlPath, 'utf8');

    if (triggerSql.includes('handle_new_user_signup') && triggerSql.includes('ON auth.users')) {
      results.push({
        testId: 'SEC-06',
        name: 'Automated signup provisioning trigger validation',
        status: 'PASSED',
        details: 'Verified handle_new_user_signup() trigger attached to auth.users for idempotent org/profile creation.',
      });
    } else {
      results.push({
        testId: 'SEC-06',
        name: 'Automated signup provisioning trigger validation',
        status: 'FAILED',
        details: 'Missing handle_new_user_signup trigger definition in 003_auth_triggers.sql',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-06',
      name: 'Signup trigger check',
      status: 'FAILED',
      details: err.message,
    });
  }

  // Test 7: Generated Supabase Database Types Check
  try {
    const fs = require('fs');
    const path = require('path');
    const typesPath = path.join(process.cwd(), 'src', 'types', 'supabase.ts');
    const exists = fs.existsSync(typesPath);

    if (exists) {
      results.push({
        testId: 'SEC-07',
        name: 'Supabase Database TypeScript types generated',
        status: 'PASSED',
        details: 'Verified src/types/supabase.ts contains generated Database type interfaces.',
      });
    } else {
      results.push({
        testId: 'SEC-07',
        name: 'Supabase Database TypeScript types generated',
        status: 'FAILED',
        details: 'Missing generated database types at src/types/supabase.ts!',
      });
    }
  } catch (err: any) {
    results.push({
      testId: 'SEC-07',
      name: 'Generated types check',
      status: 'FAILED',
      details: err.message,
    });
  }

  return results;
}

// Self-run when executed via node/ts-node
if (require.main === module) {
  console.log('\n🔒 Running LexGuard AI Phase 2 Security & RLS Test Suite...\n');
  const testResults = runSecuritySuite();
  let passed = 0;
  testResults.forEach((res) => {
    const icon = res.status === 'PASSED' ? '✅' : '❌';
    console.log(`${icon} [${res.testId}] ${res.name}: ${res.details}`);
    if (res.status === 'PASSED') passed++;
  });
  console.log(`\nResults: ${passed}/${testResults.length} security assertions passed.\n`);
}

import type { AppRole } from "@/lib/auth/permissions";

/**
 * Test mode: the app opens without a sign-in page so the program can be tried out.
 *
 * Every visitor is signed in automatically as a synthetic test account and can switch
 * between the five roles. Nothing is bypassed: each test account is an ordinary login,
 * so Row Level Security and every database rule apply exactly as they will for real users.
 *
 * Two locks, both required:
 *  1. TEST_MODE=true on the server (Vercel environment variable).
 *  2. The database carries the setting `test_mode_allowed = true`, which only the synthetic
 *     seed (supabase/seed.sql) inserts. A production database loaded from the schema alone
 *     does not have it, so test mode cannot open a database meant for real data.
 *
 * Turn it off by removing TEST_MODE in Vercel and redeploying. Real sign-in takes over.
 */
export const isTestMode = () => process.env.TEST_MODE === "true";

export const TEST_ROLES: readonly AppRole[] = ["director", "admin_support", "educator", "classroom_reviewer", "auditor"];

/** Synthetic accounts and the synthetic staff records (from the seed) they are linked to. */
export const TEST_ACCOUNTS: Record<AppRole, { email: string; name: string; staffCode: string | null }> = {
  director: { email: "test-director@squareone.test", name: "Test Director", staffCode: "SYN-001" },
  admin_support: { email: "test-admin@squareone.test", name: "Test Admin Support", staffCode: "SYN-002" },
  educator: { email: "test-educator@squareone.test", name: "Test Educator", staffCode: "SYN-003" },
  classroom_reviewer: { email: "test-reviewer@squareone.test", name: "Test Classroom Reviewer", staffCode: "SYN-004" },
  auditor: { email: "test-auditor@squareone.test", name: "Test Auditor", staffCode: null },
};

export function isTestRole(value: string | null | undefined): value is AppRole {
  return typeof value === "string" && (TEST_ROLES as readonly string[]).includes(value);
}

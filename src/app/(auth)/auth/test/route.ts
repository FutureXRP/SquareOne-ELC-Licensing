import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TEST_ACCOUNTS, isTestMode, isTestRole } from "@/lib/test-mode";
import { safeNextPath } from "@/lib/validation/auth";

/**
 * Test mode only: sign the visitor in as the synthetic test account for a role.
 * The account is created on first use with the service role (an admin action), then the
 * visitor signs in to it like any user, so RLS applies. See src/lib/test-mode.ts.
 */
export async function GET(request: NextRequest) {
  const role = request.nextUrl.searchParams.get("as") ?? "director";
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const origin = `${proto}://${host}`;
  const toLogin = (reason: string) => NextResponse.redirect(new URL(`/login?test=${reason}`, origin));

  if (!isTestMode() || !isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return toLogin("off");
  if (!isTestRole(role)) return toLogin("role");

  const admin = createAdminClient();
  const { data: allowed } = await admin.from("settings").select("value").eq("key", "test_mode_allowed").maybeSingle();
  if (allowed?.value !== true) return toLogin("blocked");

  const account = TEST_ACCOUNTS[role];
  // A fixed password derived from the server's secret: never stored, never shown.
  const password = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY).update(`test-mode:${role}`).digest("base64url");

  const { data: existing } = await admin.from("profiles").select("id").eq("email", account.email).maybeSingle();
  let userId = existing?.id ?? null;
  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password, ban_duration: "none" });
    if (error) return toLogin("account");
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password,
      email_confirm: true,
      app_metadata: { role, display_name: account.name },
    });
    if (error || !data.user) return toLogin("account");
    userId = data.user.id;
  }

  // Keep the test account on its role and linked to its synthetic staff record.
  const { data: staff } = account.staffCode
    ? await admin.from("staff").select("id, classroom_id").eq("employee_code", account.staffCode).maybeSingle()
    : { data: null };
  await admin
    .from("profiles")
    .update({ role, is_active: true, display_name: account.name, staff_id: staff?.id ?? null })
    .eq("id", userId);
  if (role === "classroom_reviewer" && staff?.classroom_id) {
    await admin
      .from("classroom_reviewer_assignments")
      .upsert({ profile_id: userId, classroom_id: staff.classroom_id }, { onConflict: "profile_id,classroom_id", ignoreDuplicates: true });
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: account.email, password });
  if (signInError) return toLogin("signin");
  return NextResponse.redirect(new URL(role === "auditor" && next === "/" ? "/packet" : next, origin));
}

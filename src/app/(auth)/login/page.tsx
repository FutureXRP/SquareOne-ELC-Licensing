import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Suspense } from "react";
import { ROLE_LABEL } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/env";
import { TEST_ROLES, isTestMode } from "@/lib/test-mode";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

const TEST_PROBLEM: Record<string, string> = {
  blocked: "Test mode is switched on, but this database is not a test database (it was not loaded with the synthetic seed), so test mode stays closed.",
  account: "The test account could not be prepared. Check the Supabase service-role key.",
  signin: "The test account could not sign in. Check that the Supabase keys belong to the same project.",
  off: "Test mode needs the Supabase settings, including the service-role key.",
};

async function TestModePanel({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const problem = (await searchParams).test;
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-3">
      <p className="text-sm font-medium">Test mode: open the app without signing in</p>
      {typeof problem === "string" && TEST_PROBLEM[problem] ? (
        <p role="alert" className="text-sm text-status-red">{TEST_PROBLEM[problem]}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {TEST_ROLES.map((role) => (
          <a key={role} href={`/auth/test?as=${role}`} className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">
            {ROLE_LABEL[role]}
          </a>
        ))}
      </div>
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const configured = isSupabaseConfigured();
  const testMode = isTestMode();
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">SquareOne ELC Compliance Center</CardTitle>
          <CardDescription>Sign in with the account your director invited.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {configured ? null : (
            <p role="status" className="rounded-md bg-status-amber-bg px-3 py-2 text-sm text-status-amber">
              Sign-in is not configured for this deployment. Set the Supabase environment variables listed in
              .env.example.
            </p>
          )}
          {testMode && configured ? (
            <Suspense fallback={null}>
              <TestModePanel searchParams={searchParams} />
            </Suspense>
          ) : null}
          <LoginForm disabled={!configured} />
          <p className="text-xs text-muted-foreground">
            Accounts are by invitation only. Ask the director if you need access.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

import { ROLE_LABEL } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";
import { isTestMode, TEST_ROLES } from "@/lib/test-mode";

/**
 * Shown on every page in test mode: what this is, and a one-click role switcher.
 * The switch links are plain links (full page loads): the route sets new session cookies,
 * which a client-side navigation would not pick up.
 */
export async function TestModeBanner() {
  if (!isTestMode()) return null;
  const session = await getSession();
  return (
    <div className="no-print border-b border-status-amber bg-status-amber-bg px-4 py-2 text-xs text-status-amber">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-1">
        <strong>Test mode:</strong>
        <span>no sign-in, synthetic data only. Anyone with the link can use it.</span>
        <span className="flex flex-wrap items-center gap-x-2">
          View as:
          {TEST_ROLES.map((role) =>
            session?.role === role ? (
              <strong key={role}>{ROLE_LABEL[role]}</strong>
            ) : (
              <a key={role} href={`/auth/test?as=${role}`} className="underline">
                {ROLE_LABEL[role]}
              </a>
            ),
          )}
        </span>
      </div>
    </div>
  );
}

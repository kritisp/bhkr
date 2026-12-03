import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { logoutStaff, useStaff } from "@/hooks/use-staff";

// Shows its children only to signed-in kitchen staff. Data access is enforced by the database.
export function StaffGate({ children }: { children: ReactNode }): React.JSX.Element {
  const { loading, session, isStaff } = useStaff();
  const pathname = useLocation({ select: (location) => location.pathname });
  // Remember the page that asked for sign-in, so later path changes don't overwrite it.
  const [returnTo] = useState(pathname);
  const navigate = useNavigate();
  const signedOut = !loading && session === null;

  useEffect(() => {
    if (signedOut) {
      void navigate({ to: "/login", search: { redirect: returnTo }, replace: true });
    }
  }, [signedOut, navigate, returnTo]);

  if (loading || session === null) {
    return (
      <div className="loading-state">
        <span className="loading-dot" /> Checking your staff access…
      </div>
    );
  }
  if (!isStaff) {
    return (
      <section className="staff-login-page">
        <div className="staff-login-card card">
          <span className="eyebrow">JAVASHIPPED TEAM</span>
          <h1>
            No kitchen <em>access.</em>
          </h1>
          <p>
            The account {session.user.email} isn’t on the staff list. Sign in with a staff account.
          </p>
          <button
            type="button"
            className="btn submit-order"
            onClick={() => {
              logoutStaff();
            }}
          >
            Sign out
          </button>
        </div>
      </section>
    );
  }
  return <>{children}</>;
}

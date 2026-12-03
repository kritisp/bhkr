import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { resetStaffPassword } from "@/hooks/use-staff";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/reset-password")({
  validateSearch: z.object({ token: z.string().default("") }),
  head: () => {
    const base = pageHead(
      "Choose a new password",
      "Set a new password for your JavaShipped staff account.",
    );
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  component: ResetPassword,
});

function ResetPassword(): React.JSX.Element {
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (token === "") {
      setError("Missing password reset token. Request a new reset link from staff sign in.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await resetStaffPassword(token, password);
      await navigate({ to: "/kitchen", replace: true });
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Unable to reset password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="staff-login-page">
      <div className="staff-login-card card">
        <span className="eyebrow">JAVASHIPPED TEAM</span>
        <h1>
          Choose a new <em>password.</em>
        </h1>
        <form
          className="form staff-login-form"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
              }}
              required
            />
          </label>
          {error !== "" && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn submit-order" disabled={busy}>
            {busy ? "Saving…" : "Save password"}
          </button>
        </form>
        <Link className="staff-login-back" to="/login">
          ← Back to sign in
        </Link>
      </div>
    </section>
  );
}

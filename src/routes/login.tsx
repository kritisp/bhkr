import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import {
  loginStaff,
  registerStaff,
  requestPasswordReset,
  useStaff,
} from "@/hooks/use-staff";
import { pageHead } from "@/lib/page-head";

type Mode = "sign-in" | "set-up" | "forgot";

// Only same-site paths are allowed as a return target.
function safeRedirect(value: string): string {
  const sameSite = value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login");
  return sameSite ? value : "/kitchen";
}

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ redirect: z.string().default("/kitchen") }),
  head: () => {
    const base = pageHead("Staff sign in", "Sign in to the JavaShipped kitchen and analytics.");
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  component: Login,
});

function Login(): React.JSX.Element {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const { session } = useStaff();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [devResetToken, setDevResetToken] = useState("");
  const [busy, setBusy] = useState(false);

  const target = safeRedirect(redirect);

  useEffect(() => {
    if (session !== null) {
      void navigate({ to: target, replace: true });
    }
  }, [session, navigate, target]);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError("");
    setNotice("");
    setDevResetToken("");
    setBusy(true);
    try {
      if (mode === "sign-in") {
        await loginStaff(email, password);
      } else if (mode === "set-up") {
        const message = await registerStaff(email, password);
        setNotice(message);
        setMode("sign-in");
      } else {
        const result = await requestPasswordReset(email);
        setNotice(result.message);
        if (result.devResetToken !== undefined) {
          setDevResetToken(result.devResetToken);
        }
        setMode("sign-in");
      }
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Unable to complete request");
    } finally {
      setBusy(false);
    }
  };

  const heading =
    mode === "set-up"
      ? "Set up your account."
      : mode === "forgot"
        ? "Reset your password."
        : "Welcome back.";
  const submitLabel =
    mode === "set-up" ? "Create staff account" : mode === "forgot" ? "Send reset link" : "Sign in";

  return (
    <section className="staff-login-page">
      <div className="staff-login-card card">
        <div className="staff-login-mark" aria-hidden="true">
          J
        </div>
        <span className="eyebrow">JAVASHIPPED TEAM</span>
        <h1>{heading}</h1>
        <p>
          {mode === "set-up"
            ? "First time here? Use your invited staff email and choose a new password."
            : "Manage the kitchen and view your shop’s performance."}
        </p>
        {notice !== "" && (
          <div className="notice notice-success" role="status">
            {notice}
            {devResetToken !== "" && (
              <>
                {" "}
                <Link to="/reset-password" search={{ token: devResetToken }} className="text-link">
                  Open dev reset link →
                </Link>
              </>
            )}
          </div>
        )}
        <form
          className="form staff-login-form"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              placeholder="you@coffee-shop.com"
              required
            />
          </label>
          {mode !== "forgot" && (
            <label>
              {mode === "set-up" ? "New password" : "Password"}
              <span className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "set-up" ? "new-password" : "current-password"}
                  value={password}
                  minLength={mode === "set-up" ? 8 : undefined}
                  onChange={(event) => {
                    setPassword(event.target.value);
                  }}
                  placeholder={mode === "set-up" ? "At least 8 characters" : "Enter your password"}
                  required
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => {
                    setShowPassword((value) => !value);
                  }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
          )}
          {error !== "" && (
            <p className="notice notice-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn submit-order" disabled={busy}>
            {busy ? "Please wait…" : submitLabel} <span aria-hidden="true">→</span>
          </button>
        </form>
        <p className="muted">
          {mode === "sign-in" ? (
            <>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setMode("set-up");
                  setError("");
                }}
              >
                First time? Set up your staff account
              </button>
              {" · "}
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                }}
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setMode("sign-in");
                setError("");
              }}
            >
              ← Back to sign in
            </button>
          )}
        </p>
        <Link className="staff-login-back" to="/">
          ← Back to JavaShipped
        </Link>
      </div>
    </section>
  );
}

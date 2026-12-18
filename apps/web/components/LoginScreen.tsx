"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Lock, Sparkles, User } from "lucide-react";
import * as api from "../lib/client";
import { OverviewBackdrop } from "./Overview";

export function LoginScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"login" | "demo" | null>(null);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy("login");
    try {
      await api.login(username.trim(), password);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(null);
    }
  };

  const handleDemo = async () => {
    setError("");
    setBusy("demo");
    try {
      await api.demoLogin();
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo access failed.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="login-shell">
      <OverviewBackdrop variant="overview" />
      <div className="login-vignette" aria-hidden="true" />

      <div className="login-container">
        <div className="login-card" role="main">
          <div className="login-brand">
            <div className="login-logo" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="login-wordmark">MONOLITH</span>
            <span className="login-badge">Intelligence Workspace</span>
          </div>

          <div className="login-header">
            <h1>Welcome back</h1>
            <p>
              Sign in to manage operations, inspect process bottlenecks, and
              review evidence-backed decisions.
            </p>
          </div>

          <button
            type="button"
            className="login-demo-btn"
            onClick={handleDemo}
            disabled={busy !== null}
          >
            <span className="login-demo-left">
              <span className="login-demo-icon">
                {busy === "demo" ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <Sparkles size={16} />
                )}
              </span>
              <span className="login-demo-copy">
                <strong>One-click Demo Login</strong>
                <small>Explore the live workspace &amp; create projects — no account required</small>
              </span>
            </span>
            <ArrowRight size={16} className="login-demo-arrow" />
          </button>

          <div className="login-divider" aria-hidden="true">
            <span>or sign in with credentials</span>
          </div>

          <form className="login-form" onSubmit={handleLogin}>
            <label className="login-field">
              <span>Username</span>
              <div className="login-input-wrap">
                <User size={15} className="login-input-icon" aria-hidden="true" />
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={busy !== null}
                  required
                />
              </div>
            </label>

            <label className="login-field">
              <span>Password</span>
              <div className="login-input-wrap">
                <Lock size={15} className="login-input-icon" aria-hidden="true" />
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy !== null}
                  required
                />
              </div>
            </label>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={busy !== null}
            >
              {busy === "login" ? (
                <>
                  <LoaderCircle className="spin" size={15} /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <p className="login-foot">
            Protected session · Encrypted HttpOnly cookie authentication
          </p>
        </div>
      </div>
    </div>
  );
}

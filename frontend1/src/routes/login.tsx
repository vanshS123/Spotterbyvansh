import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { login } from "../lib/auth";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Small delay for UX feel
    setTimeout(() => {
      const ok = login(password);
      if (ok) {
        navigate({ to: "/dashboard" });
      } else {
        setError("Wrong password. Try again.");
        setLoading(false);
      }
    }, 600);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top bar */}
      <header className="px-6 md:px-10 py-5 flex items-center justify-between border-b border-border">
        <a href="/" className="flex items-end gap-2.5 font-display text-xl tracking-tight text-foreground">
          <span className="inline-block w-2 h-2 rounded-full bg-accent pulse-dot mb-1.5" />
          <span>Spotter</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-60 mb-1">by Vansh</span>
        </a>
        <a href="/" className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground transition">
          ← Back
        </a>
      </header>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-sm">
          {/* Label */}
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-muted-foreground mb-8">
            Access · Spotter Dashboard
          </p>

          <h1 className="font-display text-5xl leading-[1.05] text-foreground mb-2">
            Welcome back.
          </h1>
          <p className="text-muted-foreground text-sm mb-10">
            Enter your password to access the trip planner.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Password field */}
            <div className="relative">
              <label className="block font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoFocus
                  className="w-full bg-muted border border-border rounded-lg px-4 py-3.5 text-foreground placeholder:text-muted-foreground/50 font-mono text-sm focus:outline-none focus:border-accent transition pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-[oklch(0.7_0.2_25)] font-mono text-xs">
                <span className="w-1 h-1 rounded-full bg-[oklch(0.7_0.2_25)]" />
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !password}
              className="w-full flex items-center justify-center gap-3 bg-accent text-accent-foreground font-medium px-6 py-4 rounded-full hover:bg-foreground hover:text-background transition-all disabled:opacity-40 disabled:cursor-not-allowed group"
            >
              {loading ? (
                <>
                  <Spinner />
                  Checking…
                </>
              ) : (
                <>
                  Enter Spotter
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </>
              )}
            </button>
          </form>

          {/* Hint */}
          <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/50">
            Demo access · Assessment build
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="px-6 py-6 border-t border-border text-center font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/40">
        Spotter © {new Date().getFullYear()} · by Vansh
      </footer>
    </div>
  );
}

function Eye() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

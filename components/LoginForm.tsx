"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SITE_URL } from "@/lib/env";

type Mode = "password" | "magic";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectedFrom = searchParams.get("redirectedFrom") || "/";

  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace(redirectedFrom);
    router.refresh();
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const origin = typeof window !== "undefined" ? window.location.origin : SITE_URL;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirectedFrom)}` },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMagicSent(true);
  }

  if (magicSent) {
    return (
      <div className="text-center">
        <div className="mb-3 text-2xl text-brass">✦</div>
        <h2 className="font-heading text-lg font-bold">Check your inbox</h2>
        <p className="mt-2 text-sm text-charcoal/60">
          We&apos;ve sent a secure sign-in link to <strong>{email}</strong>. It expires shortly.
        </p>
        <button
          className="ll-btn-ghost mt-4"
          onClick={() => {
            setMagicSent(false);
            setMode("password");
          }}
        >
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={mode === "password" ? handlePasswordLogin : handleMagicLink} className="space-y-4">
      <div>
        <label htmlFor="email" className="ll-label">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="ll-input"
          placeholder="you@example.com"
        />
      </div>

      {mode === "password" ? (
        <div>
          <label htmlFor="password" className="ll-label">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="ll-input"
            placeholder="••••••••"
          />
        </div>
      ) : null}

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}

      <button type="submit" disabled={loading} className="ll-btn-primary w-full">
        {loading
          ? "Please wait…"
          : mode === "password"
            ? "Sign in"
            : "Email me a sign-in link"}
      </button>

      <div className="pt-2 text-center">
        <button
          type="button"
          className="text-sm font-medium text-brass hover:text-brass-dark"
          onClick={() => {
            setError(null);
            setMode(mode === "password" ? "magic" : "password");
          }}
        >
          {mode === "password" ? "Use a magic link instead" : "Use a password instead"}
        </button>
      </div>
    </form>
  );
}

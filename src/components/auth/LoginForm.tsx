"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface LoginFormProps {
  mongoConfigured: boolean;
  defaultEmail?: string;
  defaultPassword?: string;
}

export function LoginForm({
  mongoConfigured,
  defaultEmail = "",
  defaultPassword = "",
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (!mongoConfigured) {
      setErrorMessage(
        "MongoDB environment variables are not configured yet. Add MONGODB_URI to .env.local first."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response
        .json()
        .catch(() => ({ error: "Login failed" }));

      if (!response.ok) {
        setErrorMessage(result.error ?? "Login failed");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to connect. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {!mongoConfigured && (
        <div className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-3 text-xs leading-relaxed text-muted-gold-dark">
          MongoDB is not connected yet. Add{" "}
          <code className="font-mono">MONGODB_URI</code> and{" "}
          <code className="font-mono">MONGODB_DB</code> in{" "}
          <code className="font-mono">.env.local</code> to enable sign-in.
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="block text-xs font-semibold uppercase tracking-wider text-dark-green/80"
        >
          Admin Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@drmilletz.com"
          className="mt-1.5 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm text-dark-green placeholder:text-dark-green/40 focus:border-deep-green focus:outline-none focus:ring-2 focus:ring-muted-gold/40"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-xs font-semibold uppercase tracking-wider text-dark-green/80"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="mt-1.5 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm text-dark-green placeholder:text-dark-green/40 focus:border-deep-green focus:outline-none focus:ring-2 focus:ring-muted-gold/40"
        />
      </div>

      {errorMessage && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || !mongoConfigured}
        className="w-full rounded-full bg-deep-green px-6 py-3 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Signing in..." : "Sign In to Admin"}
      </button>
    </form>
  );
}

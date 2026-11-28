"use client";

import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus({ type: "loading" });

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({
          type: "error",
          message: data.error ?? "Unable to subscribe right now.",
        });
        return;
      }
      setEmail("");
      setStatus({
        type: "success",
        message: "Thank you for joining the Dr. Milletz newsletter!",
      });
    } catch {
      setStatus({
        type: "error",
        message: "Network error. Please try again.",
      });
    }
  }

  return (
    <section className="border-t border-beige-border bg-deep-forest py-14 text-warm-ivory">
      <div className="mx-auto flex max-w-4xl flex-col items-center px-4 text-center sm:px-6">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-deep-green text-muted-gold">
          <MailCheck className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-serif text-3xl font-bold">
          Stay Updated With Fresh Batches &amp; Offers
        </h2>
        <p className="mt-2 max-w-lg text-sm text-warm-ivory/80">
          Receive traditional millet recipes, seasonal combo launches, and
          exclusive subscriber coupons directly in your inbox.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 flex w-full max-w-md flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 rounded-full border border-muted-gold/40 bg-warm-ivory px-5 py-3 text-sm text-dark-green placeholder:text-dark-green/50 focus:outline-none focus:ring-2 focus:ring-muted-gold"
          />
          <button
            type="submit"
            disabled={status.type === "loading"}
            className="rounded-full bg-muted-gold px-7 py-3 text-sm font-bold text-dark-forest transition-colors hover:bg-warm-ivory disabled:opacity-60"
          >
            {status.type === "loading" ? "Joining..." : "Subscribe"}
          </button>
        </form>

        {status.message && (
          <p
            className={`mt-3 text-xs font-medium ${
              status.type === "error" ? "text-red-300" : "text-muted-gold"
            }`}
          >
            {status.message}
          </p>
        )}
      </div>
    </section>
  );
}

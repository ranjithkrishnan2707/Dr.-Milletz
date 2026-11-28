"use client";

import { useState, type FormEvent } from "react";

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    text?: string;
  }>({ type: "idle" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus({ type: "loading" });

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, mobile, subject, message }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error ?? "Failed to send message.",
        });
        return;
      }
      setName("");
      setEmail("");
      setMobile("");
      setSubject("");
      setMessage("");
      setStatus({
        type: "success",
        text: "Thank you! Our team received your message and will respond shortly.",
      });
    } catch {
      setStatus({ type: "error", text: "Network error. Please try again." });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Name *"
          className="rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address *"
          className="rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
        />
        <input
          type="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="Mobile Number"
          className="rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
        />
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
        />
      </div>
      <textarea
        required
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="How can we help you? *"
        className="w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
      />
      {status.text && (
        <p
          className={`text-xs font-semibold ${
            status.type === "error" ? "text-red-700" : "text-deep-green"
          }`}
        >
          {status.text}
        </p>
      )}
      <button
        type="submit"
        disabled={status.type === "loading"}
        className="rounded-full bg-deep-green px-7 py-3 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
      >
        {status.type === "loading" ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}

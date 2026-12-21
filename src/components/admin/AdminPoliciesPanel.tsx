"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { POLICY_SLUGS } from "@/lib/policies";
import type { PolicySlug } from "@/lib/policies";
import type { PolicyDocuments } from "@/types/ecommerce";

const POLICY_LABELS: Record<PolicySlug, string> = {
  shipping: "Shipping Policy",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  cancellation: "Cancellation Policy",
  refund: "Return & Refund Policy",
};

export function AdminPoliciesPanel() {
  const [policies, setPolicies] = useState<PolicyDocuments | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPolicies = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/policies");
      const data = (await response.json()) as {
        policy_documents?: PolicyDocuments;
        error?: string;
      };
      if (!response.ok || !data.policy_documents) {
        throw new Error(data.error ?? "Unable to load store policies.");
      }
      setPolicies(data.policy_documents);
      setMessage(null);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load store policies."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadPolicies);
  }, [loadPolicies]);

  function updatePolicy(
    slug: PolicySlug,
    update: (document: PolicyDocuments[PolicySlug]) => PolicyDocuments[PolicySlug]
  ) {
    setPolicies((current) =>
      current ? { ...current, [slug]: update(current[slug]) } : current
    );
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!policies) return;

    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/policies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(policies),
      });
      const data = (await response.json()) as {
        policy_documents?: PolicyDocuments;
        error?: string;
      };
      if (!response.ok || !data.policy_documents) {
        throw new Error(data.error ?? "Unable to save store policies.");
      }
      setPolicies(data.policy_documents);
      setMessage("Store policies saved.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save store policies."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!policies) {
    return (
      <div className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm">
        <p>{loading ? "Loading store policies..." : message}</p>
        {!loading && (
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadPolicies();
            }}
            className="mt-3 rounded-full border border-beige-border px-4 py-2 text-xs font-semibold text-dark-green"
          >
            Try Again
          </button>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-2xl border border-beige-border bg-card-white p-6"
    >
      <div>
        <h2 className="font-serif text-xl font-bold text-dark-green">
          Store Policies
        </h2>
        <p className="mt-1 text-sm text-dark-green/70">
          Changes appear on the corresponding policy pages linked in the site
          footer.
        </p>
      </div>

      {message && (
        <p
          role="status"
          className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark"
        >
          {message}
        </p>
      )}

      {POLICY_SLUGS.map((slug) => {
        const document = policies[slug];
        return (
          <section
            key={slug}
            className="space-y-4 rounded-xl border border-beige-border p-4"
          >
            <h3 className="font-serif text-lg font-bold text-dark-green">
              {POLICY_LABELS[slug]}
            </h3>
            <div className="grid gap-4">
              <label className="text-xs font-semibold uppercase text-dark-green/70">
                Page title
                <input
                  required
                  maxLength={120}
                  value={document.title}
                  onChange={(event) =>
                    updatePolicy(slug, (current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
              <label className="text-xs font-semibold uppercase text-dark-green/70">
                Subtitle
                <textarea
                  rows={2}
                  maxLength={300}
                  value={document.subtitle}
                  onChange={(event) =>
                    updatePolicy(slug, (current) => ({
                      ...current,
                      subtitle: event.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
            </div>

            <div className="space-y-3">
              {document.sections.map((section, index) => (
                <div
                  key={`${slug}-section-${index}`}
                  className="space-y-3 rounded-xl bg-natural-beige/40 p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-dark-green/70">
                      Section {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePolicy(slug, (current) => ({
                          ...current,
                          sections: current.sections.filter(
                            (_, sectionIndex) => sectionIndex !== index
                          ),
                        }))
                      }
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Remove section
                    </button>
                  </div>
                  <label className="block text-xs font-semibold uppercase text-dark-green/70">
                    Heading
                    <input
                      required
                      maxLength={120}
                      value={section.heading}
                      onChange={(event) =>
                        updatePolicy(slug, (current) => ({
                          ...current,
                          sections: current.sections.map((item, sectionIndex) =>
                            sectionIndex === index
                              ? { ...item, heading: event.target.value }
                              : item
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-beige-border bg-card-white px-3 py-2 text-sm font-normal normal-case"
                    />
                  </label>
                  <label className="block text-xs font-semibold uppercase text-dark-green/70">
                    Content
                    <textarea
                      required
                      rows={4}
                      maxLength={5000}
                      value={section.body}
                      onChange={(event) =>
                        updatePolicy(slug, (current) => ({
                          ...current,
                          sections: current.sections.map((item, sectionIndex) =>
                            sectionIndex === index
                              ? { ...item, body: event.target.value }
                              : item
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-beige-border bg-card-white px-3 py-2 text-sm font-normal normal-case"
                    />
                  </label>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  updatePolicy(slug, (current) => ({
                    ...current,
                    sections: [
                      ...current.sections,
                      { heading: "", body: "" },
                    ],
                  }))
                }
                disabled={document.sections.length >= 30}
                className="rounded-full border border-beige-border px-4 py-2 text-xs font-semibold text-dark-green hover:bg-natural-beige disabled:opacity-50"
              >
                Add section
              </button>
            </div>
          </section>
        );
      })}

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Policies"}
      </button>
    </form>
  );
}

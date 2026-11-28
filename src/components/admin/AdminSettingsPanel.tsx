"use client";

import { useState, useEffect, type FormEvent } from "react";
import type { SiteSettings } from "@/types/ecommerce";

export function AdminSettingsPanel() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d: { settings?: SiteSettings }) => {
        if (d.settings) setSettings(d.settings);
      });
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setMsg("Website settings & shipping configuration saved.");
      } else {
        setMsg("Failed to save settings.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm">
        Loading site settings...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-5 rounded-2xl border border-beige-border bg-card-white p-6"
    >
      <h2 className="font-serif text-xl font-bold text-dark-green">
        Website, Shipping &amp; CMS Settings
      </h2>

      {msg && (
        <p className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark">
          {msg}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Brand Name
          </label>
          <input
            value={settings.brand_name}
            onChange={(e) =>
              setSettings({ ...settings, brand_name: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Tagline
          </label>
          <input
            value={settings.tagline}
            onChange={(e) =>
              setSettings({ ...settings, tagline: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Announcement Bar Text
          </label>
          <input
            value={settings.announcement_text}
            onChange={(e) =>
              setSettings({ ...settings, announcement_text: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
          <label className="mt-2 inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={settings.announcement_active}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  announcement_active: e.target.checked,
                })
              }
            />
            Show Announcement Bar
          </label>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Free Shipping Threshold (₹)
          </label>
          <input
            type="number"
            value={settings.free_shipping_threshold_inr}
            onChange={(e) =>
              setSettings({
                ...settings,
                free_shipping_threshold_inr: Number(e.target.value),
              })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Flat Shipping Fee (₹)
          </label>
          <input
            type="number"
            value={settings.flat_shipping_fee_inr}
            onChange={(e) =>
              setSettings({
                ...settings,
                flat_shipping_fee_inr: Number(e.target.value),
              })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Contact Email
          </label>
          <input
            type="email"
            value={settings.contact_email}
            onChange={(e) =>
              setSettings({ ...settings, contact_email: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Contact Phone / WhatsApp
          </label>
          <input
            value={settings.contact_phone}
            onChange={(e) =>
              setSettings({
                ...settings,
                contact_phone: e.target.value,
                whatsapp_number: e.target.value,
              })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            Business Address
          </label>
          <input
            value={settings.business_address}
            onChange={(e) =>
              setSettings({ ...settings, business_address: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            About Brand Story
          </label>
          <textarea
            rows={3}
            value={settings.about_brand?.story ?? ""}
            onChange={(e) =>
              setSettings({
                ...settings,
                about_brand: {
                  ...settings.about_brand,
                  story: e.target.value,
                },
              })
            }
            className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}

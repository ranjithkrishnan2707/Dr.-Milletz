"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import Image from "next/image";
import { ImageCropDialog } from "@/components/admin/ImageCropDialog";
import { uploadAdminImage } from "@/lib/admin/upload-image";
import type { SiteSettings } from "@/types/ecommerce";

export function AdminSettingsPanel() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [aboutImageToCrop, setAboutImageToCrop] = useState<File | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/settings");
      const data = (await response.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!response.ok || !data.settings) {
        throw new Error(data.error ?? "Unable to load site settings.");
      }
      setSettings(data.settings);
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : "Unable to load site settings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, [loadSettings]);

  async function handleRetryLoad() {
    setLoading(true);
    setMsg(null);
    await loadSettings();
  }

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
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save settings.");
      }
      setMsg("Website, shipping & About page settings saved.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAboutImageCrop(file: File) {
    setMsg(null);
    const imageUrl = await uploadAdminImage(file);
    setSettings((current) =>
      current
        ? {
            ...current,
            about_brand: { ...current.about_brand, image_url: imageUrl },
          }
        : current
    );
    setMsg("Image uploaded. Save Settings to publish the About page image.");
  }

  if (!settings) {
    return (
      <div className="rounded-2xl border border-beige-border bg-card-white p-6 text-sm">
        <p>{loading ? "Loading site settings..." : msg}</p>
        {!loading && (
          <button
            type="button"
            onClick={handleRetryLoad}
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

        <div className="sm:col-span-2">
          <label className="text-xs font-semibold uppercase text-dark-green/70">
            About Page Image
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="relative aspect-[3/4] w-28 overflow-hidden rounded-xl border border-beige-border bg-natural-beige">
              <Image
                src={
                  settings.about_brand?.image_url ||
                  "/images/products/paruthi-paal-mix-200g.jpg"
                }
                alt="Current About page image"
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center rounded-full border border-beige-border px-4 py-2 text-xs font-semibold text-dark-green hover:bg-natural-beige">
              Choose image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) {
                    setMsg(null);
                    setAboutImageToCrop(file);
                  }
                }}
              />
            </label>
            <p className="max-w-sm text-xs text-dark-green/70">
              Select an image, crop it, then save settings to apply it to the
              About page.
            </p>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
      {aboutImageToCrop && (
        <ImageCropDialog
          file={aboutImageToCrop}
          aspectRatio={3 / 4}
          onCancel={() => setAboutImageToCrop(null)}
          onCrop={handleAboutImageCrop}
        />
      )}
    </form>
  );
}

import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { InfoPageShell } from "@/components/layout/InfoPageShell";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Dr. Milletz customer support for order queries, bulk inquiries, or product questions.",
};

export default async function ContactPage() {
  const { settings } = await getSiteSettings();

  return (
    <InfoPageShell
      eyebrow="Get In Touch"
      title="Contact Us"
      subtitle="We are happy to assist you with orders, bulk purchases, and product guidance."
    >
      <div className="grid gap-4 rounded-xl border border-beige-border bg-warm-ivory/60 p-5 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Phone className="mt-0.5 h-4 w-4 text-deep-green" />
          <div>
            <p className="text-xs font-bold uppercase">Phone / WhatsApp</p>
            <p>{settings.contact_phone}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Mail className="mt-0.5 h-4 w-4 text-deep-green" />
          <div>
            <p className="text-xs font-bold uppercase">Email</p>
            <p>{settings.contact_email}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <MapPin className="mt-0.5 h-4 w-4 text-deep-green" />
          <div>
            <p className="text-xs font-bold uppercase">Address</p>
            <p>{settings.business_address}</p>
          </div>
        </div>
      </div>

      <ContactFormClient />
    </InfoPageShell>
  );
}

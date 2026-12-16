"use client";

import { MessageCircle, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import type { SiteSettings } from "@/types/ecommerce";

interface FloatingContactActionsProps {
  settings: Pick<SiteSettings, "contact_phone" | "whatsapp_number">;
}

export function FloatingContactActions({
  settings,
}: FloatingContactActionsProps) {
  const pathname = usePathname();
  const whatsappNumber = settings.whatsapp_number.replace(/\D/g, "");
  const phoneNumber = settings.contact_phone.replace(/[^\d+]/g, "");

  if (pathname === "/checkout" || (!whatsappNumber && !phoneNumber)) return null;

  return (
    <div className="fixed bottom-5 right-4 z-50 flex flex-col gap-3 sm:bottom-6 sm:right-6">
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          title="Chat on WhatsApp"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
        >
          <MessageCircle aria-hidden="true" className="h-6 w-6" />
        </a>
      )}
      {phoneNumber && (
        <a
          href={`tel:${phoneNumber}`}
          aria-label="Call us"
          title="Call us"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-deep-green text-warm-ivory shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-green focus-visible:ring-offset-2"
        >
          <Phone aria-hidden="true" className="h-5 w-5" />
        </a>
      )}
    </div>
  );
}

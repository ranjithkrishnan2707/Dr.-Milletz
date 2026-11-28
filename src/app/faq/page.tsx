import type { Metadata } from "next";
import { InfoPageShell } from "@/components/layout/InfoPageShell";

export const instant = false;

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about Dr. Milletz homemade health mixes, shipping, guest checkout, and order tracking.",
};

const FAQS = [
  {
    q: "Do Dr. Milletz products contain preservatives or refined white sugar?",
    a: "No. Our products are formulated without chemical preservatives or refined white sugar.",
  },
  {
    q: "Do I need to create an account to place an order?",
    a: "No. Guest checkout is supported for all customers—simply provide your contact and delivery address at checkout.",
  },
  {
    q: "How can I track my order after placing it?",
    a: "Visit the Track Order page and enter your unique Order ID (e.g. DRM-YYYYMMDD-XXXXXX) along with your registered 10-digit mobile number.",
  },
  {
    q: "How should I store Dr. Milletz mixes after opening?",
    a: "Reseal the zip-lock pouch tightly or transfer to an airtight dry container, and keep away from moisture and direct sunlight.",
  },
] as const;

export default function FaqPage() {
  return (
    <InfoPageShell
      eyebrow="Help Center"
      title="Frequently Asked Questions"
      subtitle="Common questions about our homemade foods, storage, and shipping."
    >
      <div className="divide-y divide-natural-beige">
        {FAQS.map((item, idx) => (
          <div key={idx} className="py-4 first:pt-0 last:pb-0">
            <h2 className="font-serif text-lg font-bold text-dark-green">
              {item.q}
            </h2>
            <p className="mt-1.5 text-dark-green/80">{item.a}</p>
          </div>
        ))}
      </div>
    </InfoPageShell>
  );
}

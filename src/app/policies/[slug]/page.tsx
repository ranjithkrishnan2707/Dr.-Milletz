import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { InfoPageShell } from "@/components/layout/InfoPageShell";

export const instant = false;

interface PolicyDoc {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
}

const POLICIES: Record<string, PolicyDoc> = {
  shipping: {
    title: "Shipping Policy",
    subtitle: "Dispatch timelines, shipping charges, and pan-India delivery.",
    sections: [
      {
        heading: "Order Processing",
        body: "Orders are processed and packed within 1–2 business days in hygienic food-grade pouches.",
      },
      {
        heading: "Shipping Charges",
        body: "Shipping charges and free-shipping thresholds are automatically calculated at checkout based on active store settings.",
      },
      {
        heading: "Delivery Timeline",
        body: "Standard delivery typically takes 3–7 business days depending on your PIN code.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How Dr. Milletz collects, protects, and uses customer data.",
    sections: [
      {
        heading: "Information Collected",
        body: "We collect only the contact and delivery address details required to fulfill your order and provide order tracking.",
      },
      {
        heading: "Location Permission",
        body: "If you click 'Use Current Location' at checkout, coordinates are used solely to assist with address autofill and are never requested automatically.",
      },
      {
        heading: "Data Security",
        body: "All records are stored securely with strict server-side access controls and database Row Level Security (RLS).",
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    subtitle: "Guidelines governing purchases on the Dr. Milletz website.",
    sections: [
      {
        heading: "Product Information",
        body: "All product descriptions, weight variants, and prices are maintained directly by Dr. Milletz and validated server-side at checkout.",
      },
      {
        heading: "Pricing & Availability",
        body: "Orders are accepted subject to live inventory availability verified at order placement.",
      },
    ],
  },
  cancellation: {
    title: "Cancellation Policy",
    subtitle: "When and how an order may be cancelled prior to dispatch.",
    sections: [
      {
        heading: "Before Dispatch",
        body: "Orders may be cancelled before they enter the 'Packed' or 'Shipped' stage by contacting customer support with your Order ID and registered mobile number.",
      },
      {
        heading: "After Dispatch",
        body: "Once shipped, orders cannot be cancelled in transit.",
      },
    ],
  },
  refund: {
    title: "Return & Refund Policy",
    subtitle: "Quality assurance and damaged-package resolution.",
    sections: [
      {
        heading: "Food Safety Standard",
        body: "Due to food safety and hygiene standards, opened or used food pouches cannot be returned.",
      },
      {
        heading: "Damaged or Incorrect Items",
        body: "If you receive a damaged seal or incorrect item, contact support within 48 hours of delivery with your Order ID and package photo for replacement or refund.",
      },
    ],
  },
};

export async function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = POLICIES[slug];
  return {
    title: doc ? doc.title : "Policy",
  };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = POLICIES[slug];
  if (!doc) {
    notFound();
  }

  return (
    <InfoPageShell
      eyebrow="Store Policy"
      title={doc.title}
      subtitle={doc.subtitle}
    >
      {doc.sections.map((sec, idx) => (
        <section key={idx} className="space-y-1.5">
          <h2 className="font-serif text-lg font-bold text-dark-green">
            {sec.heading}
          </h2>
          <p>{sec.body}</p>
        </section>
      ))}
    </InfoPageShell>
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { InfoPageShell } from "@/components/layout/InfoPageShell";
import { DEFAULT_POLICY_DOCUMENTS, POLICY_SLUGS } from "@/lib/policies";
import type { PolicySlug } from "@/lib/policies";
import { getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

async function getPolicyDocument(slug: string) {
  if (!POLICY_SLUGS.includes(slug as PolicySlug)) return null;
  const { settings } = await getSiteSettings();
  return {
    settings,
    document:
      settings.policy_documents?.[slug as PolicySlug] ??
      DEFAULT_POLICY_DOCUMENTS[slug as PolicySlug],
  };
}

export async function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = await getPolicyDocument(slug);
  return { title: policy?.document.title ?? "Policy" };
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = await getPolicyDocument(slug);
  if (!policy) notFound();

  return (
    <InfoPageShell
      eyebrow="Store Policy"
      title={policy.document.title}
      subtitle={policy.document.subtitle}
      settings={policy.settings}
    >
      {policy.document.sections.map((section, index) => (
        <section key={`${section.heading}-${index}`} className="space-y-1.5">
          <h2 className="font-serif text-lg font-bold text-dark-green">
            {section.heading}
          </h2>
          <p>{section.body}</p>
        </section>
      ))}
    </InfoPageShell>
  );
}

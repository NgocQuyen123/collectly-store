import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findPolicy, POLICIES } from "@/features/policies/policies";
import { PolicyPage } from "@/features/policies/policy-page";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return POLICIES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const policy = findPolicy((await params).slug);
  return { title: `${policy?.title ?? "Chính sách"} — Collectly Store` };
}

export default async function Page({ params }: Props) {
  const policy = findPolicy((await params).slug);
  if (!policy) notFound();
  return <PolicyPage policy={policy} />;
}

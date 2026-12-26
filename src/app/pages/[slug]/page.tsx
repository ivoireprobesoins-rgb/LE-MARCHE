import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedPage } from "@/lib/data/cms";
import { blocksToText } from "@/lib/server/blocks";
import { CmsBlocks } from "@/components/CmsBlocks";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getPublishedPage(slug);
  return page ? { title: page.title, description: blocksToText(page.blocks, 150) } : {};
}

/** Seule la version publiée est affichée. Aucun HTML brut n'est injecté. */
export default async function CmsPage({ params }: Props) {
  const { slug } = await params;
  const page = getPublishedPage(slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{page.title}</h1>
      <CmsBlocks blocks={page.blocks} />
    </article>
  );
}


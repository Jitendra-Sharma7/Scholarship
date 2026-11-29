import { notFound, permanentRedirect } from "next/navigation";

import { getPublicUniversityById } from "@/lib/data/public";

interface LegacyUniversityPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Legacy `/universities/{id}` address.
 *
 * The canonical university detail page now lives at `/university/{slug}`. This
 * route resolves the record (by slug or cuid) and permanently redirects to the
 * canonical address so existing bookmarks and inbound links keep working while
 * search engines consolidate on a single URL.
 */
export default async function LegacyUniversityPage({ params }: LegacyUniversityPageProps) {
  const { id } = await params;
  const university = await getPublicUniversityById(id);

  if (!university) {
    notFound();
  }

  permanentRedirect(`/university/${university.slug}`);
}
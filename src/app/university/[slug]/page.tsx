import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { getPublicUniversityById, getPublicScholarships } from "@/lib/data/public";
import { resolveRedirect } from "@/lib/slug";
import { pageMetadata } from "@/lib/seo";
import { itemListSchema } from "@/lib/seo-jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { UniversityDetailClient } from "../../universities/[id]/UniversityDetailClient";

interface UniversityPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * University detail.
 *
 * Published under the canonical `/university/{slug}` prefix. The record is read
 * from the `University` model only; an unknown, draft or trashed slug is a true
 * 404. A request that arrives by cuid is redirected to the slug address so the
 * sitemap's URL is the single canonical one.
 */
export async function generateMetadata({ params }: UniversityPageProps): Promise<Metadata> {
  const { slug } = await params;
  const university = await getPublicUniversityById(slug);

  if (!university) {
    return { title: "University not found", robots: { index: false, follow: true } };
  }

  return pageMetadata({
    title: `${university.name} - University Profile & Scholarships`,
    description: university.description
      ? `${university.description.slice(0, 150)}...`
      : `Explore ${university.name} in ${university.country}. View rankings, tuition fees, admission requirements, and ${university.scholarshipCount} scholarship opportunities for international students.`,
    path: `/university/${university.slug}`,
    image:
      university.coverImage || university.logo
        ? { url: (university.coverImage || university.logo)!, alt: university.name }
        : undefined,
  });
}

function universitySchema(university: Awaited<ReturnType<typeof getPublicUniversityById>>): Record<string, unknown> {
  const url = `/university/${university?.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": `${url}#university`,
    name: university?.name,
    url: university?.website || url,
    logo: university?.logo
      ? { "@type": "ImageObject", url: university.logo }
      : undefined,
    description: university?.description,
    address: university?.address
      ? {
          "@type": "PostalAddress",
          streetAddress: university.address,
          addressLocality: university?.city,
          addressCountry: university?.country,
        }
      : undefined,
    contactPoint: university?.contactEmail
      ? {
          "@type": "ContactPoint",
          telephone: university?.contactPhone,
          email: university?.contactEmail,
          contactType: "admissions",
          availableLanguage: "English",
        }
      : undefined,
    ...(university?.qsRanking && { knowsAbout: `QS World Ranking #${university.qsRanking}` }),
  };
}

function asString(value: string | string[] | undefined, fallback: string): string {
  if (value === undefined || value === "") return fallback;
  return Array.isArray(value) ? value[0] : value;
}

export default async function UniversityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const paramsSearch = await searchParams;
  const university = await getPublicUniversityById(slug);

  if (!university) {
    const target = await resolveRedirect(`/university/${slug}`);
    if (target) permanentRedirect(target);
    notFound();
  }

  // The slug is the published address; a cuid form is sent there permanently.
  if (slug !== university.slug) {
    permanentRedirect(`/university/${university.slug}`);
  }

  const scholarshipsResult = await getPublicScholarships({
    university: university.id,
    limit: 10,
    sort: "deadline",
  });

  return (
    <div className="bg-gray-50/50 min-h-screen">
      <JsonLd data={universitySchema(university)} />
      <JsonLd
        data={itemListSchema({
          name: `Scholarships at ${university.name}`,
          items: scholarshipsResult.data.map((s) => ({
            name: s.title,
            path: `/scholarships/${s.slug}`,
            description: s.shortDescription ?? undefined,
          })),
        })}
      />
      <UniversityDetailClient
        university={university}
        initialScholarships={scholarshipsResult}
        initialTab={asString(paramsSearch.tab, "overview")}
      />
    </div>
  );
}
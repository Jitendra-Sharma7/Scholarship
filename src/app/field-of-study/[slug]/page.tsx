import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";

import { getPublicFieldBySlug, getPublicScholarships } from "@/lib/data/public";
import { resolveRedirect } from "@/lib/slug";
import { pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbSchema, itemListSchema } from "@/lib/seo-jsonld";
import { ScholarshipCard } from "@/components/scholarships/ScholarshipCard";

interface FieldPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Field of study detail.
 *
 * Resolved on the server from the `Field` model only, so a draft, trashed or
 * unknown slug is a true HTTP 404. Fields live under their own `/field-of-study/`
 * prefix and never fall back to another content type.
 */
export async function generateMetadata({ params }: FieldPageProps): Promise<Metadata> {
  const { slug } = await params;
  const field = await getPublicFieldBySlug(slug);

  if (!field) {
    return { title: "Field of study not found", robots: { index: false, follow: true } };
  }

  const description =
    field.description ??
    `Explore scholarships, degrees and career paths in ${field.name}.`;

  return pageMetadata({
    title: `${field.name} Scholarships & Degrees`,
    description,
    path: `/field-of-study/${field.slug}`,
    noindex: false,
  });
}

export default async function FieldOfStudyPage({ params }: FieldPageProps) {
  const { slug } = await params;
  const field = await getPublicFieldBySlug(slug);

  if (!field) {
    const target = await resolveRedirect(`/field-of-study/${slug}`);
    if (target) permanentRedirect(target);
    notFound();
  }

  if (slug !== field.slug) {
    permanentRedirect(`/field-of-study/${field.slug}`);
  }

  const detailPath = `/field-of-study/${field.slug}`;
  const scholarshipsResult = await getPublicScholarships({
    field: field.id,
    limit: 12,
    sort: "deadline",
  });

  return (
    <>
      <JsonLd
        data={breadcrumbSchema({
          trail: [
            { name: "Home", path: "/" },
            { name: "Fields of Study", path: "/fields" },
            { name: field.name, path: detailPath },
          ],
        })}
      />
      <JsonLd
        data={itemListSchema({
          name: `${field.name} scholarships`,
          items: scholarshipsResult.data.map((s) => ({
            name: s.title,
            path: `/scholarships/${s.slug}`,
            description: s.shortDescription ?? undefined,
          })),
        })}
      />

      <section className="py-10 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1 text-xs text-secondary-500 mb-3" aria-label="Breadcrumb">
            <Link href="/" className="text-secondary-500 hover:text-secondary-900 transition-colors">
              Home
            </Link>
            <span className="text-secondary-400">/</span>
            <Link href="/fields" className="text-secondary-500 hover:text-secondary-900 transition-colors">
              Fields of Study
            </Link>
            <span className="text-secondary-400">/</span>
            <span className="text-secondary-900 font-medium">{field.name}</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-secondary-950 tracking-tight mb-2">
            {field.name}
          </h1>
          {field.category ? (
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-600 mb-4">
              {field.category}
            </p>
          ) : null}
          {field.description ? (
            <p className="text-secondary-600 leading-relaxed">{field.description}</p>
          ) : null}

          {field.popularDegrees.length > 0 || field.careerPaths.length > 0 || field.avgSalary ? (
            <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-secondary-600">
              {field.popularDegrees.length > 0 ? (
                <>
                  <dt className="font-semibold text-secondary-900">Popular degrees</dt>
                  <dd>{field.popularDegrees.join(", ")}</dd>
                </>
              ) : null}
              {field.careerPaths.length > 0 ? (
                <>
                  <dt className="font-semibold text-secondary-900">Career paths</dt>
                  <dd>{field.careerPaths.join(", ")}</dd>
                </>
              ) : null}
              {field.avgSalary ? (
                <>
                  <dt className="font-semibold text-secondary-900">Average salary</dt>
                  <dd>{field.avgSalary}</dd>
                </>
              ) : null}
            </dl>
          ) : null}

          {field.children.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-secondary-900 mb-3">Sub-fields</h2>
              <div className="flex flex-wrap gap-2">
                {field.children.map((child) => (
                  <Link
                    key={child.id}
                    href={`/field-of-study/${child.slug}`}
                    className="rounded-full border border-secondary-200 bg-white px-4 py-1.5 text-sm font-medium text-secondary-700 hover:border-primary-300 hover:text-primary-600 transition-colors"
                  >
                    {child.name}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-10">
            <h2 className="text-lg font-semibold text-secondary-900 mb-4">
              Scholarships in {field.name}
            </h2>
            {scholarshipsResult.data.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {scholarshipsResult.data.map((scholarship) => (
                  <ScholarshipCard key={scholarship.id} scholarship={scholarship} />
                ))}
              </div>
            ) : (
              <p className="text-secondary-500">
                No open scholarships in this field right now.{" "}
                <Link href="/scholarships" className="font-medium text-primary-600 hover:underline">
                  Browse all scholarships
                </Link>
              </p>
            )}
          </section>
        </div>
      </section>
    </>
  );
}
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import { getPublicCourseBySlug } from "@/lib/data/course-search";
import { resolveRedirect } from "@/lib/slug";
import { pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbSchema } from "@/lib/seo-jsonld";
import { Container } from "@/components/layout/Layout";

interface CoursePageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Course detail.
 *
 * The record is resolved on the server and rendered straight into the HTML, so
 * a crawler sees real content instead of a loading spinner, and an unknown,
 * draft or trashed slug produces a true HTTP 404.
 *
 * Courses are a separate data source from scholarships: this page reads only
 * the `Course` table and never falls back to scholarship rows. Courses and
 * scholarships can never share a URL because they live under different
 * prefixes (`/courses/` vs `/scholarships/`).
 */
export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublicCourseBySlug(slug);

  if (!course) {
    return { title: "Course not found", robots: { index: false, follow: true } };
  }

  const description =
    course.shortDescription ??
    course.description ??
    `${course.degree} ${course.subject} at ${course.universityName ?? "an independent provider"}.`;

  const url = `/courses/${course.slug}`;

  return pageMetadata({
    title: course.title,
    description,
    path: url,
    noindex: false,
    ...(course.coverImage ? { image: { url: course.coverImage, alt: course.title } } : {}),
  });
}

export default async function CourseDetailsPage({ params }: CoursePageProps) {
  const { slug } = await params;

  const course = await getPublicCourseBySlug(slug);

  // The slug may be a URL we have retired: an admin changing a published
  // course's slug records a permanent redirect so inbound links survive.
  if (!course) {
    const target = await resolveRedirect(`/courses/${slug}`);
    if (target) permanentRedirect(target);
    notFound();
  }

  // The page is published under its slug, so any other form of the address
  // (a cuid bookmark, an old internal link) goes there permanently.
  if (slug !== course.slug) {
    permanentRedirect(`/courses/${course.slug}`);
  }

  const detailPath = `/courses/${course.slug}`;
  const provider = course.universityName ?? "Independent provider";

  /** The currency field holds whatever an admin entered (e.g. "£"), which is
   * not always a valid Intl currency code, so format defensively. */
  function formatTuition(amount: number, currency: string | null | undefined): string {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency ?? "EUR",
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${amount} ${currency ?? ""}`.trim();
    }
  }

  return (
    <>
      <JsonLd
        data={breadcrumbSchema({
          trail: [
            { name: "Home", path: "/" },
            { name: "Course Search", path: "/course-search" },
            { name: course.title, path: detailPath },
          ],
        })}
      />
      <section className="py-8">
        <Container size="md">
          <nav className="flex items-center gap-1 text-xs text-secondary-500 mb-3" aria-label="Breadcrumb">
            <Link
              href="/"
              className="flex items-center gap-1 text-secondary-500 hover:text-secondary-900 transition-colors"
            >
              <span>Home</span>
            </Link>
            <span className="text-secondary-400">/</span>
            <Link
              href="/course-search"
              className="text-secondary-500 hover:text-secondary-900 transition-colors"
            >
              Course Search
            </Link>
            <span className="text-secondary-400">/</span>
            <span className="text-secondary-900 font-medium">{course.title}</span>
          </nav>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-secondary-950 tracking-tight mb-2">
            {course.title}
          </h1>
          <p className="mt-1 text-sm text-secondary-600">
            {course.degree} {course.subject} {course.countryName ? `in ${course.countryName}` : ""}
          </p>

          {course.coverImage || course.logo ? (
            <div className="relative mt-6 rounded-2xl overflow-hidden border border-secondary-200 bg-secondary-50" style={{ height: 400 }}>
              <Image
                src={course.coverImage ?? course.logo ?? ""}
                alt={course.title}
                fill
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="object-cover"
              />
            </div>
          ) : null}

          {course.description ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-secondary-900 mb-2">About this programme</h2>
              <p className="text-secondary-600 leading-relaxed">{course.description}</p>
            </section>
          ) : null}

          <section className="mt-8">
            <h2 className="text-lg font-semibold text-secondary-900 mb-2">Key details</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-secondary-600">
              <dt className="font-semibold text-secondary-900">University</dt>
              <dd>{provider}</dd>
              {course.countryName ? (
                <>
                  <dt className="font-semibold text-secondary-900">Country</dt>
                  <dd>{course.countryName}</dd>
                </>
              ) : null}
              <dt className="font-semibold text-secondary-900">Degree level</dt>
              <dd>{course.degree}</dd>
              <dt className="font-semibold text-secondary-900">Subject</dt>
              <dd>{course.subject}</dd>
              {course.studyMode ? (
                <>
                  <dt className="font-semibold text-secondary-900">Study mode</dt>
                  <dd>{course.studyMode}</dd>
                </>
              ) : null}
              {course.duration ? (
                <>
                  <dt className="font-semibold text-secondary-900">Duration</dt>
                  <dd>{course.duration}</dd>
                </>
              ) : null}
              {course.courseType ? (
                <>
                  <dt className="font-semibold text-secondary-900">Course type</dt>
                  <dd>{course.courseType}</dd>
                </>
              ) : null}
              {course.intake ? (
                <>
                  <dt className="font-semibold text-secondary-900">Intake</dt>
                  <dd>{course.intake}</dd>
                </>
              ) : null}
              {course.language ? (
                <>
                  <dt className="font-semibold text-secondary-900">Language</dt>
                  <dd>{course.language}</dd>
                </>
              ) : null}
              {course.tuitionAmount ? (
                <>
                  <dt className="font-semibold text-secondary-900">Tuition fee</dt>
                  <dd>{formatTuition(course.tuitionAmount, course.currency)}</dd>
                </>
              ) : null}
            </dl>
          </section>

          {course.url ? (
            <div className="mt-8">
              <a
                href={course.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                <span>Apply on university website</span>
                <span className="flex h-4 w-4 shrink-0">→</span>
              </a>
              <p className="mt-1 text-xs text-secondary-500">Opens the official programme page in a new tab.</p>
            </div>
          ) : null}
        </Container>
      </section>
    </>
  );
}

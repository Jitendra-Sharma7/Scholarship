import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/course-search";

const VISIBLE = { publishStatus: "PUBLISHED" as const, deletedAt: null };

export interface CourseNavItem {
  label: string;
  href: string;
}

export interface CourseNavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  links: CourseNavItem[];
}

export async function getCourseNavGroups(): Promise<CourseNavGroup[]> {
  const [courseRows, countryRows] = await Promise.all([
    prisma.course.findMany({
      where: VISIBLE,
      select: { degree: true, subject: true, countryId: true },
    }),
    prisma.country.findMany({
      where: VISIBLE,
      select: { id: true, name: true, code: true, slug: true, region: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const degreeBySlug = new Map<string, { value: string; slug: string; label: string }>();
  for (const row of courseRows) {
    const trimmed = (row.degree ?? "").trim();
    if (!trimmed) continue;
    const slug = slugify(trimmed);
    if (!degreeBySlug.has(slug)) degreeBySlug.set(slug, { value: trimmed, slug, label: trimmed });
  }
  const degrees = [...degreeBySlug.values()].sort((a, b) => a.label.localeCompare(b.label));

  const subjectBySlug = new Map<string, { name: string; slug: string }>();
  for (const row of courseRows) {
    const trimmed = (row.subject ?? "").trim();
    if (!trimmed) continue;
    const slug = slugify(trimmed);
    if (!subjectBySlug.has(slug)) subjectBySlug.set(slug, { name: trimmed, slug });
  }
  const subjects = [...subjectBySlug.values()].sort((a, b) => a.name.localeCompare(b.name));

  const regionBySlug = new Map<string, { name: string; slug: string }>();
  for (const c of countryRows) {
    const region = c.region?.trim();
    if (!region) continue;
    const slug = slugify(region);
    if (!regionBySlug.has(slug)) regionBySlug.set(slug, { name: region, slug });
  }
  const regions = [...regionBySlug.values()].sort((a, b) => a.name.localeCompare(b.name));

  const countries = countryRows
    .map((c) => ({ name: c.name, slug: c.slug || slugify(c.name) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return [
    {
      id: "degree",
      label: "Courses by Degree",
      icon: () => null,
      links: [
        ...degrees.map((d) => ({
          label: `${d.label} Courses`,
          href: `/course-search?degree=${d.slug}`,
        })),
        { label: "View All Courses", href: "/course-search" },
      ],
    },
    {
      id: "subject",
      label: "Courses by Subject",
      icon: () => null,
      links: [
        ...subjects.map((s) => ({
          label: `${s.name} Courses`,
          href: `/course-search?subject=${s.slug}`,
        })),
        { label: "View All Courses", href: "/course-search" },
      ],
    },
    {
      id: "country",
      label: "Courses by Country",
      icon: () => null,
      links: [
        ...regions.map((r) => ({
          label: `${r.name} Courses`,
          href: `/course-search?country=${r.slug}`,
        })),
        ...countries.map((c) => ({
          label: `${c.name} Courses`,
          href: `/course-search?country=${c.slug}`,
        })),
        { label: "View All Courses", href: "/course-search" },
      ],
    },
  ];
}

export async function getCourseNavGroupsServer(): Promise<Omit<CourseNavGroup, "icon">[]> {
  const groups = await getCourseNavGroups();
  return groups.map((g) => ({
    id: g.id,
    label: g.label,
    links: g.links,
  }));
}
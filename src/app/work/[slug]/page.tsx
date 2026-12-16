import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/data/projects";
import { PortfolioShell } from "@/components/layout/portfolio-shell";
import { KavonCaseStudy } from "@/components/projects/kavon-case-study";
import { ProjectCaseStudy } from "@/components/projects/project-case-study";
import { caseStudies } from "@/data/case-studies";
import { siteConfig } from "@/lib/site-config";

const searchMetadata: Record<string, { title: string; description?: string }> = {
  kavon: {
    title: "KAVON E-commerce Website Case Study",
    description:
      "A responsive streetwear storefront and admin dashboard. See how I designed and built KAVON’s online store with Next.js, Express, and MongoDB.",
  },
  lumi: {
    title: "LUMI Streaming Website Design",
    description:
      "A movie-streaming UI/UX case study in Figma covering discovery, search, trailers, watchlists, and reduced-motion states.",
  },
  "smart-web-pos": {
    title: "Smart Web POS Software Case Study",
    description:
      "A retail point-of-sale case study covering billing, inventory, customer and supplier records, and sales reporting with React and PostgreSQL.",
  },
  "nation-spice": {
    title: "Nation Spice Brand Identity",
    description:
      "A Sri Lankan spice brand identity case study featuring a logo that combines the island silhouette with illustrated cinnamon, chilli, and curry leaves.",
  },
  "lmt-go": {
    title: "LMT GO Bus Travel App Redesign",
    description:
      "An independent bus app redesign in Figma featuring QR boarding, journey planning, and live, scheduled, and unavailable arrival states.",
  },
  "info-lanka-security": { title: "Info Lanka Security Website Design" },
};

export function generateStaticParams() {
  return projects
    .filter((p) => p.status === "published")
    .map((p) => ({
      slug: p.slug,
    }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);

  if (!project || project.status === "draft") {
    return {
      title: "Case Study Not Found",
    };
  }

  const search = searchMetadata[project.slug];
  const title = search?.title ?? project.title;
  const description = search?.description ?? project.shortDescription;
  const canonicalPath = `/work/${project.slug}`;
  const image =
    project.coverImage?.src ?? siteConfig.ogImage ?? "/opengraph-image";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      url: canonicalPath,
      siteName: siteConfig.name,
      title,
      description,
      images: [{ url: image, alt: project.coverImage?.alt ?? title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function WorkPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);

  if (!project || project.status === "draft") {
    notFound();
  }

  const detail = Object.hasOwn(caseStudies, slug)
    ? caseStudies[slug as keyof typeof caseStudies]
    : undefined;
  if (slug !== "kavon" && !detail) {
    notFound();
  }

  const homeUrl = new URL("/", siteConfig.url).href;
  const pageUrl = new URL(`/work/${project.slug}`, homeUrl).href;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${pageUrl}#case-study`,
        url: pageUrl,
        name: project.title,
        description: searchMetadata[project.slug]?.description ?? project.shortDescription,
        image: project.coverImage
          ? new URL(project.coverImage.src, homeUrl).href
          : undefined,
        author: {
          "@type": "Person",
          "@id": `${homeUrl}#person`,
          name: siteConfig.name,
          url: homeUrl,
        },
        inLanguage: siteConfig.locale,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Portfolio", item: homeUrl },
          { "@type": "ListItem", position: 2, name: project.title, item: pageUrl },
        ],
      },
    ],
  };

  return (
    <PortfolioShell>
      <script
        id="case-study-structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      {detail ? (
        <ProjectCaseStudy project={project} detail={detail} />
      ) : (
        <KavonCaseStudy />
      )}
    </PortfolioShell>
  );
}

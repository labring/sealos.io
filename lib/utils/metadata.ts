import { blogAuthors, siteConfig } from '@/config/site';
import { blog, source } from '@/lib/source';
import { i18n, getLanguageSlug } from '@/lib/i18n';
import { getBlogImage, getPageCategory } from '@/lib/utils/blog-utils';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

const siteName = siteConfig.name;
const OG_IMAGE_URL = `${siteConfig.url.base}/api/og`;
const BLOG_RSS_ALTERNATE = [
  {
    title: 'Sealos Blog',
    url: `${siteConfig.url.base}/rss.xml`,
  },
];

/**
 * The canonical domain for all pages.
 * All canonical URLs should point to sealos.io regardless of the current environment.
 * This ensures search engines recognize sealos.io as the authoritative version.
 */
const CANONICAL_DOMAIN = 'https://sealos.io';
const ROOT_PATH = '/';
const DOMAIN_MAP: Record<string, string> = {
  en: 'https://sealos.io',
  'zh-cn': 'https://sealos.cn',
};

const ZH_CN_DOCS_PATH_PREFIXES: Array<[string, string]> = [
  ['/docs/k8s/advanced-guide', '/docs/advanced/k8s/advanced-topics'],
  ['/docs/k8s/operations/build-image', '/docs/advanced/k8s/cluster-image'],
  ['/docs/k8s/operations/run-cluster', '/docs/advanced/k8s/cluster-run'],
  ['/docs/k8s/quick-start', '/docs/advanced/k8s/getting-started'],
  [
    '/docs/k8s/reference/sealctl',
    '/docs/advanced/k8s/command-reference/sealctl',
  ],
  ['/docs/k8s/reference/sealos', '/docs/advanced/k8s/sealos-cli'],
  ['/docs/k8s/operations/registry', '/docs/advanced/k8s/registry'],
  [
    '/docs/k8s/lifecycle-management',
    '/docs/advanced/k8s/cluster-run/lifecycle-management',
  ],
  ['/docs/system-design', '/docs/advanced/system-design'],
  ['/docs/self-hosting', '/docs/advanced/self-hosting'],
  ['/docs/guides/cronjob', '/docs/guides/cron-jobs'],
];

function normalizePathname(pathname?: string | null): string {
  if (!pathname) return ROOT_PATH;

  let path = pathname;
  if (/^https?:\/\//i.test(path)) {
    path = new URL(path).pathname;
  }

  const pathWithoutQuery = path.split(/[?#]/)[0] || ROOT_PATH;
  const withLeadingSlash = pathWithoutQuery.startsWith('/')
    ? pathWithoutQuery
    : `/${pathWithoutQuery}`;

  if (withLeadingSlash === ROOT_PATH) return ROOT_PATH;
  return `${withLeadingSlash.replace(/\/+$/, '')}/`;
}

function buildUrl(baseUrl: string, pathname?: string | null): string {
  const normalizedPath = normalizePathname(pathname);
  return normalizedPath === ROOT_PATH
    ? `${baseUrl}/`
    : `${baseUrl}${normalizedPath}`;
}

function getCleanPath(pathname?: string | null): string {
  const cleanPath = normalizePathname(pathname)
    .replace(/^\/?(en|zh-cn)\/?/, '')
    .replace(/^\/+|\/+$/g, '');
  return cleanPath ? `/${cleanPath}` : '';
}

function getZhCnPathname(pathname?: string | null): string | null {
  const cleanPath = getCleanPath(pathname);
  if (!cleanPath) return ROOT_PATH;

  if (cleanPath === '/products/databases') return '/products/database';
  if (
    cleanPath === '/products/devbox' ||
    cleanPath === '/products/app-store' ||
    /^\/products\/app-store\/[^/]+$/.test(cleanPath)
  ) {
    return cleanPath;
  }

  if (cleanPath === '/blog') return cleanPath;
  if (cleanPath.startsWith('/blog/')) {
    const slugs = cleanPath.slice('/blog/'.length).split('/');
    return blog.getPage(slugs, 'zh-cn') ? cleanPath : null;
  }

  if (cleanPath === '/docs') return cleanPath;
  if (!cleanPath.startsWith('/docs/')) return null;

  const slugs = cleanPath.slice('/docs/'.length).split('/');
  if (!source.getPage(slugs, 'zh-cn')) return null;

  if (cleanPath === '/docs/k8s/QA') return '/docs/advanced/k8s/QA';
  for (const [sourcePrefix, chinesePrefix] of ZH_CN_DOCS_PATH_PREFIXES) {
    if (
      cleanPath === sourcePrefix ||
      cleanPath.startsWith(`${sourcePrefix}/`)
    ) {
      return `${chinesePrefix}${cleanPath.slice(sourcePrefix.length)}`;
    }
  }
  return cleanPath;
}

function buildZhCnUrl(pathname?: string | null): string | null {
  const chinesePath = getZhCnPathname(pathname);
  if (!chinesePath) return null;
  return chinesePath === ROOT_PATH
    ? `${DOMAIN_MAP['zh-cn']}/`
    : `${DOMAIN_MAP['zh-cn']}${chinesePath}`;
}

/**
 * Each language has its own home domain (see DOMAIN_MAP). A page served under
 * the other domain, such as zh-cn under sealos.io, points at its home domain so
 * search engines index the two sites separately instead of as duplicates.
 */
function buildCanonicalUrl(
  pathname?: string | null,
  lang: string = i18n.defaultLanguage,
): string {
  if (lang === 'zh-cn') {
    return buildZhCnUrl(pathname) ?? buildUrl(CANONICAL_DOMAIN, pathname);
  }
  return buildUrl(DOMAIN_MAP[lang] ?? CANONICAL_DOMAIN, pathname);
}

function buildSiteUrl(pathname?: string | null): string {
  return buildUrl(siteConfig.url.base, pathname);
}

function toAlternateLanguages(
  links: Array<{ hrefLang: string; href: string }>,
): Record<string, string> | undefined {
  if (links.length === 0) return undefined;

  return Object.fromEntries(
    links.map(({ hrefLang, href }) => [hrefLang, href]),
  );
}

export { generateTutorialMetadata } from '@/lib/utils/tutorial-metadata';

export async function generateBlogMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = blog.getPage([params.slug]);
  const isRootPage = !params.slug || params.slug.length === 0;

  if (!page && !isRootPage) notFound();

  let blogPath = '/blog';
  let docTitle = 'Sealos Blog';
  let imageUrl = OG_IMAGE_URL;
  let description = 'Sealos Blog';
  let keywords = ['Sealos', 'Blog'];

  if (page) {
    blogPath = `/blog/${page.slugs.join('/')}`;
    const category = getPageCategory(page);
    imageUrl = `${siteConfig.url.base}${getBlogImage(page, category)}`;
    docTitle = `${page.data.title} | Sealos Blog`;
    description = page.data.description;
  }
  const url = buildSiteUrl(blogPath);

  return {
    metadataBase: new URL(siteConfig.url.base),
    title: {
      absolute: page?.data.seoTitle
        ? `${page.data.seoTitle} | Sealos Blog`
        : docTitle,
    },
    description,
    keywords,
    authors: page
      ? page.data.authors.map((author) => ({ name: blogAuthors[author].name }))
      : [{ name: siteConfig.author }],
    creator: siteConfig.author,
    publisher: siteConfig.author,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: buildCanonicalUrl(blogPath),
      types: {
        'application/rss+xml': BLOG_RSS_ALTERNATE,
      },
    },
    openGraph: {
      url,
      title: docTitle,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: docTitle,
        },
      ],
      siteName: siteName,
      type: page ? 'article' : 'website',
      ...(page && {
        publishedTime: page.data.date,
        modifiedTime: new Date(
          page.data.lastModified || page.data.date,
        ).toISOString(),
        authors: page.data.authors.map((author) => blogAuthors[author].name),
        section: 'Technology',
        tags: page.data.tags || keywords,
      }),
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      site: siteConfig.twitterHandle,
      creator: siteConfig.twitterHandle,
      title: docTitle,
      description,
      images: [
        {
          url: imageUrl,
          alt: docTitle,
        },
      ],
    },
    category: page ? 'Technology' : undefined,
  };
}

export function generateDocsMetadata({
  params,
}: {
  params: { lang: string; slug?: string[] };
}) {
  const page = source.getPage(params.slug, params.lang);
  if (!page) notFound();

  const fullPathTitle = page.slugs
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' > ');

  const docsPath =
    page.slugs.length > 0 ? `/docs/${page.slugs.join('/')}` : '/docs';
  const url = buildSiteUrl(docsPath);
  const imageUrl = OG_IMAGE_URL;

  const isRootPage = !params.slug || params.slug.length === 0;
  const docTitle = isRootPage
    ? 'Sealos Docs'
    : `${fullPathTitle} | Sealos Docs`;

  return {
    metadataBase: new URL(siteConfig.url.base),
    title: {
      absolute: docTitle,
    },
    description: page.data.description,
    keywords: [
      'sealos',
      'documentation',
      'kubernetes',
      'cloud platform',
      'devops',
      'container',
    ],
    authors: [{ name: siteConfig.author }],
    creator: siteConfig.author,
    publisher: siteConfig.author,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: buildCanonicalUrl(docsPath, params.lang),
      types: {
        'application/rss+xml': BLOG_RSS_ALTERNATE,
      },
    },
    openGraph: {
      url,
      title: docTitle,
      description: page.data.description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: docTitle,
        },
      ],
      siteName: siteName,
      type: 'website',
      locale: params.lang === 'zh-cn' ? 'zh_CN' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      site: siteConfig.twitterHandle,
      creator: siteConfig.twitterHandle,
      title: docTitle,
      description: page.data.description,
      images: [
        {
          url: imageUrl,
          alt: docTitle,
        },
      ],
    },
    category: 'Documentation',
  } satisfies Metadata;
}

export function generatePageMetadata(
  options: {
    title?: string;
    description?: string;
    keywords?: string[];
    pathname?: string | null;
    lang?: string;
    author?: string;
    publishedTime?: string;
    modifiedTime?: string;
    section?: string;
    tags?: string[];
    ogType?: string;
    languageAlternates?: false | Record<string, string>;
    /** Site-relative path of a page-specific share image, 1200x630. */
    ogImage?: string;
  } = {},
): Metadata {
  const title = options.title
    ? `${options.title} | ${siteConfig.name}`
    : `${siteConfig.name} | ${siteConfig.tagline}`;
  const description = options.description ?? siteConfig.description;
  const keywords = options.keywords ?? siteConfig.keywords;
  const lang = options.lang || i18n.defaultLanguage;
  const imageUrl = options.ogImage
    ? `${siteConfig.url.base}${options.ogImage}`
    : OG_IMAGE_URL;

  const normalizedPathname = normalizePathname(options.pathname);

  const alternateLanguages =
    options.languageAlternates === false
      ? undefined
      : (options.languageAlternates ??
        (options.pathname
          ? toAlternateLanguages(generateHreflangLinks(normalizedPathname))
          : undefined));

  return {
    title,
    description,
    keywords,
    authors: options.author
      ? [{ name: options.author }]
      : [{ name: siteConfig.author }],
    creator: siteConfig.author,
    publisher: siteConfig.author,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION,
    },
    alternates: {
      canonical: buildCanonicalUrl(normalizedPathname, lang),
      languages: alternateLanguages,
      types: {
        'application/rss+xml': BLOG_RSS_ALTERNATE,
      },
    },
    openGraph: {
      type: 'website',
      url: buildSiteUrl(normalizedPathname),
      siteName: siteName,
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: lang === 'zh-cn' ? 'zh_CN' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [
        {
          url: imageUrl,
          alt: title,
        },
      ],
      creator: siteConfig.twitterHandle,
      site: siteConfig.twitterHandle,
    },
    metadataBase: new URL(siteConfig.url.base),
    category: options.section,
  };
}

/**
 * Generate metadata for product pages with enhanced SEO
 */
export function generateProductMetadata(options: {
  productName: string;
  description: string;
  pathname: string;
  lang?: string;
  features?: string[];
  category?: string;
}): Metadata {
  const lang = options.lang || 'en';
  const isZhCn = lang === 'zh-cn';

  const title = `${options.productName} | ${siteConfig.name}`;
  const keywords = [
    'sealos',
    options.productName.toLowerCase(),
    'cloud platform',
    'kubernetes',
    'container',
    'devops',
    'cloud native',
    ...(options.features || []),
  ];

  const normalizedPathname = normalizePathname(options.pathname);

  // Generate hreflang links
  const alternateLanguages = toAlternateLanguages(
    generateHreflangLinks(normalizedPathname),
  );

  return {
    title,
    description: options.description,
    keywords,
    authors: [{ name: siteConfig.author }],
    creator: siteConfig.author,
    publisher: siteConfig.author,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: buildCanonicalUrl(normalizedPathname, lang),
      languages: alternateLanguages,
      types: {
        'application/rss+xml': BLOG_RSS_ALTERNATE,
      },
    },
    openGraph: {
      type: 'website',
      url: buildSiteUrl(normalizedPathname),
      siteName: siteName,
      title,
      description: options.description,
      images: [
        {
          url: OG_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: `${options.productName} - ${options.description}`,
        },
      ],
      locale: isZhCn ? 'zh_CN' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: options.description,
      images: [
        {
          url: OG_IMAGE_URL,
          alt: `${options.productName} - ${options.description}`,
        },
      ],
      creator: siteConfig.twitterHandle,
      site: siteConfig.twitterHandle,
    },
    metadataBase: new URL(siteConfig.url.base),
    category: options.category || 'Technology',
  };
}

/**
 * Get base URL based on language
 * @param lang - Language code ('en' or 'zh-cn')
 * @returns Base URL for the given language
 */
export function getBaseUrl(lang: string): string {
  return DOMAIN_MAP[lang] || DOMAIN_MAP.en;
}

/**
 * Get full page URL for social sharing and OpenGraph
 * For default locale (en), the language prefix is omitted
 * @param lang - Language code ('en' or 'zh-cn')
 * @param pagePath - Page path relative to root (e.g., '/blog/some-slug' or '/ai-quick-reference/some-slug')
 * @returns Full URL for the page
 */
export function getPageUrl(lang: string, pagePath: string): string {
  const baseUrl = getBaseUrl(lang);
  const langPrefix = getLanguageSlug(lang);
  const normalizedPath = normalizePathname(pagePath);

  if (normalizedPath === ROOT_PATH) {
    return `${baseUrl}/`;
  }

  return `${baseUrl}${langPrefix}${normalizedPath}`;
}

/**
 * Generate hreflang links for international SEO
 * @param currentPath - The current page path (without language prefix)
 * @returns Array of hreflang link objects
 */
export function generateHreflangLinks(
  currentPath: string = '',
): Array<{ hrefLang: string; href: string }> {
  const links: Array<{ hrefLang: string; href: string }> = [];
  const cleanPath = getCleanPath(currentPath);
  const englishPath = cleanPath || ROOT_PATH;

  i18n.languages.forEach((lang) => {
    const href =
      lang === 'zh-cn'
        ? buildZhCnUrl(englishPath)
        : buildUrl(getBaseUrl(lang), englishPath);
    if (!href) return;

    // Add the hreflang link
    links.push({
      hrefLang: lang === 'zh-cn' ? 'zh-CN' : lang,
      href,
    });
  });

  // Add x-default (fallback to English domain)
  const defaultDomain = getBaseUrl('en');
  const defaultHref = buildUrl(defaultDomain, englishPath);

  links.push({
    hrefLang: 'x-default',
    href: defaultHref,
  });

  return links;
}

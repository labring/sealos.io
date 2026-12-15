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

export const ZH_CN_DOCS_PATH_PAIRS: Array<[string, string]> = [
  ['/docs/guides/ai-proxy', '/docs/guides/ai-proxy'],
  ['/docs/guides/cronjob', '/docs/guides/cron-jobs'],
  ['/docs/guides/devbox/entrypoint-sh', '/docs/guides/devbox/entrypoint-sh'],
  ['/docs/guides/devbox', '/docs/guides/devbox'],
  ['/docs/guides/object-storage', '/docs/guides/object-storage'],
  ['/docs', '/docs/index'],
  ['/docs/k8s/QA', '/docs/advanced/k8s/QA'],
  [
    '/docs/k8s/advanced-guide/build-image-using-registry-sync',
    '/docs/advanced/k8s/advanced-topics/build-image-using-registry-sync',
  ],
  [
    '/docs/k8s/advanced-guide/dual-stack-cluster',
    '/docs/advanced/k8s/advanced-topics/dual-stack-cluster',
  ],
  [
    '/docs/k8s/advanced-guide/sealos-run',
    '/docs/advanced/k8s/advanced-topics/sealos-run',
  ],
  [
    '/docs/k8s/advanced-guide/template-function',
    '/docs/advanced/k8s/advanced-topics/template-function',
  ],
  [
    '/docs/k8s/lifecycle-management',
    '/docs/advanced/k8s/cluster-run/lifecycle-management',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-binary',
    '/docs/advanced/k8s/cluster-image/build-image-binary',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-go_template',
    '/docs/advanced/k8s/cluster-image/build-image-go_template',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-helm_charts',
    '/docs/advanced/k8s/cluster-image/build-image-helm_charts',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-image-list',
    '/docs/advanced/k8s/cluster-image/build-image-image-list',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-manifests',
    '/docs/advanced/k8s/cluster-image/build-image-manifests',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-scp_exec',
    '/docs/advanced/k8s/cluster-image/build-image-scp_exec',
  ],
  [
    '/docs/k8s/operations/build-image/build-image-with-kubeadm-run-cluster',
    '/docs/advanced/k8s/cluster-image/build-image-with-kubeadm-run-cluster',
  ],
  [
    '/docs/k8s/operations/build-image/build-multi-arch-image',
    '/docs/advanced/k8s/cluster-image/build-multi-arch-image',
  ],
  [
    '/docs/k8s/operations/build-image/build_run_application_private_registry',
    '/docs/advanced/k8s/cluster-image/build_run_application_private_registry',
  ],
  ['/docs/k8s/operations/build-image', '/docs/advanced/k8s/cluster-image'],
  ['/docs/k8s/operations/registry', '/docs/advanced/k8s/registry'],
  [
    '/docs/k8s/operations/registry/sealos_sync_backup_solution',
    '/docs/advanced/k8s/registry/sealos_sync_backup_solution',
  ],
  [
    '/docs/k8s/operations/registry/using_sealoshub_private_registry',
    '/docs/advanced/k8s/registry/using_sealoshub_private_registry',
  ],
  [
    '/docs/k8s/operations/run-cluster/config-customize-app_images-config-rootfs_mage',
    '/docs/advanced/k8s/cluster-run/config-customize-app_images-config-rootfs_mage',
  ],
  [
    '/docs/k8s/operations/run-cluster/gen-apply-cluster',
    '/docs/advanced/k8s/cluster-run/gen-apply-cluster',
  ],
  ['/docs/k8s/operations/run-cluster', '/docs/advanced/k8s/cluster-run'],
  [
    '/docs/k8s/operations/run-cluster/template-apply-cluster',
    '/docs/advanced/k8s/cluster-run/template-apply-cluster',
  ],
  [
    '/docs/k8s/operations/run-cluster/upgrade-cluster',
    '/docs/advanced/k8s/cluster-run/upgrade-cluster',
  ],
  [
    '/docs/k8s/quick-start/build-ingress-cluster-image',
    '/docs/advanced/k8s/getting-started/build-ingress-cluster-image',
  ],
  [
    '/docs/k8s/quick-start/deploy-kubernetes',
    '/docs/advanced/k8s/getting-started/deploy-kubernetes',
  ],
  [
    '/docs/k8s/quick-start/install-cli',
    '/docs/advanced/k8s/getting-started/install-cli',
  ],
  [
    '/docs/k8s/reference/sealctl/cert',
    '/docs/advanced/k8s/command-reference/sealctl/cert',
  ],
  [
    '/docs/k8s/reference/sealctl/cri',
    '/docs/advanced/k8s/command-reference/sealctl/cri',
  ],
  [
    '/docs/k8s/reference/sealctl/hostname',
    '/docs/advanced/k8s/command-reference/sealctl/hostname',
  ],
  [
    '/docs/k8s/reference/sealctl/hosts',
    '/docs/advanced/k8s/command-reference/sealctl/hosts',
  ],
  [
    '/docs/k8s/reference/sealctl',
    '/docs/advanced/k8s/command-reference/sealctl',
  ],
  [
    '/docs/k8s/reference/sealctl/ipvs',
    '/docs/advanced/k8s/command-reference/sealctl/ipvs',
  ],
  [
    '/docs/k8s/reference/sealctl/registry',
    '/docs/advanced/k8s/command-reference/sealctl/registry',
  ],
  [
    '/docs/k8s/reference/sealctl/static-pod',
    '/docs/advanced/k8s/command-reference/sealctl/static-pod',
  ],
  [
    '/docs/k8s/reference/sealctl/tar-and-untar',
    '/docs/advanced/k8s/command-reference/sealctl/tar-and-untar',
  ],
  [
    '/docs/k8s/reference/sealctl/token',
    '/docs/advanced/k8s/command-reference/sealctl/token',
  ],
  [
    '/docs/k8s/reference/sealos/app-cluster-image',
    '/docs/advanced/k8s/command-reference/sealos-cli/app-cluster-image',
  ],
  [
    '/docs/k8s/reference/sealos/commands/add',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/add',
  ],
  [
    '/docs/k8s/reference/sealos/commands/apply',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/apply',
  ],
  [
    '/docs/k8s/reference/sealos/commands/build',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/build',
  ],
  [
    '/docs/k8s/reference/sealos/commands/cert',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/cert',
  ],
  [
    '/docs/k8s/reference/sealos/commands/create',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/create',
  ],
  [
    '/docs/k8s/reference/sealos/commands/delete',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/delete',
  ],
  [
    '/docs/k8s/reference/sealos/commands/env',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/env',
  ],
  [
    '/docs/k8s/reference/sealos/commands/exec',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/exec',
  ],
  [
    '/docs/k8s/reference/sealos/commands/gen',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/gen',
  ],
  [
    '/docs/k8s/reference/sealos/commands/images',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/images',
  ],
  [
    '/docs/k8s/reference/sealos/commands',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands',
  ],
  [
    '/docs/k8s/reference/sealos/commands/inspect',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/inspect',
  ],
  [
    '/docs/k8s/reference/sealos/commands/load',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/load',
  ],
  [
    '/docs/k8s/reference/sealos/commands/login',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/login',
  ],
  [
    '/docs/k8s/reference/sealos/commands/logout',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/logout',
  ],
  [
    '/docs/k8s/reference/sealos/commands/manifest',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/manifest',
  ],
  [
    '/docs/k8s/reference/sealos/commands/merge',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/merge',
  ],
  [
    '/docs/k8s/reference/sealos/commands/pull',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/pull',
  ],
  [
    '/docs/k8s/reference/sealos/commands/push',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/push',
  ],
  [
    '/docs/k8s/reference/sealos/commands/registry',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/registry',
  ],
  [
    '/docs/k8s/reference/sealos/commands/reset',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/reset',
  ],
  [
    '/docs/k8s/reference/sealos/commands/rmi',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/rmi',
  ],
  [
    '/docs/k8s/reference/sealos/commands/run',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/run',
  ],
  [
    '/docs/k8s/reference/sealos/commands/save',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/save',
  ],
  [
    '/docs/k8s/reference/sealos/commands/scp',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/scp',
  ],
  [
    '/docs/k8s/reference/sealos/commands/tag',
    '/docs/advanced/k8s/command-reference/sealos-cli/commands/tag',
  ],
  [
    '/docs/k8s/reference/sealos',
    '/docs/advanced/k8s/command-reference/sealos-cli',
  ],
  [
    '/docs/k8s/reference/sealos/kubernetes-cluster-image',
    '/docs/advanced/k8s/command-reference/sealos-cli/kubernetes-cluster-image',
  ],
  ['/docs/self-hosting/faq', '/docs/advanced/self-hosting/faq'],
  ['/docs/self-hosting/install-v1', '/docs/advanced/self-hosting/install-v1'],
  ['/docs/self-hosting/install', '/docs/advanced/self-hosting/install'],
  [
    '/docs/system-design/billing-system',
    '/docs/advanced/system-design/billing-system',
  ],
  [
    '/docs/system-design/devbox-architecture',
    '/docs/advanced/system-design/devbox-architecture',
  ],
  [
    '/docs/system-design/monitor-system',
    '/docs/advanced/system-design/monitor-system',
  ],
  [
    '/docs/system-design/system-application',
    '/docs/advanced/system-design/system-application',
  ],
  [
    '/docs/system-design/system-architecture',
    '/docs/advanced/system-design/system-architecture',
  ],
  [
    '/docs/system-design/user-system',
    '/docs/advanced/system-design/user-system',
  ],
];

export const ZH_CN_APP_STORE_SLUGS = new Set([
  '7daystodie',
  'ace-step',
  'affine',
  'agora',
  'airbyte',
  'anki-sync-server',
  'anything-llm',
  'apitable',
  'appflowy',
  'appsmith',
  'appwrite',
  'astrbot',
  'artalk',
  'authentik',
  'bentopdf',
  'billionmail',
  'budibase',
  'bunkerweb',
  'bytebase',
  'calcom',
  'cap',
  'casdoor',
  'changedetection',
  'chatany',
  'chatbot-ui',
  'chatgpt-next-web',
  'chatgpt-on-wechat',
  'chatnio',
  'chatwoot',
  'chrome',
  'clouisle',
  'cobalt',
  'code-server',
  'coze-studio',
  'crawl4ai',
  'cronicle',
  'deepseek-harness',
  'dbgate',
  'deeplx',
  'derper',
  'dify',
  'directus',
  'docker-stacks',
  'docuseal',
  'dolibarr',
  'drawdb',
  'drizzle-studio',
  'eaglercraft-server',
  'edgequake',
  'elasticsearch',
  'emqx',
  'erpnext',
  'ever-gauzy',
  'evolution-api',
  'excalidraw',
  'fastgpt',
  'featbit-standard',
  'filecodebox',
  'fireboom',
  'firecrawl',
  'firefox',
  'flarum',
  'flowise',
  'formbricks',
  'freellmapi',
  'frp',
  'full-stack-fastapi',
  'fxserver',
  'ghost',
  'gitea',
  'glance',
  'glitchtip',
  'glpi',
  'grafana',
  'grafana-otel',
  'happy-server',
  'harbor',
  'hasura',
  'headscale',
  'hermes-agent',
  'heyform',
  'illa-builder',
  'immich',
  'influxdb',
  'inpaint-web',
  'insforge',
  'it-tools',
  'jellyfin',
  'joplin',
  'jsoncrack',
  'kanboard',
  'kaneo',
  'keycloak',
  'keystone',
  'kitten-tts',
  'kuvasz',
  'langflow',
  'langfuse',
  'librechat',
  'libredb-studio',
  'listmonk',
  'litellm',
  'llmgateway',
  'lobehub',
  'localstack',
  'logto',
  'loki',
  'mage-ai',
  'maibot',
  'markitdown',
  'mastodon',
  'matomo',
  'mautic',
  'mazanoke',
  'meilisearch',
  'memos',
  'metabase',
  'mindsdb',
  'minecraft',
  'minio',
  'mlflow',
  'moneyprinterturbo',
  'mongo-express',
  'n8n',
  'nacos',
  'nakama',
  'nanobot',
  'netbird',
  'new-api',
  'nexus',
  'nocodb',
  'node-red',
  'nofx',
  'notifuse',
  'odoo',
  'odysseus',
  'ollama',
  'open-design',
  'open-webui',
  'openagents',
  'opencart',
  'openclaw',
  'openhands',
  'openlist',
  'openobserve',
  'openviking',
  'outline',
  'overleaf',
  'palacms',
  'pangolin',
  'paperclip',
  'paperless-ngx',
  'payload',
  'pdf2zh',
  'penpot',
  'perplexica',
  'pgadmin4',
  'photoprism',
  'phpmyadmin',
  'plane',
  'planka',
  'plausible',
  'pocket-id',
  'pocketbase',
  'posthog',
  'postiz',
  'postgrest',
  'presenton',
  'prestashop',
  'privatebin',
  'project-zomboid',
  'pterodactyl',
  'qinglong',
  'quay',
  'ragflow',
  'rclone',
  'reactive-resume',
  'readeck',
  'redisinsight',
  'refly',
  'registry',
  'rocketchat',
  'rocketchat-micro',
  'rsshub',
  'ruiqi-waf',
  'rustdesk',
  'rustfs',
  'rybbit',
  's-pdf',
  'samarium',
  'signoz',
  'sillytavern',
  'skardi',
  'stalwart',
  'steel-browser',
  'strapi',
  'sub2api',
  'supabase',
  'superset',
  'surveyking',
  'syncthing',
  'tailchat',
  'teable',
  'tentix',
  'tianji',
  'tmodloader',
  'tolgee',
  'tooljet',
  'tradingagents',
  'trendradar',
  'tududi',
  'twenty',
  'typebot',
  'typesense',
  'typo3',
  'umami',
  'uptime-kuma',
  'valheim',
  'vaultwarden',
  'vllm',
  'waha',
  'woocommerce',
  'wordpress',
  'wrenai',
  'yourls',
  'zitadel',
  'zot',
]);

const ZH_CN_BLOG_SLUGS = new Set(['what-is-sealos']);

const ZH_CN_DOCS_PATH_BY_ENGLISH_PATH = new Map(ZH_CN_DOCS_PATH_PAIRS);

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
  const englishPath = cleanPath === '/docs/index' ? '/docs' : cleanPath;

  if (cleanPath === '/products/databases') return '/products/database';
  if (cleanPath === '/products/devbox' || cleanPath === '/products/app-store') {
    return cleanPath;
  }
  if (cleanPath.startsWith('/products/app-store/')) {
    const slug = cleanPath.slice('/products/app-store/'.length);
    return ZH_CN_APP_STORE_SLUGS.has(slug) ? cleanPath : null;
  }

  if (cleanPath === '/blog') return cleanPath;
  if (cleanPath.startsWith('/blog/')) {
    const slugs = cleanPath.slice('/blog/'.length).split('/');
    return slugs.length === 1 && ZH_CN_BLOG_SLUGS.has(slugs[0])
      ? blog.getPage(slugs, 'zh-cn')
        ? cleanPath
        : null
      : null;
  }

  const chinesePath = ZH_CN_DOCS_PATH_BY_ENGLISH_PATH.get(englishPath);
  if (!chinesePath) return null;
  const slugs =
    englishPath === '/docs'
      ? []
      : englishPath.slice('/docs/'.length).split('/');
  if (!source.getPage(slugs, 'en')) {
    return null;
  }
  return chinesePath === '/docs/index' ? '/docs' : chinesePath;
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

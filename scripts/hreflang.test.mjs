import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function collectDocsSources() {
  const docsRoot = path.resolve('content/docs');
  const sources = new Map();
  const walk = (directory) => {
    for (const entry of readdirSync(directory, {
      withFileTypes: true,
    })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(absolutePath);
        continue;
      }
      const localeMatch = entry.name.match(/\.(en|zh-cn)\.mdx?$/);
      if (!localeMatch) continue;
      const locale = localeMatch[1];
      const relativePath = path.relative(docsRoot, absolutePath);
      const slugs = relativePath
        .replace(/\.mdx?$/, '')
        .slice(0, -(locale.length + 1))
        .split('/')
        .filter((segment) => segment && segment !== 'index');
      const key = `${locale}:${slugs.join('/')}`;
      sources.set(key, { slugs });
    }
  };
  walk(docsRoot);
  return sources;
}

function loadMetadata({ chineseBlogPosts = [] } = {}) {
  const filename = fileURLToPath(
    new URL('../lib/utils/metadata.ts', import.meta.url),
  );
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  const docsSources = collectDocsSources();
  const chineseBlogSet = new Set(chineseBlogPosts);
  compileFunction(compiled, ['exports', 'require'], { filename })(
    exports,
    (id) => {
      if (id === '@/config/site') {
        return {
          siteConfig: { name: 'Sealos', url: { base: 'https://sealos.io' } },
          blogAuthors: {},
        };
      }
      if (id === '@/lib/source') {
        return {
          source: {
            getPage: (slugs, lang) =>
              docsSources.get(`${lang}:${slugs.join('/')}`) ?? null,
          },
          blog: {
            getPage: (slugs, lang) =>
              lang === 'zh-cn' && chineseBlogSet.has(slugs.join('/'))
                ? { slugs }
                : null,
          },
        };
      }
      if (id === '@/lib/i18n') {
        return {
          i18n: { defaultLanguage: 'en', languages: ['en', 'zh-cn'] },
          getLanguageSlug: (lang) => (lang === 'en' ? '' : `/${lang}`),
        };
      }
      if (id === '@/lib/utils/blog-utils') return {};
      if (id === '@/lib/utils/tutorial-metadata') return {};
      if (id === 'next/navigation')
        return { notFound: () => assert.fail('Unexpected 404') };
      return require(id);
    },
  );
  return exports;
}

test('cross-site hreflang uses canonical Chinese URLs without redirects', () => {
  const { generateHreflangLinks } = loadMetadata({
    chineseBlogPosts: ['what-is-sealos'],
  });
  const cases = [
    ['/', 'https://sealos.cn/'],
    ['/products/devbox', 'https://sealos.cn/products/devbox'],
    ['/products/databases/', 'https://sealos.cn/products/database'],
    ['/zh-cn/products/databases/', 'https://sealos.cn/products/database'],
    [
      '/products/app-store/affine',
      'https://sealos.cn/products/app-store/affine',
    ],
    ['/blog', 'https://sealos.cn/blog'],
    ['/blog/what-is-sealos', 'https://sealos.cn/blog/what-is-sealos'],
    ['/docs/k8s/QA', 'https://sealos.cn/docs/advanced/k8s/QA'],
  ];
  for (const [pathname, expected] of cases) {
    const links = generateHreflangLinks(pathname);
    assert.equal(
      links.find((link) => link.hrefLang === 'zh-CN')?.href,
      expected,
    );
    const englishPath = pathname
      .replace(/^\/zh-cn(?=\/|$)/, '')
      .replace(/\/+$/, '');
    assert.equal(
      links.find((link) => link.hrefLang === 'en')?.href,
      `https://sealos.io${englishPath}/`,
    );
  }
});

test('pages without a Chinese counterpart do not advertise a Chinese 404', () => {
  const { generateHreflangLinks } = loadMetadata();
  for (const pathname of [
    '/comparison/aws-vs-gcp',
    '/sealos-skills/codex',
    '/tutorials/react/deploy',
    '/ai-quick-reference',
    '/railway-alternative',
    '/blog/kubernetes-vs-docker',
    '/blog/what-is-docker',
    '/blog/what-is-kubernetes',
    '/blog/what-is-rustfs',
    '/blog/how-to-deploy-affine-open-source-notion-alternative',
    '/products/app-store/fastgpt-pro',
    '/docs/guides/app-deploy/create-app',
    '/docs/advanced/architecture',
    '/docs/quick-start',
    '/docs/guides/devbox/develop',
    '/docs/k8s/advanced-guide/image-build-standardized',
  ]) {
    const links = generateHreflangLinks(pathname);
    assert.equal(
      links.some((link) => link.hrefLang === 'zh-CN'),
      false,
      pathname,
    );
    assert.equal(links.length, 2, pathname);
    assert.equal(links[0].href, `https://sealos.io${pathname}/`);
    assert.equal(links[1].href, `https://sealos.io${pathname}/`);
  }
});

test('translated overseas blog files do not create unavailable Chinese alternates', () => {
  const slugs = [
    'what-is-sealos',
    'what-is-kubernetes',
    'what-is-rustfs',
    'what-is-docker',
    'what-is-redis',
    'what-is-yaml',
    'what-is-vibe-coding',
    'how-to-deploy-affine-open-source-notion-alternative',
    'how-to-deploy-and-configure-flarum-using-docker',
    'how-to-deploy-and-configure-meilisearch-using-docker',
    'ai-devbox-build-waf-guide',
    'local-to-cloud-development-migration-sealos-devbox',
    'sealos-devbox-commit-performance-optimization',
    'sealos-envoy-vs-nginx-2000-tenants',
    'sealos-higress-ingress-performance-optimization-minute-to-second',
  ];
  const { generateHreflangLinks } = loadMetadata({
    chineseBlogPosts: slugs,
  });
  for (const slug of slugs) {
    const links = generateHreflangLinks(`/blog/${slug}`);
    assert.equal(
      links.some((link) => link.hrefLang === 'zh-CN'),
      slug === 'what-is-sealos',
      slug,
    );
  }
});

test('App Store alternates are limited to audited Chinese template routes', () => {
  const { ZH_CN_APP_STORE_SLUGS, generateHreflangLinks } = loadMetadata();
  assert.equal(ZH_CN_APP_STORE_SLUGS.size, 227);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('fastgpt-pro'), false);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('affine'), true);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('astrbot'), true);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('deepseek-harness'), true);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('maibot'), true);
  assert.equal(ZH_CN_APP_STORE_SLUGS.has('postgrest'), true);
  for (const slug of ZH_CN_APP_STORE_SLUGS) {
    assert.equal(
      generateHreflangLinks(`/products/app-store/${slug}`).find(
        (link) => link.hrefLang === 'zh-CN',
      )?.href,
      `https://sealos.cn/products/app-store/${slug}`,
      slug,
    );
  }
  for (const slug of ['fastgpt-pro', 'not-a-real-template']) {
    assert.equal(
      generateHreflangLinks(`/products/app-store/${slug}`).some(
        (link) => link.hrefLang === 'zh-CN',
      ),
      false,
      slug,
    );
  }
});

test('docs emit Chinese alternates only for the audited cross-site pairs', () => {
  const { ZH_CN_DOCS_PATH_PAIRS, generateHreflangLinks } = loadMetadata();

  assert.equal(ZH_CN_DOCS_PATH_PAIRS.length, 81);
  assert.equal(
    new Set(ZH_CN_DOCS_PATH_PAIRS.map(([, chinesePath]) => chinesePath)).size,
    81,
  );
  for (const [englishPath, chinesePath] of ZH_CN_DOCS_PATH_PAIRS) {
    const expectedChinesePath =
      chinesePath === '/docs/index' ? '/docs' : chinesePath;
    const links = generateHreflangLinks(englishPath);
    assert.equal(
      links.find((link) => link.hrefLang === 'zh-CN')?.href,
      `https://sealos.cn${expectedChinesePath}`,
      englishPath,
    );
  }
  assert.equal(
    generateHreflangLinks('/docs').find((link) => link.hrefLang === 'zh-CN')
      ?.href,
    'https://sealos.cn/docs',
  );
});

test('restructured docs validate real English sources and map to canonical Chinese URLs', () => {
  const { generateHreflangLinks, generatePageMetadata } = loadMetadata();
  const cases = [
    [
      '/docs/self-hosting/install',
      'https://sealos.cn/docs/advanced/self-hosting/install',
    ],
    [
      '/docs/k8s/quick-start/install-cli',
      'https://sealos.cn/docs/advanced/k8s/getting-started/install-cli',
    ],
    [
      '/docs/system-design/system-architecture',
      'https://sealos.cn/docs/advanced/system-design/system-architecture',
    ],
  ];
  for (const [englishPath, chineseUrl] of cases) {
    const links = generateHreflangLinks(englishPath);
    assert.equal(
      links.find((link) => link.hrefLang === 'zh-CN')?.href,
      chineseUrl,
    );
    assert.equal(
      generatePageMetadata({ pathname: englishPath, lang: 'zh-cn' }).alternates
        .canonical,
      chineseUrl,
    );
  }
});

test('every audited docs pair has English and Chinese MDX sources', () => {
  const { ZH_CN_DOCS_PATH_PAIRS } = loadMetadata();
  const docsRoot = path.resolve('content/docs');
  for (const [englishPath, chinesePath] of ZH_CN_DOCS_PATH_PAIRS) {
    for (const [route, locale] of [
      [englishPath, 'en'],
      [englishPath, 'zh-cn'],
    ]) {
      const relativePath =
        route === '/docs' ? 'index' : route.slice('/docs/'.length);
      const candidates = [
        `${relativePath}.${locale}.mdx`,
        `${relativePath}/index.${locale}.mdx`,
      ];
      assert.ok(
        candidates.some((candidate) => {
          try {
            readFileSync(path.join(docsRoot, candidate));
            return true;
          } catch {
            return false;
          }
        }),
        `${route} is missing ${locale} MDX`,
      );
    }
  }
});

test('Chinese canonicals keep the root slash and omit non-root trailing slashes', () => {
  const { generatePageMetadata } = loadMetadata();
  assert.equal(
    generatePageMetadata({ pathname: '/products/databases', lang: 'zh-cn' })
      .alternates.canonical,
    'https://sealos.cn/products/database',
  );
  assert.equal(
    generatePageMetadata({
      pathname: '/docs/self-hosting/install',
      lang: 'zh-cn',
    }).alternates.canonical,
    'https://sealos.cn/docs/advanced/self-hosting/install',
  );
  assert.equal(
    generatePageMetadata({ pathname: '/comparison', lang: 'zh-cn' }).alternates
      .canonical,
    'https://sealos.io/comparison/',
  );
  assert.equal(
    generatePageMetadata({ pathname: '/', lang: 'zh-cn' }).alternates.canonical,
    'https://sealos.cn/',
  );
  assert.equal(
    generatePageMetadata({ pathname: '/products/databases', lang: 'en' })
      .alternates.canonical,
    'https://sealos.io/products/databases/',
  );
});

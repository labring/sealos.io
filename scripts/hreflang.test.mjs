import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadMetadata({ chineseDocs = [], chineseBlogPosts = [] } = {}) {
  const filename = fileURLToPath(
    new URL('../lib/utils/metadata.ts', import.meta.url),
  );
  const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  const chineseDocsSet = new Set(chineseDocs);
  const chineseBlogSet = new Set(chineseBlogPosts);
  const hasChineseDoc = (slugs, lang) =>
    lang === 'zh-cn' && chineseDocsSet.has(slugs.join('/'));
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
            getPage: (slugs, lang) => {
              return hasChineseDoc(slugs, lang) ? { slugs } : null;
            },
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
    chineseDocs: ['advanced/k8s/QA'],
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

test('docs emit Chinese alternates only for the audited cross-site pairs', () => {
  const metadata = loadMetadata();
  const { ZH_CN_DOCS_PATH_PAIRS } = metadata;
  const { generateHreflangLinks } = loadMetadata({
    chineseDocs: ZH_CN_DOCS_PATH_PAIRS.map(([, chinesePath]) =>
      chinesePath === '/docs/index' ? '' : chinesePath.slice('/docs/'.length),
    ),
  });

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
  const { generatePageMetadata } = loadMetadata({
    chineseDocs: ['advanced/self-hosting/install'],
  });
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

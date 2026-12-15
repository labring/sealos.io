import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    chineseDocs: ['k8s/QA'],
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

test('Chinese canonicals keep the root slash and omit non-root trailing slashes', () => {
  const { generatePageMetadata } = loadMetadata({
    chineseDocs: ['self-hosting/install'],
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

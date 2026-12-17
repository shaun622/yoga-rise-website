import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { articles } from '../content/articles.js';

const escape = (text) => String(text).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const articleUrl = (article) => `/blog/${article.slug}/`;

function publishedArticles() {
  const slugs = new Set();
  for (const article of articles) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || slugs.has(article.slug)) {
      throw new Error(`Invalid or duplicate article slug: ${article.slug}`);
    }
    slugs.add(article.slug);
    if (!['draft', 'published'].includes(article.status) || !article.title || !article.excerpt || !article.body) {
      throw new Error(`Incomplete article: ${article.slug}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(article.date) || Number.isNaN(Date.parse(article.date))) {
      throw new Error(`Invalid article date: ${article.slug}`);
    }
    if (article.cta?.href && !/^\/(?!\/)/.test(article.cta.href)) {
      throw new Error(`Article CTA must use a site-relative URL: ${article.slug}`);
    }
    if (![article.imageSrc, article.imageSrcSmall].every((src) => /^\/assets\/[a-z0-9-]+\.webp$/.test(src))
      || !Number.isInteger(article.imageWidth) || article.imageWidth <= 0
      || !Number.isInteger(article.imageHeight) || article.imageHeight <= 0 || !article.imageAlt) {
      throw new Error(`Missing or invalid article image: ${article.slug}`);
    }
  }
  return articles.filter((article) => article.status === 'published')
    .sort((a, b) => b.date.localeCompare(a.date));
}

function articleImage(article, hero = false) {
  const sizes = hero
    ? '(max-width: 640px) calc(100vw - 3rem), (max-width: 980px) 86vw, 784px'
    : '(max-width: 640px) calc(100vw - 3rem), (max-width: 980px) 43vw, 30vw';
  return `<img class="${hero ? 'article-feature-image' : 'article-image'}" src="${escape(article.imageSrc)}" srcset="${escape(article.imageSrcSmall)} 768w, ${escape(article.imageSrc)} 1536w" sizes="${sizes}" width="${article.imageWidth}" height="${article.imageHeight}" alt="${escape(article.imageAlt)}" loading="${hero ? 'eager' : 'lazy'}" decoding="async" />`;
}

function cards(posts) {
  return posts.map((article) => `<article class="article-card">
    <h3><a href="${articleUrl(article)}">${escape(article.title)}</a></h3>
    ${articleImage(article)}
    <p>${escape(article.excerpt)}</p>
    <a class="button button-small button-dark" href="${articleUrl(article)}" aria-label="Read ${escape(article.title)}">Read more</a>
  </article>`).join('\n');
}

function renderBody(article) {
  const byline = article.byline ? `<p class="article-byline"><em>${escape(article.byline)}</em></p>` : '';
  const cta = article.cta?.href
    ? `<a class="button button-dark" href="${escape(article.cta.href)}">${escape(article.cta.label)} <span aria-hidden="true">→</span></a>`
    : `<p class="article-cta-pending">${escape(article.cta.label)}<small>Link coming soon</small></p>`;
  return `<article class="article-detail">
    <header class="article-heading"><p class="article-eyebrow">YogaRise insights</p><h1>${escape(article.title)}</h1>${byline}<p>${escape(article.excerpt)}</p></header>
    ${articleImage(article, true)}
    <div class="article-body">${article.body}<aside class="article-cta">${cta}</aside>${article.afterCta ?? ''}<a class="article-back" href="/blog/">← Back to articles</a></div>
  </article>`;
}

function page(template, article, posts) {
  const title = article?.seoTitle ?? (article ? `${article.title} | YogaRise` : 'Insights | YogaRise');
  const description = article?.metaDescription ?? article?.excerpt ?? 'Practical insights for building a sustainable yoga career.';
  const body = article ? renderBody(article)
    : `<header class="article-heading"><p class="article-eyebrow">YogaRise insights</p><h1>Ideas for your next step.</h1></header><div class="blog-list article-grid">${cards(posts)}</div>`;
  return template.replace(/<title>.*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace('content="__ARTICLE_DESCRIPTION__"', `content="${escape(description)}"`)
    .replace('<!-- article-content -->', body);
}

export function articlesPlugin() {
  let root;
  return {
    name: 'yogarise-articles',
    enforce: 'post',
    configResolved(config) { root = config.root; },
    transformIndexHtml(html, context) {
      if (context.path === '/' || context.path === '/index.html') {
        return html.replace(/<!-- latest-articles:start -->[\s\S]*?<!-- latest-articles:end -->/,
          `<!-- latest-articles:start -->\n${cards(publishedArticles().slice(0, 3))}\n<!-- latest-articles:end -->`);
      }
      return html;
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        if (!pathname.startsWith('/blog/') && pathname !== '/blog') return next();
        const posts = publishedArticles();
        const article = posts.find((post) => pathname.replace(/\/$/, '') === articleUrl(post).replace(/\/$/, ''));
        if (!article && !['/blog', '/blog/', '/blog/index.html'].includes(pathname)) {
          res.statusCode = 404;
          return res.end('Article not found');
        }
        try {
          const template = readFileSync(resolve(root, 'blog/index.html'), 'utf8');
          const html = await server.transformIndexHtml('/blog/index.html', page(template, article, posts));
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const template = bundle['blog/index.html'];
        if (!template || template.type !== 'asset') throw new Error('Missing blog template output');
        const original = String(template.source);
        const posts = publishedArticles();
        template.source = page(original, null, posts);
        for (const article of posts) {
          this.emitFile({ type: 'asset', fileName: `blog/${article.slug}/index.html`, source: page(original, article, posts) });
        }
      },
    },
  };
}

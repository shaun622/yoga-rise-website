import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { activeContentPages } from '../content/page-release.js';
import { articles, defaultAuthor, surveyReportCard } from '../content/articles.js';
import { events, eventPath } from '../content/events.js';
import { renderEventPage, renderEventsIndex } from '../src/event-pages.js';
import { contentPagesPlugin } from '../build/content-pages-plugin.js';
import { articlesPlugin } from '../build/articles-plugin.js';
import { launchPlugin } from '../build/launch-plugin.js';
import { applySeoMetadata, pagePath, siteOrigin } from '../build/seo.js';

const read = (path) => readFileSync(path, 'utf8');
const headOf = (html) => html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)[0];
function meta(html, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = [...headOf(html).matchAll(new RegExp(`<meta\\s+(?:property|name)="${escaped}"\\s+content="([^"]*)"`, 'g'))];
  assert.equal(matches.length, 1, `Exactly one ${key}`);
  return matches[0][1];
}
const protectedPages = new Set([
  'events/thank-you/index.html',
  '404.html', 'yoga-teacher-industry-survey/index.html',
  'yoga-teacher-industry-survey/thank-you/index.html',
  'yoga-teacher-income-calculator/index.html', 'yogarise-marketing-health-check/index.html',
]);
const sources = [...new Set(['index.html', 'blog/index.html', 'yoga-teacher-income-calculator/index.html',
  'yoga-teacher-industry-survey/index.html', 'yoga-teacher-industry-survey/thank-you/index.html',
  ...activeContentPages().map((page) => page.source)])];

function renderedSite() {
  const plugins = [contentPagesPlugin(), articlesPlugin(), launchPlugin()];
  for (const plugin of plugins) plugin.configResolved({ root: resolve('.') });
  const bundle = Object.fromEntries(sources.map((fileName) => {
    let html = read(fileName);
    for (const plugin of plugins) {
      if (plugin.transformIndexHtml) html = plugin.transformIndexHtml(html, { filename: resolve(fileName), path: `/${fileName}` });
    }
    return [fileName, { type: 'asset', source: html }];
  }));
  const context = { emitFile: (asset) => { bundle[asset.fileName] = asset; } };
  for (const plugin of plugins) plugin.generateBundle?.handler.call(context, {}, bundle);
  return bundle;
}
const bundle = renderedSite();
const pages = Object.entries(bundle).filter(([name]) => name.endsWith('.html'));
const publishedArticles = articles.filter(entry => entry.status === 'published')
  .sort((a, b) => b.date.localeCompare(a.date));

test('survey report offers its reader and the original PDF as separate actions', () => {
  const path = 'yoga-teacher-industry-survey/report/';
  const report = bundle[path + 'index.html'].source;
  const pdf = '/assets/yogarise-2026-industry-survey-report.pdf';
  assert.equal(report.split(`href="${pdf}" data-read-report`).length - 1, 3, 'Hero, feature and cover fall back to the PDF');
  assert.equal(report.split(`href="${pdf}" download`).length - 1, 2);
  assert.ok(bundle['resources/index.html'].source.includes(`href="/${path}#reader"`));
  const reader = read('src/survey-reader.html');
  const pageCount = reader.match(/<section>/g).length;
  assert.equal(pageCount, 10);
  for (let number = 1; number <= pageCount; number++) {
    const image = readFileSync(`public/assets/survey-2026/${number}.webp`);
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
  assert.equal(readFileSync('public' + pdf).toString('ascii', 0, 5), '%PDF-');
});

test('survey thank-you shows the Sydney postponement and the free online event', () => {
  const html = bundle['yoga-teacher-industry-survey/thank-you/index.html'].source;
  assert.match(html, /<h1>Thank you for sharing your voice\.<\/h1>/);
  assert.match(html, /Your contribution helps shape a more connected yoga industry\./);
  assert.match(html, /The Yoga Industry Connect/);
  assert.doesNotMatch(html, /2026-12-06|Sunday 6 December|The Dale Loft|\$15 off|\$20|<code>SURVEY<\/code>/);
  assert.match(html, /Thank you for helping us shape the future of Australia's yoga industry\./);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(html, /<form\b|Keep me posted|Sydney Central|Venue to be announced/);

  const offers = [...html.matchAll(/<article class="survey-offer"[\s\S]*?<\/article>/g)].map(([offer]) => offer);
  assert.equal(offers.length, 2);
  for (const [index, edition, label] of [[0, 'Sydney', 'View Sydney Event'], [1, 'Online', 'Watch the Replay']]) {
    const event = events.find(item => item.edition === edition);
    const offer = offers[index];
    if (event.postponed) {
      assert.ok(offer.includes(event.dateLabel));
      assert.doesNotMatch(offer, /datetime=|\$\d+/);
    } else {
      assert.match(offer, /Free replay/);
      assert.doesNotMatch(offer, /\$\d+|\boff\b/);
      assert.ok(offer.includes(`datetime="${event.date}"`));
    }
    assert.ok(offer.includes(`href="${eventPath(event)}${event.replay ? '#replay' : ''}">${label}`));
    assert.ok(bundle[`${eventPath(event).slice(1)}index.html`], 'Offer destination is published');
  }
  assert.doesNotMatch(offers[1], /Live via Zoom|Free event/);
  assert.doesNotMatch(read('src/survey-thank-you.js'), /subscribeToMailerLite|addEventListener/);
  assert.match(read('yoga-teacher-industry-survey/index.html'), /https:\/\/form\.jotform\.com\/jsform\/262418532735459/);
});

test('the December online event is in Past events and offers its replay without registration', () => {
  const online = events.find(event => event.edition === 'Online');
  const sydney = events.find(event => event.edition === 'Sydney');
  assert.equal(online.price, 0);
  const onlineHtml = bundle[`events/${online.slug}/index.html`].source;
  assert.match(onlineHtml, /youtube-nocookie\.com\/embed\/jsyALxtRBmA/);
  assert.doesNotMatch(onlineHtml, /Register for free|Registration required|id="tickets"|data-checkout=/);
  assert.equal((onlineHtml.match(/data-replay-start=/g) ?? []).length, 7);
  assert.match(onlineHtml, /href="https:\/\/youtu.be\/jsyALxtRBmA\?t=1630" data-replay-start="1630"/);
  const buttons = [...onlineHtml.matchAll(/<a\b[^>]*class="[^"]*event-ticket-button[^>]*>([\s\S]*?)<\/a>/g)];
  assert.ok(buttons.length > 0);
  for (const [, label] of buttons) assert.match(label, /Watch replay/);
  assert.doesNotMatch(onlineHtml, /\$25|\$0|\$-\d/);
  const sydneyHtml = bundle[`events/${sydney.slug}/index.html`].source;
  assert.match(sydneyHtml, /<br \/>Free replay<\/p>/);
  const index = bundle['events/index.html'].source;
  const replayLink = `${eventPath(online)}#replay`;
  const [upcoming, past] = index.split('id="past-events"');
  assert.ok(!upcoming.includes(replayLink));
  assert.ok(past.includes(replayLink));
});

test('both homepage explore buttons lead to Events', () => {
  const html = bundle['index.html'].source;
  const links = [...html.matchAll(/<a\b[^>]*href="\/events\/"[^>]*>Explore events<\/a>/g)];
  assert.equal(links.length, 2);
  assert.doesNotMatch(html, /Explore the Expo/i);
});

test('every catalogue event has a linked static detail page and the shared menu leads to Events', () => {
  const index = bundle['events/index.html'].source;
  for (const event of events) {
    const path = eventPath(event);
    assert.ok(index.includes(`href="${path}${event.replay ? '#replay' : ''}"`), `Missing listing link: ${path}`);
    const html = bundle[`${path.slice(1)}index.html`]?.source;
    assert.ok(html, `Missing static route: ${path}`);
    if (event.dateLabel) assert.ok(html.includes(event.dateLabel), `Missing event date: ${path}`);
    assert.ok(html.includes('href="/events/"'), `Missing return link: ${path}`);
  }
  const navigation = bundle['index.html'].source.match(/<nav\b[^>]*id="primary-navigation"[\s\S]*?<\/nav>/)?.[0];
  assert.ok(navigation?.includes('href="/events/"'));
  assert.ok(!navigation.includes('href="/expo/"'));
});

test('event ticket anchors resolve to one checkout and only supplied event codes are embedded', () => {
  for (const event of events.filter(event => !event.postponed && !event.replay)) {
    const html = bundle[`events/${event.slug}/index.html`].source;
    assert.equal((html.match(/id="tickets"/g) || []).length, 1);
    const links = [...html.matchAll(/<a\b[^>]*class="[^"]*event-ticket-button[^>]*>/g)];
    assert.ok(links.length > 0);
    for (const [link] of links) assert.ok(link.includes('href="#tickets"'));
    assert.doesNotMatch(html, /<dialog|data-event-ticket|Eventbrite/);
    const frames = [...html.matchAll(/<iframe\b[^>]*data-checkout="([^"]+)"[^>]*>/g)];
    assert.equal(frames.length, event.checkout ? 1 : 0);
    if (event.checkout) {
      assert.equal(frames[0][1], event.checkout.slug);
      assert.ok(html.includes(`href="${event.checkout.url}"`));
      assert.doesNotMatch(html, /event-checkout-placeholder|Online ticket booking is coming soon/);
    }
  }
});

test('Retreat Know-How pairs Tashi’s webinar with its own free checkout and Sydney calendar times', () => {
  const path = 'events/retreat-know-how/';
  const checkout = 'retreat-know-how-what-i-wish-i-d-known-before-i-started';
  const html = bundle[path + 'index.html'].source;
  assert.match(html, /Tashi Dawa/);
  assert.match(html, /Wednesday 10 March 2027/);
  assert.match(html, /12:00 pm to 1:00 pm AEDT/);
  assert.match(html, /Register for free/);
  assert.ok(html.includes(`data-checkout="${checkout}"`));
  assert.ok(html.includes(`href="https://events.humanitix.com/${checkout}/tickets"`));
  assert.equal(meta(html, 'og:image'), `${siteOrigin}/assets/tashi-dawa-retreat.webp`);
  const calendar = bundle[path + 'calendar.ics'].source;
  assert.match(calendar, /DTSTART:20270310T010000Z/);
  assert.match(calendar, /DTEND:20270310T020000Z/);
});

test('Sydney postponement reaches the listing, confirmations and cross-links without offering stale tickets or a calendar', () => {
  const sydney = events.find(event => event.edition === 'Sydney');
  assert.equal(sydney.dateLabel, 'Postponed to 2027, date TBA');
  for (const name of ['events/index.html', 'events/thank-you/index.html',
    `events/${sydney.slug}/index.html`, 'events/the-yoga-industry-connect-online/index.html']) {
    const html = bundle[name].source;
    assert.ok(html.includes(sydney.dateLabel), name);
    assert.doesNotMatch(html, /6 December 2026|2026-12-06|The Dale Loft|data-checkout="the-yoga-industry-connect"/);
  }
  const detail = bundle[`events/${sydney.slug}/index.html`].source;
  assert.doesNotMatch(detail, /href="#tickets"|id="tickets"|Get your ticket|Book your place/);
  assert.match(detail, /href="\/events\/the-yoga-industry-connect-online\/#replay"/);
  for (const event of events) {
    assert.equal(Boolean(bundle[`events/${event.slug}/calendar.ics`]), Boolean(event.startsAt && event.endsAt));
  }
});

test('the recurring Industry Connect series uses one page and checkout for all confirmed dates', () => {
  const series = events.find(event => event.slug === 'yogarise-industry-connect');
  assert.deepEqual(series.checkout, {
    slug: 'yoga-industry-connect-online',
    url: 'https://events.humanitix.com/yoga-industry-connect-online/tickets',
  });
  const now = Date.parse('2026-12-09T06:00:00Z');
  const html = renderEventPage({
    ...series,
    dates: [...series.dates, { startsAt: '2027-05-18T19:00:00+10:00', endsAt: '2027-05-18T19:45:00+10:00' }],
  }, now);
  assert.equal((html.match(/data-checkout="yoga-industry-connect-online"/g) ?? []).length, 1);
  assert.match(html, /Tuesday 19 January 2027/);
  assert.match(html, /Tuesday 18 May 2027/);
  assert.match(html, /pm AEDT/);
  assert.match(html, /pm AEST/);
  const index = renderEventsIndex(read('src/demo-pages/events.html'), now);
  assert.ok(index.split('id="past-events"')[0].includes('19 January 2027'));
  const afterDate = renderEventsIndex(read('src/demo-pages/events.html'), Date.parse('2027-01-19T09:00:00Z'));
  assert.doesNotMatch(afterDate, /19 January 2027/);
  assert.match(afterDate, /Next date to be announced/);
});

test('Events and the online event share the supplied laptop image without replacing Sydney imagery', () => {
  const online = events.find(event => event.edition === 'Online');
  const laptop = '/assets/events-online-20261020.webp';
  assert.equal(online.image, laptop);
  assert.match(read('src/demo-pages.css'), /\.demo-landing-hero-events\s*\{[^}]*events-online-20261020\.webp/);
  for (const fileName of ['events/index.html', `events/${online.slug}/index.html`]) {
    assert.equal(meta(bundle[fileName].source, 'og:image'), `${siteOrigin}${laptop}`);
    assert.equal(meta(bundle[fileName].source, 'og:image:width'), '1600');
    assert.equal(meta(bundle[fileName].source, 'og:image:height'), '900');
  }
  assert.ok(bundle['events/index.html'].source.includes(`src="${laptop}"`));
  assert.ok(bundle[`events/${online.slug}/index.html`].source.includes(`url('${laptop}')`));
  assert.equal(events.find(event => event.edition === 'Sydney').image, '/assets/demo-20260911/events.webp');
});

test('the homepage features the three latest posts and the blog lists all posts in date order', () => {
  const paths = publishedArticles.map(article => `/blog/${article.slug}/`);
  for (const [name, expected] of [['index.html', paths.slice(0, 3)], ['blog/index.html', paths]]) {
    const cards = [...bundle[name].source.matchAll(/<article class="article-card">\s*<h3><a href="([^"]+)"/g)];
    assert.deepEqual(cards.map(card => card[1]), expected, name);
  }
});

test('all article pages include a portrait, bio and three distinct published recommendations', () => {
  for (const article of publishedArticles) {
    const html = bundle[`blog/${article.slug}/index.html`].source;
    const author = article.author ?? defaultAuthor;
    assert.equal(html.match(/>About the author<\/h2>/g)?.length, 1);
    assert.ok(html.includes(`src="${author.portrait}" alt="${author.name}"`));
    assert.ok(html.includes(author.bio));
    assert.equal(html.match(/>You Might Also Enjoy<\/h2>/g)?.length, 1);
    assert.match(html, /class="article-back" href="\/blog\/"/);
    const related = html.match(/<section class="article-related"[\s\S]*?<\/section>/)[0];
    const cards = [...related.matchAll(/<article class="article-card">([\s\S]*?)<\/article>/g)];
    const expected = publishedArticles.filter(post => post.slug !== article.slug)
      .map(post => `/blog/${post.slug}/`).concat(surveyReportCard.href).slice(0, 3);
    assert.equal(cards.length, expected.length);
    for (const [index, [, card]] of cards.entries()) {
      const path = expected[index];
      assert.ok(bundle[path.slice(1) + 'index.html'], path);
      assert.deepEqual([...card.matchAll(/href="([^"]+)"/g)].map(link => link[1]), [path, path]);
      assert.match(card, /class="article-image"/);
      assert.match(card, /<p>.+<\/p>/);
      assert.match(card, />Read more<\/a>/);
    }
  }
});

test('the marketing post links to Valerie’s replay chapter', () => {
  const html = bundle['blog/marketing-your-yoga-classes/index.html'].source;
  assert.match(html, /<h1>Marketing Your Yoga Classes: Connect the Way You Teach<\/h1>/);
  assert.match(html, /<title>Marketing Your Yoga Classes: 3 Ways to Connect \| YogaRise<\/title>/);
  assert.match(html, /By Valerie Saindon, yoga teacher and founder of YogaRise/);
  assert.doesNotMatch(html, /Yes, this makes|Primary keyword|SEO title|Link coming soon/);
  const article = html.match(/<article class="article-detail">([\s\S]+?)<\/article>/)[1];
  for (const [, href] of article.matchAll(/href="([^"]+)"/g)) {
    const url = new URL(href, siteOrigin);
    assert.ok(bundle[url.pathname.slice(1) + 'index.html'], href);
  }
  const replay = events.find(event => event.replay?.videoId === 'jsyALxtRBmA');
  const [seconds] = replay.replay.chapters.find(([, title]) => title.includes('Marketing That Connects'));
  assert.ok(article.includes(`href="${eventPath(replay)}?start=${seconds}#replay"`));
});

test('Yoga Marketing Foundation is listed on Courses with school options, direct calendar links and distinct sharing copy', () => {
  const page = bundle['yoga-marketing-foundation/index.html'].source;
  assert.match(bundle['courses/index.html'].source, /href="\/yoga-marketing-foundation\/"/);
  assert.match(page, /<title>Marketing Education for Yoga Teacher Training \| YogaRise<\/title>/);
  assert.equal(meta(page, 'description'), 'Add practical marketing education to your yoga teacher training. Explore free introductory sessions, recorded learning and live workshops with YogaRise.');
  assert.equal(meta(page, 'og:title'), 'Yoga Marketing Foundation | Support Your Trainees’ Next Steps');
  assert.equal(meta(page, 'og:description'), 'Help trainees clarify their message, promote their teaching and build a practical marketing plan. Flexible options for training providers.');
  assert.equal(page.match(/href="\/book-a-call\/#book-now"/g)?.length, 5);
  assert.match(bundle['book-a-call/index.html'].source, /id="book-now"/);
  assert.match(page, /href="https:\/\/omnitide\.com\.au\/testimonials\/"/);
  assert.equal(page.match(/<blockquote>/g)?.length, 3);
  assert.equal(page.match(/<details>/g)?.length, 8);
  assert.doesNotMatch(page, /\[Enquire now\]|\[Insert approved|Page 2: Omnitide/);
});

test('every released page has complete static, page-specific social and canonical metadata', () => {
  assert.equal(pages.length, 23 + events.length + publishedArticles.length);
  const titles = new Set();
  const descriptions = new Set();
  for (const [fileName, { source: html }] of pages) {
    const canonical = `${siteOrigin}${pagePath(fileName)}`;
    assert.equal((headOf(html).match(/rel="canonical"/g) || []).length, 1, fileName);
    assert.ok(headOf(html).includes(`rel="canonical" href="${canonical}"`), fileName);
    assert.equal(meta(html, 'og:url'), canonical);
    assert.equal(meta(html, 'og:site_name'), 'YogaRise');
    assert.equal(meta(html, 'og:locale'), 'en_AU');
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    assert.equal(meta(html, 'twitter:title'), meta(html, 'og:title'));
    assert.equal(meta(html, 'twitter:description'), meta(html, 'og:description'));
    assert.equal(meta(html, 'twitter:image'), meta(html, 'og:image'));
    assert.equal(meta(html, 'twitter:image:alt'), meta(html, 'og:image:alt'));
    assert.equal(meta(html, 'og:image:secure_url'), meta(html, 'og:image'));
    assert.match(meta(html, 'og:image'), /^https:\/\/www\.yogarise\.com\.au\/assets\//);
    assert.doesNotMatch(headOf(html), /content="[^"\n]*\/assets\/hero\.webp"|__ARTICLE_DESCRIPTION__/);
    if (!protectedPages.has(fileName)) {
      const title = headOf(html).match(/<title>([\s\S]*?)<\/title>/)[1];
      const description = meta(html, 'description');
      assert.ok(!titles.has(title), `Duplicate indexable title: ${fileName}`);
      assert.ok(!descriptions.has(description), `Duplicate indexable description: ${fileName}`);
      titles.add(title);
      descriptions.add(description);
    }
  }
  assert.equal(meta(bundle['index.html'].source, 'og:image'), `${siteOrigin}/assets/demo-20260911/home-hero.webp`);
  for (const name of ['about', 'awards', 'expo']) {
    assert.equal(meta(bundle[`${name}/index.html`].source, 'og:image'), `${siteOrigin}/assets/demo-20260911/${name}-hero.webp`);
  }
  assert.match(meta(bundle['404.html'].source, 'og:description'), /^This page is not available\./);
});

test('article previews use the article title, description and artwork rather than a shared hero', () => {
  for (const article of publishedArticles) {
    const html = bundle[`blog/${article.slug}/index.html`].source;
    assert.equal(meta(html, 'og:type'), 'article');
    assert.equal(meta(html, 'og:image'), `${siteOrigin}${article.imageSrc}`);
    assert.equal(meta(html, 'og:description'), article.metaDescription ?? article.excerpt);
    assert.equal(Number(meta(html, 'og:image:width')), article.imageWidth);
    assert.equal(Number(meta(html, 'og:image:height')), article.imageHeight);
  }
});

test('sharing image files exist with the declared WebP dimensions', () => {
  for (const [fileName, { source: html }] of pages) {
    const src = new URL(meta(html, 'og:image')).pathname;
    const data = readFileSync(resolve('public', `.${src}`));
    assert.equal(meta(html, 'og:image:type'), 'image/webp');
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', fileName);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', fileName);
    let width, height;
    const format = data.toString('ascii', 12, 16);
    if (format === 'VP8 ') {
      width = data.readUInt16LE(26) & 0x3fff;
      height = data.readUInt16LE(28) & 0x3fff;
    } else if (format === 'VP8X') {
      width = 1 + data.readUIntLE(24, 3);
      height = 1 + data.readUIntLE(27, 3);
    } else if (format === 'VP8L') {
      const bits = data.readUInt32LE(21);
      width = 1 + (bits & 0x3fff);
      height = 1 + ((bits >>> 14) & 0x3fff);
    }
    assert.equal(Number(meta(html, 'og:image:width')), width, fileName);
    assert.equal(Number(meta(html, 'og:image:height')), height, fileName);
    assert.ok(data.length < 5 * 1024 * 1024, fileName);
  }
});

test('SEO updates preserve noindex, the sitemap boundary and unreleased pages', () => {
  const urls = [...bundle['sitemap.xml'].source.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.equal(urls.length, 17 + events.length + publishedArticles.length);
  assert.equal(new Set(urls).size, urls.length);
  for (const [fileName, { source: html }] of pages) {
    const noindex = /<meta\b[^>]*name="robots"[^>]*content="noindex, nofollow"/.test(headOf(html));
    assert.equal(noindex, protectedPages.has(fileName), fileName);
    assert.equal(urls.includes(`${siteOrigin}${pagePath(fileName)}`), !protectedPages.has(fileName), fileName);
  }
  assert.ok(bundle['contact/index.html']);
  assert.ok(urls.includes(`${siteOrigin}/yoga-teacher-industry-survey/report/`));
  assert.doesNotMatch(bundle['sitemap.xml'].source, /pages\.dev|elevate/);
  assert.match(read('public/robots.txt'), /Sitemap: https:\/\/www\.yogarise\.com\.au\/sitemap.xml/);
  assert.match(read('public/_headers'), /https:\/\/yoga-rise-website\.pages\.dev\/\*\s+X-Robots-Tag: noindex, nofollow/);
  assert.match(read('public/_headers'), /https:\/\/:version\.yoga-rise-website\.pages\.dev\/\*\s+X-Robots-Tag: noindex, nofollow/);
});

test('metadata rendering is idempotent, safely escaped, and leaves visible copy untouched', () => {
  const input = '<html><head><title>Learn &amp; connect | YogaRise</title><meta name="description" content="A &quot;fresh&quot; view &amp; more." /><meta name="robots" content="noindex, nofollow" /></head><body><h1>Keep this heading</h1></body></html>';
  const rendered = applySeoMetadata(input, 'about/index.html');
  assert.equal(meta(rendered, 'og:title'), 'Learn &amp; connect | YogaRise');
  assert.equal(meta(rendered, 'og:description'), 'A &quot;fresh&quot; view &amp; more.');
  assert.equal(rendered, applySeoMetadata(rendered, 'about/index.html'));
  assert.ok(rendered.endsWith('<body><h1>Keep this heading</h1></body></html>'));
  const home = bundle['index.html'].source;
  assert.equal(home, applySeoMetadata(home, 'index.html'));
  assert.equal((home.match(/id="site-identity"/g) || []).length, 1);
  const identity = JSON.parse(home.match(/id="site-identity">(.*?)<\/script>/)[1]);
  assert.deepEqual(identity, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'YogaRise', url: `${siteOrigin}/` });
  assert.match(home, /<title>YogaRise<\/title>/);
});

test('missing image choices or unresolved metadata fail the build rather than sharing stale information', () => {
  assert.throws(() => applySeoMetadata('<head></head>', 'about/index.html'), /Missing rendered SEO/);
  assert.throws(() => applySeoMetadata(read('blog/index.html'), 'blog/index.html'), /Missing rendered SEO/);
  assert.throws(() => applySeoMetadata(read('index.html'), 'new-page/index.html'), /Missing sharing image/);
});

test('website-owned copy, drafts and calculator display code contain no em dashes', () => {
  function textFiles(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = resolve(directory, entry.name);
      return entry.isDirectory() ? textFiles(path) : /\.(html|js|css|json)$/.test(entry.name) ? [path] : [];
    });
  }
  const files = new Set([...sources, ...['src', 'build', 'content', 'functions'].flatMap(textFiles)]);
  for (const file of files) {
    assert.doesNotMatch(read(file), /\u2014|&mdash;|&#0*8212;|&#x0*2014;|\\u2014/gi, relative('.', file));
  }
  for (const [name, { source }] of pages) assert.doesNotMatch(source, /\u2014|&mdash;|&#0*8212;|&#x0*2014;/gi, name);
});

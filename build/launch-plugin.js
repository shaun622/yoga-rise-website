import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applySeoMetadata, pagePath, siteOrigin as origin } from './seo.js';
import { events, eventPath } from '../content/events.js';
import { renderEventsIndex, renderEventPage, renderEventThankYou } from '../src/event-pages.js';

const readyPages = [
  ['courses', 'Courses', 'Education for the next stage of your yoga career.'],
  ['events', 'Events', 'Events that bring the yoga industry together.'],
  ['events/thank-you', 'Thanks for registering', 'Find out what happens next and explore more YogaRise events.'],
  ...events.map(event => [`events/${event.slug}`, event.title, event.postponed ? `${event.title}. ${event.dateLabel}.` : event.description]),
  ['resources', 'Resources', 'Practical tools for life beyond the mat.'],
  ['yoga-teacher-industry-survey/report', '2026 Yoga Industry Survey Findings', 'Explore what survey respondents told YogaRise about where they feel supported, what they need help with and what they’d like to see more of in the yoga industry.'],
  ['book-a-call', 'Book a call', 'Book a call with Valerie Saindon.'],
  ['become-a-speaker', 'Become a YogaRise Presenter', 'Share your expertise with the YogaRise community. Apply to present at events, workshops and education programs.'],
  ['contact', 'Contact', 'Get in touch with the YogaRise team. Send an enquiry or book a call with Valerie Saindon.'],
];
const protectedPages = new Set([
  'events/thank-you/index.html',
  'yoga-teacher-industry-survey/index.html',
  'yoga-teacher-industry-survey/thank-you/index.html',
  'yoga-teacher-income-calculator/index.html',
  'yogarise-marketing-health-check/index.html',
  '404.html',
]);
const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const calendarTime = (value) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const calendarText = (value) => value.replaceAll('\\', '\\\\').replaceAll(/\r\n|\r|\n/g, '\\n').replaceAll(/[,;]/g, '\\$&');

function eventCalendar(event, createdAt) {
  const venue = [event.location, event.venueNote].filter(Boolean).join(', ');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//YogaRise//Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.slug}@yogarise.com.au`,
    `DTSTAMP:${createdAt}`,
    `DTSTART:${calendarTime(event.startsAt)}`,
    `DTEND:${calendarTime(event.endsAt)}`,
    `SUMMARY:${calendarText(event.title)}`,
    `LOCATION:${calendarText(venue)}`,
    `URL:${origin}${eventPath(event)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

function metadata(html, fileName) {
  const indexable = !protectedPages.has(fileName);
  let result = html;
  const robots = /<meta\b[^>]*name="robots"[^>]*>\s*/g;
  if (indexable) result = result.replace(robots, '');
  else if (!robots.test(result)) result = result.replace('</head>', '<meta name="robots" content="noindex, nofollow" /></head>');
  return applySeoMetadata(result, fileName);
}

export function launchPlugin() {
  let root;
  return {
    name: 'yogarise-main-site-launch',
    enforce: 'post',
    configResolved(config) { root = config.root; },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const home = bundle['index.html'];
        if (home?.type !== 'asset') throw new Error('Missing homepage output for launch');
        const template = String(home.source);
        const header = template.match(/<header\b[^>]*data-site-header[\s\S]*?<\/header>/)?.[0];
        if (!header) throw new Error('Missing shared header for ready pages');
        const sitemap = [];
        const createdAt = calendarTime(Date.now());
        for (const [name, title, description] of readyPages) {
          const event = events.find(item => name === `events/${item.slug}`);
          let fragment = event ? renderEventPage(event) : readFileSync(resolve(root, `src/demo-pages/${name}.html`), 'utf8');
          if (name === 'events') fragment = renderEventsIndex(fragment);
          if (name === 'events/thank-you') fragment = renderEventThankYou(fragment);
          fragment = fragment.replace('<div data-demo-header-slot></div>', header);
          let html = template.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,
            `<main id="main-content" class="demo-landing-page" data-ready-page="${name}">${fragment}</main>`)
            .replace(/<title>[\s\S]*?<\/title>/, `<title>${title} | YogaRise</title>`)
            .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/, `$1${escape(description)}$2`)
            .replace(/(<meta\s+property="og:title"\s+content=")[^"]*("\s*\/?>)/, `$1${title} | YogaRise$2`)
            .replace(/(<meta\s+property="og:description"\s+content=")[^"]*("\s*\/?>)/, `$1${escape(description)}$2`)
            ;
          const fileName = `${name}/index.html`;
          this.emitFile({ type: 'asset', fileName, source: metadata(html, fileName) });
          if (!protectedPages.has(fileName)) sitemap.push(`${origin}/${name}/`);
          if (event?.startsAt && event.endsAt) {
            this.emitFile({ type: 'asset', fileName: `${name}/calendar.ics`, source: eventCalendar(event, createdAt) });
          }
        }
        // A genuine 404 prevents unknown paths becoming a
        // misleading homepage, now that ready destinations have real files.
        const notFound = template.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,
          `<main id="main-content"><section class="demo-landing-hero">${header}<div class="demo-landing-intro"><h1>Page not found</h1><p>This page is not available.</p><a class="button button-light" href="/">Back to YogaRise</a></div></section></main>`)
          .replace(/<title>[\s\S]*?<\/title>/, '<title>Page not found | YogaRise</title>')
          .replace(/(<meta\s+name="description"\s+content=")[^"]*("\s*\/?>)/, '$1This page is not available. Explore YogaRise for education, events and community.$2')
          .replace('</head>', '<meta name="robots" content="noindex, nofollow" /></head>');
        this.emitFile({ type: 'asset', fileName: '404.html', source: metadata(notFound, '404.html') });

        for (const [fileName, asset] of Object.entries(bundle)) {
          if (asset.type !== 'asset' || !fileName.endsWith('.html')) continue;
          asset.source = metadata(String(asset.source), fileName);
          if (!protectedPages.has(fileName)) sitemap.push(`${origin}${pagePath(fileName)}`);
        }
        // Deduplicate ready routes if the bundler exposes emitted files immediately.
        const sitemapXml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + [...new Set(sitemap)].sort().map((url) => `  <url><loc>${url}</loc></url>`).join('\n') + '\n</urlset>\n';
        if (bundle['sitemap.xml']) bundle['sitemap.xml'].source = sitemapXml;
        else this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml });
      },
    },
  };
}

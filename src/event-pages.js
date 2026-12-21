import { events, eventPath } from '../content/events.js';
import { industryConnect } from '../content/industry-connect.js';

const escape = (text) => String(text).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const paragraphs = (items) => items.map(item => Array.isArray(item)
  ? `<ul>${item.map(text => `<li>${escape(text)}</li>`).join('')}</ul>`
  : `<p>${escape(item)}</p>`).join('');
const arrow = '<span aria-hidden="true">→</span>';
const priceLabel = (event) => event.price === 0 ? 'Free' : `$${event.price}`;
const bookingLabel = (event) => {
  if (!event.checkout) return 'Registration opens soon';
  return event.price === 0 ? 'Registration required' : 'per person';
};
const icon = (name) => {
  const paths = {
    calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M7 3v4m10-4v4M3 11h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    location: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
};
const ticketButton = (event, light = false) => {
  if (event.postponed) return '';
  const href = event.replay ? '#replay' : '#tickets';
  const label = event.replay ? 'Watch replay' : event.checkout ? (event.price === 0 ? 'Register for free' : 'Get your ticket') : 'Get registration updates';
  return `<a class="button ${light ? 'button-light' : 'button-dark'} event-ticket-button" href="${href}">${label} ${arrow}</a>`;
};
const facts = (event) => `<ul class="event-facts">
  <li>${icon('calendar')}<time datetime="${event.date}">${escape(event.dateLabel)}</time></li>
  <li>${icon('clock')}<span>${escape(event.time)}</span></li>
  <li>${icon('location')}<span>${escape(event.location)}${event.venueNote ? `<small>${escape(event.venueNote)}</small>` : ''}${event.mapsUrl ? `<a class="event-map-link" href="${escape(event.mapsUrl)}" target="_blank" rel="noopener noreferrer">View on Google Maps <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>` : ''}</span></li>
</ul>`;

const sydneyDate = new Intl.DateTimeFormat('en-AU', { dateStyle: 'full', timeZone: 'Australia/Sydney' });
const shortSydneyDate = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' });
const sydneyTime = new Intl.DateTimeFormat('en-AU', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', timeZone: 'Australia/Sydney' });
const sydneyMonth = new Intl.DateTimeFormat('en-AU', { month: 'short', timeZone: 'Australia/Sydney' });

function upcomingDates(event, now) {
  return event.dates.filter(date => Date.parse(date.endsAt) > now).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)).map(date => {
    const start = new Date(date.startsAt);
    return {
      ...event, ...date,
      date: date.startsAt.slice(0, 10),
      dateLabel: sydneyDate.format(start).replace(',', ''),
      shortDate: shortSydneyDate.format(start),
      time: sydneyTime.formatRange(start, new Date(date.endsAt)),
      day: date.startsAt.slice(8, 10),
      month: sydneyMonth.format(start),
    };
  });
}

const eventEnded = (event, now) => Boolean(event.replay) || Date.parse(event.endsAt) <= now;
const byDate = (a, b) => (Date.parse(a.startsAt) || Infinity) - (Date.parse(b.startsAt) || Infinity);

function renderEventCards(eventList, past = false) {
  return eventList.map(event => {
    const action = event.replay ? 'Watch replay' : past ? 'View event' : 'Explore event';
    const accessibleAction = event.replay ? 'Watch replay of' : past ? 'View' : 'Explore';
    return `<article class="event-card">
    <a class="event-card-link" href="${eventPath(event)}${event.replay ? '#replay' : ''}" aria-label="${accessibleAction} ${escape(event.title)}, ${escape(event.shortDate || event.dateLabel)}">
      <div class="event-card-media">
        <img src="${event.image}" alt="${escape(event.imageAlt)}" width="${event.imageWidth}" height="${event.imageHeight}"${event.cardImagePosition ? ` style="object-position: ${escape(event.cardImagePosition)}"` : ''} loading="lazy" decoding="async" />
        ${event.day ? `<span class="event-date-badge" aria-hidden="true"><strong>${event.day}</strong>${event.month}</span>` : ''}
      </div>
      <div class="event-card-copy">
        <p class="event-card-category">${escape(event.format)}${event.shortDate ? ` <span>·</span> ${escape(event.shortDate)}` : ''}</p>
        <h3>${escape(event.displayTitle || event.title)}${event.edition ? `<span>${escape(event.edition)}</span>` : ''}</h3>
        <p class="event-card-description">${escape(event.excerpt)}</p>
        <div class="event-card-meta">${past ? `<strong>${event.replay ? 'Free replay' : 'Past event'}</strong>` : !event.date ? `<strong>${escape(event.dateLabel)}</strong>` : `<span>${escape(event.time)}<br />${escape(event.location)}</span><span class="event-card-price">${priceLabel(event)}<small>${bookingLabel(event)}</small></span>`}</div>
        <span class="event-card-cta">${action} ${arrow}</span>
      </div>
    </a>
  </article>`;
  }).join('\n');
}

export function renderEventsIndex(fragment, now = Date.now()) {
  return fragment.replace('<!-- events:grid -->', renderUpcomingCards(undefined, now))
    .replace('<!-- events:past -->', renderPastCards(now));
}

function renderUpcomingCards(bookedEvent, now = Date.now()) {
  const upcoming = events.filter(event => event !== bookedEvent && !eventEnded(event, now)).flatMap(event => {
    if (!event.dates) return [event];
    const dates = upcomingDates(event, now);
    return dates.length ? dates : [{ ...event, dateLabel: 'Next date to be announced' }];
  }).sort(byDate);
  return renderEventCards(upcoming) || '<p>Check back soon for more YogaRise events.</p>';
}

function renderPastCards(now) {
  const past = events.filter(event => eventEnded(event, now)).sort((a, b) => byDate(b, a));
  return renderEventCards(past, true);
}

export function mountEventsIndex() {
  const upcoming = document.querySelector('[data-upcoming-events]');
  const past = document.querySelector('[data-past-events]');
  upcoming.innerHTML = renderUpcomingCards();
  past.innerHTML = renderPastCards(Date.now());
}

export function renderEventThankYou(fragment) {
  return fragment.replace('<!-- events:grid -->', renderUpcomingCards());
}

export function mountEventThankYou() {
  const slug = new URLSearchParams(location.search).get('event');
  const bookedEvent = events.find(event => event.slug === slug);
  document.querySelector('[data-other-events]').innerHTML = renderUpcomingCards(bookedEvent);
  if (!bookedEvent) return;

  const confirmation = document.querySelector('[data-event-confirmation]');
  if (bookedEvent.replay) {
    document.querySelector('#demo-page-title').textContent = bookedEvent.title;
    confirmation.innerHTML = `<a class="button button-light" href="${eventPath(bookedEvent)}#replay">Watch replay ${arrow}</a>`;
    confirmation.hidden = false;
    document.querySelector('.event-thanks-next').innerHTML = '<h2 id="event-thanks-next-title">Replay available</h2><p>Catch up on the presentations and survey insights from this event.</p>';
    return;
  }
  if (bookedEvent.postponed) {
    document.querySelector('#demo-page-title').textContent = bookedEvent.title;
    confirmation.textContent = bookedEvent.dateLabel;
    confirmation.hidden = false;
    document.querySelector('.event-thanks-next').innerHTML = `<h2 id="event-thanks-next-title">Event update</h2><p>Check the <a href="${eventPath(bookedEvent)}">event page</a> for the new date.</p>`;
    return;
  }
  confirmation.innerHTML = `<h2>${escape(bookedEvent.title)}</h2>
    ${bookedEvent.dates ? '<p>Check your Humanitix confirmation for your selected date and calendar link.</p>' : `${facts(bookedEvent)}
    <a class="button button-light" href="${eventPath(bookedEvent)}calendar.ics" download>Add to your calendar ${arrow}</a>`}`;
  confirmation.hidden = false;

  const confirmationEmail = document.querySelector('[data-confirmation-email]');
  confirmationEmail.textContent = bookedEvent.format === 'In person'
    ? 'Your confirmation email is on its way.'
    : 'Your confirmation email is on its way. We’ll send your joining link before the event.';
}

function renderSpeakerPhoto(speaker) {
  const crop = speaker.portraitClass ? ' valerie-portrait-frame' : '';
  const imageClass = speaker.portraitClass ? 'class="valerie-portrait-image" ' : '';
  return `<div class="event-speaker-photo${crop}"><img ${imageClass}src="${speaker.image}" alt="${escape(speaker.name)}" width="${speaker.width}" height="${speaker.height}" loading="lazy" decoding="async" /></div>`;
}

function renderSession(session, index) {
  return `<article class="event-session">
    ${renderSpeakerPhoto(session)}
    <p class="event-session-number">Session 0${index + 1}</p>
    <h3>${escape(session.title)}</h3>
    <p class="event-speaker-name">${escape(session.name)}<span>${escape(session.role)}</span></p>
    <p>${escape(session.description)}</p>
  </article>`;
}

function renderWebinarSections(event) {
  const { topics, takeaways, audience, facilitator, splitFacilitatorLayout } = event.webinar;
  const facilitatorPhoto = renderSpeakerPhoto(facilitator);
  return `
  <section class="demo-landing-section event-introduction" aria-labelledby="event-intro-title">
    <div class="event-section-layout">
      <div><p class="demo-eyebrow">About the webinar</p><h2 id="event-intro-title">${escape(event.introductionTitle)}</h2></div>
      <div class="event-prose">${paragraphs(event.introduction)}${ticketButton(event)}</div>
    </div>
  </section>

  <section class="demo-landing-section event-programme event-webinar-topics" id="programme" aria-labelledby="event-programme-title">
    <div class="event-section-layout">
      <div><p class="demo-eyebrow">Your time with us</p><h2 id="event-programme-title">What we’ll explore</h2></div>
      <dl class="event-schedule">${topics.map(([topic, detail]) => `<div><dt>${escape(topic)}</dt><dd>${escape(detail)}</dd></div>`).join('')}</dl>
    </div>
  </section>

  <section class="demo-landing-section event-learning" aria-labelledby="event-learning-title">
    <div class="event-section-layout">
      <div><p class="demo-eyebrow">Take the next step</p><h2 id="event-learning-title">What you can take away</h2></div>
      <div class="event-prose">${paragraphs(takeaways)}${ticketButton(event)}</div>
    </div>
  </section>

  <section class="demo-landing-section event-connection" aria-labelledby="event-audience-title">
    <div class="event-section-layout">
      <div><p class="demo-eyebrow">Is this for you?</p><h2 id="event-audience-title">Who this is for</h2></div>
      <div class="event-prose">${paragraphs(audience)}</div>
    </div>
  </section>

  <section class="demo-landing-section event-about event-webinar-facilitator${splitFacilitatorLayout ? ' event-webinar-facilitator-split' : ''}" aria-labelledby="event-facilitator-title"${splitFacilitatorLayout ? ' id="facilitator"' : ''}>
    <div class="event-section-layout">
      <div${splitFacilitatorLayout ? ' class="event-facilitator-identity"' : ''}>
        <p class="demo-eyebrow">Your facilitator</p>
        <h2 id="event-facilitator-title">${escape(facilitator.name)}</h2>
        ${splitFacilitatorLayout ? '' : facilitatorPhoto}
        <p class="event-manifesto">${escape(facilitator.role)}</p>
      </div>
      ${splitFacilitatorLayout ? facilitatorPhoto : ''}
      <div class="event-prose">${paragraphs(facilitator.bio)}</div>
    </div>
  </section>`;
}

function renderEventFaq(faqs) {
  return `
  <section class="demo-landing-section event-about event-webinar-faq" aria-labelledby="event-faq-title">
    <div class="event-section-layout">
      <h2 id="event-faq-title">Frequently asked questions</h2>
      <div class="event-prose">
        ${faqs.map(([question, answer]) => `
        <details>
          <summary>${escape(question)}</summary>
          <p>${escape(answer)}</p>
        </details>`).join('')}
      </div>
    </div>
  </section>`;
}

function renderCheckout(event, details) {
  return `<section class="demo-landing-section event-checkout" id="tickets" aria-labelledby="event-checkout-title" tabindex="-1">
    <div class="event-checkout-inner">
      <div class="event-section-heading"><p class="demo-eyebrow">${event.price === 0 ? 'Free registration' : 'Ticket booking'}</p><h2 id="event-checkout-title">${event.checkout ? 'Book your place' : bookingLabel(event)}</h2><p>${details}</p></div>
      ${event.checkout ? '<p class="event-checkout-status" role="status">Loading the secure Humanitix checkout...</p>' : ''}
      ${event.checkout ? `<div class="event-checkout-widget">
        <iframe data-checkout="${escape(event.checkout.slug)}" title="${escape(event.title)} ticket checkout"></iframe>
      </div>
      <p class="event-checkout-fallback">Having trouble with the checkout? <a href="${escape(event.checkout.url)}" target="_blank" rel="noopener noreferrer">Open on Humanitix <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></p>`
      : `<div class="event-checkout-placeholder"><p>Join the YogaRise list for event updates.</p><a class="button button-dark" href="#newsletter">Join the YogaRise list ${arrow}</a></div>`}
    </div>
  </section>`;
}

function renderSeriesDates(event, now) {
  const dates = upcomingDates(event, now);
  if (!dates.length) return '<p>We’ll share the next date soon.</p>';
  return `<ul class="event-series-dates">${dates.map(date => `<li>
    <time datetime="${escape(date.startsAt)}">${escape(date.dateLabel)}</time>
    <span>${escape(date.time)} · Sydney time</span>
  </li>`).join('')}</ul>${ticketButton(event)}`;
}

export function mountEventSeries() {
  const dates = document.querySelector('[data-series-dates]');
  dates.innerHTML = renderSeriesDates(industryConnect, Date.now());
}

function renderSeriesPage(event, now) {
  return `<div class="event-page">
  ${renderEventHero(event, `<p class="event-hero-price">Free<span>45 minutes online</span></p>
    <p class="event-price-note">Guided small-group conversations with other yoga professionals.</p>
    <a class="button button-light" href="#dates">See upcoming dates ${arrow}</a>`)}
  <section class="demo-landing-section event-introduction" id="dates" aria-labelledby="event-series-dates-title">
    <div class="event-section-layout">
      <div><h2 id="event-series-dates-title">Upcoming dates</h2><p>Free online gatherings for yoga professionals. Join whenever you can.</p></div>
      <div data-series-dates>${renderSeriesDates(event, now)}</div>
    </div>
  </section>
  <section class="demo-landing-section event-programme" aria-labelledby="event-intro-title">
    <div class="event-section-layout"><h2 id="event-intro-title">${escape(event.introductionTitle)}</h2><div class="event-prose">${paragraphs(event.introduction)}</div></div>
  </section>
  <section class="demo-landing-section event-learning" aria-labelledby="event-programme-title">
    <div class="event-section-layout">
      <div><h2 id="event-programme-title">What to expect</h2><p>We’ll offer a little structure to help everyone feel welcome and get conversations started. Come as you are.</p></div>
      <dl class="event-schedule">${event.topics.map(([topic, detail]) => `<div><dt>${escape(topic)}</dt><dd>${escape(detail)}</dd></div>`).join('')}</dl>
    </div>
  </section>
  <section class="demo-landing-section event-programme" aria-labelledby="event-takeaways-title">
    <div class="event-section-layout"><h2 id="event-takeaways-title">What you might take away</h2><div class="event-prose">${paragraphs(event.takeaways)}${ticketButton(event)}</div></div>
  </section>
  <section class="demo-landing-section event-connection" aria-labelledby="event-audience-title">
    <div class="event-section-layout"><h2 id="event-audience-title">Who this is for</h2><div class="event-prose">${paragraphs(event.audience)}</div></div>
  </section>
  <section class="demo-landing-section event-about" aria-labelledby="event-about-title">
    <div class="event-section-layout"><h2 id="event-about-title">A community we’re building together</h2><div class="event-prose">${paragraphs(event.community)}${ticketButton(event)}</div></div>
  </section>
  ${renderEventFaq(event.faqs)}
  ${renderCheckout(event, 'Choose your gathering in the Humanitix checkout.')}
  </div>`;
}

const chapterTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function renderReplay(event) {
  const videoURL = `https://youtu.be/${escape(event.replay.videoId)}`;
  return `<section class="demo-landing-section event-replay" id="replay" aria-labelledby="event-replay-title">
    <div class="event-section-heading"><h2 id="event-replay-title">Watch the replay</h2><p>Free to watch. Use the chapters to jump to the part you want.</p></div>
    <div class="event-replay-layout">
      <div>
        <iframe class="event-replay-player" src="https://www.youtube-nocookie.com/embed/${escape(event.replay.videoId)}" title="The Yoga Industry Connect · December 2026 replay" width="960" height="540" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
        <a class="event-replay-external" href="${videoURL}">Watch on YouTube</a>
      </div>
      <nav aria-label="Replay chapters">
        <h3>Chapters</h3>
        <ol class="event-replay-chapters">${event.replay.chapters.map(([seconds, title]) => `<li><a href="${videoURL}?t=${seconds}" data-replay-start="${seconds}"><span>${chapterTime(seconds)}</span>${escape(title)}</a></li>`).join('')}</ol>
      </nav>
    </div>
    <a class="button button-dark" href="${eventPath(industryConnect)}">Join a future Industry Connect gathering ${arrow}</a>
  </section>`;
}

export function mountVideoChapters(replay) {
  const player = replay.querySelector('iframe');
  // Allow articles to link to a published chapter without autoplaying the video.
  const start = new URLSearchParams(location.search).get('start');
  if (start && [...replay.querySelectorAll('[data-replay-start]')].some(link => link.dataset.replayStart === start)) {
    const url = new URL(player.src);
    url.searchParams.set('start', start);
    player.src = url;
  }
  replay.addEventListener('click', event => {
    const chapter = event.target.closest('[data-replay-start]');
    if (!chapter || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(player.src);
    url.searchParams.set('start', chapter.dataset.replayStart);
    url.searchParams.set('autoplay', '1');
    player.src = url;
    player.scrollIntoView({ block: 'nearest' });
  });
}

function renderEventHero(event, booking) {
  return `
  <section class="demo-landing-hero event-detail-hero event-detail-hero-${event.edition?.toLowerCase() ?? 'online'}" aria-labelledby="demo-page-title" style="--demo-landing-image: url('${event.heroImage ?? event.image}')">
    <div data-demo-header-slot></div>
    <div class="event-hero-layout">
      <div class="event-hero-copy">
        <a class="event-back" href="/events/">← All events</a>
        <p class="demo-eyebrow">YogaRise presents</p>
        <h1 id="demo-page-title">${escape(event.displayTitle || event.title)}${event.edition ? `<span>${escape(event.edition)}</span>` : ''}</h1>
        <p class="event-subtitle">${escape(event.subtitle)}</p>
        <p>${escape(event.description)}</p>
      </div>
      <aside class="event-hero-booking" aria-label="Event at a glance">
        <p class="demo-eyebrow">${event.replay ? 'On-demand replay' : escape(event.format)}</p>
        ${booking}
      </aside>
    </div>
  </section>`;
}

export function renderEventPage(event, now = Date.now()) {
  if (event.dates) return renderSeriesPage(event, now);
  const other = events.find(item => item.slug === event.otherSlug);
  const booking = event.postponed ? `<p class="event-subtitle"><strong>${escape(event.dateLabel)}</strong></p>`
    : event.replay ? `<p class="event-subtitle"><strong>${escape(event.dateLabel)}</strong></p><p>Free to watch</p>${ticketButton(event, true)}`
    : `${facts(event)}
        <p class="event-hero-price">${priceLabel(event)}<span>${bookingLabel(event)}</span></p>
        <p class="event-price-note">${escape(event.priceNote)}</p>
        ${ticketButton(event, true)}
        <a class="event-programme-link" href="#programme">${event.webinar ? 'See what we’ll explore' : 'View the programme'} ↓</a>`;
  return `<div class="event-page">
  ${renderEventHero(event, booking)}
  ${event.replay ? renderReplay(event) : ''}

  ${event.webinar ? renderWebinarSections(event) : `<section class="demo-landing-section event-introduction" aria-labelledby="event-intro-title">
    <div class="event-section-layout"><div><p class="demo-eyebrow">Beyond your usual circle</p><h2 id="event-intro-title">${escape(event.introductionTitle)}</h2></div>
      <div class="event-prose">${paragraphs(event.introduction)}${ticketButton(event)}</div></div>
  </section>

  ${event.replay ? '' : `<section class="demo-landing-section event-benefits" aria-labelledby="event-benefits-title">
    <p class="demo-eyebrow">A shared space to grow</p><h2 id="event-benefits-title">Learn. Connect. Grow.</h2>
    <div class="event-benefit-grid">
      <article><span class="event-section-number" aria-hidden="true">01</span><h3>Practical insights</h3><p>Explore fresh perspectives on branding, marketing, teaching and professional development through three focused educational sessions and Industry Survey insights.</p></article>
      <article><span class="event-section-number" aria-hidden="true">02</span><h3>Meaningful connections</h3><p>Meet fellow yoga teachers, studio owners, educators and industry professionals. Exchange ideas, share experiences and expand your network.</p></article>
      <article><span class="event-section-number" aria-hidden="true">03</span><h3>Industry perspectives</h3><p>Discover what Australian yoga teachers are sharing through the YogaRise Industry Survey and contribute to conversations about the future of the profession.</p></article>
    </div>
    ${ticketButton(event)}
  </section>`}

  ${event.postponed || event.replay ? '' : `<section class="demo-landing-section event-programme" id="programme" aria-labelledby="event-programme-title">
    <div class="event-section-layout"><div><p class="demo-eyebrow">Your time with us</p><h2 id="event-programme-title">${escape(event.programmeTitle)}</h2><p>${escape(event.dateLabel)}</p><p class="event-programme-note">${event.edition === 'Online' ? 'All times are AEDT. ' : ''}Programme and timings are subject to minor changes.</p>${ticketButton(event)}</div>
      <dl class="event-schedule">${event.programme.map(([time, title]) => `<div><dt>${escape(time)}</dt><dd>${escape(title)}</dd></div>`).join('')}</dl>
    </div>
  </section>`}

  <section class="demo-landing-section event-learning" aria-labelledby="event-learning-title">
    <div class="event-section-heading"><p class="demo-eyebrow">Fresh perspectives. Practical ideas.</p><h2 id="event-learning-title">What you'll learn</h2><p>${escape(event.learningIntro)}</p></div>
    <div class="event-session-grid">${event.sessions.map(renderSession).join('')}</div>
    <article class="event-survey-session"><p class="demo-eyebrow">Industry Survey insights</p><div><h3>What We're Hearing From Australian Yoga Teachers</h3><p>Yoga teachers across Australia have been sharing their experiences and challenges through the YogaRise Industry Survey.</p><p>We'll share emerging findings and explore what these insights tell us about professional growth and opportunities for greater industry support.</p></div></article>
    ${ticketButton(event)}
  </section>

  ${event.replay ? '' : `<section class="demo-landing-section event-connection" aria-labelledby="event-connection-title"><div class="event-section-layout">
    <div><p class="demo-eyebrow">Community, in good company</p><h2 id="event-connection-title">${escape(event.connectionTitle)}</h2></div>
    <div class="event-prose">${paragraphs(event.connection)}<p>Whether you're a newly qualified teacher, an experienced educator, a studio owner or part of the wider yoga industry, you're welcome.</p>${ticketButton(event, true)}</div>
  </div></section>`}

  <section class="demo-landing-section event-about" aria-labelledby="event-about-title"><div class="event-section-layout">
    <div><p class="demo-eyebrow">Meet YogaRise</p><h2 id="event-about-title">Supporting the people behind the practice.</h2><p class="event-manifesto">Education. Community. Opportunity.<br />Grow beyond the mat.</p></div>
    <div class="event-prose"><p>YogaRise is an emerging Australian yoga industry platform bringing together education, professional connections and opportunities for growth.</p><p>Through events, resources and industry initiatives, we're working to support yoga professionals in developing their skills, building sustainable careers and connecting with the wider industry.</p><p>${escape(event.firstEvent)}</p>${ticketButton(event)}</div>
  </div></section>`}

  ${event.postponed || event.replay ? '' : `<section class="demo-landing-section event-tickets" aria-labelledby="event-tickets-title"><div class="event-section-layout">
    <div><p class="demo-eyebrow">Be part of it</p><h2 id="event-tickets-title">${event.edition === 'Sydney' ? 'Join us in Sydney' : 'Join us online'}</h2>${facts(event)}</div>
    <div class="event-ticket-summary"><p class="event-ticket-price">${priceLabel(event)}<span>${bookingLabel(event)}</span></p><h3>${event.checkout ? `Your ${event.price === 0 ? 'registration' : 'ticket'} includes` : 'What’s included'}</h3><ul>${event.inclusions.map(item => `<li>${escape(item)}</li>`).join('')}</ul>${event.joiningNote ? `<p class="event-joining-note">${escape(event.joiningNote)}</p>` : ''}${ticketButton(event)}<p class="event-ticket-tagline">Learn. Connect. Grow.</p></div>
  </div></section>`}

  ${event.webinar ? renderEventFaq(event.webinar.faqs) : ''}

  ${other ? `<aside class="demo-landing-section event-other" aria-labelledby="event-other-title"><div class="event-section-layout">
    <div><p class="demo-eyebrow">Another way to join us</p><h2 id="event-other-title">${escape(event.otherTitle)}</h2></div>
    <div class="event-prose"><p>${escape(event.otherCopy)}</p><p><strong>${escape(other.dateLabel)}</strong>${other.replay ? '<br />Free replay' : other.postponed ? '' : `<br /><strong>${escape(other.time)}</strong><br />${escape(other.location)} · ${priceLabel(other)}${other.price === 0 ? '' : ' per person'}`}</p><a class="button button-dark" href="${eventPath(other)}${other.replay ? '#replay' : ''}">${escape(event.otherLabel)} ${arrow}</a></div>
  </div></aside>` : ''}

  ${event.sponsors?.length ? `<section class="demo-landing-section event-sponsors" id="sponsors" aria-labelledby="event-sponsors-title">
    <h2 id="event-sponsors-title">Thank you to our sponsors</h2>
    <div class="event-sponsor-logos">
      ${event.sponsors.map(sponsor => `<a href="${escape(sponsor.url)}" rel="sponsored">
        <img src="${escape(sponsor.image)}" alt="${escape(sponsor.name)}" width="${sponsor.width}" height="${sponsor.height}" loading="lazy" decoding="async" />
      </a>`).join('')}
    </div>
  </section>` : ''}

  ${event.postponed || event.replay ? '' : renderCheckout(event, `${escape(event.title)}<br />${escape(event.dateLabel)} · ${escape(event.time)}`)}
  </div>`;
}

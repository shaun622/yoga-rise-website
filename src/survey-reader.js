import markup from './survey-reader.html?raw';
import './survey-reader.css';

const pageImage = number => `/assets/survey-2026/${number}.webp`;

export function mountSurveyReader(main) {
  const links = main.querySelectorAll('[data-read-report]');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const reader = template.content.querySelector('dialog');
  const stage = reader.querySelector('.reader-stage');
  const book = reader.querySelector('.reader-book');
  const transcript = reader.querySelector('.reader-text');
  const sections = [...transcript.querySelectorAll('section')];
  const total = sections.length;
  const previous = reader.querySelector('[data-previous]');
  const next = reader.querySelector('[data-next]');
  const zoom = reader.querySelector('[data-zoom]');
  const text = reader.querySelector('[data-text]');
  const wide = matchMedia('(min-width: 900px) and (min-aspect-ratio: 11/10)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page = 1;
  let mode = 'book';
  let visible = [];

  reader.querySelector('a[download]').href = links[0].href;
  document.body.append(reader);

  function sheet(number) {
    const face = document.createElement('div');
    face.className = 'reader-sheet';
    face.dataset.page = number;
    face.dataset.side = number % 2 ? 'right' : 'left';
    const image = new Image(1584, 2240);
    image.alt = ''; // Full text and chart data are provided alongside the book.
    image.draggable = false;
    face.dataset.loading = '';
    image.onload = () => delete face.dataset.loading;
    image.onerror = () => {
      if (!face.isConnected || face.inert) return;
      page = number;
      setMode('text');
    };
    image.src = pageImage(number);
    face.append(image);
    if (number === total) {
      const events = transcript.querySelector('a').cloneNode(true);
      events.className = 'reader-events';
      events.hidden = false;
      face.append(events);
    }
    return face;
  }

  function draw(direction = 0) {
    const spread = wide.matches && mode === 'book';
    // The last turn can still be animating. Take only its destination pages,
    // in reading order regardless of the stacking order of the turning leaf.
    const old = visible.map(number => book.querySelector(`[data-page="${number}"]:not([inert])`)).filter(Boolean);
    const before = book.style.transform;
    const first = spread && page > 1 ? page - page % 2 : page;
    const last = spread && first > 1 && first < total ? first + 1 : first;
    visible = first === last ? [first] : [first, last];

    reader.dataset.mode = mode;
    reader.querySelector('[role="status"]').textContent =
      (first === last ? `Page ${first}` : `Pages ${first}–${last}`) + ` of ${total}`;
    reader.querySelector('.reader-progress').style.setProperty('--progress', last / total);
    if ((first === 1 && document.activeElement === previous) || (last === total && document.activeElement === next)) {
      stage.focus({ preventScroll: true });
    }
    previous.disabled = first === 1;
    next.disabled = last === total;
    text.setAttribute('aria-pressed', mode === 'text');
    zoom.title = mode === 'zoom' ? 'Fit to screen' : 'Zoom in';
    zoom.setAttribute('aria-label', zoom.title);
    transcript.classList.toggle('sr-only', mode !== 'text');
    transcript.querySelector('a').hidden = mode !== 'text';
    sections.forEach((section, index) => { section.hidden = !visible.includes(index + 1); });
    stage.scrollTo(0, 0);

    for (const animation of book.getAnimations({ subtree: true })) animation.cancel();
    book.replaceChildren();
    if (mode === 'text') return;
    book.classList.toggle('reader-spread', spread);
    // The spine stays centred on inside spreads. Move it to the edge for either cover.
    const shift = !spread ? 0 : first === 1 ? -25 : last === total ? 25 : 0;
    book.style.transform = `translateX(${shift}%)`;
    const current = visible.map(sheet);
    book.append(...current);
    // Warm only the next turn, after the current pages have been requested.
    for (let i = last + 1; i <= Math.min(total, last + (spread ? 2 : 1)); i++) {
      const preload = new Image();
      preload.fetchPriority = 'low';
      preload.src = pageImage(i);
    }
    if (direction && old.length && mode === 'book' && !reducedMotion.matches && book.animate) {
      animateTurn(direction, spread, before, old, current);
    }
  }

  function animateTurn(direction, spread, before, old, current) {
    // Keep the outgoing pages underneath the turning leaf. Its two faces
    // rotate around the same spine, with their backs hidden by CSS.
    const forward = direction > 0;
    const outgoing = forward ? old.at(-1) : old[0];
    const incoming = forward ? current[0] : current.at(-1);
    const timing = { duration: spread ? 540 : 380, easing: 'cubic-bezier(.35,0,.25,1)' };
    const flat = { transform: 'rotateY(0deg)', filter: 'brightness(1)' };
    const folded = { transform: `rotateY(${spread ? -180 * direction : -105}deg)`, filter: 'brightness(.68)' };
    if (spread) {
      book.animate([{ transform: before }, { transform: book.style.transform }], timing);
      book.append(...old, incoming);
      incoming.animate([{ ...folded, transform: `rotateY(${180 * direction}deg)` }, flat], timing);
    } else if (forward) {
      book.append(outgoing);
    } else {
      book.prepend(outgoing);
    }
    old.forEach(face => face.inert = true);
    const turn = !spread && !forward
      ? incoming.animate([folded, flat], timing)
      : outgoing.animate([flat, folded], { ...timing, fill: 'forwards' });
    turn.onfinish = () => old.forEach(face => face.remove());
  }

  function move(direction) {
    const target = (direction > 0 ? visible.at(-1) : visible[0]) + direction;
    if (target < 1 || target > total) return;
    page = target;
    draw(direction);
  }

  function setMode(value) {
    mode = value;
    draw();
  }

  previous.onclick = () => move(-1);
  next.onclick = () => move(1);
  text.onclick = () => setMode(mode === 'text' ? 'book' : 'text');
  function toggleZoom() {
    setMode(mode === 'zoom' ? 'book' : 'zoom');
  }
  zoom.onclick = toggleZoom;
  book.onclick = event => {
    const face = event.target.closest('.reader-sheet');
    if (!face || event.target.closest('a')) return;
    const bounds = face.getBoundingClientRect();
    page = Number(face.dataset.page);
    toggleZoom();
    if (mode === 'zoom') {
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      stage.scrollTo(x * book.clientWidth - stage.clientWidth / 2, y * book.clientHeight - stage.clientHeight / 2);
    }
  };
  reader.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') move(-1);
    else if (event.key === 'ArrowRight') move(1);
    else if (event.key === 'Home' || event.key === 'End') {
      page = event.key === 'Home' ? 1 : total;
      draw();
    } else return;
    event.preventDefault();
  };

  let touch;
  stage.ontouchstart = event => {
    touch = event.touches.length === 1 && mode === 'book' ? event.touches[0] : null;
  };
  stage.ontouchend = event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      event.preventDefault();
      move(dx < 0 ? 1 : -1);
    }
    touch = null;
  };
  wide.addEventListener('change', () => { if (reader.open) draw(); });

  function syncReader() {
    if (location.hash === '#reader') {
      reader.showModal();
      draw();
    } else if (reader.open) reader.close();
  }
  for (const link of links) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState({ surveyReader: true }, '', '#reader');
      syncReader();
    });
  }
  reader.querySelector('[data-close]').onclick = () => reader.close();
  reader.onclose = () => {
    book.replaceChildren();
    if (location.hash !== '#reader') return;
    if (history.state?.surveyReader) history.back();
    else history.replaceState(history.state, '', location.pathname + location.search);
  };
  window.addEventListener('hashchange', syncReader);
  syncReader();
}

document.addEventListener('DOMContentLoaded', () => {
  const mainContent = document.querySelector('.main-content');
  if (!mainContent) return;

  const TRANSITION_MS = 600;
  const FADE_OUT_MS = 450;
  const FADE_IN_MS = 940; // longest stagger delay (420) + the fade (520)
  const startedExpanded = mainContent.classList.contains('default-expanded');
  let leaving = false;
  let scrollBeforeLeaving = 0;

  function contentChildren() {
    // #navSentinel stays: hiding it makes nav-sticky.js think the page has
    // scrolled, which draws the line under the navbar.
    return Array.from(mainContent.children).filter(child =>
      !child.classList.contains('navigation') && child.id !== 'navSentinel');
  }

  // Hidden, not removed: removing it would shorten the page and make the
  // scroll position jump.
  function hideContent() {
    contentChildren().forEach(child => { child.style.visibility = 'hidden'; });
  }

  function fadeOutContent() {
    contentChildren().forEach(child => { child.classList.add('page-leaving'); });
  }

  // Mirrors the .reveal > * stagger used for on-load content, just driven
  // from JS so it can be applied to whatever a given page's top-level
  // content happens to be, not just the homepage's hero markup.
  function fadeInContent() {
    contentChildren().forEach((child, i) => {
      child.style.animation = 'fadeInUp 520ms cubic-bezier(0.2, 0, 0, 1) forwards';
      child.style.animationDelay = `${Math.min(i, 4) * 90 + 60}ms`;
    });
  }

  // Arrived here via a settled navigation (collapsing out of the expanded
  // layout, or jumping between two normal-layout pages): the header was
  // clamped to wherever the previous page left it before first paint (see
  // baseof.html), so it wouldn't jump. Ease it open/shut to this page's own
  // real height now, measured live so it works no matter how tall either
  // page's header is.
  function settleHeaderIfNeeded() {
    const html = document.documentElement;
    if (!html.classList.contains('is-settling')) return;
    const header = document.querySelector('.header-content');
    if (!header) {
      html.classList.remove('is-settling');
      return;
    }

    // Briefly lift the clamp to read the header's true natural height (with
    // its real min-height back in play), then re-clamp before the browser
    // gets a chance to paint -- this is all synchronous, so nothing flashes.
    html.classList.remove('is-settling');
    const targetHeight = header.getBoundingClientRect().height;
    html.classList.add('is-settling');

    const startHeight = header.getBoundingClientRect().height;
    header.style.height = startHeight + 'px';
    header.style.transition = `height ${TRANSITION_MS}ms ease`;

    // A single rAF isn't reliable here -- the browser can still coalesce the
    // startHeight write with the next one before ever painting it, skipping
    // the transition entirely. Forcing layout and waiting two frames
    // guarantees the start state is actually committed first.
    let settled = false;
    header.offsetHeight;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // A backgrounded/throttled tab can delay this past the cleanup
        // below -- skip it rather than re-apply a now-stale height.
        if (settled) return;
        header.style.height = targetHeight + 'px';
      });
    });

    setTimeout(() => {
      settled = true;
      header.style.height = '';
      header.style.transition = '';
      html.classList.remove('is-settling');
      html.style.removeProperty('--settle-start-height');
    }, TRANSITION_MS);
  }

  // Companion to settleHeaderIfNeeded(): fades this page's own content in
  // (only set when leaving via transitionWithinA -- collapsing out of the
  // expanded layout doesn't need it, since that content is already visible).
  function revealContentIfNeeded() {
    const html = document.documentElement;
    if (!html.classList.contains('is-page-fading')) return;
    fadeInContent();
    clearFadeIn();
  }

  // Waits for the last staggered piece to finish, so none of them snaps in.
  function clearFadeIn() {
    setTimeout(() => {
      document.documentElement.classList.remove('is-page-fading');
      contentChildren().forEach(child => {
        child.style.animation = '';
        child.style.animationDelay = '';
      });
    }, FADE_IN_MS);
  }

  // A case study's cover has no height until it loads, so wait for it (briefly)
  // before measuring where the header has to ease to.
  const loadingCovers = Array.from(document.querySelectorAll('.header-content img'))
    .filter(img => !img.complete);
  if (loadingCovers.length) {
    Promise.race([
      Promise.all(loadingCovers.map(img => new Promise(done => {
        img.addEventListener('load', done);
        img.addEventListener('error', done);
      }))),
      new Promise(done => setTimeout(done, 600)),
    ]).then(settleHeaderIfNeeded);
  } else {
    settleHeaderIfNeeded();
  }
  revealContentIfNeeded();

  // Pages change from wherever you are: no scrolling back to the top first. The
  // one exception is the footer, which the next page won't have on screen, so
  // scroll just far enough for the card to fill the window again.
  // Returns where the scroll will end up.
  function scrollFooterAway() {
    const footerShowing = window.innerHeight - mainContent.getBoundingClientRect().bottom;
    if (footerShowing <= 0) return window.scrollY;
    const target = Math.max(0, window.scrollY - footerShowing);
    window.scrollTo({ top: target, behavior: 'smooth' });
    return target;
  }

  // How much of the header is on screen at that scroll position: this is where
  // the card's top edge sits, and where the next page has to start from.
  function visibleHeader(scroll) {
    const header = document.querySelector('.header-content');
    return header ? Math.max(0, header.getBoundingClientRect().height - scroll) : 0;
  }

  // Waits for the animation, and for any footer scroll to arrive.
  function navigateAfter(href, delay, scroll) {
    const start = Date.now();
    setTimeout(function go() {
      if (Math.abs(window.scrollY - scroll) > 1 && Date.now() - start < 1200) setTimeout(go, 30);
      else window.location.href = href;
    }, delay);
  }

  // Layout A -> layout B: slide the card up over as much of the header as is
  // showing (none, if scrolled past it: the card just widens where it is).
  function expandTo(href) {
    const scroll = scrollFooterAway();
    const shift = visibleHeader(scroll);

    hideContent();
    mainContent.style.setProperty('--expand-shift', `-${shift}px`);
    mainContent.classList.add('expanded');
    navigateAfter(href, TRANSITION_MS, scroll);
  }

  // Layout B -> anywhere: layout B has no header, so the destination grows
  // its own header open from 0 (see settleHeaderIfNeeded).
  function collapseTo(href) {
    hideContent();
    mainContent.classList.remove('default-expanded');
    sessionStorage.setItem('siteSettle', '0');
    navigateAfter(href, TRANSITION_MS, window.scrollY);
  }

  // Layout A -> layout A: both pages have a header, possibly at different
  // heights, and both have their own content. Fade this page's content out,
  // tell the destination exactly where this page's header currently sits,
  // and let it ease open/shut to its own real height while its content
  // fades in behind it.
  function transitionWithinA(href) {
    const scroll = scrollFooterAway();

    fadeOutContent();
    sessionStorage.setItem('siteSettle', String(Math.round(visibleHeader(scroll))));
    sessionStorage.setItem('sitePageFade', '1');
    navigateAfter(href, FADE_OUT_MS, scroll);
  }

  // The navbar, links inside the card (projects, essays, "back to work") and
  // the footer.
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('.main-content a[href], footer a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;

    // Only other pages of this site: not mail, files or jumps within the page.
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || /\.[a-z0-9]+$/i.test(url.pathname)) return;
    if (!link.closest('.navigation') && url.pathname === window.location.pathname) return;

    e.preventDefault();
    if (leaving) return;
    leaving = true;
    scrollBeforeLeaving = window.scrollY;
    mainContent.classList.add('is-leaving'); // fades out the navbar line

    const href = link.href;
    const toExpanded = link.hasAttribute('data-expand') ||
      (window.siteFullPages || []).includes(url.pathname.replace(/\/?$/, '/'));

    if (mainContent.classList.contains('default-expanded')) {
      // To another expanded page: nothing to animate, just go.
      if (toExpanded) window.location.href = href;
      else collapseTo(href);
    } else if (toExpanded) {
      expandTo(href);
    } else {
      transitionWithinA(href);
    }
  });

  // Back/forward restores this page as it was left, mid-exit: put its content
  // and card back.
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    sessionStorage.removeItem('siteSettle');
    sessionStorage.removeItem('sitePageFade');
    contentChildren().forEach(child => {
      child.style.visibility = '';
      child.classList.remove('page-leaving');
    });
    mainContent.classList.remove('is-leaving');
    if (startedExpanded) {
      mainContent.style.transition = 'none';
      mainContent.classList.add('default-expanded');
      mainContent.offsetHeight;
      mainContent.style.transition = '';
    }
    mainContent.classList.remove('expanded'); // slides back down
    mainContent.style.removeProperty('--expand-shift');
    window.scrollTo({ top: scrollBeforeLeaving, behavior: 'instant' });
    fadeInContent();
    clearFadeIn();
  });
});

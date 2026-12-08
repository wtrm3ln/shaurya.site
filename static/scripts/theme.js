// Keeps text readable against whatever colour the page happens to be.
//
//  1. Footer text sits straight on the coloured page (not on the card), and
//     that colour varies: random themes on the home page, a per-project
//     bgColor on case studies (some very dark). The footer ink is picked so it
//     always clears the contrast target, preferring the page's own secondary
//     colour when that is already readable.
//  2. Links (and everything else drawn in the page's primary colour: selected
//     text, badges, hover states) are held to WCAG AAA, 7:1, against every
//     background they can sit on. The theme colour is darkened (light mode) or
//     lightened (dark mode) just enough, keeping its hue; colours that already
//     clear 7:1 are left exactly as they are.
//
// Re-runs whenever the theme colour changes (scroller.js sets it when the
// header is pulled) and whenever dark mode switches on or off.
(function () {
  var root = document.documentElement;

  // WCAG AAA for normal-size text. Footer ink can only be the theme's own
  // darks and lights, so on a mid-tone page the best of them is used if none
  // reaches 7.
  var FOOTER_TARGET = 7;
  var LINK_TARGET = 7;
  // The blends global.css puts behind highlighted / hovered links and badges
  // in dark mode (color-mix(link N%, black)); in light mode a badge is the link
  // colour at 16% over the card.
  var HOVER_MIX = 0.16, ACTIVE_MIX = 0.28, BADGE_MIX = 0.16;

  // A hidden element lets the browser resolve any CSS colour (including
  // var(--themed-primary)) to plain rgb() for us.
  var probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
  root.appendChild(probe);

  // Colours like color-mix() come back from getComputedStyle in the modern
  // color(srgb ...) form, so a 1x1 canvas does the final conversion to rgb.
  var px = document.createElement('canvas');
  px.width = px.height = 1;
  var pxCtx = px.getContext('2d', { willReadFrequently: true });

  function resolve(value) {
    probe.style.color = '';
    probe.style.color = value;
    var computed = getComputedStyle(probe).color;
    if (!computed) return null;
    pxCtx.clearRect(0, 0, 1, 1);
    pxCtx.fillStyle = '#000';
    pxCtx.fillStyle = computed;
    pxCtx.fillRect(0, 0, 1, 1);
    var d = pxCtx.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2] };
  }

  function luminance(c) {
    var ch = [c.r, c.g, c.b].map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function css(c) {
    return 'rgb(' + Math.round(c.r) + ',' + Math.round(c.g) + ',' + Math.round(c.b) + ')';
  }

  function rgbToHsl(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h, s: s, l: l };
  }

  function hslToRgb(c) {
    function hue(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    if (c.s === 0) return { r: c.l * 255, g: c.l * 255, b: c.l * 255 };
    var q = c.l < 0.5 ? c.l * (1 + c.s) : c.l + c.s - c.l * c.s;
    var p = 2 * c.l - q;
    return { r: hue(p, q, c.h + 1 / 3) * 255, g: hue(p, q, c.h) * 255, b: hue(p, q, c.h - 1 / 3) * 255 };
  }

  function syncFooterInk() {
    if (!document.body) return; // still in <head>; runs again once it exists
    var bg = resolve(getComputedStyle(document.body).backgroundColor);
    if (!bg) return;

    // The page's own pairing first, then the theme's darks and lights.
    var candidates = ['var(--themed-secondary)', 'var(--dark)', 'var(--light)', 'var(--black)', 'var(--white)']
      .map(function (v) { return { value: v, rgb: resolve(v) }; })
      .filter(function (c) { return c.rgb; });

    var pick = null;
    for (var i = 0; i < candidates.length; i++) {
      if (contrast(candidates[i].rgb, bg) >= FOOTER_TARGET) { pick = candidates[i]; break; }
    }
    if (!pick) {
      // Nothing clears the bar (a mid-tone page): take the strongest.
      pick = candidates.reduce(function (best, c) {
        return contrast(c.rgb, bg) > contrast(best.rgb, bg) ? c : best;
      }, candidates[0]);
    }
    root.style.setProperty('--footer-ink', pick.value);
  }

  // color-mix(in srgb, a pct%, b): a plain per-channel blend.
  function mix(a, b, pct) {
    return {
      r: a.r * pct + b.r * (1 - pct),
      g: a.g * pct + b.g * (1 - pct),
      b: a.b * pct + b.b * (1 - pct)
    };
  }

  function syncLink() {
    var dark = root.getAttribute('data-theme') === 'dark';
    var surface = resolve('var(--surface)');
    var raised = resolve('var(--raised)');
    var base = resolve('var(--link-base)');
    if (!surface || !raised || !base) return;
    var black = { r: 0, g: 0, b: 0 };

    // Every background the link colour can end up on.
    var lightHover = resolve('var(--yellow-10)');
    var lightActive = resolve('var(--yellow-20)');
    function backgrounds(link) {
      return [
        surface,
        raised,
        dark ? mix(link, black, HOVER_MIX) : lightHover,
        dark ? mix(link, black, ACTIVE_MIX) : lightActive,
        dark ? mix(link, black, BADGE_MIX) : mix(link, surface, BADGE_MIX)
      ];
    }
    function worst(link) {
      return backgrounds(link).reduce(function (min, bg) {
        return Math.min(min, contrast(link, bg));
      }, Infinity);
    }

    if (worst(base) >= LINK_TARGET) {
      root.style.removeProperty('--link');
      return;
    }
    // Same hue and saturation; only lightness moves: up on the dark card,
    // down on the light one.
    var hsl = rgbToHsl(base);
    var step = dark ? 0.005 : -0.005;
    var current = base;
    for (var i = 0; i < 200 && worst(current) < LINK_TARGET && hsl.l + step > 0 && hsl.l + step < 1; i++) {
      hsl.l += step;
      current = hslToRgb(hsl);
    }
    root.style.setProperty('--link', css(current));
  }

  var pending = false;
  function sync() {
    if (pending) return;
    pending = true;
    // A microtask, not a frame: the colours are tiny to work out and a hidden
    // tab never runs animation frames, which would leave them stale.
    Promise.resolve().then(function () {
      pending = false;
      syncFooterInk();
      syncLink();
    });
  }

  // Our own writes to --footer-ink / --link also touch the style attribute, so
  // only react when the inputs actually change.
  var last = '';
  new MutationObserver(function () {
    var cs = getComputedStyle(root);
    var key = [
      root.getAttribute('data-theme'),
      cs.getPropertyValue('--themed-primary'),
      cs.getPropertyValue('--themed-secondary')
    ].join('|');
    if (key !== last) { last = key; sync(); }
  }).observe(root, { attributes: true, attributeFilter: ['style', 'data-theme'] });

  syncLink();
  document.addEventListener('DOMContentLoaded', syncFooterInk);
})();

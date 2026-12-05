/* analog-digital-circuit geometry lint.
 * Injected by render_png.py in the probe pass. Exposes window.__adcLint().
 * All coordinates reported in the ROOT <svg> user space (what you typed).
 *
 * Checks
 *   WARN text-over-wire      label bbox crosses a .wire* segment or an .ic border
 *   WARN text-over-comp      external label crosses a <use> component body
 *   WARN text-overlap        two labels overlap
 *   WARN wire-over-comp      user wire crosses a component body or .ic interior
 *   WARN detour-wire         open wire takes a long U-turn detour (>220px beyond Manhattan dist)
 *   WARN long-wire           bare point-to-point wire span >=360px (no intermediate dots)
 *   WARN wire-crossings      single wire crosses >=4 other orthogonal wires
 *   WARN junction-no-dot     >=3 wire directions meet at a point without a dot
 *   WARN dot-not-junction    junction dot where only 1-2 wire directions meet
 *   WARN dangling-end        wire end touching nothing (no wire/part/terminal/label)
 *   WARN slashed-zero        Consolas/Cascadia used for text (0 renders like ø)
 *   INFO raw-underscore      literal "_" subscript (e.g. R_L) instead of <tspan class="sub"> / Unicode
 *   INFO off-grid            wire end-points not on the 5px grid (excluding bubble edges)
 */
(function () {
  var TOL = 1.2;         // px tolerance for "point lies on segment"
  var DOT_R = 3.6;       // a junction dot must be this close to the junction
  var NEAR = 2.2;        // dangling: distance to other geometry that counts as "connected"

  function inlineUses(svg) {
    // Replace <use href="#sym"> with an equivalent <g> so geometry is real DOM.
    var uses = Array.prototype.slice.call(svg.querySelectorAll('use'));
    uses.forEach(function (u) {
      if (u.closest('defs,symbol,marker')) return;
      var ref = u.getAttribute('href') || u.getAttribute('xlink:href');
      if (!ref || ref[0] !== '#') return;
      var sym = document.getElementById(ref.slice(1));
      if (!sym) return;
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      var tf = (u.getAttribute('transform') || '') + ' translate(' +
               (parseFloat(u.getAttribute('x')) || 0) + ',' + (parseFloat(u.getAttribute('y')) || 0) + ')';
      g.setAttribute('transform', tf.trim());
      ['class', 'style'].forEach(function (a) { if (u.hasAttribute(a)) g.setAttribute(a, u.getAttribute(a)); });
      g.setAttribute('data-adc-sym', ref.slice(1));
      Array.prototype.forEach.call(sym.childNodes, function (c) { g.appendChild(c.cloneNode(true)); });
      u.parentNode.replaceChild(g, u);
    });
  }
  window.__adcInlineUses = inlineUses;

  function mk(root) {
    var inv = root.getScreenCTM().inverse();
    return function (el) { return inv.multiply(el.getScreenCTM()); };
  }
  function tp(m, x, y) { return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f }; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fmt(p) { return '(' + r1(p.x) + ',' + r1(p.y) + ')'; }
  function inDefs(el) { return !!el.closest('defs,symbol,marker,clipPath,mask,pattern'); }
  function isWire(el) { return /(^|\s)wire/.test(el.getAttribute('class') || ''); }
  function desc(el) {
    var s = '<' + el.tagName.toLowerCase();
    var c = el.getAttribute('class'); if (c) s += ' class="' + c + '"';
    var g = el.closest('[data-adc-sym]'); if (g) s += ' in #' + g.getAttribute('data-adc-sym');
    return s + '>';
  }

  function pathPoints(d) {
    // straight-only path parser (M L H V Z, abs/rel). Returns null if curves present.
    if (/[CcSsQqTtAa]/.test(d)) return null;
    var toks = d.match(/[MLHVZmlhvz]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
    var subs = [], cur = null, x = 0, y = 0, cmd = 'M', i = 0, sx = 0, sy = 0;
    while (i < toks.length) {
      if (/[A-Za-z]/.test(toks[i])) { cmd = toks[i++]; if (/[Zz]/.test(cmd)) { if (cur) cur.push({ x: sx, y: sy }); continue; } }
      var rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === 'M' || C === 'L') {
        var nx = +toks[i++], ny = +toks[i++];
        x = rel ? x + nx : nx; y = rel ? y + ny : ny;
        if (C === 'M') { cur = []; subs.push(cur); sx = x; sy = y; cmd = rel ? 'l' : 'L'; }
        cur.push({ x: x, y: y });
      } else if (C === 'H') { var h = +toks[i++]; x = rel ? x + h : h; cur.push({ x: x, y: y }); }
      else if (C === 'V') { var v = +toks[i++]; y = rel ? y + v : v; cur.push({ x: x, y: y }); }
      else i++;
    }
    return subs;
  }

  function localPolys(el) {
    // list of polylines (arrays of points) in element-local coords; closed shapes repeat first point
    var t = el.tagName.toLowerCase(), A = function (n) { return parseFloat(el.getAttribute(n)) || 0; };
    if (t === 'line') return [[{ x: A('x1'), y: A('y1') }, { x: A('x2'), y: A('y2') }]];
    if (t === 'polyline' || t === 'polygon') {
      var pts = Array.prototype.map.call(el.points, function (p) { return { x: p.x, y: p.y }; });
      if (t === 'polygon' && pts.length) pts.push(pts[0]);
      return [pts];
    }
    if (t === 'rect') {
      var x = A('x'), y = A('y'), w = A('width'), h = A('height');
      return [[{ x: x, y: y }, { x: x + w, y: y }, { x: x + w, y: y + h }, { x: x, y: y + h }, { x: x, y: y }]];
    }
    if (t === 'path') {
      var s = pathPoints(el.getAttribute('d') || '');
      if (s) return s;
      var L = el.getTotalLength(), n = Math.min(240, Math.max(8, Math.ceil(L / 2))), out = [];
      for (var i = 0; i <= n; i++) { var p = el.getPointAtLength(L * i / n); out.push({ x: p.x, y: p.y }); }
      return [out];
    }
    return [];
  }

  function segDist(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    var t = L2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    var qx = a.x + t * dx, qy = a.y + t * dy;
    return { d: Math.hypot(p.x - qx, p.y - qy), t: t };
  }
  function segRect(a, b, r) {
    // Liang-Barsky clip test: does segment a-b intersect rect r?
    var t0 = 0, t1 = 1, dx = b.x - a.x, dy = b.y - a.y;
    var P = [-dx, dx, -dy, dy], Q = [a.x - r.x0, r.x1 - a.x, a.y - r.y0, r.y1 - a.y];
    for (var i = 0; i < 4; i++) {
      if (P[i] === 0) { if (Q[i] < 0) return false; }
      else { var t = Q[i] / P[i]; if (P[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
    }
    return true;
  }
  function rectDist(p, r) {
    var dx = Math.max(r.x0 - p.x, 0, p.x - r.x1), dy = Math.max(r.y0 - p.y, 0, p.y - r.y1);
    return Math.hypot(dx, dy);
  }
  function addDir(dirs, dx, dy) {
    var L = Math.hypot(dx, dy); if (L < 0.5) return;
    dx /= L; dy /= L;
    for (var i = 0; i < dirs.length; i++) if (dirs[i].x * dx + dirs[i].y * dy > 0.985) return;
    dirs.push({ x: dx, y: dy });
  }

  function lintSvg(root, issues, stats, idx) {
    var M = mk(root);
    var tag = idx > 0 ? '[svg#' + (idx + 1) + '] ' : '';
    var all = Array.prototype.filter.call(
      root.querySelectorAll('line,polyline,polygon,rect,path,circle,ellipse,text'),
      function (e) { return !inDefs(e) && !e.closest('[data-adc-ignore]'); });

    var segs = [], geoms = [], texts = [], dots = [], circles = [], wireEnds = [], userChains = [];
    var symBoxes = [], icBoxes = [], hasCircuitParts = false;
    var IGNORED_SYMS = { gnd: 1, term: 1, dot: 1, clk: 1 };

    // Collect tight body bounding boxes for <use> symbols and .ic boxes
    Array.prototype.forEach.call(root.querySelectorAll('[data-adc-sym]'), function (g) {
      if (inDefs(g) || g.closest('[data-adc-ignore]')) return;
      var sid = g.getAttribute('data-adc-sym');
      if (!IGNORED_SYMS[sid]) hasCircuitParts = true;
      if (IGNORED_SYMS[sid]) return;
      var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, found = false;
      Array.prototype.forEach.call(g.querySelectorAll('rect,polygon,circle,ellipse,path,line'), function (ch) {
        var ct = ch.tagName.toLowerCase();
        if (isWire(ch) && ct !== 'rect' && ct !== 'polygon') return;
        if (ct === 'line' && (parseFloat(ch.getAttribute('stroke-width')) || 0) < 2) return;
        var cm = M(ch);
        if (ct === 'circle' || ct === 'ellipse') {
          var ccx = parseFloat(ch.getAttribute('cx')) || 0, ccy = parseFloat(ch.getAttribute('cy')) || 0;
          var crr = parseFloat(ch.getAttribute('r') || ch.getAttribute('rx')) || 0;
          if (crr < 4.5) return;
          var cp = tp(cm, ccx, ccy), cr = crr * Math.hypot(cm.a, cm.b);
          x0 = Math.min(x0, cp.x - cr); x1 = Math.max(x1, cp.x + cr);
          y0 = Math.min(y0, cp.y - cr); y1 = Math.max(y1, cp.y + cr);
          found = true;
          return;
        }
        localPolys(ch).forEach(function (pl) {
          pl.forEach(function (q) {
            var p = tp(cm, q.x, q.y);
            x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
            y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
            found = true;
          });
        });
      });
      if (found) {
        var pad = Math.min(2, Math.max(0.8, Math.min(x1 - x0, y1 - y0) * 0.18));
        symBoxes.push({ id: sid, el: g, box: { x0: x0 + pad, y0: y0 + pad, x1: x1 - pad, y1: y1 - pad } });
      }
    });

    all.forEach(function (el) {
      var t = el.tagName.toLowerCase(), m = M(el), cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (t === 'text') {
        var txt = (el.textContent || '').trim(); if (!txt) return;
        var b = el.getBBox();
        var c = [tp(m, b.x, b.y), tp(m, b.x + b.width, b.y), tp(m, b.x, b.y + b.height), tp(m, b.x + b.width, b.y + b.height)];
        var r = { x0: Math.min.apply(0, c.map(function (q) { return q.x; })), x1: Math.max.apply(0, c.map(function (q) { return q.x; })),
                  y0: Math.min.apply(0, c.map(function (q) { return q.y; })), y1: Math.max.apply(0, c.map(function (q) { return q.y; })) };
        var h = r.y1 - r.y0;
        var core = { x0: r.x0 + 1, x1: r.x1 - 1, y0: r.y0 + 0.24 * h, y1: r.y1 - 0.22 * h };
        texts.push({ el: el, txt: txt.length > 18 ? txt.slice(0, 18) + '…' : txt, full: txt, box: r, core: core });
        var ff = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (/consolas|cascadia/i.test(ff)) issues.push({ level: 'WARN', kind: 'slashed-zero', msg: tag + 'text "' + txt + '" uses ' + ff + ' (slashed zero)' });
        if (!el.closest('[data-lint="skip"]') && /[A-Za-z0-9]_[A-Za-z0-9{]/.test(txt))
          issues.push({ level: 'INFO', kind: 'raw-underscore', msg: tag + 'text "' + txt + '" has raw "_" (use <tspan class="sub"> or Unicode)' });
        return;
      }
      if (t === 'circle' || t === 'ellipse') {
        var cx = parseFloat(el.getAttribute('cx')) || 0, cy = parseFloat(el.getAttribute('cy')) || 0;
        var rr = parseFloat(el.getAttribute('r') || el.getAttribute('rx')) || 0;
        var p = tp(m, cx, cy), sc = Math.hypot(m.a, m.b), R = rr * sc;
        var fill = cs.fill;
        var solid = fill && fill !== 'none' && !/rgb\(255,\s*255,\s*255\)|#fff/i.test(fill) && !/rgba\(.*,\s*0\)/.test(fill);
        var c0 = { el: el, p: p, r: R, solid: solid };
        circles.push(c0);
        if (solid && R >= 1.6 && R <= 3.4) dots.push(c0);
        return;
      }
      var polys = localPolys(el).map(function (pl) { return pl.map(function (q) { return tp(m, q.x, q.y); }); });
      geoms.push({ el: el, polys: polys });
      if (/(^|\s)ic(\s|$)/.test(el.getAttribute('class') || '') && !el.closest('[data-adc-sym]')) {
        hasCircuitParts = true;
        polys.forEach(function (pl) {
          var xs = pl.map(function (q) { return q.x; }), ys = pl.map(function (q) { return q.y; });
          icBoxes.push({ id: 'ic', el: el, box: { x0: Math.min.apply(0, xs) + 2, y0: Math.min.apply(0, ys) + 2, x1: Math.max.apply(0, xs) - 2, y1: Math.max.apply(0, ys) - 2 } });
        });
      }
      var wire = isWire(el) && t !== 'rect' && t !== 'polygon';
      var straight = t !== 'path' || pathPoints(el.getAttribute('d') || '');
      // decorative strokes (e.g. the AB/CD corner slash on a K-map) opt out of
      // junction/dangling checks with data-lint="skip"; they still block text.
      var skipWire = el.getAttribute('data-lint') === 'skip';
      if (wire && straight && !skipWire) {
        var me = el.getAttribute('marker-end') || cs.markerEnd, ms = el.getAttribute('marker-start') || cs.markerStart;
        var hasMk = (me && me !== 'none') || (ms && ms !== 'none');
        var inSym = !!el.closest('[data-adc-sym]');
        polys.forEach(function (pl) {
          for (var i = 0; i + 1 < pl.length; i++) segs.push({ el: el, a: pl[i], b: pl[i + 1], user: !inSym && !hasMk });
          if (pl.length >= 2) {
            wireEnds.push({ el: el, p: pl[0], marker: ms && ms !== 'none' });
            wireEnds.push({ el: el, p: pl[pl.length - 1], marker: me && me !== 'none' });
            if (!inSym && !hasMk) userChains.push({ el: el, pts: pl });
          }
        });
      }
    });
    // .ic borders also block text
    var blockers = segs.slice();
    geoms.forEach(function (g) {
      if (/(^|\s)ic(\s|$)/.test(g.el.getAttribute('class') || ''))
        g.polys.forEach(function (pl) { for (var i = 0; i + 1 < pl.length; i++) blockers.push({ el: g.el, a: pl[i], b: pl[i + 1] }); });
    });
    stats.segments += segs.length; stats.texts += texts.length; stats.dots += dots.length;

    // A. text over wire / ic border & text over component body
    texts.forEach(function (T) {
      for (var i = 0; i < blockers.length; i++) {
        var s = blockers[i];
        if (segRect(s.a, s.b, T.core)) {
          issues.push({ level: 'WARN', kind: 'text-over-wire', msg: tag + 'text "' + T.txt + '" @' + fmt({ x: T.box.x0, y: T.box.y1 }) + ' crosses ' + desc(s.el) + ' ' + fmt(s.a) + '-' + fmt(s.b) });
          break;
        }
      }
      if (!T.el.closest('[data-adc-sym]') && !T.el.closest('[data-lint="skip"]')) {
        for (var k = 0; k < symBoxes.length; k++) {
          var cb = symBoxes[k].box;
          if (T.core.x1 > cb.x0 && T.core.x0 < cb.x1 && T.core.y1 > cb.y0 && T.core.y0 < cb.y1) {
            issues.push({ level: 'WARN', kind: 'text-over-comp', msg: tag + 'text "' + T.txt + '" @' + fmt({ x: T.box.x0, y: T.box.y1 }) + ' overlaps #' + symBoxes[k].id + ' body' });
            break;
          }
        }
      }
    });
    // B. text overlap
    for (var i = 0; i < texts.length; i++) for (var j = i + 1; j < texts.length; j++) {
      var A = texts[i].core, B = texts[j].core;
      var ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
      if (ox > 1 && oy > 1 && ox * oy > 4)
        issues.push({ level: 'WARN', kind: 'text-overlap', msg: tag + '"' + texts[i].txt + '" overlaps "' + texts[j].txt + '" near ' + fmt({ x: Math.max(A.x0, B.x0), y: Math.max(A.y0, B.y0) }) });
    }

    function dirsAt(p, tol) {
      var dirs = [];
      segs.forEach(function (s) {
        var r = segDist(p, s.a, s.b); if (r.d > tol) return;
        var da = Math.hypot(p.x - s.a.x, p.y - s.a.y), db = Math.hypot(p.x - s.b.x, p.y - s.b.y);
        if (da > tol) addDir(dirs, s.a.x - p.x, s.a.y - p.y);
        if (db > tol) addDir(dirs, s.b.x - p.x, s.b.y - p.y);
      });
      return dirs;
    }

    // C. junction without dot
    var seen = {};
    segs.forEach(function (s) {
      [s.a, s.b].forEach(function (p) {
        var k = Math.round(p.x * 2) + ',' + Math.round(p.y * 2); if (seen[k]) return; seen[k] = 1;
        var n = dirsAt(p, TOL).length;
        if (n >= 3 && !dots.some(function (d) { return Math.hypot(d.p.x - p.x, d.p.y - p.y) <= DOT_R; }))
          issues.push({ level: 'WARN', kind: 'junction-no-dot', msg: tag + n + ' wires meet at ' + fmt(p) + ' but no junction dot' });
      });
    });
    // D. dot where there is no junction
    dots.forEach(function (d) {
      var n = dirsAt(d.p, Math.max(2.5, d.r)).length;
      if (n === 1 || n === 2)
        issues.push({ level: 'WARN', kind: 'dot-not-junction', msg: tag + 'dot at ' + fmt(d.p) + ' joins only ' + n + ' wire direction(s) (corner / pass-through / end)' });
    });
    // E. dangling ends
    wireEnds.forEach(function (w) {
      if (w.marker) return;
      var p = w.p;
      if (dirsAt(p, TOL).length >= 2) return;
      var ok = segs.some(function (s) { return s.el !== w.el && segDist(p, s.a, s.b).d <= NEAR; }) ||
        geoms.some(function (g) {
          if (g.el === w.el) return false;
          return g.polys.some(function (pl) { for (var i = 0; i + 1 < pl.length; i++) if (segDist(p, pl[i], pl[i + 1]).d <= NEAR) return true; return pl.length === 1 && Math.hypot(pl[0].x - p.x, pl[0].y - p.y) <= NEAR; });
        }) ||
        circles.some(function (c) { var d = Math.hypot(c.p.x - p.x, c.p.y - p.y); return d <= c.r + NEAR; }) ||
        texts.some(function (T) { return rectDist(p, T.box) <= 8; });
      if (!ok) issues.push({ level: 'WARN', kind: 'dangling-end', msg: tag + desc(w.el) + ' ends at ' + fmt(p) + ' touching nothing' });
    });
    // F. off-grid (user-drawn wires only; symbol internals and bubble edges excluded)
    var off = [];
    wireEnds.forEach(function (w) {
      if (w.el.closest('[data-adc-sym]')) return;
      var p = w.p, g = function (v) { return Math.abs(v / 5 - Math.round(v / 5)) > 0.02; };
      if (!g(p.x) && !g(p.y)) return;
      var onBubble = circles.some(function (c) { return !c.solid && Math.abs(Math.hypot(p.x - c.p.x, p.y - c.p.y) - c.r) <= 1.5; });
      if (!onBubble) off.push(fmt(p));
    });
    if (off.length) {
      var uniq = off.filter(function (v, i) { return off.indexOf(v) === i; });
      issues.push({ level: 'INFO', kind: 'off-grid', msg: tag + uniq.length + ' wire end(s) off the 5px grid: ' + uniq.slice(0, 8).join(' ') + (uniq.length > 8 ? ' …' : '') });
    }

    // G. wire-over-comp, detour-wire, long-wire, wire-crossings (circuit diagrams only)
    var compAll = symBoxes.concat(icBoxes);
    if (hasCircuitParts) {
      var uSegs = segs.filter(function (s) { return s.user; });
      // G1. wire over component body / .ic interior
      uSegs.forEach(function (s) {
        for (var k = 0; k < compAll.length; k++) {
          var cb = compAll[k];
          if (segRect(s.a, s.b, cb.box)) {
            issues.push({ level: 'WARN', kind: 'wire-over-comp', msg: tag + desc(s.el) + ' ' + fmt(s.a) + '-' + fmt(s.b) + ' crosses #' + cb.id + ' body' });
            break;
          }
        }
      });

      // Merge connected degree-2 user wire segments into logical chains
      var chainList = userChains.map(function (c) { return { el: c.el, pts: c.pts.slice() }; });
      function samePt(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) <= 1.2; }
      function isMonotoneWave(pts) {
        if (pts.length < 5) return false;
        for (var i = 1; i < pts.length; i++) if (pts[i].x < pts[i - 1].x - 1) return false;
        return true;
      }
      // G2. detour-wire & long-wire on user chains
      function interiorDotCount(pts) {
        var p0 = pts[0], p1 = pts[pts.length - 1];
        return dots.filter(function (d) {
          if (samePt(d.p, p0) || samePt(d.p, p1)) return false;
          for (var i = 0; i + 1 < pts.length; i++) if (segDist(d.p, pts[i], pts[i + 1]).d <= 3.5) return true;
          return false;
        }).length;
      }
      var busEls = new Set();
      chainList.forEach(function (c) {
        var pts = c.pts;
        if (pts.length < 2 || isMonotoneWave(pts)) return;
        var len = 0;
        for (var i = 0; i + 1 < pts.length; i++) len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        var p0 = pts[0], p1 = pts[pts.length - 1];
        var closed = samePt(p0, p1);
        var mDist = Math.abs(p1.x - p0.x) + Math.abs(p1.y - p0.y);
        var iDots = interiorDotCount(pts);
        if (iDots >= 2) busEls.add(c.el);
        if (!closed && pts.length >= 4 && len >= 320 && (len - mDist) >= 220) {
          issues.push({ level: 'WARN', kind: 'detour-wire', msg: tag + desc(c.el) + ' ' + fmt(p0) + '->' + fmt(p1) + ' detours (' + Math.round(len) + 'px vs Manhattan ' + Math.round(mDist) + 'px)' });
        } else if (!closed && len >= 360 && iDots === 0) {
          issues.push({ level: 'WARN', kind: 'long-wire', msg: tag + desc(c.el) + ' ' + fmt(p0) + '->' + fmt(p1) + ' spans ' + Math.round(len) + 'px without intermediate nodes (compact layout or use net stubs)' });
        }
      });

      // G3. excessive orthogonal wire-wire crossings per non-bus user element
      var crossByEl = new Map();
      function isH(s) { return Math.abs(s.a.y - s.b.y) <= 0.8 && Math.abs(s.a.x - s.b.x) > 6; }
      function isV(s) { return Math.abs(s.a.x - s.b.x) <= 0.8 && Math.abs(s.a.y - s.b.y) > 6; }
      for (var i = 0; i < uSegs.length; i++) {
        for (var j = i + 1; j < uSegs.length; j++) {
          var s1 = uSegs[i], s2 = uSegs[j], hs = null, vs = null;
          if (isH(s1) && isV(s2)) { hs = s1; vs = s2; }
          else if (isV(s1) && isH(s2)) { hs = s2; vs = s1; }
          if (!hs) continue;
          var hx0 = Math.min(hs.a.x, hs.b.x) + 3, hx1 = Math.max(hs.a.x, hs.b.x) - 3;
          var vy0 = Math.min(vs.a.y, vs.b.y) + 3, vy1 = Math.max(vs.a.y, vs.b.y) - 3;
          var vx = vs.a.x, hy = hs.a.y;
          if (vx > hx0 && vx < hx1 && hy > vy0 && hy < vy1) {
            var hasDot = dots.some(function (d) { return Math.hypot(d.p.x - vx, d.p.y - hy) <= DOT_R; });
            if (!hasDot) {
              if (!busEls.has(s1.el)) crossByEl.set(s1.el, (crossByEl.get(s1.el) || 0) + 1);
              if (!busEls.has(s2.el)) crossByEl.set(s2.el, (crossByEl.get(s2.el) || 0) + 1);
            }
          }
        }
      }
      var warnedCross = [];
      crossByEl.forEach(function (cnt, el) {
        if (cnt >= 4 && warnedCross.indexOf(el) < 0) {
          warnedCross.push(el);
          issues.push({ level: 'WARN', kind: 'wire-crossings', msg: tag + desc(el) + ' crosses ' + cnt + ' orthogonal wires (route over top with -l gate or use net stubs)' });
        }
      });
    }
  }

  window.__adcLint = function () {
    var issues = [], stats = { segments: 0, texts: 0, dots: 0 };
    // HTML text (title/subtitle) font & raw underscore check
    Array.prototype.forEach.call(document.querySelectorAll('body *:not(svg):not(svg *)'), function (el) {
      if (!el.childNodes.length || el.id === '__adc_out') return;
      var ownText = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join('');
      if (!ownText) return;
      if (/\d/.test(ownText)) {
        var ff = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (/consolas|cascadia/i.test(ff)) issues.push({ level: 'WARN', kind: 'slashed-zero', msg: '<' + el.tagName.toLowerCase() + (el.className ? ' class="' + el.className + '"' : '') + '> uses ' + ff + ' (slashed zero)' });
      }
      if ((el.classList.contains('title') || el.classList.contains('subtitle')) && /[A-Za-z0-9]_[A-Za-z0-9{]/.test(ownText))
        issues.push({ level: 'INFO', kind: 'raw-underscore', msg: '<' + el.tagName.toLowerCase() + ' class="' + el.className + '"> has raw "_" subscript' });
    });
    var roots = Array.prototype.filter.call(document.querySelectorAll('body svg'), function (s) { return s.id !== '__adc_defs' && !s.parentElement.closest('svg'); });
    roots.forEach(function (svg, i) { inlineUses(svg); lintSvg(svg, issues, stats, i); });
    return { issues: issues, stats: stats };
  };
})();

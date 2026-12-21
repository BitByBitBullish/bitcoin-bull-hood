// Bitcoin Bull Hood scene. Pure drawing through a tiny adapter so the same
// scene renders in the browser canvas and in offline preview pictures.
(function (root) {
  "use strict";
  var W = 1280, H = 800;
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * f));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * f));
    var b = Math.min(255, Math.round((n & 255) * f));
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function makeView(camX, camY, zoom, viewW, viewH) {
    var s = 10.9 * (zoom || 1);
    var vw = viewW || W, vh = viewH || H;
    return {
      s: s, vw: vw, vh: vh,
      p: function (x, y, z) {
        var dx = x - camX, dy = y - camY;
        return [vw / 2 + (dx - dy) * 0.866 * s, vh * 0.54 + (dx + dy) * 0.5 * s - (z || 0) * s];
      }
    };
  }
  function poly(g, pts, fill, stroke, lw) {
    g.poly(pts, fill, stroke || null, lw || 1);
  }
  // Axis aligned box: x,y = back-left ground corner, w east, d south, h up.
  function box(g, v, x, y, z, w, d, h, color, opts) {
    opts = opts || {};
    var a = v.p(x, y, z + h), b = v.p(x + w, y, z + h), c = v.p(x + w, y + d, z + h), e = v.p(x, y + d, z + h);
    var c0 = v.p(x + w, y + d, z), e0 = v.p(x, y + d, z), b0 = v.p(x + w, y, z);
    poly(g, [e, c, c0, e0], shade(color, 0.72), "rgba(0,0,0,0.35)");       // south face
    poly(g, [b, c, c0, b0], shade(color, 0.52), "rgba(0,0,0,0.35)");       // east face
    poly(g, [a, b, c, e], opts.top ? shade(opts.top, 1) : shade(color, 1.12), "rgba(0,0,0,0.3)");
    return { a: a, b: b, c: c, e: e };
  }
  function flat(g, v, x, y, w, d, color, z) {
    poly(g, [v.p(x, y, z || 0), v.p(x + w, y, z || 0), v.p(x + w, y + d, z || 0), v.p(x, y + d, z || 0)], color, null);
  }
  function bitcoinMark(g, x, y, size, color) {
    g.text("B", x, y, size, color, "center", "bold");
    var w = size * 0.34, h = size * 0.62;
    g.line(x - w * 0.45, y - h, x - w * 0.45, y + h, color, Math.max(2, size * 0.09));
    g.line(x + w * 0.05, y - h, x + w * 0.05, y + h, color, Math.max(2, size * 0.09));
  }
  var signFocus = null;
  function sign(g, v, x, y, z, text, bg, fg, size) {
    // Declutter: small signs only show when you are in that section.
    if (signFocus && size && size <= 13 && Math.hypot(x - signFocus.x, y - signFocus.y) > 17) return;
    if (signFocus && size && size <= 15 && Math.hypot(x - signFocus.x, y - signFocus.y) > 25) return;
    var p = v.p(x, y, z);
    g.text(text, p[0], p[1], size || 15, fg || "#fff7e0", "center", "bold", bg || "rgba(10,10,16,0.82)");
  }
  function lamp(g, v, x, y, t) {
    var base = v.p(x, y, 0), top = v.p(x, y, 3.4);
    g.line(base[0], base[1], top[0], top[1], "#2b2f3a", 4);
    var flick = 0.85 + 0.15 * Math.sin(t * 7 + x * 3 + y);
    g.circle(top[0], top[1], 15 * flick, "rgba(255,170,40,0.18)");
    g.circle(top[0], top[1], 5, "#ffcf7a");
  }
  function person(g, v, x, y, skin, shirt, pants, hat, bob) {
    var z = bob || 0;
    box(g, v, x - 0.28, y - 0.22, z, 0.24, 0.44, 0.85, pants);
    box(g, v, x + 0.06, y - 0.22, z, 0.24, 0.44, 0.85, pants);
    box(g, v, x - 0.42, y - 0.3, z + 0.85, 0.84, 0.6, 0.95, shirt);
    box(g, v, x - 0.42, y - 0.42, z + 1.8, 0.84, 0.84, 0.8, skin);
    if (hat) box(g, v, x - 0.5, y - 0.5, z + 2.58, 1.0, 1.0, 0.22, hat);
    var f = v.p(x, y + 0.45, z + 2.25);
    g.circle(f[0] - 6, f[1], 2.6, "#14100c"); g.circle(f[0] + 6, f[1], 2.6, "#14100c");
  }
  function bullAvatar(g, v, x, y, t, moving) {
    var bob = moving ? Math.abs(Math.sin(t * 10)) * 0.14 : Math.sin(t * 2) * 0.04;
    // Rob's gold Bitcoin Bull, bigger and unmistakable: gold body, big horns,
    // ears, orange eyes, wide muzzle, gold chain with Bitcoin pendant.
    person(g, v, x, y, "#d99b2e", "#b57f22", "#5e3f0e", null, bob);
    var hd = v.p(x, y, bob + 2.75);
    // ears
    g.ellipse(hd[0] - 30, hd[1] + 14, 13, 8, "#b57f22");
    g.ellipse(hd[0] + 30, hd[1] + 14, 13, 8, "#b57f22");
    // big horns
    g.line(hd[0] - 14, hd[1] - 4, hd[0] - 48, hd[1] - 30, "#f3e2b3", 10);
    g.line(hd[0] + 14, hd[1] - 4, hd[0] + 48, hd[1] - 30, "#f3e2b3", 10);
    g.line(hd[0] - 48, hd[1] - 30, hd[0] - 54, hd[1] - 52, "#fff6d8", 7);
    g.line(hd[0] + 48, hd[1] - 30, hd[0] + 54, hd[1] - 52, "#fff6d8", 7);
    // orange eyes with heavy brows
    var ey = v.p(x, y + 0.46, bob + 2.42);
    g.line(ey[0] - 18, ey[1] - 9, ey[0] - 4, ey[1] - 5, "#4a2c10", 5);
    g.line(ey[0] + 18, ey[1] - 9, ey[0] + 4, ey[1] - 5, "#4a2c10", 5);
    g.circle(ey[0] - 11, ey[1], 4.2, "#ff5a2a"); g.circle(ey[0] + 11, ey[1], 4.2, "#ff5a2a");
    // wide muzzle and nostrils
    var mz = v.p(x, y + 0.5, bob + 1.98);
    g.ellipse(mz[0], mz[1], 21, 13, "#e8b45a");
    g.circle(mz[0] - 8, mz[1], 3.2, "#4a2c10"); g.circle(mz[0] + 8, mz[1], 3.2, "#4a2c10");
    // gold chain and big Bitcoin pendant on the chest
    var ch = v.p(x, y + 0.42, bob + 1.72);
    g.line(ch[0] - 20, ch[1] - 16, ch[0], ch[1] + 8, "#ffd27a", 5);
    g.line(ch[0] + 20, ch[1] - 16, ch[0], ch[1] + 8, "#ffd27a", 5);
    var pd = v.p(x, y + 0.42, bob + 1.32);
    g.circle(pd[0], pd[1], 15, "#f7931a"); bitcoinMark(g, pd[0], pd[1] + 1, 18, "#ffffff");
    sign(g, v, x, y, bob + 4.05, "BITCOIN BULL", "rgba(60,35,0,0.85)", "#ffd27a", 14);
  }
  function chargingBull(g, v, x, y, t) {
    var c0 = v.p(x, y, 0);
    var origP = v.p; var vv = { s: v.s, p: function (px, py, pz) { var q = origP(px, py, pz); return [c0[0] + (q[0] - c0[0]) * 1.38, c0[1] + (q[1] - c0[1]) * 1.38]; } };
    v = vv;
    // plinth
    box(g, v, x - 3.4, y - 1.7, 0, 6.8, 3.4, 0.7, "#4a4f5c", { top: "#5d6372" });
    box(g, v, x - 3.0, y - 1.4, 0.7, 6.0, 2.8, 0.35, "#3c414e", { top: "#4c5260" });
    var gold = "#b57f22", dark = "#8a5f16";
    // body, charging east, head low
    box(g, v, x - 2.4, y - 0.95, 2.15, 3.6, 1.9, 1.7, gold, { top: "#d99b2e" });
    box(g, v, x - 2.7, y - 0.8, 2.5, 0.8, 1.6, 1.15, dark);                 // rump
    box(g, v, x + 0.9, y - 1.05, 2.6, 1.1, 2.1, 1.5, gold, { top: "#e5a83a" }); // shoulders hump
    // legs in charge pose
    box(g, v, x + 1.15, y - 0.95, 1.05, 0.55, 0.55, 1.8, dark);
    box(g, v, x + 1.7, y + 0.35, 1.05, 0.55, 0.55, 1.35, gold);
    box(g, v, x - 2.5, y - 0.95, 1.05, 0.55, 0.55, 1.5, gold);
    box(g, v, x - 2.0, y + 0.4, 1.05, 0.55, 0.55, 1.8, dark);
    // head low and forward
    box(g, v, x + 1.9, y - 0.75, 1.75, 1.5, 1.5, 1.35, gold, { top: "#d99b2e" });
    box(g, v, x + 3.2, y - 0.55, 1.55, 0.8, 1.1, 0.9, "#e8b45a");
    var hd = v.p(x + 2.6, y, 3.25);
    g.line(hd[0] - 6, hd[1] - 4, hd[0] - 42, hd[1] - 30, "#f3e2b3", 9);
    g.line(hd[0] + 18, hd[1] + 8, hd[0] + 52, hd[1] - 22, "#f3e2b3", 9);
    g.line(hd[0] - 42, hd[1] - 30, hd[0] - 50, hd[1] - 52, "#fff6d8", 6);
    g.line(hd[0] + 52, hd[1] - 22, hd[0] + 66, hd[1] - 40, "#fff6d8", 6);
    var eye = v.p(x + 3.35, y + 0.35, 2.75);
    g.circle(eye[0], eye[1], 4.5, "#ff5a2a");
    var nos = v.p(x + 3.95, y + 0.2, 1.95);
    g.circle(nos[0], nos[1], 4, "#4a2c10");
    // tail up
    var tb = v.p(x - 2.85, y, 3.5), tt = v.p(x - 3.7, y - 0.4, 4.9 + Math.sin(t * 3) * 0.12);
    g.line(tb[0], tb[1], tt[0], tt[1], dark, 6);
    g.circle(tt[0], tt[1], 9, "#5e3f0e");
    // steam from nostrils
    for (var i = 0; i < 3; i++) {
      var ph = (t * 0.7 + i / 3) % 1;
      g.circle(nos[0] + 14 + ph * 34, nos[1] + 6 + ph * 12, 4 + ph * 9, "rgba(220,228,240," + (0.35 * (1 - ph)) + ")");
    }
    sign(g, v, x, y + 2.1, 0.55, "CHARGING BULL", "rgba(10,10,16,0.8)", "#ffd27a", 14);
  }
  function building(g, v, x, y, w, d, h, color, floors, fireEscape) {
    box(g, v, x, y, 0, w, d, h, color);
    box(g, v, x - 0.25, y - 0.25, h, w + 0.5, d + 0.5, 0.35, shade(color, 0.8));
    var r, c;
    for (r = 0; r < floors; r++) {
      for (c = 0; c < Math.floor(w / 1.5); c++) {
        var lit = ((r * 7 + c * 3 + Math.floor(x)) % 3) !== 0;
        var wp = v.p(x + 0.7 + c * 1.5, y + d, 1.4 + r * ((h - 2) / Math.max(1, floors)));
        g.rect(wp[0] - 6, wp[1] - 11, 12, 17, lit ? "rgba(255,176,66,0.92)" : "rgba(24,30,44,0.95)");
      }
    }
    if (fireEscape) {
      for (r = 0; r < floors; r++) {
        var z = 1.1 + r * ((h - 2) / Math.max(1, floors));
        var p1 = v.p(x + w * 0.55, y + d + 0.55, z), p2 = v.p(x + w * 0.95, y + d + 0.55, z);
        g.line(p1[0], p1[1], p2[0], p2[1], "#22262f", 5);
        g.line(p1[0], p1[1] - 14, p2[0], p2[1] - 14, "#22262f", 3);
        for (var k = 0; k <= 4; k++) {
          var px = p1[0] + (p2[0] - p1[0]) * k / 4;
          g.line(px, p1[1], px, p1[1] - 14, "#22262f", 2);
        }
        if (r < floors - 1) {
          var q = v.p(x + w * 0.95, y + d + 0.55, z + (h - 2) / Math.max(1, floors));
          g.line(p2[0], p2[1], q[0] - (p2[0] - p1[0]) * 0.7, q[1], "#22262f", 4);
        }
      }
    }
  }
  function nyse(g, v, t) {
    var x = -11, y = -17, w = 22, d = 7, h = 10.5;
    box(g, v, x, y, 0, w, d, h, "#8d8574", { top: "#6e6759" });
    // steps
    for (var sIdx = 0; sIdx < 4; sIdx++) {
      box(g, v, x + 1 - sIdx * 0.0, y + d + sIdx * 0.85, 0, w - 2, 0.85, 1.15 - sIdx * 0.28, "#7c7565", { top: "#948c7a" });
    }
    // columns on south face
    for (var i = 0; i < 8; i++) {
      var cx = x + 1.6 + i * 2.68;
      box(g, v, cx, y + d - 0.15, 1.1, 0.95, 0.95, 7.6, "#cfc6ae", { top: "#e6ddc6" });
      box(g, v, cx - 0.14, y + d - 0.29, 8.7, 1.23, 1.23, 0.4, "#ddd2b8");
      box(g, v, cx - 0.14, y + d - 0.29, 0.75, 1.23, 1.23, 0.4, "#b8ae96");
    }
    // entablature + pediment triangle
    box(g, v, x - 0.5, y + d - 0.6, 9.1, w + 1, 1.5, 0.9, "#c9bfa5", { top: "#ded3ba" });
    var pc = v.p(x + w / 2, y + d + 0.2, 10.0);
    poly(g, [[pc[0] - 218, pc[1] + 26], [pc[0] + 218, pc[1] + 26], [pc[0], pc[1] - 104]], "#e9dfc6", "#8a6a2a", 3);
    poly(g, [[pc[0] - 188, pc[1] + 18], [pc[0] + 188, pc[1] + 18], [pc[0], pc[1] - 84]], "#c4b694", null);
    // giant Bitcoin symbol on pediment, glowing
    var bc = [pc[0], pc[1] - 18];
    var pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    g.circle(bc[0], bc[1], 46 * pulse + 12, "rgba(247,147,26,0.20)");
    g.circle(bc[0], bc[1], 34, "#f7931a");
    bitcoinMark(g, bc[0], bc[1] + 2, 50, "#ffffff");
    // orange windows between columns
    for (var wi = 0; wi < 7; wi++) {
      var wp = v.p(x + 3.4 + wi * 2.68, y + d + 0.02, 5.2);
      g.rect(wp[0] - 11, wp[1] - 42, 22, 84, "rgba(255,150,40,0.88)");
      g.line(wp[0], wp[1] - 42, wp[0], wp[1] + 42, "rgba(90,50,10,0.8)", 3);
    }
    // gold trim + sign
    sign(g, v, x + w / 2, y + d + 1.0, 9.55, "BITCOIN STOCK EXCHANGE", "rgba(20,14,4,0.9)", "#ffd27a", 19);
    sign(g, v, x + w / 2 + 6.5, y + d + 3.6, 1.0, "BITCOIN ONLY", "rgba(120,55,0,0.92)", "#ffffff", 16);
    // trading desk cave mouth under steps, east side
    var cave = v.p(x + w - 2.2, y + d + 3.4, 0);
    g.ellipse(cave[0], cave[1] - 16, 34, 30, "#0c0a08");
    g.ellipse(cave[0], cave[1] - 16, 26, 22, "#171208");
    sign(g, v, x + w - 2.2, y + d + 3.6, 2.5, "TRADING DESK CAVE", "rgba(10,10,16,0.85)", "#9fe870", 12);
    var ch = v.p(x + w - 2.2, y + d + 3.55, 1.15);
    g.line(ch[0] - 18, ch[1] + 8, ch[0] - 6, ch[1] - 4, "#39d353", 3);
    g.line(ch[0] - 6, ch[1] - 4, ch[0] + 4, ch[1] + 2, "#39d353", 3);
    g.line(ch[0] + 4, ch[1] + 2, ch[0] + 18, ch[1] - 14, "#39d353", 3);
  }
  function shop(g, v, x, y, w, color, awning, title, sub, titleColor) {
    box(g, v, x, y, 0, w, 4.2, 4.6, color);
    box(g, v, x - 0.2, y + 4.2, 2.55, w + 0.4, 1.5, 0.22, awning, { top: shade(awning, 1.15) });
    var win = v.p(x + w / 2, y + 4.25, 1.35);
    g.rect(win[0] - w * 6.2, win[1] - 26, w * 12.4, 46, "rgba(255,196,96,0.92)");
    g.line(win[0], win[1] - 26, win[0], win[1] + 20, "rgba(60,40,16,0.85)", 4);
    sign(g, v, x + w / 2, y + 4.6, 4.15, title, "rgba(10,10,16,0.88)", titleColor || "#ffe9b0", 16);
    if (sub) sign(g, v, x + w / 2, y + 5.9, 2.15, sub, "rgba(10,10,16,0.78)", "#ffffff", 12);
  }
  function minerHeater(g, v, x, y, t, seed) {
    box(g, v, x - 0.85, y - 0.5, 0, 1.7, 1.0, 1.05, "#39404e", { top: "#4a5262" });
    var fan = v.p(x, y + 0.55, 0.55);
    g.circle(fan[0], fan[1], 13, "#141a24");
    for (var i = 0; i < 3; i++) {
      var a = t * 9 + seed + i * 2.09;
      g.line(fan[0], fan[1], fan[0] + Math.cos(a) * 11, fan[1] + Math.sin(a) * 11, "#8fa3bd", 3);
    }
    g.circle(fan[0] + 17, fan[1] - 12, 3, (Math.sin(t * 4 + seed) > 0 ? "#39d353" : "#14532d"));
    // heat shimmer
    for (var k = 0; k < 2; k++) {
      var ph = (t * 0.55 + seed * 0.13 + k * 0.5) % 1;
      var hp = v.p(x - 0.3 + k * 0.6, y, 1.1 + ph * 1.5);
      g.circle(hp[0] + Math.sin(t * 5 + k * 2) * 4, hp[1], 5 + ph * 8, "rgba(255,140,50," + (0.30 * (1 - ph)) + ")");
    }
  }
  function cart(g, v, x, y, color, title, sub) {
    box(g, v, x - 1.15, y - 0.65, 0.55, 2.3, 1.3, 1.05, "#d8dde6", { top: "#eef1f6" });
    box(g, v, x - 1.35, y - 0.85, 2.45, 2.7, 1.7, 0.18, color, { top: shade(color, 1.15) });
    var p1 = v.p(x - 1.15, y, 0.55), p2 = v.p(x + 1.15, y, 0.55);
    g.line(p1[0], p1[1], p1[0], p1[1] - 34, "#555c6a", 4);
    g.line(p2[0], p2[1], p2[0], p2[1] - 34, "#555c6a", 4);
    var w1 = v.p(x - 0.8, y + 0.7, 0.28), w2 = v.p(x + 0.8, y + 0.7, 0.28);
    g.circle(w1[0], w1[1], 9, "#20242e"); g.circle(w2[0], w2[1], 9, "#20242e");
    sign(g, v, x, y + 0.9, 3.15, title, "rgba(10,10,16,0.88)", "#ffffff", 14);
    if (sub) sign(g, v, x, y + 1.15, 1.25, sub, "rgba(120,55,0,0.9)", "#ffffff", 11);
  }
  function taxi(g, v, x, y, t) {
    box(g, v, x - 2.5, y - 0.95, 0.45, 5.0, 1.9, 0.95, "#f2b705", { top: "#ffd23e" });
    box(g, v, x - 1.45, y - 0.8, 1.4, 2.7, 1.6, 0.85, "#f7c948", { top: "#ffe066" });
    var win = v.p(x, y + 0.85, 1.85);
    g.rect(win[0] - 34, win[1] - 15, 68, 24, "rgba(30,42,60,0.95)");
    var hl = v.p(x + 2.55, y + 0.45, 0.85);
    g.circle(hl[0], hl[1], 20, "rgba(255,230,150,0.30)");
    g.circle(hl[0], hl[1], 6, "#fff3c4");
    [[-1.7, 0.95], [1.7, 0.95], [-1.7, -0.95], [1.7, -0.95]].forEach(function (o) {
      var wp = v.p(x + o[0], y + o[1], 0.42);
      g.circle(wp[0], wp[1], 11, "#161a22"); g.circle(wp[0], wp[1], 5, "#9aa3b2");
    });
    sign(g, v, x, y, 2.75, "TAXI", "rgba(10,10,16,0.88)", "#ffd23e", 13);
    // checker stripe
    for (var i = 0; i < 8; i++) {
      var cp = v.p(x - 2.2 + i * 0.58, y + 0.98, 0.78);
      g.rect(cp[0] - 6, cp[1] - 5, 12, 10, i % 2 ? "#14161c" : "#f5f5f5");
    }
  }
  function stadium(g, v, t) {
    var x = 23.5, y = -15.5;
    // mini Yankee Stadium, background east
    box(g, v, x - 5.5, y - 2.5, 0, 11, 5.5, 4.6, "#7e8894", { top: "#98a2ae" });
    box(g, v, x - 5.9, y - 2.9, 4.6, 11.8, 6.3, 0.55, "#5d6773", { top: "#79838f" });
    // frieze arches
    for (var i = 0; i < 9; i++) {
      var ap = v.p(x - 4.6 + i * 1.15, y + 3.05, 4.35);
      g.ellipse(ap[0], ap[1], 8, 13, "rgba(235,240,246,0.95)");
      g.ellipse(ap[0], ap[1] + 2, 5, 9, "rgba(40,52,68,0.95)");
    }
    // field glimpse on top
    flat(g, v, x - 4.2, y - 1.6, 8.4, 3.6, "#2e7d3b", 5.18);
    flat(g, v, x - 1.4, y - 0.7, 2.8, 1.8, "#c9a86a", 5.22);
    // light towers
    [[-5.2, -2.2], [5.2, -2.2]].forEach(function (o) {
      var b = v.p(x + o[0], y + o[1], 5.1), tp = v.p(x + o[0], y + o[1], 8.6);
      g.line(b[0], b[1], tp[0], tp[1], "#39424e", 5);
      g.circle(tp[0], tp[1], 30, "rgba(255,246,200,0.20)");
      g.rect(tp[0] - 20, tp[1] - 10, 40, 20, "#e8edf2");
      for (var r = 0; r < 2; r++) for (var c = 0; c < 4; c++)
        g.circle(tp[0] - 14 + c * 9, tp[1] - 4 + r * 9, 3, "#fff8d6");
    });
    sign(g, v, x, y + 3.4, 3.1, "YANKEE STADIUM", "rgba(8,18,40,0.92)", "#ffffff", 16);
    var ny = v.p(x, y + 3.2, 1.7);
    g.text("NY", ny[0], ny[1], 30, "#ffffff", "center", "bold", "rgba(8,18,40,0.85)");
  }
  function subway(g, v, t) {
    var x = -20.5, y = 8.0;
    flat(g, v, x - 2.6, y - 1.6, 5.2, 3.4, "#10131a", 0.03);
    for (var i = 0; i < 5; i++) flat(g, v, x - 2.4 + i * 0.15, y - 1.4 + i * 0.62, 4.8 - i * 0.3, 0.4, shade("#3a4150", 1 - i * 0.13), 0.05);
    // rails + green globe lamps
    var r1 = v.p(x - 2.7, y - 1.8, 0.95), r2 = v.p(x - 2.7, y + 2.0, 0.95);
    var r3 = v.p(x + 2.7, y - 1.8, 0.95), r4 = v.p(x + 2.7, y + 2.0, 0.95);
    g.line(r1[0], r1[1], r2[0], r2[1], "#1d6b3a", 5); g.line(r3[0], r3[1], r4[0], r4[1], "#1d6b3a", 5);
    [[-2.7, 2.1], [2.7, 2.1]].forEach(function (o) {
      var b = v.p(x + o[0], y + o[1], 0), tp = v.p(x + o[0], y + o[1], 2.5);
      g.line(b[0], b[1], tp[0], tp[1], "#1d6b3a", 5);
      g.circle(tp[0], tp[1], 24, "rgba(60,255,140,0.16)");
      g.circle(tp[0], tp[1], 10, "#2fae5f");
    });
    sign(g, v, x, y + 2.6, 3.0, "SUBWAY", "rgba(8,40,22,0.92)", "#ffffff", 16);
    sign(g, v, x, y + 2.6, 2.15, "BTC TRAIN TO THE MOON", "rgba(10,10,16,0.85)", "#9fe870", 11);
  }
  function basketball(g, v, t) {
    var x = 18.5, y = 8.0;
    flat(g, v, x - 4.5, y - 3.2, 9, 6.4, "#37404e", 0.04);
    flat(g, v, x - 4.5, y - 3.2, 9, 0.35, "#e8edf2", 0.06);
    flat(g, v, x - 4.5, y + 2.85, 9, 0.35, "#e8edf2", 0.06);
    var ctr = v.p(x, y, 0.07);
    g.ellipse(ctr[0], ctr[1], 42, 21, null, "#e8edf2", 3);
    // hoop
    var pole = v.p(x + 3.9, y, 0), top = v.p(x + 3.9, y, 4.4);
    g.line(pole[0], pole[1], top[0], top[1], "#22262f", 6);
    g.rect(top[0] - 30, top[1] - 26, 60, 40, "rgba(240,244,248,0.94)");
    g.rect(top[0] - 13, top[1] - 8, 26, 20, null, "#e4572e", 3);
    g.ellipse(top[0], top[1] + 18, 14, 6, null, "#e4572e", 4);
    // bouncing ball
    var bounce = Math.abs(Math.sin(t * 3.2)) * 1.5;
    var bp = v.p(x + 1.2, y + 0.8, 0.35 + bounce);
    g.circle(bp[0], bp[1], 13, "#e4572e");
    g.line(bp[0] - 13, bp[1], bp[0] + 13, bp[1], "#7a2d12", 2);
    g.line(bp[0], bp[1] - 13, bp[0], bp[1] + 13, "#7a2d12", 2);
    sign(g, v, x, y - 3.9, 1.2, "STREETBALL", "rgba(10,10,16,0.85)", "#ffffff", 13);
  }
  function graffitiWall(g, v, t) {
    var x = -26.5, y = -11;
    box(g, v, x, y, 0, 10, 1.1, 4.4, "#5a4636");
    // brick lines
    for (var r = 0; r < 5; r++) {
      var p1 = v.p(x, y + 1.12, 0.7 + r * 0.85), p2 = v.p(x + 10, y + 1.12, 0.7 + r * 0.85);
      g.line(p1[0], p1[1], p2[0], p2[1], "rgba(30,20,14,0.55)", 2);
    }
    // chart graffiti, green candles going up
    var base = v.p(x + 0.8, y + 1.25, 0.8);
    var pts = [[0, 0], [26, -14], [44, -6], [70, -34], [92, -26], [122, -62], [146, -54], [178, -96]];
    for (var i = 1; i < pts.length; i++)
      g.line(base[0] + pts[i - 1][0], base[1] + pts[i - 1][1], base[0] + pts[i][0], base[1] + pts[i][1], "#39d353", 6);
    pts.forEach(function (p, i) {
      if (i % 2 === 0) g.rect(base[0] + p[0] - 6, base[1] + p[1] - 12, 12, 24, i % 4 ? "#39d353" : "#ff5a4e");
    });
    var arrow = [base[0] + 178, base[1] - 96];
    g.line(arrow[0], arrow[1], arrow[0] - 20, arrow[1] + 2, "#39d353", 6);
    g.line(arrow[0], arrow[1], arrow[0] - 4, arrow[1] + 20, "#39d353", 6);
    sign(g, v, x + 5, y + 1.6, 4.95, "NUMBER GO UP", "rgba(10,26,12,0.9)", "#9fe870", 17);
    sign(g, v, x + 2.2, y + 1.6, 1.15, "HODL", "rgba(120,55,0,0.9)", "#ffffff", 14);
    sign(g, v, x + 8.1, y + 1.6, 1.15, "BTC ONLY", "rgba(10,10,16,0.88)", "#ffd27a", 14);
  }
  function mural(g, v) {
    var x = 13.5, y = -10.5;
    box(g, v, x, y, 0, 9, 1.1, 5.2, "#463a52");
    var c = v.p(x + 4.5, y + 1.25, 2.9);
    g.circle(c[0], c[1], 52, "rgba(247,147,26,0.25)");
    g.circle(c[0], c[1], 40, "#f7931a");
    bitcoinMark(g, c[0], c[1] + 2, 56, "#ffffff");
    // bull horns mural strokes
    g.line(c[0] - 58, c[1] - 30, c[0] - 96, c[1] - 66, "#ffd27a", 9);
    g.line(c[0] + 58, c[1] - 30, c[0] + 96, c[1] - 66, "#ffd27a", 9);
    sign(g, v, x + 4.5, y + 1.6, 5.75, "BITCOIN BULL HOOD", "rgba(10,10,16,0.9)", "#ffd27a", 18);
    sign(g, v, x + 1.8, y + 1.6, 1.0, "EST. BLOCK 0", "rgba(10,10,16,0.85)", "#ffffff", 12);
    sign(g, v, x + 7.4, y + 1.6, 1.0, "NO SHITCOINS", "rgba(120,20,10,0.9)", "#ffffff", 12);
  }

  function dieFace(g, cx, cy, size, value, angle) {
    var pts = [[-1,-1],[1,-1],[1,1],[-1,1]].map(function (o) {
      var ca = Math.cos(angle), sa = Math.sin(angle);
      return [cx + (o[0]*ca - o[1]*sa) * size/2, cy + (o[0]*sa + o[1]*ca) * size/2];
    });
    poly(g, pts, "#f7f2e2", "#8a7a5a", 2);
    var pips = {1:[[0,0]],2:[[-0.45,-0.45],[0.45,0.45]],3:[[-0.45,-0.45],[0,0],[0.45,0.45]],
      4:[[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]],
      5:[[-0.45,-0.45],[0.45,-0.45],[0,0],[-0.45,0.45],[0.45,0.45]],
      6:[[-0.45,-0.5],[0.45,-0.5],[-0.45,0],[0.45,0],[-0.45,0.5],[0.45,0.5]]}[value] || [[0,0]];
    pips.forEach(function (o) {
      var ca = Math.cos(angle), sa = Math.sin(angle);
      var px = cx + (o[0]*ca - o[1]*sa) * size/2, py = cy + (o[0]*sa + o[1]*ca) * size/2;
      g.circle(px, py, size * 0.11, value === 1 ? "#c23b2e" : "#1c1c22");
    });
  }
  function diceTable(g, v, t, dice, bananas) {
    var x = -9.2, y = 2.8;
    // prime corner table west of the bull plaza
    box(g, v, x - 2.1, y - 1.35, 0, 4.2, 2.7, 0.95, "#4a3421", { top: "#1d6b3a" });
    box(g, v, x - 2.3, y - 1.55, 0.95, 4.6, 3.1, 0.22, "#5d4028", { top: "#23854a" });
    var ctr = v.p(x, y, 1.18);
    g.ellipse(ctr[0], ctr[1], 52, 26, null, "rgba(255,240,200,0.65)", 3);
    var vals = dice && dice.length === 3 ? dice : [4, 5, 6];
    var offs = [[-34, 4, 0.4], [0, -12, -0.3], [34, 6, 0.9]];
    vals.forEach(function (val, i) {
      dieFace(g, ctr[0] + offs[i][0], ctr[1] + offs[i][1], 30, val, offs[i][2] + Math.sin(t * 2 + i) * 0.05);
    });
    // banana stack stakes
    for (var i = 0; i < 4; i++) {
      var bp = v.p(x + 1.75, y + 0.95, 1.25 + i * 0.16);
      g.ellipse(bp[0], bp[1], 13, 6, i % 2 ? "#ffd23e" : "#e8c84a");
    }
    // players round the table
    person(g, v, x - 2.9, y + 0.6, "#8a5a3b", "#7a2e2e", "#2e2a33", "#22262f", Math.sin(t * 3.1) * 0.06);
    person(g, v, x + 2.9, y + 0.7, "#c98a5e", "#2e4a5b", "#33302a", "#c9a227", Math.sin(t * 2.7 + 2) * 0.06);
    person(g, v, x + 0.4, y - 2.3, "#6e4526", "#3f4a3a", "#2a2e33", "#b3392e", Math.sin(t * 3.6 + 4) * 0.06);
    sign(g, v, x, y - 1.9, 4.35, "CEE-LO DICE", "rgba(20,10,30,0.92)", "#ffd27a", 17);
    sign(g, v, x, y + 2.15, 2.5, "4-5-6 INSTANT WIN", "rgba(10,60,25,0.92)", "#ffffff", 13);
    sign(g, v, x - 2.6, y + 2.3, 1.35, "TRIPLES BEAT POINTS", "rgba(10,10,16,0.85)", "#ffffff", 10);
    sign(g, v, x + 2.7, y + 2.3, 1.35, "1-2-3 INSTANT LOSE", "rgba(110,20,12,0.92)", "#ffffff", 10);
    if (bananas !== undefined && bananas !== null)
      sign(g, v, x, y + 2.5, 3.35, "YOUR BANANAS: " + bananas, "rgba(80,55,0,0.92)", "#ffe9b0", 12);
  }

  function yonkersCorner(g, v, t) {
    // Yonkers tribute corner, west side: record shop, street signs, boombox.
    shop(g, v, -26.5, 5.2, 6.5, "#3a2e4a", "#7a2e8f", "YONKERS RECORDS", "DMX • MARY J. BLIGE • THE LOX", "#e8b0ff");
    // vinyl records in the window
    var win = v.p(-23.2, 9.5, 1.5);
    [[-30, "#14141c"], [0, "#1c1c26"], [30, "#14141c"]].forEach(function (o) {
      g.circle(win[0] + o[0], win[1], 14, o[1]);
      g.circle(win[0] + o[0], win[1], 5, "#f7931a");
    });
    sign(g, v, -23.2, 10.4, 3.3, "YONKERS, NY", "rgba(40,16,60,0.92)", "#ffffff", 15);
    sign(g, v, -23.2, 10.6, 2.55, "JADAKISS • STYLES P • SHEEK LOUCH", "rgba(10,10,16,0.88)", "#e8b0ff", 11);
    // street sign pole at the corner
    var poleB = v.p(-17.8, 10.2, 0), poleT = v.p(-17.8, 10.2, 4.6);
    g.line(poleB[0], poleB[1], poleT[0], poleT[1], "#3a4150", 6);
    sign(g, v, -17.8, 10.2, 4.75, "DMX WAY", "rgba(16,70,36,0.95)", "#ffffff", 14);
    sign(g, v, -17.8, 10.35, 4.05, "MARY J. BLIGE BLVD", "rgba(16,70,36,0.95)", "#ffffff", 12);
    sign(g, v, -17.8, 10.5, 3.4, "THE LOX CORNER", "rgba(16,70,36,0.95)", "#ffffff", 12);
    // boombox on the sidewalk, notes rising
    var bb = v.p(-19.6, 11.3, 0.75);
    g.rect(bb[0] - 34, bb[1] - 22, 68, 42, "#2b2f3a");
    g.rect(bb[0] - 34, bb[1] - 22, 68, 42, null, "#12151d", 3);
    g.line(bb[0] - 26, bb[1] - 22, bb[0] - 26, bb[1] - 34, "#12151d", 4);
    g.line(bb[0] + 26, bb[1] - 22, bb[0] + 26, bb[1] - 34, "#12151d", 4);
    g.line(bb[0] - 26, bb[1] - 34, bb[0] + 26, bb[1] - 34, "#12151d", 4);
    [-19, 19].forEach(function (o) {
      var pulse = 1 + Math.sin(t * 6) * 0.08;
      g.circle(bb[0] + o, bb[1] + 2, 14 * pulse, "#14181f");
      g.circle(bb[0] + o, bb[1] + 2, 7 * pulse, "#8fa3bd");
    });
    g.rect(bb[0] - 9, bb[1] - 16, 18, 12, "#e8b0ff");
    for (var n = 0; n < 3; n++) {
      var ph = (t * 0.45 + n / 3) % 1;
      g.text("♪", bb[0] - 18 + n * 18 + Math.sin(t * 3 + n * 2) * 6, bb[1] - 44 - ph * 42, 20, "rgba(232,176,255," + (1 - ph) + ")", "center", "bold");
    }
    person(g, v, -21.2, 11.6, "#6e4526", "#7a2e8f", "#22262f", "#14141c", Math.abs(Math.sin(t * 4.4)) * 0.1);
    sign(g, v, -21.2, 12.5, 3.55, "YONKERS IN THE HOUSE", "rgba(40,16,60,0.9)", "#ffffff", 11);
  }

  function pitbullTribute(g, v, t) {
    // Respectful DMX tribute: pitbull statue and dog house by the Yonkers corner.
    var x = -15.2, y = 12.6;
    // dog house
    box(g, v, x - 1.5, y - 1.1, 0, 3.0, 2.2, 1.9, "#6b4a2f", { top: "#7d5836" });
    var roofL = v.p(x - 1.75, y + 1.25, 1.9), roofR = v.p(x + 1.75, y + 1.25, 1.9), roofA = v.p(x, y + 1.25, 3.15);
    poly(g, [roofL, roofR, roofA], "#8a3b2e", "rgba(0,0,0,0.4)", 2);
    var door = v.p(x, y + 1.15, 0.85);
    g.ellipse(door[0], door[1], 21, 27, "#140f0a");
    sign(g, v, x, y + 1.5, 3.55, "DMX", "rgba(20,16,10,0.94)", "#ffd27a", 17);
    sign(g, v, x, y + 1.7, 2.85, "REST IN PEACE", "rgba(10,10,16,0.9)", "#ffffff", 11);
    // pitbull statue on a plinth, sitting proud facing the street
    var sx = x + 3.1, sy = y + 0.4;
    box(g, v, sx - 1.15, sy - 0.85, 0, 2.3, 1.7, 0.55, "#4a4f5c", { top: "#5d6372" });
    var coat = "#7a6a58", dark = "#5d5040";
    box(g, v, sx - 0.72, sy - 0.5, 0.55, 1.44, 1.0, 1.15, coat, { top: "#8d7c66" });      // chest/body
    box(g, v, sx - 0.85, sy - 0.55, 0.55, 0.5, 1.1, 0.7, dark);                              // haunch
    box(g, v, sx + 0.28, sy - 0.52, 0.55, 0.42, 0.42, 1.05, coat);                           // front leg
    box(g, v, sx + 0.28, sy + 0.12, 0.55, 0.42, 0.42, 1.05, dark);                           // front leg
    box(g, v, sx - 0.62, sy - 0.62, 1.7, 1.24, 1.24, 1.05, coat, { top: "#8d7c66" });        // blocky head
    box(g, v, sx - 0.42, sy + 0.55, 1.78, 0.84, 0.5, 0.62, "#9a8870");                       // muzzle
    var earL = v.p(sx - 0.45, sy - 0.3, 2.75), earR = v.p(sx + 0.45, sy - 0.3, 2.75);
    poly(g, [[earL[0] - 8, earL[1]], [earL[0] + 8, earL[1]], [earL[0], earL[1] - 20]], dark, null);
    poly(g, [[earR[0] - 8, earR[1]], [earR[0] + 8, earR[1]], [earR[0], earR[1] - 20]], dark, null);
    var eye = v.p(sx, sy + 0.65, 2.35);
    g.circle(eye[0] - 9, eye[1], 3.2, "#14100c"); g.circle(eye[0] + 9, eye[1], 3.2, "#14100c");
    var nose = v.p(sx, sy + 1.08, 2.05);
    g.ellipse(nose[0], nose[1], 8, 6, "#241c14");
    // gold chain collar
    var col = v.p(sx, sy + 0.55, 1.62);
    g.ellipse(col[0], col[1], 20, 10, null, "#e8b45a", 5);
    // tail, still and proud
    var tb = v.p(sx - 0.9, sy, 1.0), tt = v.p(sx - 1.7, sy - 0.5, 0.62);
    g.line(tb[0], tb[1], tt[0], tt[1], dark, 6);
    // flowers at the plinth
    [[-1.0, 1.15], [-0.35, 1.3], [0.35, 1.25], [1.0, 1.1]].forEach(function (o, i) {
      var fp = v.p(sx + o[0], sy + o[1], 0.18);
      g.circle(fp[0], fp[1], 6, ["#e4577a", "#f2f2f2", "#ffd23e", "#e4577a"][i]);
      g.circle(fp[0], fp[1], 2.4, "#7a4a12");
    });
    sign(g, v, sx, sy + 1.9, 0.75, "LOYAL FOREVER", "rgba(10,10,16,0.88)", "#ffe9b0", 11);
  }
  function draw(g, state) {
    var t = state.t || 0;
    signFocus = state.player || null;
    var v = makeView(state.camX || 0, state.camY || 0, state.zoom || 1, state.viewW, state.viewH); var VW = v.vw, VH = v.vh;
    // sky
    g.rect(0, 0, VW, VH, "#0a0e1c");
    g.rect(0, 0, VW, VH * 0.42, "#101830");
    g.rect(0, VH * 0.30, VW, VH * 0.16, "#1a2440");
    // stars + moon
    for (var i = 0; i < 90; i++) {
      var sx = (i * 173) % Math.max(1, VW), sy = (i * 97) % Math.max(60, VH * 0.38);
      g.circle(sx, sy, (i % 3) * 0.7 + 0.8, "rgba(230,238,255," + (0.35 + 0.4 * Math.abs(Math.sin(t + i))) + ")");
    }
    g.circle(VW - 145, 92, 58, "rgba(255,240,200,0.14)");
    g.circle(VW - 145, 92, 38, "#f5ead0");
    g.circle(VW - 158, 82, 7, "#ddd0b2"); g.circle(VW - 132, 104, 5, "#ddd0b2");
    // distant skyline silhouettes
    for (var bIdx = 0; bIdx < Math.ceil(VW / 84) + 1; bIdx++) {
      var bw = 46 + (bIdx * 37) % 50, bh = 90 + (bIdx * 61) % 170, bx = bIdx * 84 - 20;
      g.rect(bx, VH * 0.45 - bh, bw, bh, "#141c30");
      for (var wy = 0; wy < 6; wy++) for (var wx = 0; wx < 3; wx++)
        if ((bIdx + wy * 3 + wx) % 3 === 0) g.rect(bx + 8 + wx * 14, VH * 0.45 - bh + 12 + wy * 24, 7, 10, "rgba(255,190,90,0.75)");
    }
    // ground island slab
    box(g, v, -31, -21, -2.2, 62, 42, 2.2, "#232936", { top: "#2e3542" });
    // cobblestone plaza
    flat(g, v, -30, -20, 60, 40, "#333a47", 0.01);
    for (var gx = -29; gx < 30; gx += 2) {
      var l1 = v.p(gx, -20, 0.02), l2 = v.p(gx, 20, 0.02);
      g.line(l1[0], l1[1], l2[0], l2[1], "rgba(16,20,28,0.55)", 2);
    }
    for (var gy = -19; gy < 20; gy += 2) {
      var m1 = v.p(-30, gy, 0.02), m2 = v.p(30, gy, 0.02);
      g.line(m1[0], m1[1], m2[0], m2[1], "rgba(16,20,28,0.55)", 2);
    }
    // cobble speckles
    for (var sp = 0; sp < 130; sp++) {
      var px = -29 + (sp * 37 % 58), py = -19 + (sp * 23 % 38);
      var pp = v.p(px, py, 0.03);
      g.ellipse(pp[0], pp[1], 7, 3.5, sp % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.16)");
    }
    // main street east-west with center line
    flat(g, v, -30, 10.5, 60, 5.5, "#1d222d", 0.04);
    for (var dx = -29; dx < 30; dx += 3) flat(g, v, dx, 13.05, 1.6, 0.32, "#e8c84a", 0.06);
    // crosswalk
    for (var cw = 0; cw < 6; cw++) flat(g, v, -1.8 + cw * 0.75, 10.8, 0.45, 4.9, "rgba(240,244,248,0.75)", 0.06);
    // plaza ring around bull
    var ring = v.p(0, 1.5, 0.05);
    g.ellipse(ring[0], ring[1], 150, 74, null, "rgba(247,147,26,0.55)", 5);
    g.ellipse(ring[0], ring[1], 118, 58, null, "rgba(255,210,122,0.35)", 3);

    // back row, painter order roughly back to front
    building(g, v, -29, -19, 7, 6, 13, "#4e3b32", 6, true);
    building(g, v, 23.5, -19.5, 6.5, 6, 15, "#3c4250", 7, true);
    stadium(g, v, t);
    nyse(g, v, t);
    graffitiWall(g, v, t);
    mural(g, v);
    building(g, v, -29.5, -4, 5.5, 6, 10, "#54402e", 5, true);

    // shops row west and east
    shop(g, v, -25.5, -0.5, 7.5, "#6b4a2f", "#b3392e", "BODEGA", "BANANAS • COFFEE • BTC", "#ffe9b0");
    shop(g, v, 17.5, -0.5, 7.5, "#3f4a3a", "#c9a227", "PAWN SHOP", "DUMP SHITCOINS → GET BTC", "#ffd27a");
    // pawn window coins
    var pw = v.p(21.2, 3.85, 1.5);
    g.circle(pw[0] - 26, pw[1], 12, "#f7931a"); bitcoinMark(g, pw[0] - 26, pw[1] + 1, 15, "#ffffff");
    g.circle(pw[0] + 8, pw[1] + 6, 9, "#7a7f8a"); g.text("💩", pw[0] + 8, pw[1] + 6, 13, "#fff", "center", "bold");
    g.line(pw[0] - 12, pw[1], pw[0] - 2, pw[1], "#39d353", 4);

    // miner heater alley, west of plaza
    sign(g, v, -15.5, 2.6, 3.6, "MINER HEATERS", "rgba(10,10,16,0.88)", "#ffb35c", 14);
    sign(g, v, -15.5, 2.6, 2.75, "WARM HANDS, HOT HASH", "rgba(10,10,16,0.78)", "#ffffff", 11);
    minerHeater(g, v, -16.5, 4.6, t, 1); minerHeater(g, v, -13.5, 5.4, t, 4); minerHeater(g, v, -10.5, 4.6, t, 7);
    person(g, v, -16.5, 6.3, "#8a5a3b", "#5b4a68", "#2e2a33", "#333a47", Math.sin(t * 2.1) * 0.05);
    person(g, v, -13.4, 7.2, "#c98a5e", "#6b3a2e", "#33302a", "#7a2e2e", Math.sin(t * 2.4 + 2) * 0.05);
    person(g, v, -10.4, 6.3, "#6e4526", "#2e4a5b", "#2a2e33", "#c9a227", Math.sin(t * 1.9 + 4) * 0.05);
    // cardboard signs
    sign(g, v, -16.5, 7.3, 1.15, "WILL HODL 4 HEAT", "rgba(150,115,70,0.95)", "#2a1c0c", 10);
    sign(g, v, -10.4, 7.3, 1.15, "SATOSHI WAS HERE", "rgba(150,115,70,0.95)", "#2a1c0c", 10);

    // banana seller east of plaza
    cart(g, v, 11.5, 4.8, "#e8c84a", "BANANAS", "PAY IN BTC");
    for (var bn = 0; bn < 5; bn++) {
      var bp2 = v.p(10.8 + bn * 0.38, 4.8, 1.85);
      g.ellipse(bp2[0], bp2[1], 7, 12, "#ffd23e");
    }
    person(g, v, 13.3, 5.2, "#8a5a3b", "#e8c84a", "#3a3325", "#b3392e", Math.sin(t * 3) * 0.06);
    sign(g, v, 13.3, 6.1, 3.5, "FRESH BANANAS!", "rgba(10,10,16,0.85)", "#ffe9b0", 12);

    diceTable(g, v, t, state.dice, state.bananas);
    // center charging bull statue
    chargingBull(g, v, 0, 0.8, t);
    // coin stacks by plinth
    [[-5.2, 4.6], [5.6, 4.4], [-5.6, -1.6]].forEach(function (o, idx) {
      for (var ci = 0; ci < 3 + idx; ci++) {
        var cp2 = v.p(o[0], o[1], 0.25 + ci * 0.32);
        g.ellipse(cp2[0], cp2[1], 17, 8, ci % 2 ? "#f7931a" : "#ffb35c");
      }
      var top2 = v.p(o[0], o[1], 0.35 + (3 + idx) * 0.32);
      bitcoinMark(g, top2[0], top2[1], 14, "#7a3c00");
    });

    yonkersCorner(g, v, t);
    pitbullTribute(g, v, t);
    subway(g, v, t);
    basketball(g, v, t);

    // food carts row south
    cart(g, v, -8.5, 8.2, "#b3392e", "PIZZA SLICES", "1 SLICE = 5,000 SATS");
    var pz = v.p(-8.5, 8.2, 1.9);
    g.poly([[pz[0] - 16, pz[1] - 10], [pz[0] + 16, pz[1] - 10], [pz[0], pz[1] + 18]], "#f2c14e", "#b3392e", 3);
    g.circle(pz[0] - 5, pz[1] - 2, 4, "#b3392e"); g.circle(pz[0] + 6, pz[1] + 4, 4, "#b3392e");
    person(g, v, -6.6, 8.6, "#c98a5e", "#f0ead8", "#33302a", "#b3392e", 0);
    cart(g, v, 6.5, 8.4, "#3a7bd5", "ITALIAN ICES", "BUY WITH BTC");
    [[-0.6, "#ff5a7a"], [0, "#7ee08a"], [0.6, "#5ab0ff"]].forEach(function (o) {
      var ip = v.p(6.5 + o[0], 8.4, 1.95);
      g.circle(ip[0], ip[1], 10, o[1]);
      g.poly([[ip[0] - 8, ip[1] + 6], [ip[0] + 8, ip[1] + 6], [ip[0], ip[1] + 24]], "#e8dcc0", null, 1);
    });
    person(g, v, 8.4, 8.8, "#6e4526", "#3a7bd5", "#2a2e33", "#f0ead8", Math.sin(t * 2.6) * 0.05);
    // water seller
    cart(g, v, -3.5, 8.6, "#2fae8f", "ICE COLD WATER", "BTC ONLY, NO FIAT");
    for (var wb = 0; wb < 4; wb++) {
      var wp3 = v.p(-4.1 + wb * 0.42, 8.6, 1.9);
      g.rect(wp3[0] - 5, wp3[1] - 16, 10, 26, "rgba(120,200,255,0.92)");
      g.rect(wp3[0] - 3, wp3[1] - 21, 6, 6, "#1d5b8f");
    }
    person(g, v, -1.6, 9.0, "#8a5a3b", "#2fae8f", "#2e2a33", "#22262f", Math.sin(t * 3.4) * 0.07);
    sign(g, v, -1.6, 9.9, 3.6, "WATER! WATER!", "rgba(10,10,16,0.85)", "#9fdcff", 12);

    // Jamie Miner, wandering loosie seller
    var jx = state.jamie ? state.jamie.x : 12.5, jy = state.jamie ? state.jamie.y : 12.8;
    person(g, v, jx, jy, "#d8b08a", "#4a4a42", "#3a3630", "#6b6257", Math.abs(Math.sin(t * 6)) * 0.09);
    // tray of loosies
    var tray = v.p(jx, jy + 0.75, 1.55);
    g.rect(tray[0] - 24, tray[1] - 5, 48, 10, "#8a6a42");
    for (var ls = 0; ls < 6; ls++) g.rect(tray[0] - 20 + ls * 7, tray[1] - 17, 4, 13, "#f5f2e8");
    sign(g, v, jx, jy + 0.6, 3.75, "JAMIE MINER", "rgba(60,50,30,0.92)", "#ffe9b0", 13);
    sign(g, v, jx, jy + 0.9, 3.05, "LOOSIES 4 SHITCOINS", "rgba(150,115,70,0.95)", "#2a1c0c", 11);

    // taxi driving the street
    var taxiX = ((t * 4.2) % 68) - 34;
    if (taxiX > -33 && taxiX < 33) taxi(g, v, taxiX, 13.9, t);
    // parked cab west
    taxi(g, v, -26.5, 14.6, t);

    // lamps
    [[-20, 9.8], [-6, 9.8], [8, 9.8], [22, 9.8], [-20, -5], [20, -5], [3.8, 6.9]].forEach(function (o) { lamp(g, v, o[0], o[1], t); });
    // trash cans + hydrant, hood details
    [[-18.5, 9.6], [15, 9.6], [-5.5, 5.8]].forEach(function (o) {
      box(g, v, o[0] - 0.4, o[1] - 0.4, 0, 0.8, 0.8, 1.15, "#3f4a42", { top: "#55645a" });
    });
    box(g, v, 4.6, 9.4, 0, 0.55, 0.55, 0.95, "#c23b2e", { top: "#e4574a" });

    // guide marker to next unvisited spot
    if (state.guide && state.player) {
      var gp = v.p(state.guide.x, state.guide.y, 0.08);
      var pulse2 = 1 + Math.sin(t * 5) * 0.12;
      g.ellipse(gp[0], gp[1], 46 * pulse2, 23 * pulse2, null, "#39d353", 5);
      g.ellipse(gp[0], gp[1], 30 * pulse2, 15 * pulse2, null, "rgba(57,211,83,0.55)", 3);
      sign(g, v, state.guide.x, state.guide.y, 5.1 + Math.sin(t * 5) * 0.18, "▼ " + state.guide.name.toUpperCase(), "rgba(8,50,22,0.94)", "#c8ffd8", 14);
    }
    // player
    if (state.player) bullAvatar(g, v, state.player.x, state.player.y, t, state.player.moving);

    // speech bubble
    if (state.speech) {
      var sp2 = v.p(state.speech.x, state.speech.y, 4.6);
      var words = String(state.speech.text).split(" "), lines = [], cur = "";
      words.forEach(function (w) {
        if ((cur + " " + w).trim().length > 44 && cur) { lines.push(cur); cur = w; }
        else cur = (cur + " " + w).trim();
      });
      if (cur) lines.push(cur);
      lines = lines.slice(0, 5);
      var bw2 = Math.min(VW - 24, 430), bh2 = lines.length * 21 + 18;
      var bx2 = Math.max(12, Math.min(VW - bw2 - 12, sp2[0] - bw2 / 2));
      var by2 = Math.max(12, sp2[1] - bh2 - 8);
      g.rect(bx2, by2, bw2, bh2, "rgba(255,250,235,0.97)", "#8a6a2a", 2);
      lines.forEach(function (ln, li) {
        g.text(ln, bx2 + bw2 / 2, by2 + 20 + li * 21, 15, "#14100c", "center", "bold");
      });
    }
    // vignette
    g.rect(0, VH - 26, VW, 26, "rgba(0,0,0,0.35)");
  }
  var PLACES = [
    { x: 0, y: 3.4, r: 5.2, name: "Charging Bull", say: "Charging Bull says: number go up. BTC" },
    { x: 0, y: -5.6, r: 4.6, name: "Bitcoin Stock Exchange", say: "Bitcoin Stock Exchange. Bitcoin only, no fiat inside." },
    { x: 8.8, y: -5.2, r: 3.2, name: "Trading Desk Cave", say: "Trading desk cave. Charts on the wall, hands of diamond." },
    { x: -21.7, y: 4.6, r: 3.8, name: "Bodega", say: "Bodega: bananas, coffee, and sats accepted." },
    { x: 21.2, y: 4.6, r: 3.8, name: "Pawn Shop", say: "Pawn shop: dump your shitcoins, leave with Bitcoin." },
    { x: -13.5, y: 6.4, r: 4.4, name: "Miner Heaters", say: "Miner heaters. Warm hands, hot hash, honest work." },
    { x: 12.2, y: 6.4, r: 3.4, name: "Banana Seller", say: "Fresh bananas! Pay in Bitcoin, eat like a king." },
    { x: -17.9, y: 10.7, r: 3.4, name: "Subway", say: "Subway: BTC train to the moon, next stop everywhere." },
    { x: 18.5, y: 8.0, r: 4.6, name: "Streetball", say: "Streetball. Winner stays, loser buys pizza in sats." },
    { x: -8.5, y: 9.4, r: 3.4, name: "Pizza Slices", say: "Pizza slices, 5,000 sats. Best slice in the hood." },
    { x: 6.5, y: 9.6, r: 3.4, name: "Italian Ices", say: "Italian ices. Buy with Bitcoin, brain freeze free." },
    { x: -3.5, y: 9.8, r: 3.2, name: "Water Seller", say: "Ice cold water! Bitcoin only, no fiat." },
    { x: 23.5, y: -10.6, r: 4.8, name: "Yankee Stadium", say: "Yankee Stadium, right here in the hood. Play ball!" },
    { x: -21.5, y: -8.5, r: 4.6, name: "Chart Graffiti", say: "Chart graffiti says number go up. It has never lied." },
    { x: -9.2, y: 4.8, r: 3.9, name: "Cee-lo Dice", say: "Cee-lo dice. 4-5-6 instant win, triples beat points, 1-2-3 instant lose. Bananas only.", dice: true },
    { x: -23.4, y: 10.9, r: 4.0, name: "Yonkers Corner", say: "Yonkers corner. DMX Way, Mary J. Blige Blvd, The LOX corner. Jadakiss, Styles P, Sheek Louch. Yonkers raised them, the hood salutes them. The pitbull statue and dog house are a respectful tribute to DMX. Rest in peace." },
    { x: 18, y: -8.2, r: 4.6, name: "Bull Mural", say: "Bitcoin Bull Hood mural. No shitcoins past this wall." }
  ];
  var SOLIDS = [
    { x1: -11.5, y1: -17.5, x2: 11.5, y2: -6.7 },   // exchange + steps
    { x1: -3.6, y1: -1.0, x2: 4.3, y2: 2.6 },       // charging bull plinth
    { x1: -25.8, y1: -0.8, x2: -17.7, y2: 3.6 },    // bodega
    { x1: 17.2, y1: -0.8, x2: 25.3, y2: 3.6 },       // pawn shop
    { x1: -11.6, y1: 1.2, x2: -6.8, y2: 4.5 },       // dice table
    { x1: -27.0, y1: 5.6, x2: -19.7, y2: 9.5 },      // Yonkers records
    { x1: -23.0, y1: 6.8, x2: -17.9, y2: 9.7 },      // subway entrance rails
    { x1: -26.8, y1: -11.3, x2: -16.2, y2: -9.6 },   // graffiti wall
    { x1: 13.2, y1: -10.8, x2: 22.8, y2: -9.1 },     // mural wall
    { x1: 17.8, y1: -18.3, x2: 29.3, y2: -12.2 },    // Yankee Stadium
    { x1: -29.3, y1: -19.3, x2: -21.7, y2: -12.7 },  // back west building
    { x1: 23.2, y1: -19.8, x2: 30.3, y2: -13.2 },    // back east building
    { x1: -29.8, y1: -4.3, x2: -23.7, y2: 2.3 },     // west building
    { x1: 10.1, y1: 4.0, x2: 12.9, y2: 5.7 },        // banana cart
    { x1: -9.9, y1: 7.4, x2: -7.1, y2: 9.1 },        // pizza cart
    { x1: 5.1, y1: 7.6, x2: 7.9, y2: 9.3 },          // ices cart
    { x1: -4.9, y1: 7.8, x2: -2.1, y2: 9.5 },        // water cart
    { x1: -17.5, y1: 3.9, x2: -9.6, y2: 6.1 },       // miner heaters
    { x1: -17.0, y1: 11.3, x2: -13.4, y2: 14.0 },    // DMX dog house
    { x1: 21.9, y1: 4.5, x2: 23.1, y2: 11.5 }         // streetball hoop pole side
  ];
  root.HoodScene = { draw: draw, W: W, H: H, PLACES: PLACES, SOLIDS: SOLIDS };
})(typeof window !== "undefined" ? window : globalThis);

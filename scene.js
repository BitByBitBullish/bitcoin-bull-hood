// Bitcoin Bull Hood, STREET LEVEL third-person scene.
// Camera sits behind Rob's gold Bitcoin Bull at eye level. Buildings and
// signs are at street height, the street stretches ahead, skyline behind.
// Pure drawing through a tiny adapter so the same scene renders in the
// browser canvas and in offline QA preview pictures. No external assets.
(function (root) {
  "use strict";

  // ---------- camera ----------
  // heading 0 = north (-y). forward = (sin h, -cos h), right = (cos h, sin h)
  function makeCam(state) {
    var VW = state.viewW || 1280, VH = state.viewH || 800;
    var p = state.player || { x: 0, y: 8, heading: 0 };
    var h = p.heading || 0;
    var fx = Math.sin(h), fy = -Math.cos(h);
    var rx = Math.cos(h), ry = Math.sin(h);
    var dist = state.camDist || 7.2;
    var cam = {
      x: p.x - fx * dist, y: p.y - fy * dist, z: state.camZ || 3.15,
      fx: fx, fy: fy, rx: rx, ry: ry, heading: h,
      cx: VW / 2, horizon: VH * 0.44,
      focal: VH * (VW < 640 ? 0.92 : 1.02),
      VW: VW, VH: VH
    };
    cam.project = function (x, y, z) {
      var dx = x - cam.x, dy = y - cam.y;
      var depth = dx * fx + dy * fy;
      var side = dx * rx + dy * ry;
      if (depth < 0.35) return null;
      return {
        x: cam.cx + (side / depth) * cam.focal,
        y: cam.horizon - ((z - cam.z) / depth) * cam.focal,
        depth: depth, side: side,
        scale: cam.focal / depth
      };
    };
    return cam;
  }

  // Proper Bitcoin symbol: white capital B with two vertical strokes
  // running through it and protruding above and below, on orange.
  function btcMarkG(g, x, y, size, color) {
    var h = size, w = size * 0.72;
    var top = y - h / 2, left = x - w / 2;
    var stemW = w * 0.24;
    // two vertical strokes through the B, sticking out top and bottom
    g.rect(left + w * 0.3, top - h * 0.14, w * 0.11, h * 1.28, color);
    g.rect(left + w * 0.56, top - h * 0.14, w * 0.11, h * 1.28, color);
    // B stem
    g.rect(left, top, stemW, h, color);
    // upper and lower bowls of the B
    g.ellipse(left + stemW + w * 0.2, top + h * 0.25, w * 0.34, h * 0.25, color);
    g.ellipse(left + stemW + w * 0.23, top + h * 0.73, w * 0.38, h * 0.27, color);
    g.rect(left, top, w * 0.52, h * 0.14, color);
    g.rect(left, top + h * 0.43, w * 0.55, h * 0.13, color);
    g.rect(left, top + h * 0.87, w * 0.56, h * 0.13, color);
    // hollow the bowls with the orange of the coin
    g.ellipse(left + stemW + w * 0.2, top + h * 0.25, w * 0.17, h * 0.11, "#f7931a");
    g.ellipse(left + stemW + w * 0.23, top + h * 0.73, w * 0.2, h * 0.13, "#f7931a");
  }
  function btcCoin(g, x, y, r) {
    g.circle(x, y, r, "#f7931a", "#d97c0e", Math.max(2, r * 0.06));
    btcMarkG(g, x, y, r * 1.28, "#ffffff");
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * f));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * f));
    var b = Math.min(255, Math.round((n & 255) * f));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function draw(g, state) {
    var t = state.t || 0;
    var cam = makeCam(state);
    var VW = cam.VW, VH = cam.VH;
    var items = []; // {depth, fn} painter sorted far to near
    function push(depth, fn) { if (depth > 0.3) items.push({ d: depth, fn: fn }); }

    // ---------- sky ----------
    var bands = ["#05070f", "#081020", "#0b1830", "#12233f", "#1a2f4a"];
    bands.forEach(function (c, i) {
      g.rect(0, (cam.horizon / bands.length) * i, VW, cam.horizon / bands.length + 1, c);
    });
    // stars, fixed pattern
    for (var si = 0; si < 90; si++) {
      var sx = ((si * 173.3) % 1) * VW, sy = ((si * 97.7) % 1) * cam.horizon * 0.8;
      g.circle(sx, sy, si % 5 === 0 ? 1.8 : 1.1, "rgba(220,232,255,0.75)");
    }
    g.circle(VW * 0.84, VH * 0.1, Math.max(16, VH * 0.032), "#f5ecd2");
    g.circle(VW * 0.84 - VH * 0.014, VH * 0.092, Math.max(13, VH * 0.027), "#0b1830");

    // distant skyline silhouettes (always behind the hood, north)
    for (var bi = 0; bi < 14; bi++) {
      (function (i) {
        var bx = -52 + i * 8 + (i % 3) * 1.7, bh = 13 + ((i * 37) % 17);
        push(90, function () {
          var a = cam.project(bx, -38, 0), b = cam.project(bx + 6, -38, 0);
          var c2 = cam.project(bx + 6, -38, bh), d = cam.project(bx, -38, bh);
          if (!a || !b || !c2 || !d) return;
          g.poly([[a.x, a.y], [b.x, b.y], [c2.x, c2.y], [d.x, d.y]], "#0d1626");
          for (var wy = 2; wy < bh - 1; wy += 2.2) {
            for (var wx = 0.8; wx < 5.4; wx += 1.5) {
              if ((i * 13 + Math.round(wx * 3) + Math.round(wy * 2)) % 3) continue;
              var wp = cam.project(bx + wx, -37.9, wy);
              if (wp) g.rect(wp.x, wp.y, Math.max(1.5, wp.scale * 0.55), Math.max(2, wp.scale * 0.8), "rgba(255,196,92,0.8)");
            }
          }
        });
      })(bi);
    }

    // ---------- ground tiles ----------
    function groundColor(x, y) {
      if (y > 11.4 && y < 18.2) return ((x + y) % 4 < 2) ? "#1e2027" : "#21242d"; // asphalt street
      if (y >= 10.2 && y <= 11.4) return "#3d424e"; // sidewalk
      if (y >= 18.2) return "#383d49"; // far sidewalk
      if (x > 14.8 && x < 22.4 && y > 4.2 && y < 10.2) return "#2e5d3a"; // streetball court
      // cobblestone plaza / alley
      return ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0) ? "#272d3b" : "#2b3242";
    }
    for (var gx = -32; gx < 32; gx += 2) {
      for (var gy = -22; gy < 22; gy += 2) {
        (function (x, y) {
          var c = cam.project(x + 1, y + 1, 0);
          if (!c || c.depth > 75) return;
          push(c.depth, function () {
            var p1 = cam.project(x, y, 0), p2 = cam.project(x + 2, y, 0);
            var p3 = cam.project(x + 2, y + 2, 0), p4 = cam.project(x, y + 2, 0);
            if (!p1 || !p2 || !p3 || !p4) return;
            g.poly([[p1.x, p1.y], [p2.x, p2.y], [p3.x, p3.y], [p4.x, p4.y]], groundColor(x, y));
          });
        })(gx, gy);
      }
    }
    // street center dashes + crosswalk
    for (var dx2 = -30; dx2 < 30; dx2 += 4) {
      (function (x) {
        var c = cam.project(x + 1, 14.8, 0);
        if (!c) return;
        push(c.depth - 0.05, function () {
          var p1 = cam.project(x, 14.65, 0.02), p2 = cam.project(x + 2, 14.65, 0.02);
          var p3 = cam.project(x + 2, 14.95, 0.02), p4 = cam.project(x, 14.95, 0.02);
          if (p1 && p2 && p3 && p4) g.poly([[p1.x, p1.y], [p2.x, p2.y], [p3.x, p3.y], [p4.x, p4.y]], "#e8c84a");
        });
      })(dx2);
    }
    for (var cw = 0; cw < 6; cw++) {
      (function (i) {
        var c = cam.project(-13.5, 12 + i * 1.05, 0);
        if (!c) return;
        push(c.depth - 0.05, function () {
          var y = 12 + i * 1.05;
          var p1 = cam.project(-15, y, 0.02), p2 = cam.project(-12, y, 0.02);
          var p3 = cam.project(-12, y + 0.55, 0.02), p4 = cam.project(-15, y + 0.55, 0.02);
          if (p1 && p2 && p3 && p4) g.poly([[p1.x, p1.y], [p2.x, p2.y], [p3.x, p3.y], [p4.x, p4.y]], "rgba(240,240,235,0.85)");
        });
      })(cw);
    }

    // ---------- 3D box helper ----------
    function box(x1, y1, x2, y2, z0, z1, color, opts) {
      opts = opts || {};
      var corners = {};
      [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].forEach(function (pt, i) {
        corners["b" + i] = cam.project(pt[0], pt[1], z0);
        corners["t" + i] = cam.project(pt[0], pt[1], z1);
      });
      var faces = [
        { pts: ["b3", "b2", "t2", "t3"], f: 1.0 },   // south
        { pts: ["b1", "b0", "t0", "t1"], f: 0.55 },  // north
        { pts: ["b2", "b1", "t1", "t2"], f: 0.78 },  // east
        { pts: ["b0", "b3", "t3", "t0"], f: 0.68 },  // west
        { pts: ["t0", "t1", "t2", "t3"], f: 1.18 }   // top
      ];
      faces.forEach(function (face) {
        var pts = face.pts.map(function (k) { return corners[k]; });
        if (pts.some(function (p) { return !p; })) return;
        var depth = pts.reduce(function (s, p) { return s + p.depth; }, 0) / 4;
        if (depth > 85) return;
        var fill = face.f === 1.18 && opts.top ? opts.top : shade(color, face.f);
        push(depth, function () {
          g.poly(pts.map(function (p) { return [p.x, p.y]; }), fill, "rgba(0,0,0,0.25)", 1);
        });
      });
    }
    function windows(x1, x2, y, z0, z1, lit) {
      for (var wx = x1 + 0.9; wx < x2 - 0.6; wx += 1.7) {
        for (var wz = z0; wz < z1; wz += 1.9) {
          (function (x, z) {
            var c = cam.project(x, y, z);
            if (!c || c.depth > 62) return;
            var on = ((Math.round(x * 7) + Math.round(z * 5)) % 3) !== 0;
            push(c.depth - 0.06, function () {
              var w = Math.max(2, c.scale * 0.85), h = Math.max(3, c.scale * 1.15);
              g.rect(c.x - w / 2 - 1.5, c.y - h / 2 - 1.5, w + 3, h + 3, "#10141f");
              g.rect(c.x - w / 2, c.y - h / 2, w, h, on ? (lit || "#ffc45c") : "#182234");
              if (on) g.rect(c.x - w / 2, c.y - h / 2, w * 0.42, h, "rgba(255,240,200,0.5)");
              g.line(c.x, c.y - h / 2, c.x, c.y + h / 2, "rgba(16,20,31,0.85)", Math.max(1, w * 0.07));
              g.line(c.x - w / 2, c.y, c.x + w / 2, c.y, "rgba(16,20,31,0.85)", Math.max(1, w * 0.07));
            });
          })(wx, wz);
        }
      }
    }
    // billboard sign at eye level, capped size, only when reasonably near
    function sign(x, y, z, text, bg, fg, size, big) {
      var c = cam.project(x, y, z);
      var maxD = big ? 58 : 27;
      if (!c || c.depth > maxD || c.x < -180 || c.x > VW + 180) return;
      if (!big && Math.abs(c.side) > c.depth * 1.05) return;
      var px = Math.max(9, Math.min(size || 24, c.scale * (big ? 0.58 : 0.46)));
      push(c.depth - 0.08, function () { g.text(text, c.x, c.y, px, fg, "center", "900", bg); });
    }
    function btcMark(x, y, size, color) { btcMarkG(g, x, y, size, color); }
    // Screen-space person: rounded, shaded, face, hair, arms, shoes.
    function person(x, y, skin, shirt, pants, hat, bob, label) {
      var base = cam.project(x, y, 0);
      if (!base || base.depth > 50) return;
      push(base.depth, function () {
        var u = base.scale;
        var hgt = 1.88 * u, w = 0.66 * u;
        var cx = base.x, feet = base.y - (bob || 0) * u;
        var hipY = feet - hgt * 0.48, shY = feet - hgt * 0.8, headY = feet - hgt * 0.925;
        var dark = shade(skin, 0.72), shirtD = shade(shirt, 0.68), pantsD = shade(pants, 0.7);
        // soft contact shadow
        g.ellipse(cx, base.y + u * 0.02, w * 0.78, Math.max(2, u * 0.1), "rgba(0,0,0,0.42)");
        g.ellipse(cx, base.y + u * 0.02, w * 0.5, Math.max(1.5, u * 0.065), "rgba(0,0,0,0.35)");
        // legs: tapered trousers, shaded inner side, shoes
        [-1, 1].forEach(function (sd) {
          var lx = cx + sd * w * 0.2;
          g.poly([[lx - w * 0.17, hipY], [lx + w * 0.17, hipY],
                  [lx + sd * w * 0.05 + w * 0.13, feet - hgt * 0.035],
                  [lx + sd * w * 0.05 - w * 0.13, feet - hgt * 0.035]], sd < 0 ? pants : pantsD);
          g.ellipse(lx + sd * w * 0.06, feet - hgt * 0.018, w * 0.2, Math.max(2, hgt * 0.022), "#191b20");
          g.ellipse(lx + sd * w * 0.02, feet - hgt * 0.03, w * 0.13, Math.max(1.5, hgt * 0.013), "#3a3f4a");
        });
        // arms behind torso sides, sleeves then forearms and hands
        [-1, 1].forEach(function (sd) {
          var sx = cx + sd * w * 0.52, sy = shY + hgt * 0.03;
          var ex = cx + sd * w * 0.66, ey = hipY + hgt * 0.02;
          var hx = cx + sd * w * 0.58, hy = hipY + hgt * 0.16;
          g.line(sx, sy, ex, ey, sd < 0 ? shirt : shirtD, Math.max(3, w * 0.3));
          g.line(ex, ey, hx, hy, sd < 0 ? skin : dark, Math.max(2.5, w * 0.22));
          g.circle(hx, hy, Math.max(2, w * 0.13), sd < 0 ? skin : dark);
        });
        // torso: rounded shoulders, tapered waist, chest highlight, collar
        g.poly([[cx - w * 0.54, shY + hgt * 0.05], [cx - w * 0.34, shY - hgt * 0.035],
                [cx + w * 0.34, shY - hgt * 0.035], [cx + w * 0.54, shY + hgt * 0.05],
                [cx + w * 0.42, hipY + hgt * 0.03], [cx - w * 0.42, hipY + hgt * 0.03]], shirt);
        g.poly([[cx - w * 0.54, shY + hgt * 0.05], [cx - w * 0.34, shY - hgt * 0.035],
                [cx - w * 0.05, shY - hgt * 0.03], [cx - w * 0.08, hipY + hgt * 0.03],
                [cx - w * 0.42, hipY + hgt * 0.03]], shade(shirt, 1.18));
        g.poly([[cx + w * 0.2, shY - hgt * 0.02], [cx + w * 0.54, shY + hgt * 0.05],
                [cx + w * 0.42, hipY + hgt * 0.03], [cx + w * 0.16, hipY + hgt * 0.03]], shirtD);
        g.ellipse(cx, shY - hgt * 0.015, w * 0.2, hgt * 0.028, shirtD);
        // neck and head with jaw shading, ears, nose, mouth, brows
        g.rect(cx - w * 0.11, headY + hgt * 0.045, w * 0.22, hgt * 0.07, dark);
        g.circle(cx - w * 0.4, headY + hgt * 0.01, Math.max(2, w * 0.1), dark);
        g.circle(cx + w * 0.4, headY + hgt * 0.01, Math.max(2, w * 0.1), dark);
        g.ellipse(cx, headY, w * 0.4, hgt * 0.082, skin);
        g.ellipse(cx - w * 0.13, headY - hgt * 0.02, w * 0.27, hgt * 0.058, shade(skin, 1.14));
        g.ellipse(cx + w * 0.2, headY + hgt * 0.025, w * 0.2, hgt * 0.05, "rgba(0,0,0,0.14)");
        if (base.depth < 34) {
          var er = Math.max(1.3, u * 0.038);
          g.circle(cx - w * 0.15, headY - hgt * 0.008, er, "#17110b");
          g.circle(cx + w * 0.15, headY - hgt * 0.008, er, "#17110b");
          g.line(cx - w * 0.24, headY - hgt * 0.032, cx - w * 0.07, headY - hgt * 0.036, "#241a10", Math.max(1.5, u * 0.028));
          g.line(cx + w * 0.07, headY - hgt * 0.036, cx + w * 0.24, headY - hgt * 0.032, "#241a10", Math.max(1.5, u * 0.028));
          g.line(cx, headY + hgt * 0.005, cx - w * 0.045, headY + hgt * 0.032, dark, Math.max(1.2, u * 0.024));
          g.line(cx - w * 0.11, headY + hgt * 0.052, cx + w * 0.11, headY + hgt * 0.052, "#5e3423", Math.max(1.5, u * 0.03));
        }
        // hair cap or hat with brim
        if (hat) {
          g.ellipse(cx, headY - hgt * 0.052, w * 0.42, hgt * 0.045, hat);
          g.ellipse(cx, headY - hgt * 0.038, w * 0.58, hgt * 0.022, shade(hat, 0.8));
          g.ellipse(cx - w * 0.14, headY - hgt * 0.068, w * 0.24, hgt * 0.026, shade(hat, 1.25));
        } else {
          g.ellipse(cx, headY - hgt * 0.048, w * 0.405, hgt * 0.045, "#241a10");
          g.ellipse(cx - w * 0.15, headY - hgt * 0.062, w * 0.24, hgt * 0.028, "#3a2a18");
        }
        if (label && base.depth < 17)
          g.text(label, cx, feet - hgt * 1.1, Math.max(9, Math.min(15, u * 0.3)), "#ffe9b0", "center", "900", "rgba(8,10,18,0.82)");
      });
    }

    // ---------- buildings ----------
    // back towers
    box(-29.3, -19.3, -21.7, -12.7, 0, 15, "#2a3040", { top: "#39415a" });
    windows(-29.3, -21.7, -12.65, 2.2, 14);
    box(23.2, -19.8, 30.3, -13.2, 0, 14, "#2e2a3a", { top: "#3d3850" });
    windows(23.2, 30.3, -13.15, 2.2, 13);
    box(-29.8, -4.3, -23.7, 2.3, 0, 10.5, "#33302c", { top: "#47423a" });
    windows(-29.8, -23.7, 2.35, 2.2, 9.5);
    box(24.5, -12, 30.5, -4, 0, 11, "#2c3038", { top: "#3d434f" });
    windows(24.5, 30.5, -3.95, 2.2, 10);
    // fire escapes on west building south face
    for (var fe = 0; fe < 3; fe++) {
      (function (i) {
        var c = cam.project(-26.7, 2.45, 3 + i * 2.6);
        if (!c || c.depth > 55) return;
        push(c.depth - 0.07, function () {
          var w = c.scale * 4.6;
          g.rect(c.x - w / 2, c.y, w, Math.max(2, c.scale * 0.12), "#15181f");
          for (var r = 0; r <= 8; r++)
            g.line(c.x - w / 2 + (w / 8) * r, c.y, c.x - w / 2 + (w / 8) * r, c.y - c.scale * 0.8, "#15181f", Math.max(1.5, c.scale * 0.05));
          g.line(c.x - w / 2, c.y - c.scale * 0.8, c.x + w / 2, c.y - c.scale * 0.8, "#15181f", Math.max(2, c.scale * 0.07));
        });
      })(fe);
    }

    // Bitcoin Stock Exchange: grand front, columns, pediment, glowing BTC
    box(-11.5, -17.5, 11.5, -7.6, 0, 7.2, "#6b6250", { top: "#857a62" });
    box(-12.3, -8.6, 12.3, -6.9, 0, 0.55, "#57503f"); // steps
    box(-11.9, -8.2, 11.9, -7.1, 0.55, 0.95, "#655c48");
    for (var col = -5; col <= 5; col++) {
      (function (i) {
        box(i * 2.05 - 0.34, -7.55, i * 2.05 + 0.34, -6.95, 0.9, 6.1, "#d8cdb2", { top: "#efe6cc" });
      })(col);
    }
    box(-12.1, -8.4, 12.1, -6.8, 6.1, 6.75, "#7d7260"); // entablature
    (function () { // pediment triangle + BTC
      var c = cam.project(0, -7.4, 7.6);
      if (!c || c.depth > 70) return;
      push(c.depth - 0.1, function () {
        var a = cam.project(-12.1, -7.4, 6.75), b = cam.project(12.1, -7.4, 6.75), top = cam.project(0, -7.4, 9.3);
        if (a && b && top) g.poly([[a.x, a.y], [b.x, b.y], [top.x, top.y]], "#8a7f68", "rgba(0,0,0,0.35)", 2);
        var cc = cam.project(0, -7.35, 7.55);
        if (cc) {
          var r = Math.max(10, cc.scale * 0.95);
          btcCoin(g, cc.x, cc.y, r);
        }
      });
    })();
    windows(-11.5, 11.5, -7.55, 2.4, 5.6, "#ffd27a");
    box(-1.5, -7.6, 1.5, -7.35, 0.9, 4.6, "#171208"); // grand doorway
    box(-1.62, -7.62, 1.62, -7.4, 4.6, 4.95, "#d8cdb2");
    sign(0, -6.7, 6.42, "BITCOIN STOCK EXCHANGE", "rgba(20,14,4,0.92)", "#ffd27a", 34, true);
    sign(0, -6.7, 1.7, "BTC ONLY", "rgba(20,14,4,0.9)", "#f7931a", 24);

    // Bodega (west) and Pawn Shop (east)
    box(-25.8, -0.8, -17.7, 3.6, 0, 4.6, "#5d4632", { top: "#75593f" });
    for (var aw1 = 0; aw1 < 9; aw1++) box(-25.8 + aw1 * 0.9, 3.6, -24.9 + aw1 * 0.9, 4.45, 3.05, 3.4, aw1 % 2 ? "#f2ead8" : "#1d6b3a");
    box(-22.4, 3.58, -21.0, 3.72, 0, 2.7, "#241a10"); // bodega door
    box(-22.28, 3.7, -21.12, 3.78, 1.25, 2.45, "#ffe2a0");
    windows(-25.8, -17.7, 3.65, 1.1, 2.6, "#ffe2a0");
    sign(-21.7, 4.15, 4.15, "BODEGA", "rgba(10,40,20,0.94)", "#c8ffd8", 36, true);
    sign(-21.7, 4.15, 2.75, "SATS ACCEPTED", "rgba(10,40,20,0.9)", "#ffe9b0", 20);
    box(17.2, -0.8, 25.3, 3.6, 0, 4.6, "#4a3a52", { top: "#5f4c6b" });
    for (var aw2 = 0; aw2 < 9; aw2++) box(17.2 + aw2 * 0.9, 3.6, 18.1 + aw2 * 0.9, 4.45, 3.05, 3.4, aw2 % 2 ? "#f2ead8" : "#8a6a1a");
    box(20.5, 3.58, 21.9, 3.72, 0, 2.7, "#1c1426"); // pawn door
    box(20.62, 3.7, 21.78, 3.78, 1.25, 2.45, "#ffd27a");
    windows(17.2, 25.3, 3.65, 1.1, 2.6, "#ffd27a");
    sign(21.2, 4.15, 4.15, "PAWN SHOP", "rgba(30,16,40,0.94)", "#ffd27a", 36, true);
    sign(21.2, 4.15, 2.75, "SHITCOINS → BTC", "rgba(30,16,40,0.9)", "#f7931a", 20);

    // Yonkers Records + tribute corner
    box(-27, 5.6, -19.7, 9.5, 0, 4.2, "#3a2c4a", { top: "#4c3a61" });
    windows(-27, -19.7, 9.55, 1.1, 2.8, "#e6ccff");
    sign(-23.4, 9.85, 3.85, "YONKERS RECORDS", "rgba(24,10,40,0.94)", "#e6ccff", 30, true);
    sign(-20.4, 10.6, 3.55, "DMX WAY", "rgba(8,10,18,0.92)", "#ffffff", 17);
    sign(-23.4, 10.6, 2.95, "MARY J. BLIGE BLVD", "rgba(8,10,18,0.92)", "#ffd27a", 17);
    sign(-26.4, 10.6, 3.55, "THE LOX CORNER", "rgba(8,10,18,0.92)", "#c8ffd8", 17);
    [-20.6, -23.4, -26.2].forEach(function (px) { box(px - 0.09, 10.5, px + 0.09, 10.68, 0, 3.15, "#3c414e"); });
    // boombox
    box(-22.6, 9.9, -21.4, 10.35, 0, 0.85, "#22262f", { top: "#333947" });
    (function () {
      var c = cam.project(-22, 10.4, 0.45);
      if (!c || c.depth > 45) return;
      push(c.depth - 0.07, function () {
        g.circle(c.x - c.scale * 0.28, c.y, Math.max(3, c.scale * 0.2), "#0c0e14");
        g.circle(c.x + c.scale * 0.28, c.y, Math.max(3, c.scale * 0.2), "#0c0e14");
        g.text("♪", c.x, c.y - c.scale * 0.85, Math.max(12, c.scale * 0.55), "#e6ccff", "center", "900");
      });
    })();

    // Chart graffiti wall (west back) and Bull mural wall (east back)
    box(-26.8, -11.3, -16.2, -9.6, 0, 3.4, "#3d3a34", { top: "#524e45" });
    (function () {
      var c = cam.project(-21.5, -9.5, 1.9);
      if (!c || c.depth > 60) return;
      push(c.depth - 0.08, function () {
        var pts = [[-25.5, 0.8], [-23.5, 1.5], [-22, 1.1], [-20.5, 2.2], [-18.5, 2.9]];
        var scr = pts.map(function (p) { return cam.project(p[0], -9.5, p[1]); }).filter(Boolean);
        for (var i = 1; i < scr.length; i++)
          g.line(scr[i - 1].x, scr[i - 1].y, scr[i].x, scr[i].y, "#39d353", Math.max(3, c.scale * 0.14));
        var tip = scr[scr.length - 1];
        if (tip) {
          g.line(tip.x, tip.y, tip.x - c.scale * 0.5, tip.y + c.scale * 0.12, "#39d353", Math.max(3, c.scale * 0.14));
          g.line(tip.x, tip.y, tip.x - c.scale * 0.14, tip.y + c.scale * 0.5, "#39d353", Math.max(3, c.scale * 0.14));
        }
      });
    })();
    sign(-21.5, -9.4, 3.05, "NUMBER GO UP", "rgba(6,30,14,0.92)", "#39d353", 28);
    box(13.2, -10.8, 22.8, -9.1, 0, 3.4, "#463a28", { top: "#5c4c34" });
    sign(18, -9.0, 2.7, "BITCOIN BULL HOOD", "rgba(40,24,4,0.94)", "#ffd27a", 30, true);
    (function () { // mural horns
      var c = cam.project(18, -9.0, 1.5);
      if (!c || c.depth > 60) return;
      push(c.depth - 0.08, function () {
        var u = c.scale;
        g.line(c.x - u * 0.5, c.y - u * 0.3, c.x - u * 1.7, c.y - u * 1.1, "#f3e2b3", Math.max(3, u * 0.16));
        g.line(c.x + u * 0.5, c.y - u * 0.3, c.x + u * 1.7, c.y - u * 1.1, "#f3e2b3", Math.max(3, u * 0.16));
        btcCoin(g, c.x, c.y + u * 0.25, Math.max(8, u * 0.55));
      });
    })();

    // Yankee Stadium (east back): bowl, light towers
    box(17.8, -18.3, 29.3, -12.2, 0, 5.6, "#2e3a4a", { top: "#3f5066" });
    windows(17.8, 29.3, -12.15, 1.6, 4.6, "#cfe4ff");
    sign(23.5, -11.9, 5.15, "YANKEE STADIUM", "rgba(8,18,40,0.94)", "#ffffff", 30, true);
    [[18.6, -17.6], [28.5, -17.6], [18.6, -12.9], [28.5, -12.9]].forEach(function (tp) {
      box(tp[0] - 0.14, tp[1] - 0.14, tp[0] + 0.14, tp[1] + 0.14, 0, 9.5, "#22262f");
      (function (x, y) {
        var c = cam.project(x, y, 9.9);
        if (!c || c.depth > 70) return;
        push(c.depth - 0.05, function () {
          var w = Math.max(14, c.scale * 1.5), h = Math.max(8, c.scale * 0.8);
          g.rect(c.x - w / 2, c.y - h / 2, w, h, "#fff6d8", "rgba(0,0,0,0.4)", 1);
          g.circle(c.x, c.y, w * 0.85, "rgba(255,246,200,0.16)");
        });
      })(tp[0], tp[1]);
    });

    // Trading desk cave (east of exchange)
    box(6.6, -6.6, 11, -3.9, 0, 3.1, "#4a4038", { top: "#5f5347" });
    sign(8.8, -3.75, 3.45, "TRADING DESK CAVE", "rgba(16,12,8,0.92)", "#ffd27a", 22);
    (function () {
      var c = cam.project(8.8, -3.85, 1.35);
      if (!c || c.depth > 50) return;
      push(c.depth - 0.07, function () {
        g.ellipse(c.x, c.y, Math.max(10, c.scale * 1.05), Math.max(14, c.scale * 1.35), "#0a0c10");
        g.text("📈", c.x, c.y - c.scale * 0.2, Math.max(12, c.scale * 0.7), "#39d353", "center", "900");
      });
    })();

    // ---------- plaza props ----------
    // Charging Bull statue: bronze, head lowered, horns curved, tail up,
    // legs in charge pose, on a cobblestone plinth. Drawn as a detailed
    // profile sprite so it reads like the real Wall Street statue.
    box(-3.6, -1.1, 4.3, 2.7, 0, 0.55, "#454b58", { top: "#596070" });
    box(-3.2, -0.7, 3.9, 2.3, 0.55, 0.9, "#3a404c", { top: "#4c5260" });
    (function () {
      var base = cam.project(0.35, 0.8, 0.9);
      if (!base || base.depth > 70) return;
      push(base.depth - 0.12, function () {
        var u = base.scale;               // pixels per world unit
        var cx = base.x, feet = base.y;
        var L = 8.9 * u, H = 4.75 * u;      // statue length and height
        var x0 = cx - L / 2, yTop = feet - H;
        var bronze = "#8a5f1e", bronzeHi = "#c9973f", bronzeLite = "#e8bc62", bronzeDark = "#5e3f12";
        // shadow on plinth
        g.ellipse(cx, feet + u * 0.06, L * 0.46, Math.max(3, u * 0.22), "rgba(0,0,0,0.45)");
        // tail up and curved over the back, tuft at the end
        var tailPts = [[x0 + L * 0.06, yTop + H * 0.34], [x0 - L * 0.02, yTop + H * 0.1],
                       [x0 + L * 0.05, yTop - H * 0.1], [x0 + L * 0.14, yTop - H * 0.16]];
        for (var ti = 1; ti < tailPts.length; ti++)
          g.line(tailPts[ti - 1][0], tailPts[ti - 1][1], tailPts[ti][0], tailPts[ti][1], bronzeDark, Math.max(3, u * 0.13));
        g.circle(x0 + L * 0.15, yTop - H * 0.15, Math.max(4, u * 0.2), bronzeDark);
        // far legs, darker
        function leg(hx, hy, kx, ky, fx2, fy2, col, wdt) {
          g.poly([[hx - wdt * 0.62, hy - wdt * 0.3], [hx + wdt * 0.62, hy - wdt * 0.3],
                  [kx + wdt * 0.4, ky], [kx - wdt * 0.4, ky]], col);
          g.poly([[kx - wdt * 0.4, ky], [kx + wdt * 0.4, ky],
                  [fx2 + wdt * 0.3, fy2 - wdt * 0.25], [fx2 - wdt * 0.3, fy2 - wdt * 0.25]], col);
          g.ellipse(kx, ky, wdt * 0.42, wdt * 0.36, col);
          g.ellipse(fx2 + wdt * 0.28, fy2 - wdt * 0.12, wdt * 0.58, wdt * 0.3, bronzeDark); // hoof
          g.ellipse(fx2 + wdt * 0.1, fy2 - wdt * 0.24, wdt * 0.3, wdt * 0.14, bronzeHi);
        }
        var lw = Math.max(7, u * 0.58);
        leg(x0 + L * 0.2, yTop + H * 0.62, x0 + L * 0.1, yTop + H * 0.82, x0 + L * 0.05, feet, bronzeDark, lw);
        leg(x0 + L * 0.74, yTop + H * 0.66, x0 + L * 0.86, yTop + H * 0.84, x0 + L * 0.94, feet, bronzeDark, lw);
        // muscular body: rump, barrel, shoulder hump, neck sloping down
        g.poly([
          [x0 + L * 0.04, yTop + H * 0.3], [x0 + L * 0.16, yTop + H * 0.14],
          [x0 + L * 0.42, yTop + H * 0.1], [x0 + L * 0.66, yTop + H * 0.13],
          [x0 + L * 0.8, yTop + H * 0.26], [x0 + L * 0.84, yTop + H * 0.48],
          [x0 + L * 0.72, yTop + H * 0.68], [x0 + L * 0.45, yTop + H * 0.74],
          [x0 + L * 0.18, yTop + H * 0.7], [x0 + L * 0.05, yTop + H * 0.52]
        ], bronze);
        // rounded barrel, rump and shoulder masses over the silhouette
        g.ellipse(x0 + L * 0.42, yTop + H * 0.42, L * 0.3, H * 0.3, bronze);
        g.ellipse(x0 + L * 0.17, yTop + H * 0.4, L * 0.15, H * 0.27, bronze);
        g.ellipse(x0 + L * 0.68, yTop + H * 0.4, L * 0.16, H * 0.29, bronze);
        g.ellipse(x0 + L * 0.42, yTop + H * 0.3, L * 0.27, H * 0.2, bronzeHi);
        // polished bronze highlights along the back and shoulder
        g.poly([
          [x0 + L * 0.16, yTop + H * 0.15], [x0 + L * 0.42, yTop + H * 0.11],
          [x0 + L * 0.66, yTop + H * 0.14], [x0 + L * 0.74, yTop + H * 0.3],
          [x0 + L * 0.5, yTop + H * 0.3], [x0 + L * 0.24, yTop + H * 0.3]
        ], bronzeHi);
        g.ellipse(x0 + L * 0.68, yTop + H * 0.36, L * 0.11, H * 0.17, bronzeLite);
        g.ellipse(x0 + L * 0.2, yTop + H * 0.34, L * 0.09, H * 0.15, bronzeHi);
        // belly shadow
        g.poly([
          [x0 + L * 0.18, yTop + H * 0.66], [x0 + L * 0.72, yTop + H * 0.64],
          [x0 + L * 0.66, yTop + H * 0.74], [x0 + L * 0.3, yTop + H * 0.74]
        ], bronzeDark);
        // near legs in charge pose: front leg pawing forward, back leg driving
        leg(x0 + L * 0.16, yTop + H * 0.66, x0 + L * 0.24, yTop + H * 0.86, x0 + L * 0.18, feet, bronze, lw * 1.12);
        leg(x0 + L * 0.78, yTop + H * 0.68, x0 + L * 0.7, yTop + H * 0.88, x0 + L * 0.8, feet, bronze, lw * 1.12);
        // head lowered, charging east: skull, muzzle, nostrils, eye, ear
        var hx = x0 + L * 0.9, hy = yTop + H * 0.52;
        g.poly([
          [x0 + L * 0.78, yTop + H * 0.3], [hx - L * 0.02, hy - H * 0.14],
          [hx + L * 0.09, hy - H * 0.02], [hx + L * 0.1, hy + H * 0.16],
          [hx + L * 0.02, hy + H * 0.26], [x0 + L * 0.8, yTop + H * 0.66]
        ], bronze);
        g.ellipse(hx + L * 0.055, hy + H * 0.13, L * 0.055, H * 0.11, bronzeHi); // muzzle
        g.circle(hx + L * 0.085, hy + H * 0.1, Math.max(2.5, u * 0.09), "#2e1e08"); // nostril
        g.circle(hx + L * 0.045, hy + H * 0.17, Math.max(2, u * 0.07), "#2e1e08");
        g.circle(hx - L * 0.01, hy - H * 0.02, Math.max(3, u * 0.1), "#1c1206");    // eye
        g.line(hx - L * 0.05, hy - H * 0.09, hx + L * 0.03, hy - H * 0.05, bronzeDark, Math.max(3, u * 0.1)); // brow
        g.ellipse(hx - L * 0.07, hy + H * 0.02, L * 0.035, H * 0.06, bronzeDark);   // ear
        // big curved horns sweeping out and up, polished tips
        function horn(sx, sy, mx, my, tx, ty, col, wdt) {
          g.line(sx, sy, mx, my, col, wdt);
          g.line(mx, my, tx, ty, col, wdt * 0.72);
          g.circle(tx, ty, wdt * 0.36, "#f3e2b3");
        }
        horn(hx - L * 0.04, hy - H * 0.12, hx + L * 0.02, hy - H * 0.34, hx + L * 0.13, hy - H * 0.42, bronzeLite, Math.max(5, u * 0.3));
        horn(hx - L * 0.09, hy - H * 0.1, hx - L * 0.16, hy - H * 0.3, hx - L * 0.1, hy - H * 0.44, bronzeHi, Math.max(5, u * 0.27));
        // steam from nostrils
        for (var si2 = 0; si2 < 3; si2++) {
          var ph = (t * 0.7 + si2 / 3) % 1;
          g.circle(hx + L * 0.12 + ph * L * 0.14, hy + H * 0.14 + ph * H * 0.1,
                   Math.max(3, u * (0.12 + ph * 0.3)), "rgba(225,232,240," + (0.4 * (1 - ph)) + ")");
        }
      });
    })();
    sign(0.3, 2.75, 1.35, "CHARGING BULL", "rgba(10,10,16,0.88)", "#ffd27a", 24);
    // plaza ring
    (function () {
      var c = cam.project(0.3, 0.8, 0.03);
      if (!c) return;
      push(c.depth + 0.4, function () {
        var pts = [];
        for (var i = 0; i <= 28; i++) {
          var a = (i / 28) * Math.PI * 2;
          var p = cam.project(0.3 + Math.cos(a) * 6.4, 0.8 + Math.sin(a) * 4.6, 0.03);
          if (p) pts.push([p.x, p.y]);
        }
        for (var j = 1; j < pts.length; j++) g.line(pts[j - 1][0], pts[j - 1][1], pts[j][0], pts[j][1], "rgba(247,147,26,0.55)", 3);
      });
    })();

    // Cee-lo dice table + players + dice
    box(-11.6, 1.2, -6.8, 4.5, 0, 0.95, "#1d5c34", { top: "#277a45" });
    sign(-9.2, 4.75, 2.5, "CEE-LO • 4-5-6 WINS", "rgba(8,40,20,0.92)", "#c8ffd8", 22);
    person(-11.9, 2.8, "#8a5a3b", "#7a1f1f", "#22262f", "#14100c", 0);
    person(-6.5, 2.8, "#c98a5e", "#1f3a7a", "#22262f", null, 0);
    person(-9.2, 0.7, "#6b4226", "#3a3a3a", "#1c1c22", "#f7931a", 0, "BANKER");
    (function () {
      var c = cam.project(-9.2, 2.85, 1.35);
      if (!c || c.depth > 42) return;
      var dice = state.dice || [4, 5, 6];
      push(c.depth - 0.09, function () {
        dice.forEach(function (d, i) {
          var s = Math.max(15, c.scale * 0.52);
          var x = c.x + (i - 1) * s * 1.25, y = c.y;
          g.rect(x - s / 2, y - s / 2, s, s, "#fffaf0", "#8a6a2a", 2);
          var pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
            4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
            6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[d] || [];
          pip.forEach(function (pp) { g.circle(x + pp[0] * s * 0.26, y + pp[1] * s * 0.26, Math.max(2, s * 0.1), "#14100c"); });
        });
      });
    })();

    // Miner heaters: machines with orange glow, bums warming hands
    for (var mi = 0; mi < 4; mi++) {
      (function (i) {
        var x = -16.6 + i * 2.1;
        box(x, 4.3, x + 1.7, 5.9, 0, 1.5, "#2b2f38", { top: "#3a3f4a" });
        var c = cam.project(x + 0.85, 5.95, 0.85);
        if (c && c.depth < 50) push(c.depth - 0.07, function () {
          var glow = 0.75 + Math.sin(t * 6 + i * 1.7) * 0.25;
          g.circle(c.x, c.y, Math.max(5, c.scale * 0.42), "rgba(247,120,26," + (0.35 * glow) + ")");
          g.circle(c.x, c.y, Math.max(3, c.scale * 0.2), "rgba(255,170,60," + (0.85 * glow) + ")");
        });
      })(mi);
    }
    sign(-13.5, 6.25, 2.35, "MINER HEATERS", "rgba(30,16,4,0.92)", "#ffb35c", 22);
    person(-14.8, 6.9, "#8a5a3b", "#4a4a52", "#26262e", "#333333", Math.abs(Math.sin(t * 2.2)) * 0.05);
    person(-12.2, 6.9, "#c98a5e", "#5c3a1e", "#26262e", null, Math.abs(Math.cos(t * 2.2)) * 0.05);

    // Carts: striped canopy, counter, wheels, goods on display. No emoji.
    function cart(x, y, body, signText, signBg, signFg, kind) {
      // shadow, body with panel shading, counter top
      var sh = cam.project(x, y + 0.4, 0.02);
      if (sh) push(sh.depth + 0.15, function () {
        g.ellipse(sh.x, sh.y, Math.max(8, sh.scale * 1.7), Math.max(3, sh.scale * 0.3), "rgba(0,0,0,0.4)");
      });
      box(x - 1.35, y - 0.8, x + 1.35, y + 0.8, 0.42, 1.5, body, { top: shade(body, 1.3) });
      box(x - 1.48, y - 0.92, x + 1.48, y + 0.92, 1.5, 1.62, "#e8e2d2", { top: "#fffaf0" });
      // canopy poles and striped awning
      [[-1.35, 0.8], [1.35, 0.8]].forEach(function (pp) {
        box(x + pp[0] - 0.05, y + pp[1] - 0.05, x + pp[0] + 0.05, y + pp[1] + 0.05, 1.5, 2.72, "#2c2c34");
      });
      for (var ai = 0; ai < 6; ai++) {
        var ax1 = x - 1.62 + ai * 0.54;
        box(ax1, y - 1.02, ax1 + 0.54, y + 1.02, 2.72, 2.86, ai % 2 ? "#f2ead8" : body,
            { top: ai % 2 ? "#fffaf0" : shade(body, 1.25) });
      }
      // scalloped valance on the front edge
      var vc = cam.project(x, y + 1.04, 2.62);
      if (vc && vc.depth < 42) push(vc.depth - 0.07, function () {
        for (var vi = 0; vi < 9; vi++) {
          var vp = cam.project(x - 1.44 + vi * 0.36, y + 1.04, 2.62);
          if (vp) g.circle(vp.x, vp.y, Math.max(3, vp.scale * 0.17), vi % 2 ? "#f2ead8" : shade(body, 1.15));
        }
      });
      // big spoked wheels
      [[-1.05, 0.86], [1.05, 0.86]].forEach(function (wp) {
        var wc = cam.project(x + wp[0], y + wp[1], 0.42);
        if (!wc || wc.depth > 45) return;
        push(wc.depth - 0.06, function () {
          var r = Math.max(5, wc.scale * 0.42);
          g.circle(wc.x, wc.y, r, "#191b20");
          g.circle(wc.x, wc.y, r * 0.72, "#4a4f5c");
          g.circle(wc.x, wc.y, r * 0.22, "#c9ccd4");
          for (var sp2 = 0; sp2 < 4; sp2++) {
            var a = sp2 * Math.PI / 4 + 0.4;
            g.line(wc.x - Math.cos(a) * r * 0.68, wc.y - Math.sin(a) * r * 0.68,
                   wc.x + Math.cos(a) * r * 0.68, wc.y + Math.sin(a) * r * 0.68, "#8a8f9a", Math.max(1.5, r * 0.09));
          }
        });
      });
      sign(x, y + 1.1, 3.25, signText, signBg, signFg, 21);
      // goods on the counter, drawn, not emoji
      var gc = cam.project(x, y + 0.95, 1.95);
      if (gc && gc.depth < 40) push(gc.depth - 0.08, function () {
        var u = gc.scale;
        if (kind === "pizza") {
          g.circle(gc.x, gc.y, Math.max(8, u * 0.42), "#e8b45a", "#b57a2e", Math.max(2, u * 0.07));
          [[-0.18, -0.1], [0.16, -0.16], [0.02, 0.14], [-0.2, 0.16], [0.22, 0.1]].forEach(function (pp) {
            g.circle(gc.x + pp[0] * u, gc.y + pp[1] * u, Math.max(2.5, u * 0.09), "#a33b2e");
          });
        } else if (kind === "ice") {
          [["#e4577a", -0.42], ["#ffd27a", 0], ["#7ad0e8", 0.42]].forEach(function (cup) {
            var cx2 = gc.x + cup[1] * u;
            g.poly([[cx2 - u * 0.17, gc.y - u * 0.08], [cx2 + u * 0.17, gc.y - u * 0.08],
                    [cx2 + u * 0.1, gc.y + u * 0.34], [cx2 - u * 0.1, gc.y + u * 0.34]], "#f2ead8");
            g.ellipse(cx2, gc.y - u * 0.16, u * 0.19, u * 0.14, cup[0]);
            g.line(cx2 + u * 0.08, gc.y - u * 0.2, cx2 + u * 0.24, gc.y - u * 0.46, "#e4577a", Math.max(2, u * 0.045));
          });
        } else if (kind === "water") {
          for (var bi2 = -2; bi2 <= 2; bi2++) {
            var bx2 = gc.x + bi2 * u * 0.3;
            g.rect(bx2 - u * 0.1, gc.y - u * 0.22, u * 0.2, u * 0.52, "#7ad0e8");
            g.rect(bx2 - u * 0.055, gc.y - u * 0.36, u * 0.11, u * 0.16, "#2e5a9a");
            g.rect(bx2 - u * 0.1, gc.y + u * 0.02, u * 0.2, u * 0.14, "#f2ead8");
          }
        } else if (kind === "banana") {
          for (var ni = -2; ni <= 2; ni++) {
            var nx = gc.x + ni * u * 0.3;
            g.line(nx - u * 0.16, gc.y - u * 0.3, nx + u * 0.05, gc.y + u * 0.05, "#ffd83a", Math.max(3, u * 0.11));
            g.line(nx + u * 0.05, gc.y + u * 0.05, nx + u * 0.2, gc.y - u * 0.28, "#f2c41e", Math.max(3, u * 0.11));
          }
        }
      });
    }
    cart(-8.5, 8.2, "#a33b2e", "PIZZA • 5,000 SATS", "rgba(50,12,8,0.92)", "#ffd27a", "pizza");
    person(-8.5, 9.9, "#c98a5e", "#e8e2d2", "#333333", "#a33b2e", 0);
    cart(6.5, 8.4, "#2e7a8a", "ITALIAN ICES", "rgba(8,36,44,0.92)", "#c8f4ff", "ice");
    person(6.5, 10.1, "#8a5a3b", "#ffd27a", "#333333", null, 0);
    cart(-3.5, 8.6, "#2e5a9a", "WATER • BTC ONLY", "rgba(8,24,52,0.92)", "#c8e4ff", "water");
    person(-3.5, 10.3, "#6b4226", "#f7931a", "#26262e", "#14100c", 0, "WATER!");
    cart(11.5, 4.85, "#c9a227", "BANANAS", "rgba(52,40,4,0.92)", "#ffe98a", "banana");
    person(12.2, 6.4, "#8a5a3b", "#39d353", "#26262e", null, 0);

    // Subway entrance
    box(-23, 6.8, -17.9, 9.7, 0, 0.5, "#3c414e", { top: "#4c5260" });
    for (var st = 0; st < 4; st++) box(-22.4 + st * 0.0, 7.3 + st * 0.55, -18.5, 7.85 + st * 0.55, 0.5 - st * 0.13, 0.62 - st * 0.13, "#2c3038");
    [[-22.8, 9.5], [-18.1, 9.5]].forEach(function (pp) { box(pp[0] - 0.09, pp[1] - 0.09, pp[0] + 0.09, pp[1] + 0.09, 0, 3.0, "#1d6b3a"); });
    sign(-20.45, 9.7, 3.35, "🚇 SUBWAY • BTC TRAIN", "rgba(6,34,18,0.94)", "#c8ffd8", 22);

    // Streetball court + hoop
    (function () {
      var c = cam.project(18.6, 7.2, 0.04);
      if (!c) return;
      push(c.depth + 0.3, function () {
        var pts = [];
        for (var i = 0; i <= 24; i++) {
          var a = (i / 24) * Math.PI * 2;
          var p = cam.project(18.6 + Math.cos(a) * 2.6, 7.2 + Math.sin(a) * 2.6, 0.04);
          if (p) pts.push([p.x, p.y]);
        }
        for (var j = 1; j < pts.length; j++) g.line(pts[j - 1][0], pts[j - 1][1], pts[j][0], pts[j][1], "rgba(255,255,255,0.75)", 3);
      });
    })();
    box(22.35, 6.9, 22.6, 7.15, 0, 3.9, "#3c414e");
    (function () {
      var c = cam.project(22.15, 7.0, 3.65);
      if (!c || c.depth > 55) return;
      push(c.depth - 0.07, function () {
        var w = Math.max(18, c.scale * 1.5), h = Math.max(13, c.scale * 1.05);
        g.rect(c.x - w / 2, c.y - h / 2, w, h, "rgba(240,244,248,0.92)", "#c23b2e", 3);
        g.ellipse(c.x - w * 0.55, c.y + h * 0.55, Math.max(7, c.scale * 0.42), Math.max(3, c.scale * 0.16), null, "#f7931a", 3);
        for (var ni = -2; ni <= 2; ni++)
          g.line(c.x - w * 0.55 + ni * c.scale * 0.18, c.y + h * 0.58, c.x - w * 0.55 + ni * c.scale * 0.1, c.y + h * 0.58 + c.scale * 0.55, "rgba(255,255,255,0.85)", Math.max(1.5, c.scale * 0.035));
      });
    })();
    sign(18.6, 10.0, 2.6, "STREETBALL", "rgba(10,30,16,0.9)", "#c8ffd8", 20);
    person(17.2, 6.2, "#6b4226", "#e8e2d2", "#7a1f1f", null, Math.abs(Math.sin(t * 3)) * 0.12);
    person(20.0, 8.4, "#8a5a3b", "#1f3a7a", "#e8e2d2", null, Math.abs(Math.cos(t * 3)) * 0.12);

    // DMX pitbull tribute: statue, dog house, flowers
    box(-17.0, 11.3, -13.4, 14.0, 0, 0.45, "#4a4f5c", { top: "#5d6372" });
    box(-16.6, 12.9, -14.6, 14.0, 0.45, 1.9, "#6b4a2e", { top: "#7a1f1f" }); // dog house
    (function () {
      var c = cam.project(-14.3, 12.4, 1.15);
      if (!c || c.depth > 50) return;
      push(c.depth - 0.08, function () {
        var u = c.scale;
        g.ellipse(c.x, c.y + u * 0.35, u * 0.52, u * 0.62, "#8a8f9a");            // sitting body
        g.circle(c.x, c.y - u * 0.42, u * 0.4, "#9aa0ab");                          // head
        g.poly([[c.x - u * 0.38, c.y - u * 0.62], [c.x - u * 0.18, c.y - u * 1.05], [c.x - u * 0.02, c.y - u * 0.66]], "#7d838f");
        g.poly([[c.x + u * 0.38, c.y - u * 0.62], [c.x + u * 0.18, c.y - u * 1.05], [c.x + u * 0.02, c.y - u * 0.66]], "#7d838f");
        g.ellipse(c.x, c.y - u * 0.28, u * 0.24, u * 0.17, "#aab0bb");              // muzzle
        g.circle(c.x - u * 0.16, c.y - u * 0.5, Math.max(2, u * 0.05), "#14100c");
        g.circle(c.x + u * 0.16, c.y - u * 0.5, Math.max(2, u * 0.05), "#14100c");
        g.line(c.x - u * 0.3, c.y - u * 0.08, c.x + u * 0.3, c.y - u * 0.08, "#ffd27a", Math.max(3, u * 0.1)); // gold collar
        btcCoin(g, c.x, c.y + u * 0.08, Math.max(4, u * 0.13));
        // flowers
        [[-0.8, 0.85, "#e4577a"], [-0.45, 0.95, "#ffd27a"], [0.55, 0.9, "#e4577a"], [0.85, 0.8, "#ffffff"]].forEach(function (fl) {
          g.circle(c.x + fl[0] * u, c.y + fl[1] * u, Math.max(3, u * 0.11), fl[2]);
        });
      });
    })();
    sign(-15.2, 14.2, 2.75, "DMX • REST IN PEACE • LOYAL FOREVER", "rgba(10,10,16,0.92)", "#ffd27a", 20);

    // Yellow cabs on the street
    function taxi(x, y) {
      box(x - 2.1, y - 0.95, x + 2.1, y + 0.95, 0.35, 1.15, "#e8b81e", { top: "#f5c93a" });
      box(x - 1.15, y - 0.8, x + 1.05, y + 0.8, 1.15, 1.95, "#d8a812", { top: "#e8b81e" });
      windows(x - 1.15, x + 1.05, y + 0.82, 1.35, 1.8, "#bfe0f2");
      [[-1.45, -0.95], [1.45, -0.95], [-1.45, 0.95], [1.45, 0.95]].forEach(function (wp) {
        box(x + wp[0] - 0.34, y + wp[1] - 0.14, x + wp[0] + 0.34, y + wp[1] + 0.14, 0, 0.68, "#101216");
      });
      sign(x, y + 1.0, 2.35, "TAXI", "rgba(20,16,4,0.9)", "#ffd27a", 18);
    }
    taxi(13.5 + (state.taxiOffset || 0), 15.9);
    taxi(-25.5, 15.9);

    // Street lamps with warm glow
    [[-20, 10.6], [-6, 10.6], [8, 10.6], [22, 10.6], [-15, -4.5], [15, -4.5], [5.2, 5.6], [-5.2, 5.6]].forEach(function (lp) {
      box(lp[0] - 0.09, lp[1] - 0.09, lp[0] + 0.09, lp[1] + 0.09, 0, 4.3, "#22262f");
      (function (x, y) {
        var c = cam.project(x, y, 4.45);
        if (!c || c.depth > 60) return;
        push(c.depth - 0.05, function () {
          g.circle(c.x, c.y, Math.max(8, c.scale * 0.42), "rgba(255,205,110,0.15)");
          g.circle(c.x, c.y, Math.max(4, c.scale * 0.2), "#ffe2a0");
        });
      })(lp[0], lp[1]);
    });
    // trash cans + hydrant
    [[-18.5, 10.4], [15, 10.4], [-5.5, 6.6]].forEach(function (tc) {
      box(tc[0] - 0.4, tc[1] - 0.4, tc[0] + 0.4, tc[1] + 0.4, 0, 1.15, "#3f4a42", { top: "#55645a" });
    });
    box(4.6, 10.2, 5.15, 10.75, 0, 0.95, "#c23b2e", { top: "#e4574a" });

    // Jamie Miner walking the south sidewalk
    if (state.jamie) {
      var jb = Math.abs(Math.sin(t * 7)) * 0.09;
      person(state.jamie.x, state.jamie.y, "#c98a5e", "#5c5c66", "#2c2c34", "#7a1f1f", jb, "JAMIE MINER");
      sign(state.jamie.x, state.jamie.y, 2.95, "LOOSIES FOR MEME COINS!", "rgba(40,10,10,0.9)", "#ffb3a0", 17);
    }

    // Guide marker
    if (state.guide) {
      var gp = cam.project(state.guide.x, state.guide.y, 0.05);
      if (gp) {
        push(gp.depth + 0.2, function () {
          var pts = [];
          for (var i = 0; i <= 24; i++) {
            var a = (i / 24) * Math.PI * 2, pulse = 1 + Math.sin(t * 5) * 0.1;
            var p = cam.project(state.guide.x + Math.cos(a) * 2.1 * pulse, state.guide.y + Math.sin(a) * 2.1 * pulse, 0.05);
            if (p) pts.push([p.x, p.y]);
          }
          for (var j = 1; j < pts.length; j++) g.line(pts[j - 1][0], pts[j - 1][1], pts[j][0], pts[j][1], "#39d353", 4);
        });
        sign(state.guide.x, state.guide.y, 4.6 + Math.sin(t * 5) * 0.25, "▼ " + state.guide.name.toUpperCase(), "rgba(8,50,22,0.94)", "#c8ffd8", 24);
      }
    }

    // ---------- draw world far to near ----------
    items.sort(function (a, b) { return b.d - a.d; });
    items.forEach(function (it) { it.fn(); });

    // depth fog at the horizon and a soft vignette for night depth
    g.rect(0, cam.horizon - VH * 0.04, VW, VH * 0.08, "rgba(96,124,168,0.07)");
    g.rect(0, cam.horizon - VH * 0.014, VW, VH * 0.03, "rgba(120,148,190,0.06)");
    g.rect(0, 0, VW, VH * 0.045, "rgba(0,0,0,0.28)");
    g.rect(0, VH * 0.955, VW, VH * 0.045, "rgba(0,0,0,0.32)");
    g.rect(0, 0, VW * 0.035, VH, "rgba(0,0,0,0.22)");
    g.rect(VW * 0.965, 0, VW * 0.035, VH, "rgba(0,0,0,0.22)");

    // basketball: resting, rolling, or flying with a real arc
    var ball = state.ball || { x: 18.6, y: 7.2, z: 0.32, held: false };
    if (!ball.held) {
      var bp = cam.project(ball.x, ball.y, ball.z || 0.32);
      var bshadow = cam.project(ball.x, ball.y, 0.02);
      if (bshadow) g.ellipse(bshadow.x, bshadow.y, Math.max(5, bshadow.scale * 0.34), Math.max(2, bshadow.scale * 0.1), "rgba(0,0,0,0.45)");
      if (bp) {
        var br = Math.max(6, bp.scale * 0.32);
        g.circle(bp.x, bp.y, br, "#e06a1e", "#7a3a10", 2);
        g.line(bp.x - br, bp.y, bp.x + br, bp.y, "#7a3a10", Math.max(1.5, br * 0.09));
        g.line(bp.x, bp.y - br, bp.x, bp.y + br, "#7a3a10", Math.max(1.5, br * 0.09));
        g.ellipse(bp.x, bp.y, br * 0.55, br, null, "#7a3a10", Math.max(1.5, br * 0.09));
      }
    }

    // guide direction arrow when target is off screen or behind
    if (state.guide && state.player) {
      var gdx = state.guide.x - state.player.x, gdy = state.guide.y - state.player.y;
      var bearing = Math.atan2(gdx, -gdy);
      var rel = bearing - cam.heading;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      if (Math.abs(rel) > 0.62) {
        var ax = cam.cx + Math.max(-1, Math.min(1, rel)) * VW * 0.34;
        var ay = VH * 0.2;
        g.circle(ax, ay, 26, "rgba(8,50,22,0.92)");
        var dirx = rel > 0 ? 1 : -1;
        g.poly([[ax + dirx * 15, ay], [ax - dirx * 8, ay - 11], [ax - dirx * 8, ay + 11]], "#39d353");
        g.text(state.guide.name, ax, ay + 42, 15, "#c8ffd8", "center", "900", "rgba(8,50,22,0.9)");
      }
    }

    drawPlayerBull(g, state, cam, t);
    if (ball.held) {
      var hbR = VH * 0.055, hbX = VW / 2 + VH * 0.13, hbY = VH * 0.78 + Math.sin(t * 3) * VH * 0.006;
      g.circle(hbX, hbY, hbR, "#e06a1e", "#7a3a10", 3);
      g.line(hbX - hbR, hbY, hbX + hbR, hbY, "#7a3a10", 3);
      g.line(hbX, hbY - hbR, hbX, hbY + hbR, "#7a3a10", 3);
      g.ellipse(hbX, hbY, hbR * 0.55, hbR, null, "#7a3a10", 3);
      g.text("HOLD SHOOT, RELEASE IN GREEN", VW / 2, VH * 0.66, Math.max(14, VH * 0.024), "#ffe9b0", "center", "900", "rgba(8,10,18,0.85)");
    }

    // smoking the loosie: cigarette at the muzzle, smoke puffs rising
    if (state.smoking) {
      var cigX = VW / 2 + VH * 0.045, cigY = VH * 0.645;
      g.line(cigX, cigY, cigX + VH * 0.075, cigY + VH * 0.018, "#f2ead8", Math.max(4, VH * 0.011));
      g.circle(cigX + VH * 0.078, cigY + VH * 0.019, Math.max(3, VH * 0.009), "#ff7a2a");
      for (var pi = 0; pi < 5; pi++) {
        var ph = ((t * 0.55) + pi / 5) % 1;
        g.circle(cigX + VH * 0.08 + Math.sin(ph * 9 + pi) * VH * 0.02 + ph * VH * 0.05,
                 cigY - ph * VH * 0.24,
                 VH * (0.012 + ph * 0.035),
                 "rgba(225,232,240," + (0.5 * (1 - ph)) + ")");
      }
      g.text("SMOKING THE LOOSIE", VW / 2, VH * 0.585, Math.max(14, VH * 0.024), "#ffe9b0", "center", "900", "rgba(8,10,18,0.85)");
    }
    // held vendor item in the bull's left hand
    if (state.heldItem) {
      var hiX = VW / 2 - VH * 0.14, hiY = VH * 0.76;
      g.circle(hiX, hiY, VH * 0.052, "rgba(255,250,235,0.95)", "#8a6a2a", 3);
      if (state.heldItem.emoji === "₿") btcCoin(g, hiX, hiY, VH * 0.042);
      else g.text(state.heldItem.emoji, hiX, hiY + VH * 0.004, VH * 0.062, "#14100c", "center", "900");
      g.text(state.heldItem.label, VW / 2, VH * 0.715, Math.max(14, VH * 0.024), "#ffe9b0", "center", "900", "rgba(8,10,18,0.85)");
    }
    // spot action effects: visible feedback for every interaction
    if (state.effect) {
      var ek = state.effect.kind, et = t;
      var ex = VW / 2, ey = VH * 0.3;
      if (ek === "flash") g.rect(0, 0, VW, VH, "rgba(255,255,255,0.55)");
      else if (ek === "bell") {
        g.text("🔔 DING DING DING!", ex, ey, Math.max(24, VH * 0.05), "#ffd27a", "center", "900", "rgba(20,14,4,0.9)");
        g.text(state.effect.text || "", ex, ey + VH * 0.07, Math.max(17, VH * 0.032), "#39d353", "center", "900", "rgba(8,20,10,0.9)");
      } else if (ek === "hearts") {
        for (var hi2 = 0; hi2 < 7; hi2++) {
          var hp = ((et * 0.7) + hi2 / 7) % 1;
          g.text("❤️", ex + Math.sin(hi2 * 2.4) * VW * 0.09, VH * 0.62 - hp * VH * 0.3,
                 Math.max(16, VH * 0.04), "#e4577a", "center", "900");
        }
      } else if (ek === "warm") {
        g.circle(ex, VH * 0.72, VH * 0.16, "rgba(247,120,26,0.28)");
        g.text("🔥 WARM HANDS, HOT HASH", ex, ey, Math.max(20, VH * 0.04), "#ffb35c", "center", "900", "rgba(30,16,4,0.9)");
      } else if (ek === "train") {
        var tx2 = ((et * 0.45) % 1.3 - 0.15) * VW;
        g.rect(tx2 - VW * 0.34, VH * 0.52, VW * 0.68, VH * 0.17, "#2e5a9a", "#14100c", 3);
        g.rect(tx2 - VW * 0.34, VH * 0.52, VW * 0.68, VH * 0.045, "#f7931a");
        for (var tw = 0; tw < 6; tw++)
          g.rect(tx2 - VW * 0.3 + tw * VW * 0.105, VH * 0.585, VW * 0.07, VH * 0.06, "#ffe2a0");
        g.text("🚇 BTC TRAIN TO THE MOON", ex, ey, Math.max(22, VH * 0.045), "#c8ffd8", "center", "900", "rgba(6,34,18,0.92)");
      } else if (ek === "notes") {
        for (var ni2 = 0; ni2 < 8; ni2++) {
          var np = ((et * 0.6) + ni2 / 8) % 1;
          g.text(ni2 % 2 ? "♪" : "♫", ex + Math.sin(ni2 * 1.9 + et * 3) * VW * 0.14, VH * 0.66 - np * VH * 0.36,
                 Math.max(20, VH * 0.055), "#e6ccff", "center", "900");
        }
      } else if (ek === "paint") {
        btcCoin(g, ex, VH * 0.42, VH * 0.11);
        g.text("🎨 FRESH PAINT", ex, ey, Math.max(20, VH * 0.04), "#ffd27a", "center", "900", "rgba(40,24,4,0.9)");
      } else if (ek === "chart") {
        var pts2 = [];
        for (var ci = 0; ci <= 10; ci++)
          pts2.push([VW * 0.3 + ci * VW * 0.04, VH * (0.48 - ci * 0.016 - Math.sin(ci * 1.7 + et * 4) * 0.02)]);
        for (var cj = 1; cj < pts2.length; cj++)
          g.line(pts2[cj - 1][0], pts2[cj - 1][1], pts2[cj][0], pts2[cj][1], "#39d353", 5);
        g.text("📈 NUMBER GO UP", ex, ey, Math.max(22, VH * 0.045), "#39d353", "center", "900", "rgba(6,30,14,0.92)");
      } else if (ek === "cheer") {
        g.text("⚾ PLAY BALL! YANKEES WIN!", ex, ey, Math.max(24, VH * 0.05), "#ffffff", "center", "900", "rgba(8,18,40,0.92)");
        for (var fi = 0; fi < 10; fi++)
          g.circle(VW * (0.15 + (fi % 5) * 0.17), VH * (0.16 + Math.floor(fi / 5) * 0.1) + Math.sin(et * 6 + fi) * 6,
                   Math.max(4, VH * 0.012), fi % 2 ? "#ffd27a" : "#c8e4ff");
      } else if (ek === "eat") {
        g.text(state.effect.text || "YUM!", ex, ey, Math.max(24, VH * 0.05), "#ffe9b0", "center", "900", "rgba(30,20,6,0.9)");
      }
    }
    // speech bubble, top center, clear of the bull
    if (state.speech) {
      var words = String(state.speech.text).split(" "), lines = [], cur = "";
      words.forEach(function (w) {
        if ((cur + " " + w).trim().length > 46 && cur) { lines.push(cur); cur = w; }
        else cur = (cur + " " + w).trim();
      });
      if (cur) lines.push(cur);
      lines = lines.slice(0, 5);
      var bw = Math.min(VW - 24, VW < 640 ? 340 : 520), bh = lines.length * 22 + 20;
      var bx = (VW - bw) / 2, by = VW < 640 ? 46 : Math.max(56, VH * 0.1);
      g.rect(bx, by, bw, bh, "rgba(255,250,235,0.97)", "#8a6a2a", 2);
      lines.forEach(function (ln, li) { g.text(ln, VW / 2, by + 22 + li * 22, 16, "#14100c", "center", "bold"); });
    }
  }

  // Rob's gold Bitcoin Bull, back three-quarter view, bottom center.
  // Rounded shaded forms: muscular back, delts, tapered arms, curved horns,
  // ears, cheek and muzzle turned to camera-right, chain and pendant.
  function drawPlayerBull(g, state, cam, t) {
    var p = state.player || {};
    var VW = cam.VW, VH = cam.VH;
    var moving = !!p.moving;
    var bob = moving ? Math.abs(Math.sin(t * 9)) * VH * 0.013 : Math.sin(t * 2) * VH * 0.003;
    var sway = moving ? Math.sin(t * 9) * VH * 0.007 : 0;
    var cx = VW / 2 + sway;
    var feet = VH * (VW < 640 ? 0.945 : 0.985);
    var H = VH * (VW < 640 ? 0.3 : 0.42);
    var top = feet - H - bob;
    var w = H * 0.5;
    var gold = "#c98a2d", goldHi = "#e5a83a", goldLite = "#f2c063", goldDark = "#9a6418", goldDeep = "#7a4a10";
    function ell(x, y, rx, ry, c) { g.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), c); }
    function limb(x1, y1, x2, y2, x3, y3, w1, w2, c) {
      // two-segment tapered limb with round joints
      g.line(x1, y1, x2, y2, c, w1);
      g.line(x2, y2, x3, y3, c, w2);
      g.circle(x2, y2, w2 * 0.52, c);
    }
    // soft shadow, layered
    ell(cx, feet - H * 0.012, w * 0.85, H * 0.05, "rgba(0,0,0,0.34)");
    ell(cx, feet - H * 0.012, w * 0.6, H * 0.036, "rgba(0,0,0,0.4)");
    // tail from the belt, swinging, tuft
    var tailSwing = Math.sin(t * (moving ? 7 : 2.4)) * w * 0.26;
    var tailBase = [cx - w * 0.1, top + H * 0.64];
    var tailMid = [cx - w * 0.16 + tailSwing * 0.5, top + H * 0.8];
    var tailTip = [cx - w * 0.12 + tailSwing, feet - H * 0.14];
    g.line(tailBase[0], tailBase[1], tailMid[0], tailMid[1], goldDark, Math.max(4, H * 0.024));
    g.line(tailMid[0], tailMid[1], tailTip[0], tailTip[1], goldDark, Math.max(3.5, H * 0.019));
    ell(tailTip[0], tailTip[1], H * 0.032, H * 0.05, goldDeep);
    ell(tailTip[0] - H * 0.01, tailTip[1] - H * 0.018, H * 0.018, H * 0.03, goldDark);
    // legs: muscular thighs, calves, hoof boots with highlight
    var step = moving ? Math.sin(t * 9) : 0;
    [[-1, step], [1, -step]].forEach(function (leg) {
      var sd = leg[0], ph = leg[1];
      var hipX = cx + sd * w * 0.3, hipY = top + H * 0.66;
      var lift = Math.max(0, ph) * H * 0.055;
      var kneeX = cx + sd * w * 0.34 + ph * w * 0.1, kneeY = top + H * 0.82 - lift * 0.5;
      var ankX = cx + sd * w * 0.36 + ph * w * 0.18, ankY = feet - lift - H * 0.075;
      limb(hipX, hipY, kneeX, kneeY, ankX, ankY, H * 0.105, H * 0.07, sd < 0 ? gold : goldDark);
      ell(hipX - sd * w * 0.05, hipY + H * 0.05, w * 0.17, H * 0.075, sd < 0 ? goldHi : gold);
      // hoof boot: rounded toe, sole, shine
      ell(ankX + sd * w * 0.03, feet - lift - H * 0.032, w * 0.21, H * 0.04, "#33261a");
      ell(ankX + sd * w * 0.03, feet - lift - H * 0.055, w * 0.18, H * 0.032, "#4a3826");
      ell(ankX - w * 0.05, feet - lift - H * 0.062, w * 0.08, H * 0.014, "#7a5c3a");
      g.rect(ankX - w * 0.16, feet - lift - H * 0.012, w * 0.36, H * 0.014, "#1c140c");
    });
    // torso back: traps, lats, spine shading, rounded silhouette
    var shY = top + H * 0.3, waistY = top + H * 0.64;
    g.poly([
      [cx - w * 0.66, shY + H * 0.06], [cx - w * 0.42, shY - H * 0.045],
      [cx + w * 0.42, shY - H * 0.045], [cx + w * 0.66, shY + H * 0.06],
      [cx + w * 0.47, waistY], [cx - w * 0.47, waistY]
    ], gold);
    ell(cx, shY + H * 0.1, w * 0.58, H * 0.13, gold);
    ell(cx - w * 0.24, shY + H * 0.12, w * 0.34, H * 0.15, goldHi);   // left lat light
    ell(cx + w * 0.3, shY + H * 0.14, w * 0.3, H * 0.16, goldDark);   // right lat shade
    ell(cx - w * 0.3, shY + H * 0.02, w * 0.26, H * 0.07, goldLite);  // trap highlight
    g.line(cx, shY + H * 0.02, cx, waistY - H * 0.03, "rgba(122,74,16,0.55)", Math.max(3, H * 0.014)); // spine
    // shoulder delts
    ell(cx - w * 0.62, shY + H * 0.055, w * 0.24, H * 0.085, goldHi);
    ell(cx + w * 0.62, shY + H * 0.055, w * 0.24, H * 0.085, goldDark);
    ell(cx - w * 0.68, shY + H * 0.025, w * 0.13, H * 0.04, goldLite);
    // arms: biceps, forearms, wrist bands, fists
    [[-1, -step], [1, step]].forEach(function (arm) {
      var sd = arm[0], ph = arm[1];
      var sx = cx + sd * w * 0.64, sy = shY + H * 0.07;
      var ex = cx + sd * w * 0.82 + ph * w * 0.06, ey = top + H * 0.52;
      var hx = cx + sd * w * 0.76 + ph * w * 0.14, hy = top + H * 0.68;
      limb(sx, sy, ex, ey, hx, hy, H * 0.095, H * 0.066, sd < 0 ? gold : goldDark);
      ell(sx + sd * w * 0.06, sy + H * 0.07, w * 0.17, H * 0.075, sd < 0 ? goldLite : gold); // bicep
      // wrist band with stripe
      g.line(ex + (hx - ex) * 0.62, ey + (hy - ey) * 0.62, ex + (hx - ex) * 0.86, ey + (hy - ey) * 0.86,
             "#7a1f1f", Math.max(6, H * 0.052));
      g.line(ex + (hx - ex) * 0.7, ey + (hy - ey) * 0.7, ex + (hx - ex) * 0.78, ey + (hy - ey) * 0.78,
             "#ffd27a", Math.max(3, H * 0.02));
      ell(hx, hy, H * 0.042, H * 0.048, sd < 0 ? goldHi : gold); // fist
      ell(hx - H * 0.014, hy - H * 0.016, H * 0.02, H * 0.02, goldLite);
    });
    // belt with buckle and loincloth flap with fringe
    g.poly([[cx - w * 0.49, waistY - H * 0.015], [cx + w * 0.49, waistY - H * 0.015],
            [cx + w * 0.46, waistY + H * 0.065], [cx - w * 0.46, waistY + H * 0.065]], "#5e3f0e");
    g.poly([[cx - w * 0.49, waistY - H * 0.015], [cx - w * 0.1, waistY - H * 0.015],
            [cx - w * 0.1, waistY + H * 0.065], [cx - w * 0.46, waistY + H * 0.065]], "#7a5518");
    ell(cx, waistY + H * 0.025, w * 0.13, H * 0.032, "#ffd27a");
    ell(cx, waistY + H * 0.025, w * 0.085, H * 0.02, "#b57f22");
    g.poly([[cx - w * 0.34, waistY + H * 0.065], [cx + w * 0.34, waistY + H * 0.065],
            [cx + w * 0.24, waistY + H * 0.21], [cx, waistY + H * 0.245], [cx - w * 0.24, waistY + H * 0.21]], "#7a4a16");
    g.poly([[cx - w * 0.34, waistY + H * 0.065], [cx - w * 0.05, waistY + H * 0.065],
            [cx - w * 0.08, waistY + H * 0.225], [cx - w * 0.24, waistY + H * 0.21]], "#96601f");
    for (var fri = -3; fri <= 3; fri++)
      g.line(cx + fri * w * 0.085, waistY + H * 0.205, cx + fri * w * 0.095, waistY + H * 0.255,
             "#5e3f0e", Math.max(2.5, H * 0.012));
    // neck and head, back three-quarter: back of skull, cheek, muzzle to the right
    var hy2 = top + H * 0.17, hw = w * 0.5;
    g.poly([[cx - hw * 0.55, hy2 + H * 0.07], [cx + hw * 0.55, hy2 + H * 0.07],
            [cx + w * 0.34, shY + H * 0.02], [cx - w * 0.34, shY + H * 0.02]], goldDark); // thick neck
    // ears under the horns
    [[-1, goldHi], [1, goldDark]].forEach(function (ear) {
      var ex2 = cx + ear[0] * hw * 1.08, ey2 = hy2 + H * 0.035;
      ell(ex2, ey2, hw * 0.36, H * 0.04, ear[1]);
      ell(ex2 + ear[0] * hw * 0.08, ey2, hw * 0.2, H * 0.024, "#8a5a2e");
    });
    // big curved horns: segmented, tapering, ivory gradient to polished tips
    [[-1], [1]].forEach(function (hs) {
      var sd = hs[0];
      var pts = [
        [cx + sd * hw * 0.5, hy2 - H * 0.055],
        [cx + sd * hw * 1.15, hy2 - H * 0.1],
        [cx + sd * hw * 1.7, hy2 - H * 0.19],
        [cx + sd * hw * 1.98, hy2 - H * 0.32]
      ];
      var cols = ["#d8c49a", "#ecd9ae", "#fff3d0"];
      for (var hi = 1; hi < pts.length; hi++)
        g.line(pts[hi - 1][0], pts[hi - 1][1], pts[hi][0], pts[hi][1], cols[hi - 1],
               Math.max(6, H * (0.078 - hi * 0.016)));
      g.circle(pts[3][0], pts[3][1], Math.max(3, H * 0.016), "#fffaf0");
      ell(cx + sd * hw * 0.52, hy2 - H * 0.05, hw * 0.2, H * 0.032, goldDeep); // horn base
    });
    // skull: layered gold, forehead light, back shade
    ell(cx, hy2, hw, H * 0.14, gold);
    ell(cx - hw * 0.28, hy2 - H * 0.035, hw * 0.66, H * 0.105, goldHi);
    ell(cx - hw * 0.42, hy2 - H * 0.06, hw * 0.4, H * 0.06, goldLite);
    ell(cx + hw * 0.48, hy2 + H * 0.045, hw * 0.52, H * 0.1, goldDark);
    // tuft of hair between horns
    ell(cx - hw * 0.1, hy2 - H * 0.115, hw * 0.34, H * 0.04, goldDeep);
    ell(cx + hw * 0.16, hy2 - H * 0.1, hw * 0.26, H * 0.034, "#96601f");
    // cheek, muzzle turned right, nostrils, mouth, orange eye, heavy brow
    ell(cx + hw * 0.42, hy2 + H * 0.055, hw * 0.5, H * 0.09, goldHi);
    ell(cx + hw * 0.62, hy2 + H * 0.1, hw * 0.44, H * 0.062, "#eec27a");
    ell(cx + hw * 0.5, hy2 + H * 0.078, hw * 0.3, H * 0.036, "#f7d894");
    ell(cx + hw * 0.48, hy2 + H * 0.105, Math.max(2.5, H * 0.013), Math.max(2, H * 0.01), "#4a2c10");
    ell(cx + hw * 0.8, hy2 + H * 0.1, Math.max(2.5, H * 0.014), Math.max(2, H * 0.011), "#4a2c10");
    g.line(cx + hw * 0.42, hy2 + H * 0.145, cx + hw * 0.82, hy2 + H * 0.138, "#7a4a16", Math.max(2.5, H * 0.011));
    g.line(cx + hw * 0.18, hy2 - H * 0.038, cx + hw * 0.62, hy2 - H * 0.012, "#4a2c10", Math.max(4.5, H * 0.022));
    g.circle(cx + hw * 0.44, hy2 + H * 0.012, Math.max(4, H * 0.023), "#ff5a2a");
    g.circle(cx + hw * 0.44, hy2 + H * 0.012, Math.max(2, H * 0.011), "#7a1f08");
    g.circle(cx + hw * 0.47, hy2 + H * 0.004, Math.max(1.2, H * 0.006), "#ffe2c8");
    // gold chain over the shoulder, proper Bitcoin pendant at the chest side
    var chainPts = [];
    for (var ci2 = 0; ci2 <= 10; ci2++) {
      var ca = ci2 / 10;
      chainPts.push([cx - hw * 0.8 + ca * hw * 1.75,
                     hy2 + H * 0.1 + Math.sin(ca * Math.PI) * H * 0.17]);
    }
    for (var cj2 = 1; cj2 < chainPts.length; cj2++)
      g.line(chainPts[cj2 - 1][0], chainPts[cj2 - 1][1], chainPts[cj2][0], chainPts[cj2][1],
             cj2 % 2 ? "#ffd27a" : "#e8a83a", Math.max(3.5, H * 0.02));
    var pdX = cx + hw * 0.08, pdY = hy2 + H * 0.335, pdR = H * 0.066;
    g.circle(pdX, pdY + pdR * 0.12, pdR, "rgba(0,0,0,0.3)");
    btcCoin(g, pdX, pdY, pdR);
    ell(pdX - pdR * 0.35, pdY - pdR * 0.45, pdR * 0.34, pdR * 0.2, "rgba(255,255,255,0.35)");
    // name label, small and clear of the horns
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
    { x1: -11.5, y1: -17.5, x2: 11.5, y2: -6.7 },
    { x1: -3.6, y1: -1.0, x2: 4.3, y2: 2.6 },
    { x1: -25.8, y1: -0.8, x2: -17.7, y2: 3.6 },
    { x1: 17.2, y1: -0.8, x2: 25.3, y2: 3.6 },
    { x1: -11.6, y1: 1.2, x2: -6.8, y2: 4.5 },
    { x1: -27.0, y1: 5.6, x2: -19.7, y2: 9.5 },
    { x1: -23.0, y1: 6.8, x2: -17.9, y2: 9.7 },
    { x1: -26.8, y1: -11.3, x2: -16.2, y2: -9.6 },
    { x1: 13.2, y1: -10.8, x2: 22.8, y2: -9.1 },
    { x1: 17.8, y1: -18.3, x2: 29.3, y2: -12.2 },
    { x1: -29.3, y1: -19.3, x2: -21.7, y2: -12.7 },
    { x1: 23.2, y1: -19.8, x2: 30.3, y2: -13.2 },
    { x1: -29.8, y1: -4.3, x2: -23.7, y2: 2.3 },
    { x1: 10.1, y1: 4.0, x2: 12.9, y2: 5.7 },
    { x1: -9.9, y1: 7.4, x2: -7.1, y2: 9.1 },
    { x1: 5.1, y1: 7.6, x2: 7.9, y2: 9.3 },
    { x1: -4.9, y1: 7.8, x2: -2.1, y2: 9.5 },
    { x1: -17.5, y1: 3.9, x2: -9.6, y2: 6.1 },
    { x1: -17.0, y1: 11.3, x2: -13.4, y2: 14.0 },
    { x1: 21.9, y1: 4.5, x2: 23.1, y2: 11.5 }
  ];
  root.HoodScene = { draw: draw, makeCam: makeCam, PLACES: PLACES, SOLIDS: SOLIDS };
})(typeof window !== "undefined" ? window : globalThis);

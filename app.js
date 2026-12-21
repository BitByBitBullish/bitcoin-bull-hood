"use strict";
(function () {
  var canvas = document.getElementById("hood");
  var ctx = canvas.getContext("2d");
  var status = document.getElementById("status");
  var hud = document.getElementById("hud");
  var prompt = document.getElementById("prompt");
  var rollBtn = document.getElementById("roll");
  function adapter(c) {
    return {
      rect: function (x, y, w, h, fill, stroke, lw) {
        if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.strokeRect(x, y, w, h); }
      },
      poly: function (pts, fill, stroke, lw) {
        c.beginPath();
        pts.forEach(function (p, i) { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
        c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
      },
      circle: function (x, y, r, fill) {
        c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
        c.fillStyle = fill; c.fill();
      },
      ellipse: function (x, y, rx, ry, fill, stroke, lw) {
        c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
      },
      line: function (x1, y1, x2, y2, color, lw) {
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
        c.strokeStyle = color; c.lineWidth = lw || 2; c.lineCap = "round"; c.stroke();
      },
      text: function (text, x, y, size, color, align, weight, bg) {
        c.font = (weight || "bold") + " " + size + "px system-ui, sans-serif";
        c.textAlign = align || "center"; c.textBaseline = "middle";
        if (bg) {
          var w = c.measureText(text).width + 16, h = size + 12;
          c.fillStyle = bg;
          c.beginPath();
          if (c.roundRect) c.roundRect(x - w / 2, y - h / 2, w, h, 7); else c.rect(x - w / 2, y - h / 2, w, h);
          c.fill();
        }
        c.fillStyle = color; c.fillText(text, x, y + 1);
      }
    };
  }
  var g = adapter(ctx);
  var PLACES = window.HoodScene.PLACES;
  var SOLIDS = window.HoodScene.SOLIDS || [];
  var TOTAL = PLACES.length + 1; // 17 places + Jamie Miner = 18
  var player = { x: 0, y: 6.4, moving: false };
  var keys = {};
  var speech = null, speechUntil = 0;
  var visited = {};
  var bananas = 100, dice = [4, 5, 6], rolling = false;
  var start = performance.now();
  var camX = 0, camY = 3.5, zoom = 1.35;
  var viewW = 1280, viewH = 800;
  var walkTarget = null, talkOnArrive = false;
  var guide = null;
  var lastPrompt = "";

  function resize() {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = Math.max(320, Math.round(r.width));
    viewH = Math.max(360, Math.round(r.height));
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Phone gets a closer follow view, desktop sees a whole section.
    zoom = viewW < 640 ? 1.18 : Math.max(1.45, Math.min(1.85, viewW / 760));
  }
  window.addEventListener("resize", resize);

  function jamiePos(t) {
    var span = 17, ph = (t * 0.045) % 2;
    var x = ph < 1 ? 4 + ph * span : 4 + (2 - ph) * span;
    return { x: x, y: 17.1 + Math.sin(t * 0.9) * 0.35 };
  }
  function say(text, x, y) {
    speech = { text: text, x: x, y: y };
    speechUntil = performance.now() + 5200;
    status.textContent = text;
  }
  function sectionName() {
    if (player.y < -3) return "North Wall Street";
    if (player.x < -13 && player.y > 3) return "West Side, Yonkers Corner";
    if (player.x > 12 && player.y > 3) return "East Side, Pawn and Streetball";
    if (player.y > 10) return "South New York Block";
    if (player.x < -6) return "West Plaza, Dice and Miners";
    if (player.x > 6) return "East Plaza, Bananas and Ices";
    return "Charging Bull Plaza";
  }
  function updateHud() {
    var count = Object.keys(visited).length;
    if (hud) hud.textContent = sectionName() + "  •  Spots " + count + " of " + TOTAL + "  •  Bananas " + bananas;
  }
  function nearestPlace() {
    var best = null, bs = 1e9;
    PLACES.forEach(function (p) {
      var d = Math.hypot(player.x - p.x, player.y - p.y);
      var score = d - p.r;
      if (d < p.r && score < bs) { bs = score; best = p; }
    });
    var j = jamiePos((performance.now() - start) / 1000);
    var jd = Math.hypot(player.x - j.x, player.y - j.y);
    if (jd < 3.4 && jd - 3.4 < bs)
      return { name: "Jamie Miner", say: "Jamie Miner: loosies for shitcoins? Bitcoin Bull says no deal. Nobody buys.", x: j.x, y: j.y };
    return best;
  }
  function blocked(x, y) {
    if (x < -29.2 || x > 29.2 || y < -12.4 || y > 18.8) return true;
    for (var i = 0; i < SOLIDS.length; i++) {
      var s = SOLIDS[i];
      if (x > s.x1 - 0.28 && x < s.x2 + 0.28 && y > s.y1 - 0.28 && y < s.y2 + 0.28) return true;
    }
    return false;
  }
  function movePlayer(dx, dy) {
    // Axis separated so you slide along walls instead of sticking.
    if (!blocked(player.x + dx, player.y)) player.x += dx;
    if (!blocked(player.x, player.y + dy)) player.y += dy;
  }

  function ceelo(d) {
    var a = d.slice().sort(function (m, n) { return m - n; });
    if (a[0] === 4 && a[1] === 5 && a[2] === 6) return { rank: 100, label: "4-5-6 instant win" };
    if (a[0] === 1 && a[1] === 2 && a[2] === 3) return { rank: -100, label: "1-2-3 instant lose" };
    if (a[0] === a[1] && a[1] === a[2]) return { rank: 50 + a[0], label: "triple " + a[0] + "s" };
    if (a[0] === a[1]) return { rank: a[2], label: "point " + a[2] };
    if (a[1] === a[2]) return { rank: a[0], label: "point " + a[0] };
    return null;
  }
  function rollThree() { return [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]; }
  function handRoll() {
    var d = rollThree(), h = ceelo(d), guard = 0;
    while (!h && guard++ < 40) { d = rollThree(); h = ceelo(d); }
    return { dice: d, hand: h };
  }
  function rollDice() {
    if (rolling) return;
    if (bananas < 10) { bananas = 100; updateHud(); say("Broke? The hood spots you 100 bananas. Roll again, Bull.", -9.2, 4.8); return; }
    rolling = true;
    if (rollBtn) { rollBtn.disabled = true; rollBtn.textContent = "🎲 Rolling..."; }
    say("Cee-lo. 10 bananas on the table. 4-5-6 takes it all.", -9.2, 4.8);
    var spins = 0;
    var iv = setInterval(function () {
      dice = rollThree(); spins++;
      if (spins < 9) return;
      clearInterval(iv);
      var mine = handRoll(); dice = mine.dice;
      setTimeout(function () {
        var msg;
        if (mine.hand.rank === 100) {
          bananas += 10;
          msg = "4-5-6! Instant win, Bull. Banker does not even roll. You win 10 bananas. Stack: " + bananas;
        } else if (mine.hand.rank === -100) {
          bananas -= 10;
          msg = "1-2-3. Instant lose. Banker takes 10 bananas. Stack: " + bananas;
        } else {
          var bank = handRoll(); dice = bank.dice;
          if (mine.hand.rank > bank.hand.rank) { bananas += 10; msg = "You rolled " + mine.dice.join("-") + " (" + mine.hand.label + "). Banker rolled " + bank.dice.join("-") + " (" + bank.hand.label + "). You win 10 bananas. Stack: " + bananas; }
          else if (mine.hand.rank < bank.hand.rank) { bananas -= 10; msg = "You rolled " + mine.dice.join("-") + " (" + mine.hand.label + "). Banker rolled " + bank.dice.join("-") + " (" + bank.hand.label + "). Banker takes 10 bananas. Stack: " + bananas; }
          else { msg = "Push. Both " + mine.hand.label + ". Bananas stay. Stack: " + bananas; }
        }
        say(msg, -9.2, 4.8);
        rolling = false;
        if (rollBtn) { rollBtn.disabled = false; rollBtn.textContent = "🎲 Roll Cee-lo Dice (10 bananas)"; }
        updateHud();
      }, 700);
    }, 90);
  }
  function markVisited(name) {
    var was = !!visited[name];
    visited[name] = true;
    if (guide && guide.name === name) guide = null;
    updateHud();
    return !was && Object.keys(visited).length === TOTAL;
  }
  function interact() {
    var p = nearestPlace();
    if (!p) { say("Walk up to a place, then tap Talk. Green Guide button points to your next spot.", player.x, player.y); return; }
    var done = markVisited(p.name);
    if (p.dice) {
      say(p.say + "  (" + Object.keys(visited).length + " of " + TOTAL + " spots found)", p.x, p.y);
      setTimeout(rollDice, 650);
    } else {
      say(p.say + "  (" + Object.keys(visited).length + " of " + TOTAL + " spots found)", p.x, p.y);
    }
    if (done) setTimeout(function () { say("You found every spot in the hood. King of Wall Street. ₿", player.x, player.y); }, 5400);
  }
  function guideNext() {
    var best = null, bd = 1e9;
    PLACES.forEach(function (p) {
      if (visited[p.name]) return;
      var d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < bd) { bd = d; best = p; }
    });
    if (!visited["Jamie Miner"]) {
      var j = jamiePos((performance.now() - start) / 1000);
      var jd = Math.hypot(player.x - j.x, player.y - j.y);
      if (jd < bd) best = { name: "Jamie Miner", x: j.x, y: j.y };
    }
    guide = best;
    if (!best) { say("Every spot found. King of Wall Street. ₿", player.x, player.y); return; }
    say("Guide: head to " + best.name + ". Follow the green ring.", player.x, player.y);
  }

  document.getElementById("talk").addEventListener("click", interact);
  var guideBtn = document.getElementById("guide");
  if (guideBtn) guideBtn.addEventListener("click", guideNext);
  var fullBtn = document.getElementById("fullscreen");
  if (fullBtn) fullBtn.addEventListener("click", function () {
    var el = document.getElementById("stage");
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el && el.requestFullscreen) el.requestFullscreen();
    setTimeout(resize, 350);
  });
  rollBtn.addEventListener("click", function () {
    var d = Math.hypot(player.x - (-9.2), player.y - 4.8);
    if (d > 4.2) {
      guide = { name: "Cee-lo Dice", x: -9.2, y: 4.8 };
      walkTarget = { x: -9.2, y: 5.6 }; talkOnArrive = false;
      say("Heading to the Cee-lo table, west of the bull. Tap Roll again when you get there, or Talk at the table.", player.x, player.y);
      return;
    }
    markVisited("Cee-lo Dice");
    rollDice();
  });
  window.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    keys[k] = true;
    walkTarget = null;
    if ((k === " " || k === "e") && !e.repeat) { e.preventDefault(); interact(); }
    if (k === "g" && !e.repeat) guideNext();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(k) >= 0) e.preventDefault();
  });
  window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener("blur", function () { keys = {}; });
  document.querySelectorAll("[data-dir]").forEach(function (btn) {
    var dir = btn.getAttribute("data-dir");
    function on(e) { e.preventDefault(); keys[dir] = true; walkTarget = null; if (btn.setPointerCapture && e.pointerId !== undefined) { try { btn.setPointerCapture(e.pointerId); } catch (err) {} } }
    function off(e) { e.preventDefault(); keys[dir] = false; }
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off);
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    var sx = e.clientX - r.left, sy = e.clientY - r.top;
    // Inverse isometric: screen offset back to ground coordinates.
    var s = 10.9 * zoom;
    var a = (sx - viewW / 2) / (0.866 * s);
    var b = (sy - viewH * 0.54) / (0.5 * s);
    var gx = camX + (a + b) / 2;
    var gy = camY + (b - a) / 2;
    gx = Math.max(-29, Math.min(29, gx));
    gy = Math.max(-12.2, Math.min(18.6, gy));
    // Tapping near a spot walks there and talks on arrival.
    var best = null, bd = 1e9;
    PLACES.forEach(function (p) {
      var d = Math.hypot(gx - p.x, gy - p.y);
      if (d < 3.2 && d < bd) { bd = d; best = p; }
    });
    if (best) { walkTarget = { x: best.x, y: best.y }; talkOnArrive = true; guide = best; }
    else { walkTarget = { x: gx, y: gy }; talkOnArrive = false; }
    if (blocked(walkTarget.x, walkTarget.y)) {
      // Nudge target out to the nearest open ground south of the solid.
      for (var n = 0; n < 24 && blocked(walkTarget.x, walkTarget.y); n++) walkTarget.y += 0.45;
    }
  });

  function drawMinimap(t) {
    var mw = viewW < 640 ? 118 : 168, mh = mw * 0.62;
    var mx = viewW - mw - 12, my = 12;
    ctx.fillStyle = "rgba(8,10,18,0.82)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, mw, mh, 10); else ctx.rect(mx, my, mw, mh);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,210,122,0.65)"; ctx.lineWidth = 2; ctx.stroke();
    function mp(x, y) { return [mx + (x + 30) / 60 * mw, my + (y + 20) / 40 * mh]; }
    ctx.fillStyle = "#ffd27a"; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText("HOOD MAP", mx + 8, my + 5);
    PLACES.forEach(function (p) {
      var q = mp(p.x, p.y);
      ctx.fillStyle = visited[p.name] ? "#39d353" : "#f7931a";
      ctx.beginPath(); ctx.arc(q[0], q[1], 3.2, 0, Math.PI * 2); ctx.fill();
    });
    var j = jamiePos(t), jq = mp(j.x, j.y);
    ctx.fillStyle = visited["Jamie Miner"] ? "#39d353" : "#ff5a4e";
    ctx.beginPath(); ctx.arc(jq[0], jq[1], 3.4, 0, Math.PI * 2); ctx.fill();
    if (guide) {
      var gq = mp(guide.x, guide.y);
      ctx.strokeStyle = "#39d353"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gq[0], gq[1], 7 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    var pq = mp(player.x, player.y);
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#f7931a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(pq[0], pq[1], 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = (now - start) / 1000;
    var vx = 0, vy = 0, sp = 8.2;
    if (keys["arrowleft"] || keys["a"] || keys["left"]) vx -= 1;
    if (keys["arrowright"] || keys["d"] || keys["right"]) vx += 1;
    if (keys["arrowup"] || keys["w"] || keys["up"]) vy -= 1;
    if (keys["arrowdown"] || keys["s"] || keys["down"]) vy += 1;
    player.moving = false;
    if (vx || vy) {
      var gx = (vx / 0.866 + vy / 0.5) / 2, gy = (vy / 0.5 - vx / 0.866) / 2;
      var len = Math.hypot(gx, gy) || 1;
      movePlayer(gx / len * sp * dt, gy / len * sp * dt);
      player.moving = true;
    } else if (walkTarget) {
      var dx = walkTarget.x - player.x, dy = walkTarget.y - player.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 0.35) {
        var doTalk = talkOnArrive;
        walkTarget = null; talkOnArrive = false;
        if (doTalk) interact();
      } else {
        var ox = player.x, oy = player.y;
        movePlayer(dx / dist * sp * dt, dy / dist * sp * dt);
        player.moving = Math.hypot(player.x - ox, player.y - oy) > 0.001;
        if (!player.moving) {
          // Blocked on the way: slide south around the obstacle once, else stop.
          movePlayer(0, sp * dt * 0.8);
          player.moving = Math.hypot(player.x - ox, player.y - oy) > 0.001;
          if (!player.moving) { walkTarget = null; talkOnArrive = false; }
        }
      }
    }
    if (guide && guide.name === "Jamie Miner") {
      var jj = jamiePos(t); guide.x = jj.x; guide.y = jj.y;
    }
    if (speech && now > speechUntil) speech = null;
    // Camera follows the player, section by section, like the main island.
    var targetCamX = Math.max(-19, Math.min(19, player.x));
    var targetCamY = Math.max(-11, Math.min(13, player.y - 2.2));
    var ease = Math.min(1, dt * 4.5);
    camX += (targetCamX - camX) * ease;
    camY += (targetCamY - camY) * ease;
    var near = nearestPlace();
    var promptText = near ? ("Talk: " + near.name + (near.dice ? "  •  rolls Cee-lo" : "")) : "";
    if (prompt && promptText !== lastPrompt) { prompt.textContent = promptText; lastPrompt = promptText; }
    updateHud();
    window.HoodScene.draw(g, {
      t: t, player: player, jamie: jamiePos(t), speech: speech, dice: dice, bananas: bananas,
      camX: camX, camY: camY, zoom: zoom, viewW: viewW, viewH: viewH, guide: guide
    });
    drawMinimap(t);
    requestAnimationFrame(frame);
  }
  resize();
  updateHud();
  requestAnimationFrame(frame);
  say("Welcome to Bitcoin Bull Hood. Walk with arrows, WASD, buttons, or tap where you want to go. Talk at every spot.", 0, 6.4);

  // Test hooks for QA. No visitor data, just game state.
  window.HoodApp = {
    player: player, visited: visited, places: PLACES, solids: SOLIDS, total: TOTAL,
    ceelo: ceelo, blocked: blocked, nearestPlace: nearestPlace, interact: interact,
    rollDice: rollDice, jamiePos: jamiePos, guideNext: guideNext,
    get bananas() { return bananas; },
    get rolling() { return rolling; },
    get guide() { return guide; },
    setPlayer: function (x, y) { player.x = x; player.y = y; camX = x; camY = y - 2.2; }
  };
})();

"use strict";
(function () {
  var canvas = document.getElementById("hood");
  var ctx = canvas.getContext("2d");
  var status = document.getElementById("status");
  var hud = document.getElementById("hud");
  var helpEl = document.getElementById("help");
  var mainBtn = document.getElementById("main-action");
  var helpGone = false;
  function dismissHelp() {
    if (helpGone) return; helpGone = true;
    if (helpEl) { helpEl.classList.add("gone"); setTimeout(function () { helpEl.style.display = "none"; }, 550); }
  }
  setTimeout(dismissHelp, 4000);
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
  var player = { x: 0, y: 13.8, heading: 0, moving: false };
  var keys = {};
  var speech = null, speechUntil = 0;
  var visited = {};
  var bananas = 100, dice = [4, 5, 6], rolling = false;
  // Fake game wallet only. No real crypto ever moves in this game.
  var sats = 100000, shitcoins = 3, heldItem = null, heldUntil = 0;
  var smokingUntil = 0;
  var start = performance.now();
  var camDist = 7.2;
  var viewW = 1280, viewH = 800;
  var walkTarget = null, talkOnArrive = false;
  var guide = null;
  // Basketball at the streetball court. Hoop rim center:
  var HOOP = { x: 21.55, y: 7.0, z: 3.45 };
  var ball = { x: 18.6, y: 7.2, z: 0.32, vx: 0, vy: 0, vz: 0, held: false, flying: false, scored: false };
  var SHOOT_SPOT = { x: 18.7, y: 7.0 }; // right shooting spot, facing the hoop
  var GREEN_MIN = 62, GREEN_MAX = 82, GREEN_MID = 72;
  var charging = false, chargeStart = 0, shotPower = 0, suppressClickUntil = 0, chargeKind = "shoot";
  var powerMeter = document.getElementById("power-meter");
  var powerFill = document.getElementById("power-fill");
  function faceHoop() { player.heading = Math.atan2(HOOP.x - player.x, -(HOOP.y - player.y)); }
  function powerFromHold(ms) { return Math.max(0, Math.min(100, ms / 14)); } // 100 in 1.4s
  var pending = null; // {x,y,faceX,faceY,fn,label,followJamie}
  function facePoint(x, y) { player.heading = Math.atan2(x - player.x, -(y - player.y)); }
  function stanceFor(x, y) {
    // Stand south of the spot facing it, unless that is blocked.
    var sx = x, sy = y + 2.3;
    if (blocked(sx, sy)) { sx = x; sy = y - 2.3; }
    if (blocked(sx, sy)) { sx = x - 2.3; sy = y; }
    if (blocked(sx, sy)) { sx = x + 2.3; sy = y; }
    return { x: Math.max(-29, Math.min(29, sx)), y: Math.max(-12.2, Math.min(18.6, sy)) };
  }
  function goDo(x, y, fn, label, followJamie) {
    var st = stanceFor(x, y);
    walkTarget = st; talkOnArrive = false;
    guide = { name: label || "Spot", x: x, y: y };
    pending = { x: st.x, y: st.y, faceX: x, faceY: y, fn: fn, label: label, followJamie: !!followJamie };
    say("Walking to " + (label || "the spot") + ". I will line you up.", player.x, player.y);
    return false;
  }
  function stepPending(t) {
    if (!pending) return;
    if (pending.followJamie) {
      var j = jamiePos(t);
      pending.faceX = j.x; pending.faceY = j.y;
      pending.x = j.x; pending.y = j.y + 1.6;
      walkTarget = { x: pending.x, y: pending.y };
    }
    var d = Math.hypot(player.x - pending.x, player.y - pending.y);
    if (d < 0.95 || (!walkTarget && d < 2.6)) {
      var fn = pending.fn, fx = pending.faceX, fy = pending.faceY;
      pending = null; walkTarget = null;
      facePoint(fx, fy);
      fn();
    }
  }
  function shotError(power) {
    // Returns {along, side} target offset. Green zone = tiny error.
    var off = power - GREEN_MID;
    var inGreen = power >= GREEN_MIN && power <= GREEN_MAX;
    var along = off * 0.055; // short = undershoot, long = overshoot
    var side = inGreen ? (Math.random() - 0.5) * 0.16
                       : (Math.random() - 0.5) * Math.min(1.4, 0.35 + Math.abs(off) * 0.035);
    return { along: along, side: side, inGreen: inGreen };
  }
  function ballDist() { return Math.hypot(player.x - ball.x, player.y - ball.y); }
  function nearCourt() { return Math.hypot(player.x - 18.6, player.y - 7.2) < 9 || ball.held; }
  function pickUpBall() {
    if (ball.held || ball.flying) return false;
    if (ballDist() > 2.4) {
      guide = { name: "Basketball", x: ball.x, y: ball.y };
      walkTarget = { x: ball.x, y: ball.y }; talkOnArrive = false;
      say("Walking to the basketball. Tap Pick Up Ball when you get there.", player.x, player.y);
      return false;
    }
    ball.held = true; ball.vx = ball.vy = ball.vz = 0; ball.z = 1.2;
    markVisited("Streetball");
    // Auto walk to the right shooting spot and face the hoop. No aligning.
    walkTarget = { x: SHOOT_SPOT.x, y: SHOOT_SPOT.y }; talkOnArrive = false;
    guide = { name: "Hoop", x: HOOP.x, y: HOOP.y };
    faceHoop();
    say("Ball picked up. Walking to the shooting spot, facing the hoop. Hold Shoot, release in the green.", player.x, player.y);
    return true;
  }
  function shootBall(power) {
    if (!ball.held) { pickUpBall(); return false; }
    if (power === undefined || power === null) power = GREEN_MID;
    faceHoop(); walkTarget = null;
    ball.held = false; ball.flying = true; ball.scored = false;
    ball.x = player.x + Math.sin(player.heading) * 0.7;
    ball.y = player.y - Math.cos(player.heading) * 0.7;
    ball.z = 2.1;
    var dx = HOOP.x - ball.x, dy = HOOP.y - ball.y;
    var dist = Math.hypot(dx, dy);
    var flight = Math.max(0.75, Math.min(1.5, dist / 7.5));
    // Hold timing decides accuracy. Green zone 62-82 swishes.
    var se = shotError(power);
    var ux = dx / (dist || 1), uy = dy / (dist || 1);
    var px = -uy, py = ux;
    var tx = HOOP.x + ux * se.along + px * se.side;
    var ty = HOOP.y + uy * se.along + py * se.side;
    ball.vx = (tx - ball.x) / flight;
    ball.vy = (ty - ball.y) / flight;
    ball.vz = (HOOP.z - ball.z + 0.5 * 18 * flight * flight) / flight;
    say(se.inGreen ? "Green release! Shot is up..." :
        (power < GREEN_MIN ? "Too short. Hold longer, release in the green." :
                             "Too long. Release sooner, in the green."), player.x, player.y);
    return true;
  }
  function nearDice() { return Math.hypot(player.x - (-9.2), player.y - 4.8) < 5.5; }
  function startCharge(kind) {
    if (charging) return false;
    kind = kind || (ball.held ? "shoot" : "dice");
    if (kind === "shoot" && !ball.held) return false;
    if (kind === "dice" && !nearDice()) {
      goDo(-9.2, 4.8, function () { say("At the Cee-lo table. Hold Roll, release in the green.", player.x, player.y); }, "Cee-lo Dice");
      return false;
    }
    chargeKind = kind;
    charging = true; chargeStart = performance.now(); shotPower = 0;
    if (kind === "shoot") faceHoop(); else facePoint(-9.2, 4.8);
    walkTarget = null;
    if (powerMeter) {
      powerMeter.style.display = "";
      var lbl = powerMeter.querySelector(".power-label");
      if (lbl) lbl.textContent = kind === "dice" ? "Hold Roll, release in the green" : "Hold Shoot, release in the green";
    }
    return true;
  }
  function releaseCharge() {
    if (!charging) return false;
    charging = false;
    shotPower = powerFromHold(performance.now() - chargeStart);
    if (powerMeter) powerMeter.style.display = "none";
    suppressClickUntil = performance.now() + 400;
    if (chargeKind === "dice") { markVisited("Cee-lo Dice"); return rollDice(shotPower); }
    return shootBall(shotPower);
  }
  function stepBall(dt) {
    if (ball.held) { ball.x = player.x; ball.y = player.y; ball.z = 1.2; return; }
    if (!ball.flying && ball.z <= 0.33 && Math.hypot(ball.vx, ball.vy) < 0.05) return;
    var prevZ = ball.z, prevX = ball.x;
    ball.vz -= 18 * dt;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
    // score: descending through the rim
    var rimD = Math.hypot(ball.x - HOOP.x, ball.y - HOOP.y);
    if (ball.flying && !ball.scored && ball.vz < 0 && prevZ > HOOP.z && ball.z <= HOOP.z && rimD < 0.34) {
      ball.scored = true;
      ball.x = HOOP.x; ball.y = HOOP.y; ball.vx *= 0.15; ball.vy *= 0.15; ball.vz = -2.2;
      bananas += 5; updateHud();
      say("SWISH! Nothing but net. Plus 5 bananas. Stack: " + bananas + ". Pick the ball up and shoot again.", HOOP.x, HOOP.y);
    } else if (ball.flying && ball.vz < 0 && Math.abs(ball.z - HOOP.z) < 0.22 && rimD >= 0.34 && rimD < 0.62) {
      // clank off the rim
      var nx = (ball.x - HOOP.x) / (rimD || 1), ny = (ball.y - HOOP.y) / (rimD || 1);
      ball.vx = nx * 2.6; ball.vy = ny * 2.6; ball.vz = Math.abs(ball.vz) * 0.32;
      say("Off the rim! No good. Chase the rebound and pick it up.", HOOP.x, HOOP.y);
    }
    // backboard bounce
    if (prevX < 22.18 && ball.x >= 22.18 && ball.z > 3.1 && ball.z < 4.6 && ball.y > 6.1 && ball.y < 7.9) {
      ball.x = 22.18; ball.vx = -Math.abs(ball.vx) * 0.55;
      if (!ball.scored) say("Off the backboard. Pick it up and shoot again.", HOOP.x, HOOP.y);
    }
    // ground bounce and roll
    if (ball.z < 0.32) {
      ball.z = 0.32;
      if (Math.abs(ball.vz) > 1.4) { ball.vz = Math.abs(ball.vz) * 0.62; }
      else {
        ball.vz = 0;
        var fr = Math.max(0, 1 - dt * 2.4);
        ball.vx *= fr; ball.vy *= fr;
        if (Math.hypot(ball.vx, ball.vy) < 0.25) {
          ball.vx = 0; ball.vy = 0;
          if (ball.flying) {
            ball.flying = false;
            if (!ball.scored) say("Ball is loose on the court. Walk up and tap Pick Up Ball.", ball.x, ball.y);
          }
        }
      }
    }
    ball.x = Math.max(-29, Math.min(29, ball.x));
    ball.y = Math.max(-12, Math.min(18.6, ball.y));
  }

  function resize() {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = Math.max(320, Math.round(r.width));
    viewH = Math.max(360, Math.round(r.height));
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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
    if (hud) hud.textContent = count + "/" + TOTAL + " spots · 🍌" + bananas + " · " + Math.round(sats / 1000) + "k sats";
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
      return { name: "Jamie Miner", say: "Jamie Miner: Loosies for meme coins only! I do not want your Bitcoin, it is too real. Meme coins, Bull, meme coins!", x: j.x, y: j.y };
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
  function rollDice(power) {
    if (rolling) return;
    if (bananas < 10) { bananas = 100; updateHud(); say("Broke? The hood spots you 100 bananas. Roll again, Bull.", -9.2, 4.8); return; }
    rolling = true;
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
    say("Guide: walking you to " + best.name + ". Follow the green ring.", player.x, player.y);
    goDo(best.x, best.y, function () {
      var c = mainCandidate((performance.now() - start) / 1000);
      if (c && !ball.held) c.fn(); else interact();
    }, best.name, best.name === "Jamie Miner");
  }


  // ---------- vendors: fake game sats, real-life style interactions ----------
  var VENDORS = [
    { id: "buy-ice", x: 6.5, y: 9.6, r: 4.2, price: 2000, emoji: "🍧", item: "ITALIAN ICE IN HAND",
      spot: "Italian Ices",
      line: "Italian ices man: One rainbow ice, 2,000 sats. Brain freeze free, just like the sign says." },
    { id: "buy-water", x: -3.5, y: 9.8, r: 4.2, price: 1000, emoji: "💧", item: "ICE COLD WATER IN HAND",
      spot: "Water Seller",
      line: "Water man: Ice cold water, 1,000 sats. Bitcoin only, no fiat. Stay hydrated, Bull." },
    { id: "buy-pizza", x: -8.5, y: 9.4, r: 4.2, price: 5000, emoji: "🍕", item: "PIZZA SLICE IN HAND",
      spot: "Pizza Slices",
      line: "Pizza man: One slice, 5,000 sats. Best slice in the hood, hot and ready." },
    { id: "buy-banana", x: 12.2, y: 6.4, r: 4.2, price: 500, emoji: "🍌", item: "BANANA IN HAND",
      spot: "Banana Seller",
      line: "Banana seller: Fresh banana, 500 sats. Potassium for a charging bull." }
  ];
  function showItem(emoji, label) {
    heldItem = { emoji: emoji, label: label };
    heldUntil = performance.now() + 6000;
  }
  function buyFrom(v) {
    if (Math.hypot(player.x - v.x, player.y - v.y) > v.r + 1.5) {
      return goDo(v.x, v.y, function () { buyFrom(v); }, v.spot);
    }
    facePoint(v.x, v.y);
    if (sats < v.price) {
      say("Not enough game sats. Pawn a shitcoin at the pawn shop or win Cee-lo bananas.", player.x, player.y);
      return false;
    }
    sats -= v.price;
    markVisited(v.spot);
    showItem(v.emoji, v.item);
    setEffect("eat", 3000, v.emoji + (v.id === "buy-water" ? " GLUG GLUG!" : " YUM!"));
    say(v.line + " Paid " + v.price.toLocaleString() + " game sats. Wallet: " + sats.toLocaleString() + " sats.", v.x, v.y);
    updateHud();
    return true;
  }

  var loosieLines = [
    "Jamie Miner: BITCOIN?! Bull, no! I said meme coins! I wanted a shitcoin that might pump, not real money that actually works. Ugh. Fine, I will take it, I am a bum, but I am upset about it.",
    "Jamie Miner: Bitcoin AGAIN? You are killing my business model, Bull. Meme coins have dreams. Bitcoin just sits there being valuable. Whatever, hand it over, rent is due under the bridge.",
    "Jamie Miner: Real sats again. Disgusting. I wanted a meme coin with a dog on it. But a bum cannot be picky, so thanks, I guess. I am still mad."
  ];
  var loosieCount = 0;
  function buyLoosie() {
    var j = jamiePos((performance.now() - start) / 1000);
    if (Math.hypot(player.x - j.x, player.y - j.y) > 4.5) {
      return goDo(j.x, j.y, buyLoosie, "Jamie Miner", true);
    }
    facePoint(j.x, j.y);
    if (sats < 500) { say("Not enough game sats for a loosie. Jamie says a meme coin would have been fine, which is exactly his problem.", player.x, player.y); return false; }
    sats -= 500; loosieCount++;
    markVisited("Jamie Miner");
    showItem("🚬", "LOOSIE IN HAND");
    say(loosieLines[Math.min(loosieCount - 1, loosieLines.length - 1)] + " Wallet: " + sats.toLocaleString() + " sats.", j.x, j.y);
    updateHud();
    // Sequence: bull smokes the loosie, then gives Jamie career advice.
    smokingUntil = performance.now() + 4200;
    setTimeout(function () {
      say("Bitcoin Bull: There is your Bitcoin, Jamie. Smoke break is over. Now go find a real job.", player.x, player.y);
    }, 4300);
    setTimeout(function () {
      var jj = jamiePos((performance.now() - start) / 1000);
      say("Jamie Miner: A real job?! First you pay me in Bitcoin like a normal person, now career advice? I wanted meme coins and freedom, Bull. Freedom!", jj.x, jj.y);
    }, 8600);
    return true;
  }
  function pawnShitcoin() {
    if (Math.hypot(player.x - 21.2, player.y - 4.6) > 5.5) {
      return goDo(21.2, 4.6, pawnShitcoin, "Pawn Shop");
    }
    facePoint(21.2, 4.6);
    if (shitcoins < 1) {
      say("Pawn man: You are out of shitcoins, Bull. Clean wallet, clean life. Come back when some bum shills you another one.", 21.2, 4.6);
      return false;
    }
    shitcoins--; sats += 25000;
    markVisited("Pawn Shop");
    showItem("₿", "+25,000 GAME SATS");
    setEffect("eat", 3400, "💩 SHITCOIN HANDED OVER → ₿ BITCOIN");
    say("Pawn man: One shitcoin dumped, 25,000 game sats paid. " + shitcoins + " shitcoins left in your bag. Wallet: " + sats.toLocaleString() + " sats.", 21.2, 4.6);
    updateHud();
    return true;
  }

  // ---------- every spot does something real ----------
  var effect = null, effectUntil = 0, camZUntil = 0, taxiOffset = 0, taxiRideUntil = 0, danceUntil = 0;
  function setEffect(kind, ms, text) {
    effect = { kind: kind, text: text || "" };
    effectUntil = performance.now() + (ms || 3200);
  }
  function ding(freq, ms) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = ding._ac || (ding._ac = new AC());
      var o = ac.createOscillator(), gn = ac.createGain();
      o.frequency.value = freq || 880; o.type = "sine";
      gn.gain.setValueAtTime(0.12, ac.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (ms || 400) / 1000);
      o.connect(gn); gn.connect(ac.destination); o.start(); o.stop(ac.currentTime + (ms || 400) / 1000);
    } catch (e) { /* sound is a bonus, never a blocker */ }
  }
  function fakePrice() {
    var base = 97000 + Math.round(Math.sin(performance.now() / 90000) * 4200 + Math.random() * 600);
    return "$" + base.toLocaleString();
  }
  var ACTIONS = [
    { spot: "Charging Bull", x: 0, y: 3.4, r: 6, label: "✋ Rub Horns + Photo Pose", fn: function () {
        setEffect("flash", 700); ding(1320, 250);
        say("You rub the charging bull horns and pose for a photo. Flash! Lucky bull, number go up.", 0, 3.4);
      } },
    { spot: "Bitcoin Stock Exchange", x: 0, y: -5.6, r: 6, label: "🔔 Ring Bell + Check Price", fn: function () {
        setEffect("bell", 3600, "BTC " + fakePrice() + " • GAME PRICE");
        ding(880, 500); setTimeout(function () { ding(1174, 500); }, 350);
        say("You ring the exchange bell. DING DING DING! Bitcoin game price " + fakePrice() + ". Bulls are charging.", 0, -5.6);
      } },
    { spot: "Trading Desk Cave", x: 8.8, y: -5.2, r: 5, label: "📈 Check the Chart", fn: function () {
        setEffect("chart", 3600);
        say("Trading desk cave chart says number go up. Diamond hands, no panic selling in this cave.", 8.8, -5.2);
      } },
    { spot: "Bodega", x: -21.7, y: 4.6, r: 5.5, label: "🛒 Buy a Snack (1,500 sats)", fn: function () {
        if (sats < 1500) { say("Bodega man: No sats, no snack, Bull.", -21.7, 4.6); return; }
        sats -= 1500; showItem("🥪", "BODEGA SNACK IN HAND"); setEffect("eat", 2600, "🥪 YUM!");
        say("Bodega man: One snack, 1,500 game sats. Coffee is on the house for the Bitcoin Bull. Wallet: " + sats.toLocaleString() + " sats.", -21.7, 4.6);
        updateHud();
      } },
    { spot: "Miner Heaters", x: -13.5, y: 6.4, r: 5.5, label: "🔥 Warm Hands at Miners", fn: function () {
        setEffect("warm", 3600);
        say("You warm your hands at the miner heaters. Hot hash, honest work. The bums nod respectfully.", -13.5, 6.4);
      } },
    { spot: "Subway", x: -17.9, y: 10.7, r: 5.5, label: "🚇 Ride the BTC Train", fn: function () {
        setEffect("train", 4200); ding(660, 600); setTimeout(function () { ding(990, 700); }, 500);
        say("You hop the BTC train. Ding ding! One loop around the hood, next stop everywhere.", -17.9, 10.7);
        setTimeout(function () {
          player.x = 16; player.y = 12.6; player.heading = Math.PI / 2;
          say("Train drops you on the east side. Thanks for riding the BTC train, Bull.", player.x, player.y);
        }, 2600);
      } },
    { spot: "Yankee Stadium", x: 23.5, y: -10.6, r: 7, label: "⚾ Cheer at the Stadium", fn: function () {
        setEffect("cheer", 3800); ding(784, 400); setTimeout(function () { ding(1046, 600); }, 300);
        say("Stadium lights flash. Play ball! The hood goes wild, Yankees win again.", 23.5, -10.6);
      } },
    { spot: "Chart Graffiti", x: -21.5, y: -8.5, r: 6, label: "🎨 Spray the Chart Higher", fn: function () {
        setEffect("chart", 3400);
        say("You spray the green chart line higher on the wall. Number go up, permanently now.", -21.5, -8.5);
      } },
    { spot: "Yonkers Corner", x: -23.4, y: 10.9, r: 6, label: "🎵 Play the Boombox", fn: function () {
        setEffect("notes", 4200); danceUntil = performance.now() + 4200; ding(523, 300); setTimeout(function () { ding(659, 300); }, 280);
        setTimeout(function () { ding(784, 450); }, 560);
        say("Boombox bumps at Yonkers Records. DMX Way, Mary J. Blige Blvd, The LOX corner. Yonkers raised them, the hood salutes them.", -23.4, 10.9);
      } },
    { spot: "Bull Mural", x: 18, y: -8.2, r: 6, label: "🎨 Paint Bitcoin Symbol", fn: function () {
        setEffect("paint", 3600);
        say("You paint a fresh orange Bitcoin symbol on the mural. No shitcoins past this wall.", 18, -8.2);
      } },
    { spot: "DMX Pitbull", x: -15.2, y: 12.6, r: 5, label: "🐶 Pet the Pitbull + Flowers", fn: function () {
        setEffect("hearts", 3800);
        say("You pet the pitbull statue and leave fresh flowers. DMX, rest in peace. Loyal forever.", -15.2, 12.6);
      } },
    { spot: "Fire Escape", x: -26.7, y: 4.6, r: 5.5, label: "🪜 Climb Fire Escape for the View", fn: function () {
        camZUntil = performance.now() + 5200;
        say("You climb the fire escape. Whole hood below you, exchange, bull, streetball, all of it. King of Wall Street view.", -26.7, 4.6);
      } },
    { spot: "Taxi", x: 13.5, y: 15.9, r: 6, label: "🚕 Hail Taxi, Ride Around Block", fn: function () {
        if (sats < 3000) { say("Cab driver: 3,000 game sats or no ride, Bull.", 13.5, 15.9); return; }
        sats -= 3000; updateHud();
        taxiRideUntil = performance.now() + 4200;
        player.heading = Math.PI / 2;
        ding(1046, 250);
        say("Taxi! 3,000 game sats. Riding around the block in the yellow cab, Bull style.", 13.5, 15.9);
      } }
  ];
  // Spots already covered by their own buttons:
  var ACTION_COVERED = ["Pawn Shop", "Banana Seller", "Pizza Slices", "Italian Ices",
    "Water Seller", "Streetball", "Cee-lo Dice", "Jamie Miner"];
  var currentAction = null;
  function nearestAction() {
    var best = null, bd = 1e9;
    ACTIONS.forEach(function (a) {
      var d = Math.hypot(player.x - a.x, player.y - a.y);
      if (d < a.r + 2.5 && d < bd) { bd = d; best = a; }
    });
    return best;
  }
  function doAction(a) {
    a = a || currentAction;
    if (!a) return false;
    if (Math.hypot(player.x - a.x, player.y - a.y) > a.r + 2) {
      return goDo(a.x, a.y, function () { doAction(a); }, a.spot);
    }
    facePoint(a.x, a.y);
    markVisited(a.spot);
    a.fn();
    return true;
  }
  var guideBtn = document.getElementById("guide");
  if (guideBtn) guideBtn.addEventListener("click", guideNext);
  var fullBtn = document.getElementById("fullscreen");
  if (fullBtn) fullBtn.addEventListener("click", function () {
    var el = document.getElementById("stage");
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el && el.requestFullscreen) el.requestFullscreen();
    setTimeout(resize, 350);
  });
  window.addEventListener("keydown", function (e) {
    var k = e.key.toLowerCase();
    keys[k] = true;
    walkTarget = null;
    if (["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].indexOf(k) >= 0) { dismissHelp(); pending = null; }
    if (k === "e" && !e.repeat) { e.preventDefault(); runMainAction(); }
    if (k === "b" && !e.repeat) { e.preventDefault(); pickUpBall(); }
    if (k === " " && !e.repeat) { e.preventDefault(); if (ball.held || nearDice()) startCharge(ball.held ? "shoot" : "dice"); else runMainAction(); }
    if (k === "g" && !e.repeat) guideNext();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(k) >= 0) e.preventDefault();
  });
  window.addEventListener("keyup", function (e) {
    keys[e.key.toLowerCase()] = false;
    if (e.key === " " && charging) { e.preventDefault(); releaseCharge(); }
  });
  window.addEventListener("blur", function () { keys = {}; });
  document.querySelectorAll("[data-dir]").forEach(function (btn) {
    var dir = btn.getAttribute("data-dir");
    function on(e) { e.preventDefault(); dismissHelp(); pending = null; keys[dir] = true; walkTarget = null; if (btn.setPointerCapture && e.pointerId !== undefined) { try { btn.setPointerCapture(e.pointerId); } catch (err) {} } }
    function off(e) { e.preventDefault(); keys[dir] = false; }
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointercancel", off);
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  canvas.addEventListener("pointerdown", function (e) {
    dismissHelp();
    var r = canvas.getBoundingClientRect();
    var sx = e.clientX - r.left, sy = e.clientY - r.top;
    var cam = window.HoodScene.makeCam({ player: player, viewW: viewW, viewH: viewH, camDist: camDist });
    // Tapping a visible spot walks there and talks on arrival.
    var best = null, bd = 1e9;
    PLACES.forEach(function (p) {
      var q = cam.project(p.x, p.y, 1.6);
      if (!q) return;
      var d = Math.hypot(sx - q.x, sy - q.y);
      if (d < Math.max(64, q.scale * 1.6) && d < bd) { bd = d; best = p; }
    });
    var j = jamiePos((performance.now() - start) / 1000);
    var jq = cam.project(j.x, j.y, 1.6);
    if (jq && Math.hypot(sx - jq.x, sy - jq.y) < 64) {
      goDo(j.x, j.y, buyLoosie, "Jamie Miner", true);
      return;
    }
    if (best) {
      goDo(best.x, best.y, function () {
        var c = mainCandidate((performance.now() - start) / 1000);
        if (c && !ball.held) c.fn(); else interact();
      }, best.name);
      return;
    }
    // Otherwise unproject the tapped street point and walk there.
    var gx, gy;
    if (sy > cam.horizon + 8) {
      var depth = (cam.z * cam.focal) / (sy - cam.horizon);
      depth = Math.max(2.5, Math.min(34, depth));
      var side = ((sx - cam.cx) / cam.focal) * depth;
      gx = cam.x + cam.fx * depth + cam.rx * side;
      gy = cam.y + cam.fy * depth + cam.ry * side;
    } else {
      // Tapped the skyline: walk forward, veering toward the tap side.
      var veer = Math.max(-1, Math.min(1, (sx - cam.cx) / (viewW / 2))) * 0.7;
      var ang = player.heading + veer;
      gx = player.x + Math.sin(ang) * 14;
      gy = player.y - Math.cos(ang) * 14;
    }
    gx = Math.max(-29, Math.min(29, gx));
    gy = Math.max(-12.2, Math.min(18.6, gy));
    walkTarget = { x: gx, y: gy }; talkOnArrive = false;
    if (blocked(walkTarget.x, walkTarget.y)) {
      for (var n = 0; n < 24 && blocked(walkTarget.x, walkTarget.y); n++) walkTarget.y += 0.45;
    }
  });


  // ---------- ONE main action button: nearest action only ----------
  var SHORT_LABEL = {
    "buy-ice": "🍧 Buy Ice · 2k sats", "buy-water": "💧 Buy Water · 1k sats",
    "buy-pizza": "🍕 Buy Pizza · 5k sats", "buy-banana": "🍌 Buy Banana · 500 sats"
  };
  var currentMain = null;
  function mainCandidate(t) {
    if (ball.held) return { label: charging ? ("🏀 Release in Green · " + Math.round(shotPower)) : "🏀 Hold Shoot", fn: function () { shootBall(GREEN_MID); } };
    if (rolling) return { label: "🎲 Rolling…", fn: function () {}, disabled: true };
    var cands = [];
    function add(d, pri, label, fn) { cands.push({ d: d, pri: pri, label: label, fn: fn }); }
    if (!ball.flying && nearCourt()) add(ballDist(), 1, "🏀 Pick Up Ball", pickUpBall);
    VENDORS.forEach(function (v) {
      var d = Math.hypot(player.x - v.x, player.y - v.y);
      if (d < v.r + 1.2) add(d, 2, SHORT_LABEL[v.id] || ("Buy · " + v.price + " sats"), function () { buyFrom(v); });
    });
    var j = jamiePos(t), jd = Math.hypot(player.x - j.x, player.y - j.y);
    if (jd < 5.5) add(jd, 2, "🚬 Buy Loosie · 500 sats", buyLoosie);
    var pd = Math.hypot(player.x - 21.2, player.y - 4.6);
    if (pd < 6.5) add(pd, 2, "♻️ Pawn Shitcoin", pawnShitcoin);
    var dd = Math.hypot(player.x - (-9.2), player.y - 4.8);
    if (dd < 5.5) add(dd, 2, charging && chargeKind === "dice" ? ("🎲 Release in Green · " + Math.round(shotPower)) : "🎲 Hold Roll · 10🍌",
      function () { markVisited("Cee-lo Dice"); rollDice(GREEN_MID); });
    ACTIONS.forEach(function (a) {
      var d = Math.hypot(player.x - a.x, player.y - a.y);
      if (d < a.r + 1.2) add(d, 3, a.label, function () { doAction(a); });
    });
    var near = nearestPlace();
    if (near) add(Math.hypot(player.x - near.x, player.y - near.y), 4,
      "💬 Talk: " + near.name, interact);
    if (!cands.length) return null;
    cands.sort(function (a, b) { return (a.d - b.d) || (a.pri - b.pri); });
    return cands[0];
  }
  function refreshMainAction(t) {
    currentMain = mainCandidate(t);
    if (!mainBtn) return;
    if (!currentMain) { mainBtn.style.display = "none"; return; }
    mainBtn.style.display = "";
    mainBtn.disabled = !!currentMain.disabled;
    if (mainBtn.textContent !== currentMain.label) mainBtn.textContent = currentMain.label;
  }
  function runMainAction() {
    if (performance.now() < suppressClickUntil) return;
    dismissHelp();
    var c = currentMain || mainCandidate((performance.now() - start) / 1000);
    if (c && !c.disabled) c.fn();
    else interact();
  }
  if (mainBtn) {
    mainBtn.addEventListener("click", runMainAction);
    mainBtn.addEventListener("pointerdown", function (e) {
      if (ball.held || nearDice()) { e.preventDefault(); dismissHelp(); startCharge(ball.held ? "shoot" : "dice"); }
    });
    mainBtn.addEventListener("pointerup", function (e) {
      if (charging) { e.preventDefault(); releaseCharge(); }
    });
    mainBtn.addEventListener("pointercancel", function () { if (charging) releaseCharge(); });
    mainBtn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  function drawMinimap(t) {
    var mw = viewW < 640 ? 86 : 132, mh = mw * 0.62;
    var mx = viewW - mw - 12, my = 12;
    ctx.fillStyle = "rgba(8,10,18,0.82)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(mx, my, mw, mh, 10); else ctx.rect(mx, my, mw, mh);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,210,122,0.65)"; ctx.lineWidth = 2; ctx.stroke();
    function mp(x, y) { return [mx + (x + 30) / 60 * mw, my + (y + 20) / 40 * mh]; }
    ctx.fillStyle = "#ffd27a"; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    if (viewW >= 640) ctx.fillText("HOOD MAP", mx + 8, my + 5);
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
    var sp = 7.4, turnSp = 2.25;
    player.moving = false;
    var turn = 0, fwd = 0;
    if (keys["arrowleft"] || keys["a"] || keys["left"]) turn -= 1;
    if (keys["arrowright"] || keys["d"] || keys["right"]) turn += 1;
    if (keys["arrowup"] || keys["w"] || keys["up"]) fwd += 1;
    if (keys["arrowdown"] || keys["s"] || keys["down"]) fwd -= 1;
    if (turn || fwd) {
      player.heading += turn * turnSp * dt;
      if (fwd) {
        var fx = Math.sin(player.heading), fy = -Math.cos(player.heading);
        movePlayer(fx * fwd * sp * dt, fy * fwd * sp * dt);
        player.moving = true;
      }
    } else if (walkTarget) {
      var dx = walkTarget.x - player.x, dy = walkTarget.y - player.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 0.5) {
        var doTalk = talkOnArrive;
        walkTarget = null; talkOnArrive = false;
        if (doTalk) interact();
      } else {
        var want = Math.atan2(dx, -dy);
        var rel = want - player.heading;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        var maxTurn = turnSp * 1.5 * dt;
        player.heading += Math.max(-maxTurn, Math.min(maxTurn, rel));
        if (Math.abs(rel) < 1.15) {
          var ox = player.x, oy = player.y;
          var mx = Math.sin(player.heading), my = -Math.cos(player.heading);
          movePlayer(mx * sp * dt, my * sp * dt);
          player.moving = Math.hypot(player.x - ox, player.y - oy) > 0.001;
          if (!player.moving) {
            // Slide sideways around the obstacle, else give up on target.
            movePlayer(my * sp * dt * 0.8, -mx * sp * dt * 0.8);
            player.moving = Math.hypot(player.x - ox, player.y - oy) > 0.001;
            if (!player.moving) { walkTarget = null; talkOnArrive = false; }
          }
        }
      }
    }
    if (guide && guide.name === "Jamie Miner") {
      var jj = jamiePos(t); guide.x = jj.x; guide.y = jj.y;
    }
    if (speech && now > speechUntil) speech = null;
    // Camera behind the bull at street level; pull in near walls.
    camDist = 7.2;
    while (camDist > 3.0) {
      var cxp = player.x - Math.sin(player.heading) * camDist;
      var cyp = player.y + Math.cos(player.heading) * camDist;
      if (!blocked(cxp, cyp)) break;
      camDist -= 0.6;
    }
    if (ball.held) faceHoop();
    if (now < danceUntil) player.moving = true; // boombox dance bounce
    stepPending(t);
    if (charging) {
      shotPower = powerFromHold(performance.now() - chargeStart);
      if (powerFill) powerFill.style.width = shotPower + "%";
      if (mainBtn) mainBtn.textContent = (chargeKind === "dice" ? "🎲 Release in Green · " : "🏀 Release in Green · ") + Math.round(shotPower);
    } else if (powerMeter && (ball.held || nearDice())) {
      powerMeter.style.display = "";
      if (powerFill) powerFill.style.width = "0%";
    } else if (powerMeter) powerMeter.style.display = "none";
    stepBall(dt);
    if (heldItem && now > heldUntil) heldItem = null;
    if (effect && now > effectUntil) effect = null;
    currentAction = nearestAction();
    refreshMainAction(t);
    if (now < taxiRideUntil) {
      taxiOffset += dt * 7.5;
      player.x = Math.min(27, player.x + dt * 7.5);
      player.heading = Math.PI / 2; player.moving = true;
      if (taxiOffset > 34) taxiOffset = 0;
    } else if (taxiOffset !== 0) {
      taxiOffset = 0;
      say("Cab drops you off. Another lap around the hood, Bull.", player.x, player.y);
    }
    updateHud();
    window.HoodScene.draw(g, {
      t: t, player: player, jamie: jamiePos(t), speech: speech, dice: dice, bananas: bananas,
      camDist: camDist, viewW: viewW, viewH: viewH, guide: guide, ball: ball, heldItem: heldItem,
      smoking: now < smokingUntil, effect: effect, taxiOffset: taxiOffset,
      camZ: now < camZUntil ? 9.5 : 3.15
    });
    drawMinimap(t);
    requestAnimationFrame(frame);
  }
  resize();
  updateHud();
  requestAnimationFrame(frame);

  // Test hooks for QA. No visitor data, just game state.
  window.HoodApp = {
    player: player, visited: visited, places: PLACES, solids: SOLIDS, total: TOTAL,
    ceelo: ceelo, blocked: blocked, nearestPlace: nearestPlace, interact: interact,
    rollDice: rollDice, jamiePos: jamiePos, guideNext: guideNext,
    ball: ball, pickUpBall: pickUpBall, shootBall: shootBall, stepBall: stepBall, HOOP: HOOP,
    buyFrom: buyFrom, buyLoosie: buyLoosie, pawnShitcoin: pawnShitcoin, VENDORS: VENDORS,
    get sats() { return sats; }, get shitcoins() { return shitcoins; },
    get heldItem() { return heldItem; },
    get smoking() { return performance.now() < smokingUntil; },
    ACTIONS: ACTIONS, ACTION_COVERED: ACTION_COVERED, doAction: doAction,
    nearestAction: nearestAction, mainCandidate: mainCandidate, runMainAction: runMainAction,
    get currentMain() { return currentMain; },
    get pending() { return pending; }, goDo: goDo, stepPending: stepPending,
    startCharge: startCharge, releaseCharge: releaseCharge, powerFromHold: powerFromHold,
    shotError: shotError, nearDice: nearDice, facePoint: facePoint,
    get effect() { return effect; },
    get bananas() { return bananas; },
    get rolling() { return rolling; },
    get guide() { return guide; },
    setPlayer: function (x, y, heading) { player.x = x; player.y = y; if (heading !== undefined) player.heading = heading; }
  };
})();

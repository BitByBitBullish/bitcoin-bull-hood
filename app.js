"use strict";
(function () {
  var canvas = document.getElementById("hood");
  var ctx = canvas.getContext("2d");
  var status = document.getElementById("status");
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
  var player = { x: 0, y: 7.5, moving: false };
  var keys = {};
  var speech = null, speechUntil = 0;
  var visited = {};
  var bananas = 100, dice = [4, 5, 6], rolling = false;
  var start = performance.now();
  function jamiePos(t) {
    // wanders the south sidewalk back and forth
    var span = 17, ph = (t * 0.045) % 2;
    var x = ph < 1 ? 4 + ph * span : 4 + (2 - ph) * span;
    return { x: x, y: 12.8 + Math.sin(t * 0.9) * 0.5 };
  }
  function say(text, x, y) {
    speech = { text: text, x: x, y: y };
    speechUntil = performance.now() + 4200;
    status.textContent = text;
  }
  function nearestPlace() {
    var best = null, bd = 1e9;
    window.HoodScene.PLACES.forEach(function (p) {
      var d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < p.r && d < bd) { bd = d; best = p; }
    });
    var j = jamiePos((performance.now() - start) / 1000);
    if (Math.hypot(player.x - j.x, player.y - j.y) < 3.2)
      return { name: "Jamie Miner", say: "Jamie Miner: loosies for shitcoins? Bitcoin Bull says no deal.", x: j.x, y: j.y };
    return best;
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
  function rollDice() {
    if (rolling) return;
    if (bananas < 10) { bananas = 100; say("Broke? The hood spots you 100 bananas. Roll again, Bull.", -9.2, 4.6); return; }
    rolling = true;
    var spins = 0;
    var iv = setInterval(function () {
      dice = rollThree(); spins++;
      if (spins < 8) return;
      clearInterval(iv);
      var mine = ceelo(dice), guard = 0;
      while (!mine && guard++ < 20) { dice = rollThree(); mine = ceelo(dice); }
      var myDice = dice.slice();
      setTimeout(function () {
        var theirs = rollThree(), bank = ceelo(theirs); guard = 0;
        while (!bank && guard++ < 20) { theirs = rollThree(); bank = ceelo(theirs); }
        dice = theirs;
        var msg;
        if (mine.rank > bank.rank) { bananas += 10; msg = "You rolled " + myDice.join("-") + " (" + mine.label + "). Banker rolled " + theirs.join("-") + " (" + bank.label + "). You win 10 bananas. Stack: " + bananas; }
        else if (mine.rank < bank.rank) { bananas -= 10; msg = "You rolled " + myDice.join("-") + " (" + mine.label + "). Banker rolled " + theirs.join("-") + " (" + bank.label + "). Banker takes 10 bananas. Stack: " + bananas; }
        else { msg = "Push. Both " + mine.label + ". Bananas stay. Stack: " + bananas; }
        if (mine.rank === 100) msg = "4-5-6! Instant win, Bull. " + msg;
        say(msg, -9.2, 4.6);
        rolling = false;
      }, 650);
    }, 90);
  }
  function interact() {
    var p = nearestPlace();
    if (!p) { say("Walk up to a place, then tap Talk. The hood is yours, Bull.", player.x, player.y); return; }
    visited[p.name] = true;
    if (p.dice) { rollDice(); return; }
    var count = Object.keys(visited).length;
    say(p.say + "  (" + count + " of 16 spots found)", p.x !== undefined ? p.x : player.x, p.y !== undefined ? p.y : player.y);
    if (count === 18) setTimeout(function () { say("You found every spot in the hood. King of Wall Street. ₿", player.x, player.y); }, 4300);
  }
  document.getElementById("talk").addEventListener("click", interact);
  document.getElementById("roll").addEventListener("click", function () { player.x = -9.2; player.y = 5.6; rollDice(); });
  window.addEventListener("keydown", function (e) {
    keys[e.key.toLowerCase()] = true;
    if (e.key === " " || e.key.toLowerCase() === "e") { e.preventDefault(); interact(); }
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
  });
  window.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
  document.querySelectorAll("[data-dir]").forEach(function (btn) {
    var dir = btn.getAttribute("data-dir");
    function on(e) { e.preventDefault(); keys[dir] = true; }
    function off(e) { e.preventDefault(); keys[dir] = false; }
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });
  canvas.addEventListener("pointerdown", function () { interact(); });
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = (now - start) / 1000;
    var vx = 0, vy = 0, sp = 7.5;
    if (keys["arrowleft"] || keys["a"] || keys["left"]) vx -= 1;
    if (keys["arrowright"] || keys["d"] || keys["right"]) vx += 1;
    if (keys["arrowup"] || keys["w"] || keys["up"]) vy -= 1;
    if (keys["arrowdown"] || keys["s"] || keys["down"]) vy += 1;
    // screen direction to iso ground direction
    var gx = (vx / 0.866 + vy / 0.5) / 2, gy = (vy / 0.5 - vx / 0.866) / 2;
    var len = Math.hypot(gx, gy) || 1;
    player.moving = !!(vx || vy);
    if (player.moving) {
      player.x = Math.max(-28.5, Math.min(28.5, player.x + gx / len * sp * dt));
      player.y = Math.max(-7.5, Math.min(18.5, player.y + gy / len * sp * dt));
    }
    if (speech && now > speechUntil) speech = null;
    var camX = Math.max(-7, Math.min(7, player.x * 0.35));
    var camY = Math.max(-3, Math.min(4, (player.y - 4) * 0.3));
    window.HoodScene.draw(g, {
      t: t, player: player, jamie: jamiePos(t), speech: speech, dice: dice, bananas: bananas,
      camX: camX, camY: camY, zoom: 1
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  say("Welcome to Bitcoin Bull Hood. Walk with arrows, WASD, or buttons. Talk at every spot.", 0, 7.5);
})();

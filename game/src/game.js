// game.js — match flow and input: four ends, six stones a side, hammer
// passing to whoever was scored on, an AI skip, sweeping, and demo scenes.
(function () {
  "use strict";
  var P = window.HH.Physics, S = P.SHEET;
  var canvas = document.getElementById("rink");
  var ctx = canvas.getContext("2d");
  var STONES_PER_END = 6;

  var G = {
    phase: "menu", time: 0, demo: false,
    end: 1, maxEnds: 4, hammer: 0, totals: [0, 0], endScores: [],
    stones: [], thrown: 0, turnTeam: 0, stonesLeft: [6, 6],
    aimAngle: 0, power: 55, charging: false, chargeDir: 1, spin: 0.65,
    sliding: null, sweeping: false, sweepHeld: false, hitThisShot: false,
    trail: [], particles: [], previewPath: [], showTrajectory: true,
    status: "Welcome to Lantern Ice.", call: "", difficulty: 1,
    endTitle: "", aiTimer: 0, aiShot: null, settleTimer: 0, lastShotTeam: 0
  };

  function teamName(t) { return t === 0 ? "Red" : "Yellow"; }
  function orderTeam(index) { // non-hammer throws first, hammer throws last
    var first = 1 - G.hammer;
    return index % 2 === 0 ? first : G.hammer;
  }
  function refreshStonesLeft() {
    G.stonesLeft = [STONES_PER_END, STONES_PER_END];
    for (var i = 0; i < G.thrown; i++) G.stonesLeft[orderTeam(i)]--;
  }
  function refreshCall() {
    G.call = window.HH.AI.skipCall(G.stones, 0, G.hammer, G.stonesLeft[0]);
  }
  function updatePreview() {
    if (G.phase !== "aim" || G.turnTeam !== 0) { G.previewPath = []; return; }
    var sim = P.simulateShot(G.stones, 0, G.aimAngle, G.power, G.spin, false);
    G.previewPath = sim.path;
  }

  function startMatch() {
    G.end = 1; G.hammer = 0; G.totals = [0, 0]; G.endScores = [];
    G.demo = false;
    startEnd();
  }
  function startEnd() {
    G.stones = []; G.thrown = 0; G.trail = []; G.particles = [];
    G.sliding = null; G.sweeping = false;
    refreshStonesLeft();
    nextTurn();
    G.status = "End " + G.end + " — " + teamName(G.hammer) + " holds the hammer. " +
               (G.turnTeam === 0 ? "Your stone: aim, charge, deliver." : "Yellow to open the end.");
    refreshCall(); updatePreview();
  }
  function nextTurn() {
    if (G.thrown >= STONES_PER_END * 2) { finishEnd(); return; }
    G.turnTeam = orderTeam(G.thrown);
    G.phase = "aim";
    G.power = 55; G.charging = false; G.chargeDir = 1;
    if (G.turnTeam === 1) {
      G.phase = "aiThink";
      G.aiTimer = 0.9;
      G.status = "Yellow's skip studies the house…";
    } else {
      G.status = "Your stone " + (STONES_PER_END - G.stonesLeft[0] + 1) + " of " + STONES_PER_END +
                 (G.thrown === STONES_PER_END * 2 - 1 ? " — the hammer stone!" : ". Aim, charge, deliver.");
    }
    refreshCall(); updatePreview();
  }

  function deliver(team, angle, weight, spin, sweepPlan) {
    var stone = P.makeStone(team, S.hackX, S.centreY);
    P.launch(stone, angle, weight, spin);
    G.stones.push(stone);
    G.sliding = stone;
    G.lastShotTeam = team;
    G.hitThisShot = false;
    G.trail = [{ x: stone.x, y: stone.y }];
    G.phase = "slide";
    G.aiSweepPlan = !!sweepPlan;
    window.HH.Audio.deliverySlide();
    G.status = team === 0 ? "Away it goes — hold Space to sweep!" :
               "Yellow delivers… watch the curl.";
  }

  function settleShot() {
    var stone = G.sliding;
    G.sliding = null; G.sweeping = false;
    window.HH.Audio.setSweeping(false);
    // Hog-line rule: a stone that stops short of the far hog without
    // touching anything is pulled from play.
    if (stone && stone.active && stone.x < S.hogFarX && !G.hitThisShot) {
      stone.active = false;
      G.status = teamName(stone.team) + " hogged it — short of the hog line, stone pulled.";
    } else if (stone && !stone.active) {
      G.status = teamName(stone.team) + "'s stone runs through the house and out.";
    } else {
      var score = P.scoreHouse(G.stones);
      if (G.hitThisShot && stone && P.inHouse(stone)) G.status = "Crash! " + teamName(stone.team) + " stays in the house.";
      else if (G.hitThisShot) G.status = "Takeout! Granite everywhere.";
      else if (stone && P.distanceToButton(stone) < 26) G.status = "Right on the button — a beauty from " + teamName(stone.team) + ".";
      else if (stone && P.isGuard(stone)) G.status = teamName(stone.team) + " lays a guard in front of the house.";
      else if (score.team >= 0) G.status = teamName(score.team) + " counts " + score.points + " as it stands.";
      else G.status = "An empty house — the end is wide open.";
    }
    G.thrown++;
    refreshStonesLeft();
    G.settleTimer = 0.85;
    G.phase = "settle";
  }

  function finishEnd() {
    var score = P.scoreHouse(G.stones);
    var row = [0, 0];
    if (score.team >= 0) row[score.team] = score.points;
    G.endScores.push(row);
    G.totals[0] += row[0]; G.totals[1] += row[1];
    window.HH.Audio.endChime(score.team === 0);
    if (score.team >= 0) {
      G.endTitle = teamName(score.team) + " scores " + score.points + " in end " + G.end;
      G.hammer = 1 - score.team; // scored on? you take the hammer next end
    } else {
      G.endTitle = "Blank end — hammer stays with " + teamName(G.hammer);
    }
    var lastEnd = G.end >= G.maxEnds;
    if (lastEnd && G.totals[0] !== G.totals[1]) {
      G.phase = "matchDone";
      G.endTitle = (G.totals[0] > G.totals[1] ? "RED WINS" : "YELLOW WINS") +
                   "  " + G.totals[0] + " – " + G.totals[1];
      G.status = G.totals[0] > G.totals[1] ? "The lanterns are yours tonight, skip." :
                                             "Yellow takes the night. The rematch is yours to call.";
    } else {
      if (lastEnd) { G.maxEnds++; G.endTitle = "Tied — an extra end for the hammer!"; }
      G.phase = "endDone";
      G.status = "End " + G.end + " complete. Hammer to " + teamName(G.hammer) + ".";
    }
    refreshStonesLeft();
  }

  function advanceFromPanel() {
    if (G.phase === "menu" || G.phase === "matchDone") startMatch();
    else if (G.phase === "endDone") { G.end++; startEnd(); }
    else if (G.demo) startMatch();
  }

  function spawnSweepParticles(stone) {
    for (var i = 0; i < 3; i++) {
      G.particles.push({
        x: stone.x + 18 + Math.random() * 16, y: stone.y + (Math.random() * 2 - 1) * 22,
        vx: -30 - Math.random() * 50, vy: (Math.random() * 2 - 1) * 26,
        r: 1.4 + Math.random() * 2.2, life: 0.9
      });
    }
  }

  function update(dt) {
    G.time += dt;
    G.particles = G.particles.filter(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4;
      return p.life > 0;
    });
    if (G.demo || G.phase === "menu" || G.phase === "help" || G.phase === "paused" ||
        G.phase === "endDone" || G.phase === "matchDone") return;

    if (G.phase === "aim" && G.turnTeam === 0 && G.charging) {
      G.power += G.chargeDir * dt * 62;
      if (G.power >= 100) { G.power = 100; G.chargeDir = -1; }
      if (G.power <= 4) { G.power = 4; G.chargeDir = 1; }
      updatePreview();
    }
    if (G.phase === "aiThink") {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) {
        var shot = window.HH.AI.chooseShot(G.stones, 1, G.difficulty, G.stonesLeft[1]);
        G.status = "Yellow calls the " + shot.intent + "…";
        deliver(1, shot.angle, shot.weight, shot.spin, shot.sweep);
      }
    }
    if (G.phase === "slide") {
      var stone = G.sliding;
      G.sweeping = stone && stone.moving &&
        ((G.lastShotTeam === 0 && G.sweepHeld) ||
         (G.lastShotTeam === 1 && G.aiSweepPlan && P.speedOf(stone) < 240));
      window.HH.Audio.setSweeping(!!G.sweeping);
      var steps = Math.max(1, Math.round(dt / 0.004));
      for (var i = 0; i < steps; i++) {
        var events = P.stepStones(G.stones, dt / steps, G.sweeping && stone ? stone.id : null);
        events.forEach(function (ev) {
          if (ev.type === "hit") {
            G.hitThisShot = true;
            window.HH.Audio.stoneClick(ev.force);
            for (var k = 0; k < 8; k++) {
              G.particles.push({ x: ev.b.x, y: ev.b.y, vx: (Math.random() * 2 - 1) * 90,
                                 vy: (Math.random() * 2 - 1) * 90, r: 1.6, life: 0.55 });
            }
          }
        });
      }
      if (stone && stone.active) {
        var last = G.trail[G.trail.length - 1];
        if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
          G.trail.push({ x: stone.x, y: stone.y });
          if (G.trail.length > 130) G.trail.shift();
        }
        if (G.sweeping) spawnSweepParticles(stone);
      }
      if (!P.anyMoving(G.stones)) settleShot();
    }
    if (G.phase === "settle") {
      G.settleTimer -= dt;
      if (G.settleTimer <= 0) nextTurn();
    }
  }

  // ---- input -------------------------------------------------------------
  function canvasPos(evt) {
    var rect = canvas.getBoundingClientRect();
    return { x: (evt.clientX - rect.left) * 1280 / rect.width,
             y: (evt.clientY - rect.top) * 720 / rect.height };
  }
  canvas.addEventListener("mousemove", function (evt) {
    if (G.phase !== "aim" || G.turnTeam !== 0) return;
    var p = canvasPos(evt);
    var a = Math.atan2(p.y - S.centreY, Math.max(60, p.x - S.hackX));
    G.aimAngle = Math.max(-0.16, Math.min(0.16, a));
    updatePreview();
  });
  function pressDown() {
    window.HH.Audio.ensureContext();
    if (G.phase === "menu" || G.phase === "endDone" || G.phase === "matchDone" || G.demo) { advanceFromPanel(); return; }
    if (G.phase === "aim" && G.turnTeam === 0) { G.charging = true; G.chargeDir = 1; }
    if (G.phase === "slide") G.sweepHeld = true;
  }
  function pressUp() {
    if (G.phase === "aim" && G.turnTeam === 0 && G.charging) {
      G.charging = false;
      deliver(0, G.aimAngle, G.power, G.spin, false);
    }
    G.sweepHeld = false;
  }
  canvas.addEventListener("mousedown", pressDown);
  window.addEventListener("mouseup", pressUp);
  canvas.addEventListener("touchstart", function (e) { e.preventDefault(); pressDown(); }, { passive: false });
  canvas.addEventListener("touchend", function (e) { e.preventDefault(); pressUp(); }, { passive: false });

  window.addEventListener("keydown", function (evt) {
    var key = evt.key.toLowerCase();
    if (key === " " || key === "arrowleft" || key === "arrowright") evt.preventDefault();
    if (key === "enter") { advanceFromPanel(); return; }
    if (key === "h") { G.phase = G.phase === "help" ? (G.demo ? "aim" : "menu") : "help"; return; }
    if (key === "p" && !G.demo) { G.phase = G.phase === "paused" ? "aim" : "paused"; return; }
    if (key === "r") { startMatch(); return; }
    if (key === "m") { G.status = window.HH.Audio.toggleMute() ? "Sound off." : "Sound on."; return; }
    if (key === "t") { G.showTrajectory = !G.showTrajectory; return; }
    if (key === "1" || key === "2" || key === "3") {
      G.difficulty = Number(key) - 1;
      G.status = "Opponent: " + ["club player", "seasoned skip", "champion"][G.difficulty] + ".";
      return;
    }
    if (G.phase === "aim" && G.turnTeam === 0) {
      if (key === "arrowleft" || key === "a") { G.aimAngle = Math.max(-0.16, G.aimAngle - 0.0035); updatePreview(); }
      if (key === "arrowright" || key === "d") { G.aimAngle = Math.min(0.16, G.aimAngle + 0.0035); updatePreview(); }
      if (key === "q") { G.spin = Math.max(-1, G.spin - 0.25); updatePreview(); }
      if (key === "e") { G.spin = Math.min(1, G.spin + 0.25); updatePreview(); }
      if (key === " " && !evt.repeat) { window.HH.Audio.ensureContext(); G.charging = true; G.chargeDir = 1; }
    }
    if (G.phase === "slide" && (key === " " || key === "f")) G.sweepHeld = true;
  });
  window.addEventListener("keyup", function (evt) {
    var key = evt.key.toLowerCase();
    if (key === " ") pressUp();
    if (key === "f") G.sweepHeld = false;
  });

  // ---- demo / attract scenes (?demo=cover|aim|sweep|score) ----------------
  function demoStone(team, x, y, angle) {
    var s = P.makeStone(team, x, y); s.angle = angle || 0.4; s.delivered = true;
    G.stones.push(s); return s;
  }
  function setupDemo(kind) {
    G.demo = true; G.end = 2; G.hammer = 0; G.totals = [3, 2];
    G.endScores = [[2, 0]]; G.stones = []; G.thrown = 7; refreshStonesLeft();
    if (kind === "aim") {
      G.phase = "aim"; G.turnTeam = 0; G.thrown = 6; refreshStonesLeft();
      demoStone(1, 1004, 330, 0.7); demoStone(0, 1052, 386, 1.9);
      demoStone(1, 884, 300, 0.2); demoStone(0, 966, 414, 2.6);
      G.aimAngle = -0.018; G.power = 63; G.spin = 0.75; G.charging = true;
      G.status = "Your stone — draw around the guard, weight is building…";
      updatePreview();
    } else if (kind === "score") {
      G.phase = "endDone"; G.thrown = 12; refreshStonesLeft();
      G.totals = [5, 2]; G.endScores = [[2, 0], [3, 0]]; G.hammer = 1;
      demoStone(0, 1008, 340, 0.5); demoStone(0, 1046, 378, 1.4);
      demoStone(0, 982, 392, 2.2); demoStone(1, 1078, 322, 0.9);
      demoStone(1, 900, 300, 0.1);
      G.endTitle = "Red scores 3 in end 2";
      G.status = "End 2 complete. Hammer to Yellow.";
    } else { // cover + sweep share a live-looking house; sweep is mid-slide
      demoStone(0, 1002, 332, 0.6); demoStone(1, 1058, 392, 1.8);
      demoStone(0, 962, 420, 2.4); demoStone(1, 1096, 318, 0.3);
      demoStone(1, 884, 428, 1.1); demoStone(0, 868, 292, 2.9);
      var sliding = demoStone(0, kind === "sweep" ? 752 : 788, kind === "sweep" ? 398 : 308, 1.2);
      sliding.moving = true; sliding.vx = 150; sliding.vy = -8; sliding.spin = 0.75;
      G.sliding = sliding; G.lastShotTeam = 0; G.phase = "slide"; G.sweeping = true;
      G.trail = [];
      for (var i = 0; i <= 26; i++) {
        var t = i / 26;
        G.trail.push({ x: 470 + t * (sliding.x - 470),
                       y: 318 + Math.sin(t * 2.4) * 26 + t * (sliding.y - 318) });
      }
      for (var k = 0; k < 46; k++) {
        G.particles.push({ x: sliding.x + 14 + Math.random() * 70, y: sliding.y + (Math.random() * 2 - 1) * 30,
                           vx: 0, vy: 0, r: 1.4 + Math.random() * 2.4, life: 0.5 + Math.random() * 0.5 });
      }
      G.power = 58; G.spin = 0.75;
      G.status = kind === "sweep" ? "Sweep! Bend it around the guard — the line is curling home."
                                  : "End 2, hammer with Red — sweeping the draw onto the button.";
    }
    refreshCall();
  }

  var params = new URLSearchParams(window.location.search);
  if (params.has("demo")) setupDemo(params.get("demo") || "cover");
  refreshCall(); updatePreview();

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    window.HH.Render.drawScene(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Exposed for local physics sanity checks; harmless in play.
  window.HH.Game = G;
})();

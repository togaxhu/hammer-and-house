// render.js — draws the whole scene from above: lantern-lit sheet, painted
// house, granite stones with coloured handles, brush trails, HUD and panels.
(function () {
  "use strict";
  var P = window.HH.Physics, S = P.SHEET;
  var TEAM = [
    { name: "RED", dark: "#8f1d22", main: "#d23b3b", light: "#ff8a7a" },
    { name: "YELLOW", dark: "#9a6a00", main: "#f2b705", light: "#ffe08a" }
  ];
  // Deterministic pebble speckle so the ice texture never shimmers.
  var pebbles = [];
  (function () {
    var seed = 1234567;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var i = 0; i < 900; i++) pebbles.push({ x: S.left + rnd() * (S.right - S.left), y: S.top + rnd() * (S.bottom - S.top), r: 0.6 + rnd() * 1.5, a: 0.05 + rnd() * 0.13 });
  })();

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || "700") + " " + size + "px Georgia, serif";
    ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  function drawBoardsAndLanterns(ctx, time) {
    var g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "#10283a"); g.addColorStop(1, "#081826");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
    // Wooden boards framing the sheet.
    ctx.fillStyle = "#5a3d24"; roundRect(ctx, S.left - 16, S.top - 16, S.right - S.left + 32, S.bottom - S.top + 32, 18); ctx.fill();
    ctx.fillStyle = "#6e4c2c"; roundRect(ctx, S.left - 9, S.top - 9, S.right - S.left + 18, S.bottom - S.top + 18, 13); ctx.fill();
    // Paper lanterns along both boards — the Lantern Ice club's signature.
    for (var i = 0; i < 9; i++) {
      var x = 110 + i * 132;
      [S.top - 10, S.bottom + 10].forEach(function (y, row) {
        var flicker = 0.82 + 0.18 * Math.sin(time * 2.1 + i * 1.7 + row * 3);
        var glow = ctx.createRadialGradient(x, y, 2, x, y, 34);
        glow.addColorStop(0, "rgba(255,196,96," + 0.5 * flicker + ")");
        glow.addColorStop(1, "rgba(255,196,96,0)");
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill();
        ctx.fillStyle = i % 2 ? "#f6c453" : "#e86a5a";
        ctx.beginPath(); ctx.ellipse(x, y, 11, 8.5, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(90,40,20,.55)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y, 5.5, 8.5, 0, 0, 7); ctx.stroke();
      });
    }
  }

  function drawIceAndHouse(ctx) {
    var g = ctx.createLinearGradient(S.left, S.top, S.right, S.bottom);
    g.addColorStop(0, "#dceef5"); g.addColorStop(0.55, "#cfe6f1"); g.addColorStop(1, "#e6f3f8");
    ctx.fillStyle = g; roundRect(ctx, S.left, S.top, S.right - S.left, S.bottom - S.top, 8); ctx.fill();
    ctx.save(); roundRect(ctx, S.left, S.top, S.right - S.left, S.bottom - S.top, 8); ctx.clip();
    pebbles.forEach(function (p) {
      ctx.fillStyle = "rgba(255,255,255," + p.a + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
    // Skate-polished sheen sweeping diagonally across the sheet.
    var sheen = ctx.createLinearGradient(200, S.top, 1050, S.bottom);
    sheen.addColorStop(0, "rgba(255,255,255,0)"); sheen.addColorStop(0.5, "rgba(255,255,255,.20)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen; ctx.fillRect(S.left, S.top, S.right - S.left, S.bottom - S.top);
    // Free-guard zone tint between the far hog line and the house.
    ctx.fillStyle = "rgba(87,167,115,.13)";
    ctx.fillRect(S.hogFarX, S.top, S.teeX - S.houseR - S.hogFarX, S.bottom - S.top);
    // Painted club crest at the delivery end: concentric rings + lantern dot.
    [86, 58, 30].forEach(function (r, i) {
      ctx.strokeStyle = ["rgba(47,109,179,.20)", "rgba(201,58,58,.20)", "rgba(47,109,179,.24)"][i];
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.arc(205, S.centreY, r, 0, 7); ctx.stroke();
    });
    ctx.fillStyle = "rgba(246,196,83,.5)";
    ctx.beginPath(); ctx.arc(205, S.centreY, 9, 0, 7); ctx.fill();
    text(ctx, "EST. LANTERN ICE", 205, S.centreY + 122, 12, "rgba(70,110,140,.5)", "center");
    // Distance ticks along the centre line.
    ctx.fillStyle = "rgba(70,110,140,.45)";
    for (var tx = 420; tx < 840; tx += 84) ctx.fillRect(tx, S.centreY - 7, 2.4, 14);
    // Painted lines: centre, hog lines, tee and back line.
    ctx.strokeStyle = "rgba(70,110,140,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(S.left, S.centreY); ctx.lineTo(S.right, S.centreY); ctx.stroke();
    ctx.strokeStyle = "rgba(190,50,50,.75)"; ctx.lineWidth = 5;
    [S.hogNearX, S.hogFarX].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, S.top); ctx.lineTo(x, S.bottom); ctx.stroke();
    });
    ctx.strokeStyle = "rgba(40,70,110,.65)"; ctx.lineWidth = 3;
    [S.teeX, S.backX].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, S.top); ctx.lineTo(x, S.bottom); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(S.teeX - S.houseR, S.centreY); ctx.lineTo(S.teeX + S.houseR, S.centreY); ctx.stroke();
    // The house: blue twelve-foot, white, red four-foot, white button.
    var rings = [[S.houseR, "#2f6db3"], [S.houseR * 0.66, "#f4f8fa"], [S.houseR * 0.38, "#c93a3a"], [S.houseR * 0.15, "#f4f8fa"]];
    rings.forEach(function (ring) {
      ctx.fillStyle = ring[1];
      ctx.beginPath(); ctx.arc(S.teeX, S.centreY, ring[0], 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(30,60,90,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.fillStyle = "#20303c"; ctx.beginPath(); ctx.arc(S.teeX, S.centreY, 3.5, 0, 7); ctx.fill();
    // Hack footholds at the delivery end.
    ctx.fillStyle = "#31424f";
    roundRect(ctx, S.hackX - 26, S.centreY - 17, 20, 9, 4); ctx.fill();
    roundRect(ctx, S.hackX - 26, S.centreY + 8, 20, 9, 4); ctx.fill();
    text(ctx, "HOG LINE", S.hogFarX, S.top + 16, 12, "rgba(160,40,40,.8)", "center");
    text(ctx, "THE HOUSE", S.teeX, S.top + 16, 12, "rgba(35,70,110,.85)", "center");
    text(ctx, "LANTERN ICE CURLING CLUB", 470, S.bottom - 18, 13, "rgba(70,110,140,.45)", "center");
    ctx.restore();
  }

  function drawBrushTrail(ctx, trail) {
    if (!trail || trail.length < 2) return;
    for (var pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      trail.forEach(function (p, i) { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.strokeStyle = pass === 0 ? "rgba(255,255,255,.55)" : "rgba(140,200,235,.65)";
      ctx.lineWidth = pass === 0 ? 24 : 10;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.stroke();
    }
  }

  function drawStone(ctx, s, isCounting, isShot) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = "rgba(25,45,60,.30)";
    ctx.beginPath(); ctx.ellipse(3, 5, S.stoneR + 1, S.stoneR - 2, 0, 0, 7); ctx.fill();
    var g = ctx.createRadialGradient(-5, -6, 3, 0, 0, S.stoneR + 2);
    g.addColorStop(0, "#9fb2ba"); g.addColorStop(0.55, "#667982"); g.addColorStop(1, "#3d4c54");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, S.stoneR, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(20,32,40,.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    // Granite speckle + polished running band.
    ctx.fillStyle = "rgba(255,255,255,.35)";
    [[-7, -3], [4, -8], [8, 5], [-3, 8], [0, 0]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 1.3, 0, 7); ctx.fill();
    });
    ctx.strokeStyle = "rgba(230,242,248,.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, S.stoneR - 3.5, 0, 7); ctx.stroke();
    // Coloured handle, rotating with the stone's curl.
    ctx.rotate(s.angle);
    ctx.fillStyle = TEAM[s.team].main;
    ctx.beginPath(); ctx.arc(0, 0, 8.6, 0, 7); ctx.fill();
    ctx.strokeStyle = TEAM[s.team].dark; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = TEAM[s.team].light; ctx.lineWidth = 4.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-6.5, 0); ctx.lineTo(6.5, 0); ctx.stroke();
    ctx.fillStyle = "#f7fbfd"; ctx.beginPath(); ctx.arc(0, 0, 2.1, 0, 7); ctx.fill();
    ctx.restore();
    if (isCounting || isShot) {
      ctx.strokeStyle = isShot ? "#ffd94d" : "rgba(255,217,77,.75)";
      ctx.lineWidth = isShot ? 3 : 2;
      ctx.setLineDash(isShot ? [] : [5, 4]);
      ctx.beginPath(); ctx.arc(s.x, s.y, S.stoneR + 5, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawCurler(ctx, x, y, team, lean, brushAngle) {
    // A top-down curler: shoulders, head, and a brush reaching ahead.
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean || 0);
    ctx.fillStyle = "rgba(25,45,60,.28)";
    ctx.beginPath(); ctx.ellipse(2, 5, 15, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = TEAM[team].dark;
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 10.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = TEAM[team].main;
    ctx.beginPath(); ctx.ellipse(-1, 0, 11, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8b98d"; ctx.beginPath(); ctx.arc(7, 0, 5.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#26333d"; ctx.beginPath(); ctx.arc(5.6, 0, 5.2, Math.PI * 0.6, Math.PI * 1.7); ctx.fill();
    if (brushAngle !== null && brushAngle !== undefined) {
      ctx.rotate(brushAngle);
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(38, 13); ctx.stroke();
      ctx.fillStyle = "#d23b3b"; roundRect(ctx, 36, 7, 17, 11, 3); ctx.fill();
      ctx.fillStyle = "#f2d38a"; roundRect(ctx, 36, 15, 17, 3.4, 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawTrajectory(ctx, path) {
    if (!path || path.length < 2) return;
    ctx.save();
    path.forEach(function (p, i) {
      if (i === 0) return;
      var a = 0.85 - (i / path.length) * 0.55;
      ctx.fillStyle = "rgba(255,214,64," + a + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(120,90,20,.5)"; ctx.lineWidth = 1; ctx.stroke();
    });
    var end = path[path.length - 1];
    ctx.strokeStyle = "rgba(255,217,77,.9)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(end.x, end.y, S.stoneR, 0, 7); ctx.stroke();
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    particles.forEach(function (p) {
      ctx.fillStyle = "rgba(255,255,255," + Math.max(0, p.life) * 0.8 + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    });
  }

  function stonePips(ctx, x, y, left, team) {
    for (var i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(x + i * 17, y, 6.4, 0, 7);
      ctx.fillStyle = i < left ? TEAM[team].main : "rgba(255,255,255,.14)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  function drawHud(ctx, G) {
    // Top scoreboard bar: end, hammer and score always on screen.
    ctx.fillStyle = "rgba(7,22,34,.92)"; roundRect(ctx, 30, 14, 1220, 74, 14); ctx.fill();
    ctx.strokeStyle = "rgba(160,205,230,.35)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, "HAMMER & HOUSE", 52, 40, 27, "#f6e7c8", "left");
    text(ctx, "a curling duel on lantern ice", 54, 68, 14, "#9fc3d6", "left", "400");
    // Team score blocks.
    [[0, 430], [1, 760]].forEach(function (pair) {
      var team = pair[0], x = pair[1];
      ctx.fillStyle = TEAM[team].main; roundRect(ctx, x, 26, 14, 50, 4); ctx.fill();
      text(ctx, TEAM[team].name + (team === 0 ? "  (you)" : "  (skip AI)"), x + 24, 38, 15, "#dbeef7", "left");
      text(ctx, String(G.totals[team]), x + 24, 66, 30, "#ffffff", "left");
      stonePips(ctx, x + 74, 64, G.stonesLeft[team], team);
      if (G.hammer === team) text(ctx, "🔨 HAMMER", x + 190, 40, 16, "#ffd94d", "left");
    });
    ctx.fillStyle = "rgba(255,217,77,.16)"; roundRect(ctx, 1086, 24, 148, 54, 10); ctx.fill();
    text(ctx, G.end > G.maxEnds ? "EXTRA END" : "END " + G.end + " / " + G.maxEnds, 1160, 42, 20, "#ffd94d", "center");
    text(ctx, "hammer: " + TEAM[G.hammer].name, 1160, 66, 14, "#f6e7c8", "center", "400");
  }

  function drawBottomBar(ctx, G) {
    ctx.fillStyle = "rgba(7,22,34,.92)"; roundRect(ctx, 30, 622, 1220, 84, 14); ctx.fill();
    ctx.strokeStyle = "rgba(160,205,230,.35)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, G.status, 52, 648, 19, "#f2f8fb", "left");
    text(ctx, G.call, 52, 680, 15, "#a9d3e6", "left", "400");
    // Weight meter with the sport's own zones: guard, draw, hit.
    var mx = 700, my = 642, mw = 330;
    text(ctx, "WEIGHT", mx, my - 2, 12, "#9fc3d6", "left");
    var zones = [[0, 0.42, "#3f7fae", "GUARD"], [0.42, 0.72, "#57a773", "DRAW"], [0.72, 1, "#c9534a", "HIT"]];
    zones.forEach(function (z) {
      ctx.fillStyle = z[2]; roundRect(ctx, mx + z[0] * mw, my + 8, (z[1] - z[0]) * mw - 3, 17, 4); ctx.fill();
      text(ctx, z[3], mx + (z[0] + z[1]) / 2 * mw, my + 17, 11, "#ffffff", "center");
    });
    var px = mx + (G.power / 100) * mw;
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.moveTo(px, my + 4); ctx.lineTo(px - 7, my - 6); ctx.lineTo(px + 7, my - 6); ctx.closePath(); ctx.fill();
    ctx.fillRect(px - 1.6, my + 6, 3.2, 21);
    text(ctx, Math.round(G.power) + "", mx + mw + 14, my + 17, 18, "#ffd94d", "left");
    // Curl dial: in-turn, straight, out-turn.
    var cx = 1128, cy = 664;
    text(ctx, "CURL", cx, 638, 12, "#9fc3d6", "center");
    ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 24, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    var a = Math.PI * 1.5 + G.spin * 1.05;
    ctx.strokeStyle = "#ffd94d"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 21, cy + Math.sin(a) * 21); ctx.stroke();
    ctx.fillStyle = "#ffd94d"; ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 7); ctx.fill();
    text(ctx, G.spin < -0.15 ? "in-turn" : G.spin > 0.15 ? "out-turn" : "straight", cx, 700, 12, "#dbeef7", "center", "400");
  }

  function drawPanel(ctx, title, lines, accent) {
    ctx.fillStyle = "rgba(5,16,26,.62)"; ctx.fillRect(0, 0, 1280, 720);
    var w = 640, h = 118 + lines.length * 34;
    var x = 640 - w / 2, y = 360 - h / 2;
    ctx.fillStyle = "rgba(10,30,46,.97)"; roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = accent || "#ffd94d"; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, title, 640, y + 46, 34, "#f6e7c8", "center");
    lines.forEach(function (line, i) {
      text(ctx, line, 640, y + 96 + i * 34, 19, "#dbeef7", "center", i === lines.length - 1 ? "700" : "400");
    });
  }

  function drawScoreTable(ctx, G, title, footer) {
    var lines = [];
    var head = "END    ";
    for (var e = 1; e <= Math.max(G.maxEnds, G.endScores.length); e++) head += "  " + e + "  ";
    head += "   TOTAL";
    lines.push(head);
    [0, 1].forEach(function (team) {
      var row = TEAM[team].name.padEnd(7, " ");
      for (var e2 = 0; e2 < Math.max(G.maxEnds, G.endScores.length); e2++) {
        var v = G.endScores[e2] ? G.endScores[e2][team] : null;
        row += "  " + (v === null ? "·" : v) + "  ";
      }
      row += "     " + G.totals[team] + (G.hammer === team ? "  🔨" : "");
      lines.push(row);
    });
    lines.push(footer);
    drawPanel(ctx, title, lines);
  }

  function drawScene(ctx, G) {
    drawBoardsAndLanterns(ctx, G.time);
    drawIceAndHouse(ctx);
    // Stone racks at the delivery end and the next curlers waiting their turn.
    [0, 1].forEach(function (team) {
      var ry = team === 0 ? S.bottom - 34 : S.top + 34;
      for (var i = 0; i < Math.min(G.stonesLeft[team], 6); i++) {
        drawStone(ctx, { team: team, x: 92 + i * 36, y: ry, angle: i * 0.7 }, false, false);
      }
    });
    drawCurler(ctx, 330, S.top + 40, 1, 0.4, 0.9);
    drawCurler(ctx, 330, S.bottom - 40, 0, -0.4, -0.9);
    drawBrushTrail(ctx, G.trail);
    if (G.phase === "aim" && G.showTrajectory && G.turnTeam === 0) drawTrajectory(ctx, G.previewPath);
    var score = P.scoreHouse(G.stones);
    var counting = {};
    score.counting.forEach(function (s) { counting[s.id] = true; });
    var shotId = score.counting.length ? score.counting[0].id : null;
    G.stones.forEach(function (s) { if (s.active) drawStone(ctx, s, !!counting[s.id], s.id === shotId); });
    // Delivery figure in the hack while aiming; sweepers beside a sliding stone.
    if (G.phase === "aim" && G.turnTeam === 0) {
      drawStone(ctx, { team: 0, x: S.hackX, y: S.centreY, angle: G.spin * 0.8 }, false, false);
      drawCurler(ctx, S.hackX - 44, S.centreY + 26, 0, G.aimAngle * 0.4, 0.5);
      // Aiming broom held at the far end as a target marker.
      var tx = S.hackX + Math.cos(G.aimAngle) * 760, ty = S.centreY + Math.sin(G.aimAngle) * 760;
      ctx.strokeStyle = "rgba(210,59,59,.85)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tx, ty, 13, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx - 19, ty); ctx.lineTo(tx + 19, ty); ctx.moveTo(tx, ty - 19); ctx.lineTo(tx, ty + 19); ctx.stroke();
    }
    if (G.phase === "slide" && G.sliding) {
      var s = G.sliding;
      var dir = Math.atan2(s.vy, s.vx);
      var side = G.sweeping ? 30 : 44;
      drawCurler(ctx, s.x + Math.cos(dir) * 26 - Math.sin(dir) * side, s.y + Math.sin(dir) * 26 + Math.cos(dir) * side, s.team, dir, G.sweeping ? -0.9 : -0.3);
      drawCurler(ctx, s.x + Math.cos(dir) * 26 + Math.sin(dir) * side, s.y + Math.sin(dir) * 26 - Math.cos(dir) * side, s.team, dir, G.sweeping ? 0.9 : 0.3);
      if (G.sweeping) text(ctx, "SWEEP!", Math.min(1150, s.x + 90), Math.max(140, s.y - 64), 30, "#c9534a", "center");
    }
    drawParticles(ctx, G.particles);
    drawHud(ctx, G);
    drawBottomBar(ctx, G);
    if (G.demo) text(ctx, "DEMO — press Enter to play", 560, 132, 14, "rgba(20,50,70,.7)", "center");
    if (G.phase === "menu") {
      drawPanel(ctx, "HAMMER & HOUSE", [
        "Four ends. Six stones a side. Last stone — the hammer — wins ends.",
        "Mouse aims · hold Space / mouse to charge weight, release to deliver",
        "Q / E sets the curl · hold again while it slides to sweep the line",
        "Draws, guards and takeouts, against a skip who plans the end.",
        "Difficulty:  1 club   2 skip   3 champion      Sound: M   Help: H",
        "Press Enter or click to step into the hack"
      ]);
    } else if (G.phase === "help") {
      drawPanel(ctx, "HOW TO CURL", [
        "Aim with the mouse (← → for a whisper). Q/E: in-turn / out-turn curl.",
        "Hold Space or mouse: the weight meter fills. Release to deliver.",
        "Guard weight stops short · draw weight reaches the house · hit weight takes out.",
        "While your stone slides, hold Space / mouse / F to sweep:",
        "sweeping stretches the stone and bends its curling line.",
        "Closest stone scores; every stone nearer than theirs counts.",
        "Score and you hand over the hammer. Blank end, hammer stays.",
        "P pause · R restart match · T trajectory · M sound · H close help"
      ]);
    } else if (G.phase === "paused") {
      drawPanel(ctx, "PAUSED", ["The ice waits. Press P to play on."]);
    } else if (G.phase === "endDone") {
      drawScoreTable(ctx, G, G.endTitle, "Press Enter for the next end");
    } else if (G.phase === "matchDone") {
      drawScoreTable(ctx, G, G.endTitle, "Press Enter or R to play the rematch");
    }
  }

  window.HH.Render = { drawScene: drawScene, TEAM: TEAM };
})();

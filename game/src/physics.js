// physics.js — sheet geometry, stone motion, curl, collisions and house scoring.
// Everything is in canvas pixels, seen from above: hack on the left, house right.
(function () {
  "use strict";
  var SHEET = {
    left: 46, right: 1234, top: 112, bottom: 598,
    centreY: 355, hackX: 158, hogNearX: 348, hogFarX: 852,
    teeX: 1020, backX: 1162, houseR: 118, stoneR: 15
  };
  var FRICTION = 58;          // px/s^2 of pebbled-ice drag at draw weight
  var RESTITUTION = 0.94;     // granite on granite is lively, not billiard-hard
  var STOP_SPEED = 7;

  function makeStone(team, x, y) {
    return { team: team, x: x, y: y, vx: 0, vy: 0, spin: 0, angle: 0,
             active: true, moving: false, delivered: false, id: Math.random() };
  }
  function cloneStones(stones) {
    return stones.map(function (s) {
      return { team: s.team, x: s.x, y: s.y, vx: s.vx, vy: s.vy, spin: s.spin,
               angle: s.angle, active: s.active, moving: s.moving, delivered: s.delivered, id: s.id };
    });
  }
  function speedOf(s) { return Math.hypot(s.vx, s.vy); }
  function distanceToButton(s) { return Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY); }
  function inHouse(s) { return s.active && distanceToButton(s) <= SHEET.houseR + SHEET.stoneR; }

  // One physics step. `sweepingId` names the stone the brushes are working on:
  // sweeping polishes the pebble, so drag falls and the curl bites harder —
  // the line visibly bends while the brushes are down.
  function stepStones(stones, dt, sweepingId) {
    var events = [];
    var i, j, s;
    for (i = 0; i < stones.length; i++) {
      s = stones[i];
      if (!s.active || !s.moving) continue;
      var sp = speedOf(s);
      if (sp <= STOP_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      var swept = sweepingId === s.id;
      var drag = FRICTION * (swept ? 0.7 : 1);
      // Curl grows as the stone slows: late break, like real ice.
      var late = 1 - Math.min(sp, 430) / 430;
      var curl = s.spin * (3.5 + 12.5 * late) * (swept ? 1.7 : 1);
      var ux = s.vx / sp, uy = s.vy / sp;
      // Clockwise spin (positive) curls to the right of travel.
      s.vx += (-uy * curl - ux * drag) * dt;
      s.vy += (ux * curl - uy * drag) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt * 1.7;
      if (speedOf(s) <= STOP_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; }
      // Out of play: fully over the back line, or off the side of the sheet.
      if (s.x - SHEET.stoneR > SHEET.backX || s.y < SHEET.top + 6 || s.y > SHEET.bottom - 6 || s.x < SHEET.left + 4) {
        s.active = false; s.moving = false; s.vx = 0; s.vy = 0;
        events.push({ type: "out", stone: s });
      }
    }
    // Equal-mass elastic collisions with a little energy lost to the click.
    for (i = 0; i < stones.length; i++) {
      for (j = i + 1; j < stones.length; j++) {
        var a = stones[i], b = stones[j];
        if (!a.active || !b.active) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        var d2 = dx * dx + dy * dy, min = SHEET.stoneR * 2;
        if (d2 >= min * min || d2 === 0) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        var overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        var rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rvn < 0) {
          var impulse = -(1 + RESTITUTION) * rvn / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          a.moving = speedOf(a) > STOP_SPEED;
          b.moving = speedOf(b) > STOP_SPEED;
          // A struck stone takes a whisper of the striker's rotation.
          b.spin += a.spin * 0.25; a.spin *= 0.55;
          events.push({ type: "hit", a: a, b: b, force: Math.abs(rvn) });
        }
      }
    }
    return events;
  }

  function anyMoving(stones) {
    return stones.some(function (s) { return s.active && s.moving; });
  }

  // Weight (0..100 on the meter) to release speed. Draw weight to the button
  // sits near 55; a firm takeout needs 80+.
  function weightToSpeed(weight) { return 118 + weight * 3.62; }
  function speedToWeight(speed) { return (speed - 118) / 3.62; }

  function launch(stone, angle, weight, spin) {
    var v = weightToSpeed(weight);
    stone.vx = Math.cos(angle) * v;
    stone.vy = Math.sin(angle) * v;
    stone.spin = spin;
    stone.moving = true;
    stone.delivered = true;
  }

  // Dry-run a delivery on cloned stones; used by the trajectory preview and
  // by the AI skip searching for the shot that leaves the best house.
  function simulateShot(stones, team, angle, weight, spin, sweeping) {
    var sim = cloneStones(stones);
    var thrown = makeStone(team, SHEET.hackX, SHEET.centreY);
    thrown.id = -1;
    launch(thrown, angle, weight, spin);
    sim.push(thrown);
    var hitTeams = [], path = [{ x: thrown.x, y: thrown.y }];
    for (var t = 0; t < 14 && anyMoving(sim); t += 0.02) {
      var ev = stepStones(sim, 0.02, sweeping ? thrown.id : null);
      for (var k = 0; k < ev.length; k++) {
        if (ev[k].type === "hit") {
          var other = ev[k].a === thrown ? ev[k].b : ev[k].a;
          if (hitTeams.indexOf(other.team) < 0) hitTeams.push(other.team);
        }
      }
      if (path.length === 0 || Math.hypot(thrown.x - path[path.length - 1].x, thrown.y - path[path.length - 1].y) > 26) {
        path.push({ x: thrown.x, y: thrown.y });
      }
    }
    return { stones: sim, thrown: thrown, hitTeams: hitTeams, path: path };
  }

  // Curling scoring: only the team with the closest stone scores, one point
  // for each of its stones nearer the button than the opponent's best.
  function scoreHouse(stones) {
    var inPlay = stones.filter(inHouse).sort(function (a, b) { return distanceToButton(a) - distanceToButton(b); });
    if (!inPlay.length) return { team: -1, points: 0, counting: [] };
    var team = inPlay[0].team, counting = [];
    for (var i = 0; i < inPlay.length; i++) {
      if (inPlay[i].team !== team) break;
      counting.push(inPlay[i]);
    }
    return { team: team, points: counting.length, counting: counting };
  }

  function isGuard(s) {
    return s.active && s.x > SHEET.hogFarX && s.x < SHEET.teeX - SHEET.houseR &&
           Math.abs(s.y - SHEET.centreY) < 105;
  }

  window.HH = window.HH || {};
  window.HH.Physics = {
    SHEET: SHEET, FRICTION: FRICTION, makeStone: makeStone, cloneStones: cloneStones,
    speedOf: speedOf, distanceToButton: distanceToButton, inHouse: inHouse,
    stepStones: stepStones, anyMoving: anyMoving, weightToSpeed: weightToSpeed,
    speedToWeight: speedToWeight, launch: launch, simulateShot: simulateShot,
    scoreHouse: scoreHouse, isGuard: isGuard
  };
})();

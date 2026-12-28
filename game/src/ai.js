// ai.js — the opposing skip. It searches real simulated deliveries (draws,
// guards and takeouts all fall out of the same physics) and plays the one
// that leaves the best house, with execution error set by difficulty.
(function () {
  "use strict";
  var P = window.HH.Physics;

  // How good is this resting position for `team`? Points dominate, then
  // closeness to the button, then guards standing in front of the house.
  function evaluatePosition(stones, team, thrown) {
    var score = P.scoreHouse(stones);
    var value = 0;
    if (score.team === team) value += score.points * 120;
    else if (score.team === 1 - team) value -= score.points * 120;
    stones.forEach(function (s) {
      if (!s.active) return;
      var d = P.distanceToButton(s);
      var mine = s.team === team ? 1 : -1;
      if (d <= P.SHEET.houseR + P.SHEET.stoneR) value += mine * (46 - d * 0.32);
      else if (P.isGuard(s)) value += mine * 17;
      else if (s.x > P.SHEET.hogFarX) value += mine * 3;
    });
    if (thrown && !thrown.active) value -= 14;               // through the house
    if (thrown && thrown.active && thrown.x < P.SHEET.hogFarX) value -= 30; // hogged
    return value;
  }

  function describeIntent(result, team, weight) {
    var hitFoe = result.hitTeams.indexOf(1 - team) >= 0;
    if (hitFoe && weight >= 72) return "takeout";
    if (result.thrown.active && P.isGuard(result.thrown)) return "guard";
    if (hitFoe) return "raise";
    if (result.thrown.active && P.inHouse(result.thrown)) return "draw";
    return "draw";
  }

  // difficulty: 0 club, 1 skip, 2 champion — wider search, steadier hand.
  function chooseShot(stones, team, difficulty, stonesLeft, rng) {
    rng = rng || Math.random;
    var baseAngle = Math.atan2(P.SHEET.centreY - P.SHEET.centreY, P.SHEET.teeX - P.SHEET.hackX);
    var angleSteps = difficulty === 0 ? 7 : 11;
    var weightSteps = difficulty === 0 ? 9 : 14;
    var spins = difficulty === 0 ? [0.65] : [-0.75, 0, 0.75];
    var best = null;
    for (var si = 0; si < spins.length; si++) {
      for (var ai = 0; ai < angleSteps; ai++) {
        var angle = baseAngle + (ai / (angleSteps - 1) - 0.5) * 0.17;
        for (var wi = 0; wi < weightSteps; wi++) {
          var weight = 34 + (wi / (weightSteps - 1)) * 64;
          var result = P.simulateShot(stones, team, angle, weight, spins[si], false);
          var value = evaluatePosition(result.stones, team, result.thrown);
          // Late in the end with the hammer, protect a lead; without it, chase.
          if (stonesLeft <= 2) value *= 1.15;
          if (!best || value > best.value) {
            best = { angle: angle, weight: weight, spin: spins[si], value: value, result: result };
          }
        }
      }
    }
    // Execution error: the champion's hand barely trembles, the club player's does.
    var angleErr = [0.011, 0.006, 0.0028][difficulty];
    var weightErr = [4.6, 2.6, 1.3][difficulty];
    best.angle += (rng() * 2 - 1) * angleErr;
    best.weight = Math.max(5, Math.min(100, best.weight + (rng() * 2 - 1) * weightErr));
    best.intent = describeIntent(best.result, team, best.weight);
    best.sweep = best.intent === "draw" || best.intent === "guard";
    return best;
  }

  // The player's own skip call: one honest sentence of strategy for the HUD.
  function skipCall(stones, team, hammerTeam, stonesLeft) {
    var score = P.scoreHouse(stones);
    var foeGuards = stones.filter(function (s) { return s.team !== team && P.isGuard(s); }).length;
    var myGuards = stones.filter(function (s) { return s.team === team && P.isGuard(s); }).length;
    if (!stones.some(function (s) { return s.active; })) {
      return hammerTeam === team ? "Skip's call: centre guard — make them chase your hammer."
                                 : "Skip's call: draw to the button and steal the end.";
    }
    if (score.team === 1 - team && score.points >= 2 && stonesLeft <= 3) {
      return "Skip's call: takeout weight — that house is getting expensive.";
    }
    if (score.team === team && myGuards === 0 && stonesLeft > 2) {
      return "Skip's call: guard the shot stone, freeze the end where it stands.";
    }
    if (foeGuards > 0 && score.team === 1 - team) {
      return "Skip's call: curl around the guard, or peel it clean away.";
    }
    if (score.team === team) return "Skip's call: draw another one in — build the count.";
    return "Skip's call: draw to the four-foot and take shot rock back.";
  }

  window.HH.AI = { chooseShot: chooseShot, evaluatePosition: evaluatePosition, skipCall: skipCall };
})();

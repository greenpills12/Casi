'use strict';
/* Goalkeeper Catch pure shot logic, extracted from the monolith in
 * index.html (src/app.js of the original build) so it is node-testable.
 * Honest note: index.html is a pre-bundled single file and does NOT
 * import this module; the constants/rules below mirror it exactly
 * (corner set, 0.72 save probability, dive side, score). Keep in sync. */
var CORNERS = [
  { x: -1.9, y: 1.95, name: 'top left' },
  { x: 1.9, y: 1.95, name: 'top right' },
  { x: -1.95, y: 0.45, name: 'bottom left' },
  { x: 1.95, y: 0.45, name: 'bottom right' }
];
var SAVE_PROBABILITY = 0.72;

function pickCorner(rng) {
  rng = rng || Math.random;
  return CORNERS[Math.floor(rng() * 4)];
}
function isTop(corner) { return corner.y > 1.2; }
/* One shot. force: {corner: index, caught: bool} for deterministic
 * tests, same hook shape as window.__shoot(force) in the bundle. */
/* CasiControl integration (guarded - absent in node tests): no money in
 * this game, so no wallet/payout; a save is the "win". Admin win-frequency
 * forces/biases the save chance, each shot records one round
 * (bet 0, paid 1 per save as a score unit). Mirrors index.html bundle. */
function cc() {
  return (typeof window !== 'undefined' && window.CasiControl) ||
    (typeof globalThis !== 'undefined' && globalThis.CasiControl) || null;
}
if (cc()) cc().markIntegrated('goalkeeper-catch');
function decideShot(rng, force) {
  rng = rng || Math.random;
  force = force || {};
  var corner = force.corner !== undefined ? CORNERS[force.corner] : pickCorner(rng);
  if (!corner) throw new Error('bad corner index: ' + force.corner);
  var caught;
  if (force.caught !== undefined) caught = !!force.caught;
  else {
    var c = cc(), f = c ? c.shouldForceWin('goalkeeper-catch') : null;
    caught = f !== null ? f
      : rng() < (c ? c.biasProbability(SAVE_PROBABILITY, 'goalkeeper-catch')
                   : SAVE_PROBABILITY);
    if (c) c.recordRound('goalkeeper-catch', 0, caught ? 1 : 0);
  }
  return {
    corner: corner,
    caught: caught,
    diveSide: caught ? Math.sign(corner.x) : -Math.sign(corner.x),
    top: isTop(corner),
    outcome: caught ? 'saved' : 'goal'
  };
}
function createScore() { return { saved: 0, goals: 0 }; }
function applyResult(score, shot) {
  if (shot.caught) score.saved++; else score.goals++;
  return score;
}
function scoreText(score) {
  return 'SAVES ' + score.saved + ' \u00b7 GOALS ' + score.goals;
}
var api = { CORNERS: CORNERS, SAVE_PROBABILITY: SAVE_PROBABILITY,
  pickCorner: pickCorner, isTop: isTop, decideShot: decideShot,
  createScore: createScore, applyResult: applyResult, scoreText: scoreText };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GoalkeeperCatch = api;

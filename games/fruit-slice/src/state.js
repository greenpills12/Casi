'use strict';
/* Fruit Slice — pure game logic (no DOM), unit-tested in tests/round.test.js.
   Arcade, skill-based: entry 20 demo coins per 60-second run, 3 lives.
   Fruit = 10 pts, golden fruit = 50 pts + 5 seconds, combo of 3+ fruits in
   one swipe adds +5 pts per fruit beyond the second. Missed fruit or a bomb
   costs 1 life. Prize coins = floor(score / 20), paid at run end. */
var FRUITS = [
  { id: 'watermelon', points: 10, juice: '#ff4d6d', weight: 16 },
  { id: 'orange',     points: 10, juice: '#ff9f1c', weight: 16 },
  { id: 'lemon',      points: 10, juice: '#ffe93d', weight: 14 },
  { id: 'apple',      points: 10, juice: '#ff5964', weight: 14 },
  { id: 'peach',      points: 10, juice: '#ffb59e', weight: 12 },
  { id: 'kiwi',       points: 10, juice: '#95d53d', weight: 12 },
  { id: 'pineapple',  points: 10, juice: '#ffd23f', weight: 8 },
  { id: 'strawberry', points: 10, juice: '#ff2e63', weight: 8 }
];
var CONFIG = {
  entry: 20, runSeconds: 60, lives: 3, startBalance: 1000, refill: 1000,
  goldenPoints: 50, goldenSeconds: 5, goldenChance: 0.035, bombChance: 0.14,
  comboMin: 3, comboBonusPer: 5, prizeDivisor: 20
};
function fruitById(id) {
  for (var i = 0; i < FRUITS.length; i++) if (FRUITS[i].id === id) return FRUITS[i];
  return null;
}
function pickSpawn(rng) {
  rng = rng || Math.random;
  var r = rng();
  if (r < CONFIG.bombChance) return { kind: 'bomb', id: 'bomb', points: 0, juice: '#333333' };
  if (r < CONFIG.bombChance + CONFIG.goldenChance)
    return { kind: 'golden', id: 'golden', points: CONFIG.goldenPoints, juice: '#ffd700' };
  var total = 0, i;
  for (i = 0; i < FRUITS.length; i++) total += FRUITS[i].weight;
  var x = rng() * total;
  for (i = 0; i < FRUITS.length; i++) {
    x -= FRUITS[i].weight;
    if (x <= 0) return { kind: 'fruit', id: FRUITS[i].id, points: FRUITS[i].points, juice: FRUITS[i].juice };
  }
  var last = FRUITS[FRUITS.length - 1];
  return { kind: 'fruit', id: last.id, points: last.points, juice: last.juice };
}
function createRun() {
  return { score: 0, lives: CONFIG.lives, timeLeft: CONFIG.runSeconds,
           sliced: 0, missed: 0, bombs: 0, bestCombo: 0, over: false, overReason: null };
}
/* Apply one swipe that sliced `items` (array of spawn objects). Returns events. */
function applySwipe(run, items) {
  var events = [], fruitCount = 0, i, it;
  if (run.over) return events;
  for (i = 0; i < items.length; i++) {
    it = items[i];
    if (it.kind === 'bomb') {
      run.bombs++; run.lives = Math.max(0, run.lives - 1);
      events.push({ type: 'bomb', lives: run.lives });
    } else {
      fruitCount++; run.sliced++; run.score += it.points;
      events.push({ type: 'slice', id: it.id, points: it.points });
      if (it.kind === 'golden') {
        run.timeLeft += CONFIG.goldenSeconds;
        events.push({ type: 'golden-time', seconds: CONFIG.goldenSeconds, timeLeft: run.timeLeft });
      }
    }
  }
  if (fruitCount >= CONFIG.comboMin) {
    var bonus = (fruitCount - 2) * CONFIG.comboBonusPer;
    run.score += bonus;
    if (fruitCount > run.bestCombo) run.bestCombo = fruitCount;
    events.push({ type: 'combo', count: fruitCount, bonus: bonus });
  }
  if (run.lives <= 0) { run.over = true; run.overReason = 'lives'; events.push({ type: 'game-over', reason: 'lives' }); }
  return events;
}
function applyMiss(run, item) {
  var events = [];
  if (run.over || !item || item.kind === 'bomb') return events;
  run.missed++; run.lives = Math.max(0, run.lives - 1);
  events.push({ type: 'miss', id: item.id, lives: run.lives });
  if (run.lives <= 0) { run.over = true; run.overReason = 'lives'; events.push({ type: 'game-over', reason: 'lives' }); }
  return events;
}
function tick(run, dt) {
  var events = [];
  if (run.over) return events;
  run.timeLeft = Math.max(0, run.timeLeft - dt);
  if (run.timeLeft <= 0) { run.over = true; run.overReason = 'time'; events.push({ type: 'game-over', reason: 'time' }); }
  return events;
}
function prizeCoins(run) { return Math.floor(run.score / CONFIG.prizeDivisor); }
var api = { FRUITS: FRUITS, CONFIG: CONFIG, fruitById: fruitById, pickSpawn: pickSpawn,
            createRun: createRun, applySwipe: applySwipe, applyMiss: applyMiss,
            tick: tick, prizeCoins: prizeCoins };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.FruitSliceState = api;

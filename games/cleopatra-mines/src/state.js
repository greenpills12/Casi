'use strict';
/* Cleopatra Mines — pure round logic (Zoya7 Package Standard v1.0).
 * Runs in browser (window.CleopatraMines) and node tests (module.exports).
 * Local/demo: board generated client-side, local coins, no server authority.
 *
 * 5x5 grid, 25 tiles. Player picks bet + scarab mines count from
 * MINES_OPTIONS [1,2,3,5,7,10,15]. PLAY deducts bet. Each safe pick
 * grows the multiplier; cash out any time after a safe pick; a mine
 * loses the accumulated prize and ends the round.
 *
 * Math: exact user-supplied official paytable (RTP 94.00%), multiplier
 * by mines count and pick number — see PAYTABLE below. Max picks per
 * mines count = table rows present (1:24, 2:23, 3:20, 5:15, 7:12,
 * 10:8, 15:5); reaching it auto-collects the maximum win.
 * Prize = floor(bet * multiplier); next-win / max-win derive from the
 * same table, so printed amounts always equal credited amounts.
 */
var TILES = 25;
var MINES_OPTIONS = [1, 2, 3, 5, 7, 10, 15];
var BET_STEPS = [1, 2, 5, 10, 25, 50, 100, 250, 500];
var PAYTABLE = {
  1:  [1.01,1.03,1.07,1.12,1.18,1.24,1.31,1.39,1.47,1.57,1.68,1.82,1.96,2.14,2.35,2.62,2.95,3.36,3.92,4.70,5.90,7.85,11.80,23.50],
  2:  [1.03,1.12,1.23,1.35,1.49,1.65,1.85,2.08,2.35,2.70,3.10,3.62,4.30,5.15,6.30,7.85,10.10,13.50,18.80,28.20,47.00,94.00,282.00],
  3:  [1.07,1.23,1.41,1.63,1.90,2.24,2.66,3.18,3.87,4.76,5.95,7.60,9.84,13.15,18.10,25.80,38.70,62.00,109.00,217.00],
  5:  [1.18,1.50,1.90,2.46,3.23,4.30,5.85,8.10,11.50,16.70,25.00,39.00,63.50,109.00,200.00],
  7:  [1.31,1.85,2.65,3.90,5.84,9.00,14.20,23.30,39.50,70.50,132.00,265.00],
  10: [1.57,2.70,4.76,8.75,16.70,33.30,70.50,158.00],
  15: [2.35,6.28,18.10,57.00,200.00],
};
/* CasiControl (admin wallet/payout/win-frequency); guarded so node tests pass. */
var CC_ID = 'cleopatra-mines';
function cc() { return (typeof window !== 'undefined' && window.CasiControl) || null; }
function ccSync(v) { var c = cc(); if (c) c.syncBalance(v); }
function maxPicksFor(mines) { return PAYTABLE[mines].length; }
function multiplierFor(mines, picks) {
  if (picks <= 0) return 1;
  var row = PAYTABLE[mines];
  return row[Math.min(picks, row.length) - 1];
}
function prizeFor(bet, mines, picks) {
  return Math.floor(bet * multiplierFor(mines, picks));
}

function createGame(opts) {
  opts = opts || {};
  return {
    balance: opts.balance != null ? opts.balance : (cc() ? cc().initialBalance(1000) : 1000),
    bet: opts.bet != null ? opts.bet : 10,
    mines: opts.mines != null ? opts.mines : 3,
    phase: 'idle',            // 'idle' | 'playing' | 'busted' | 'cashed'
    board: null,              // array[25] true = mine
    picked: [],               // safe tile indices, in order
    roundId: 0,
    settledRounds: [],
    lastWin: 0,
  };
}
function guardIdle(state) {
  if (state.phase === 'playing') throw new Error('locked while a round is live');
}
function setBet(state, amount) {
  guardIdle(state);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('bet must be positive');
  state.bet = amount;
  return state.bet;
}
function setMines(state, mines) {
  guardIdle(state);
  if (MINES_OPTIONS.indexOf(mines) === -1) {
    throw new Error('mines must be one of ' + MINES_OPTIONS.join(','));
  }
  state.mines = mines;
  return state.mines;
}
/* Start a round. minePositions optional (tests / deterministic boards);
 * otherwise mines are placed uniformly at random via rng (0..1). */
function start(state, minePositions, rng) {
  guardIdle(state);
  if (state.bet > state.balance) throw new Error('insufficient balance');
  var board = new Array(TILES).fill(false);
  if (minePositions) {
    if (minePositions.length !== state.mines) throw new Error('mine count mismatch');
    minePositions.forEach(function (i) {
      if (!Number.isInteger(i) || i < 0 || i >= TILES) throw new Error('bad tile index');
      if (board[i]) throw new Error('duplicate mine position');
      board[i] = true;
    });
  } else {
    rng = rng || Math.random;
    var placed = 0;
    while (placed < state.mines) {
      var idx = Math.floor(rng() * TILES);
      if (!board[idx]) { board[idx] = true; placed++; }
    }
  }
  state.balance -= state.bet;
  ccSync(state.balance);
  state._ccForce = (!minePositions && cc()) ? cc().shouldForceWin(CC_ID) : null;
  state.board = board;
  state.picked = [];
  state.roundId += 1;
  state.phase = 'playing';
  state.lastWin = 0;
  return { roundId: state.roundId, balance: state.balance };
}
function currentPrize(state) {
  return prizeFor(state.bet, state.mines, state.picked.length);
}
function nextPrize(state) {
  if (state.picked.length >= maxPicksFor(state.mines)) return currentPrize(state);
  return prizeFor(state.bet, state.mines, state.picked.length + 1);
}
function maxPrize(state) {
  return prizeFor(state.bet, state.mines, maxPicksFor(state.mines));
}
function settle(state, outcome) {
  if (state.settledRounds.indexOf(state.roundId) !== -1) {
    throw new Error('duplicate settlement: round ' + state.roundId);
  }
  state.settledRounds.push(state.roundId);
  var win = outcome === 'cashout' ? currentPrize(state) : 0;
  if (win > 0 && cc()) win = cc().adjustPayout(win, state.bet, CC_ID);
  state.balance += win;
  ccSync(state.balance);
  if (cc()) cc().recordRound(CC_ID, state.bet, win);
  state.lastWin = win;
  state.phase = outcome === 'cashout' ? 'cashed' : 'busted';
  return { win: win, net: win - state.bet };
}
/* Pick a tile. Returns {mine, picks, multiplier, prize, done}. */
function pick(state, index) {
  if (state.phase !== 'playing') throw new Error('no live round');
  if (!Number.isInteger(index) || index < 0 || index >= TILES) throw new Error('bad tile index');
  if (state.picked.indexOf(index) !== -1) throw new Error('duplicate pick');
  /* CasiControl win-frequency: forced win = first picks can't bust (mine
   * swapped away); forced lose = a mine moves under the first pick. */
  if (state._ccForce === true && state.picked.length === 0 && state.board[index]) {
    for (var j = 0; j < TILES; j++) {
      if (!state.board[j] && state.picked.indexOf(j) === -1) {
        state.board[j] = true; state.board[index] = false; break;
      }
    }
  } else if (state._ccForce === false && state.picked.length === 0 && !state.board[index]) {
    for (var k = 0; k < TILES; k++) {
      if (state.board[k]) { state.board[k] = false; state.board[index] = true; break; }
    }
  }
  if (state.board[index]) {
    var s = settle(state, 'bust');
    return { mine: true, index: index, picks: state.picked.length,
             multiplier: multiplierFor(state.mines, state.picked.length),
             prize: 0, win: s.win, net: s.net, done: true };
  }
  state.picked.push(index);
  var done = state.picked.length >= maxPicksFor(state.mines);
  var result = { mine: false, index: index, picks: state.picked.length,
                 multiplier: multiplierFor(state.mines, state.picked.length),
                 prize: currentPrize(state), done: done };
  if (done) { var c = settle(state, 'cashout'); result.win = c.win; result.net = c.net; }
  return result;
}
function cashOut(state) {
  if (state.phase !== 'playing') throw new Error('no live round');
  if (state.picked.length === 0) throw new Error('pick a tile before cashing out');
  var s = settle(state, 'cashout');
  return { win: s.win, net: s.net, picks: state.picked.length,
           multiplier: multiplierFor(state.mines, state.picked.length) };
}
var api = { TILES: TILES, MINES_OPTIONS: MINES_OPTIONS, BET_STEPS: BET_STEPS,
  PAYTABLE: PAYTABLE, maxPicksFor: maxPicksFor, multiplierFor: multiplierFor, prizeFor: prizeFor,
  createGame: createGame, setBet: setBet, setMines: setMines, start: start,
  pick: pick, cashOut: cashOut, currentPrize: currentPrize,
  nextPrize: nextPrize, maxPrize: maxPrize };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CleopatraMines = api;

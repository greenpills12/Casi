/* CasiControl — admin RTP / win-frequency / payout controller + shared wallet.
   DB: localStorage casi_admin_db_v1 · Wallet: casi_wallet_v1
   Fair default: controller OFF = games run their honest math untouched. */
(function (global) {
  'use strict';
  var DB_KEY = 'casi_admin_db_v1', WALLET_KEY = 'casi_wallet_v1';
  var GAMES = [
    ['cleopatra-mines','Cleopatra Mines'],['craps-pass-line','Craps Pass Line'],['supergold-bingo','Supergold Bingo'],
    ['midnight-vault-scratch','Midnight Vault Scratch'],['cosmic-plinko','Cosmic Plinko'],['angry-bulls','Angry Bulls'],
    ['ocean-hunt-x','Ocean Hunt X'],['space-battle-x','Space Battle X'],['golden-boot','Golden Boot'],['baccarat','Baccarat'],
    ['lilliputian-island','Lilliputian Island'],['goalkeeper-catch','Goalkeeper Catch'],['ice-fruits','Ice Fruits'],
    ['glam-queens','Glam Queens'],['phoenix-ruby','Phoenix Ruby'],['gorilla-gold','Gorilla Gold'],['medusa','Medusa'],
    ['kim-jong-wung','Kim Jong Wung'],['mohenjo-daro','Mohenjo Daro'],['mermaid-love','Mermaid Love'],
    ['vegas-meteor','Vegas Meteor'],['thanos-snap','Thanos Snap'],['neon-brick-breaker','Neon Brick Breaker'],
    ['limbo','Limbo'],['crash-rocket','Crash Rocket'],['balloon-cash','Balloon Cash'],['wheel-fortune','Wheel Fortune'],
    ['hi-lo-cards','Hi-Lo Cards'],['coin-pusher','Coin Pusher'],['chicken-road','Chicken Road'],['bubble-treasure','Bubble Treasure'],
    ['blackjack-21','Blackjack 21'],['keno-gold','Keno Gold'],['dragon-tiger','Dragon Tiger'],['roulette-royal','Roulette Royal'],
    ['andar-bahar','Andar Bahar'],['penalty-cashout','Penalty Cashout'],['tower-climb','Tower Climb'],['dice-duel','Dice Duel'],
    ['fruit-slice','Fruit Slice']
  ];
  function defaults() {
    return { enabled:false, targetRtp:97, winFrequency:null, payoutMultiplier:1,
             maxWinCap:0, minWinFloor:0, luckStreak:0 };
  }
  function defaultDb() {
    var db = { version:1, global:defaults(), games:{}, stats:{} };
    GAMES.forEach(function(g){ db.games[g[0]] = Object.assign({override:false}, defaults());
      db.stats[g[0]] = {rounds:0,wins:0,bet:0,paid:0,sinceWin:0}; });
    return db;
  }
  function storage(){ try { return global.localStorage; } catch(e){ return null; } }
  function loadDb() {
    var db = defaultDb(), raw = null;
    try { raw = storage() && storage().getItem(DB_KEY); } catch(e){}
    if (raw) { try { var p = JSON.parse(raw);
      if (p && p.version === 1) { db.global = Object.assign(defaults(), p.global||{});
        GAMES.forEach(function(g){ var id=g[0];
          if (p.games && p.games[id]) db.games[id] = Object.assign({override:false}, defaults(), p.games[id]);
          if (p.stats && p.stats[id]) db.stats[id] = Object.assign(db.stats[id], p.stats[id]); }); }
    } catch(e){} }
    return db;
  }
  function saveDb(db){ try { storage() && storage().setItem(DB_KEY, JSON.stringify(db)); } catch(e){} return db; }
  function gameIdFromPath(){
    var m = (global.location && global.location.pathname || '').match(/games\/([a-z0-9-]+)\//);
    return m ? m[1] : null;
  }
  function settings(gameId) {
    var db = loadDb(), id = gameId || gameIdFromPath();
    var g = id && db.games[id];
    var s = (g && g.override) ? Object.assign({}, g) : Object.assign({}, db.global);
    delete s.override; s.gameId = id; return s;
  }
  function adjustPayout(amount, bet, gameId) {
    amount = +amount || 0; if (amount <= 0) return amount;
    var s = settings(gameId); if (!s.enabled) return amount;
    var out = amount * (+s.payoutMultiplier || 1);
    if (s.minWinFloor > 0) out = Math.max(out, +s.minWinFloor);
    if (s.maxWinCap > 0) out = Math.min(out, +s.maxWinCap);
    return Math.round(out * 100) / 100;
  }
  /* null = natural outcome; true/false = force win/lose this round. */
  function shouldForceWin(gameId) {
    var s = settings(gameId); if (!s.enabled) return null;
    var db = loadDb(), st = s.gameId && db.stats[s.gameId];
    if (s.luckStreak > 0 && st && st.sinceWin >= s.luckStreak) return true;
    if (s.winFrequency === null || s.winFrequency === undefined || s.winFrequency === '') return null;
    return Math.random() * 100 < Math.min(100, Math.max(0, +s.winFrequency));
  }
  /* Adjust a natural win probability (0..1) toward admin win-frequency / RTP. */
  function biasProbability(p, gameId) {
    var s = settings(gameId); if (!s.enabled) return p;
    if (s.winFrequency !== null && s.winFrequency !== undefined && s.winFrequency !== '')
      return Math.min(1, Math.max(0, +s.winFrequency / 100));
    if (s.targetRtp && +s.targetRtp !== 97)
      return Math.min(1, Math.max(0, p * (+s.targetRtp / 97)));
    return p;
  }
  function recordRound(gameId, bet, paid) {
    var id = gameId || gameIdFromPath(); if (!id) return;
    var db = loadDb(); if (!db.stats[id]) db.stats[id] = {rounds:0,wins:0,bet:0,paid:0,sinceWin:0};
    var st = db.stats[id]; st.rounds++; st.bet += +bet || 0; st.paid += +paid || 0;
    if (paid > 0) { st.wins++; st.sinceWin = 0; } else st.sinceWin++;
    saveDb(db);
  }
  /* ---- wallet ---- */
  function wallet() {
    var raw = null; try { raw = storage() && storage().getItem(WALLET_KEY); } catch(e){}
    if (raw === null || raw === undefined) return null;
    var v = parseFloat(raw); return isFinite(v) ? v : null;
  }
  function setWallet(v){ v = Math.max(0, Math.round((+v||0)*100)/100);
    try { storage() && storage().setItem(WALLET_KEY, String(v)); } catch(e){}
    refreshWalletUI(); return v; }
  function addWallet(v){ return setWallet((wallet()||0) + (+v||0)); }
  function initialBalance(def) { var w = wallet(); if (w === null) { setWallet(def); return def; } return w; }
  function syncBalance(v){ return setWallet(v); }
  var integrated = {};
  function markIntegrated(id){ integrated[id || gameIdFromPath()] = true; }

  var api = { GAMES:GAMES, DB_KEY:DB_KEY, WALLET_KEY:WALLET_KEY, defaults:defaults, defaultDb:defaultDb,
    loadDb:loadDb, saveDb:saveDb, settings:settings, adjustPayout:adjustPayout,
    shouldForceWin:shouldForceWin, biasProbability:biasProbability, recordRound:recordRound,
    wallet:wallet, setWallet:setWallet, addWallet:addWallet, initialBalance:initialBalance,
    syncBalance:syncBalance, markIntegrated:markIntegrated, gameIdFromPath:gameIdFromPath,
    presets:{ fair:{enabled:true,targetRtp:97,winFrequency:null,payoutMultiplier:1,maxWinCap:0,minWinFloor:0,luckStreak:0},
      generous:{enabled:true,targetRtp:120,winFrequency:45,payoutMultiplier:1.25,maxWinCap:0,minWinFloor:0,luckStreak:8},
      jackpotRain:{enabled:true,targetRtp:180,winFrequency:60,payoutMultiplier:2,maxWinCap:0,minWinFloor:50,luckStreak:5},
      tight:{enabled:true,targetRtp:80,winFrequency:18,payoutMultiplier:0.85,maxWinCap:0,minWinFloor:0,luckStreak:0} } };
  global.CasiControl = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- browser UI: lobby wallet pill + load modal; game balance observer fallback ---- */
  if (typeof document === 'undefined') return;
  var COIN = 'data:image/png;base64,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';
  function fmt(n){ return (+n||0).toLocaleString('en-US',{maximumFractionDigits:2}); }
  function refreshWalletUI(){
    if (typeof document === 'undefined') return;
    var el = document.getElementById('casi-wallet-amount');
    if (el) el.textContent = fmt(wallet() === null ? 1000 : wallet());
  }
  function injectLobbyWallet(){
    var header = document.querySelector('header'); if (!header || document.getElementById('casi-wallet')) return;
    if (wallet() === null) setWallet(1000);
    var style = document.createElement('style');
    style.textContent = '#casi-wallet{display:flex;align-items:center;gap:7px;background:linear-gradient(180deg,#4a2385,#240a52);' +
      'border:2px solid #ffd94d;border-radius:999px;padding:5px 6px 5px 12px;color:#fff;font:700 15px system-ui;box-shadow:0 3px 10px #0008}' +
      '#casi-wallet img{width:22px;height:22px}#casi-wallet-add{width:30px;height:30px;border-radius:50%;border:2px solid #fff3b0;' +
      'background:radial-gradient(circle at 35% 30%,#b6ff9e,#2fbf3a 60%,#147a1e);color:#fff;font-size:20px;font-weight:900;cursor:pointer;line-height:1}' +
      '#casi-wallet-modal{position:fixed;inset:0;background:#0a0430cc;display:none;align-items:center;justify-content:center;z-index:9999}' +
      '#casi-wallet-modal.open{display:flex}.casi-wm-card{background:linear-gradient(180deg,#3d1478,#1c0647);border:3px solid #ffd94d;' +
      'border-radius:22px;padding:22px 26px;text-align:center;color:#fff;font-family:system-ui;box-shadow:0 12px 40px #000c;max-width:92vw}' +
      '.casi-wm-card h2{margin:0 0 4px;font-size:24px;color:#ffd94d}.casi-wm-card p{margin:0 0 14px;opacity:.85;font-size:14px}' +
      '#casi-wm-amount{font-size:26px;font-weight:800;text-align:center;width:200px;padding:10px;border-radius:14px;border:2px solid #ffd94d;' +
      'background:#12033a;color:#fff;user-select:text;-webkit-user-select:text}' +
      '.casi-wm-quick{display:flex;gap:8px;justify-content:center;margin:14px 0}.casi-wm-quick button{padding:8px 14px;border-radius:999px;' +
      'border:2px solid #ffd94d;background:#4a2385;color:#fff;font-weight:800;cursor:pointer}' +
      '#casi-wm-load{padding:12px 34px;border-radius:999px;border:2px solid #fff3b0;font-size:18px;font-weight:900;cursor:pointer;' +
      'background:linear-gradient(180deg,#ffe97a,#ff9d1c);color:#5a2c00}#casi-wm-close{margin-left:10px;padding:12px 22px;border-radius:999px;' +
      'border:2px solid #b79cff;background:#2a1650;color:#fff;font-weight:800;cursor:pointer}';
    document.head.appendChild(style);
    var pill = document.createElement('div'); pill.id = 'casi-wallet';
    pill.innerHTML = '<img alt="" src="' + COIN + '"><span id="casi-wallet-amount"></span>' +
      '<button id="casi-wallet-add" aria-label="Load wallet">+</button>';
    var search = document.getElementById('search');
    header.insertBefore(pill, search || header.firstChild);
    var modal = document.createElement('div'); modal.id = 'casi-wallet-modal';
    modal.innerHTML = '<div class="casi-wm-card"><h2>Load Wallet</h2><p>Free coins, abundant. Enter any amount.</p>' +
      '<input id="casi-wm-amount" type="number" min="1" step="any" value="1000" inputmode="decimal">' +
      '<div class="casi-wm-quick">' + [100,500,1000,5000,10000].map(function(v){
        return '<button data-v="' + v + '">+' + fmt(v) + '</button>'; }).join('') + '</div>' +
      '<button id="casi-wm-load">LOAD COINS</button><button id="casi-wm-close">CLOSE</button></div>';
    document.body.appendChild(modal);
    var input = modal.querySelector('#casi-wm-amount');
    document.getElementById('casi-wallet-add').addEventListener('click', function(){
      modal.classList.add('open'); input.focus(); input.select(); });
    modal.querySelector('#casi-wm-close').addEventListener('click', function(){ modal.classList.remove('open'); });
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.classList.remove('open'); });
    modal.querySelectorAll('.casi-wm-quick button').forEach(function(b){
      b.addEventListener('click', function(){ input.value = b.dataset.v; }); });
    modal.querySelector('#casi-wm-load').addEventListener('click', function(){
      var v = parseFloat(input.value); if (v > 0) addWallet(v);
      modal.classList.remove('open'); refreshWalletUI(); });
    refreshWalletUI();
  }
  /* Fallback for games without direct integration: watch balance display,
     record stats, credit admin payout difference to wallet as bonus. */
  function balanceObserver(){
    var id = gameIdFromPath(); if (!id) return;
    setTimeout(function(){
      if (integrated[id]) return;
      var els = Array.prototype.slice.call(document.querySelectorAll(
        '[id*="balance" i],[class*="balance" i],[id*="bal" i]'));
      var el = null;
      for (var i=0;i<els.length;i++){ if (/[\d]/.test(els[i].textContent||'') &&
        (els[i].textContent||'').length < 40) { el = els[i]; break; } }
      if (!el) return;
      function read(){ var m = (el.textContent||'').replace(/,/g,'').match(/-?\d+(\.\d+)?/);
        return m ? parseFloat(m[0]) : null; }
      var last = read(), lastBet = 0;
      if (last !== null && wallet() === null) setWallet(last);
      setInterval(function(){
        var now = read(); if (now === null || last === null || now === last) { if (now!==null) last=now; return; }
        var diff = Math.round((now - last) * 100) / 100; last = now;
        if (diff < 0) { lastBet = -diff; setWallet(now); }
        else if (diff > 0) { var adj = adjustPayout(diff, lastBet, id);
          recordRound(id, lastBet, adj);
          setWallet(now + (adj - diff));
          if (adj !== diff) toast('Admin payout ' + (adj > diff ? '+' : '') + fmt(adj - diff) + ' coins');
          lastBet = 0; }
      }, 400);
    }, 1200);
  }
  function toast(msg){
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;' +
      'background:linear-gradient(180deg,#4a2385,#240a52);border:2px solid #ffd94d;color:#fff;' +
      'padding:9px 18px;border-radius:999px;font:800 15px system-ui;box-shadow:0 6px 20px #000a;pointer-events:none';
    document.body.appendChild(t); setTimeout(function(){ t.remove(); }, 2600);
  }
  api.toast = toast; api.refreshWalletUI = refreshWalletUI;
  document.addEventListener('DOMContentLoaded', function(){
    if (document.getElementById('search') && !gameIdFromPath()) injectLobbyWallet();
    balanceObserver();
  });
})(typeof window !== 'undefined' ? window : globalThis);

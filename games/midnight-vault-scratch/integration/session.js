// Midnight Vault Scratch — session/wallet: shared wallet via shared/casi-control.js
// (localStorage casi_wallet_v1), loaded from the lobby + button; balance
// syncs back on every change. No server session in this demo package.
(function (global) { 'use strict';
  global.CasiSession = global.CasiSession || {};
  global.CasiSession['midnight-vault-scratch'] = { wallet: 'casi_wallet_v1', adminDb: 'casi_admin_db_v1' };
})(typeof window !== 'undefined' ? window : globalThis);

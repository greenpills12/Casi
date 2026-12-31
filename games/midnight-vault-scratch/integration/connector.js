// Midnight Vault Scratch — connector surface: integration/adapter.js is the only platform
// entry point; shared services are casi-control (wallet/admin) and
// casi-music (background music). No other game's private files are imported.
(function (global) { 'use strict';
  global.CasiConnector = global.CasiConnector || {};
  global.CasiConnector['midnight-vault-scratch'] = { adapter: 'integration/adapter.js',
    shared: ['shared/casi-control.js', 'shared/casi-music.js'] };
})(typeof window !== 'undefined' ? window : globalThis);

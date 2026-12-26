'use strict';
/* Package entry descriptor. index.html is the playable entry and loads the
 * game directly; it does not load this file. init() validates a manifest
 * object against the package baseline so tests/tools can check readiness
 * without touching gameplay. */
const REQUIRED_FIELDS = ['schemaVersion', 'id', 'name', 'version', 'category',
  'entry', 'orientation', 'integration', 'currencies', 'math', 'lobby', 'testMode'];
function init(manifest) {
  const missing = REQUIRED_FIELDS.filter((f) => !(f in (manifest || {})));
  if (missing.length) throw new Error('manifest missing fields: ' + missing.join(', '));
  if (manifest.schemaVersion !== '1.0') {
    throw new Error('unsupported schemaVersion: ' + manifest.schemaVersion);
  }
  return { ready: true, id: manifest.id, entry: manifest.entry, mode: 'local-demo' };
}
const api = { REQUIRED_FIELDS, init };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageMain = api;

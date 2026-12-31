'use strict';
/* Local demo adapter: home destination is the Casi lobby. */
const HOME_URL = 'https://greenpills12.github.io/Casi/';
function home(){ if (typeof location !== 'undefined') location.href = HOME_URL; }
if (typeof module !== 'undefined' && module.exports) module.exports = { HOME_URL, home };

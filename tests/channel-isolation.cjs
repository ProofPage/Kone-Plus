const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../Kone_Plus.user.js'), 'utf8');
const code = source.slice(source.indexOf('    function getPwList('), source.indexOf('    function openPwManager('));

function makeContext(href, stored) {
  const url = new URL(href);
  const context = {
    URL, Date, JSON,
    location: { href, pathname: url.pathname },
    host: url.hostname.replace(/^www\./, ''),
    GM_getValue: (key, fallback) => (key in stored ? stored[key] : fallback),
    GM_setValue: (key, value) => { stored[key] = value; },
  };
  vm.runInNewContext(code, context);
  return context;
}

const now = Date.now();
const base = {
  channelUrlMap: JSON.stringify({
    'https://gofile.io/d/current': { ch: 'B', ts: now },
    'https://gofile.io/d/other': { ch: 'A', ts: now },
  }),
  lastChannel: JSON.stringify({ ch: 'A', ts: now }),
  channelPw: JSON.stringify({ A: ['pwA'], B: ['pwB'] }),
  pwList: JSON.stringify(['global']),
};

// A mapped site uses only its own channel passwords, never the most recently
// visited channel's passwords.
const mapped = makeContext('https://gofile.io/d/current', { ...base });
assert.deepEqual([...mapped.getEffectivePwList()], ['pwB', 'global']);

// If a channel has no saved passwords, another channel must not leak in.
const emptyCurrent = makeContext('https://gofile.io/d/current', {
  ...base,
  channelPw: JSON.stringify({ A: ['pwA'], B: [] }),
});
assert.deepEqual([...emptyCurrent.getEffectivePwList()], ['global']);

// The last visited channel is only a fallback when the current URL is unmapped.
const unmapped = makeContext('https://gofile.io/d/unmapped', { ...base });
assert.deepEqual([...unmapped.getEffectivePwList()], ['pwA', 'global']);

// MEGA links with and without www share one canonical channel key including
// the decryption fragment.
assert.equal(
  unmapped._kchKey('https://www.mega.nz/file/abc#key'),
  unmapped._kchKey('https://mega.nz/file/abc#key')
);
assert.equal(unmapped._kchKey('https://mega.nz/file/abc#key'), 'https://mega.nz/file/abc#key');

// LinkEnc keeps the encrypted payload in the fragment; the linkenc.net router
// strips wrap hyphens when redirecting to the PTEO decrypt page.
const linkEncKey = unmapped._kchKey('https://linkenc.net/#ABC-def~');
assert.equal(linkEncKey, 'https://linkenc.net/#ABCdef~');
assert.equal(unmapped._kchKey('https://pteo.paranoiaworks.mobi/d/#ABCdef~'), linkEncKey);

console.log('Channel password isolation, MEGA key normalization, and LinkEnc key checks passed');

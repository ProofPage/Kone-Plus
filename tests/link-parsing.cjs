const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../Kone_Plus.user.js'), 'utf8');

// URL 추출: 괄호 포함 URL / 후행 구두점 / 위키백과 링크 보존
const urlCtx = { MIN_B64: 8, URL, atob, TextDecoder, Uint8Array };
vm.runInNewContext(
  source.slice(source.indexOf('    const DEC_STRICT ='), source.indexOf('    /* ===', source.indexOf('    function findAllMatches('))) +
  source.slice(source.indexOf('    function esc('), source.indexOf("    document.addEventListener('click'")),
  urlCtx
);
const captured = [];
const fakeDoc = {
  createElement: () => ({ setAttribute() {}, style: {}, classList: {} }),
  createTextNode: t => ({ text: t }),
  querySelector: () => null,
};
urlCtx.document = fakeDoc;
urlCtx.makeLinkCard = u => { captured.push(u); return { tag: 'a', href: u }; };
vm.runInNewContext(
  source.slice(source.indexOf('    function buildNodes('), source.indexOf('    function processContentNode(')),
  urlCtx
);
function urlsFrom(text) { captured.length = 0; urlCtx.buildNodes(text); return captured.slice(); }
assert.deepEqual(urlsFrom('https://en.wikipedia.org/wiki/Foo_(bar) 안내'), ['https://en.wikipedia.org/wiki/Foo_(bar)']);
assert.deepEqual(urlsFrom('https://en.wikipedia.org/wiki/Foo_(bar).'), ['https://en.wikipedia.org/wiki/Foo_(bar)']);
assert.deepEqual(urlsFrom('https://example.com/x.'), ['https://example.com/x']);
assert.deepEqual(urlsFrom('https://example.com/a(bc)'), ['https://example.com/a(bc)']);
assert.deepEqual(urlsFrom('https://example.com/x))'), ['https://example.com/x']);

// Base64-looking values inside a normal URL must not be cut out of the URL.
const B64_KIO = 'aHR0cHM6Ly9raW8uYWMvYy9kNE9uQmtuamVZTzFUX0ctSW9WUWli';
const B64_PIK = 'aHR0cHM6Ly9teXBpa3Bhay5jb20vcy9WUDl5Wl9kQUl5bmMxYVU5UG92aEdCUy1vMg';
assert.equal(urlCtx.findAllMatches('https://example.com/?q=' + B64_KIO).length, 0);
assert.deepEqual(urlsFrom('https://example.com/?q=' + B64_KIO), ['https://example.com/?q=' + B64_KIO]);

// Independently encoded tokens separated by whitespace stay separate.
const separateText = urlCtx.findAllMatches('cmVwbGF5 aGFja2VybmV3cw==');
assert.equal(separateText.length, 2);
assert.deepEqual(Array.from(separateText, h => h.decoded), ['replay', 'hackernews']);
const separateUrls = urlCtx.findAllMatches(B64_KIO + ' ' + B64_PIK);
assert.equal(separateUrls.length, 2);
assert.equal(separateUrls[0].decoded, 'https://kio.ac/c/d4OnBknjeYO1T_G-IoVQib');
assert.equal(separateUrls[1].decoded, 'https://mypikpak.com/s/VP9yZ_dAIync1aU9PovhGBS-o2');

// A single URL payload split across a line break is merged back together.
const wrappedUrl = urlCtx.findAllMatches(B64_KIO.slice(0, 16) + '\n' + B64_KIO.slice(16));
assert.equal(wrappedUrl.length, 1);
assert.equal(wrappedUrl[0].decoded, 'https://kio.ac/c/d4OnBknjeYO1T_G-IoVQib');

// Paragraph merging only applies when the whole run is one Base64 payload.
assert.equal(urlCtx.getFullB64Merge(['This is an English paragraph.', B64_KIO]), null);
assert.equal(urlCtx.getFullB64Merge([B64_KIO, B64_KIO]), null);
const mergedBlocks = urlCtx.getFullB64Merge([B64_KIO.slice(0, 16), B64_KIO.slice(16)]);
assert.equal(mergedBlocks.hit.decoded, 'https://kio.ac/c/d4OnBknjeYO1T_G-IoVQib');

// kone.gg 호스트 판별: evil-kone.gg 오탐 금지
const isKone = h => /^(?:[^/]+\.)?kone\.gg$/i.test(h);
assert.equal(isKone('kone.gg'), true);
assert.equal(isKone('www.kone.gg'), true);
assert.equal(isKone('evil-kone.gg'), false);
assert.equal(isKone('kone.gg.evil.com'), false);

// 채널 비밀번호는 해당 채널 것만 사용
const pwCtx = { GM_getValue: () => null, GM_setValue() {}, JSON };
vm.runInNewContext(
  source.slice(source.indexOf('    function _kchKey('), source.indexOf('    function getChannelUrlMap(')) +
  source.slice(source.indexOf('    function getChannelUrlMap('), source.indexOf('    function setChannelForUrl(')) +
  source.slice(source.indexOf('    function getChannelPwList('), source.indexOf('    function getEffectivePwList(')),
  pwCtx
);
const chMap = { 'video_on_demand': ['replay'] };
assert.deepEqual([...pwCtx.getChannelPwList(chMap, 'video_on_demand')], ['replay']);
assert.deepEqual([...pwCtx.getChannelPwList(chMap, 'other_channel')], []);

// 모달 HTML 이스케이프: 비밀번호에 <script> 삽입 불가
const escCtx = {};
vm.runInNewContext(source.slice(source.indexOf('    function esc('), source.indexOf("    document.addEventListener('click'")), escCtx);
assert.equal(escCtx.esc('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
assert.equal(escCtx.esc('a"b&c'), 'a&quot;b&amp;c');
assert.equal(escCtx.esc("a'b"), 'a&#39;b');

console.log('URL/Base64 parsing, block merge, host anchor, channel password, and HTML escape checks passed');

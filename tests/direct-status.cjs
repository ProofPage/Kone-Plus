const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../Kone_Plus.user.js'), 'utf8');

const start = source.indexOf('    function checkLink(');
const classifier = source.slice(source.indexOf('    function classifyDirectResponse('), source.indexOf('    function setLinkState('));
const helpers = source.slice(source.indexOf('    function isTeraHost('), source.indexOf('    function _kchKey(')) +
  source.slice(source.indexOf('    function megaTargetInfo('), source.indexOf('    function classifyDirectResponse('));
const code = helpers + classifier + source.slice(start, source.indexOf("    document.addEventListener('click'", start));
const card = { setAttribute() {}, classList: { remove() {}, add() {} }, querySelector() { return null; } };
let state;
let requestSent;

class FakeDOMParser {
  parseFromString(html) {
    const m = String(html).match(/<script[^>]*data-url="https:\/\/api\.kio\.ac\/v0\/collection\/get"[^>]*>([\s\S]*?)<\/script>/);
    return {
      querySelector: selector => selector.includes('api.kio.ac') && m ? { textContent: m[1] } : null,
    };
  }
}

const context = {
  URL, Date, DONE_ATTR: 'data-b64d',
  atob, TextDecoder, Uint8Array, DOMParser: FakeDOMParser,
  _linkCheckCache: new Map(),
  _linkRequests: new Map(),
  navigator: { userAgent: 'test-agent' },
  GM_xmlhttpRequest: request => { requestSent = request; },
  document: { createElement: () => card },
  getChannelCode: () => null,
  setLinkState: (el, alive, msg) => { state = { alive, msg }; },
  GM_openInTab: () => assert.fail('Must never open tabs'),
};

vm.runInNewContext(code, context);

// 1. URL 요청이 해당 URL 자체로 직접 전송되는지 확인 (API 엔드포인트 우회 없음)
const testUrl = 'https://gofile.io/d/test1234';
context.makeLinkCard(testUrl);
assert.equal(requestSent.url, testUrl);
assert.equal(requestSent.method, 'GET');
assert.equal('User-Agent' in (requestSent.headers || {}), false);
assert.equal(state.alive, null);
requestSent.onload({ status: 200, responseText: '<html>files list</html>' });
assert.equal(state.alive, true);

// 1-1. Encrypted LinkEnc / PTEO links must not be scraped or marked alive.
requestSent = null;
context.checkLink('https://linkenc.net/#ABC-def~', card);
assert.equal(requestSent, null);
assert.equal(state.alive, null);
assert.match(state.msg, /암호화 링크/);
context.checkLink('https://pteo.paranoiaworks.mobi/d/#ABCdef~', card);
assert.equal(requestSent, null);
assert.equal(state.alive, null);
assert.match(state.msg, /암호화 링크/);

// 1-2. 일시적 연결 실패(onerror) 발생 시 자동 재시도 후 성공 복구 및 호스트별 동시 요청 제한 확인
{
  const inFlight = [];
  let maxKioConcurrent = 0;
  let kioActive = 0;
  const states = new Map();
  let failOnce = true;

  const qCtx = {
    URL, Date, DONE_ATTR: 'data-b64d',
    _linkCheckCache: new Map(),
    _linkRequests: new Map(),
    navigator: { userAgent: 'test-agent' },
    setTimeout: fn => fn(),
    GM_xmlhttpRequest: req => {
      if (req.url.includes('kio.ac')) {
        kioActive++;
        if (kioActive > maxKioConcurrent) maxKioConcurrent = kioActive;
      }
      inFlight.push(req);
    },
    document: { createElement: () => ({ ...card }) },
    getChannelCode: () => null,
    setLinkState: (el, alive, msg) => { states.set(el, { alive, msg }); },
    GM_openInTab: () => assert.fail('Must never open tabs'),
  };
  vm.runInNewContext(code, qCtx);

  const cards = [];
  for (let i = 1; i <= 8; i++) {
    const c = { id: i, setAttribute() {}, classList: { remove() {}, add() {} }, querySelector() { return null; } };
    cards.push(c);
    qCtx.checkLink(`https://kio.ac/c/item${i}`, c);
  }
  assert.equal(maxKioConcurrent, 3, 'Per-host concurrency should cap at 3');

  while (inFlight.length > 0) {
    const req = inFlight.shift();
    if (req.url.includes('kio.ac')) kioActive--;
    if (failOnce && req.url === 'https://kio.ac/c/item1') {
      failOnce = false;
      req.onerror();
    } else {
      req.onload({ status: 200, responseText: '컬렉션 다운로드' });
    }
  }
  assert.equal(maxKioConcurrent, 3);
  for (const c of cards) {
    assert.equal(states.get(c)?.alive, true);
    assert.equal(states.get(c)?.msg, 'kio.ac · 링크 정상');
  }
}

// 2. 응답 분류 로직 검증 (비-API 직접 HTML/텍스트 검사)
const cases = [
  ['gofile.io', 'https://gofile.io/d/123', 200, '<html>files list</html>', true, '링크 정상'],
  ['gofile.io', 'https://gofile.io/d/123', 200, 'This content does not exist', false, '링크 만료'],
  ['gofile.io', 'https://gofile.io/d/123', 404, 'Not Found', false, '링크 만료'],
  ['uploadnow.io', 'https://uploadnow.io/f/abc', 200, 'This link is expired or invalid.', false, '링크 만료'],
  ['uploadnow.io', 'https://uploadnow.io/f/abc', 200, 'This folder is password protected', true, '정상 (비번 필요)'],
  ['transfer.it', 'https://transfer.it/t/xyz', 200, '이런, 이 전송을 찾을 수 없습니다', false, '링크 만료'],
  ['workupload.com', 'https://workupload.com/file/1', 200, 'passwordprotected form', true, '정상 (비번 필요)'],
  ['workupload.com', 'https://workupload.com/file/1', 200, 'file not found', false, '링크 만료'],
  ['docs.google.com', 'https://docs.google.com/document/d/1', 200, 'Sorry, the file you have requested does not exist', false, '링크 만료'],
  ['docs.google.com', 'https://docs.google.com/document/d/1', 200, 'You need access', null, '접근 권한 필요'],
  ['kio.ac', 'https://kio.ac/c/1', 200, '컬렉션을 찾을 수 없음', false, '링크 만료'],
  ['kio.ac', 'https://kio.ac/c/1', 200, '컬렉션 다운로드', true, '링크 정상'],
  ['kio.ac', 'https://kio.ac/c/1', 200, '<html>Malformed URL</html>', false, '링크 만료'],
  ['gofile.io', 'https://gofile.io/d/123', 200, '<title>Gofile</title> Gofile needs JavaScript to run. Please enable it and reload the page.', null, '확인 불가 (동적 페이지)'],
  ['transfer.it', 'https://transfer.it/t/xyz', 200, '<html><head><title>Transfer.it</title></head><body><script src="/secureboot.js"></script></body></html>', null, '확인 불가 (동적 페이지)'],
  ['mega.nz', 'https://mega.nz/file/abc#key', 200, '<html><head><title>File on MEGA</title></head><body><div id="startholder"></div><script src="/secureboot.js"></script></body></html>', null, '확인 불가 (동적 페이지)'],
  ['workupload.com', 'https://workupload.com/file/1', 200, 'workupload - Are you a human? Security Check Checking that you are not a robot.', null, '확인 불가 (보안 확인)'],
  ['mypikpak.com', 'https://mypikpak.com/s/x', 200, '공유 파일을 찾을 수 없습니다 need-passcode', false, '링크 만료'],
  // MEGA HTML is only a JS shell; the dedicated API check decides alive/protected.
  ['mega.nz', 'https://mega.nz/file/abc#P!key', 200, '<html>mega</html>', null, '확인 불가 (동적 페이지)'],
  ['mega.nz', 'https://mega.nz/file/abc#key', 200, '<html>mega</html>', null, '확인 불가 (동적 페이지)'],
  ['mega.nz', 'https://mega.nz/file/abc#key', 200, 'File cannot be accessed · The file was deleted or disabled by the file owner', false, '링크 만료'],
  ['terabox.com', 'https://www.terabox.com/korean/sharing/link?surl=abc', 200, '죄송합니다. 해당 콘텐츠는 삭제되었습니다.', false, '링크 만료'],
  ['1024tera.com', 'https://www.1024tera.com/korean/sharing/link?surl=abc', 200, 'content has been deleted', false, '링크 만료'],
  ['terabox.com', 'https://www.terabox.com/error/404.html', 200, 'we can’t find the page you’re looking for', false, '링크 만료'],
  ['terabox.com', 'https://www.terabox.com/korean/sharing/link?surl=abc', 200, '{"shareInfo":{}}', null, '확인 불가 (동적 페이지)'],
  ['terabox.com', 'https://www.terabox.com/korean/sharing/link?surl=abc', 200, '<div>비밀번호를 입력하세요</div>', true, '정상 (비번 필요)'],
];

for (const [host, url, status, body, expectedAlive, expectedMsg] of cases) {
  const result = context.classifyDirectResponse(host, url, { status, responseText: body });
  assert.equal(result.alive, expectedAlive, `${host} alive mismatch`);
  assert.equal(result.msg, expectedMsg, `${host} msg mismatch`);
}

// 2-2. KIO embedded CBOR: not_found is expired, protector_not_provided needs a password
const kioScript = (status, body) => {
  const json = JSON.stringify({ status, body }).replace(/</g, '\\u003c');
  return `<html><script type="application/json" data-sveltekit-fetched data-url="https://api.kio.ac/v0/collection/get">${json}</script></html>`;
};
const kioNotFound = context.classifyDirectResponse('kio.ac', 'https://kio.ac/c/1', {
  status: 200,
  responseText: kioScript(418, 'omRjb2RldGNvbGxlY3Rpb246bm90X2ZvdW5kZ21lc3NhZ2V0Y29sbGVjdGlvbiBub3QgZm91bmQ='),
});
assert.equal(kioNotFound.alive, false);
assert.equal(kioNotFound.msg, '링크 만료');
const kioProtected = context.classifyDirectResponse('kio.ac', 'https://kio.ac/c/1', {
  status: 200,
  responseText: kioScript(418, 'o2Rjb2RleCFjb2xsZWN0aW9uOnByb3RlY3Rvcl9ub3RfcHJvdmlkZWRnbWVzc2FnZXZwcm90ZWN0b3Igbm90IHByb3ZpZGVkZG1ldGGhZHR5cGVocGFzc3dvcmQ='),
});
assert.equal(kioProtected.alive, true);
assert.equal(kioProtected.msg, '정상 (비번 필요)');

// 2-3. MEGA API response classification
const check = (result, alive, msg) => {
  assert.equal(result.alive, alive);
  assert.equal(result.msg, msg);
};
check(context.classifyMegaApi('https://mega.nz/file/abc#key', { responseText: '[-9]' }), false, '링크 만료');
check(context.classifyMegaApi('https://mega.nz/folder/abc#key', { responseText: '[-15]' }), false, '링크 만료');
check(context.classifyMegaApi('https://mega.nz/file/abc#key', { responseText: '[{"g":"https://example/file","s":123}]' }), true, '링크 정상');
check(context.classifyMegaApi('https://mega.nz/file/abc#P!key', { responseText: '[{"g":"https://example/file","s":123}]' }), true, '정상 (비번 필요)');
check(context.classifyMegaApi('https://mega.nz/folder/abc#key', { responseText: '[{"f":[{"h":"x","p":"y","u":"z"}]}]' }), true, '링크 정상');
assert.equal(context.classifyMegaApi('https://mega.nz/file/abc#key', { responseText: 'not json' }).alive, null);
assert.equal(context.classifyMegaApi('https://mega.nz/file/abc#key', { responseText: '[-16]' }).alive, null);

// MEGA API request routing: file -> g handler, folder -> f handler
const megaFileReq = context.megaApiRequest('https://mega.nz/file/abc123#key');
assert.equal(megaFileReq.method, 'POST');
assert.match(megaFileReq.url, /g\.api\.mega\.co\.nz/);
assert.deepEqual(JSON.parse(megaFileReq.data), [{ a: 'g', p: 'abc123', ssl: 0 }]);
const megaFolderReq = context.megaApiRequest('https://mega.nz/folder/abc123#key');
assert.deepEqual(JSON.parse(megaFolderReq.data), [{ a: 'f', c: 1, r: 1, ssl: 0 }]);
assert.equal(context.megaApiRequest('https://example.com/file/abc'), null);

// 2-4. TeraBox API response classification
check(context.classifyTeraApi({ responseText: '{"errno":105}' }), false, '링크 만료');
check(context.classifyTeraApi({ responseText: '{"errno":140}' }), false, '링크 만료');
check(context.classifyTeraApi({ responseText: '{"errno":0,"shareinfo":{"pwd":0}}' }), true, '링크 정상');
check(context.classifyTeraApi({ responseText: '{"errno":0,"shareinfo":{"pwd":1}}' }), true, '정상 (비번 필요)');
check(context.classifyTeraApi({ responseText: '{"errno":0,"list":[{"name":"a"}]}' }), true, '링크 정상');
assert.equal(context.classifyTeraApi({ responseText: 'not json' }).alive, null);
assert.equal(context.classifyTeraApi({ responseText: '{"errno":400210,"errmsg":"need verify_v2"}' }).alive, null);

// TeraBox share id parsing: /s/1<id> and sharing/link?surl=<id>
assert.equal(context.teraShareId('https://www.terabox.com/s/1abcXYZ'), 'abcXYZ');
assert.equal(context.teraShareId('https://www.terabox.com/korean/sharing/link?surl=abcXYZ'), 'abcXYZ');
assert.equal(context.teraShareId('https://www.1024tera.com/sharing/link?surl=abcXYZ'), 'abcXYZ');
assert.equal(context.teraShareId('https://www.terabox.app/s/1abcXYZ'), 'abcXYZ');
assert.equal(context.teraShareId('https://example.com/s/1abc'), null);
assert.equal(context.teraApiBase('https://www.terabox.com/korean/sharing/link?surl=abc'), 'https://www.terabox.com/');

// 3. 소스코드 내 GM_openInTab 미존재 확인 (자동 탭 열림 방지 보장)
assert.doesNotMatch(source, /GM_openInTab/);
assert.doesNotMatch(source, /kone_plus_probe/);

console.log('Direct HTTP non-API checks passed: direct URL GET, exact classification across all hosts, no automatic tabs');

// ==UserScript==
// @name         Kone Plus
// @namespace    https://github.com/ProofPage/Kone-Plus
// @version      3.3.1
// @description  Base64 decoder for kone.gg and password auto-fill for file hosts (kio, mega, terabox, pikpak, gofile, transfer, linkenc, etc.)
// @author       Page
// @homepageURL  https://github.com/ProofPage/Kone-Plus
// @supportURL   https://github.com/ProofPage/Kone-Plus/issues
// @updateURL    https://raw.githubusercontent.com/ProofPage/Kone-Plus/main/Kone_Plus.user.js
// @downloadURL  https://raw.githubusercontent.com/ProofPage/Kone-Plus/main/Kone_Plus.user.js
// @match        *://kone.gg/*
// @match        *://*.kone.gg/*
// @match        *://kio.ac/*
// @match        *://kiosk.ac/*
// @match        *://mega.nz/*
// @match        *://transfer.it/*
// @match        *://gofile.io/*
// @match        *://workupload.com/*
// @match        *://uploadnow.io/*
// @match        *://www.uploadnow.io/*
// @match        *://mypikpak.com/*
// @match        *://www.mypikpak.com/*
// @match        *://jstrieb.github.io/*
// @match        *://linkenc.net/*
// @match        *://*.linkenc.net/*
// @match        *://pteo.paranoiaworks.mobi/*
// @match        *://terabox.com/*
// @match        *://*.terabox.com/*
// @match        *://1024tera.com/*
// @match        *://*.1024tera.com/*
// @match        *://4funbox.com/*
// @match        *://*.4funbox.com/*
// @match        *://terabox.app/*
// @match        *://*.terabox.app/*
// @match        *://docs.google.com/*
// @match        *://drive.google.com/*
// @run-at       document-start
// @grant        GM_registerMenuCommand
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      *
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  const host = location.hostname.replace(/^www\./, '');
  const IS_KONE = host === 'kone.gg';

  function domReady(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn, { once: true });
  }

  domReady(function () {
    const DONE_ATTR = 'data-b64d';
    const MIN_B64 = 8;

    const PW_SITES = {
      'uploadnow.io': {
        inputSel: 'input.input_floating[type="password"], input.input_floating',
        btnSel: 'button[class*="buttons_lg__"]',
        errorPat: [/incorrect|invalid password|wrong password/i],
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
      'kio.ac': {
        inputSel: '[role="dialog"] input[data-slot="input"], [role="dialog"] input[type="password"], [role="dialog"] input[placeholder*="비밀번호"], [role="dialog"] input[placeholder*="password" i], .overflow-auto.max-w-full.grow.p-1 input:nth-of-type(1)',
        btnSel: '[role="dialog"] button[data-submit], button[data-submit], .flex.flex-col-reverse button:nth-of-type(1)',
        errorPat: [/비밀번호가 일치하지 않/, /incorrect password/i, /invalid password/i, /パスワードが違います/, /密码错误|密碼錯誤/],
        mode: 'kio',
      },
      'kiosk.ac': {
        inputSel: '[role="dialog"] input[data-slot="input"], [role="dialog"] input[type="password"], .input.shadow-xl.flex-grow, .overflow-auto.max-w-full.grow.p-1 input:nth-of-type(1)',
        btnSel: '[role="dialog"] button[data-submit], button[data-submit], .btn.btn-ghost.w-full.mt-2.rounded-md, .flex.flex-col-reverse button:nth-of-type(1)',
        errorPat: [/비밀번호가 일치하지 않/, /incorrect/i, /invalid password/i, /パスワードが違います/, /密码错误|密碼錯誤/],
        mode: 'kio',
      },
      'mega.nz': {
        inputSel: 'input[name="decrypt-link"], #password-decrypt-input, .decrypt-link-input input, input.mega-input.decrypt-link',
        btnSel: 'button.decrypt-button, .mega-component.decrypt-button, button.mega-button.decrypt-link-button, .decrypt-button',
        errorPat: [/invalid password/i, /incorrect/i, /wrong password/i, /암호가 틀렸/, /잘못된 암호/],
        mode: 'generic', triggerDelay: 2500, btnDelay: 500,
      },
      'transfer.it': {
        inputSel: 'input[name="msg-dialog-input"]',
        btnSel: 'button.it-button.xl-size.js-positive-btn',
        errorPat: [/incorrect password/i, /wrong password/i, /invalid/i, /비밀번호가 잘못|잘못된 비밀번호/],
        mode: 'transfer', triggerDelay: 1500,
      },
      'gofile.io': {
        inputSel: 'form[data-fm="password"] input, input[name="password"], input[type="password"], #filesErrorPasswordInput',
        btnSel: 'form[data-fm="password"] button[type="submit"], form[data-fm="password"] button, #filesErrorPasswordButton',
        errorPat: [/incorrect password/i, /wrong/i, /invalid/i],
        mode: 'gofile', triggerDelay: 800, btnDelay: 300,
      },
      'workupload.com': {
        inputSel: '#passwordprotected_file_password',
        btnSel: '#passwordprotected_file_submit',
        mode: 'formpost', triggerDelay: 1000,
      },
      'mypikpak.com': {
        inputSel: '.need-passcode .passcode-input input.el-input__inner, .need-passcode input.el-input__inner, .el-input__inner[placeholder*="비밀번호"], .el-input__inner[placeholder*="password" i], input.el-input__inner[type="password"]',
        btnSel: '.need-passcode .pp-primary-button, .pp-primary-button, .el-button--primary.pp-primary-button',
        scopeSel: '.need-passcode',
        errorSel: '.message',
        errorPat: [/incorrect/i, /wrong/i, /invalid/i, /잘못된 비밀번호/, /일치하지 않/, /틀렸/, /パスワードが正しくない/, /密码错误|密碼錯誤/, /incorrecta/i, /incorreta/i, /salah/i, /Неверный пароль|Невірний пароль/i],
        waitEnabledBtn: true,
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
      'jstrieb.github.io': {
        inputSel: '#password',
        btnSel: '#unlockbutton',
        errorSel: '.error.red-border, .error',
        retryText: /try again|다시\s*시도/i,
        mode: 'linklock', triggerDelay: 800,
      },
      'pteo.paranoiaworks.mobi': {
        inputSel: 'input[name="password"]',
        btnSel: 'input[type="button"][value="Decrypt Link"], input.btnLight[onclick*="doDecryption"]',
        mode: 'linkenc', triggerDelay: 800,
      },
      'terabox.com': {
        inputSel: 'input[placeholder*="비밀번호"], input[placeholder*="password" i], input[type="password"], .share-pwd input, .input-password input',
        btnSel: 'button[class*="confirm"], button[class*="submit"], button[class*="verify"], .btn-confirm',
        errorPat: [/incorrect password/i, /wrong password/i, /invalid password/i, /비밀번호가 틀렸/, /비밀번호가 일치하지/, /패스코드/, /올바르지/],
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
      '1024tera.com': {
        inputSel: 'input[placeholder*="비밀번호"], input[placeholder*="password" i], input[type="password"], .share-pwd input, .input-password input',
        btnSel: 'button[class*="confirm"], button[class*="submit"], button[class*="verify"], .btn-confirm',
        errorPat: [/incorrect password/i, /wrong password/i, /invalid password/i, /비밀번호가 틀렸/, /비밀번호가 일치하지/, /패스코드/, /올바르지/],
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
      '4funbox.com': {
        inputSel: 'input[placeholder*="비밀번호"], input[placeholder*="password" i], input[type="password"], .share-pwd input, .input-password input',
        btnSel: 'button[class*="confirm"], button[class*="submit"], button[class*="verify"], .btn-confirm',
        errorPat: [/incorrect password/i, /wrong password/i, /invalid password/i, /비밀번호가 틀렸/, /비밀번호가 일치하지/, /패스코드/, /올바르지/],
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
      'terabox.app': {
        inputSel: 'input[placeholder*="비밀번호"], input[placeholder*="password" i], input[type="password"], .share-pwd input, .input-password input',
        btnSel: 'button[class*="confirm"], button[class*="submit"], button[class*="verify"], .btn-confirm',
        errorPat: [/incorrect password/i, /wrong password/i, /invalid password/i, /비밀번호가 틀렸/, /비밀번호가 일치하지/, /패스코드/, /올바르지/],
        mode: 'generic', triggerDelay: 1500, btnDelay: 500,
      },
    };

    function inspectSharePage() {
      const text = document.body?.innerText || '';
      const expired = {
        'uploadnow.io': /This link is expired or invalid\./i,
        'kio.ac': /컬렉션을 찾을 수 없음|만료되었습니다|존재하지 않는 컬렉션/,
        'kiosk.ac': /컬렉션을 찾을 수 없음|만료되었습니다|존재하지 않는 컬렉션/,
        'mypikpak.com': /공유가 만료되었습니다|공유 파일을 찾을 수 없습니다|share (?:has )?expired|shared file cannot be found/i,
        'gofile.io': /this content does not exist/i,
        'transfer.it': /이런, 이 전송을 찾을 수 없습니다/,
        'docs.google.com': /Sorry, the file you have requested does not exist|요청하신 파일이 존재하지 않습니다/i,
        'drive.google.com': /Sorry, the file you have requested does not exist|요청하신 파일이 존재하지 않습니다/i,
        'mega.nz': /File cannot be accessed|Folder cannot be accessed|Invalid URL|was deleted or disabled by the (?:file|folder) owner/i,
        'terabox.com': /해당 콘텐츠는 삭제되었습니다|콘텐츠를 찾을 수 없습니다|share (?:has )?(?:expired|been deleted)|content (?:has been|was) deleted|we can’t find the page you’re looking for|cannot find the page/i,
        '1024tera.com': /해당 콘텐츠는 삭제되었습니다|콘텐츠를 찾을 수 없습니다|share (?:has )?(?:expired|been deleted)|content (?:has been|was) deleted|we can’t find the page you’re looking for|cannot find the page/i,
        '4funbox.com': /해당 콘텐츠는 삭제되었습니다|콘텐츠를 찾을 수 없습니다|share (?:has )?(?:expired|been deleted)|content (?:has been|was) deleted|we can’t find the page you’re looking for|cannot find the page/i,
        'terabox.app': /해당 콘텐츠는 삭제되었습니다|콘텐츠를 찾을 수 없습니다|share (?:has )?(?:expired|been deleted)|content (?:has been|was) deleted|we can’t find the page you’re looking for|cannot find the page/i,
      };
      if (expired[host]?.test(text)) return { alive: false, msg: '링크 만료 또는 삭제' };
      if (isTeraHost(host) && /\/error\/404\.html/i.test(location.pathname)) return { alive: false, msg: '링크 만료 또는 삭제' };
      if (/checking your browser|verify you are human|just a moment/i.test(text)) return null;
      if (host === 'docs.google.com' && document.querySelector('.kix-appview-editor')?.getClientRects().length) {
        return { alive: true, msg: '문서 열림' };
      }
      if (host === 'mega.nz' && /^\/file\/[^/]+/.test(location.pathname) &&
          [...document.querySelectorAll('.filename')].some(el => el.getClientRects().length && el.textContent.trim())) {
        return { alive: true, msg: '공유 파일 확인됨' };
      }
      if (isTeraHost(host) && /\/sharing\/link/i.test(location.href) &&
          /\b저장\b|저장하기|다운로드|download|share_info|shareInfo/i.test(text) &&
          !/해당 콘텐츠는 삭제되었습니다|콘텐츠를 찾을 수 없습니다/i.test(text) &&
          (document.querySelector('[class*="file-list"], [class*="fileList"], [class*="share-list"], [class*="shareList"], .list-item') || /"list"\s*:\s*\[/.test(document.body?.innerHTML || ''))) {
        return { alive: true, msg: '공유 파일 목록 확인됨' };
      }
      if (host === 'workupload.com' && /^\/file\/[^/]+/.test(location.pathname) &&
          [...document.querySelectorAll('a[href]')].some(el => {
            const target = new URL(el.href, location.href);
            return el.getClientRects().length && target.origin === location.origin &&
              target.pathname === '/start/' + location.pathname.split('/')[2];
          })) {
        return { alive: true, msg: '다운로드 링크 확인됨' };
      }
      if ((host === 'docs.google.com' || host === 'drive.google.com') &&
          /You need access|액세스 권한이 필요/.test(text)) {
        return { alive: null, msg: '접근 권한 필요' };
      }
      if (host === 'uploadnow.io' && /This folder is password protected/i.test(text)) {
        return { alive: true, msg: '정상 (비밀번호 필요)' };
      }
      if (host === 'uploadnow.io' && /Shared folder/.test(text) && /\d+ folders?, \d+ files?/.test(text)) {
        return { alive: true, msg: '공유 폴더 확인됨' };
      }
      if (host === 'gofile.io' && /^\/d\/[^/]+/.test(location.pathname) && /\b\d+ items\b/.test(text) && /\bDownload\b/.test(text)) {
        return { alive: true, msg: '공유 파일 목록 확인됨' };
      }
      if ((host === 'kio.ac' || host === 'kiosk.ac') &&
          [...document.querySelectorAll('button')].some(el => el.getClientRects().length && el.textContent.trim() === '컬렉션 다운로드')) {
        return { alive: true, msg: '공유 컬렉션 확인됨' };
      }
      const cfg = PW_SITES[host];
      if (cfg && !/\/(?:signin|login|register)(?:\/|$)/i.test(location.pathname)) {
        const input = [...document.querySelectorAll(cfg.inputSel)].find(el => el.getClientRects().length);
        if (input) return { alive: true, msg: host === 'jstrieb.github.io' ? '암호화 링크 (비밀번호 필요)' : '정상 (비밀번호 필요)' };
      }
      if ([...document.querySelectorAll('a[download]')].some(el => el.getClientRects().length)) {
        return { alive: true, msg: '다운로드 링크 확인됨' };
      }
      return null;
    }

    /* ================================================================
       비밀번호 저장소
    ================================================================ */
    function getPwList() {
      try {
        const r = GM_getValue('pwList', null);
        const p = r ? JSON.parse(r) : [];
        return Array.isArray(p) ? p : [];
      } catch (e) { return []; }
    }
    function savePwList(arr) { GM_setValue('pwList', JSON.stringify((arr || []).filter(Boolean))); }

    function getChannelCode() {
      try { const m = location.pathname.match(/^\/s\/([^/?#]+)/); return m ? m[1] : null; }
      catch (e) { return null; }
    }
    function isTeraHost(h) {
      return /^(?:www\.)?(?:terabox\.com|1024tera\.com|4funbox\.com|terabox\.app)$/i.test(h || '');
    }
    function _kchKey(u) {
      try {
        const x = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u);
        const xh = x.hostname.replace(/^www\./, '');
        if (xh === 'linkenc.net' || (xh === 'pteo.paranoiaworks.mobi' && /^\/d(?:\/|$)/.test(x.pathname))) {
          const hash = x.hash.replace(/-/g, '');
          if (hash) return 'https://linkenc.net/' + hash;
        }
        if (xh === 'uploadnow.io') {
          const id = x.pathname.match(/^\/f\/([^/]+)/)?.[1] ||
            (/^\/(?:[a-z]{2}\/)?share\/?$/.test(x.pathname) ? x.searchParams.get('utm_source') : null);
          if (id) return 'https://uploadnow.io/f/' + id;
        }
        if (xh === 'mypikpak.com') {
          const id = x.pathname.match(/^\/s\/([^/]+)/)?.[1];
          if (id) return 'https://mypikpak.com/s/' + id;
        }
        if (isTeraHost(xh)) {
          // Terabox aliases: /s/1<id> and /sharing/link?surl=<id> are the same share.
          const m = x.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?s\/1([A-Za-z0-9_-]+)/i);
          let surl = m ? m[1] : null;
          if (!surl && /\/sharing\/link/i.test(x.pathname)) {
            const raw = x.searchParams.get('surl') || '';
            surl = raw ? raw.replace(/^1(?=[A-Za-z0-9_-]{6,}$)/, '') : null;
          }
          if (surl) return 'https://terabox.com/sharing/link?surl=' + surl;
        }
        if (xh === 'mega.nz') {
          // Legacy #!<id>!<key> and #F!#<key> links map onto current /file and /folder forms.
          if (/^#(?:!|F!|P!)/.test(x.hash)) {
            const legacy = x.hash.slice(1);
            const isFolder = legacy.startsWith('F!');
            const isProtected = legacy.startsWith('P!');
            const body = legacy.slice(isFolder || isProtected ? 2 : 1);
            const id = body.split('!')[0];
            if (id) {
              const base = 'https://mega.nz/' + (isFolder ? 'folder' : 'file') + '/' + id;
              return isProtected ? base + '#P!' + body.slice(id.length + 1) : base;
            }
          }
          return 'https://mega.nz' + x.pathname + x.hash;
        }
        if (xh === 'jstrieb.github.io') {
          return 'https://' + xh + x.pathname + x.hash;
        }
        return x.origin + x.pathname;
      }
      catch (e) { return String(u).split(/[?#]/)[0]; }
    }
    function getChannelUrlMap() {
      try {
        const r = GM_getValue('channelUrlMap', null);
        const m = r ? JSON.parse(r) : {};
        return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
      } catch (e) { return {}; }
    }
    function setChannelForUrl(url, ch) {
      if (!ch || !url) return;
      const m = getChannelUrlMap();
      const now = Date.now();
      m[_kchKey(url)] = { ch, ts: now };
      try { GM_setValue('lastChannel', JSON.stringify({ ch, ts: now })); } catch (e) {}
      const keys = Object.keys(m);
      if (keys.length > 300) keys.sort((a,b)=>(m[a].ts||0)-(m[b].ts||0)).slice(0, keys.length - 300).forEach(k => delete m[k]);
      try { GM_setValue('channelUrlMap', JSON.stringify(m)); } catch (e) {}
    }
    function getChannelForCurrentSite() {
      const m = getChannelUrlMap();
      const k = _kchKey(location.href);
      if (m[k]?.ch) return m[k].ch;
      const trimmed = k.replace(/\/+$/, '');
      if (m[trimmed]?.ch) return m[trimmed].ch;
      if (host === 'kio.ac' || host === 'kiosk.ac') {
        const alt = trimmed.replace(/^https:\/\/(kio|kiosk)\.ac/, (_, h) => `https://${h === 'kio' ? 'kiosk' : 'kio'}.ac`);
        if (m[alt]?.ch) return m[alt].ch;
      }
      return null;
    }
    function getChannelPwMap() {
      try {
        const r = GM_getValue('channelPw', null);
        const m = r ? JSON.parse(r) : {};
        return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
      } catch (e) { return {}; }
    }
    function saveChannelPwMap(m) { try { GM_setValue('channelPw', JSON.stringify(m)); } catch (e) {} }

    function getChannelPwList(chMap, ch) {
      if (!ch || !chMap) return [];
      const norm = String(ch).replace(/^#+\s*/, '').trim().toLowerCase();
      const out = [];
      for (const [k, list] of Object.entries(chMap)) {
        if (k === ch || String(k).replace(/^#+\s*/, '').trim().toLowerCase() === norm) {
          if (Array.isArray(list)) out.push(...list);
        }
      }
      return out;
    }

    function getEffectivePwList() {
      const out = [];
      const chMap = getChannelPwMap();
      const ch = getChannelForCurrentSite();
      if (ch) {
        out.push(...getChannelPwList(chMap, ch));
      } else {
        try {
          const lastRaw = GM_getValue('lastChannel', null);
          const last = lastRaw ? JSON.parse(lastRaw) : null;
          if (last?.ch && (!last.ts || Date.now() - last.ts < 86400000)) {
            out.push(...getChannelPwList(chMap, last.ch));
          }
        } catch (e) {}
      }
      const g = getPwList(); if (Array.isArray(g)) out.push(...g);
      return [...new Set(out.filter(Boolean))];
    }

    /* ================================================================
       비밀번호 관리 UI (모달)
    ================================================================ */
    function openPwManager() {
      if (document.getElementById('b64d-pw-manager')) return;

      function closePm() {
        document.getElementById('b64d-pw-manager')?.remove();
        document.getElementById('b64d-pw-backdrop')?.remove();
        document.removeEventListener('keydown', onEsc);
      }

      function onEsc(e) {
        if (e.key === 'Escape') closePm();
      }
      document.addEventListener('keydown', onEsc);

      function renderList(listEl) {
        listEl.innerHTML = '';
        const pws = getPwList() || [];
        if (!pws.length) {
          listEl.innerHTML = '<div class="b64dpm-empty">(등록된 비번 없음)</div>';
          return;
        }
        pws.forEach((pw, i) => {
          const item = document.createElement('div');
          item.className = 'b64dpm-item';
          item.innerHTML = `<span class="b64dpm-num">${i + 1}</span><span class="b64dpm-pw">${esc(pw)}</span><button class="b64dpm-del" title="삭제">✕</button>`;
          item.querySelector('.b64dpm-del').addEventListener('click', () => {
            savePwList((getPwList() || []).filter((_, j) => j !== i));
            renderList(listEl);
          });
          listEl.appendChild(item);
        });
      }

      const panel = document.createElement('div');
      panel.id = 'b64d-pw-manager';
      panel.dataset.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
      panel.innerHTML = `
        <div class="b64ds-header"><span>🔑 비밀번호 관리</span><button class="b64ds-close">✕</button></div>
        <div class="b64dpm-body">
          <div class="b64dpm-tabs">
            <button class="b64dpm-tab on" id="b64-tab-g">기본 비번</button>
            <button class="b64dpm-tab" id="b64-tab-c">채널별 비번</button>
          </div>
          <div class="b64dpm-pane" id="b64-pane-g">
            <div class="b64dpm-note">공통으로 자동 시도할 비밀번호 목록입니다.</div>
            <div class="b64dpm-list" id="b64-g-list"></div>
            <div class="b64dpm-input-row">
              <input class="b64dpm-input" id="b64-g-in" type="text" placeholder="추가할 비번 (쉼표 구분)" autocomplete="off">
              <button class="b64dpm-add" id="b64-g-add">추가</button>
            </div>
            <button class="b64dpm-clear" id="b64-g-clr">전체 삭제</button>
          </div>
          <div class="b64dpm-pane b64dpm-hide" id="b64-pane-c">
            <div class="b64dpm-note">해당 채널에서 기본 비번보다 먼저 시도됩니다.</div>
            <div class="b64dpm-chpills" id="b64-c-pills"></div>
            <div class="b64dpm-chcontent" id="b64-c-detail"></div>
          </div>
        </div>
      `;

      panel.querySelector('.b64ds-close').addEventListener('click', closePm);
      panel.addEventListener('click', e => e.stopPropagation());

      const gList = panel.querySelector('#b64-g-list');
      const gIn = panel.querySelector('#b64-g-in');
      const gAdd = panel.querySelector('#b64-g-add');
      const gClr = panel.querySelector('#b64-g-clr');

      const doAddG = () => {
        const val = gIn.value.trim(); if (!val) return;
        const cur = getPwList() || [];
        savePwList([...new Set([...cur, ...val.split(',').map(s=>s.trim()).filter(Boolean)])]);
        gIn.value = ''; renderList(gList);
      };
      gAdd.addEventListener('click', doAddG);
      gIn.addEventListener('keydown', e => { if (e.key === 'Enter') doAddG(); });
      gClr.addEventListener('click', () => {
        if (confirm('전체 비밀번호를 삭제하시겠습니까?')) { savePwList([]); renderList(gList); }
      });

      const tabG = panel.querySelector('#b64-tab-g');
      const tabC = panel.querySelector('#b64-tab-c');
      const paneG = panel.querySelector('#b64-pane-g');
      const paneC = panel.querySelector('#b64-pane-c');
      let selCh = null;

      function renderChannel() {
        const pills = panel.querySelector('#b64-c-pills');
        const detail = panel.querySelector('#b64-c-detail');
        const map = getChannelPwMap();
        const chans = Object.keys(map).filter(ch => (map[ch] || []).length);
        if (selCh !== '__new__' && !chans.includes(selCh)) selCh = chans[0] || '__new__';

        pills.innerHTML = '';
        const addB = document.createElement('button');
        addB.className = 'b64dpm-chitem' + (selCh === '__new__' ? ' on' : '');
        addB.textContent = '＋ 새 채널';
        addB.addEventListener('click', () => { selCh = '__new__'; renderChannel(); });
        pills.appendChild(addB);

        chans.forEach(ch => {
          const btn = document.createElement('button');
          btn.className = 'b64dpm-chitem' + (ch === selCh ? ' on' : '');
          btn.textContent = '# ' + ch;
          btn.addEventListener('click', () => { selCh = ch; renderChannel(); });
          pills.appendChild(btn);
        });

        detail.innerHTML = '';
        if (selCh === '__new__') {
          detail.innerHTML = `
            <div class="b64dpm-chtitle">새 채널 등록</div>
            <div class="b64dpm-input-row"><input class="b64dpm-input" id="b64-cn-code" type="text" placeholder="채널 코드 (비우면 현재: ${esc(getChannelCode()||'')})"></div>
            <div class="b64dpm-input-row"><input class="b64dpm-input" id="b64-cn-pw" type="text" placeholder="비번 (쉼표 구분)"><button class="b64dpm-add" id="b64-cn-btn">등록</button></div>
          `;
          const doAddCn = () => {
            const codeIn = detail.querySelector('#b64-cn-code');
            const pwIn = detail.querySelector('#b64-cn-pw');
            const ch = (codeIn ? codeIn.value.trim() : '') || getChannelCode();
            const pws = (pwIn ? pwIn.value : '').split(',').map(s=>s.trim()).filter(Boolean);
            if (!ch) { alert('채널 코드를 입력해주세요.'); return; }
            if (!pws.length) { alert('비밀번호를 입력해주세요.'); return; }
            const m = getChannelPwMap();
            m[ch] = [...new Set([...(m[ch]||[]), ...pws])];
            saveChannelPwMap(m);
            if (pwIn) pwIn.value = '';
            selCh = ch;
            renderChannel();
          };
          detail.querySelector('#b64-cn-btn').addEventListener('click', doAddCn);
          detail.querySelector('#b64-cn-pw').addEventListener('keydown', e => { if (e.key === 'Enter') doAddCn(); });
          detail.querySelector('#b64-cn-code').addEventListener('keydown', e => { if (e.key === 'Enter') detail.querySelector('#b64-cn-pw').focus(); });
        } else if (selCh) {
          detail.innerHTML = `
            <div class="b64dpm-chtitle-row">
              <span class="b64dpm-chtitle"># ${esc(selCh)}</span>
              <button class="b64dpm-del-ch" id="b64-c-delall" title="이 채널 비번 전체 삭제">채널 삭제</button>
            </div>
            <div class="b64dpm-list" id="b64-c-items"></div>
            <div class="b64dpm-input-row"><input class="b64dpm-input" id="b64-c-in" type="text" placeholder="비번 추가"><button class="b64dpm-add" id="b64-c-add">추가</button></div>
          `;
          const cItems = detail.querySelector('#b64-c-items');
          (map[selCh]||[]).forEach((pw, i) => {
            const row = document.createElement('div');
            row.className = 'b64dpm-item';
            row.innerHTML = `<span class="b64dpm-pw">${esc(pw)}</span><button class="b64dpm-del" title="삭제">✕</button>`;
            row.querySelector('.b64dpm-del').addEventListener('click', () => {
              const m = getChannelPwMap(); m[selCh] = (m[selCh]||[]).filter((_, j) => j !== i);
              if (!m[selCh].length) delete m[selCh]; saveChannelPwMap(m); renderChannel();
            });
            cItems.appendChild(row);
          });
          const doAddC = () => {
            const inEl = detail.querySelector('#b64-c-in');
            const pws = (inEl ? inEl.value : '').split(',').map(s=>s.trim()).filter(Boolean);
            if (!pws.length) return;
            const m = getChannelPwMap();
            m[selCh] = [...new Set([...(m[selCh]||[]), ...pws])];
            saveChannelPwMap(m);
            if (inEl) inEl.value = '';
            renderChannel();
          };
          detail.querySelector('#b64-c-add').addEventListener('click', doAddC);
          detail.querySelector('#b64-c-in').addEventListener('keydown', e => { if (e.key === 'Enter') doAddC(); });
          detail.querySelector('#b64-c-delall').addEventListener('click', () => {
            if (confirm(`'# ${selCh}' 채널의 저장된 비번을 모두 삭제하시겠습니까?`)) {
              const m = getChannelPwMap(); delete m[selCh]; saveChannelPwMap(m);
              selCh = null; renderChannel();
            }
          });
        }
      }

      tabG.addEventListener('click', () => {
        tabG.classList.add('on'); tabC.classList.remove('on');
        paneG.classList.remove('b64dpm-hide'); paneC.classList.add('b64dpm-hide');
      });
      tabC.addEventListener('click', () => {
        tabC.classList.add('on'); tabG.classList.remove('on');
        paneC.classList.remove('b64dpm-hide'); paneG.classList.add('b64dpm-hide');
        renderChannel();
      });

      const bd = document.createElement('div');
      bd.id = 'b64d-pw-backdrop';
      bd.addEventListener('click', closePm);

      document.body.appendChild(bd);
      document.body.appendChild(panel);
      renderList(gList);
    }

    GM_registerMenuCommand('🔑 비밀번호 관리', openPwManager);

    /* ================================================================
       [돋보기] 와 [해] 사이에 정확히 버튼 삽입
    ================================================================ */
    function mountHeaderBtn() {
      if (!IS_KONE) return;

      const existing = document.getElementById('b64d-header-pw-btn');
      if (existing && document.body.contains(existing)) return;

      const themeBtn = document.querySelector('button[aria-label="Toggle theme"]') ||
                       document.querySelector('header .lucide-sun, header .lucide-moon')?.closest('button') ||
                       document.querySelector('.lucide-sun, .lucide-moon')?.closest('button');

      const targetEl = themeBtn || document.querySelector('header .flex.items-center:last-child') || document.querySelector('header nav');
      if (!targetEl || !targetEl.parentNode) return;

      const btn = existing || document.createElement('button');
      btn.id = 'b64d-header-pw-btn';
      btn.type = 'button';
      btn.setAttribute('data-slot', 'button');
      btn.setAttribute('aria-label', '비밀번호 관리');
      btn.title = '비밀번호 관리';
      btn.className = themeBtn ? (themeBtn.className || '').trim() : 'inline-flex items-center justify-center';

      btn.innerHTML = `<span data-slot="button-content"><span data-slot="button-hit-area" data-size="icon" aria-hidden="true"></span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="lucide-icon lucide lucide-key size-4.5" style="pointer-events:none;"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3"/><path d="m18.5 4.5 3 3"/></svg></span>`;

      btn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        openPwManager();
      };

      if (themeBtn) {
        themeBtn.insertAdjacentElement('beforebegin', btn);
      } else {
        targetEl.appendChild(btn);
      }
    }

    if (IS_KONE) {
      setInterval(mountHeaderBtn, 300);
    }

    /* ================================================================
       CSS 스타일
    ================================================================ */
    if (!document.getElementById('b64d-style')) {
      const s = document.createElement('style');
      s.id = 'b64d-style';
      s.textContent = `
.b64-link{display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 0;margin:4px 0;
  background:#f4f4f5;border:0.5px solid #d4d4d8;border-radius:8px;text-decoration:none;color:#18181b;
  font-size:13px;line-height:1.3;max-width:100%;box-sizing:border-box;overflow:hidden;
  transition:background .15s,border-color .15s;cursor:pointer;vertical-align:middle;-webkit-tap-highlight-color:transparent;}
#post-comment .b64-link{flex-basis:100%;max-width:520px;box-sizing:border-box;margin-top:4px;}
.b64-link .bl-icon{width:16px;height:16px;flex-shrink:0;opacity:.6;}
.b64-link .bl-text{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1;}
.b64-link .bl-title{font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.b64-link .bl-sub{font-size:11px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.b64-link .bl-arrow{flex-shrink:0;opacity:.5;font-size:12px;margin-left:2px;}
.b64-link.lk-checking .bl-arrow{animation:b64spin .8s linear infinite;display:inline-block;}
@keyframes b64spin{to{transform:rotate(360deg);}}

.b64-link.lk-alive{background:#f0fdf4;border-color:#86efac;color:#14532d;}
.b64-link.lk-dead{background:#fef2f2;border-color:#fca5a5;color:#7f1d1d;}

html.dark .b64-link{background:rgba(255,255,255,.08);border-color:rgba(209,213,219,.35);color:#e5e7eb;}
html.dark .b64-link.lk-alive{background:rgba(22,163,74,.14);border-color:rgba(74,222,128,.58);color:#86efac;}
html.dark .b64-link.lk-dead{background:rgba(220,38,38,.14);border-color:rgba(248,113,113,.58);color:#fca5a5;}

.bl-copy{align-self:stretch;display:flex;align-items:center;justify-content:center;
  padding:0 10px 0 12px;flex-shrink:0;cursor:pointer;opacity:.35;
  border-right:1px solid rgba(0,0,0,.1);transition:opacity .15s,background .15s,color .15s;
  min-width:36px;-webkit-tap-highlight-color:transparent;}
.bl-copy.bl-copy-ok{opacity:1 !important;color:#16a34a;}
html.dark .bl-copy{border-right-color:rgba(255,255,255,.12);}

#b64d-header-pw-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;
  width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;
  border-radius:9999px!important;border:none!important;background:transparent!important;color:inherit!important;
  cursor:pointer!important;padding:0!important;margin:0!important;flex-shrink:0!important;line-height:1!important;
  -webkit-tap-highlight-color:transparent;}
#b64d-header-pw-btn:hover,#b64d-header-pw-btn:active{background-color:rgba(127,127,127,.15)!important;}

#b64d-pw-manager{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
  width:440px;max-width:calc(100vw - 24px);max-height:85vh;border-radius:16px;
  background:#18181b;color:#fafafa;box-shadow:0 20px 50px rgba(0,0,0,.75);
  z-index:2147483642;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;
  display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;}
#b64d-pw-manager *,#b64d-pw-manager *::before,#b64d-pw-manager *::after{box-sizing:border-box;}
#b64d-pw-manager[data-theme="light"]{background:#ffffff;color:#18181b;}
#b64d-pw-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:2147483641;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);}
.b64ds-header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:rgba(127,127,127,.1);font-weight:700;font-size:15px;flex-shrink:0;}
.b64ds-close{background:none;border:none;color:inherit;opacity:.65;cursor:pointer;font-size:18px;line-height:1;padding:0;width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;transition:opacity .15s,background .15s;-webkit-tap-highlight-color:transparent;}
.b64ds-close:active{background:rgba(127,127,127,.2);}
.b64dpm-body{padding:14px 16px;display:flex;flex-direction:column;gap:8px;flex:1;min-height:0;overflow:hidden;}
.b64dpm-tabs{display:flex;gap:4px;background:rgba(127,127,127,.15);border-radius:999px;padding:3px;margin-bottom:4px;flex-shrink:0;}
.b64dpm-tab{flex:1;font-size:13px;font-weight:500;padding:8px 0;border-radius:999px;border:none;cursor:pointer;background:none;color:inherit;opacity:.6;transition:all .15s;text-align:center;-webkit-tap-highlight-color:transparent;}
.b64dpm-tab.on{background:rgba(127,127,127,.25);opacity:1;font-weight:700;}
.b64dpm-pane{display:flex;flex-direction:column;height:330px;max-height:calc(85vh - 130px);min-height:0;}
.b64dpm-hide{display:none!important;}
.b64dpm-note{font-size:11px;opacity:.65;margin-bottom:8px;line-height:1.4;flex-shrink:0;}
.b64dpm-list{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px 0;min-height:80px;-webkit-overflow-scrolling:touch;}
.b64dpm-empty{font-size:12px;opacity:.6;padding:28px 2px;text-align:center;}
.b64dpm-item{display:flex;align-items:center;padding:8px 10px;border-radius:8px;background:rgba(127,127,127,.1);min-width:0;}
.b64dpm-num{flex:0 0 20px;text-align:center;font-size:12px;opacity:.5;}
.b64dpm-pw{flex:1;min-width:0;margin-left:8px;font-family:monospace;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.b64dpm-del{background:none;border:none;color:#ef4444;cursor:pointer;font-size:16px;padding:4px 8px;flex-shrink:0;opacity:.8;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;transition:opacity .15s;-webkit-tap-highlight-color:transparent;}
.b64dpm-input-row{display:flex;gap:6px;margin-top:8px;flex-shrink:0;width:100%;min-width:0;box-sizing:border-box;}
.b64dpm-input{flex:1;min-width:0;padding:9px 12px;border-radius:8px;font-size:13px;border:1px solid rgba(127,127,127,.3);background:transparent;color:inherit;outline:none;box-sizing:border-box;transition:border-color .15s,box-shadow .15s;-webkit-appearance:none;}
.b64dpm-input:focus{border-color:#0284c7;box-shadow:0 0 0 2px rgba(2,132,199,.25);}
.b64dpm-add{flex-shrink:0;white-space:nowrap;padding:0 16px;height:38px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;border:none;background:#0284c7;color:#fff;display:inline-flex;align-items:center;justify-content:center;transition:background .15s;-webkit-tap-highlight-color:transparent;}
.b64dpm-add:active{background:#0369a1;}
.b64dpm-clear{padding:8px 12px;border-radius:8px;cursor:pointer;font-size:12px;border:1px solid #ef4444;background:transparent;color:#ef4444;margin-top:6px;text-align:center;flex-shrink:0;transition:background .15s;-webkit-tap-highlight-color:transparent;}
.b64dpm-clear:active{background:rgba(239,68,68,.15);}
.b64dpm-chpills{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px 2px;flex-shrink:0;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
.b64dpm-chpills::-webkit-scrollbar{display:none;}
.b64dpm-chitem{display:inline-flex;align-items:center;padding:7px 14px;border-radius:999px;border:none;background:rgba(127,127,127,.12);color:inherit;cursor:pointer;font-size:12px;white-space:nowrap;flex-shrink:0;transition:all .15s;-webkit-tap-highlight-color:transparent;}
.b64dpm-chitem.on{background:#0284c7;color:#fff;font-weight:600;}
.b64dpm-chcontent{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0;margin-top:4px;}
.b64dpm-chtitle-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;flex-shrink:0;}
.b64dpm-chtitle{font-size:13px;font-weight:700;margin-bottom:6px;}
.b64dpm-del-ch{background:none;border:1px solid rgba(239,68,68,.5);color:#ef4444;font-size:11px;border-radius:6px;padding:3px 8px;cursor:pointer;transition:background .15s;-webkit-tap-highlight-color:transparent;}

/* 데스크톱(PC) 호버 스타일 */
@media (hover: hover) and (pointer: fine) {
  .b64-link:hover{background:#e4e4e7;border-color:#a1a1aa;}
  html.dark .b64-link:hover{background:rgba(255,255,255,.13);border-color:rgba(209,213,219,.55);}
  .bl-copy:hover{opacity:.85;background:rgba(0,0,0,.07);}
  html.dark .bl-copy:hover{background:rgba(255,255,255,.09);}
  .b64ds-close:hover{opacity:1;background:rgba(127,127,127,.15);}
  .b64dpm-del:hover{opacity:1;background:rgba(239,68,68,.1);}
  .b64dpm-add:hover{background:#0369a1;}
  .b64dpm-clear:hover{background:rgba(239,68,68,.1);}
  .b64dpm-chitem:hover{background:rgba(127,127,127,.2);}
  .b64dpm-chitem.on:hover{background:#0284c7;}
  .b64dpm-del-ch:hover{background:rgba(239,68,68,.15);}
}

/* 모바일 & 좁은 화면 최적화 */
@media (max-width: 640px) {
  #b64d-pw-manager{width:min(420px, calc(100vw - 20px));max-height:88vh;border-radius:14px;}
  .b64dpm-body{padding:12px 14px;}
  .b64dpm-input{font-size:16px!important;} /* iOS/안드로이드 자동 줌 방지 */
  .b64dpm-add{height:42px;min-width:60px;font-size:14px;}
  .b64ds-close{width:36px;height:36px;font-size:20px;}
  .b64dpm-del{padding:6px 10px;font-size:16px;}
  .b64-link{padding:8px 12px 8px 0;font-size:13px;}
  .bl-copy{padding:0 12px 0 14px;min-width:44px;}
}
`;
      (document.head || document.documentElement).appendChild(s);
    }

    /* ================================================================
       Base64 디코딩 코어
    ================================================================ */
    const DEC_STRICT = new TextDecoder('utf-8', { fatal: true });
    const DEC_LENIENT = new TextDecoder('utf-8', { fatal: false });

    function looksLikeB64(str) {
      const norm = str.replace(/-/g, '+').replace(/_/g, '/');
      const unpadded = norm.replace(/=+$/, '');
      if (unpadded.length < MIN_B64 || unpadded.length % 4 === 1) return false;
      return /^[A-Za-z0-9+/]+$/.test(unpadded);
    }

    function isProbablyText(str) {
      if (!str || str.length === 0) return false;
      let bad = 0, repl = 0;
      for (const ch of str) {
        const c = ch.codePointAt(0);
        if (c < 0x09 || (c > 0x0d && c < 0x20) || c === 0x7f || (c >= 0x80 && c <= 0x9f)) bad++;
        if (c === 0xfffd) repl++;
      }
      if (repl > 0 || bad / str.length >= 0.08) return false;

      // Meaningful content: contains Korean, URL, supported host domain, or readable sentence
      const hasKorean = /[가-힣]/.test(str);
      const hasUrl = /(?:https?:\/\/|www\.)\S/i.test(str);
      const hasHost = /\b(kio\.ac|kiosk\.ac|mega\.nz|gofile\.io|mypikpak\.com|transfer\.it|workupload\.com|uploadnow\.io|jstrieb\.github\.io|linkenc\.net|terabox\.com|1024tera\.com|4funbox\.com|terabox\.app|docs\.google\.com|drive\.google\.com)\b/i.test(str);
      if (hasKorean || hasUrl || hasHost) return true;

      // If it's plain text, avoid single English words that happen to decode into weird ASCII
      return /^[A-Za-z0-9\s.,!?:;/@_#\-\+\(\)\[\]=]+$/.test(str) && (str.includes(' ') || str.length <= 30);
    }

    function b64DecodeCore(norm) {
      const unpadded = norm.replace(/=+$/, '');
      const rem = unpadded.length % 4;
      let s = unpadded;
      if (rem === 2) s += '==';
      else if (rem === 3) s += '=';
      const bytes = Uint8Array.from(atob(s), c => c.charCodeAt(0));
      try { return DEC_STRICT.decode(bytes); }
      catch (e) { return DEC_LENIENT.decode(bytes); }
    }

    function decodeB64Once(str) {
      const compact = str.replace(/\s+/g, '');
      if (!looksLikeB64(compact)) return null;
      try { return b64DecodeCore(compact.replace(/-/g, '+').replace(/_/g, '/')); }
      catch (e) { return null; }
    }

    function fullyDecode(str) {
      let cur = str, best = null;
      for (let i = 0; i < 8; i++) {
        const d = decodeB64Once(cur);
        if (!d) break;
        if (isProbablyText(d)) {
          best = d;
          if (/(?:https?:\/\/|www\.)\S/i.test(d) || /[가-힣]/.test(d)) break;
        } else if (!looksLikeB64(d.replace(/\s+/g, ''))) break;
        cur = d;
      }
      return best;
    }

    const B64_MATCH_RE = new RegExp(`[A-Za-z0-9+/\\-_]{${MIN_B64},}={0,2}`, 'g');
    const URL_RE = /((?:https?:\/\/|www\.)(?:(?!https?:\/\/)[^\s<>"'ᄀ-ᇿ　-㿿぀-ヿ㄰-㆏㐀-䶿一-鿿ꥠ-꥿가-퟿豈-﫿＀-￯])+)/gi;

    function findAllMatches(raw) {
      const hits = [];
      const toks = [];

      // A normal URL may legitimately contain a Base64-looking path or query
      // value. Never cut a token out of an already valid URL.
      const urlRanges = [];
      URL_RE.lastIndex = 0;
      let um;
      while ((um = URL_RE.exec(raw)) !== null) {
        urlRanges.push({ start: um.index, end: um.index + um[0].length });
      }

      B64_MATCH_RE.lastIndex = 0;
      let m;
      while ((m = B64_MATCH_RE.exec(raw)) !== null) {
        const start = m.index, end = start + m[0].length;
        if (urlRanges.some(r => start < r.end && end > r.start)) continue;
        toks.push({ index: start, end, text: m[0] });
      }

      let last = 0, i = 0;
      while (i < toks.length) {
        if (toks[i].index < last) { i++; continue; }
        let j = i;
        while (j + 1 < toks.length && !/=$/.test(toks[j].text) && /^\s+$/.test(raw.slice(toks[j].end, toks[j+1].index))) {
          j++;
        }
        let consumed = false;
        if (j > i) {
          const seg = raw.slice(toks[i].index, toks[j].end);
          const merged = fullyDecode(seg);
          if (merged) {
            const individual = toks.slice(i, j + 1).map(t => fullyDecode(t.text));
            const allDecoded = individual.every(Boolean);
            const completeUrl = s => /^(?:https?:\/\/|www\.)[^\s/]+(?:\.[^\s/]{1,})+(?:[/?#]\S*)?$/i.test(s);
            const anyCompleteIndividualUrl = individual.some(d => d && completeUrl(d));
            const mergedUrl = /(?:https?:\/\/|www\.)\S/i.test(merged);
            // Merge only when the whitespace is wrapping a single payload.
            // Independent complete tokens keep their separator and are decoded
            // one by one instead of being glued together.
            if (!allDecoded || (mergedUrl && !anyCompleteIndividualUrl)) {
              hits.push({ index: toks[i].index, length: toks[j].end - toks[i].index, decoded: merged });
              last = toks[j].end; i = j + 1; consumed = true;
            }
          }
        }
        if (!consumed) {
          const dec = fullyDecode(toks[i].text);
          if (dec) {
            hits.push({ index: toks[i].index, length: toks[i].text.length, decoded: dec });
            last = toks[i].end;
          }
          i++;
        }
      }
      return hits;
    }

    // Returns the decoded payload only when every non-whitespace character of
    // the supplied block texts belongs to one complete Base64 token.
    function getFullB64Merge(texts) {
      const combined = texts.map(t => String(t || '').trim()).filter(Boolean).join('\n');
      const stripped = combined.replace(/\s+/g, '');
      if (stripped.length < MIN_B64) return null;
      const isFullHit = (hits, src) => hits.length === 1 &&
        src.slice(hits[0].index, hits[0].index + hits[0].length).replace(/\s+/g, '') === stripped;
      let hits = findAllMatches(combined);
      let src = combined;
      if (!hits.length && stripped.length >= MIN_B64) {
        hits = findAllMatches(stripped);
        src = stripped;
      }
      if (!isFullHit(hits, src)) return null;
      return { src, hit: hits[0] };
    }

    /* ================================================================
       링크 생존 확인 및 카드 생성 (비-API 직접 HTTP GET 스크래핑 방식)
    ================================================================ */
    const _linkCheckCache = new Map();
    const _linkRequests = new Map();

    function megaTargetInfo(url) {
      try {
        const u = new URL(url);
        if (u.hostname.replace(/^www\./, '') !== 'mega.nz') return null;
        const p = u.pathname.match(/^\/(file|folder|embed)\/([A-Za-z0-9_-]+)/);
        if (p) return { id: p[2], folder: p[1] === 'folder', protected: /^#P!/i.test(u.hash) };
        const h = u.hash.match(/^#(?:F!|P!|!)([A-Za-z0-9_-]+)/);
        if (h) return { id: h[1], folder: /^#F!/i.test(u.hash), protected: /^#P!/i.test(u.hash) };
      } catch (e) {}
      return null;
    }

    function classifyMegaApi(url, response) {
      const text = response.responseText || '';
      let data;
      try { data = JSON.parse(text); } catch (e) { return { alive: null, msg: '확인 불가 (MEGA 응답)' }; }
      const item = Array.isArray(data) ? data[0] : data;
      if (item === -9) return { alive: false, msg: '링크 만료' };
      if (item === -15) return { alive: false, msg: '링크 만료' };
      if (item === -16) return { alive: null, msg: '확인 불가 (한도 초과)' };
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        if (Array.isArray(item.f) || Array.isArray(item.fs)) return { alive: true, msg: '링크 정상' };
        if (typeof item.g === 'string' || typeof item.at === 'string' || typeof item.s === 'number') {
          return url.includes('#P!') || megaTargetInfo(url)?.protected
            ? { alive: true, msg: '정상 (비번 필요)' }
            : { alive: true, msg: '링크 정상' };
        }
      }
      return { alive: null, msg: '확인 불가 (MEGA 응답)' };
    }

    function megaApiRequest(url) {
      const info = megaTargetInfo(url);
      if (!info) return null;
      const payload = info.folder
        ? [{ a: 'f', c: 1, r: 1, ssl: 0 }]
        : [{ a: 'g', p: info.id, ssl: 0 }];
      return {
        method: 'POST',
        url: 'https://g.api.mega.co.nz/cs?id=0&app=webclient',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        data: JSON.stringify(payload),
      };
    }

    function teraShareId(url) {
      try {
        const x = new URL(url);
        if (!isTeraHost(x.hostname.replace(/^www\./, ''))) return null;
        const m = x.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?s\/1([A-Za-z0-9_-]+)/i);
        if (m) return m[1];
        if (/\/sharing\/link/i.test(x.pathname)) {
          const raw = x.searchParams.get('surl') || '';
          return raw ? raw.replace(/^1(?=[A-Za-z0-9_-]{6,}$)/, '') : null;
        }
      } catch (e) {}
      return null;
    }

    function teraApiBase(url) {
      try {
        const x = new URL(url);
        // API endpoints live at the site root, independent of the /<lang>/ UI prefix.
        return x.protocol + '//' + x.host + '/';
      } catch (e) { return 'https://www.terabox.com/'; }
    }

    function classifyTeraApi(response) {
      const text = response.responseText || '';
      let data;
      try { data = JSON.parse(text); } catch (e) { return { alive: null, msg: '확인 불가 (TeraBox 응답)' }; }
      const errno = Number(data.errno);
      if (errno === 105 || errno === 140 || errno === -7 || errno === 113 || errno === 115 || errno === 2) {
        return { alive: false, msg: '링크 만료' };
      }
      if (errno === 0 || (data && data.list) || (data && data.shareinfo && data.errno === undefined)) {
        const info = data.shareinfo || data.shareInfo || data.data || data;
        if (info && (Number(info.pwd) === 1 || info.need_passcode || info.is_need_passcode || info.pwd === true)) {
          return { alive: true, msg: '정상 (비번 필요)' };
        }
        return { alive: true, msg: '링크 정상' };
      }
      if (errno === 400002 || errno === 400003 || errno === 400000) {
        return { alive: null, msg: '확인 불가 (접근 제한)' };
      }
      return { alive: null, msg: '확인 불가 (TeraBox 오류)' };
    }

    function classifyDirectResponse(hostname, url, response) {
      if ([404, 410].includes(response.status)) {
        return { alive: false, msg: '링크 만료' };
      }
      if (response.status < 200 || response.status >= 400) {
        return { alive: null, msg: `확인 불가 (HTTP ${response.status})` };
      }

      const text = response.responseText || '';
      if (/checking your browser|verify you are human|just a moment|are you a human|security check/i.test(text)) {
        return { alive: null, msg: '확인 불가 (보안 확인)' };
      }

      // KIO / Kiosk
      if (['kio.ac', 'kiosk.ac'].includes(hostname)) {
        if (/컬렉션을 찾을 수 없음|만료되었습니다|존재하지 않는 컬렉션|collection not found|malformed url/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        try {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          const script = doc.querySelector('script[data-sveltekit-fetched][data-url="https://api.kio.ac/v0/collection/get"]');
          if (script) {
            const result = JSON.parse(script.textContent);
            const bytes = Uint8Array.from(atob(result.body), c => c.charCodeAt(0));
            let offset = 0;
            const read = (depth = 0) => {
              if (depth > 8 || offset >= bytes.length) throw new Error('Invalid CBOR');
              const header = bytes[offset++], type = header >> 5, extra = header & 31;
              let size = extra;
              if (extra === 24) {
                if (offset >= bytes.length) throw new Error('Invalid CBOR length');
                size = bytes[offset++];
              } else if (extra >= 24) throw new Error('Unsupported CBOR length');
              if (type === 3) {
                if (offset + size > bytes.length) throw new Error('Invalid CBOR text');
                const val = new TextDecoder('utf-8', { fatal: true }).decode(bytes.slice(offset, offset + size));
                offset += size;
                return val;
              }
              if (type === 5 && size <= 32) {
                const val = Object.create(null);
                for (let i = 0; i < size; i++) {
                  const k = read(depth + 1);
                  if (typeof k !== 'string') throw new Error('Invalid CBOR key');
                  val[k] = read(depth + 1);
                }
                return val;
              }
              throw new Error('Unsupported CBOR type');
            };
            const body = read();
            if (offset === bytes.length && result.status === 418) {
              if (body.code === 'collection:protector_not_provided' && body.meta?.type === 'password') {
                return { alive: true, msg: '정상 (비번 필요)' };
              }
              if (/^collection:(?:not_found|invalid)/.test(String(body.code || ''))) {
                return { alive: false, msg: '링크 만료' };
              }
              return { alive: null, msg: '확인 불가 (KIO 오류)' };
            }
          }
        } catch (e) {}
        return { alive: true, msg: '링크 정상' };
      }

      // Gofile
      if (hostname === 'gofile.io') {
        if (/this content does not exist|not found|content deleted/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/gofile needs javascript to run|please enable javascript/i.test(text)) {
          return { alive: null, msg: '확인 불가 (동적 페이지)' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // UploadNow
      if (hostname === 'uploadnow.io') {
        if (/This link is expired or invalid/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/This folder is password protected/i.test(text)) {
          return { alive: true, msg: '정상 (비번 필요)' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // Transfer.it
      if (hostname === 'transfer.it') {
        if (/이런, 이 전송을 찾을 수 없습니다|transfer not found|expired/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/secureboot\.js/i.test(text) && /<title>\s*Transfer\.it\s*<\/title>/i.test(text)) {
          return { alive: null, msg: '확인 불가 (동적 페이지)' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // Workupload
      if (hostname === 'workupload.com') {
        if (/file not found|file has been deleted|파일을 찾을 수 없습니다/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/passwordprotected|비밀번호/i.test(text)) {
          return { alive: true, msg: '정상 (비번 필요)' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // Google Docs / Drive
      if (['docs.google.com', 'drive.google.com'].includes(hostname)) {
        if (/Sorry, the file you have requested does not exist|요청하신 파일이 존재하지 않습니다/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/You need access|액세스 권한이 필요/i.test(text)) {
          return { alive: null, msg: '접근 권한 필요' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // PikPak
      if (hostname === 'mypikpak.com') {
        if (/공유가 만료되었습니다|공유 파일을 찾을 수 없습니다|share (?:has )?expired|shared file cannot be found/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/need-passcode|비밀번호를 입력해주세요|Please enter the Password/i.test(text)) {
          return { alive: true, msg: '정상 (비번 필요)' };
        }
        return { alive: true, msg: '링크 정상' };
      }

      // Mega
      if (hostname === 'mega.nz') {
        // The MEGA HTML is only a JS app shell; real status comes from the
        // public API (see checkMegaLink).  Recognise the rendered error page
        // as an additional safety net.
        if (/File cannot be accessed|Folder cannot be accessed|cannot be accessed|Invalid URL|was deleted or disabled by the (?:file|folder) owner/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        return { alive: null, msg: '확인 불가 (동적 페이지)' };
      }

      // TeraBox / 1024tera / 4funbox / terabox.app
      if (isTeraHost(hostname)) {
        if (/해당 콘텐츠는 삭제되었습니다|이(?:나|미)슈어입니다|콘텐츠가 삭제되었습니다|콘텐츠를 찾을 수 없습니다|share (?:has )?(?:expired|been deleted)|content (?:has been|was) deleted|content not found|link has expired/i.test(text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/\/error\/404\.html|\b404\b[\s\S]{0,80}find the page|cannot find the page/i.test(url + ' ' + text)) {
          return { alive: false, msg: '링크 만료' };
        }
        if (/sharing\/link|share\/link/i.test(url) && /"shareInfo"\s*:\s*\{\s*\}/.test(text)) {
          return { alive: null, msg: '확인 불가 (동적 페이지)' };
        }
        if (/\/sharing\/link|\/s\/1/.test(url) && /passcode|비밀번호|password/i.test(text)) {
          return { alive: true, msg: '정상 (비번 필요)' };
        }
        return { alive: null, msg: '확인 불가 (동적 페이지)' };
      }

      return { alive: true, msg: '링크 정상' };
    }

    function setLinkState(el, alive, msg, checking = false) {
      el.classList.remove('lk-checking', 'lk-alive', 'lk-dead');
      el.setAttribute('aria-busy', String(checking));
      if (checking) el.classList.add('lk-checking');
      else if (alive === true) el.classList.add('lk-alive');
      else if (alive === false) el.classList.add('lk-dead');
      const sub = el.querySelector('.bl-sub');
      const arr = el.querySelector('.bl-arrow');
      if (sub) sub.textContent = msg;
      if (arr) arr.textContent = checking ? '⟳' : alive === true ? '✓' : alive === false ? '!' : '↗';
    }

    function checkLink(url, cardEl) {
      if (_linkCheckCache.has(url) && _linkCheckCache.get(url).expiresAt > Date.now()) {
        const { alive, msg } = _linkCheckCache.get(url);
        setLinkState(cardEl, alive, msg);
        return;
      }

      let h = '';
      try { h = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return; }

      if (h === 'jstrieb.github.io' && new URL(url).pathname.startsWith('/link-lock/') && new URL(url).hash) {
        setLinkState(cardEl, null, h + ' · 암호화 링크 (만료 미확인)');
        return;
      }
      if ((h === 'linkenc.net' || h === 'pteo.paranoiaworks.mobi') && new URL(url).hash) {
        setLinkState(cardEl, null, 'linkenc.net · 암호화 링크 (만료 미확인)');
        return;
      }

      if (_linkRequests.has(url)) {
        _linkRequests.get(url).add(cardEl);
        setLinkState(cardEl, null, h + ' · 확인 중', true);
        return;
      }
      _linkRequests.set(url, new Set([cardEl]));
      setLinkState(cardEl, null, h + ' · 확인 중', true);

      enqueueLinkCheck({ h, url, attempt: 0 });
    }

    const _linkQueue = [];
    const _hostInFlight = new Map();
    let _totalInFlight = 0;
    const MAX_TOTAL_CONCURRENT = 6;
    const MAX_HOST_CONCURRENT = 3;
    const MAX_LINK_RETRIES = 2;

    function pumpLinkQueue() {
      while (_totalInFlight < MAX_TOTAL_CONCURRENT && _linkQueue.length > 0) {
        const idx = _linkQueue.findIndex(job => (_hostInFlight.get(job.h) || 0) < MAX_HOST_CONCURRENT);
        if (idx === -1) break;
        const [job] = _linkQueue.splice(idx, 1);
        runLinkCheckJob(job);
      }
    }

    function enqueueLinkCheck(job) {
      if (_totalInFlight < MAX_TOTAL_CONCURRENT && (_hostInFlight.get(job.h) || 0) < MAX_HOST_CONCURRENT) {
        runLinkCheckJob(job);
      } else {
        _linkQueue.push(job);
      }
    }

    function runLinkCheckJob(job) {
      const { h, url } = job;
      _totalInFlight++;
      _hostInFlight.set(h, (_hostInFlight.get(h) || 0) + 1);
      let settled = false;

      const release = () => {
        if (settled) return false;
        settled = true;
        _totalInFlight = Math.max(0, _totalInFlight - 1);
        const cur = (_hostInFlight.get(h) || 1) - 1;
        if (cur <= 0) _hostInFlight.delete(h);
        else _hostInFlight.set(h, cur);
        return true;
      };

      const finish = info => {
        const cards = _linkRequests.get(url);
        if (!cards) { pumpLinkQueue(); return; }
        _linkRequests.delete(url);
        const result = { ...info, msg: h + ' · ' + info.msg, expiresAt: Date.now() + 60000 };
        if (info.alive !== null) _linkCheckCache.set(url, result);
        for (const card of cards) setLinkState(card, result.alive, result.msg);
        pumpLinkQueue();
      };

      const retryOrFinish = fallbackInfo => {
        if (!release()) return;
        if (job.attempt < MAX_LINK_RETRIES) {
          const nextJob = { h, url, attempt: job.attempt + 1 };
          const delay = 350 * nextJob.attempt;
          if (typeof setTimeout === 'function') {
            setTimeout(() => enqueueLinkCheck(nextJob), delay);
            pumpLinkQueue();
          } else {
            enqueueLinkCheck(nextJob);
          }
          return;
        }
        finish(fallbackInfo);
      };

      // MEGA: public status API instead of scraping the JS app shell.
      const megaReq = (h === 'mega.nz') ? megaApiRequest(url) : null;
      if (megaReq) {
        try {
          GM_xmlhttpRequest({
            method: megaReq.method,
            url: megaReq.url,
            data: megaReq.data,
            timeout: 10000,
            headers: megaReq.headers,
            onload: response => {
              const st = response ? response.status : 0;
              if ((st === 0 || st === 429 || st >= 500) && job.attempt < MAX_LINK_RETRIES) {
                retryOrFinish({ alive: null, msg: st ? `확인 불가 (HTTP ${st})` : '연결 실패' });
                return;
              }
              if (!release()) return;
              finish(classifyMegaApi(url, response));
            },
            onerror: () => retryOrFinish({ alive: null, msg: '연결 실패' }),
            ontimeout: () => retryOrFinish({ alive: null, msg: '응답 없음' }),
            onabort: () => { if (!release()) return; finish({ alive: null, msg: '조회 중단' }); },
          });
        } catch (e) {
          if (!release()) return;
          finish({ alive: null, msg: '확인 불가' });
        }
        return;
      }

      // TeraBox-family hosts: public shorturlinfo API.
      const teraId = teraShareId(url);
      if (teraId) {
        const base = teraApiBase(url);
        const apiUrl = base + 'api/shorturlinfo?shorturl=' + encodeURIComponent('1' + teraId) + '&root=1&web=1';
        try {
          GM_xmlhttpRequest({
            method: 'GET',
            url: apiUrl,
            timeout: 10000,
            headers: { 'Accept': 'application/json, text/plain, */*' },
            onload: response => {
              const st = response ? response.status : 0;
              if ((st === 0 || st === 429 || st >= 500) && job.attempt < MAX_LINK_RETRIES) {
                retryOrFinish({ alive: null, msg: st ? `확인 불가 (HTTP ${st})` : '연결 실패' });
                return;
              }
              if (!release()) return;
              finish(classifyTeraApi(response));
            },
            onerror: () => retryOrFinish({ alive: null, msg: '연결 실패' }),
            ontimeout: () => retryOrFinish({ alive: null, msg: '응답 없음' }),
            onabort: () => { if (!release()) return; finish({ alive: null, msg: '조회 중단' }); },
          });
        } catch (e) {
          if (!release()) return;
          finish({ alive: null, msg: '확인 불가' });
        }
        return;
      }

      try {
        GM_xmlhttpRequest({
          method: 'GET',
          url: url,
          timeout: 10000,
          headers: {
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          onload: response => {
            const st = response ? response.status : 0;
            if ((st === 0 || st === 429 || st >= 500) && job.attempt < MAX_LINK_RETRIES) {
              retryOrFinish({ alive: null, msg: st ? `확인 불가 (HTTP ${st})` : '연결 실패' });
              return;
            }
            if (!release()) return;
            finish(classifyDirectResponse(h, url, response));
          },
          onerror: () => retryOrFinish({ alive: null, msg: '연결 실패' }),
          ontimeout: () => retryOrFinish({ alive: null, msg: '응답 없음' }),
          onabort: () => { if (!release()) return; finish({ alive: null, msg: '조회 중단' }); },
        });
      } catch (e) {
        if (!release()) return;
        finish({ alive: null, msg: '확인 불가' });
      }
    }

    function makeLinkCard(rawUrl) {
      const trimmed = String(rawUrl || '').trim();
      const url = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
      let h = '';
      try { h = new URL(url).hostname; } catch (e) { h = trimmed; }

      if (/^(?:[^/]+\.)?kone\.gg$/i.test(h)) {
        const a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute(DONE_ATTR, ''); a.textContent = trimmed;
        a.style.cssText = 'color:inherit;text-decoration:underline;word-break:break-all;';
        return a;
      }

      const ch = getChannelCode();
      if (ch) setChannelForUrl(url, ch);

      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute(DONE_ATTR, '');
      a.className = 'b64-link';
      a.innerHTML = `
        <span class="bl-copy" title="링크 복사"><svg class="bl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span>
        <span class="bl-icon-wrap"><svg class="bl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></span>
        <span class="bl-text">
          <span class="bl-title">${esc(trimmed)}</span>
          <span class="bl-sub">${esc(h)} · 미확인</span>
        </span>
        <span class="bl-arrow">↗</span>
      `;

      checkLink(url, a);
      return a;
    }

    function esc(s) {
      return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    }

    document.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('.bl-copy');
      if (!btn) return;
      e.preventDefault(); e.stopPropagation();
      const card = btn.closest('a[href]');
      if (!card) return;
      const onOk = () => {
        btn.classList.add('bl-copy-ok');
        setTimeout(() => btn.classList.remove('bl-copy-ok'), 1500);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(card.href).then(onOk).catch(() => {});
      } else {
        const ta = document.createElement('textarea');
        ta.value = card.href; ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        onOk();
      }
    }, true);

    function buildNodes(text) {
      const b64Hits = findAllMatches(text);
      if (b64Hits.length) {
        const out = []; let pos = 0;
        for (const h of b64Hits) {
          if (h.index > pos) out.push(...buildNodes(text.slice(pos, h.index)));
          out.push(...buildNodes(h.decoded));
          pos = h.index + h.length;
        }
        if (pos < text.length) out.push(...buildNodes(text.slice(pos)));
        return out;
      }

      const matches = [];
      let m; URL_RE.lastIndex = 0;
      while ((m = URL_RE.exec(text)) !== null) {
        matches.push({ index: m.index, end: m.index + m[0].length, raw: m[0] });
      }

      const nodes = []; let last = 0;
      function appendText(t) {
        if (!t) return;
        const lines = t.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i]) nodes.push(document.createTextNode(lines[i]));
          if (i < lines.length - 1) nodes.push(document.createElement('br'));
        }
      }

      for (const mt of matches) {
        if (mt.index > last) appendText(text.slice(last, mt.index));
        let url = mt.raw;
        let trail = '';
        while (url && /[.,;:!?)\]}'"]/.test(url.slice(-1))) {
          if (url.endsWith(')') && (url.match(/\(/g) || []).length >= (url.match(/\)/g) || []).length) break;
          trail = url.slice(-1) + trail;
          url = url.slice(0, -1);
        }
        nodes.push(makeLinkCard(url));
        if (trail) appendText(trail);
        last = mt.end;
      }
      if (last < text.length) appendText(text.slice(last));
      return nodes;
    }

    /* ================================================================
       DOM 탐색 및 교체
    ================================================================ */
    function processContentNode(node) {
      if (!node.parentNode) return;
      const raw = node.nodeValue;
      if (!raw || !raw.trim()) return;

      let anc = node.parentNode;
      while (anc) {
        if (anc.nodeType === Node.ELEMENT_NODE) {
          if (anc.hasAttribute(DONE_ATTR) || anc.nodeName === 'A') return;
        }
        anc = anc.parentNode;
      }

      const hits = findAllMatches(raw);
      const hasUrl = /(?:https?:\/\/|www\.)\S/i.test(raw);
      if (!hits.length && !hasUrl) return;

      const frag = document.createDocumentFragment();
      buildNodes(raw).forEach(n => frag.appendChild(n));

      const wrap = document.createElement('span');
      wrap.setAttribute(DONE_ATTR, '');
      wrap.style.cssText = 'all:unset;display:contents;';
      wrap.appendChild(frag);

      node.parentNode.replaceChild(wrap, node);
    }

    function walkAndProcess(root, handler) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentNode;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.nodeName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT') return NodeFilter.FILTER_REJECT;
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          let anc = p;
          while (anc && anc !== root) {
            if (anc.nodeType === Node.ELEMENT_NODE) {
              if (anc.contentEditable === 'true' || anc.hasAttribute(DONE_ATTR)) return NodeFilter.FILTER_REJECT;
            }
            anc = anc.parentNode;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const nodes = []; let n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(handler);
    }

    function trySiblingMerge(root) {
      const BLOCK = new Set(['P', 'DIV', 'LI', 'BLOCKQUOTE']);

      function applyMerge(els) {
        if (els.length < 2) return false;
        const merged = getFullB64Merge(els.map(e => e.textContent || ''));
        if (!merged) return false;

        const res = merged.hit.decoded;

        const wrap = document.createElement('span');
        wrap.setAttribute(DONE_ATTR, '');
        wrap.style.cssText = 'all:unset;display:contents;';
        buildNodes(res).forEach(nd => wrap.appendChild(nd));

        els[0].innerHTML = '';
        els[0].appendChild(wrap);
        for (let i = 1; i < els.length; i++) els[i].remove();
        return true;
      }

      function scan(parent) {
        let run = [];
        const flushRun = () => { if (run.length >= 2) applyMerge(run); run = []; };
        for (const ch of Array.from(parent.children)) {
          const txt = (ch.textContent || '').trim();
          const hasBlockChild = Array.from(ch.children).some(c => BLOCK.has(c.nodeName));
          const isB64 = !hasBlockChild && txt.length >= MIN_B64 && !/\s/.test(txt) &&
            /^[A-Za-z0-9+/=_-]+$/.test(txt) && !/[가-힣]/.test(txt) && !ch.querySelector('img, button');
          if (BLOCK.has(ch.nodeName) && !ch.querySelector('[' + DONE_ATTR + ']') && isB64) {
            run.push(ch);
          } else {
            flushRun();
            if (ch.children.length) scan(ch);
          }
        }
        flushRun();
      }

      scan(root);
    }

    function convertPlainLinks(contentRoots) {
      contentRoots.forEach(root => {
        root.querySelectorAll('a[href]').forEach(a => {
          if (a.hasAttribute(DONE_ATTR) || a.querySelector('img, video, iframe, svg')) return;
          const href = a.href || '';
          let h = '';
          try { h = new URL(href).hostname; } catch (e) { return; }
          if (/^(?:[^/]+\.)?kone\.gg$/i.test(h)) return;

          if (PW_SITES[h] || PW_SITES[h.replace(/^www\./, '')] || h === 'docs.google.com' || h === 'drive.google.com') {
            const card = makeLinkCard(href);
            a.setAttribute(DONE_ATTR, '');
            a.style.display = 'none';
            a.parentNode.insertBefore(card, a);
          }
        });
      });
    }

    let pending = false, mo = null;

    function getContentRoots() {
      if (/kone\.gg\/s\/[^/]+(?:\/[^/]+)?\/write/.test(location.href)) return new Set();
      const selectors = ['#post-article', '#post-comment', '.article-body', 'div.fr-view.article-content', 'p.text-sm.whitespace-pre-wrap', 'div.overflow-hidden.text-sm.whitespace-pre-wrap'];
      const s = new Set();
      for (const sel of selectors) {
        document.querySelectorAll(sel).forEach(el => {
          if (!el.isContentEditable && !el.querySelector('.fr-element')) s.add(el);
        });
      }
      return s;
    }

    function flush() {
      pending = false;
      if (mo) mo.disconnect();
      if (!document.body) { observe(); return; }

      mountHeaderBtn();
      const roots = getContentRoots();
      roots.forEach(el => trySiblingMerge(el));
      roots.forEach(el => walkAndProcess(el, processContentNode));
      convertPlainLinks(roots);

      observe();
    }

    function schedule() {
      if (pending) return;
      pending = true;
      queueMicrotask(flush);
    }

    function observe() {
      if (!mo) {
        mo = new MutationObserver(mutations => {
          for (const mu of mutations) {
            for (const added of mu.addedNodes) {
              if (added.nodeType === Node.ELEMENT_NODE && added.hasAttribute(DONE_ATTR)) continue;
              schedule(); return;
            }
          }
        });
      }
      const root = document.body || document.documentElement;
      if (root) mo.observe(root, { childList: true, subtree: true });
    }

    let _lastUrl = location.href;
    function onUrlChange() {
      const cur = location.href;
      if (cur !== _lastUrl) {
        _lastUrl = cur;
        if (IS_KONE) {
          mountHeaderBtn();
          schedule();
        }
      }
    }
    if (IS_KONE) {
      window.addEventListener('popstate', onUrlChange);
      ['pushState', 'replaceState'].forEach(method => {
        const orig = history[method];
        history[method] = function (...args) { const r = orig.apply(this, args); onUrlChange(); return r; };
      });
      setInterval(onUrlChange, 300);
      flush();
      observe();
      [150, 400, 1000].forEach(t => setTimeout(() => { mountHeaderBtn(); schedule(); }, t));
    }

    /* ================================================================
       다운로드 사이트 비밀번호 자동입력 실행부
    ================================================================ */
    const siteCfg = (
      (host === 'uploadnow.io' && !/^\/(?:f\/|(?:[a-z]{2}\/)?share(?:\/|$))/.test(location.pathname)) ||
      (host === 'mypikpak.com' && !/^\/s\//.test(location.pathname)) ||
      (host === 'pteo.paranoiaworks.mobi' && !/^\/d(?:\/|$)/.test(location.pathname)) ||
      (isTeraHost(host) && !/\/sharing\/link|\/s\/1[^/]+/i.test(location.pathname + location.search))
    ) ? null : PW_SITES[host];
    if (siteCfg) {
      function normText(t) { return String(t||'').replace(/\s+/g,' ').trim(); }

      function isVisible(el) {
        if (!el) return false;
        const s = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      }

      function setNativeValue(el, value) {
        el.focus();
        const proto = Object.getPrototypeOf(el);
        const desc = Object.getOwnPropertyDescriptor(proto, 'value') || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
        if (desc?.set) desc.set.call(el, value); else el.value = value;
        if (el._valueTracker) el._valueTracker.setValue('');
        el.dispatchEvent(new InputEvent('input', { bubbles: true, data: value, inputType: 'insertText' }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }

      function submitViaEnter(input) {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, bubbles: true }));
      }

      function getInputEl(sel) {
        return [...document.querySelectorAll(sel)].find(isVisible) || null;
      }

      function getScope(input) {
        if (!input) return document.body;
        const explicit = (siteCfg.scopeSel && input.closest(siteCfg.scopeSel)) ||
          input.closest('[role="dialog"]') || input.closest('form') || input.closest('[class*="modal"]');
        if (explicit) return explicit;
        for (let scope = input.parentElement; scope && scope !== document.body; scope = scope.parentElement) {
          const buttons = [...scope.querySelectorAll(siteCfg.btnSel + ', button')];
          if (buttons.some(b => isVisible(b) && /^(확인|계속|파일 보기|복호화|파일 복호화|폴더 복호화|잠금\s*해제|view files?|view file\(s\)|decrypt|password unlock|ok|confirm|submit|enter|unlock|access|continue|確認|确认)$/i.test(normText(b.textContent)))) return scope;
        }
        return input.parentElement || document.body;
      }

      function findPwError(input, patterns) {
        // MEGA는 오류 문구를 DOM에 남기고 errored 클래스로 표시 여부를 관리함.
        if (host === 'mega.nz' && !input?.classList?.contains('errored')) return '';
        if (host === 'uploadnow.io' && input?.classList?.contains('is-invalid')) return 'Invalid password';
        const scope = getScope(input);
        if (siteCfg.errorSel) {
          for (const el of scope.querySelectorAll(siteCfg.errorSel)) {
            if (!isVisible(el)) continue;
            const t = normText(el.textContent);
            if (t && t.length < 120) return t;
          }
        }
        for (const el of scope.querySelectorAll('div,p,span,strong,em,small,li')) {
          if (!isVisible(el)) continue;
          const t = normText(el.textContent);
          if (t && t.length < 120 && patterns.some(p => p.test(t))) return t;
        }
        if (typeof document !== 'undefined' && document.querySelectorAll) {
          for (const el of document.querySelectorAll('[role="alert"], .Toastify__toast, [class*="toast"]')) {
            if (!isVisible(el)) continue;
            const t = normText(el.textContent);
            if (t && t.length < 120 && patterns.some(p => p.test(t))) return t;
          }
        }
        return '';
      }

      // KIO 모드
      if (siteCfg.mode === 'kio') {
        const KIO = { phase: 'idle', lastInputEl: null, lastSubmitAt: 0, lastAttemptAt: 0, queue: [], idx: 0, tried: new Set(), active: null, lastAdvKey: '', GRACE: 3000, FALLBACK: 2000, RETRY_MS: 50, RETRY_MAX: 8 };

        function kioGetBtn(scope) {
          const root = scope || document;
          const bySubmit = [...root.querySelectorAll('button[data-submit]')].find(isVisible);
          if (bySubmit) return bySubmit;
          return [...root.querySelectorAll('button')].find(b => isVisible(b) && /^(확인|ok|confirm|submit|enter|確認|确认)$/i.test(normText(b.textContent))) || null;
        }

        function kioResetForNewModal(input) {
          if (KIO.lastInputEl === input) return;
          const lastAt = Math.max(KIO.lastAttemptAt, KIO.lastSubmitAt);
          if (KIO.active && ['attempting','submitted'].includes(KIO.phase) && lastAt > 0 && Date.now() - lastAt <= KIO.GRACE) {
            KIO.lastInputEl = input; return;
          }
          KIO.lastInputEl = input; KIO.phase = 'idle';
          KIO.queue = getEffectivePwList().filter(Boolean).map(v => ({ value: v }));
          KIO.idx = 0; KIO.tried = new Set(); KIO.active = null; KIO.lastAdvKey = '';
        }

        function kioClickWhenReady(expected, onSuccess) {
          let retries = 0;
          const attempt = () => {
            const input = getInputEl(siteCfg.inputSel); if (!input) return;
            const btn = kioGetBtn(getScope(input)); if (!btn) return;
            if (input.value !== expected) return;
            if (!btn.disabled) { btn.click(); KIO.lastSubmitAt = Date.now(); onSuccess(); return; }
            if (retries < KIO.RETRY_MAX) { retries++; setTimeout(attempt, KIO.RETRY_MS); }
            else { KIO.phase = 'submitted'; KIO.lastSubmitAt = Date.now(); }
          };
          queueMicrotask(attempt);
        }

        async function kioTryNext(input) {
          while (KIO.idx < KIO.queue.length) {
            const { value } = KIO.queue[KIO.idx];
            if (!value || KIO.tried.has(value)) { KIO.idx++; continue; }
            KIO.tried.add(value); KIO.active = { value };
            KIO.lastAdvKey = ''; KIO.lastAttemptAt = Date.now(); KIO.phase = 'attempting';
            setNativeValue(input, value);
            kioClickWhenReady(value, () => { KIO.phase = 'submitted'; });
            return;
          }
          KIO.phase = 'done'; KIO.active = null;
        }

        async function kioTick() {
          const input = getInputEl(siteCfg.inputSel); if (!input) return;
          if (!kioGetBtn(getScope(input))) return;
          kioResetForNewModal(input);

          if (['attempting','submitted'].includes(KIO.phase) && KIO.active && !normText(input.value)) {
            setNativeValue(input, KIO.active.value);
            KIO.phase = 'attempting'; KIO.lastAttemptAt = Date.now();
            kioClickWhenReady(KIO.active.value, () => { KIO.phase = 'submitted'; KIO.lastSubmitAt = Date.now(); });
            return;
          }

          const err = findPwError(input, siteCfg.errorPat);
          const key = KIO.active ? `${KIO.idx}:${err}` : '';

          if (err && KIO.phase === 'submitted' && KIO.active && input.value === KIO.active.value && key !== KIO.lastAdvKey) {
            KIO.lastAdvKey = key; KIO.idx++; await kioTryNext(input); return;
          }
          if (KIO.phase === 'idle') { await kioTryNext(input); return; }
          if (KIO.phase === 'attempting' && Date.now() - KIO.lastAttemptAt >= KIO.FALLBACK) { KIO.idx++; await kioTryNext(input); return; }
          if (KIO.phase === 'submitted' && Date.now() - KIO.lastSubmitAt >= 15000) { KIO.phase = 'done'; }
        }

        setInterval(kioTick, 100);
      }

      // 공유 비밀번호 입력: 중복 실행 방지, 명시적인 오류가 있을 때만 다음 비밀번호 시도
      if (siteCfg.mode === 'gofile' || siteCfg.mode === 'generic') {
        let running = false;
        const triedInputs = new WeakSet();
        const triedPws = new Set();
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        async function tryPasswords() {
          const first = getInputEl(siteCfg.inputSel);
          const pws = getEffectivePwList().filter(pw => !triedPws.has(pw));
          if (running || !first || triedInputs.has(first) || !pws.length || first.value) return;
          running = true;
          let unlocked = !siteCfg.waitEnabledBtn;
          try {
            if (siteCfg.waitEnabledBtn) {
              const probePw = pws.find(v => String(v || '').trim());
              if (!probePw) return;
              const hydrateDeadline = Date.now() + 10000;
              while (Date.now() < hydrateDeadline) {
                const cur = getInputEl(siteCfg.inputSel);
                if (!cur || cur.isConnected === false) return;
                if (cur.value && cur.value !== probePw) return;
                const sc = getScope(cur);
                const btns = [...sc.querySelectorAll(siteCfg.btnSel)].filter(isVisible);
                if (!btns.length || btns.some(b => !b.disabled)) { unlocked = true; break; }
                setNativeValue(cur, probePw);
                await pause(siteCfg.btnDelay || 300);
                if (cur.isConnected === false || (cur.value && cur.value !== probePw)) return;
                const btnsAfter = [...getScope(cur).querySelectorAll(siteCfg.btnSel)].filter(isVisible);
                if (!btnsAfter.length || btnsAfter.some(b => !b.disabled)) { unlocked = true; break; }
                // SSR 하이드레이션 전에는 입력값을 비워 두고 완료 후 다시 시도
                setNativeValue(cur, '');
                await pause(300);
              }
              if (!unlocked) return;
            }
            for (const pw of pws) {
              const input = getInputEl(siteCfg.inputSel);
              if (!input) break;
              triedInputs.add(input);
              const previousError = findPwError(input, siteCfg.errorPat);
              setNativeValue(input, pw);
              await pause(siteCfg.btnDelay || 300);
              if (input.isConnected === false || input.value !== pw) return;
              triedPws.add(pw);
              let cleared = !findPwError(input, siteCfg.errorPat);
              const scope = getScope(input);
              const btn = [...scope.querySelectorAll(siteCfg.btnSel)].find(b => isVisible(b) && !b.disabled) ||
                [...scope.querySelectorAll('button')].find(b => isVisible(b) && !b.disabled && /^(확인|계속|파일 보기|복호화|파일 복호화|폴더 복호화|잠금\s*해제|view files?|view file\(s\)|decrypt|password unlock|ok|confirm|submit|enter|unlock|access|continue|確認|确认)$/i.test(normText(b.textContent)));
              if (btn) btn.click();
              else {
                const form = input.closest('form');
                if (form?.requestSubmit) form.requestSubmit();
                else submitViaEnter(input);
              }
              if (!findPwError(input, siteCfg.errorPat)) cleared = true;
              const deadline = Date.now() + 15000;
              let rejected = false;
              while (Date.now() < deadline) {
                await pause(200);
                const current = getInputEl(siteCfg.inputSel);
                if (!current) break;
                triedInputs.add(current);
                if (current.value && current.value !== pw) return; // 사용자 입력을 덮어쓰지 않음
                const error = findPwError(current, siteCfg.errorPat);
                if (!error) cleared = true;
                if (error && (cleared || error !== previousError)) { rejected = true; break; }
              }
              if (!rejected) break; // 응답 지연을 비밀번호 오류로 추측하지 않음
            }
          } finally {
            if (unlocked) {
              const current = getInputEl(siteCfg.inputSel);
              if (current) triedInputs.add(current);
            }
            running = false;
          }
        }
        const gObs = new MutationObserver(tryPasswords);
        gObs.observe(document.documentElement, { childList: true, subtree: true });
        document.addEventListener?.('visibilitychange', () => { if (!document.hidden) setTimeout(tryPasswords, 150); });
        setTimeout(tryPasswords, siteCfg.triggerDelay || 1500);
      }

      // WORKUPLOAD 모드
      if (siteCfg.mode === 'formpost') {
        const PERSIST_KEY = `_fpIdx_${location.hostname}${location.pathname}`;
        const pws = getEffectivePwList();
        const input = getInputEl(siteCfg.inputSel);
        if (!input) {
          GM_setValue(PERSIST_KEY, 0);
          return;
        }

        const idx = GM_getValue(PERSIST_KEY, 0);
        if (pws.length && idx < pws.length) {
          setTimeout(() => {
            const inp = getInputEl(siteCfg.inputSel);
            if (!inp) return;
            GM_setValue(PERSIST_KEY, idx + 1);
            setNativeValue(inp, pws[idx]);
            setTimeout(() => {
              const btn = document.querySelector(siteCfg.btnSel);
              if (btn && !btn.disabled) btn.click();
              else submitViaEnter(inp);
            }, siteCfg.btnDelay || 300);
          }, siteCfg.triggerDelay || 1000);
        } else {
          GM_setValue(PERSIST_KEY, 0);
        }
      }

      // TRANSFER.IT 모드
      if (siteCfg.mode === 'transfer') {
        let _tIdx = 0, _tDone = false, _tState = 'idle', _tSubmitAt = 0;
        setInterval(() => {
          if (_tDone) return;
          const input = getInputEl(siteCfg.inputSel);
          if (_tState === 'submitted') {
            if (!input) return;
            if (findPwError(input, siteCfg.errorPat)) {
              _tIdx++;
              if (_tIdx >= getEffectivePwList().length) { _tDone = true; return; }
              _tState = 'idle'; return;
            }
            if (Date.now() - _tSubmitAt > 120000) { _tDone = true; return; }
            return;
          }
          if (!input) return;
          const pws = getEffectivePwList();
          if (_tIdx >= pws.length) { _tDone = true; return; }
          setNativeValue(input, pws[_tIdx]);
          _tState = 'submitted'; _tSubmitAt = Date.now();
          setTimeout(() => {
            const inp2 = getInputEl(siteCfg.inputSel);
            if (!inp2) return;
            const btn = document.querySelector(siteCfg.btnSel);
            if (btn && !btn.disabled) btn.click();
            else submitViaEnter(inp2);
          }, siteCfg.btnDelay || 250);
        }, 350);

      }

      // LINK-LOCK 모드
      if (siteCfg.mode === 'linklock') {
        const findRetryButton = () => [...document.querySelectorAll('button')].find(x => isVisible(x) && siteCfg.retryText.test(normText(x.textContent)));
        setTimeout(async () => {
          const pws = getEffectivePwList();
          for (const pw of pws) {
            if (!pw) continue;
            const retry = findRetryButton();
            if (retry) { retry.click(); await new Promise(r => setTimeout(r, 400)); }
            const input = getInputEl(siteCfg.inputSel);
            if (!input) break;
            setNativeValue(input, pw);
            await new Promise(r => setTimeout(r, 120));
            const btn = document.querySelector(siteCfg.btnSel);
            if (btn && !btn.disabled) btn.click();
            else submitViaEnter(input);
            await new Promise(r => setTimeout(r, 2000));
            if (!getInputEl(siteCfg.inputSel) && !findRetryButton()) break;
          }
        }, siteCfg.triggerDelay || 800);
      }

      // LINKENC (Web Link Encryption / PTEO) 모드
      if (siteCfg.mode === 'linkenc') {
        const PAGE_WIN = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
        const nativeAlert = PAGE_WIN.alert;
        let intercepting = false;
        let lastAlert = '';
        try {
          PAGE_WIN.alert = function (msg) {
            const s = String(msg || '');
            if (intercepting && /incorrect password|corrupted data/i.test(s)) {
              lastAlert = s;
              return;
            }
            return nativeAlert.apply(this, arguments);
          };
        } catch (e) {}

        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        const getBtn = () => {
          const el = document.querySelector(siteCfg.btnSel);
          return el && isVisible(el) ? el : null;
        };
        const isUnlocked = () => {
          const cont = document.querySelector('#decryptedLinkCont');
          if (!cont || !isVisible(cont)) return false;
          return [...document.querySelectorAll('#decryptedLink a[href]')].some(a => (a.getAttribute('href') || '').trim());
        };
        const isWorking = () => {
          const sp = document.querySelector('#spinnerSmall');
          return !!(sp && isVisible(sp));
        };

        (async function runLinkEnc() {
          const pws = getEffectivePwList().filter(Boolean);
          try {
            await pause(siteCfg.triggerDelay || 800);
            const readyDeadline = Date.now() + 15000;
            while (Date.now() < readyDeadline) {
              const cur = getInputEl(siteCfg.inputSel);
              const argonReady = !PAGE_WIN.initArgon ||
                !!(PAGE_WIN.ArgonRuntime && PAGE_WIN.ArgonRuntime._argon2_hash);
              if (cur && !cur.disabled && argonReady) break;
              await pause(200);
            }
            const initial = getInputEl(siteCfg.inputSel);
            const argonReady = !PAGE_WIN.initArgon ||
              !!(PAGE_WIN.ArgonRuntime && PAGE_WIN.ArgonRuntime._argon2_hash);
            if (!initial || initial.disabled || !argonReady || !pws.length || initial.value || isUnlocked()) return;
            for (const pw of pws) {
              const input = getInputEl(siteCfg.inputSel);
              if (!input || input.isConnected === false) return;
              lastAlert = '';
              setNativeValue(input, pw);
              await pause(150);
              const btn = getBtn();
              if (!btn) return;
              intercepting = true;
              btn.click();
              const deadline = Date.now() + 30000;
              let result = 'pending';
              let sawWorking = false;
              while (Date.now() < deadline) {
                await pause(200);
                if (isUnlocked()) { result = 'success'; break; }
                if (lastAlert) { result = 'error'; break; }
                if (isWorking()) sawWorking = true;
                else if (sawWorking) { result = 'error'; break; }
                if (input.isConnected === false) {
                  if (isUnlocked()) result = 'success';
                  break;
                }
              }
              intercepting = false;
              if (result !== 'error') return;
            }
          } finally {
            intercepting = false;
            try { PAGE_WIN.alert = nativeAlert; } catch (e) {}
          }
        })();
      }
    }
  });
})();

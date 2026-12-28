const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../Kone_Plus.user.js'), 'utf8').replace(/\r\n/g, '\n');
const start = source.indexOf("      if (siteCfg.mode === 'linkenc')");
const code = source.slice(start, source.indexOf('\n    }\n  });', start));

async function run({ pws, correct, initialValue = '' }) {
  const input = { value: initialValue, isConnected: true };
  const button = { visible: true, click() {
    attempts.push(input.value);
    spinner.visible = true;
    if (input.value === correct) {
      spinner.visible = false;
      cont.visible = true;
      links = [{ getAttribute: name => name === 'href' ? 'https://kone.gg/s/video_on_demand' : null }];
    } else {
      window.alert('Incorrect password or corrupted data');
      spinner.visible = false;
    }
  } };
  const cont = { visible: false };
  const spinner = { visible: false };
  let links = [];
  const attempts = [];
  const nativeAlerts = [];
  const window = { alert(msg) { nativeAlerts.push(String(msg)); } };
  const context = {
    siteCfg: {
      mode: 'linkenc', inputSel: 'input[name="password"]', btnSel: 'input[value="Decrypt Link"]',
      triggerDelay: 0,
    },
    window,
    document: {
      querySelector(selector) {
        if (selector === '#decryptedLinkCont') return cont;
        if (selector === '#spinnerSmall') return spinner;
        if (selector === context.siteCfg.btnSel) return button;
        return null;
      },
      querySelectorAll(selector) {
        return selector === '#decryptedLink a[href]' ? links : [];
      },
    },
    isVisible: el => !!el && el.visible !== false,
    getInputEl: () => input,
    getEffectivePwList: () => pws,
    setNativeValue: (el, value) => { el.value = value; },
    setTimeout: fn => { fn(); },
  };
  vm.runInNewContext(code, context);
  for (let i = 0; i < 400; i++) await Promise.resolve();
  return { attempts, unlocked: cont.visible, nativeAlerts, window };
}

(async () => {
  {
    const result = await run({ pws: ['replay'], correct: 'replay' });
    assert.deepEqual(result.attempts, ['replay']);
    assert.equal(result.unlocked, true);
    assert.deepEqual(result.nativeAlerts, []);
  }
  {
    const result = await run({ pws: ['wrongpass', 'replay'], correct: 'replay' });
    assert.deepEqual(result.attempts, ['wrongpass', 'replay']);
    assert.equal(result.unlocked, true);
    // The expected wrong-password alert is swallowed while auto-filling.
    assert.deepEqual(result.nativeAlerts, []);
    // Other page alerts are forwarded after auto-fill finishes.
    result.window.alert('Some other message');
    assert.deepEqual(result.nativeAlerts, ['Some other message']);
  }
  {
    const result = await run({ pws: ['wrong-a', 'wrong-b'], correct: 'replay' });
    assert.deepEqual(result.attempts, ['wrong-a', 'wrong-b']);
    assert.equal(result.unlocked, false);
  }
  {
    const result = await run({ pws: ['replay'], correct: 'replay', initialValue: 'manual' });
    assert.deepEqual(result.attempts, []);
    assert.equal(result.unlocked, false);
  }
  console.log('4 LinkEnc auto-decrypt checks passed: success, retry, exhaustion, manual input');
})().catch(error => { console.error(error); process.exitCode = 1; });

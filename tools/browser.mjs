// PROTOTYPE - NOT FOR PRODUCTION
// Dirige um Chrome sem janela e sem som pelo protocolo DevTools, só com o que o Node já traz
// (WebSocket e fetch globais). É a base de todo teste visual do jogo: nada abre na tela.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { takeSlot } from './slots.mjs';

const CANDIDATES = [
  process.env.PARADE_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const START = 20000; // ms para o navegador abrir

const sleep = ms => new Promise(done => setTimeout(done, ms));

/** O navegador morreu no meio do trabalho: quem estava usando pode tentar de novo (ver `withPage`). */
export class BrowserGone extends Error {
  constructor(why) {
    super(`o navegador morreu no meio do trabalho (${why})`);
  }
}

function launch({ width, height, software }) {
  const exe = CANDIDATES.find(existsSync);
  if (!exe) throw new Error('nenhum Chrome ou Edge encontrado');
  const profile = mkdtempSync(join(tmpdir(), 'parade-chrome-'));
  const child = spawn(exe, [
    '--headless=new', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist',
    software ? '--use-angle=swiftshader' : '--use-angle=d3d11', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  return { child, profile };
}

/** O endereço do DevTools, que o navegador escreve na saída de erro quando está pronto. */
function address(child) {
  return new Promise((ok, fail) => {
    let text = '';
    const timer = setTimeout(
      () => {
        child.kill();
        fail(new BrowserGone('não abriu a tempo: ' + text.slice(-400)));
      },
      START
    );
    child.stderr.on('data', data => {
      text += data;
      const found = /DevTools listening on (ws:\S+)/.exec(text);
      if (!found) return;
      clearTimeout(timer);
      ok(found[1]);
    });
    child.on('exit', code => {
      clearTimeout(timer);
      fail(new BrowserGone('saiu com código ' + code));
    });
  });
}

/** Canal com o navegador: cada comando vira uma promessa. Se ele morre, todas falham na hora em vez de esperar. */
async function wire(url, onEvent) {
  const ws = new WebSocket(url), waiting = new Map();
  let next = 0, gone = null;
  await new Promise((ok, fail) => {
    ws.onopen = ok;
    ws.onerror = () => fail(new BrowserGone('não aceitou a conexão'));
  });
  ws.onclose = ws.onerror = () => {
    if (gone) return;
    gone = new BrowserGone('a conexão caiu');
    for (const { fail } of waiting.values()) fail(gone);
    waiting.clear();
  };
  ws.onmessage = event => {
    const message = JSON.parse(event.data), call = waiting.get(message.id);
    if (!call) {
      onEvent(message);
      return;
    }
    waiting.delete(message.id);
    if (message.error) call.fail(new Error(message.error.message)); else call.ok(message.result);
  };
  return {
    get gone() { return gone; },
    send(method, params, sessionId) {
      if (gone) return Promise.reject(gone);
      return new Promise((ok, fail) => {
        const id = ++next;
        waiting.set(id, { ok, fail });
        ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    },
  };
}

/** Guarda o que a página escreveu no console e os erros que ela deixou escapar. */
function listen(logs, errors) {
  return ({ method, params }) => {
    if (method === 'Runtime.consoleAPICalled') {
      const text = params.args.map(a => (a.value !== undefined ? String(a.value) : a.description || a.type)).join(' ');
      logs.push(`[${params.type}] ${text}`);
      if (params.type === 'error') errors.push(text);
    } else if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails, text = (d.exception && d.exception.description) || d.text;
      logs.push(`[uncaught] ${text}`);
      errors.push(text);
    } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      logs.push(`[log] ${params.entry.text}`);
      errors.push(params.entry.text);
    }
  };
}

/**
 * Abre uma página e devolve um controle simples dela.
 * @param {{page: string, query?: string, width?: number, height?: number, scale?: number, software?: boolean}} opt
 */
export async function openPage(opt) {
  const width = opt.width || 1280, height = opt.height || 720, slot = await takeSlot();
  const { child, profile } = launch({ width, height, software: opt.software });
  const logs = [], errors = [];
  let line, session;

  async function close() {
    if (line && !line.gone) await line.send('Browser.close').catch(() => {});
    if (child.exitCode === null && child.signalCode === null) {
      await new Promise(done => {
        child.once('exit', done);
        setTimeout(
          () => {
            child.kill();
            done();
          },
          2500
        );
      });
    }
    slot.free();
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch { /* o sistema limpa a pasta temporária */ }
  }
  const send = (method, params = {}, sid = session) => line.send(method, params, sid);

  try {
    const url = await address(child);
    slot.owns(url);
    line = await wire(url, listen(logs, errors));
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, null);
    session = (await send('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId;
    await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')]);
    await send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: opt.scale || 1, mobile: false
    });
    const base = /^https?:/.test(opt.page) ? opt.page : pathToFileURL(resolve(opt.page)).href;
    await send('Page.navigate', { url: base + (opt.query ? '?' + opt.query : '') });
  } catch (err) {
    await close();
    throw err;
  }

  const page = {
    logs, errors, send, sleep, close,
    /** Avalia uma expressão (ou promessa) na página e devolve o valor. */
    async eval(expression) {
      const r = await send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true, userGesture: true
      });
      if (!r.exceptionDetails) return r.result.value;
      const { exception, text } = r.exceptionDetails;
      throw new Error((exception && exception.description) || text);
    },
    /** Espera a expressão ficar verdadeira. */
    async until(expression, ms = 30000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await page.eval(`!!(${expression})`).catch(() => false)) return true;
        if (line.gone) throw line.gone;
        await sleep(60);
      }
      throw new Error(`tempo esgotado esperando: ${expression}\n${logs.slice(-12).join('\n')}`);
    },
    /** Fotografa a página em PNG (ou JPG, pela extensão). */
    async shot(file) {
      const jpg = /\.jpe?g$/.test(file);
      const r = await send('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: 88 } : { format: 'png' });
      mkdirSync(dirname(resolve(file)), { recursive: true });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    /** Aperta (`down`) ou solta uma tecla pelo código físico, por exemplo KeyW ou Space. */
    async key(code, down) {
      const name = code === 'Space' ? ' ' : code.replace(/^(Key|Digit)/, '');
      const key = name.length === 1 ? name.toLowerCase() : name;
      await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key });
    },
  };
  return page;
}

/**
 * Abre uma página, usa e fecha. Se o navegador morrer no meio (alguém o fechou, a placa reiniciou), faz tudo de novo.
 * @template T
 * @param {object} opt o mesmo de `openPage`
 * @param {function(object): Promise<T>} work
 * @param {number} [tries]
 * @returns {Promise<T>}
 */
export async function withPage(opt, work, tries = 2) {
  let page;
  try {
    page = await openPage(opt);
    return await work(page);
  } catch (err) {
    if (!(err instanceof BrowserGone) || tries <= 1) throw err;
    console.warn(`${err.message}: de novo`);
  } finally {
    if (page) await page.close();
  }
  return withPage(opt, work, tries - 1);
}

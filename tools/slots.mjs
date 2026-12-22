// PROTOTYPE - NOT FOR PRODUCTION
// Fila própria deste jogo (os outros protótipos têm a deles), para abrir navegador: no máximo SLOTS páginas ao mesmo tempo, somando todos os
// processos, para os testes não disputarem a placa de vídeo entre si nem travarem o computador.
// Uma vaga é um arquivo com o pid de quem a ocupa e o endereço do navegador dele. Quem espera confere os dois: se o
// dono morreu, fecha o navegador que ficou órfão; se o navegador morreu, a vaga está livre mesmo com o dono vivo.
import { closeSync, mkdirSync, openSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SLOTS = +(process.env.PARADE_SLOTS || 1);
const ROOM = process.env.PARADE_SLOTS_DIR || join(tmpdir(), 'parade-slots');
const LONGEST = 15 * 60e3; // ms na fila antes de desistir
const DOUBT = 4000; // ms sem notícia da vaga antes de perguntar ao navegador se ele ainda existe

const sleep = ms => new Promise(done => setTimeout(done, ms));

function alive(pid) {
  try {
    process.kill(pid, 0); // sinal 0 só pergunta, não mata
    return true;
  } catch (err) {
    return err.code === 'EPERM';
  }
}

const age = file => {
  try {
    return Date.now() - statSync(file).mtimeMs;
  } catch {
    return 0;
  }
};

const drop = file => {
  try {
    unlinkSync(file);
  } catch { /* já saiu */ }
};

/** @returns {{pid: number, address: ?string}|null} null se alguém está escrevendo o arquivo agora */
const read = file => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

/** Alguém escuta no endereço do navegador? Só uma recusa clara conta como não: máquina lenta não é navegador morto. */
function answers(address) {
  return new Promise(done => {
    const { hostname, port } = new URL(address), socket = connect(Number(port), hostname);
    const end = verdict => {
      clearTimeout(timer);
      socket.destroy();
      done(verdict);
    };
    const timer = setTimeout(end, 2000, true);
    socket.once('connect', () => end(true));
    socket.once('error', err => end(err.code !== 'ECONNREFUSED'));
  });
}

/** Manda fechar um navegador nosso que perdeu o dono. O endereço tem um código aleatório: só pode ser ele. */
function closeOrphan(address) {
  return new Promise(done => {
    const timer = setTimeout(done, 3000);
    const stop = () => {
      clearTimeout(timer);
      done();
    };
    try {
      const ws = new WebSocket(address);
      ws.onopen = () => ws.send('{"id":1,"method":"Browser.close"}');
      ws.onclose = ws.onerror = stop;
    } catch {
      stop();
    }
  });
}

/** Esvazia a vaga se quem está nela já não a usa. */
async function reclaim(file) {
  const held = read(file);
  if (!held) {
    if (age(file) > 5000) drop(file); // morreu no meio da escrita
    return;
  }
  if (!alive(held.pid)) {
    drop(file);
    if (held.address) await closeOrphan(held.address);
  } else if (held.address && age(file) > DOUBT && !(await answers(held.address))) {
    const now = read(file); // pode ter trocado de dono enquanto perguntávamos
    if (now && now.address === held.address) drop(file);
  }
}

/** A vaga nas mãos de uma página. Só ela apaga o próprio arquivo: a fila pode já tê-lo dado a outra. */
function hold(file) {
  let mine = null;
  const save = () => writeFileSync(file, JSON.stringify({ pid: process.pid, address: mine }));
  const leave = () => {
    const held = read(file);
    if (held && held.pid === process.pid && held.address === mine) drop(file);
  };
  save();
  process.once('exit', leave);
  return {
    owns(address) {
      mine = address;
      save();
    },
    free() {
      process.off('exit', leave);
      leave();
    },
  };
}

/**
 * Espera uma vaga.
 * @returns {Promise<{owns: function(string): void, free: function(): void}>} `owns` conta à fila qual é o navegador
 */
export async function takeSlot() {
  mkdirSync(ROOM, { recursive: true });
  const end = Date.now() + LONGEST;
  while (Date.now() < end) {
    for (let i = 0; i < SLOTS; i++) {
      const file = join(ROOM, `slot-${i}.json`);
      try {
        closeSync(openSync(file, 'wx'));
      } catch {
        await reclaim(file);
        continue;
      }
      return hold(file);
    }
    await sleep(150 + Math.random() * 250);
  }
  throw new Error('fila de navegadores parada há 15 minutos: ' + ROOM);
}

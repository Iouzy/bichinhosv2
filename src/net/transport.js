/**
 * O caminho entre dois jogos. Todos têm `send(mensagem)`, `close()`, e chamam
 * `onmessage(mensagem)` e `onclose(motivo)`. O servidor dá a cada pessoa um
 * `id` e junta `de` a cada mensagem; `para` manda só a uma pessoa.
 */
const BASE = new URL('visitas/', globalThis.location?.href ?? 'http://localhost/');
const local = () => new URLSearchParams(location.search).get('rede') === 'local';

/** Só há visitas onde houver servidor para elas. `'senha'` se falta entrar no site. */
export async function canVisit() {
  if (local()) return true;
  if (!location.protocol.startsWith('http')) return false;
  try {
    const reply = await fetch(new URL('estado', BASE), { cache: 'no-store' });
    if (reply.status === 401) return 'senha';
    return reply.ok && (await reply.json()).visitas === 1;
  } catch {
    return false;
  }
}

export const CLOSED = { 4001: 'Essa ilha não está aberta. Confirma o código com quem te convidou.', 4002: 'A ilha já está cheia.', 4003: 'Esta ilha já está aberta noutro sítio.', 4004: 'A ilha fechou.' };

function socket({ code, host, key }) {
  const url = new URL(`sala/${code}`, BASE);
  url.protocol = url.protocol.replace('http', 'ws');
  url.searchParams.set('papel', host ? 'anfitria' : 'visita');
  // A chave vai como subprotocolo: num endereço ficaria escrita nos registos do servidor.
  const ws = new WebSocket(url, host ? ['ilha', key] : ['ilha']);
  const line = { send: (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)), close: () => ws.close(1000), onmessage: null, onclose: null };
  let over = false;
  function end(why) {
    if (over) return;
    over = true;
    line.onclose?.(why);
    ws.close();
  }
  ws.onmessage = (e) => {
    try {
      const m = JSON.parse(e.data);
      if (m?.t === 'fechou') return end(m.why);
      line.onmessage?.(m);
    } catch (error) {
      console.warn('Mensagem de visita ignorada', error);
    }
  };
  ws.onclose = (e) => end(e.code);
  return line;
}

/** Dois separadores do mesmo browser, para experimentar sem servidor. */
function tabs({ code, host }) {
  const channel = new BroadcastChannel(`visita-${code}`);
  const id = host ? 'casa' : Math.random().toString(36).slice(2, 8);
  let open = host;
  const line = {
    send: (m) => channel.postMessage({ ...m, de: id }),
    close: () => {
      channel.postMessage({ t: 'saiu', id });
      channel.close();
    },
    onmessage: null,
    onclose: null,
  };
  channel.onmessage = ({ data }) => {
    if (data.para && data.para !== id) return;
    if (data.t === 'bater') return void (host && channel.postMessage({ t: 'ola', para: data.de, id: data.de }));
    if (data.t === 'ola') {
      open = true;
      channel.postMessage({ t: 'entrou', id });
    }
    if (data.t === 'saiu' && data.id === 'casa') return line.onclose?.(4004);
    line.onmessage?.(data);
  };
  if (host) setTimeout(() => line.onmessage?.({ t: 'ola', id }));
  else {
    channel.postMessage({ t: 'bater', de: id });
    setTimeout(() => open || line.onclose?.(4001), 1500);
  }
  return line;
}

export const connect = (options) => (local() ? tabs(options) : socket(options));

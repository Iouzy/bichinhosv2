/**
 * Visitas entre ilhas: um objeto por código, que só passa mensagens entre quem
 * está ligado. Não guarda nada do jogo, só a chave de quem abriu a ilha.
 *
 * Num Worker da Cloudflare, com o binding `VISITAS`:
 *   export { Visitas } from './visitas.js';
 *   const reply = await visitas(request, env, '/ilha/visitas/'); if (reply) return reply;
 */
const CODE = /^[A-HJKMNP-Z2-9]{6}$/;
const GUESTS = 3;
const BIG = 256 * 1024; // a ilha inteira, que só a anfitriã manda
const SMALL = 48 * 1024;
const PER_SECOND = 40;
const KEEP = 90 * 24 * 3600 * 1000; // a chave de um código sem uso esquece-se ao fim de 90 dias
const SAFE_ID = /^[a-z0-9-]{1,40}$/;

/** Responde aos pedidos por baixo de `base`, ou devolve `null` se não forem para aqui. */
export async function visitas(request, env, base) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(base)) return null;
  const path = url.pathname.slice(base.length);
  if (path === 'estado') return Response.json({ visitas: 1 }, { headers: { 'Cache-Control': 'no-store' } });
  const code = path.startsWith('sala/') ? path.slice(5) : '';
  if (!CODE.test(code)) return new Response('Não existe', { status: 404 });
  if (request.headers.get('Upgrade') !== 'websocket') return new Response('Só por WebSocket', { status: 426 });
  // Só a própria página pode abrir a ligação, e não outro site no mesmo browser
  if (request.headers.get('Origin') !== url.origin) return new Response('Origem recusada', { status: 403 });
  return env.VISITAS.get(env.VISITAS.idFromName(code)).fetch(request);
}

export class Visitas {
  constructor(ctx) {
    this.ctx = ctx;
    this.rate = new WeakMap();
  }

  all() {
    return this.ctx.getWebSockets().map((ws) => ({ ws, ...ws.deserializeAttachment() })).filter((c) => c.id && !c.gone);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const host = url.searchParams.get('papel') === 'anfitria';
    // A página pede os subprotocolos `ilha` e, se for a anfitriã, a chave dela
    const key = (request.headers.get('Sec-WebSocket-Protocol') ?? '').split(',').map((p) => p.trim()).find((p) => p !== 'ilha')?.slice(0, 64) ?? '';
    const headers = { 'Sec-WebSocket-Protocol': 'ilha' };
    const [client, server] = Object.values(new WebSocketPair());
    const refuse = (why, text) => {
      server.accept();
      server.close(why, text);
      return new Response(null, { status: 101, webSocket: client, headers });
    };
    const id = host ? 'casa' : crypto.randomUUID().slice(0, 8);
    if (host) {
      const owner = await this.ctx.storage.get('chave');
      if (!key || (owner && owner !== key)) return refuse(4003, 'ocupada');
      await this.ctx.storage.put('chave', key);
      await this.ctx.storage.setAlarm(Date.now() + KEEP);
    }
    const here = this.all();
    if (host) {
      // Quem volta depois de uma falha de rede fica com o lugar da ligação antiga
      for (const old of here.filter((c) => c.host)) this.drop(old.ws, 4003);
    } else {
      if (!here.some((c) => c.host)) return refuse(4001, 'fechada');
      if (here.filter((c) => !c.host).length >= GUESTS) return refuse(4002, 'cheia');
    }
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, host });
    server.send(JSON.stringify({ t: 'ola', id }));
    const others = this.all().filter((c) => c.id !== id);
    for (const c of others) this.tell(c.ws, { t: 'entrou', id });
    // Se a anfitriã voltou, tem de saber quem ficou à espera
    if (host) for (const c of others) this.tell(server, { t: 'entrou', id: c.id });
    return new Response(null, { status: 101, webSocket: client, headers });
  }

  tell(ws, message) {
    try {
      ws.send(typeof message === 'string' ? message : JSON.stringify(message));
    } catch {
      // já se foi embora; o fecho trata do resto
    }
  }

  /** Diz porquê antes de fechar: nem sempre o código do fecho chega ao outro lado. */
  drop(ws, why) {
    ws.serializeAttachment({ gone: true });
    this.tell(ws, { t: 'fechou', why });
    try {
      ws.close(why, 'fim');
    } catch {
      // já estava fechada
    }
  }

  /** No máximo umas tantas mensagens por segundo de cada pessoa. */
  tooFast(ws) {
    const now = Date.now();
    const r = this.rate.get(ws);
    if (!r || now - r.since > 1000) {
      this.rate.set(ws, { since: now, n: 1 });
      return false;
    }
    return ++r.n > PER_SECOND;
  }

  webSocketMessage(ws, data) {
    const me = ws.deserializeAttachment();
    if (!me?.id || typeof data !== 'string' || data.length > (me.host ? BIG : SMALL) || this.tooFast(ws)) return;
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    // Estas só o servidor as diz
    if (!m || typeof m.t !== 'string' || ['ola', 'entrou', 'saiu', 'fechou'].includes(m.t)) return;
    const to = typeof m.para === 'string' && SAFE_ID.test(m.para) ? m.para : null;
    const text = JSON.stringify({ ...m, de: me.id });
    for (const c of this.all()) if (c.id !== me.id && (!to || c.id === to)) this.tell(c.ws, text);
  }

  webSocketClose(ws, code) {
    this.left(ws, code);
  }

  webSocketError(ws) {
    this.left(ws, 1006);
  }

  left(ws, code) {
    const me = ws.deserializeAttachment();
    if (!me?.id || me.gone) return;
    this.drop(ws, 1000);
    const others = this.all();
    // Fechou de propósito: vai toda a gente para casa. Se foi a rede, espera-se que volte.
    if (me.host && code === 1000) for (const c of others) this.drop(c.ws, 4004);
    else for (const c of others) this.tell(c.ws, { t: 'saiu', id: me.id });
  }

  async alarm() {
    if (this.all().length) return void (await this.ctx.storage.setAlarm(Date.now() + KEEP));
    await this.ctx.storage.deleteAll();
  }
}

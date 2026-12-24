import { parseSave } from './save.js';

const MARK = 'NOVELO1.';

const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());

/** A gravação inteira num texto curto, para levar para outro aparelho ou endereço. */
export async function packSave(save) {
  const small = await pipe(new TextEncoder().encode(JSON.stringify(save)), new CompressionStream('gzip'));
  let raw = '';
  for (const b of small) raw += String.fromCharCode(b);
  return MARK + btoa(raw);
}

/** O contrário de `packSave`; `null` se o texto não for uma gravação. */
export async function unpackSave(text) {
  const code = text.replace(/\s+/g, '');
  if (!code.startsWith(MARK)) return null;
  try {
    const small = Uint8Array.from(atob(code.slice(MARK.length)), (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(await pipe(small, new DecompressionStream('gzip')));
    if (!JSON.parse(json)?.clock) return null;
    const save = parseSave(json);
    return save.clock.day ? save : null;
  } catch {
    return null;
  }
}

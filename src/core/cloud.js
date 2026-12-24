const WAIT = 8000; // ms à espera da gravação guardada na conta
const EVERY = 45000; // ms entre gravações na conta

const within = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(no, ms, new Error('tempo esgotado')))]);

/**
 * Gravação na conta de quem joga, quando a página está alojada num sítio que a
 * oferece (`window.claude`). Serve para continuar noutro aparelho. Se não
 * houver, ou não responder a tempo, joga-se só com a gravação do browser.
 */
export async function openCloud(host = globalThis.claude) {
  if (!host?.use) return null;
  try {
    const open = async () => {
      const [db, user] = await Promise.all([host.use('db'), host.use('user')]);
      const id = await user?.id();
      if (!db || !id) return null;
      const doc = db.doc(`data/users/${id}/jogo`);
      const snap = await doc.get();
      // Uma resposta só da memória local não prova que não haja nada guardado.
      if (!snap.exists && snap.metadata?.fromCache) return null;
      return { doc, text: snap.exists ? snap.data().save : null };
    };
    const found = await within(open(), WAIT);
    if (!found) return null;
    let busy = null;
    let last = 0;
    return {
      text: found.text,
      async store(save, now = false) {
        if (!now && (busy || Date.now() - last < EVERY)) return;
        await busy;
        let done;
        busy = new Promise((yes) => (done = yes));
        last = Date.now();
        try {
          await found.doc.set({ save: JSON.stringify(save) });
        } catch {
          // fica a gravação do browser; tenta-se outra vez na próxima
        }
        busy = null;
        done();
      },
    };
  } catch {
    return null;
  }
}

/** Entre duas gravações, a mais recente. */
export const newest = (a, b) => ((b.lastSeen ?? 0) > (a.lastSeen ?? 0) ? b : a);

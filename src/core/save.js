const KEY = 'ilha-do-novelo';
const VERSION = 1;

export function newSave() {
  return { version: VERSION, coins: 10, bag: { racao: 3 }, clock: { hour: 9, day: 1 }, animals: null, quests: null, garden: null, fish: {}, secrets: [], gifts: {}, guesthouse: { ready: false, day: 0 }, look: null, name: '', island: null, visitDay: null, photos: {}, duo: { told: 0, day: null }, friends: {}, seen: {} };
}

/** Lê a gravação. Uma gravação estragada ou de outra versão dá um jogo novo. */
export function parseSave(text) {
  try {
    const data = JSON.parse(text);
    if (data?.version !== VERSION) return newSave();
    return { ...newSave(), ...data };
  } catch {
    return newSave();
  }
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    return parseSave(storage.getItem(KEY));
  } catch {
    return newSave(); // armazenamento bloqueado pelo browser
  }
}

export function writeSave(save, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function clearSave(storage = globalThis.localStorage) {
  try {
    storage.removeItem(KEY);
  } catch {
    // sem armazenamento não há nada para apagar
  }
}

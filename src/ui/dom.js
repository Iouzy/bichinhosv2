/** Cria um elemento: `el('p.nota', { title }, filhos...)`. Texto entra sempre como texto. */
export function el(spec, props = {}, ...kids) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag);
  node.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'style') node.style.cssText = v;
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return node;
}

/** Botão com `onclick` e classes `a.b`. */
export const button = (label, onclick, cls = '', props = {}) => el(`button.${cls || 'botao'}`, { type: 'button', onclick, ...props }, label);

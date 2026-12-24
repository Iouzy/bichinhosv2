// Junta a pasta dist/ num só ficheiro HTML (letras incluídas): node scripts/single-file.mjs saida.html
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const out = process.argv[2] ?? 'dist/jogo.html';
const files = readdirSync('dist/assets');
const read = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => readFileSync(`dist/assets/${f}`, 'utf8')).join('\n');
const css = read('.css').replace(/url\(([^)]+?\.woff2)\)/g, (_, path) => {
  const data = readFileSync(`dist/assets/${path.replace(/['"]/g, '').split('/').pop()}`);
  return `url(data:font/woff2;base64,${data.toString('base64')})`;
});
const js = read('.js').replaceAll('</script', '<\\/script');
const html = readFileSync('dist/index.html', 'utf8')
  .replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace(/\s*<link rel="stylesheet"[^>]*>/, '')
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace('</body>', () => `<script type="module">${js}</script></body>`);
writeFileSync(out, html);
console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);

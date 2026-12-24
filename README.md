# Bichinhos: Ilha do Novelo

Jogo 3D aconchegante de bichos. Chegas a uma ilha, encontras um gatinho numa caixa de cartão e, com paciência, ganhas a confiança de outros animais que vêm viver contigo.

Feito de raiz com [Three.js](https://threejs.org). Modelos, texturas, música e efeitos são todos gerados em código.

```sh
npm install
npm run dev     # http://localhost:5173
npm run build   # pasta dist/, estática
npm test
```

| Ação | Teclado e rato | Toque |
| --- | --- | --- |
| Andar | WASD ou setas (Shift corre) | polegar esquerdo |
| Olhar à volta | mexer o rato (Esc solta-o, um clique volta a prendê-lo) | polegar direito |
| Aproximar | roda do rato | dois dedos |
| Fazer coisas | E, ou 2, 3, 4… | botões em baixo |
| Mochila, oficina, diário, mapa, guarda-roupa | B, C, J, M, G | botões em cima |

Na morada, `?novo` começa um jogo novo e `?qualidade=baixa` usa gráficos mais leves. O jogo grava no browser.

A ligação entre os módulos está em [docs/CONTRATO.md](docs/CONTRATO.md).

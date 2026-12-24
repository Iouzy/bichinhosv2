# Servidor das visitas

`visitas.js` corre num Worker da Cloudflare e só passa mensagens entre quem está na mesma ilha. O jogo procura-o em `visitas/`, ao lado da página: se a página está em `/ilha/`, o caminho é `/ilha/visitas/`.

- Binding: `VISITAS`, classe `Visitas`, com SQLite (`new_sqlite_classes`).
- No Worker: `export { Visitas }` e, antes dos ficheiros estáticos, `const reply = await visitas(request, env, '/ilha/visitas/'); if (reply) return reply;`.
- Guarda apenas a chave de quem abriu cada código, e esquece-a ao fim de 90 dias.
- Limites: 3 visitas por ilha, 40 mensagens por segundo por pessoa, só a partir do próprio site.

Para experimentar sem servidor, abre dois separadores do mesmo browser com `?rede=local`.

# Arquitectura e notas técnicas

## Modelo de dados (4 colecções)

Em modo partilhado cada colecção é uma colecção do `db` do runtime Claude; em modo local é uma chave
dentro de um único objecto em `localStorage` (`raillink_v2`). Cada documento tem `id` (também é o id do documento).

| Colecção | Campos |
|---|---|
| `trains` | `id` (n.º do comboio), `t` tipo, `o` origem, `d` destino, `pp` partida prevista, `pr` partida real, `cp` chegada prevista, `cr` chegada real (datas `YYYY-MM-DDTHH:mm`, hora local sem fuso) |
| `requests` | `id`, `n` (AV-XXXX), `tr` comboio, `f` da estação, `p` para a estação, `r` estação a quem se pede, `h` hora pretendida, `e` Pendente/Autorizado/Recusado, `o` observações, `ts` |
| `crossings` | `id`, `a`, `b` comboios, `e` estação/desvio, `h` hora, `pr` "A" ou "B" (prioridade), `s` Previsto/Realizado |
| `alerts` | `id`, `tipo` (avanco/cruzamento/partida/chegada), `msg`, `para` estação destino ou "", `ref` id relacionado, `req` (true = pedido que faz tocar), `ts`, `by` (id da aba emissora), `ack` |

## Fluxo de alertas

1. Uma acção (`actions.js` ou `main.js`) chama `alerta(...)` → `put("alerts", …)`.
2. Em modo partilhado, os outros aparelhos recebem o documento por `onSnapshot` (`store.js`, só o `docChanges` do tipo `added`, com `by` diferente do próprio e `ts` recente) e chamam `onAlert`.
3. `onAlert`: se o posto é CCO → bip + toast + notificação do navegador; se é a estação destino e `req` → toque + toast.
4. `pend()` lista os pedidos por atender da estação actual; `updRing()` mantém o toque a repetir (4 s) enquanto houver algum. `ack`/`decide` retiram o toque.
5. Em modo local não há outros aparelhos: `alerta()` chama `onAlert` directamente (útil para testar). Só `alerta()` o faz — gravar/atender um alerta já existente não volta a tocar.
6. `prune()` mantém no máximo `MAX_ALERTS` (200) alertas.

## Ligação ao db do Claude

`main.js` chama `claude.use("db")`. Se devolver `null` (ou `claude` não existir, como num servidor local), a app mantém o `localStorage`. Publicar com `capabilities: {"db": {}}`. Esta ligação é específica da plataforma Claude e **não existe fora dela**.

## Riscos e limitações conhecidos

- A autenticação é local (ver `docs/AUTH.md`): organiza permissões mas não protege dados contra quem controla o navegador. As regras por defeito do `db` partilhado continuam a permitir escrita a quem tiver permissão de contribuir, independentemente do perfil da app.
- Escrita *last-write-wins* por documento. A 2.ª decisão sobre um avanço já decidido é bloqueada localmente, mas duas decisões simultâneas em aparelhos diferentes ainda podem colidir.
- `alerts` é limitado a 200 por `prune()` (só se mostram os 60 mais recentes); a poda só remove na base partilhada se o utilizador tiver permissão de escrita.
- Horas usam o relógio e fuso do dispositivo. Valida-se chegada prevista > partida prevista ao registar, mas não a hora real face à prevista.
- Um cruzamento não faz tocar a estação onde ocorre; só o CCO é avisado.
- O campo “Sentido” (Lobito → Luau) existiu numa versão anterior e foi retirado do formulário.
- *Scripts* globais e HTML por *strings* (agora com `esc()` em todos os dados e *event delegation*): simples, mas sem testes automáticos no repositório e sensível à ordem de carregamento.
- `alert()`, `confirm()` e `prompt()` não funcionam em Artifacts publicados; use `warn()`/`toast()` e `confirmar()` (utils.js).

## Sugestões para continuação (não implementadas)

Backend próprio com autenticação e perfis; módulos ES ou *framework*; edição de registos; deteção de conflitos entre comboios na mesma secção; notificações *push* reais; relatórios/exportação; testes automáticos.

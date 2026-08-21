# Tasks: Observabilidade e higiene do frontend

> feature: observabilidade-do-frontend

## T-001 — Injeção do DSN no build [concluida]
- Refs: US-008, AC-021, AC-022
- Arquivos: scripts/inject-build-env.mjs, src/build-env/inject.mjs, src/build-env/inject.d.mts, src/build-env/inject.spec.ts, package.json
- Notas: Script de pré-build que substitui a linha `sentryDsn` de
  `src/environments/environments.prod.ts` pelo valor de `SENTRY_DSN` quando a
  variável existe. Sem a variável, **não toca no arquivo** — build local não
  pode corromper a configuração (AC-022).
  Encadeado no `package.json` como `prebuild`, que o npm executa sozinho antes
  do `build`. É o que finalmente torna verdadeiro o comentário que já estava
  no arquivo.
  A substituição é por expressão regular ancorada na chave, não por posição de
  linha — o arquivo muda com o tempo.

## T-002 — Falta de monitoramento denunciada em produção [concluida]
- Refs: US-008, AC-023, AC-024
- Arquivos: src/app/core/reporters/sentry.reporter.ts, src/app/core/reporters/sentry.reporter.spec.ts
- Notas: `initialize` passa a receber o ambiente e, quando não há DSN em
  produção, registra `console.error` em vez de `console.warn`. Fora de
  produção continua discreto (AC-024).
  Não lançar exceção: derrubar o app por falta de monitoramento seria pior que
  o problema que se quer resolver.

<!--
  A remoção da criptografia decorativa e do console.log foram feitas nesta
  mesma entrega, mas não figuram como tarefa: viraram os princípios P-003 e
  P-004 da constituição, onde a verificação é estática e permanente. Tarefa
  fecha uma vez; princípio recusa a reintrodução para sempre.
-->

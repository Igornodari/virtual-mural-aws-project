# Spec: Observabilidade e higiene do frontend

> feature: observabilidade-do-frontend
> status: rascunho

## Contexto

Três problemas do frontend que compartilham a mesma raiz: coisas que parecem
estar funcionando e não estão.

**O Sentry não reporta nada em produção.** `environments.prod.ts` tem
`sentryDsn: ''` com o comentário *"Configure: variável de ambiente SENTRY_DSN
no Vercel"*. Só que o Angular embute esse arquivo no momento do build —
variável definida no painel da Vercel nunca chega até ele. O comentário
descreve um mecanismo que não existe. Pior: quando o DSN falta, o
`SentryReporter` emite um `console.warn` e segue em silêncio, então nada
denuncia a falha. O backend está instrumentado; o frontend é cego.

**A criptografia do navegador é decorativa.** `CryptoService` gera a chave AES
com `Math.random()` e guarda no **mesmo** `localStorage` onde fica o texto
cifrado. Quem tem acesso a um tem acesso ao outro. Proteção real: nenhuma — e
a aparência de proteção é pior que a ausência dela, porque convida a guardar
o que não deveria estar ali. Verificação no código: `LocalStorageService`, seu
único consumidor, **não é usado por nenhum arquivo do projeto**. Os dois são
código morto.

**Há dado de usuário no console em produção.** `base.component.ts:96` imprime
o objeto do condomínio a cada mudança.

## Histórias

### US-008 — A plataforma enxerga os erros do frontend em produção

Como responsável pela plataforma, quero que erro de usuário em produção chegue
ao Sentry, para não descobrir problema pelo relato do morador.

#### AC-021 — O DSN informado no build chega ao Sentry

- **Dado** um build de produção com a variável de ambiente `SENTRY_DSN` definida
- **Quando** o build é gerado
- **Então** o valor da variável passa a constar na configuração de produção do
  app, e o Sentry inicializa com ele

#### AC-022 — Build sem DSN não sobrescreve o valor existente

- **Dado** um build sem a variável `SENTRY_DSN` definida
- **Quando** o build é gerado
- **Então** a configuração de produção permanece exatamente como estava, sem
  ser esvaziada nem corrompida

#### AC-023 — Ausência de monitoramento em produção é denunciada

- **Dado** o app rodando em produção sem DSN configurado
- **Quando** o Sentry é inicializado
- **Então** a falta de monitoramento é registrada como erro, e não como aviso
  discreto — em produção, ficar cego é defeito, não detalhe

#### AC-024 — Fora de produção a ausência de DSN continua silenciosa

- **Dado** o app rodando em desenvolvimento sem DSN
- **Quando** o Sentry é inicializado
- **Então** nenhum erro é registrado, porque não ter monitoramento em
  desenvolvimento é o esperado

## Onde foram parar os outros dois problemas

A criptografia decorativa e o `console.log` **não viraram critério de aceite**.
Os dois são verificação estática — "este padrão não pode existir no código" — e
para essa classe a constituição é o lugar certo: `P-003` proíbe `crypto-js` em
`src/**`, `P-004` proíbe `console.log` em `src/app/**`.

A escolha não é de estilo. Um teste unitário provaria a remoção **hoje**; o
princípio recusa a **reintrodução**, em qualquer arquivo, para sempre — e o
audit cobra isso em toda execução. Os dois foram removidos nesta feature e a
constituição é quem mantém removidos.

Nota sobre o alcance de `P-004`: o `console.log` de `src/server.ts` continua e
está explicitamente fora da regra. É o log de inicialização do servidor SSR —
saída operacional do processo, não dado de morador. O critério original dizia
"nenhum `console.log` no código de produção", o que era amplo demais e teria
condenado esse log legítimo.

## Fora de escopo

- Configurar o `SENTRY_DSN` do backend, que é variável de ambiente no Railway
  e não depende de código.
- Escolher e contratar o plano do Sentry.
- Substituir o `LocalStorageService` por outro mecanismo: como ele não tinha
  nenhum consumidor, não havia o que substituir.
- Revisar `console.warn` e `console.error`, que são legítimos.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-016 | O DSN do Sentry não é segredo. Ele é desenhado para viajar no pacote do navegador de todo site que usa Sentry — commitá-lo é prática normal, diferente de uma chave secreta. | confirmada | Comportamento documentado do Sentry |
| ASM-017 | Nada depende de `LocalStorageService`. Verificado por busca em `src/` e `e2e/`: a única ocorrência é a própria declaração da classe. | confirmada | Verificado no código |
| ASM-018 | Injetar o DSN no arquivo de ambiente durante o build é preferível a criar um arquivo gerado à parte. Mantém uma fonte só de configuração e não exige mudar como o app lê o valor. | aberta | — |
| ASM-019 | O `console.warn` do Sentry hoje não é visto por ninguém em produção, então elevá-lo a erro é o que faz a falha aparecer — via o próprio `GlobalErrorHandler` e via os logs do navegador. | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-013 | Qual é o DSN do projeto no Sentry? Sem ele, o mecanismo fica pronto mas o monitoramento continua desligado — falta só o valor. | aberta | — |
| Q-014 | O build deve **falhar** quando `SENTRY_DSN` não está definido num build de produção? Falhar garante que ninguém publique cego, mas trava quem só quer gerar um build local. | aberta | — |

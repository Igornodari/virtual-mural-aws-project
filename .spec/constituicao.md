# Constituição — v1.1.0

<!--
  Princípios inegociáveis do projeto. Não são estilo: são restrições.
  P-xxx = princípio (código de rastreio, como US/AC/T).
  Níveis: [DEVE] obrigatório · [RECOMENDADO] forte · [PODE] permitido/explícito.
  Todo [DEVE] precisa de verificação executável — senão o audit acusa
  "princípio sem verificação" (PRINCIPIO_SEM_VERIFICACAO). Formatos:
    - verificação(gate): satisfeita pelo próprio audit (só p/ princípios "meta")
    - verificação(teste): @principle:P-xxx
    - verificação(proibido): `regex` em `glob`
    - verificação(obrigatório): `regex` em `glob`
-->

## P-001 [DEVE] Todo requisito tem prova executável

Nenhuma feature é declarada pronta sem o audit em modo CI sair limpo (exit 0).
Este princípio é verificado pelo próprio mecanismo do audit (AC_SEM_TESTE,
AC_SEM_PROVA, TASK_CONCLUIDA_SEM_PROVA) — não precisa de teste extra seu.

- verificação(gate): intrínseca ao audit

## P-002 [RECOMENDADO] Segredos nunca em código

Chaves e senhas vêm de variáveis de ambiente, nunca hard-coded.

- verificação(proibido): `(api[_-]?key|senha|password)\s*[:=]\s*['"][^'"]{8,}` em `src/**/*.ts`

## P-003 [DEVE] Sem criptografia de fachada no navegador

Nada de cifrar dado no navegador com chave que vive no próprio navegador. Se a
chave está no mesmo lugar que o texto cifrado, quem alcança um alcança o outro —
a proteção é zero e a aparência de proteção é pior que a ausência dela, porque
convida a guardar no cliente o que não deveria estar ali.

O que precisa de sigilo fica no servidor.

- verificação(proibido): `crypto-js` em `src/**/*.ts`

## P-004 [DEVE] Dado de usuário não vai para o console

`console.log` não sobrevive à revisão no código do app. Ele vaza dado de morador
para o console de quem estiver na máquina, e some no ruído em vez de virar
sinal de verdade.

Para diagnóstico use `console.warn` ou `console.error`, que o Sentry captura.
O log de inicialização do servidor SSR (`src/server.ts`) está fora desta regra:
é saída operacional do processo, não dado de usuário.

- verificação(proibido): `console\.log` em `src/app/**/*.ts`

/**
 * Executor da injeção de configuração no build.
 *
 * Roda como `prebuild`, antes do compilador olhar para os arquivos de
 * ambiente. A lógica pura mora em `src/build-env/inject.mjs` — lá ela fica ao
 * alcance do runner de testes do Angular, que só enxerga abaixo de `src/`.
 *
 * Por que isto existe: o Angular embute `environments.prod.ts` no momento do
 * build, então variável definida no painel da Vercel nunca chegava até lá. O
 * comentário no arquivo prometia um mecanismo que não existia, e o Sentry do
 * frontend ficou desligado em produção sem ninguém notar.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { injetar } from '../src/build-env/inject.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));

const ARQUIVO_PROD = resolve(
  AQUI,
  '..',
  'src',
  'environments',
  'environments.prod.ts',
);

const original = readFileSync(ARQUIVO_PROD, 'utf-8');
const { conteudo, aplicadas } = injetar(original);

if (aplicadas.length === 0) {
  console.log(
    '[build-env] nenhuma variável de ambiente para injetar — ' +
      'arquivo de produção mantido como está',
  );
} else {
  writeFileSync(ARQUIVO_PROD, conteudo, 'utf-8');
  console.log(`[build-env] injetado no build: ${aplicadas.join(', ')}`);
}

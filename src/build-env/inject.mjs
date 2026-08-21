/**
 * Lógica pura da injeção de configuração de build.
 *
 * Por que isto existe: o Angular embute `environments.prod.ts` no momento do
 * build. Variável definida no painel da Vercel NÃO chega até esse arquivo — o
 * comentário que havia lá prometia um mecanismo que não existia, e por isso o
 * Sentry do frontend ficou desligado em produção sem ninguém notar.
 *
 * Mora em src/ para ficar ao alcance do runner de testes do Angular, que só
 * enxerga arquivos abaixo dessa pasta. Quem executa é scripts/inject-build-env.mjs.
 *
 * Regra principal: sem a variável definida, o arquivo NÃO é tocado. Build
 * local nunca corrompe a configuração commitada.
 */

/** Chaves injetáveis: nome da variável de ambiente → chave no arquivo. */
export const CHAVES_INJETAVEIS = {
  SENTRY_DSN: 'sentryDsn',
};

/**
 * Substitui o valor de uma chave string no conteúdo do arquivo de ambiente.
 *
 * A âncora é a própria chave, não a posição da linha — o arquivo muda com o
 * tempo e uma âncora posicional quebraria em silêncio.
 *
 * @returns o conteúdo alterado, ou o original quando a chave não foi achada.
 */
export function substituirChave(conteudo, chave, valor) {
  const padrao = new RegExp(`(\\b${chave}\\s*:\\s*)(['"\`])(.*?)\\2`, 's');

  if (!padrao.test(conteudo)) {
    return { conteudo, alterado: false };
  }

  const escapado = String(valor).replace(/'/g, "\\'");
  return {
    conteudo: conteudo.replace(padrao, `$1'${escapado}'`),
    alterado: true,
  };
}

/**
 * Aplica as variáveis de ambiente presentes ao conteúdo do arquivo.
 *
 * Variável ausente ou vazia é ignorada — nunca esvazia o que já estava lá.
 */
export function injetar(conteudo, env = process.env) {
  const aplicadas = [];
  let atual = conteudo;

  for (const [nomeEnv, chave] of Object.entries(CHAVES_INJETAVEIS)) {
    const valor = env[nomeEnv];
    if (!valor) continue;

    const resultado = substituirChave(atual, chave, valor);
    if (resultado.alterado) {
      atual = resultado.conteudo;
      aplicadas.push(chave);
    }
  }

  return { conteudo: atual, aplicadas };
}

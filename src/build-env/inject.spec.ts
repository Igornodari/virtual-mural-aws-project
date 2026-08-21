import { describe, expect, it } from 'vitest';
import { injetar, substituirChave } from './inject.mjs';

/**
 * Feature observabilidade-do-frontend.
 *
 * O Angular embute environments.prod.ts no build, então variável definida no
 * painel da Vercel nunca chegava até lá — e o Sentry do frontend ficou
 * desligado em produção sem ninguém notar. Este é o mecanismo que fecha isso.
 */

const ARQUIVO_EXEMPLO = `export const environment = {
  production: true,
  apiBaseUrl: 'https://api.exemplo.app/api/v1',
  version: '0.0.1',
  sentryDsn: '',  // Configure: variável de ambiente SENTRY_DSN
  aws: {
    region: 'sa-east-1',
  },
};
`;

describe('injeção de configuração no build', () => {
  it('coloca o DSN da variável de ambiente no arquivo de produção @spec:AC-021', () => {
    const { conteudo, aplicadas } = injetar(ARQUIVO_EXEMPLO, {
      SENTRY_DSN: 'https://abc123@o1.ingest.sentry.io/456',
    });

    expect(conteudo).toContain(
      "sentryDsn: 'https://abc123@o1.ingest.sentry.io/456'",
    );
    expect(aplicadas).toEqual(['sentryDsn']);
  });

  it('preserva as demais chaves ao injetar @spec:AC-021', () => {
    const { conteudo } = injetar(ARQUIVO_EXEMPLO, {
      SENTRY_DSN: 'https://abc123@o1.ingest.sentry.io/456',
    });

    expect(conteudo).toContain("apiBaseUrl: 'https://api.exemplo.app/api/v1'");
    expect(conteudo).toContain('production: true');
    expect(conteudo).toContain("region: 'sa-east-1'");
  });

  it('ancora na chave e não na posição da linha @spec:AC-021', () => {
    const reordenado = `export const environment = {
  sentryDsn: '',
  production: true,
};
`;
    const { conteudo } = injetar(reordenado, { SENTRY_DSN: 'https://x@y/1' });

    expect(conteudo).toContain("sentryDsn: 'https://x@y/1'");
    expect(conteudo).toContain('production: true');
  });

  it('não altera nada quando a variável não está definida @spec:AC-022', () => {
    const { conteudo, aplicadas } = injetar(ARQUIVO_EXEMPLO, {});

    expect(conteudo).toBe(ARQUIVO_EXEMPLO);
    expect(aplicadas).toEqual([]);
  });

  it('não esvazia o valor existente quando a variável vem vazia @spec:AC-022', () => {
    const comValor = ARQUIVO_EXEMPLO.replace(
      "sentryDsn: ''",
      "sentryDsn: 'https://ja-configurado@o1.ingest.sentry.io/9'",
    );

    const { conteudo } = injetar(comValor, { SENTRY_DSN: '' });

    expect(conteudo).toContain(
      "sentryDsn: 'https://ja-configurado@o1.ingest.sentry.io/9'",
    );
  });

  it('devolve o conteúdo intacto quando a chave não existe @spec:AC-022', () => {
    const semChave = 'export const environment = { production: true };';
    const resultado = substituirChave(semChave, 'sentryDsn', 'https://x@y/1');

    expect(resultado.alterado).toBe(false);
    expect(resultado.conteudo).toBe(semChave);
  });
});

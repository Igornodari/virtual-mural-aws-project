/**
 * Tipos da lógica de injeção de configuração de build.
 *
 * O arquivo é `.mjs` porque roda sob o node puro no `prebuild`, antes de
 * qualquer compilação — TypeScript ainda não está disponível nesse momento.
 */

export declare const CHAVES_INJETAVEIS: Record<string, string>;

export declare function substituirChave(
  conteudo: string,
  chave: string,
  valor: string,
): { conteudo: string; alterado: boolean };

export declare function injetar(
  conteudo: string,
  env?: Record<string, string | undefined>,
): { conteudo: string; aplicadas: string[] };

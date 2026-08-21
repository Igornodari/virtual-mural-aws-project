import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SentryReporter } from './sentry.reporter';

/**
 * Feature observabilidade-do-frontend.
 *
 * O DSN de produção estava vazio e a ausência era anunciada por um
 * console.warn que ninguém via — o frontend ficou cego sem denúncia.
 */

describe('SentryReporter', () => {
  let erro: ReturnType<typeof vi.spyOn>;
  let aviso: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    SentryReporter._reset();
    erro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    SentryReporter._reset();
  });

  it('registra erro quando falta DSN em produção @spec:AC-023', () => {
    SentryReporter.initialize(undefined, 'production');

    expect(erro).toHaveBeenCalledTimes(1);
    expect(String(erro.mock.calls[0][0])).toContain('PRODUÇÃO');
    expect(SentryReporter.isEnabled()).toBe(false);
  });

  it('não derruba o app quando falta DSN em produção @spec:AC-023', () => {
    // Ficar sem monitoramento é ruim; derrubar o app por isso seria pior.
    expect(() => SentryReporter.initialize(undefined, 'production')).not.toThrow();
  });

  it('mantém aviso discreto fora de produção @spec:AC-024', () => {
    SentryReporter.initialize(undefined, 'development');

    expect(erro).not.toHaveBeenCalled();
    expect(aviso).toHaveBeenCalledTimes(1);
  });

  it('não reclama quando o DSN está presente @spec:AC-024', () => {
    SentryReporter.initialize('https://abc@o1.ingest.sentry.io/1', 'production');

    expect(erro).not.toHaveBeenCalled();
  });

  it('capture é inofensivo quando não inicializado @spec:AC-023', () => {
    expect(() => SentryReporter.capture(new Error('qualquer'))).not.toThrow();
  });
});

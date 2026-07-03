import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptors,
  HttpClient,
} from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ErrorHandler } from '@angular/core';
import { Router } from '@angular/router';

import { errorInterceptor } from './error.interceptor';
import { SnackBarService } from '../../services/snack-bar.service';

describe('errorInterceptor', () => {
  let httpMock: HttpTestingController;
  let httpClient: HttpClient;
  let snackBarSpy: { error: ReturnType<typeof vi.fn> };
  let errorHandlerSpy: { handleError: ReturnType<typeof vi.fn> };
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    snackBarSpy = { error: vi.fn() };
    errorHandlerSpy = { handleError: vi.fn() };
    routerSpy = { navigate: vi.fn().mockResolvedValue(true) };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: SnackBarService, useValue: snackBarSpy },
        { provide: ErrorHandler, useValue: errorHandlerSpy },
        { provide: Router, useValue: routerSpy },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    httpClient = TestBed.inject(HttpClient);
  });

  afterEach(() => httpMock.verify());

  it('delega o erro ao ErrorHandler (que centraliza log e feedback)', () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    httpClient.get('/api/data').subscribe({ error: () => {} });
    httpMock
      .expectOne('/api/data')
      .flush('Error', { status: 500, statusText: 'Server Error' });
    expect(errorHandlerSpy.handleError).toHaveBeenCalled();
  });

  it('re-lança o erro após tratar', () => {
    let thrownError: unknown;
    httpClient.get('/api/data').subscribe({ error: (e) => (thrownError = e) });
    httpMock
      .expectOne('/api/data')
      .flush('Forbidden', { status: 403, statusText: 'Forbidden' });
    expect(thrownError).toBeTruthy();
  });

  it('não exibe snackbar próprio — o feedback é decidido pelo GlobalErrorHandler', () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    httpClient.get('/api/data').subscribe({ error: () => {} });
    httpMock
      .expectOne('/api/data')
      .flush(
        { message: 'Falha ao processar' },
        { status: 400, statusText: 'Bad Request' },
      );
    expect(snackBarSpy.error).not.toHaveBeenCalled();
  });

  it('redireciona para /login em 401', () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    httpClient.get('/api/data').subscribe({ error: () => {} });
    httpMock
      .expectOne('/api/data')
      .flush(
        { message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' },
      );
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    expect(snackBarSpy.error).not.toHaveBeenCalled();
  });
});

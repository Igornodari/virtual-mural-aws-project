import {
  APP_INITIALIZER,
  ApplicationConfig,
  LOCALE_ID,
  importProvidersFrom,
  ErrorHandler,
} from '@angular/core';

import { registerLocaleData } from '@angular/common';
import localePtBr from '@angular/common/locales/pt';
import localePtBrExtra from '@angular/common/locales/extra/pt';

import {
  HttpClient,
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';

import { provideRouter } from '@angular/router';

import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';

import {
  TranslateLoader,
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';

import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';

import { ThemeService } from './core/services/theme.service';
import { GlobalErrorHandler } from './core/handlers/global-error.handler';

import { authInterceptor } from './core/interceptors/auth/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading/loading.interceptor';
import { errorInterceptor } from './core/interceptors/errors/error.interceptor';

import { AppTranslateLoader } from './shared/helpers/translate-loader.helper';
import { responseFeedbackInterceptor } from './core/interceptors/response/response-feedback.interceptor';
import { requestInterceptor } from './core/interceptors/request/request.interceptor';
import { provideEnvironmentNgxMask } from 'ngx-mask';

registerLocaleData(localePtBr, 'pt-BR', localePtBrExtra);

/**
 * Glifo do WhatsApp em `currentColor` (herda a cor do botão). O Material
 * Icons não possui um ícone de marca "whatsapp"; usar `<mat-icon>whatsapp` cai
 * na renderização da ligadura como texto cru, o que desalinhava o botão de
 * contato. Registramos este SVG e usamos `<mat-icon svgIcon="whatsapp">`.
 */
const WHATSAPP_SVG_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M17.6 6.32A7.85 7.85 0 0 0 12 4a7.94 7.94 0 0 0-6.9 11.9L4 20l4.2-1.1a7.9 7.9 0 0 0 3.8 1h.01a7.94 7.94 0 0 0 5.59-13.58zM12 18.5h-.01a6.6 6.6 0 0 1-3.35-.92l-.24-.14-2.5.65.67-2.43-.16-.25A6.59 6.59 0 1 1 12 18.5zm3.61-4.94c-.2-.1-1.17-.58-1.35-.64s-.31-.1-.44.1-.5.63-.62.76-.23.15-.43.05a5.4 5.4 0 0 1-1.6-.98 6 6 0 0 1-1.1-1.38c-.12-.2 0-.3.09-.4l.3-.35a1.3 1.3 0 0 0 .2-.34.37.37 0 0 0 0-.35c-.05-.1-.44-1.06-.6-1.45s-.32-.33-.44-.34h-.38a.72.72 0 0 0-.52.24 2.18 2.18 0 0 0-.68 1.62 3.79 3.79 0 0 0 .79 2 8.7 8.7 0 0 0 3.32 2.93c.46.2.83.32 1.11.41a2.68 2.68 0 0 0 1.23.08 2 2 0 0 0 1.32-.93 1.65 1.65 0 0 0 .11-.93c-.05-.08-.18-.13-.38-.23z"/></svg>`;

/** Registra ícones SVG customizados (marca) no MatIconRegistry. */
const registerAppIcons =
  (iconRegistry: MatIconRegistry, sanitizer: DomSanitizer) => () => {
    iconRegistry.addSvgIconLiteral(
      'whatsapp',
      sanitizer.bypassSecurityTrustHtml(WHATSAPP_SVG_ICON),
    );
  };

export const HttpLoaderFactory = (http: HttpClient) =>
  new AppTranslateLoader(http, {
    // Caminho ABSOLUTO: o PWA instalado abre em /mural/customer (start_url) e um
    // caminho relativo './assets/...' resolveria para /mural/assets/... (404),
    // quebrando as traduções no mobile. O absoluto sempre acerta /assets/i18n.
    prefix: '/assets/i18n/',
    parts: ['common', 'enums', 'header', 'home', 'login', 'sidebar', 'app', 'notifications'],
  });

const provideTranslation = () => ({
  loader: {
    provide: TranslateLoader,
    useFactory: HttpLoaderFactory,
    deps: [HttpClient],
  },
});

const initializeLanguage = (translate: TranslateService) => () => {
  translate.addLangs(['pt', 'en']);
  translate.setDefaultLang('pt');

  let storedLang: string | null = null;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      storedLang = window.localStorage.getItem('LANGUAGE');
    }
  } catch (_e) {
    // Ignorar erro se localStorage não estiver disponível
  }

  const browserLang = translate.getBrowserLang();

  const selected =
    storedLang === 'en' || storedLang === 'pt'
      ? storedLang
      : browserLang === 'en'
        ? 'en'
        : 'pt';

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem('LANGUAGE', selected);
    }
  } catch (_e) {
    // Ignorar erro se localStorage não estiver disponível
  }

  return firstValueFrom(translate.use(selected));
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideEnvironmentNgxMask(),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        loadingInterceptor,
        requestInterceptor,
        authInterceptor,
        responseFeedbackInterceptor,
        errorInterceptor,
      ]),
    ),

    importProvidersFrom(TranslateModule.forRoot(provideTranslation())),

    {
      provide: ErrorHandler,
      useClass: GlobalErrorHandler,
    },

    {
      provide: LOCALE_ID,
      useValue: 'pt-BR',
    },

    {
      provide: APP_INITIALIZER,
      useFactory: initializeLanguage,
      deps: [TranslateService],
      multi: true,
    },

    {
      provide: APP_INITIALIZER,
      useFactory: (themeService: ThemeService) => () => themeService.theme(),
      deps: [ThemeService],
      multi: true,
    },

    {
      provide: APP_INITIALIZER,
      useFactory: registerAppIcons,
      deps: [MatIconRegistry, DomSanitizer],
      multi: true,
    },
  ],
};

export interface AppSettings {
  theme: string;
  sidenavOpened: boolean;
  sidenavCollapsed: boolean;
  boxed: boolean;
  activeTheme: string;
  language: 'pt' | 'en';
  cardBorder: boolean;
  navPos: 'side' | 'top';
}

export const defaults: AppSettings = {
  theme: 'light',
  sidenavOpened: true,
  sidenavCollapsed: false,
  boxed: false,
  cardBorder: false,
  activeTheme: 'orange_theme',
  language: 'pt',
  navPos: 'side',
};

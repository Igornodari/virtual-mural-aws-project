# Mural Virtual — Frontend

Aplicação Angular do **Mural Virtual de Condomínio**: o mural onde moradores
encontram serviços oferecidos por vizinhos prestadores, agendam e pagam pelo app.

Construída com **Angular 21** (standalone components + SSR), **Angular Material**,
autenticação via **AWS Cognito** e pagamento via **Stripe**. Publicada na **Vercel**.

O backend fica em [`virtual-mural-backend`](https://github.com/Igornodari/virtual-mural-backend).

---

## Documentação

| Documento | O que cobre |
|---|---|
| [`docs/arquiteturavisual.html`](docs/arquiteturavisual.html) | Mapa do sistema: módulos, fluxo de dados, infraestrutura e status por área |
| [`docs/visaogeral.html`](docs/visaogeral.html) | As camadas do frontend e do backend e os canais entre elas |
| [`docs/DEPLOY.html`](docs/DEPLOY.html) | Passo a passo de deploy no Railway e na Vercel |
| [`CI-CD-SETUP.md`](CI-CD-SETUP.md) | Git Flow, esteira de CI e proteção de branches |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Padrões de código, commits e pull requests |

---

## Rodando localmente

**Pré-requisitos:** Node.js 22+ e o backend rodando em `http://localhost:3001`
(é a porta que o `environments.ts` espera, não 3000).

```bash
npm install
npm start          # http://localhost:4200
```

Para apontar para outro ambiente, edite `src/environments/environments.ts` — os
valores são **embutidos no build**, não lidos de variáveis de ambiente.

### A pilha completa, com pagamento de mentira

Para exercitar o fluxo de ponta a ponta (agendar → pagar → cancelar com
estorno) sem mexer em dinheiro real:

**1. Banco e broker** — no repositório do backend:

```bash
docker compose up -d postgres rabbitmq
```

**2. Configuração do backend** — copie `.env.example` para `.env` e ajuste:

```bash
PORT=3001
DB_SYNC=true              # ver o aviso abaixo
CORS_ORIGIN=http://localhost:4200
STRIPE_SECRET_KEY=sk_test_...      # painel do Stripe em Test mode
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...    # vem do `stripe listen`, passo 4
```

Os valores do Cognito ficam como estão: **não há autenticação local**, o login
usa o mesmo pool do ambiente publicado.

> **`DB_SYNC=true` no local, e não `false`.** As migrations do projeto não
> constroem um banco do zero — não existe migration que crie as tabelas base, e
> a cadeia nem sequer é reexecutável (uma delas referencia uma coluna que outra
> removeu). Localmente o schema vem das entidades. Em produção segue `false`.

**3. Backend:**

```bash
npm install && npm run start:dev
```

**4. Webhook do Stripe** — este passo é o que costuma faltar. Sem ele o
pagamento nunca sai de `awaiting_payment`, porque é o webhook que confirma:

```bash
stripe login
stripe listen --forward-to localhost:3001/api/v1/stripe/webhook
```

O comando imprime um `whsec_...` — é ele que vai no `STRIPE_WEBHOOK_SECRET`.
Reinicie o backend depois de colar.

**5. Frontend** — aponte `environments.ts` para a chave publicável de teste e
suba com `npm start`.

Cartão de teste: `4242 4242 4242 4242`, qualquer validade futura e CVC.

### Scripts

| Comando | O que faz |
|---|---|
| `npm start` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Build de produção em `dist/aws-frontend/` |
| `npm run serve:prod` | Build de produção e serve estático em `:8080` |
| `npm test` | Testes unitários com Vitest |
| `npm run test:ci` | Testes uma vez, sem watch (usado na CI) |
| `npm run lint` | ESLint |
| `npm run serve:ssr:aws-frontend` | Serve o bundle SSR já compilado |

### Testes end-to-end

```bash
cp .env.e2e.example .env.e2e   # credenciais de um usuário de teste
npx playwright test
```

Cobrem quatro fluxos: autenticação, onboarding, agendamento e navegação.

---

## Arquitetura

```
src/app/
├── core/                    infraestrutura transversal
│   ├── guards/              authGuard · onboardingGuard · providerGuard
│   ├── interceptors/        auth (Bearer) · errors · loading · request · response
│   ├── services/            AuthService · OnboardingService · *ApiService
│   ├── handlers/            GlobalErrorHandler
│   └── reporters/           SentryReporter
├── features/                uma pasta por domínio, carregada sob demanda
│   ├── auth/                login · register · forgot-password · confirm-email · callback
│   ├── onboarding/          vínculo com o condomínio
│   ├── mural/
│   │   ├── customer/        mural do morador: listagem, filtros, detalhe do serviço
│   │   ├── provider/        área do prestador: serviços, analytics, Stripe Connect
│   │   └── appointments/    agenda com FullCalendar
│   ├── profile/             dados pessoais e modo prestador
│   ├── legal/               /termos e /privacidade (rotas públicas)
│   ├── payment/             retorno do Stripe (sucesso e cancelamento)
│   └── pages/not-found/     404
├── layout/                  FullComponent (autenticado) e BlankComponent (público)
└── shared/                  componentes, pipes, helpers e constantes reutilizáveis
```

### Decisões que valem conhecer antes de mexer

**Papéis.** Não existe `RoleGuard`. Todo usuário vinculado a um condomínio é
morador; ser prestador é uma flag opt-in (`isProvider`) ativada no perfil e
protegida pelo `providerGuard`. O modelo antigo de `roleInCondominium` foi
removido por migration — se encontrar referência a ele, é código morto.

**Perfil do usuário.** O `OnboardingService` é a fonte única de leitura do perfil.
Ele mantém cache com TTL de 10s e deduplica requisições em voo, porque guards e
componentes disparam juntos na mesma navegação e derrubavam o rate limit do
backend. **Não chame `GET /users/me` direto** — use `getProfile()`.

**Guards são experiência do usuário, não segurança.** A decisão real é sempre do
backend. Um guard que passa não significa que a API vai autorizar.

**Traduções.** Os JSONs de i18n são carregados com cache-busting (`?v=<versão>`)
e `/assets/*` é servido com `must-revalidate` no `vercel.json`. Isso não é
detalhe de estilo: sem os dois, o PWA guarda uma cópia antiga e as traduções
viram chaves no celular.

**Ícones.** Material Icons vêm do Google Fonts. A CSP no `vercel.json` precisa
liberar `fonts.googleapis.com` e `fonts.gstatic.com`, senão os ícones aparecem
como texto em produção.

---

## Integrações

| Serviço | Como entra no app |
|---|---|
| **AWS Cognito** | Via `aws-amplify`. Hosted UI e Google OAuth; o retorno cai em `/auth/callback`. O token JWT é injetado pelo `AuthInterceptor`. |
| **Backend REST** | `apiBaseUrl` em `environments`. Todas as chamadas passam pela cadeia de interceptors. |
| **Stripe** | `@stripe/stripe-js` com chave publicável. Cartão vai para Checkout hospedado; PIX exibe QR Code em diálogo. |
| **Web Push** | Service worker próprio (`public/sw-push.js`). A inscrição aguarda `serviceWorker.ready` — sem isso o Android lança `InvalidStateError`. |
| **Sentry** | `SentryReporter` + `GlobalErrorHandler`. ⚠️ Hoje o DSN de produção está vazio, então **erros em produção não são reportados**. |

---

## PWA

`public/manifest.webmanifest` com ícones de 8 tamanhos (incluindo maskable),
meta tags para iOS e um spinner inline no `index.html` que evita a tela branca
durante o bootstrap.

O service worker atual trata **apenas push** — não há cache offline. É o que
falta para o app ser instalável com qualidade e para empacotar como TWA na
Play Store.

---

## Estrutura de branches

`master` (produção) ← `develop` ← `feature/*`, `bugfix/*`, `chore/*`

A CI valida o nome da branch: PRs de branches fora desse padrão são rejeitados
antes de rodar lint e teste. Detalhes em [`CI-CD-SETUP.md`](CI-CD-SETUP.md).

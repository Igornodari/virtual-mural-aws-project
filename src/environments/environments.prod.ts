export const environment = {
  production: true,
  apiBaseUrl: 'https://mural-virtual-backend.up.railway.app/api/v1',
  version: '0.0.1',
  // Preenchido no build pelo prebuild (scripts/inject-build-env.mjs) a partir
  // da variável de ambiente SENTRY_DSN. Vazio aqui = sem monitoramento.
  sentryDsn: '',
  stripePublishableKey: 'pk_live_51Stc9CENa5vvo4XzQyZXR9vBGd3MWCQEhbmeUBi4rjO6aB7qAKemvCOywmIwHpFUsvFpyMH9nYvACWMSkXfKWl5J00gN0GxJDJ',
  aws: {
    region: 'sa-east-1',
    userPoolId: 'sa-east-1_NiMyy2V3k',
    userPoolWebClientId: '3m3i285a6d5tlje7h3p4t1ueu2',
    domain: 'sa-east-1nimyy2v3k.auth.sa-east-1.amazoncognito.com',
    redirectSignIn: 'https://virtual-mural-aws-project.vercel.app/auth/callback',
    redirectSignOut: 'https://virtual-mural-aws-project.vercel.app/',
  },
};

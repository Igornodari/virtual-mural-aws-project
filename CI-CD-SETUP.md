# CI/CD e Git Flow — Frontend

## Estrutura de branches

```
master        ← produção (protegida; merge apenas via PR)
develop       ← integração contínua
release/x.y.z ← preparação de release (criada a partir de develop)
feature/*     ← novas funcionalidades (criadas a partir de develop)
bugfix/*      ← correções em develop
hotfix/*      ← correções urgentes em produção (criadas a partir de master)
chore/*       ← tarefas técnicas, configuração, documentação
```

> A branch de produção chama-se **`master`**, não `main`. Os workflows disparam
> em `master` — usar `main` em script ou documentação não vai funcionar.

O `pr-validation.yml` **rejeita qualquer PR cuja branch de origem não siga esse
padrão**, e a checagem roda antes de lint e teste. Uma branch `claude/algo` ou
`minha-branch` falha imediatamente, sem executar mais nada.

---

## Fluxo de trabalho

### Nova feature

```bash
git checkout develop && git pull origin develop
git checkout -b feature/SCRUM-00-descricao-curta

# ... desenvolve ...

git commit -m "feat: descrição da mudança"
git push -u origin feature/SCRUM-00-descricao-curta
# PR: feature/* → develop
```

### Release

```bash
git checkout develop && git pull origin develop
git checkout -b release/1.5.0

# bump de versão no package.json
git commit -m "chore: bump version to 1.5.0"
git push -u origin release/1.5.0

# PR 1: release/1.5.0 → master    (a Vercel publica em produção)
# PR 2: release/1.5.0 → develop   (sincroniza de volta)

git checkout master && git pull
git tag -a v1.5.0 -m "Release v1.5.0"
git push origin v1.5.0            # dispara release.yml
```

### Hotfix

```bash
git checkout master && git pull origin master
git checkout -b hotfix/descricao-do-bug
git commit -m "fix: corrige bug urgente"
git push -u origin hotfix/descricao-do-bug

# PR 1: hotfix/* → master
# PR 2: hotfix/* → develop
```

---

## Pipelines

| Workflow | Dispara em | O que faz |
|---|---|---|
| `pr-validation.yml` | Qualquer PR (aberto, atualizado, reaberto) | Valida o nome da branch → lint → type check → testes |
| `ci-cd.yml` | Push em `develop`, `master` ou `release/**`; PR para `develop` | `npm ci` → lint → `npm run test:ci` → build de produção → publica o artefato do build |
| `release.yml` | Push de tag `v*.*.*` | Gera a release no GitHub |

### O deploy não está nesta esteira

**A publicação é feita pela integração da Vercel com o GitHub**, não pelo GitHub
Actions. A Vercel observa o repositório por conta própria: cada push em `master`
vira deploy de produção e cada PR ganha uma URL de pré-visualização.

Consequência prática: a esteira do Actions ficar verde **não** significa que o
deploy foi bem. E um deploy pode acontecer mesmo com a esteira vermelha, porque
são dois sistemas independentes. Para investigar problema de publicação, o lugar
é o painel da Vercel, não a aba Actions.

> Versões anteriores deste documento descreviam deploy em S3 com invalidação de
> CloudFront, além de secrets de AWS e uma política IAM. **Nada disso existe** na
> esteira atual — o frontend nunca foi publicado em S3. As seções foram removidas
> para não induzir a erro.

---

## Segredos

O workflow do frontend **não precisa de nenhum secret do GitHub** — ele só instala,
verifica e compila.

A configuração que o app carrega em produção fica em
`src/environments/environments.prod.ts`, **embutida no build**. Variável definida
no painel da Vercel não chega até esse arquivo. Se a URL da API, a chave publicável
do Stripe ou o DSN do Sentry precisam mudar, a mudança é no código, commitada.

| Valor | Onde vive | Sensível? |
|---|---|---|
| `apiBaseUrl` | `environments.prod.ts` | Não |
| `stripePublishableKey` (`pk_live_…`) | `environments.prod.ts` | Não — chave publicável é pública por desenho |
| `userPoolId`, `userPoolWebClientId` | `environments.prod.ts` | Não — identificadores públicos do Cognito |
| `sentryDsn` | `environments.prod.ts` | Não — mas hoje está **vazio**, então o frontend não reporta erro em produção |

Uma chave **secreta** (`sk_live_…`) nunca deve aparecer neste repositório. Vale
ligar um verificador de segredos na esteira para eliminar a classe do problema.

---

## Proteção de branches recomendada

**Settings → Branches → Add rule**

Para `master`:
- Exigir pull request antes do merge
- Exigir 1 aprovação
- Exigir os checks `Lint, Test & Build` e `Validate PR`
- Não permitir bypass

Para `develop`:
- Exigir pull request antes do merge
- Exigir os checks `Lint, Test & Build` e `Validate PR`

---

## Dívida conhecida na esteira

| Item | Situação |
|---|---|
| **Sem piso de cobertura** | Não há `coverageThreshold` configurado. A esteira aprova uma alteração que derruba a cobertura. |
| **Deploy fora do Actions** | Sem porta de qualidade antes da publicação: a Vercel publica independentemente do resultado da esteira. |
| **Sem verificador de segredos** | Nada impede que uma chave secreta seja commitada. |

Esses itens estão no plano de desenvolvimento, em `PLANO-DESENVOLVIMENTO.md`
no repositório do backend.

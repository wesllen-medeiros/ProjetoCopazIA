# CopazIA Backend

Backend NestJS do CopazIA, gerado a partir da base de configuração do HeraX (auth JWT, TypeORM, Docker, perfis e armazenamento). Inclui só o necessário para arrancar a API.

## Stack

- **Framework:** NestJS 10
- **Runtime:** Node.js 22+
- **Banco:** PostgreSQL 15 + TypeORM (schema `core`; o `copazIA-comercial` usa o mesmo banco no schema `comercial`)
- **Auth:** JWT (Passport) + perfis/recursos
- **HTTP:** Helmet, CORS por allowlist, Throttler

## Módulos

- `auth` — login, sessão, recuperação de senha
- `users` — utilizadores e foto de perfil
- `perfis` — RBAC (catálogo de recursos)
- `company` — perfil da empresa
- `configuracoes-plataforma` — SMTP e e-mail de redefinição
- `agent-config` — versões de configuração de agentes de IA

## Desenvolvimento local

1. Copie `.env.example` para `.env` e defina `JWT_SECRET` e as credenciais de seed.
2. Suba com Docker:

```bash
npm run docker:dev
```

A API fica em `http://localhost:3001`. O Postgres do compose usa a porta **5437** no host para não colidir com o HeraX (5436). Esse é o único Postgres do CopazIA: schema `core` (backend) e schema `comercial` (microserviço comercial).

3. Crie o administrador:

```bash
npm run docker:seed
```

## Produção (Cloud Run)

Projeto GCP **copazai** (`wesllenmedeiros10@gmail.com`), região `us-east1`.

```bash
# Git Bash / WSL
cp cloud-run/env.yaml.example cloud-run/env.yaml   # preencha DB_PASSWORD e JWT_SECRET
CLOUDSQL_INSTANCE=copazai:us-east1:NOME_DA_INSTANCIA npm run deploy:prod
```

O script cria Artifact Registry `copazia`, bucket `copazia-uploads` e publica o serviço `copazia-backend`.

## Scripts

```bash
npm run start:dev
npm run test
npm run test:e2e
npm run seed
npm run deploy:prod
```

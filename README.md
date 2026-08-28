# CopazIA

Plataforma de operação comercial e gestão interna da CopazIA: autenticação, empresa, agentes de IA, faturamento, comissões e painéis analíticos.

Depois do login, o utilizador entra no **Gerenciador de Processos** e escolhe o fluxo de trabalho — **Comercial** ou **Analytics**. A administração (utilizadores, perfis, empresa e configuração do agente) fica no painel da aplicação.

## O que a plataforma faz

- **Acesso e identidade** — login JWT, recuperação de senha, perfis e permissões por recurso (RBAC).
- **Empresa e agentes** — dados da empresa e versões de configuração do agente de IA.
- **Comercial** — importação de faturamento e pedidos, cadastro de vendedoras, metas e geração de comissões do período.
- **Analytics** — painéis de faturamento, evolução mensal, vendedoras, mix comercial e pedidos.

## Arquitetura

Serviços desacoplados. O browser fala só com o frontend; o Nginx (produção) ou o Vite (desenvolvimento) encaminham as APIs.

```text
                    ┌─────────────────────┐
                    │  copazIA-frontend   │  Nuxt 4  ·  :3000
                    │  /api  /api-comercial│
                    └──────────┬──────────┘
           ┌───────────────────┴───────────────────┐
           ▼                                       ▼
┌─────────────────────┐                 ┌─────────────────────┐
│  copazIA-backend    │  sessão JWT     │  copazIA-comercial  │
│  NestJS  ·  :3001   │◄────────────────│  NestJS  ·  :3002   │
│  schema core        │  GET /auth/me   │  schema comercial   │
└──────────┬──────────┘                 └──────────┬──────────┘
           │                                       │
           └──────────────┬────────────────────────┘
                          ▼
                 PostgreSQL 15  ·  banco copazia
                          :5437 (host)
```

O microserviço comercial **não** autentica sozinho: valida o Bearer no backend (`GET /auth/me`) e exige o recurso `comercial` (ou função `admin`).

## Mapa do repositório

| Pasta | Papel |
| --- | --- |
| [`copazIA-frontend`](./copazIA-frontend) | Interface Nuxt 4 (SPA). Proxy `/api` → backend e `/api-comercial` → comercial. |
| [`copazIA-backend`](./copazIA-backend) | API de identidade, utilizadores, empresa, perfis, SMTP e configuração de agentes. Cria a rede Docker `copazia-network` e o Postgres. |
| [`copazIA-comercial`](./copazIA-comercial) | Microserviço do módulo Comercial e Analytics (faturamento, pedidos, comissões, painéis). |
| [`copazIA-ms-template`](./copazIA-ms-template) | Boilerplate NestJS para novos microserviços (C-S-R-M, Docker, JWT). |
| [`agentes`](./agentes) | Skills e workflows que padronizam o desenvolvimento assistido por IA. |
| [`core`](./core) | Guias de GCP, Cloud SQL e SSH. |

## Stack

- **Frontend:** Nuxt 4, Vue 3, TypeScript, ECharts
- **Backend / comercial:** NestJS 10, TypeORM, Passport JWT
- **Banco:** PostgreSQL 15 (schemas `core` e `comercial` no mesmo banco)
- **Infra:** Docker Compose, Google Cloud Run (`us-east1`), Cloud SQL, Cloud Storage

## Como subir localmente

Pré-requisitos: Docker, Node.js 22+ e um ficheiro `.env` em cada serviço (copie de `.env.example`).

```bash
# 1. Identidade + Postgres (cria a rede copazia-network)
cd copazIA-backend
cp .env.example .env   # defina JWT_SECRET e o seed
npm run docker:dev
npm run docker:seed    # cria o administrador

# 2. Módulo Comercial
cd ../copazIA-comercial
cp .env.example .env
npm run docker:prod

# 3. Interface
cd ../copazIA-frontend
cp .env.example .env
npm run docker:prod
```

| Serviço | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend | http://localhost:3001 |
| Comercial | http://localhost:3002 |
| Postgres | localhost:5437 |

Ordem importa: o backend sobe primeiro (rede + API + banco). Detalhes, variáveis e deploy em Cloud Run estão nos READMEs de cada pasta.

## Padrões de código

Os serviços NestJS seguem o padrão **C-S-R-M** (Controller, Service, Repository, Mapper). As regras do time estão em [`agentes/skills`](./agentes/skills).

# CopazIA Frontend

Interface Nuxt 4 do CopazIA, gerada como serviço **desacoplado** do backend (mesmo padrão de infra do `hera-ms-template`: Docker multi-stage, Compose e rede do ecossistema).

O browser só fala com a origem do frontend. As chamadas `/api/*` vão para o `copazIA-backend` e `/api-comercial/*` para o microserviço `copazIA-comercial` (Vite em desenvolvimento, Nginx em produção).

Depois do login a aplicação abre **Processos** (`/processes`), no mesmo fluxo do Herax, para escolher o módulo.

## Stack

- **Framework:** Nuxt 4 + Vue 3 (`script setup`)
- **Auth:** JWT Bearer contra `copazIA-backend`
- **Infra:** Docker multi-stage (dev + build + Nginx de produção)
- **Rede:** `copazia-network` (criada pelo backend)

## Pré-requisito

O backend precisa estar no ar (ele cria a rede e a API). Para o módulo Comercial, suba também o microserviço:

```bash
cd ../copazIA-backend
npm run docker:dev

cd ../copazIA-comercial
npm run docker:prod
```

## Produção simulada (padrão)

Build estático + Nginx, **sem** bind-mount do código:

```bash
cp .env.example .env
npm run docker:prod
```

A aplicação fica em `http://localhost:3000`. O Nginx encaminha `/api` para `copazia-backend:3001` e `/api-comercial` para `copazia-comercial:3002`.

## Desenvolvimento

```bash
npm install
cp .env.example .env
npm run dev
```

Ou no Docker com hot-reload:

```bash
npm run docker:dev
```

## Produção (Cloud Run)

Projeto GCP **copazai**. Suba backend e comercial primeiro; o Nginx recebe as URLs `https://…run.app` em `API_UPSTREAM` e `COMERCIAL_API_UPSTREAM`.

```bash
npm run deploy:prod
```

Serviço: `copazia-frontend` (porta 80).

## Scripts

```bash
npm run docker:prod
npm run docker:dev
npm run docker:stop
npm run docker:logs
npm run deploy:prod
```

## Variáveis

| Variável | Uso |
| --- | --- |
| `NUXT_DEV_API_PROXY` | Alvo do proxy `/api` no `nuxt dev` |
| `NUXT_DEV_COMERCIAL_API_PROXY` | Alvo do proxy `/api-comercial` no `nuxt dev` |
| `API_UPSTREAM` | URL completa do backend (`http://copazia-backend:3001` no Docker, `https://…` no Cloud Run) |
| `COMERCIAL_API_UPSTREAM` | URL completa do microserviço Comercial |

# CopazIA Comercial

Microserviço **desacoplado** do módulo Comercial. Usa o **mesmo Postgres** do `copazIA-backend` (banco `copazia`), isolado no schema `comercial`. A autenticação é feita perguntando a sessão ao backend (`GET /auth/me`) com o mesmo Bearer do frontend.

## Stack

- NestJS 10 + TypeORM + PostgreSQL 15
- Auth via `copazIA-backend` (recurso `comercial` ou função `admin`)
- Docker multi-stage (`development` / `build` / `production`)

## Pré-requisito

A rede e a API de identidade precisam existir:

```bash
cd ../copazIA-backend
npm run docker:dev
```

## Produção simulada (padrão)

Sem bind-mount do código. A imagem corre `node dist/main` como utilizador `node`.

```bash
cp .env.example .env
npm run docker:prod
```

A API fica em `http://localhost:3002`. As tabelas ficam no schema `comercial` do Postgres do backend (porta **5437** no host).

- `GET /saude` — liveness e se o `copazIA-backend` responde
- `GET/POST /vendedoras`, `GET/PUT /metas` — cadastro e parâmetros de comissão
- `POST /faturamento/importar`, `GET /faturamento`, `GET /faturamento/importacoes` — planilha de faturamento
- `POST /pedidos/importar`, `GET /pedidos`, `GET /pedidos/importacoes` — planilha de pedidos pendentes
- `POST /comissoes/gerar`, `GET /comissoes` — geração das comissões do período
- `GET /analytics/visao-geral`, `/analytics/vendedores`, `/analytics/mix`, `/analytics/pedidos` — painéis

Todos os endpoints de negócio exigem `Authorization: Bearer <token>` e o recurso `comercial`.

## Produção (Cloud Run)

Mesmo Postgres do backend (schema `comercial`), projeto **copazai**:

```bash
cp cloud-run/env.yaml.example cloud-run/env.yaml
CLOUDSQL_INSTANCE=copazai:us-east1:NOME_DA_INSTANCIA npm run deploy:prod
```

Serviço: `copazia-comercial`. Suba o `copazIA-backend` antes (o script usa a URL dele em `COPAZIA_API_URL`).

## Desenvolvimento

```bash
npm run docker:dev
```

## Variáveis

| Variável | Uso |
| --- | --- |
| `DB_HOST` / `DB_PORT` / `DB_NAME` | Mesmo Postgres do backend (`copazia-postgres`, banco `copazia`) |
| `DB_SCHEMA` | Schema deste serviço (`comercial`) |
| `COPAZIA_API_URL` | Base do `copazIA-backend` (`http://copazia-backend:3001` na rede Docker) |
| `CORS_ORIGINS` | Origem do frontend |
| `TYPEORM_SYNC` | `true` cria as tabelas (adequado a este ambiente). Em produção real use migrações e `false`. |

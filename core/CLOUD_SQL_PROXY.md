# Cloud SQL Proxy — CopazAI

Conecta o PostgreSQL do **CopazAI** na sua máquina via [Cloud SQL Auth Proxy](https://cloud.google.com/sql/docs/postgres/sql-proxy).

## Projeto

| Campo | Valor |
|--------|--------|
| Conta Google | `wesllenmedeiros10@gmail.com` |
| Projeto GCP | `copazai` |
| Região padrão | `us-east1` |

Ainda **não há instância Cloud SQL** neste projeto (a API `sqladmin.googleapis.com` também não está habilitada). Depois de criar a instância, preencha o connection name e use a variável `CLOUD_SQL_INSTANCE`.

Console: [Cloud SQL — copazai](https://console.cloud.google.com/sql/instances?project=copazai)

## Erro: `instance does not have IP of type "PUBLIC"`

A instância pode estar **só com IP privado**; o proxy, por padrão, tenta o caminho **público**. Escolha **uma** abaixo.

### A) Desenvolvimento local (mais simples)

Ative IP público na instância:

1. [Console Cloud SQL](https://console.cloud.google.com/sql/instances?project=copazai) → instância → **Connections** / **Networking**.
2. Em **Public IP** → **Enable** (e, se o projeto exigir, **Authorized networks** com seu IP — evite `0.0.0.0/0` em produção).

Depois rode o script **sem** `CLOUD_SQL_PRIVATE_IP`.

### B) Manter só IP privado

1. Sua máquina precisa **alcançar a VPC** da instância (Cloud VPN, interconnect, bastion, etc.).
2. Suba o proxy com IP privado:

```bash
CLOUD_SQL_PRIVATE_IP=1 ./core/run-herax-cloud-sql-proxy.sh
```

Sem rota até a VPC, `--private-ip` continua falhando — aí só a opção **A** ou outro acesso de rede resolve.

---

## 1. Conta e credenciais

Use a conta **wesllenmedeiros10@gmail.com** no projeto **copazai** (ex.: Cloud SQL Client).

```bash
gcloud config set account wesllenmedeiros10@gmail.com
gcloud config set project copazai
gcloud auth application-default login
gcloud auth application-default set-quota-project copazai
```

Detalhes extras de contas/configurações: ver `gcloud.MD` nesta pasta.

## 2. Subir o proxy

**Opção A — script (recomendado)** a partir de qualquer diretório:

```bash
chmod +x core/run-herax-cloud-sql-proxy.sh   # só na primeira vez
CLOUD_SQL_INSTANCE="copazai:REGIAO:NOME_DA_INSTANCIA" ./core/run-herax-cloud-sql-proxy.sh
```

**Opção B — comando manual:**

```bash
cloud-sql-proxy copazai:REGIAO:NOME_DA_INSTANCIA --port 5435
```

### Variáveis opcionais

| Variável | Padrão | Uso |
|-----------|--------|-----|
| `CLOUD_SQL_PROXY_BIN` | `gcloud` component `cloud-sql-proxy` ou binário local | Outro caminho do binário |
| `CLOUD_SQL_INSTANCE` | (obrigatório até existir instância) | Connection name `projeto:regiao:instancia` |
| `CLOUD_SQL_PORT` | `5435` | Porta local (`localhost`) |
| `CLOUD_SQL_PRIVATE_IP` | (vazio) | `1` / `true` / `yes` → passa `--private-ip` (exige rede até a VPC) |

No backend, aponte o `.env` para o túnel:

- `DB_HOST=localhost`
- `DB_PORT=5435` (ou a porta do proxy)
- `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME` conforme a instância Cloud SQL

### `npm run docker:dev` (Nest dentro do container)

O proxy escuta no **host** (`127.0.0.1:5435`). Dentro do Docker, `localhost` é o próprio container. Use **`host.docker.internal`** + a mesma porta.

1. No host: suba o proxy na porta combinada com `DOCKER_DB_PORT`.
2. Depois: `npm run docker:dev` no backend.

Para usar o **Postgres do compose** em vez do Cloud SQL:

```bash
DOCKER_DB_HOST=postgres DOCKER_DB_PORT=5432 npm run docker:dev
```

---

Instalação alternativa do binário: [Cloud SQL Auth Proxy](https://cloud.google.com/sql/docs/postgres/connect-auth-proxy#install) ou `gcloud components install cloud-sql-proxy`.

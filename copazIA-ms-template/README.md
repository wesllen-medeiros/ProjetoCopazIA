# CopazIA Microservice Template 🏗️

Este é o boilerplate oficial para a criação de novos microserviços no ecossistema CopazIA. Ele já vem pré-configurado com os padrões de arquitetura, segurança e infraestrutura adotados pelo time.

---

## 🚀 O que está incluído?

- **Framework:** NestJS (v10)
- **Segurança:** Integração nativa com Passport e JWT.
- **Persistência:** TypeORM configurado para PostgreSQL.
- **Infraestrutura:** Docker & Docker Compose com rede interna (`copazIA-network`) pré-configurada.
- **Qualidade:** ESLint, Prettier e Jest.
- **Padronização:** Estrutura de pastas C-S-R-M (Controller, Service, Repository, Mapper).

---

## 🛠️ Como Usar (Quick Start)

### 1. Clonar e Configurar
Ao criar um novo serviço a partir deste template:
1. Copie todo o conteúdo para a nova pasta do serviço.
2. Altere o `name` no `package.json`.
3. Configure o `.env` baseado no `.env.example`.

### 2. Instalação
```bash
npm install
```

### 3. Execução (Docker)
O template já está configurado para rodar dentro da rede do ecossistema CopazIA:
```bash
npm run docker:dev
```

---

## 📦 Estrutura de Pastas Recomendada

```text
src/
├── modules/          # Módulos de negócio
│   └── example/
│       ├── controllers/
│       ├── services/
│       ├── repositories/
│       └── mappers/
├── shared/           # Código compartilhado entre módulos
├── database/         # Entidades e Migrations
└── main.ts           # Entrada da aplicação
```

---

## 📏 Regras de Ouro
- Todo novo microserviço **DEVE** utilizar o `ConfigService` do NestJS para variáveis de ambiente.
- A comunicação entre serviços deve ser feita via REST (Axios) ou WebSockets conforme o caso.
- Siga rigorosamente o **Master Guide** do core CopazIA para garantir a compatibilidade.

---
*CopazIA Ecosystem - Standardized Stability for Scalable Solutions.*
# copazIA-ms-template

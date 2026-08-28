# Hera Ecosystem - Master Guide 🏛️🚀

Bem-vindo ao **Hera**, um ecossistema de inteligência artificial e gestão empresarial de alta performance. Este repositório centraliza os padrões de engenharia, guias de conectividade e a visão geral da arquitetura que sustenta nossa plataforma.

---

## 🌟 Visão Geral

O ecossistema Hera é uma arquitetura de microserviços desacoplados e resilientes, orquestrados via Docker e potenciados por múltiplos agentes de Inteligência Artificial (GPT-4, Claude, Gemini).

## 📦 Mapa de Serviços

| Serviço | Diretório | Tecnologia | Porta | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| **HeraX Backend** | `herax-backend` | NestJS | `3001` | O núcleo de regras de negócio e orquestração de IA. |
| **HeraX Frontend** | `herax-frontend` | Nuxt 4 | `3000` | Interface premium com experiências baseadas em IA. |
| **GED Backend** | `ged-backend` | NestJS | `3002` | Gerenciamento Eletrônico de Documentos e Lotes. |
| **QR Extractor** | `extracao-qrcode` | FastAPI | `8000` | Extração inteligente de dados via Visão Computacional. |
| **Agents Config** | `.agent` | Rules | - | Definições de comportamento e comandos do ecossistema. |

---

## 🚀 Guia de Conectividade Local

Para garantir a comunicação fluida entre os serviços em ambiente de desenvolvimento, utilizamos uma rede Docker única.

### 1. Preparação
```bash
docker network create hera-network
```

### 2. Comandos Padronizados
Todos os repositórios seguem o padrão Hera de comandos:
- `npm run docker:dev`: Inicia o container com logs em tempo real.
- `npm run docker:stop`: Interrompe e limpa o ambiente.
- `npm run docker:seed`: Popula o banco de dados (se aplicável).

### 3. Segurança & SSH
O acesso ao código e aos servidores é feito exclusivamente via SSH. Siga o guia detalhado em:
👉 **[Guia de Conexão GitHub SSH](file:///home/victor/Projetos/TraceAI/TraceLeads/Hera/core/GITHUB_SSH.md)**

---

## 📐 Padrões de Excelência (The Hera Way)

A integridade técnica é nossa prioridade. Todos os desenvolvedores devem aderir aos manuais de Skills:

1. **[Clean Code & Logs](file:///home/victor/Projetos/TraceAI/TraceLeads/Hera/.agent/skills/01-desenvolvimento-limpo/SKILL.md)**: Clareza antes de tudo.
2. **[Arquitetura Desacoplada](file:///home/victor/Projetos/TraceAI/TraceLeads/Hera/.agent/skills/02-arquitetura-backend/SKILL.md)**: Padrão C-S-R-M.
3. **[Frontend Patterns](file:///home/victor/Projetos/TraceAI/TraceLeads/Hera/.agent/skills/03-padroes-frontend/SKILL.md)**: UX fluida e componentes vivos.

---

## 🏗 Criando Novos Serviços
Sempre que precisar expandir o ecossistema, utilize o **[Hera Microservice Template](file:///home/victor/Projetos/TraceAI/TraceLeads/Hera/hera-ms-template)** para garantir que o novo serviço já nasça com Auth, Docker e Padrões configurados.

---
*Time Hera - Transformando complexidade em eficiência através de Agentes Inteligentes.*
# core

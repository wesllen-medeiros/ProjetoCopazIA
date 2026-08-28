# CopazIA AI Agent & Skills System

Esta pasta contém as diretrizes e ferramentas que controlam o comportamento do agente de IA e padronizam o desenvolvimento do projeto CopazIA.

## 🧠 Como funciona

O diretório `.agent` é o cérebro das regras do projeto:
- **Skills**: Localizadas em `./skills/`, são guias numerados que o agente de IA segue obrigatoriamente.
- **Workflows**: Scripts e processos automatizados para criação de módulos e tarefas repetitivas.

## 📚 Índice de Skills (Padrões do Projeto)

Siga estas skills em ordem de prioridade durante o desenvolvimento:

1.  **[01-desenvolvimento-limpo](./skills/01-desenvolvimento-limpo/SKILL.md)**: Regras de Clean Code, logs (NestJS Logger) e proibição de "lixo" no código.
2.  **[02-arquitetura-backend](./skills/02-arquitetura-backend/SKILL.md)**: O padrão C-S-R-M (Controller, Service, Repository, Mapper).
3.  **[03-padroes-frontend](./skills/03-padroes-frontend/SKILL.md)**: Componentização em Vue/Nuxt.
4.  **[04-padroes-ux-feedback](./skills/04-padroes-ux-feedback/SKILL.md)**: Experiência do usuário (Skeletons, Toasts).
5.  **[05-validacao-qa-pre-commit](./skills/05-validacao-qa-pre-commit/SKILL.md)**: Checklist obrigatório antes de fazer o commit.
6.  **[06-processo-git-flow](./skills/06-processo-git-flow/SKILL.md)**: Padrão de branches e mensagens de commit.
7.  **[07-revisao-codigo-pre-merge](./skills/07-revisao-codigo-pre-merge/SKILL.md)**: Critérios para revisão de código em Pull Requests.

## 🔄 Automação

- Use `/create-module` para gerar automaticamente a estrutura de um novo módulo seguindo todas as regras acima.

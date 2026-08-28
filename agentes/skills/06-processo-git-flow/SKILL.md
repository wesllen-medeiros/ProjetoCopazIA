---
name: 06-processo-git-flow
description: Padrões de Git Flow e Revisão de Código (Processo) para o projeto CopazIA.
---

# Padrões de Git Flow e Revisão de Código

Este guia define o fluxo de trabalho obrigatório com Git e as melhores práticas para revisões de código na equipe CopazIA.

## 🌿 Estrutura de Branches

NUNCA faça commits diretos na `main` ou `develop`. 

1. **`main`**: Código de produção. Estável e sempre "lançável".
2. **`develop`**: Código de integração para a próxima release.
3. **`feat/nome-da-feature`**: Para novos desenvolvimentos.
4. **`fix/nome-do-bug`**: Para correções de bugs.
5. **`refactor/nome-do-refactor`**: Para melhorias de código sem mudança de comportamento.

## 💬 Mensagens de Commit (Conventional Commits)

Utilizamos o padrão **Conventional Commits** para manter o histórico legível:

- `feat: adiciona componente de gráfico de hierarquia`
- `fix: corrige desalinhamento no modal de documentos`
- `docs: atualiza documentação da skill arquitetural`
- `style: ajusta indentação e espaços`
- `refactor: desacopla lógica do service para o mapper`

## 🔎 Processo de Revisão de Código (PR Checklist)

Antes de aprovar um Pull Request, verifique:

1. **Arquitetura**: O código segue o padrão Controller-Service-Repository-Mapper?
2. **Segurança**: Há segredos ou credenciais fixas? (Check `ConfigService`)
3. **Limpeza**: Há `console.log` ou código comentado desnecessário?
4. **Clean Code**: As funções são pequenas e os nomes são claros?
5. **Docker**: Novos serviços foram adicionados ao `docker-compose.yml` ou `Dockerfile`?

## ✨ Regra de Ouro

"Deixe o código sempre um pouco melhor do que você o encontrou." - Se vir um pequeno erro em um arquivo que está editando, corrija-o, mesmo que não seja o foco da sua feature.

---
name: 07-revisao-codigo-pre-merge
description: Padrões de Revisão de Código para novas funcionalidades e alterações no CopazIA.
---

# Padrões de Revisão de Código

Este guia define como as revisões de código (Pull Requests) devem ser conduzidas pela equipe CopazIA para garantir a máxima qualidade e disseminação de conhecimento.

## 🎯 Objetivos da Revisão

1. **Qualidade**: Garantir que o código segue os padrões arquiteturais e de segurança estabelecidos.
2. **Consistência**: Manter o estilo de código uniforme em todo o projeto.
3. **Conhecimento**: Compartilhar como cada parte do sistema funciona entre os membros da equipe.

## 🔎 O que Revisar (Checklist do Revisor)

### 1. Funcionalidade e Lógica
- As alterações realmente resolvem o problema proposto?
- Existe algum "edge case" (caso extremo) que não foi tratado?
- A lógica de negócio está correta e fácil de entender?

### 2. Padrões CopazIA (Obrigatórios)
- O backend segue o padrão **Controller-Service-Repository-Mapper**?
- O frontend usa **Composition API** e segue os padrões de componentização?
- As rotas e nomes de funções seguem a Skill de **Nomenclatura**?

### 3. Segurança e Configuração
- O desenvolvedor usou `ConfigService` em vez de `process.env`?
- Há algum segredo (API keys, senhas) vazado no código?
- As permissões (guards) foram aplicadas corretamente?

### 4. Código Limpo (Clean Code)
- Há logs de debug (`console.log`) esquecidos?
- Existem blocos de código comentados? (Remova-os!)
- Os comentários explicam o "porquê" e não o "quê"?

## 🤝 Comportamento do Revisor

- **Seja Construtivo**: Em vez de "Isso está errado", use "O que você acha de tentarmos dessa forma para seguir o padrão X?".
- **Elogie**: Se encontrar uma solução elegante ou um código muito bem escrito, comente elogiando.
- **Explique**: Não peça mudanças sem explicar o motivo técnico baseado nas Skills do projeto.

## ✅ Processo de Aprovação

Aprovação total (`Approve`) só deve ser dada quando:
- Todos os comentários e sugestões críticas forem resolvidos.
- O código passar em todas as regras de linting.
- O revisor tiver certeza de que a funcionalidade foi testada manualmente (conforme a Skill de QA).

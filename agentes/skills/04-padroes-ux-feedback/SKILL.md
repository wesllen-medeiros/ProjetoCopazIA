---
name: 04-padroes-ux-feedback
description: Padrões de UX e Feedback do Usuário (Frontend Patterns) para o projeto CopazIA.
---

# Padrões de UX e Feedback do Usuário

Este guia define como garantir uma experiência de usuário (UX) premium e reativa no projeto CopazIA, focando em feedbacks claros e interfaces fluidas.

## ⌛ Estados de Carregamento (Loading)

O usuário nunca deve se perguntar se o sistema travou.

1. **Skeletons**: Use Skeletons para carregamentos de listas ou cards inteiros. Eles dão a sensação de que o conteúdo está "quase lá".
2. **Spinners de Botão**: Ao clicar em "Salvar" ou "Enviar", o botão deve entrar em estado de loading (spinner interno) e ficar desabilitado (`disabled`).
3. **Empty States**: Quando uma lista estiver vazia, mostre uma ilustração amigável ou um texto explicativo em vez de apenas uma tela branca.

## 🔔 Mensagens e Toasts

Use feedbacks visuais para todas as ações importantes.

1. **Sucesso**: Sempre mostre um Toast de sucesso ao salvar, deletar ou atualizar um registro.
2. **Erro**: Mensagens de erro devem ser claras e, se possível, sugerir uma ação ("Tente novamente em instantes"). Evite códigos de erro técnicos para o usuário final.
3. **Confirmação**: Ações destrutivas (Excluir) DEVEM sempre exibir um modal de confirmação ("Tem certeza que deseja excluir?").

## 🖱 Interatividade e Micro-interações

1. **Hover Effects**: Todos os botões e itens clicáveis devem ter uma mudança sutil de cor ou escala no `hover`.
2. **Transições**: Use `transitions` suaves ao abrir gavetas (drawers), modais ou ao filtrar listas.
3. **Foco Automatizado**: Ao abrir um formulário/modal, coloque o foco automaticamente no primeiro campo de input.

## ✨ Resumo para a Equipe

- **Reatividade**: O sistema deve reagir a cada ação do usuário imediatamente.
- **Consistência**: Use os mesmos padrões de cores para Sucesso (Verde), Erro (Vermelho) e Alerta (Amarelo) em toda a aplicação.
- **Menos é Mais**: Não polua a tela com informações desnecessárias; use hierarquia visual clara.

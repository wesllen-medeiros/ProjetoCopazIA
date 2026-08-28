---
name: 05-validacao-qa-pre-commit
description: Padrões de Análise de Código e Testes de QA para validação de novas funcionalidades no CopazIA.
---

# Padrões de Análise de Código e QA

Este guia define o processo obrigatório de validação que deve ser seguido ao finalizar qualquer nova funcionalidade ou correção de bug no projeto CopazIA.

## 🛠 Check-list de Análise de Código (Linting & Tipagem)

Antes de considerar o código pronto, execute e verifique:

1. **Linter**: O código deve passar sem erros no ESLint.
   - `npm run lint` (no backend e frontend).
2. **TypeScript**: Verifique se não há nenhum `any` injustificado e se todos os tipos estão corretos.
3. **Complexidade**: Se uma função tem muitos "ifs" aninhados ou mais de 50 linhas, ela deve ser simplificada ou dividida.

## 🧪 Estratégia de Testes Manuais (QA)

Siga este fluxo para testar uma nova funcionalidade:

1. **Caminho Feliz**: O recurso funciona como esperado com dados perfeitos?
2. **Caminho com Erro**: O sistema lida bem com dados inválidos? (ex: campos vazios, formatos errados).
3. **Feedback Visual**: O carregamento (loading) aparece? A mensagem de sucesso/erro é clara?
4. **Persistência**: Os dados realmente foram salvos no banco? (Use o Adminer na porta 8080 para confirmar).

## 🛡 Validação de Segurança e Performance

1. **Permissões (RBAC)**: Teste com um usuário que NÃO tem permissão. O sistema bloqueia corretamente?
2. **Consultas ao Banco**: Verifique se a nova funcionalidade não está fazendo consultas repetitivas (N+1) ou muito lentas.
3. **Segredos**: Verifique se nenhuma chave de API ou segredo foi acidentalmente deixado no código.

## 📱 Responsividade (Frontend)

1. **Telas**: Teste a funcionalidade em diferentes resoluções (Mobile, Tablet, Desktop).
2. **Interações**: Botões são fáceis de clicar? O layout quebra em telas menores?

## ✨ Quando considerar a tarefa "Concluída"?

A tarefa só está pronta para Merge se:
- [ ] O código segue a Skill `nestjs-decoupled-architecture`.
- [ ] O código segue a Skill `clean-code-standards`.
- [ ] Os testes manuais foram realizados com sucesso em Dev.
- [ ] Docker Compose sobe o serviço sem erros.
- [ ] O Linter não acusou nenhum erro.

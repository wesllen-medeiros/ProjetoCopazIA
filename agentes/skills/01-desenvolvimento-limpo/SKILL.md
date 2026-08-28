---
name: 01-desenvolvimento-limpo
description: Padrões de Clean Code, Comentários e Logs para o projeto CopazIA.
---

# Padrões de Clean Code: Comentários e Logs

Este guia define como os desenvolvedores devem se comportar em relação à escrita de comentários e emissão de logs no projeto CopazIA. O objetivo é manter o código limpo, profissional e livre de "ruído".

## 🚫 Comentários: O que NÃO fazer

Não queremos "sujar" o código com informações óbvias ou inúteis.

1. **Código Comentado**: NUNCA deixe blocos de código comentados. Se o código não é mais usado, **delete-o**. O Git serve para recuperar o histórico se necessário.
2. **Comentários Óbvios**: Não comente o que o código faz se o nome da função já diz isso.
   - ❌ `// Busca o usuário pelo ID` -> `buscarUsuarioPorId(id)`
3. **Comentários de "Aviso" sem Ação**: Evite comentários como `// Cuidado aqui` ou `// Fiz isso rápido`. Se algo está ruim, use `// TODO: [descrição]` ou corrija.

## ✅ Comentários: O que fazer

Use comentários apenas para explicar o **"PORQUÊ"**, não o **"QUÊ"**.

1. **Decisões Complexas**: Se você teve que usar um algoritmo específico ou uma regra de negócio complexa que não é óbvia, explique o motivo.
2. **Documentação de API (JSDoc)**: Use comentários formatados para descrever parâmetros e retornos de funções públicas complexas.
3. **Tags Especiais**:
   - `// TODO: [nome]` - Algo que precisa ser feito futuramente.
   - `// FIXME:` - Algo que está quebrado e precisa de conserto urgente.
   - `// WARNING:` - Informação crucial de segurança ou performance.

## 📝 Padrões de Logging (Logs)

Logs são ferramentas de diagnóstico, não devem ser usados para "printar" variáveis durante o desenvolvimento e esquecidos lá.

1. **Use o NestJS Logger**: NUNCA use `console.log`, `console.error` ou `console.warn`. Use a classe `Logger` do `@nestjs/common`.
2. **Categorize os Logs**:
   - `Logger.log()`: Informações importantes de fluxo (ex: "Servidor iniciado", "Job de sincronização finalizado").
   - `Logger.error()`: Erros críticos que precisam de atenção. Sempre inclua o `stack trace`.
   - `Logger.warn()`: Situações inesperadas mas que não quebram o sistema.
   - `Logger.debug()`: Informações detalhadas que só aparecem em ambiente de desenvolvimento.
3. **Remova Logs de Debug**: Antes de enviar um Pull Request, certifique-se de que removeu todos os logs temporários que você usou para testar.

## 🇧🇷 Idioma e Nomenclatura (Padrão CopazIA)

Para manter a consistência em todo o ecossistema, o idioma oficial para o desenvolvimento de lógica de negócio é o **Português**.

1. **Funções e Métodos**: Devem ser SEMPRE em português, utilizando verbos claros.
   - ✅ `buscarUsuario()`, `processarLote()`, `validarDocumento()`
   - ❌ `getUser()`, `processBatch()`, `validateDoc()`
2. **Variáveis e Propriedades**: Siga o mesmo padrão.
   - ✅ `dataNascimento`, `usuarioLogado`, `listaDocumentos`
   - ❌ `birthDate`, `loggedUser`, `documentList`
3. **Exceção**: Termos técnicos universais ou de infraestrutura (ex: `id`, `url`, `key`, `s3`, `jwt`) podem ser mantidos em inglês.

## 🔐 Segurança e Configuração

Nunca devemos expor segredos ou configurações sensíveis no código-fonte.

1. **Variáveis de Ambiente**: Use SEMPRE `process.env` diretamente para acessar configurações (evite o `ConfigService` do NestJS para garantir atualização em tempo real e performance).
2. **Credenciais**: É terminantemente PROIBIDO ter senhas, chaves de API, tokens ou segredos hardcoded no código.
3. **Mappers Obrigatórios**: Toda lógica de transformação de dados para resposta (ex: formatar datas, assinar URLs, ocultar campos sensíveis) DEVE estar em um arquivo `.mapper.ts` separado. O Service não deve formatar dados de saída.
4. **Revisão Obrigatória**: Sempre que esta Skill for vinculada a uma tarefa, o desenvolvedor (ou agente) deve revisar o código COMPLETO em busca de credenciais expostas, falta de padronização de idioma e uso correto de mappers.

## ✨ Resumo para a Equipe

- **Código limpo é autoexplicativo**: Se você precisa de muitos comentários, talvez seu código precise ser refatorado.
- **Idioma Obrigatório**: Desenvolvemos em **Português** (camelCase).
- **Não deixe rastro**: O código deve parecer que foi escrito por alguém que se importa com a qualidade a longo prazo.

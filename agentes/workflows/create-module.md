---
description: Como criar um novo módulo desacoplado no CopazIA Backend
---

# Criando um Novo Módulo Desacoplado

Siga estes passos para garantir que o novo módulo siga os padrões de arquitetura do projeto CopazIA.

## Passos

1. **Criar a Entidade**:
   - Crie o arquivo em `src/modules/{nome}/entities/{nome}.entity.ts`.
   - Defina as colunas e relacionamentos conforme o padrão TypeORM.

2. **Criar o Repositório Customizado**:
   - Crie `src/modules/{nome}/{nome}.repository.ts`.
   - Estenda `Repository<{Entity}>` e injete o `DataSource`.
   - Implemente métodos específicos de busca (ex: `findAllActive`, `findByIdWithDetails`).
   - **Regra**: O Service NUNCA deve chamar o banco diretamente via TypeORM; use sempre este repositório.

3. **Criar o Mapper**:
   - Crie `src/modules/{nome}/mappers/{nome}.mapper.ts`.
   - Implemente `toResponse(entity, user)` para filtrar dados sensíveis.
   - Implemente lógica de histórico se o módulo exigir rastreamento de mudanças.

4. **Criar o Serviço**:
   - Injete o Repositório e o Mapper.
   - **Regra**: Não use o decorador `@InjectRepository` diretamente no serviço. Injete apenas o seu Custom Repository.
   - Use o Mapper no final de métodos de busca para garantir a segurança dos dados retornados.

5. **Criar o Controller**:
   - Delegue a lógica para o serviço.
   - Use DTOs para validação de entrada.

6. **Registrar no Módulo**:
   - Certifique-se de que o Repository, o Service e o Mapper estão nos `providers` e `exports` do arquivo `{nome}.module.ts`.

---
name: 02-arquitetura-backend
description: Padrões de arquitetura desacoplada para módulos NestJS no projeto CopazIA.
---

# Arquitetura Desacoplada NestJS (CopazIA Standard)

Este guia define o padrão obrigatório para a criação de novos módulos no backend do projeto CopazIA. O objetivo é garantir o desacoplamento total entre as camadas, facilitando a manutenção e testes.

## 🏗 Estrutura do Módulo (Padrão CopazIA)

Cada novo módulo deve seguir rigorosamente esta estrutura de diretórios para garantir o desacoplamento:

```text
src/modules/nome-do-modulo/
├── entities/           # Entidades TypeORM (Definição da tabela)
├── mappers/            # Transformação de dados, segurança e geração de logs
├── dtos/               # Data Transfer Objects (Validação de entrada/saída)
├── nome.controller.ts  # Pontos de entrada (HTTP) e roteamento
├── nome.service.ts     # Orquestração e Lógica de Negócio (O "Cérebro")
├── nome.repository.ts  # Acesso ao Banco de Dados (Consultas SQL/TypeORM)
└── nome.module.ts      # Registro de dependências e injeção
```

## 🛠 Responsabilidades de cada Camada

### 1. Repository (Onde mudamos os dados no banco)
O repositório customizado é a **única** camada que deve interagir diretamente com o banco de dados.
- **Regra**: O Service NUNCA deve chamar o banco diretamente via TypeORM. Use o repositório.

### 2. Mapper (Onde limpamos e preparamos os dados)
O Mapper isola a forma como os dados são apresentados e como as mudanças são logadas.
- `toResponse(entity, user)`: Remove senhas e campos internos antes de enviar ao cliente.
- `generateHistoryEntries()`: Converte mudanças de estado em textos legíveis para o histórico.

### 3. Service (Onde a lógica acontece)
O serviço atua como um maestro, chamando o repositório para salvar e o mapper para formatar.
- **Regra**: O Service não deve conter queries complexas nem lógica de segurança de JSON.

### 4. Controller (Onde a requisição chega)
- Lida com roteamento e validação básica com DTOs.

## 📏 Convenções de Nomenclatura (Case Sensitivity)

- **Classes, Interfaces e Entidades**: `PascalCase` (ex: `UserService`).
- **Funções, Variáveis e Instâncias**: `camelCase` (ex: `buscarUsuario`).
- **Arquivos e Pastas**: `kebab-case` (ex: `user.controller.ts`).
- **Constantes Dinâmicas**: `UPPER_SNAKE_CASE` (ex: `JWT_SECRET`).

## ✍️ Padrões de Nomes de Funções (Verbos)

- `buscar...`: Para consultas (ex: `buscarPorId`).
- `criar...`: Para novos registros.
- `atualizar...`: Para modificações.
- `excluir...`: Para remoções lógicas (`softDelete`).

## 🛡 Tratamento de Erros e Exceções

NUNCA retorne erros genéricos. Use as exceções do NestJS:
- `NotFoundException('...')`: Recurso não existe.
- `BadRequestException('...')`: Dados de entrada inválidos.
- `ForbiddenException()`: Falta de permissão.

## ✨ Princípios de Clean Code

1. **DRY (Don't Repeat Yourself)**: Não repita lógica; crie helpers ou métodos no Mapper.
2. **Funções Pequenas**: Cada função deve fazer apenas **uma coisa**.
3. **Tipagem Forte**: Evite `any`. Use tipos reais do TypeScript.

## 🔐 Gerenciamento de Configuração e Segredos

- **Use o ConfigService**: Sempre use o `ConfigService` para acessar variáveis do `.env`.
- **Sem Fallbacks**: NUNCA coloque valores padrão sensíveis (ex: `secret`) fixos no código.

## 📝 Exemplo de Referência
Estude os módulos `src/modules/improvements` e `src/modules/hierarchies` para ver estes padrões aplicados.

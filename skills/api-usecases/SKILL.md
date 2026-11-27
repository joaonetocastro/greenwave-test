---
name: api-usecases
description: Criar ou alterar casos de uso e validação de entrada na camada application da API deste repositório.
---

# Casos de uso da API

- Organize por recurso em `api/src/application/<recurso>` e siga os casos de uso existentes. Injete portas e serviços pelo construtor, sem depender de Fastify ou Prisma.
- Mantenha `execute` como ponto de entrada e chame `private validateInput(...)` para validar formato, tipos e limites de entrada. Reutilize os validadores de `src/shared/validators`; acrescente validadores compartilhados quando forem úteis. A validação HTTP não substitui a validação do caso de uso.
- Mantenha em `execute` as regras de negócio, autorização e consultas necessárias, com erros apropriados de `src/shared/errors`. Separe essas regras da validação dos dados de entrada.
- Trate identidade e permissões explicitamente; usuários comuns só acessam recursos autorizados. Regras sob concorrência precisam de uma garantia atômica no banco ou mecanismo equivalente, além de verificações prévias no caso de uso.
- Ajuste contratos de portas, composição e testes relevantes quando a mudança exigir.

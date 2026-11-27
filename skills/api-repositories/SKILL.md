---
name: api-repositories
description: Criar ou alterar portas de persistência e repositórios Prisma da API deste repositório.
---

# Repositórios da API

- Defina ou ajuste o contrato na porta em `api/src/application/ports`; implemente-o em `api/src/infrastructure/repositories`, com `PrismaClient` injetado. Instancie o adaptador em `container.ts`.
- Mantenha detalhes do Prisma na infraestrutura e devolva os tipos esperados pela aplicação. Selecione ou mapeie campos sensíveis com cuidado e inclua relações quando o contrato da funcionalidade as exigir.
- Para listagens, siga paginação `limit`/`offset`, contagem e ordenação determinística existentes; implemente filtros conforme a semântica pedida.
- Traduza apenas erros de banco identificáveis que correspondam a erros de aplicação previstos; propague erros inesperados. Para restrições de integridade e concorrência, altere schema e migration quando necessário e preserve a garantia no PostgreSQL.
- Teste o comportamento significativo do adaptador e, se uma garantia depender do banco, verifique-a em PostgreSQL real quando disponível; mocks não demonstram concorrência ou constraints.

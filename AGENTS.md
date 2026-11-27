# Orientações do projeto

A API em `api/` usa TypeScript, Fastify, Zod, Prisma e PostgreSQL. Antes de alterar uma funcionalidade, confira os arquivos relacionados e siga os contratos existentes. O pedido do usuário prevalece sobre convenções locais.

## Arquitetura

- `api/src/domain`: tipos e conceitos de domínio, sem dependência de Fastify ou Prisma ou qualquer dependencias externas.
- `api/src/application`: casos de uso e portas para repositórios e serviços. Casos de uso dependem de abstrações; mantenha regras de negócio fora das rotas e dos adaptadores.
- `api/src/infrastructure`: implementações Prisma, HTTP, criptografia e composição de dependências em `container.ts`. Registre plugins HTTP em `http/app.ts`.
- `api/src/shared`: erros e validadores reutilizáveis. Use o tratamento centralizado de erros HTTP.
- `api/prisma`: schema e migrations versionadas. Restrições que precisam ser seguras sob concorrência devem ser garantidas também pelo banco, quando aplicável.
- `api/tests`: testes Jest, separados por camada; reutilize as factories existentes.

## Skills deste repositório

Leia e aplique os arquivos abaixo conforme o trabalho solicitado; use mais de uma skill quando a alteração abranger várias camadas:

- Testes unitários: [api-unit-tests](skills/api-unit-tests/SKILL.md).
- Rotas HTTP e schemas: [api-routes](skills/api-routes/SKILL.md).
- Casos de uso e validação: [api-usecases](skills/api-usecases/SKILL.md).
- Portas e repositórios: [api-repositories](skills/api-repositories/SKILL.md).

Ao concluir, execute as verificações proporcionais à alteração. Na pasta `api`, `npm run build` compila e `npm test` executa a suíte; testes unitários existentes não exigem PostgreSQL. Não afirme ter validado integração com o banco sem executá-la.

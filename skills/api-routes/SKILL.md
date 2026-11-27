---
name: api-routes
description: Criar ou alterar rotas HTTP Fastify e seus schemas Zod na API deste repositório.
---

# Rotas da API

- Siga `api/src/infrastructure/http/routes/rooms.ts` e os arquivos relacionados. Defina rotas em um plugin `FastifyPluginAsync` com dependências injetadas e registre-o em `http/app.ts`; componha as implementações em `container.ts` quando necessário.
- Mantenha schemas Zod, tipos inferidos de corpo, parâmetros e query e schemas de resposta em `routes/schemas/<recurso>.ts`, separados do arquivo das rotas. Documente tags, segurança e códigos de resposta coerentes com o comportamento no OpenAPI.
- Aplique `authenticate` e `requireAdmin` quando pertinentes. Passe identidade e perfil autenticados ao caso de uso; não confie em IDs fornecidos pelo cliente para autorizar acesso.
- Converta dados de transporte para os tipos esperados pelo caso de uso, encaminhe o resultado e defina o status HTTP apropriado. Deixe regras de negócio no caso de uso e erros de aplicação no tratamento centralizado.
- Quando o contrato de resposta contiver objetos relacionados, inclua seus campos no schema de serialização. Atualize a documentação e testes de rota quando o comportamento mudar.

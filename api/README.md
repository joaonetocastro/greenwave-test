# Greenwave API

API inicial em Fastify e TypeScript, com PostgreSQL, Prisma, logs JSON via Winston e documentação OpenAPI.

## Executar com Docker

Na pasta `api`, execute:

```bash
docker compose up --build
```

O Compose aguarda o PostgreSQL ficar disponível e aplica as migrações existentes antes de iniciar a API; se a aplicação das migrações falhar, a API não inicia. A API estará disponível em `http://localhost:3000`. Alterações em `src` reiniciam o servidor automaticamente. Após alterar dependências, o schema ou as migrações do Prisma, execute novamente `docker compose up --build` para atualizar a imagem e o cliente Prisma. Para encerrar, execute `docker compose down`. Os dados do PostgreSQL ficam em um volume Docker.

## Executar localmente

Requisitos: Node.js 24.9 ou superior, npm e PostgreSQL. O arquivo `.env` versionado contém credenciais de desenvolvimento local. Para iniciar apenas o banco pelo Docker e executar a API localmente:

```bash
docker compose up -d postgres
npm ci
npm run prisma:generate
npm run dev
```

Para compilar e executar a versão compilada: `npm run build` e `npm start`.

## Testes

```bash
npm test
```

Os testes usam Jest, o padrão `makeSut` e uma verificação de banco simulada; não precisam de PostgreSQL.

## Rotas

- Documentação OpenAPI (Swagger UI): http://localhost:3000/docs
- Especificação OpenAPI em JSON: http://localhost:3000/docs/json
- `GET /health/live`: verifica se o processo está ativo.
- `GET /health/ready`: verifica a conexão com o PostgreSQL; retorna 503 se estiver indisponível.

O projeto separa `src/application`, `src/domain` e `src/infrastructure`. O servidor HTTP, as rotas e o espaço para middlewares ficam em `src/infrastructure/http`. A aplicação e o domínio estão vazios por enquanto; não há modelos ou migrações de negócio nesta etapa.

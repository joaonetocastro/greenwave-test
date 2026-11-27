# Greenwave — Sala Livre

API inicial em Fastify e TypeScript, com PostgreSQL, Prisma, logs JSON via Winston e documentação OpenAPI.

## Aplicação publicada

- Frontend: https://greenwave.joaonetoc.com.br/
- API: https://greenwave-api.joaonetoc.com.br/
- Documentação da API (Swagger): https://greenwave-api.joaonetoc.com.br/docs/
- Usuário: admin
- Senha: admin

## Decisões de arquitetura

A aplicação segue uma arquitetura hexagonal, escolhida pela flexibilidade e facilidade de manutenção. Ela favorece a aplicação de princípios como inversão e injeção de dependências: os casos de uso dependem de portas, enquanto a infraestrutura fornece os adaptadores.

O PostgreSQL foi escolhido por ser um banco relacional capaz de suportar cargas consideráveis antes de exigir estratégias adicionais, como escala horizontal ou ajustes finos de desempenho. O Prisma simplifica o acesso ao banco, é amplamente adotado e inclui uma ferramenta de migrations. O Redis foi escolhido para o cache de disponibilidade por ser uma solução amplamente adotada no mercado.

O Zod é usado para facilitar a validação e a geração da documentação OpenAPI. Para manter a camada de aplicação desacoplada de bibliotecas externas de validação, foram criadas funções genéricas que encapsulam seu uso.

## Trade-offs

- A arquitetura hexagonal pode ser mais difícil de entender para desenvolvedores menos experientes; em contrapartida, a separação de responsabilidades facilita testes e manutenção.
- A camada `shared` não é uma parte obrigatória da arquitetura hexagonal. Ela foi introduzida para reunir conceitos comuns, como erros e validações, que não pertencem necessariamente ao núcleo da aplicação.
- A geração automática da documentação OpenAPI com Zod facilita manter os contratos documentados, mas traz duas camadas de validação: nos schemas HTTP e na aplicação.
- A constraint de sobreposição transfere parte da responsabilidade por uma regra de negócio para o PostgreSQL. A escolha usa um recurso prático do banco para garantir a regra mesmo sob concorrência.

## Pipeline e deploy GitOps

A pipeline do GitHub Actions instala as dependências, executa os testes unitários e compila a API; para o frontend, instala as dependências e executa a compilação. Em alterações na `main`, após essas verificações, ela publica as imagens da API e do frontend no GitHub Container Registry (GHCR), com tags associadas ao commit.

O deploy segue o modelo GitOps: a pipeline atualiza as tags no repositório de configuração, valida os manifests com Kustomize e publica a alteração na `main` desse repositório. O Argo CD acompanha o estado declarado e sincroniza os recursos no cluster. Ele roda em um K3s hospedado em uma VPS pessoal, usando recursos e padrões do Kubernetes.

Os dados sensíveis da API ficam no Vault e são disponibilizados ao cluster pelo External Secrets. Configurações não sensíveis, como o endereço interno da API usado pelo frontend, ficam em ConfigMaps.

## Uso de inteligência artificial

Utilizei inteligência artificial para gerar grande parte do código. Minha atuação se concentrou na escolha das tecnologias e dos padrões de código, na revisão do código gerado, na qualidade da solução, no planejamento da pipeline e na análise de problemas complexos, como a concorrência entre reservas, incluindo a decisão sobre a estratégia a utilizar.

Também criei skills e o arquivo `AGENTS.md` para orientar a geração de código, melhorar sua assertividade e facilitar a entrada de novos desenvolvedores no projeto.

## Decisão sobre ambiguidade

Os horários de funcionamento e de disponibilidade usam o fuso de Brasília (`America/Sao_Paulo`).

## Próximos passos

- Criar testes ponta a ponta que percorram o fluxo da aplicação desde a entrada dos dados até o banco de dados e os serviços externos.
- Executar testes de carga para identificar gargalos.

## Executar com Docker

Na raiz do repositório, execute:

```bash
docker compose up --build
```

O Compose inicia também o Redis para limitar tentativas de login. O Compose carrega as variáveis de `api/.env.dev` e usa o hostname `postgres` para a conexão entre contêineres. Ele aguarda o PostgreSQL ficar disponível, instala as dependências com `npm ci`, gera o cliente Prisma e aplica as migrações existentes antes de iniciar a API; se a aplicação das migrações falhar, a API não inicia. A API estará disponível em `http://localhost:3000`. Alterações em `src` reiniciam o servidor automaticamente. Após alterar dependências, o schema ou as migrações do Prisma, reinicie a API com `docker compose up -d --force-recreate api` para instalar as dependências, gerar o cliente e aplicar as migrações novamente. Para encerrar, execute `docker compose down`. Os dados do PostgreSQL ficam em um volume Docker.

## Executar localmente

Requisitos: Node.js 24.9 ou superior, npm, PostgreSQL e Redis. O arquivo `.env.dev` versionado contém credenciais e `JWT_SECRET` apenas para desenvolvimento local; em outros ambientes, defina um segredo privado e forte. Para iniciar apenas o banco pelo Docker e executar a API localmente, execute a partir da raiz do repositório:

```bash
docker compose up -d postgres redis
cd api
npm ci
npm run prisma:generate
node --env-file=.env.dev node_modules/prisma/build/index.js migrate deploy
npm run dev
```

Para compilar e executar a versão compilada: `npm run build` e `npm start`.

## Administrador inicial

As migrations criam o usuário inicial `admin` com senha `admin` (armazenada como hash bcrypt). Use `POST /login` para obter um token. Somente um administrador autenticado pode criar outro administrador; o cadastro de usuários comuns continua público. Essas credenciais são públicas e destinadas ao desenvolvimento: altere a senha ou substitua o hash no banco antes de expor o sistema. Se já existir um usuário com username `admin`, a migration falhará para não sobrescrever a conta existente.

## Dados de exemplo

Após aplicar as migrations, execute na pasta `api`:

```bash
npm run seed
```

Com a API no Docker, execute `docker compose exec api npm run seed` na raiz do repositório. O comando usa `DATABASE_URL` do ambiente ou, se não estiver definida, a de `.env.dev`. Ele cria três usuários (`exemplo.admin`, `exemplo.ana` e `exemplo.bruno`), duas salas ativas, uma inativa e quatro reservas de exemplo, incluindo uma cancelada. A senha inicial de todos é `greenwave123`; os dados são destinados a desenvolvimento local.

O seed não apaga nem altera registros existentes: usa identificadores fixos e uma transação. Executá-lo novamente não duplica nem restaura os exemplos já existentes; as datas das reservas são definidas apenas na criação. Se houver conflito com dados já cadastrados, a transação falha sem aplicar parcialmente o seed.

## Testes

Na pasta `api`, execute:

```bash
npm test
```

Com a API em execução no Docker, rode os testes dentro do contêiner a partir da raiz do repositório:

```bash
docker compose exec api npm test
```

O projeto inteiro é montado no contêiner, enquanto `node_modules` fica em um volume Docker separado. Os testes usam Jest, o padrão `makeSut` e uma verificação de banco simulada; não precisam de PostgreSQL.

## Logs

Os casos de uso registram falhas inesperadas em JSON, com o nome da operação e o tipo do erro. Falhas inesperadas nas requisições também são registradas pelo tratamento centralizado de erros. Configure `LOG_LEVEL` para ajustar a verbosidade (padrão: `info`). Os eventos da aplicação podem incluir identificadores e contagens, mas não incluem senhas, tokens ou mensagens de erro de dependências.

Cada resposta HTTP, exceto as rotas de healthcheck, gera um log em nível `info` com horário, método, URL incluindo query string, código de resposta e tempo de processamento em milissegundos. Os parâmetros da query são registrados como recebidos; evite enviar dados sensíveis neles.

## Rotas

- Documentação OpenAPI (Swagger UI): http://localhost:3000/docs
- Especificação OpenAPI em JSON: http://localhost:3000/docs/json
- `POST /login`: autentica com `username` e `password` e retorna um JWT válido por três dias. Tentativas com corpo válido (inclusive logins bem-sucedidos) são limitadas a 10 por IP e 5 por username em janelas independentes de 1 minuto a partir da primeira tentativa. Ao exceder um limite, retorna 429 com `Retry-After`; se o Redis estiver indisponível, retorna 503. O IP é o da conexão, pois o Fastify não confia em cabeçalhos de proxy por padrão. O incremento e a configuração inicial da expiração usam uma transação Redis para cada contador. Um contador existente sem expiração é reiniciado em uma operação separada.
- `POST /users`: cria um usuário com `username`, `password` e `role` opcional (`COMMON_USER` ou `ADMIN`) no corpo JSON; o padrão é `COMMON_USER`.
- `GET /rooms?limit=10&offset=0`: lista salas (incluindo inativas), com paginação; requer autenticação.
- `GET /rooms/:id/availability?day=2030-01-01`: retorna intervalos livres entre 07:00 e 20:00 no dia informado, no fuso `America/Sao_Paulo`, sem dados dos usuários; requer autenticação. Salas inativas retornam `active: false` e lista vazia; salas inexistentes retornam 404. Os intervalos incluem `startAt` e excluem `endAt`.
- `POST /rooms`: cria uma sala com `name`, `capacity`, `location` e `active` opcional; requer administrador.
- `PATCH /rooms/:id`: edita nome, capacidade, localização ou status `active` (use `false` para desativar); requer administrador.
- `GET /health/live`: verifica se o processo está ativo.
- `GET /health/ready`: verifica a conexão com o PostgreSQL; retorna 503 se estiver indisponível.

Nas rotas de salas, envie `Authorization: Bearer <token>` usando o JWT retornado pelo login. Para cadastrar um `ADMIN`, envie um token de administrador no cabeçalho de autorização.

A API separa `api/src/application`, `api/src/domain` e `api/src/infrastructure`. O servidor HTTP, as rotas e os middlewares ficam em `api/src/infrastructure/http`. A criação de usuário utiliza o repositório Prisma e armazena a senha como hash bcrypt.

### Reservas

- `POST /reservations`: autenticado; recebe `roomId`, `startAt` e `endAt` (datas ISO 8601 com fuso). A reserva pertence ao usuário do token. Uma sala inativa não aceita novas reservas, e o início não pode estar no passado. Cada usuário pode ter até três reservas ativas com início futuro, contando todas as salas; ao atingir esse limite, a API retorna 409. A duração deve ser de 30 minutos a 4 horas, inclusive. O início e o fim devem estar no mesmo dia, entre 07:00 e 20:00 no fuso `America/Sao_Paulo` (inclusive).
- `PATCH /reservations/:id/cancel`: autenticado; o proprietário ou um administrador cancela uma reserva ativa com pelo menos uma hora de antecedência. Retorna 204; cancelamento repetido ou fora do prazo retorna 409.
- `GET /reservations?limit=10&offset=0`: o usuário comum lista suas próprias reservas. O administrador lista todas. Ambos podem combinar os filtros `roomId`, `userId`, `startAt` e `endAt`; para usuários comuns, filtrar outro usuário retorna HTTP 403. O intervalo de datas seleciona reservas que o interceptam; limites que apenas se tocam não contam como interseção. Os resultados incluem reservas ativas e canceladas, cada uma com os dados completos da sala no campo `room`.

Para resolver a concorrência na reserva de uma mesma sala, a migration habilita `btree_gist` e cria a constraint de exclusão `reservations_no_overlap` no PostgreSQL. Ela impede que reservas ativas da mesma sala tenham intervalos `(startAt, endAt]` sobrepostos. A constraint garante essa regra mesmo quando as reservas são feitas simultaneamente. Quando a aplicação identifica uma violação dessa constraint, retorna HTTP 409. Intervalos consecutivos são permitidos. A aplicação da migration requer permissão para instalar a extensão.

A disponibilidade é armazenada em cache por sala e dia (fuso `America/Sao_Paulo`) por até 60 segundos. A criação e o cancelamento de reservas invalidam a entrada correspondente. Se o cache falhar, a consulta usa o banco e a invalidação é registrada no log; nesse caso, dados antigos podem permanecer até a expiração. Uma consulta concorrente pode repopular o cache com dados antigos após a invalidação; nesses casos a expiração também limita a duração. A consulta confere o status atual da sala antes de usar o cache e descarta uma entrada com status diferente.

A contagem e a criação são feitas na mesma transação, com bloqueio por usuário para serializar criações concorrentes. Reservas canceladas e reservas cujo início já passou não entram na contagem.

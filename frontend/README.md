# Greenwave Frontend

Interface React e MUI para autenticação, salas e agendamentos. A API oferece desativação de salas, mas não exclusão definitiva. Apenas administradores podem criar ou editar salas.

Execute `docker compose up --build` na raiz do repositório e acesse http://localhost:3001. Para desenvolvimento local, inicie a API em http://localhost:3000 e execute `npm ci` e `npm run dev` nesta pasta. O proxy do Vite usa essa URL por padrão; `API_PROXY_TARGET` permite alterá-la. A imagem de produção usa Nginx para servir os arquivos e encaminhar `/api` ao endereço definido por `API_PROXY_TARGET` em tempo de execução. Execute `npm run build` para compilar.

Os horários de reserva usam o fuso de Brasília. A API aplica as regras de disponibilidade, limite de reservas e prazo de cancelamento. O administrador inicial de desenvolvimento está documentado em [README principal](../README.md).

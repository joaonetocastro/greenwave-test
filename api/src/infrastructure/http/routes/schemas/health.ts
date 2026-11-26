import { z } from 'zod';

const response = z.object({ status: z.string() });

export const healthLiveSchema = {
  tags: ['Healthcheck'],
  description: 'Verifica se o processo está ativo',
  response: { 200: response },
};

export const healthReadySchema = {
  tags: ['Healthcheck'],
  description: 'Verifica a conexão com o dependencias externas',
  response: { 200: response, 503: response },
};

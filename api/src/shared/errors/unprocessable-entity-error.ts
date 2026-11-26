import { AppError } from './app-error';

export class UnprocessableEntityError extends AppError {
  constructor(message = 'Não foi possível processar a requisição') {
    super(message, 422);
  }
}

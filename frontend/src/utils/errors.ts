export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Ocorreu um erro inesperado.";

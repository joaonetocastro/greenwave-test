import dayjs from "dayjs";

export const brDate = (s: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    ...options,
  }).format(new Date(s));
export const time = (s: string) =>
  brDate(s, { hour: "2-digit", minute: "2-digit" });
export const date = (s: string) =>
  brDate(s, { day: "2-digit", month: "short", year: "numeric" });
export const today = () =>
  dayjs(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()),
  );

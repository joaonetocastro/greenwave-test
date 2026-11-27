// Horários locais da sala no fuso oficial de Brasília.
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function parts(date: Date) {
  const values = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return { day: `${values.year}-${values.month}-${values.day}`, hour: Number(values.hour), minute: Number(values.minute), second: Number(values.second) };
}

export function isWithinBusinessHours(start: Date, end: Date): boolean {
  const first = parts(start);
  const last = parts(end);
  const milliseconds = (value: ReturnType<typeof parts>, date: Date) =>
    ((value.hour * 60 + value.minute) * 60 + value.second) * 1000 + date.getUTCMilliseconds();
  return first.day === last.day && milliseconds(first, start) >= 7 * 3600000 && milliseconds(last, end) <= 20 * 3600000;
}

// Converte um horário civil de Brasília para um instante, respeitando o fuso da data.
export function businessHour(day: string, hour: number): Date {
  const target = Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
  let instant = target;
  for (let i = 0; i < 3; i++) {
    const local = parts(new Date(instant));
    const represented = Date.parse(`${local.day}T${String(local.hour).padStart(2, '0')}:${String(local.minute).padStart(2, '0')}:${String(local.second).padStart(2, '0')}Z`);
    const correction = target - represented;
    instant += correction;
    if (correction === 0) break;
  }
  return new Date(instant);
}

export function reservationDay(date: Date): string { return parts(date).day; }

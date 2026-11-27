export type Room = {
  id: string;
  name: string;
  capacity: number;
  location: string;
  active: boolean;
};
export type Reservation = {
  id: string;
  roomId: string;
  userId: string;
  startAt: string;
  endAt: string;
  status: "ACTIVE" | "CANCELLED";
  room: Room;
};
export type Availability = {
  active: boolean;
  available: { startAt: string; endAt: string }[];
};
export type Page<T> = { total: number; limit: number; offset: number } & T;

export async function api<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.message ||
        `Não foi possível concluir a operação (${response.status}).`,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
export const json = (value: unknown) => JSON.stringify(value);
export function readToken(
  token: string,
): { sub: string; role: string; exp: number } | null {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload.exp * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

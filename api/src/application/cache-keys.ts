export function availabilityKey(roomId: string, day: string): string {
  return `availability:${roomId}:${day}`;
}

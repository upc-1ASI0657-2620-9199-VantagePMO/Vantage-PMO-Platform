/** Traffic light of a project in the portfolio dashboard (US07). */
export enum HealthStatus {
  GREEN = 'GREEN',
  AMBER = 'AMBER',
  RED = 'RED',
}

/** Day arithmetic on 'YYYY-MM-DD' strings (no time zone shifts). */
export const IsoDate = {
  today(): string {
    return new Date().toISOString().substring(0, 10);
  },
  addDays(date: string, days: number): string {
    const d = new Date(`${date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().substring(0, 10);
  },
  diffDays(from: string, to: string): number {
    return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
  },
};

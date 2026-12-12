export const ROLES = ["ADMIN", "AGENT", "CLIENT"] as const;
export type Role = (typeof ROLES)[number];
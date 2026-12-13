export const OWNER = process.env.GITHUB_OWNER || "Alex-Shanley";

/** Repos shown in the portal, in sidebar order. Voucher-connect-app is intentionally excluded. */
export const REPOS = [
  "wisdom",
  "plainspoke",
  "pippendryscale",
  "pipedrive",
  "My-portfolio-",
  "movie-meetup-platform",
  "Django_Pawfect_Match",
  "Pawfect-Match",
  "Portfolio",
  "The-Gentleman",
  "Headline",
  "Shantube",
  "Github-Portal",
] as const;

export function findRepo(name: string): string | undefined {
  const lower = name.toLowerCase();
  return REPOS.find((r) => r.toLowerCase() === lower);
}

export const STATUSES = ["Active", "Maintained", "Paused", "Idea", "Archived"] as const;
export type Status = (typeof STATUSES)[number];

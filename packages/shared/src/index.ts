export const USER_ROLES = [
  "admin",
  "yagiz",
  "observer",
  "developer",
  "game_designer",
  "artist"
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const GAME_STATUSES = [
  "Killed",
  "Developing",
  "Phase 1",
  "Phase 2",
  "Phase 3",
  "Phase 4"
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

export const TASK_STATUSES = [
  "To Do",
  "Doing",
  "Done",
  "Approved",
  "Blocked",
  "Cancelled"
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const MARKETING_METRIC_KEYS = [
  "cpi",
  "firebase_d1",
  "firebase_d7",
  "firebase_d30",
  "ganalytics_d1",
  "ganalytics_d7",
  "ganalytics_d30",
  "firebase_playtime",
  "ganalytics_playtime",
  "ltv"
] as const;

export type MarketingMetricKey = (typeof MARKETING_METRIC_KEYS)[number];

export const MUTATION_ROLES = ["admin", "yagiz"] as const satisfies readonly UserRole[];

export function canMutate(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "yagiz";
}

export function isActiveTaskStatus(status: TaskStatus): boolean {
  return status !== "Done" && status !== "Approved" && status !== "Cancelled";
}

export function shouldOpenTasks(status: GameStatus): boolean {
  return status === "Developing";
}

export function shouldOpenMetrics(status: GameStatus): boolean {
  return status !== "Developing";
}

export type Profile = {
  id: number;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
};

export type Game = {
  id: number;
  name: string;
  status: GameStatus;
  description: string | null;
};

export type MarketingMetrics = {
  id: number;
  gameId: number;
} & Record<MarketingMetricKey, number | null>;

export type Task = {
  id: number;
  gameId: number;
  gameName?: string;
  assignedProfileId: number | null;
  assignedName?: string | null;
  assignedRole: UserRole;
  title: string;
  description: string | null;
  estimatedDuration: string | null;
  deadline: string | null;
  status: TaskStatus;
  blockedReason: string | null;
  completedAt: string | null;
  approvedAt: string | null;
};

export type ProductivityRow = {
  profileId: number | null;
  displayName: string;
  role: UserRole;
  completedWithDeadline: number;
  completedOnTime: number;
  successPercentage: number;
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  yagiz: "Yağız/Görkem",
  observer: "Gözlemci",
  developer: "Developer",
  game_designer: "Game Designer",
  artist: "Artist"
};


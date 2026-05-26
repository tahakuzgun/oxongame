import "server-only";

import mysql from "mysql2/promise";
import type { GameStatus, TaskStatus, UserRole } from "@oxongames/shared";

const pool = mysql.createPool({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "oxongames",
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
});

export async function queryRows<T>(sql: string, params: Record<string, unknown> = {}) {
  const [rows] = await pool.execute(sql, params as never);
  return rows as T[];
}

export async function execute(sql: string, params: Record<string, unknown> = {}) {
  const [result] = await pool.execute(sql, params as never);
  return result as mysql.ResultSetHeader;
}

export type ProfileRow = {
  id: number;
  email: string;
  password_hash: string;
  display_name: string;
  role: UserRole;
  active: 0 | 1;
};

export type GameRow = {
  id: number;
  name: string;
  status: GameStatus;
  description: string | null;
};

export type TaskRow = {
  id: number;
  game_id: number;
  game_name?: string;
  assigned_profile_id: number | null;
  assigned_name?: string | null;
  assigned_role: UserRole;
  title: string;
  description: string | null;
  estimated_duration: string | null;
  deadline: string | null;
  status: TaskStatus;
  blocked_reason: string | null;
  completed_at: string | null;
  approved_at: string | null;
};

export function toProfile(row: ProfileRow) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    active: Boolean(row.active)
  };
}

export function toGame(row: GameRow) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    description: row.description
  };
}

export function toTask(row: TaskRow) {
  return {
    id: row.id,
    gameId: row.game_id,
    gameName: row.game_name,
    assignedProfileId: row.assigned_profile_id,
    assignedName: row.assigned_name,
    assignedRole: row.assigned_role,
    title: row.title,
    description: row.description,
    estimatedDuration: row.estimated_duration,
    deadline: row.deadline,
    status: row.status,
    blockedReason: row.blocked_reason,
    completedAt: row.completed_at,
    approvedAt: row.approved_at
  };
}

import { NextResponse } from "next/server";
import { queryRows, toGame, toProfile, toTask, type GameRow, type ProfileRow, type TaskRow } from "@oxongames/db";
import { requireSession } from "../../lib/auth";
import { jsonError } from "../../lib/http";

type MetricRow = {
  id: number;
  game_id: number;
  game_name: string;
  cpi: number | null;
  firebase_d1: number | null;
  firebase_d7: number | null;
  firebase_d30: number | null;
  ganalytics_d1: number | null;
  ganalytics_d7: number | null;
  ganalytics_d30: number | null;
  firebase_playtime: number | null;
  ganalytics_playtime: number | null;
  ltv: number | null;
};

export async function GET() {
  try {
    await requireSession();
    const [profiles, games, tasks, metrics, productivity] = await Promise.all([
      queryRows<ProfileRow>("SELECT * FROM profiles ORDER BY display_name"),
      queryRows<GameRow>("SELECT id, name, status, description FROM games ORDER BY updated_at DESC"),
      queryRows<TaskRow>(
        `SELECT t.*, g.name AS game_name, p.display_name AS assigned_name
         FROM tasks t
         JOIN games g ON g.id = t.game_id
         LEFT JOIN profiles p ON p.id = t.assigned_profile_id
         ORDER BY FIELD(t.status, 'Doing', 'Blocked', 'To Do', 'Done', 'Approved', 'Cancelled'), t.deadline IS NULL, t.deadline`
      ),
      queryRows<MetricRow>(
        `SELECT mm.*, g.name AS game_name
         FROM marketing_metrics mm
         JOIN games g ON g.id = mm.game_id
         ORDER BY g.name`
      ),
      queryRows(
        `SELECT
          p.id AS profileId,
          COALESCE(p.display_name, 'Atanmamış') AS displayName,
          COALESCE(p.role, t.assigned_role) AS role,
          COUNT(*) AS completedWithDeadline,
          SUM(CASE WHEN DATE(t.completed_at) <= t.deadline THEN 1 ELSE 0 END) AS completedOnTime,
          ROUND((SUM(CASE WHEN DATE(t.completed_at) <= t.deadline THEN 1 ELSE 0 END) / COUNT(*)) * 100, 1) AS successPercentage
        FROM tasks t
        LEFT JOIN profiles p ON p.id = t.assigned_profile_id
        WHERE t.status IN ('Done', 'Approved')
          AND t.deadline IS NOT NULL
          AND t.completed_at IS NOT NULL
          AND t.status <> 'Cancelled'
        GROUP BY p.id, p.display_name, p.role, t.assigned_role
        ORDER BY successPercentage DESC`
      )
    ]);

    return NextResponse.json({
      profiles: profiles.map(toProfile),
      games: games.map(toGame),
      tasks: tasks.map(toTask),
      metrics,
      productivity
    });
  } catch (error) {
    return jsonError(error);
  }
}


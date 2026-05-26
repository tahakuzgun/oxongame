import { NextResponse } from "next/server";
import { execute, queryRows, toTask, type TaskRow } from "@oxongames/db";
import type { TaskStatus, UserRole } from "@oxongames/shared";
import { requireMutator, requireSession } from "../../lib/auth";
import { jsonError, readJson } from "../../lib/http";

type TaskBody = {
  id?: number;
  gameId: number;
  assignedProfileId: number | null;
  assignedRole: UserRole;
  title: string;
  description?: string | null;
  estimatedDuration?: string | null;
  deadline?: string | null;
  status: TaskStatus;
  blockedReason?: string | null;
};

export async function GET() {
  try {
    await requireSession();
    const rows = await queryRows<TaskRow>(
      `SELECT t.*, g.name AS game_name, p.display_name AS assigned_name
       FROM tasks t
       JOIN games g ON g.id = t.game_id
       LEFT JOIN profiles p ON p.id = t.assigned_profile_id
       ORDER BY FIELD(t.status, 'Doing', 'Blocked', 'To Do', 'Done', 'Approved', 'Cancelled'), t.deadline IS NULL, t.deadline`
    );
    return NextResponse.json({ tasks: rows.map(toTask) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireMutator();
    const body = await readJson<TaskBody>(request);
    const result = await execute(
      `INSERT INTO tasks
       (game_id, assigned_profile_id, assigned_role, title, description, estimated_duration, deadline, status, blocked_reason, created_by, completed_at, approved_at)
       VALUES (:gameId, :assignedProfileId, :assignedRole, :title, :description, :estimatedDuration, :deadline, :status, :blockedReason, :createdBy, :completedAt, :approvedAt)`,
      {
        ...body,
        description: body.description ?? null,
        estimatedDuration: body.estimatedDuration ?? null,
        deadline: body.deadline || null,
        blockedReason: body.status === "Blocked" ? body.blockedReason ?? null : null,
        createdBy: session.id,
        completedAt: body.status === "Done" || body.status === "Approved" ? new Date() : null,
        approvedAt: body.status === "Approved" ? new Date() : null
      }
    );
    await execute("INSERT INTO task_events (task_id, actor_profile_id, to_status, note) VALUES (:taskId, :actorId, :toStatus, 'Görev oluşturuldu')", {
      taskId: result.insertId,
      actorId: session.id,
      toStatus: body.status
    });
    return NextResponse.json({ id: result.insertId });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const session = await requireMutator();
    const body = await readJson<TaskBody & { id: number }>(request);
    const previous = await queryRows<TaskRow>("SELECT * FROM tasks WHERE id = :id LIMIT 1", { id: body.id });
    const oldTask = previous[0];
    const completedAt =
      (body.status === "Done" || body.status === "Approved") && !oldTask?.completed_at ? new Date() : oldTask?.completed_at ?? null;
    const approvedAt = body.status === "Approved" && !oldTask?.approved_at ? new Date() : oldTask?.approved_at ?? null;

    await execute(
      `UPDATE tasks SET
        game_id = :gameId,
        assigned_profile_id = :assignedProfileId,
        assigned_role = :assignedRole,
        title = :title,
        description = :description,
        estimated_duration = :estimatedDuration,
        deadline = :deadline,
        status = :status,
        blocked_reason = :blockedReason,
        completed_at = :completedAt,
        approved_at = :approvedAt,
        approved_by = :approvedBy
       WHERE id = :id`,
      {
        ...body,
        description: body.description ?? null,
        estimatedDuration: body.estimatedDuration ?? null,
        deadline: body.deadline || null,
        blockedReason: body.status === "Blocked" ? body.blockedReason ?? null : null,
        completedAt,
        approvedAt,
        approvedBy: body.status === "Approved" ? session.id : null
      }
    );

    if (oldTask && (oldTask.status !== body.status || oldTask.deadline !== body.deadline)) {
      await execute(
        `INSERT INTO task_events (task_id, actor_profile_id, from_status, to_status, from_deadline, to_deadline, note)
         VALUES (:taskId, :actorId, :fromStatus, :toStatus, :fromDeadline, :toDeadline, 'Görev güncellendi')`,
        {
          taskId: body.id,
          actorId: session.id,
          fromStatus: oldTask.status,
          toStatus: body.status,
          fromDeadline: oldTask.deadline,
          toDeadline: body.deadline || null
        }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireMutator();
    const { searchParams } = new URL(request.url);
    await execute("DELETE FROM tasks WHERE id = :id", { id: Number(searchParams.get("id")) });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}


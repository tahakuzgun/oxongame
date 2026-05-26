import { NextResponse } from "next/server";
import { execute, queryRows } from "@oxongames/db";
import { requireSession } from "../../../lib/auth";
import { jsonError, readJson } from "../../../lib/http";

type CommentBody = {
  taskId: number;
  note: string;
};

type CommentRow = {
  id: number;
  task_id: number;
  actor_profile_id: number | null;
  note: string | null;
  created_at: string;
  actor_name: string | null;
};

export async function GET(request: Request) {
  try {
    await requireSession();
    const { searchParams } = new URL(request.url);
    const taskId = Number(searchParams.get("taskId"));
    const comments = await queryRows<CommentRow>(
      `SELECT te.id, te.task_id, te.actor_profile_id, te.note, te.created_at, p.display_name AS actor_name
       FROM task_events te
       LEFT JOIN profiles p ON p.id = te.actor_profile_id
       WHERE te.task_id = :taskId
         AND te.note IS NOT NULL
         AND te.note <> ''
         AND te.from_status IS NULL
         AND te.to_status IS NULL
       ORDER BY te.created_at DESC`,
      { taskId }
    );
    return NextResponse.json({ comments });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = await readJson<CommentBody>(request);
    if (!body.note.trim()) {
      throw new Response("Yorum boş olamaz", { status: 400 });
    }
    await execute(
      "INSERT INTO task_events (task_id, actor_profile_id, note) VALUES (:taskId, :actorId, :note)",
      { taskId: body.taskId, actorId: session.id, note: body.note.trim() }
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}



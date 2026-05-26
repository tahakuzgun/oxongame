import { NextResponse } from "next/server";
import { execute, queryRows, toGame, type GameRow } from "@oxongames/db";
import type { GameStatus } from "@oxongames/shared";
import { requireMutator, requireSession } from "../../lib/auth";
import { jsonError, readJson } from "../../lib/http";

export async function GET() {
  try {
    await requireSession();
    const rows = await queryRows<GameRow>("SELECT id, name, status, description FROM games ORDER BY updated_at DESC");
    return NextResponse.json({ games: rows.map(toGame) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireMutator();
    const body = await readJson<{ name: string; status: GameStatus; description?: string }>(request);
    const result = await execute(
      "INSERT INTO games (name, status, description, created_by) VALUES (:name, :status, :description, :createdBy)",
      { name: body.name, status: body.status, description: body.description ?? null, createdBy: session.id }
    );
    await execute("INSERT IGNORE INTO marketing_metrics (game_id) VALUES (:gameId)", { gameId: result.insertId });
    return NextResponse.json({ id: result.insertId });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireMutator();
    const body = await readJson<{ id: number; name: string; status: GameStatus; description?: string }>(request);
    await execute(
      "UPDATE games SET name = :name, status = :status, description = :description WHERE id = :id",
      { id: body.id, name: body.name, status: body.status, description: body.description ?? null }
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireMutator();
    const { searchParams } = new URL(request.url);
    await execute("DELETE FROM games WHERE id = :id", { id: Number(searchParams.get("id")) });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

import { NextResponse } from "next/server";
import { execute } from "@oxongames/db";
import { MARKETING_METRIC_KEYS } from "@oxongames/shared";
import { requireMutator } from "../../lib/auth";
import { jsonError, readJson } from "../../lib/http";

export async function PUT(request: Request) {
  try {
    const session = await requireMutator();
    const body = await readJson<Record<string, number | null> & { gameId: number }>(request);
    const values = Object.fromEntries(MARKETING_METRIC_KEYS.map((key) => [key, body[key] ?? null]));
    await execute(
      `INSERT INTO marketing_metrics
       (game_id, cpi, firebase_d1, firebase_d7, firebase_d30, ganalytics_d1, ganalytics_d7, ganalytics_d30, firebase_playtime, ganalytics_playtime, ltv, updated_by)
       VALUES (:gameId, :cpi, :firebase_d1, :firebase_d7, :firebase_d30, :ganalytics_d1, :ganalytics_d7, :ganalytics_d30, :firebase_playtime, :ganalytics_playtime, :ltv, :updatedBy)
       ON DUPLICATE KEY UPDATE
       cpi = VALUES(cpi), firebase_d1 = VALUES(firebase_d1), firebase_d7 = VALUES(firebase_d7), firebase_d30 = VALUES(firebase_d30),
       ganalytics_d1 = VALUES(ganalytics_d1), ganalytics_d7 = VALUES(ganalytics_d7), ganalytics_d30 = VALUES(ganalytics_d30),
       firebase_playtime = VALUES(firebase_playtime), ganalytics_playtime = VALUES(ganalytics_playtime), ltv = VALUES(ltv), updated_by = VALUES(updated_by)`,
      { gameId: body.gameId, ...values, updatedBy: session.id }
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { execute } from "@oxongames/db";
import type { UserRole } from "@oxongames/shared";
import { requireMutator } from "../../lib/auth";
import { jsonError, readJson } from "../../lib/http";

export async function POST(request: Request) {
  try {
    await requireMutator();
    const body = await readJson<{ email: string; password: string; displayName: string; role: UserRole; active: boolean }>(request);
    await execute(
      `INSERT INTO profiles (email, password_hash, display_name, role, active)
       VALUES (:email, :passwordHash, :displayName, :role, :active)`,
      {
        email: body.email,
        passwordHash: await bcrypt.hash(body.password || "oxon123", 10),
        displayName: body.displayName,
        role: body.role,
        active: body.active
      }
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireMutator();
    const body = await readJson<{ id: number; displayName: string; role: UserRole; active: boolean; password?: string }>(request);
    if (body.password) {
      await execute(
        "UPDATE profiles SET display_name = :displayName, role = :role, active = :active, password_hash = :passwordHash WHERE id = :id",
        { id: body.id, displayName: body.displayName, role: body.role, active: body.active, passwordHash: await bcrypt.hash(body.password, 10) }
      );
    } else {
      await execute(
        "UPDATE profiles SET display_name = :displayName, role = :role, active = :active WHERE id = :id",
        { id: body.id, displayName: body.displayName, role: body.role, active: body.active }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { queryRows, toProfile, type ProfileRow } from "@oxongames/db";
import { createSessionCookie } from "../../lib/auth";
import { jsonError, readJson } from "../../lib/http";

export async function POST(request: Request) {
  try {
    const body = await readJson<{ email: string; password: string }>(request);
    const rows = await queryRows<ProfileRow>(
      "SELECT * FROM profiles WHERE email = :email AND active = TRUE LIMIT 1",
      { email: body.email }
    );

    const profile = rows[0];
    if (!profile || !(await bcrypt.compare(body.password, profile.password_hash))) {
      return NextResponse.json({ error: "E-posta veya şifre hatalı" }, { status: 401 });
    }

    const safeProfile = toProfile(profile);
    await createSessionCookie(safeProfile);
    return NextResponse.json({ profile: safeProfile });
  } catch (error) {
    return jsonError(error);
  }
}


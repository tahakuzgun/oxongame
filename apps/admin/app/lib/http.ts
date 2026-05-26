import { NextResponse } from "next/server";

export function jsonError(error: unknown) {
  if (error instanceof Response) {
    return new NextResponse(error.body, { status: error.status });
  }

  const message = error instanceof Error ? error.message : "Beklenmeyen hata";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function readJson<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

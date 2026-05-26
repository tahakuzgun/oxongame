import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import type { UserRole } from "@oxongames/shared";
import { canMutate } from "@oxongames/shared";

const cookieName = "oxon_session";

type Session = {
  id: number;
  email: string;
  displayName: string;
  role: UserRole;
};

function secret() {
  return new TextEncoder().encode(process.env.AUTH_SECRET ?? "local-dev-change-me");
}

export async function createSessionCookie(session: Session) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret());

  const store = await cookies();
  store.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(cookieName);
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(cookieName)?.value;

  if (!token) {
    return null;
  }

  try {
    const verified = await jwtVerify(token, secret());
    const payload = verified.payload as unknown as Session;
    return payload;
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    throw new Response("Unauthorized", { status: 401 });
  }
  return session;
}

export async function requireMutator() {
  const session = await requireSession();
  if (!canMutate(session.role)) {
    throw new Response("Forbidden", { status: 403 });
  }
  return session;
}

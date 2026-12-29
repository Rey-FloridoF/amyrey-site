import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { eq, lt } from "drizzle-orm";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { couple, db, loginAttempts, sessions, users, type Sex } from "@/db";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  SESSION_COOKIE,
} from "@/lib/constants";
import { validateMetDate } from "@/lib/dates";

const scrypt = promisify(scryptCallback);

export { SESSION_COOKIE };
export type { Sex };

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const DUMMY_HASH =
  "scrypt:00000000000000000000000000000000:" +
  "00".repeat(64);

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [scheme, salt, hex] = storedHash.split(":");
  if (scheme !== "scrypt" || !salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const derived = (await scrypt(password, salt, expected.length)) as Buffer;
  return (
    expected.length === derived.length && timingSafeEqual(expected, derived)
  );
}

// Iguala el tiempo de respuesta cuando la cuenta no existe (evita enumeración).
async function dummyVerify(password: string): Promise<void> {
  const [, salt, hex] = DUMMY_HASH.split(":");
  await scrypt(password, salt, Buffer.from(hex, "hex").length);
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`;
  }
  return null;
}

export async function hasAccounts(): Promise<boolean> {
  await io();
  return db.select({ id: users.id }).from(users).limit(1).get() !== undefined;
}

export async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "local"
  );
}

function isRateLimited(identifier: string): boolean {
  const cutoff = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  db.delete(loginAttempts).where(lt(loginAttempts.createdAt, cutoff)).run();
  const attempts = db
    .select({ id: loginAttempts.id })
    .from(loginAttempts)
    .where(eq(loginAttempts.identifier, identifier))
    .all();
  return attempts.length >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(identifier: string): void {
  db.insert(loginAttempts).values({ identifier }).run();
}

function clearFailedAttempts(identifier: string): void {
  db.delete(loginAttempts)
    .where(eq(loginAttempts.identifier, identifier))
    .run();
}

export async function authenticate(
  sex: Sex,
  password: string,
  ip: string
): Promise<
  { ok: true; user: { id: number; sex: Sex; name: string } } | { ok: false; error: string }
> {
  const identifier = `${ip}:${sex}`;

  if (isRateLimited(identifier)) {
    return {
      ok: false,
      error: "Demasiados intentos fallidos. Vuelve a intentarlo en 15 minutos.",
    };
  }

  const user = db.select().from(users).where(eq(users.sex, sex)).get();
  const valid = user
    ? await verifyPassword(password, user.passwordHash)
    : ((await dummyVerify(password)), false);

  if (!user || !valid) {
    recordFailedAttempt(identifier);
    return { ok: false, error: "El sexo o la contraseña no son correctos." };
  }

  clearFailedAttempts(identifier);
  return { ok: true, user: { id: user.id, sex: user.sex, name: user.name } };
}

export async function createSession(
  userId: number,
  userAgent?: string | null
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  // Se limpian sesiones caducadas y se revocan las anteriores de esta persona.
  db.delete(sessions).where(lt(sessions.expiresAt, new Date())).run();
  db.delete(sessions).where(eq(sessions.userId, userId)).run();
  db.insert(sessions)
    .values({ tokenHash, userId, expiresAt, userAgent: userAgent ?? null })
    .run();

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSession(): Promise<{
  user: { id: number; sex: Sex; name: string };
  expiresAt: Date;
} | null> {
  await io();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{32,}$/.test(token)) return null;

  const tokenHash = sha256(token);
  const row = db
    .select({
      id: users.id,
      sex: users.sex,
      name: users.name,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .get();

  if (!row) return null;

  if (row.expiresAt.getTime() <= Date.now()) {
    db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run();
    return null;
  }

  return {
    user: { id: row.id, sex: row.sex, name: row.name },
    expiresAt: row.expiresAt,
  };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    db.delete(sessions)
      .where(eq(sessions.tokenHash, sha256(token)))
      .run();
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function setupAccounts(input: {
  femaleName: string;
  femalePassword: string;
  maleName: string;
  malePassword: string;
  metDate: string;
}): Promise<string | null> {
  if (await hasAccounts()) {
    return "La configuración inicial ya se completó.";
  }

  const metDate = input.metDate.trim();
  const dateError = validateMetDate(metDate);
  if (dateError) return dateError;

  const femaleError = validatePassword(input.femalePassword);
  if (femaleError) return `Contraseña de Ella: ${femaleError}`;
  const maleError = validatePassword(input.malePassword);
  if (maleError) return `Contraseña de Él: ${maleError}`;

  const femaleName = input.femaleName.trim().slice(0, 40) || "Ella";
  const maleName = input.maleName.trim().slice(0, 40) || "Él";

  const [femaleHash, maleHash] = await Promise.all([
    hashPassword(input.femalePassword),
    hashPassword(input.malePassword),
  ]);

  try {
    db.transaction((tx) => {
      tx.insert(users)
        .values([
          { sex: "female", name: femaleName, passwordHash: femaleHash },
          { sex: "male", name: maleName, passwordHash: maleHash },
        ])
        .run();
      tx.insert(couple).values({ id: 1, metDate }).run();
    });
  } catch {
    return "No se pudieron crear las cuentas. Quizá ya fueron configuradas.";
  }

  return null;
}

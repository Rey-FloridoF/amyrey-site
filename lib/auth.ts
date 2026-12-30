import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { io } from "next/cache";
import { cookies, headers } from "next/headers";
import { db } from "@/prisma/db";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  SESSION_COOKIE,
} from "@/lib/constants";
import { validateMetDate } from "@/lib/dates";

const scrypt = promisify(scryptCallback);

export type Sex = "female" | "male";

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
  const row = await db.orm.public.User.select("id").first();
  return row !== null;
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

async function isRateLimited(identifier: string): Promise<boolean> {
  const cutoff = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  await db.orm.public.LoginAttempt
    .where((a) => a.createdAt.lt(cutoff))
    .deleteAll();
  const attempts = await db.orm.public.LoginAttempt
    .where({ identifier })
    .select("id")
    .all();
  return attempts.length >= MAX_FAILED_ATTEMPTS;
}

async function recordFailedAttempt(identifier: string): Promise<void> {
  await db.orm.public.LoginAttempt.create({ identifier });
}

async function clearFailedAttempts(identifier: string): Promise<void> {
  await db.orm.public.LoginAttempt.where({ identifier }).deleteAll();
}

export async function authenticate(
  sex: Sex,
  password: string,
  ip: string
): Promise<
  { ok: true; user: { id: number; sex: Sex; name: string } } | { ok: false; error: string }
> {
  const identifier = `${ip}:${sex}`;

  if (await isRateLimited(identifier)) {
    return {
      ok: false,
      error: "Demasiados intentos fallidos. Vuelve a intentarlo en 15 minutos.",
    };
  }

  const user = await db.orm.public.User.where({ sex }).first();
  const valid = user
    ? await verifyPassword(password, user.passwordHash)
    : ((await dummyVerify(password)), false);

  if (!user || !valid) {
    await recordFailedAttempt(identifier);
    return { ok: false, error: "El sexo o la contraseña no son correctos." };
  }

  await clearFailedAttempts(identifier);
  return { ok: true, user: { id: user.id, sex: user.sex as Sex, name: user.name } };
}

export async function createSession(
  userId: number,
  userAgent?: string | null
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  // Se limpian sesiones caducadas y se revocan las anteriores de esta persona.
  await db.orm.public.Session
    .where((s) => s.expiresAt.lt(new Date()))
    .deleteAll();
  await db.orm.public.Session.where({ userId }).deleteAll();
  await db.orm.public.Session.create({
    tokenHash,
    userId,
    expiresAt,
    userAgent: userAgent ?? null,
  });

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
  const row = await db.orm.public.Session
    .where({ tokenHash })
    .select("expiresAt")
    .include("user", (u) => u.select("id", "sex", "name"))
    .first();

  if (!row?.user) return null;

  if (row.expiresAt.getTime() <= Date.now()) {
    await db.orm.public.Session.where({ tokenHash }).deleteAll();
    return null;
  }

  return {
    user: {
      id: row.user.id,
      sex: row.user.sex as Sex,
      name: row.user.name,
    },
    expiresAt: row.expiresAt,
  };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.orm.public.Session
      .where({ tokenHash: sha256(token) })
      .deleteAll();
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
    await db.transaction(async (tx) => {
      await tx.orm.public.User.create({
        sex: "female",
        name: femaleName,
        passwordHash: femaleHash,
      });
      await tx.orm.public.User.create({
        sex: "male",
        name: maleName,
        passwordHash: maleHash,
      });
      await tx.orm.public.Couple.create({ id: 1, metDate });
    });
  } catch {
    return "No se pudieron crear las cuentas. Quizá ya fueron configuradas.";
  }

  return null;
}

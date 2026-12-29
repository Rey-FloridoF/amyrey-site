"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authenticate,
  createSession,
  destroySession,
  getClientIp,
  hasAccounts,
  setupAccounts,
  type Sex,
} from "@/lib/auth";

export type AuthState = { error?: string };

function parseSex(value: FormDataEntryValue | null): Sex | null {
  return value === "female" || value === "male" ? value : null;
}

export async function setupAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  if (await hasAccounts()) redirect("/");

  const error = await setupAccounts({
    femaleName: String(formData.get("femaleName") ?? ""),
    femalePassword: String(formData.get("femalePassword") ?? ""),
    maleName: String(formData.get("maleName") ?? ""),
    malePassword: String(formData.get("malePassword") ?? ""),
    metDate: String(formData.get("metDate") ?? ""),
  });

  if (error) return { error };

  revalidatePath("/", "layout");
  redirect("/?creado=1");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const sex = parseSex(formData.get("sex"));
  const password = String(formData.get("password") ?? "");

  if (!sex) return { error: "Selecciona Ella o Él para entrar." };
  if (!password) return { error: "Escribe tu contraseña." };

  const ip = await getClientIp();
  const result = await authenticate(sex, password, ip);
  if (!result.ok) return { error: result.error };

  const requestHeaders = await headers();
  await createSession(result.user.id, requestHeaders.get("user-agent"));

  revalidatePath("/", "layout");
  redirect("/inicio");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

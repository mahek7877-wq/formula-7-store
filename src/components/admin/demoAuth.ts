/**
 * Local-only demo login for `npm run dev` WITHOUT Supabase.
 * It only unlocks sample data — nothing real is protected by it.
 * Once Supabase is connected, real email/password login (Supabase Auth) is used instead.
 * You can change the demo credentials in .env: VITE_DEMO_ADMIN_EMAIL / VITE_DEMO_ADMIN_PASSWORD
 */
export const DEMO_LOGIN = {
  email: (import.meta.env.VITE_DEMO_ADMIN_EMAIL as string | undefined) || "admin@formula7.store",
  password: (import.meta.env.VITE_DEMO_ADMIN_PASSWORD as string | undefined) || "formula7admin",
};

const KEY = "f7_demo_admin";

export function demoSignedIn(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function demoSignIn(email: string, password: string): boolean {
  const ok = email.trim().toLowerCase() === DEMO_LOGIN.email.toLowerCase() && password === DEMO_LOGIN.password;
  if (ok) {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  }
  return ok;
}

export function demoSignOut() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

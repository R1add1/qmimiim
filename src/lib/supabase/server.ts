import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_ANON, SUPABASE_URL } from "./env";

/** Klienti i serverit me sesionin e përdoruesit (respekton RLS). */
export async function createClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL!, SUPABASE_ANON!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* thirrje nga Server Component */ }
      },
    },
  });
}

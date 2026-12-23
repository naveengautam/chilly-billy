import { cookies } from "next/headers";

export async function getServerAuthToken() {
  const jar = await cookies();
  return jar.get("cb_token")?.value ?? null;
}

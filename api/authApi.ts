const BASE_URL = "";

export async function loginUser(
  email: string,
  password: string
): Promise<{ email: string; role: string }> {

  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    credentials: "include",
  });

  if (!res.ok) throw new Error("Invalid email or password");

  const data = await res.json();
  return {
    email,
    role: data.role, // ✅ role from backend
  };
}

export async function logoutUser(): Promise<void> {
  await fetch(`${BASE_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}

export async function getMe(): Promise<{ email: string; role: string; first_name?: string; last_name?: string } | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = await res.json();
    // backend may wrap in { user: {...} } or return flat object
    return data.user ?? data;
  } catch {
    return null;
  }
}
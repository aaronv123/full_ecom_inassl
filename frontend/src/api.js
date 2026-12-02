export async function apiRequest(path, { method = "GET", body } = {}) {
  const token =
    window.localStorage.getItem("shopbyte-token") ||
    window.sessionStorage.getItem("shopbyte-token");
  if (!token) throw new Error("Please sign in to manage store data.");

  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${import.meta.env.VITE_API_URL || ""}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 401) {
    window.dispatchEvent(new Event("shopbyte-session-expired"));
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || `Request failed (${response.status}).`);
  }
  if (response.status === 204) return null;
  return response.json();
}

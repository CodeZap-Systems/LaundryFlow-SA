/* minimal backend smoke check using Node 20 global fetch */
(async () => {
  const base = process.env.BASE_URL || "http://localhost:3001";
  const api = `${base}/api`;
  let ok = true;
  const results = [];
  async function ping(name, url, opts) {
    try {
      const res = await fetch(url, { ...opts, method: opts?.method || "GET" });
      const text = await res.text().catch(() => "");
      results.push({ name, status: res.status, ok: res.ok });
      if (!res.ok) ok = false;
      return text;
    } catch (e) {
      ok = false;
      results.push({ name, error: e.message });
    }
  }
  await ping("health", `${base}/health`);
  await ping("laundry-stats", `${api}/laundry/stats`);
  const user = process.env.SMOKE_USER;
  const pass = process.env.SMOKE_PASS;
  // Only attempt login if SMOKE_USER looks like a phone number (not email).
  // Email-based admin login is covered by the dedicated smoke:admin script.
  const isPhone = user && !user.includes("@");
  if (isPhone && pass) {
    await ping("auth-login", `${api}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: user, password: pass }),
    });
  }
  console.table(results);
  if (!ok) {
    process.exit(1);
  }
})();

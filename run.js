const COMPILERS = { python: "python-3.14", js: "nodejs-24", c: "gcc-15", cpp: "g++-15" };
const hits = new Map(); // weak limit: resets when Vercel starts a new instance

module.exports = async (req, res) => {
  const reply = (status, stderr, stdout = "", exitCode = 1) => res.status(status).json({ stdout, stderr, exitCode });
  if (req.method !== "POST") return reply(405, "Use POST.");

  const ip = String(req.headers["x-forwarded-for"] || "?").split(",")[0];
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 10) return reply(429, "Too many runs. Wait one minute.");
  hits.set(ip, [...recent, now]);

  const { language, code } = req.body || {};
  if (!Object.hasOwn(COMPILERS, language) || typeof code !== "string") return reply(400, "Bad request.");
  if (code.length > 20000) return reply(413, "Code is too long.");
  const key = process.env.ONLINECOMPILER_API_KEY;
  if (!key) return reply(500, "Server is missing ONLINECOMPILER_API_KEY.");

  try {
    const r = await fetch("https://api.onlinecompiler.io/api/run-code-sync/", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({ compiler: COMPILERS[language], code, input: "" }),
      signal: AbortSignal.timeout(35000),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return reply(r.status, `Compiler service error (${r.status}).`);
    const code_ = d.exit_code ?? (d.status === "success" ? 0 : 1);
    const err = d.error || (code_ !== 0 ? `Run failed (${d.signal || d.status || code_}).` : "");
    return reply(200, err, d.output || "", code_);
  } catch {
    return reply(502, "Could not reach the compiler service.");
  }
};

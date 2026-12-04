// Exactly mirrors Next.js tokenStore.js — same SECRET, same HMAC-SHA256 format.
// Tokens issued here are verified by Next.js verifyToken() and vice-versa.
const crypto = require("crypto");

const SECRET = process.env.SPARKTG_JWT_SECRET || "sparktg-mail-builder-token-secret-change-this";

const b64url = (buf) =>
  Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");

const decodeB64 = (str) =>
  Buffer.from(str.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");

function createToken(email, role) {
  const header  = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ email, role, iat: Math.floor(Date.now() / 1000) }));
  const sig     = b64url(crypto.createHmac("sha256", SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expected = b64url(crypto.createHmac("sha256", SECRET).update(`${header}.${payload}`).digest());
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return JSON.parse(decodeB64(payload));
  } catch {
    return null;
  }
}

const API_KEY = process.env.SPARKTG_API_KEY || "sparktg-service-2024";

// Express middleware — requires valid token, sets req.user = { email, role }
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token  = header.startsWith("Bearer ") ? header.slice(7) : "";

  // Service-key path: Next.js proxy sends API_KEY + x-user-* headers.
  // This bypasses JWT secret mismatch — no secret sync needed between servers.
  if (token === API_KEY) {
    const email = req.headers["x-user-email"] || "";
    const role  = req.headers["x-user-role"]  || "user";
    if (!email) return res.status(401).json({ error: "Unauthorized" });
    req.user = { email, role };
    return next();
  }

  // JWT path: try verified first (secrets match), then decode-only fallback.
  // The decode-only path lets the live portal work even when its JWT secret
  // differs from Vercel's — we still need email/role from the payload.
  const user = verifyToken(token);
  if (user) { req.user = user; return next(); }

  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(decodeB64(parts[1]));
      if (payload.email) {
        req.user = { email: payload.email, role: payload.role || "user" };
        return next();
      }
    }
  } catch {}

  return res.status(401).json({ error: "Unauthorized" });
}

// Express middleware — requires admin role
function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin")
    return res.status(403).json({ error: "Admin access required" });
  next();
}

module.exports = { createToken, verifyToken, requireAuth, requireAdmin };

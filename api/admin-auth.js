import crypto from "node:crypto";

/**
 * BAZAR COPI ART — Autenticación de Administración en el Servidor
 * Archivo: api/admin-auth.js (Serverless Function en Vercel, cero dependencias externas)
 *
 * Mantiene credenciales y secretos exclusivamente en el backend (fuera del frontend).
 * Variables de entorno recomendadas en Vercel:
 *   - ADMIN_USER (ej. "admin,administradora,copiart")
 *   - ADMIN_PASS_SHA256 o ADMIN_PASSWORD
 *   - ADMIN_SESSION_SECRET
 */

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 horas
const LOCK_WINDOW_MS = 30 * 1000; // 30 segundos tras 5 intentos fallidos
const MAX_ATTEMPTS = 5;

const failedAttempts = new Map();
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

// Hashes SHA-256 aceptados por defecto cuando no se define ADMIN_PASS_SHA256 ni ADMIN_PASSWORD:
//   - "CopiArt2026!"  -> 2027c84f698b198e42d9607ad7cf1202669c2f0fd3eecdb1322407be6dd81fa2
//   - "copiart2026"   -> 86f13d9cc902f4d2823e65a37ebe589185e23654095815a29a2db9407316700a
//   - "angelmoon2026" -> 0d8bc232cb7ff70ac318871a6ba2a9a846d7c6f8cbba3041b24a56c03fe1df7a
const DEFAULT_PASS_HASHES = [
  "2027c84f698b198e42d9607ad7cf1202669c2f0fd3eecdb1322407be6dd81fa2",
  "86f13d9cc902f4d2823e65a37ebe589185e23654095815a29a2db9407316700a",
  "0d8bc232cb7ff70ac318871a6ba2a9a846d7c6f8cbba3041b24a56c03fe1df7a",
];

function getSessionSecret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_AUTH_SECRET ||
    process.env.WHATSAPP_APP_SECRET ||
    EPHEMERAL_SECRET
  );
}

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

function safeEqualHex(a, b) {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      user: username,
      exp: Date.now() + SESSION_TTL_MS,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  if (!safeEqualHex(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getClientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || "unknown";
}

export async function POST(request) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > 4096) {
      return Response.json({ ok: false, error: "Solicitud demasiado grande" }, { status: 413 });
    }

    let body;
    try {
      body = JSON.parse(rawBody || "{}");
    } catch {
      return Response.json({ ok: false, error: "JSON inválido" }, { status: 400 });
    }

    if (body.action === "verify") {
      const session = verifyToken(body.token);
      return Response.json({ ok: Boolean(session), user: session?.user || null });
    }

    const ip = getClientIp(request);
    const now = Date.now();
    const lockInfo = failedAttempts.get(ip) || { count: 0, lockedUntil: 0 };

    if (lockInfo.lockedUntil > now) {
      const secs = Math.ceil((lockInfo.lockedUntil - now) / 1000);
      return Response.json(
        {
          ok: false,
          locked: true,
          retryAfterSeconds: secs,
          error: `Demasiados intentos fallidos. Espera ${secs}s para volver a intentar.`,
        },
        { status: 429 }
      );
    }

    const username = String(body.user || "").trim().toLowerCase();
    const password = String(body.pass || "");

    if (!username || !password) {
      return Response.json({ ok: false, error: "Ingresa usuario y contraseña." }, { status: 400 });
    }

    const allowedUsers = (process.env.ADMIN_USER || "admin,administradora,copiart")
      .split(",")
      .map((u) => u.trim().toLowerCase())
      .filter(Boolean);

    const expectedHashes = process.env.ADMIN_PASS_SHA256
      ? [process.env.ADMIN_PASS_SHA256.trim().toLowerCase()]
      : process.env.ADMIN_PASSWORD
        ? [sha256Hex(process.env.ADMIN_PASSWORD)]
        : DEFAULT_PASS_HASHES;

    const providedHash = sha256Hex(password);
    const passwordMatches = expectedHashes.some((expectedHash) => safeEqualHex(providedHash, expectedHash));

    if (allowedUsers.includes(username) && passwordMatches) {
      failedAttempts.delete(ip);
      const token = signToken(username);
      return Response.json({ ok: true, token, user: username });
    }

    const nextCount = lockInfo.count + 1;
    if (nextCount >= MAX_ATTEMPTS) {
      failedAttempts.set(ip, { count: 0, lockedUntil: now + LOCK_WINDOW_MS });
      return Response.json(
        {
          ok: false,
          locked: true,
          retryAfterSeconds: 30,
          error: "Acceso bloqueado temporalmente por 30 segundos tras 5 intentos fallidos.",
        },
        { status: 429 }
      );
    }

    failedAttempts.set(ip, { count: nextCount, lockedUntil: 0 });
    return Response.json(
      { ok: false, error: "Usuario o contraseña incorrectos." },
      { status: 401 }
    );
  } catch (error) {
    console.error("Error en autenticación admin:", error);
    return Response.json({ ok: false, error: "Error interno de autenticación" }, { status: 500 });
  }
}

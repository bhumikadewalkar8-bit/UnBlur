import { createServer } from "node:http";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { analyzeProject } from "./src/analyzer.js";
import { createPostgresStore } from "./src/postgres-store.js";
import { createSessionCookie, getVerifiedSessionId, parseSessionCookie } from "./src/session.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DATA_DIR = path.join(__dirname, "data");
const MAX_BODY_BYTES = 50_000;

function json(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function getAllowedOrigin(request, allowedOrigin) {
  const origin = request.headers.origin;
  return origin && origin === allowedOrigin ? origin : null;
}

function applyCors(response, origin) {
  if (origin) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Vary", "Origin");
  }
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
}

async function readJson(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw Object.assign(new Error("Request body is too large."), { statusCode: 413 });
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    throw Object.assign(new Error("A JSON request body is required."), { statusCode: 400 });
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), { statusCode: 400 });
  }
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function passwordsMatch(password, storedPassword) {
  const actual = scryptSync(password, storedPassword.salt, 64);
  const expected = Buffer.from(storedPassword.hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function validateCredentials(body, requireName = false) {
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("A valid email address is required."), { statusCode: 400 });
  }
  if (password.length < 8) {
    throw Object.assign(new Error("Password must be at least 8 characters."), { statusCode: 400 });
  }
  if (requireName && name.length < 2) {
    throw Object.assign(new Error("Name must be at least 2 characters."), { statusCode: 400 });
  }

  return { email, password, name };
}

function validateAnalysisRequest(body) {
  const projectDescription = typeof body?.projectDescription === "string"
    ? body.projectDescription.trim()
    : "";
  const projectType = typeof body?.projectType === "string" ? body.projectType.trim() : "";

  if (projectDescription.length < 10) {
    throw Object.assign(
      new Error("Project description must be at least 10 characters."),
      { statusCode: 400 },
    );
  }

  return { projectDescription, projectType };
}

async function loadUsers(usersFile) {
  try {
    const contents = await readFile(usersFile, "utf8");
    return JSON.parse(contents);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

async function saveUsers(usersFile, users) {
  const temporaryFile = `${usersFile}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(users, null, 2), "utf8");
  await rename(temporaryFile, usersFile);
}

export function createApp({
  allowedOrigin = process.env.ALLOWED_ORIGIN || "http://127.0.0.1:5173",
  sessionSecret = process.env.SESSION_SECRET,
  databaseUrl = process.env.DATABASE_URL,
  dataDir = DEFAULT_DATA_DIR,
  analyzer = analyzeProject,
} = {}) {
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }

  const usersFile = path.join(dataDir, "users.json");
  const sessions = new Map();
  const postgresStore = databaseUrl ? createPostgresStore(databaseUrl) : null;

  return createServer(async (request, response) => {
    const origin = getAllowedOrigin(request, allowedOrigin);
    applyCors(response, origin);

    if (request.method === "OPTIONS") {
      response.writeHead(origin ? 204 : 403);
      response.end();
      return;
    }

    try {
      if (postgresStore) {
        await postgresStore.initialize();
      }

      const url = new URL(request.url, "http://localhost");

      if (request.method === "POST" && url.pathname === "/api/auth/register") {
        const { email, password, name } = validateCredentials(await readJson(request), true);
        const existingUser = postgresStore
          ? await postgresStore.getUser(email)
          : (await loadUsers(usersFile))[email];

        if (existingUser) {
          throw Object.assign(new Error("An account with this email already exists."), { statusCode: 409 });
        }

        const user = {
          id: randomUUID(),
          email,
          name,
          password: hashPassword(password),
          createdAt: new Date().toISOString(),
        };
        if (postgresStore) {
          await postgresStore.createUser(user);
        } else {
          const users = await loadUsers(usersFile);
          users[email] = user;
          await mkdir(dataDir, { recursive: true });
          await saveUsers(usersFile, users);
        }

        const sessionId = randomUUID();
        if (postgresStore) {
          await postgresStore.createSession(sessionId, user.id);
        } else {
          sessions.set(sessionId, user.id);
        }
        response.setHeader("Set-Cookie", createSessionCookie(sessionId, sessionSecret));
        json(response, 201, { data: { user: { id: user.id, email, name } } });
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/auth/login") {
        const { email, password } = validateCredentials(await readJson(request));
        const user = postgresStore
          ? await postgresStore.getUser(email)
          : (await loadUsers(usersFile))[email];

        if (!user?.password || !passwordsMatch(password, user.password)) {
          throw Object.assign(new Error("Email or password is incorrect."), { statusCode: 401 });
        }

        const sessionId = randomUUID();
        if (postgresStore) {
          await postgresStore.createSession(sessionId, user.id);
        } else {
          sessions.set(sessionId, user.id);
        }
        response.setHeader("Set-Cookie", createSessionCookie(sessionId, sessionSecret));
        json(response, 200, { data: { user: { id: user.id, email, name: user.name } } });
        return;
      }

      if (request.method === "POST" && url.pathname === "/api/brief/analyze") {
        const sessionId = parseSessionCookie(request.headers.cookie);
        const verifiedSessionId = getVerifiedSessionId(sessionId, sessionSecret);
        const userId = verifiedSessionId
          ? (postgresStore
            ? await postgresStore.getSessionUserId(verifiedSessionId)
            : sessions.get(verifiedSessionId))
          : undefined;

        if (!userId) {
          throw Object.assign(new Error("Authentication is required."), { statusCode: 401 });
        }

        const input = validateAnalysisRequest(await readJson(request));
        const analysis = await analyzer(input);
        json(response, 200, { data: analysis });
        return;
      }

      json(response, 404, { message: "Route not found." });
    } catch (error) {
      const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
      if (statusCode === 500) {
        console.error(error);
      }
      json(response, statusCode, {
        message: statusCode === 500 ? "An unexpected server error occurred." : error.message,
      });
    }
  });
}

export function startServer() {
  const envFile = path.join(__dirname, ".env");
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }

  const port = Number(process.env.PORT || 3000);
  const server = createApp();
  server.listen(port, "0.0.0.0", () => {
    console.log(`UnBlur API listening on http://0.0.0.0:${port}`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
}

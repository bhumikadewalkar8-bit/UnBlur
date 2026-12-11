import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";

import { createApp } from "../server.js";

const analysis = {
  clarityScore: 72,
  confirmedRequirements: [{ requirement: "Track study progress" }],
  unclearRequirements: [{ item: "AI recommendations", reason: "The recommendation criteria are unclear." }],
  missingDecisions: [{ decision: "Target users", reason: "The intended age group is not specified." }],
  scopeRisks: [{ risk: "AI behavior may be difficult to define", severity: "medium" }],
  clientQuestions: [{ question: "Which study data should be tracked?" }],
  deliverables: [{ task: "Study progress dashboard" }],
  keyFindings: [{ title: "Missing target audience", detail: "Define the primary users.", tone: "box" }],
  quickInsight: "The idea has a clear core but needs audience and feature decisions.",
};

let server;
let baseUrl;
let dataDir;

before(async () => {
  dataDir = await mkdtemp(path.join(tmpdir(), "unblur-"));
  server = createApp({
    allowedOrigin: "http://127.0.0.1:5173",
    sessionSecret: "test-session-secret-that-is-at-least-32-characters",
    dataDir,
    analyzer: async (input) => {
      assert.equal(input.projectDescription, "A student study tracker app");
      assert.equal(input.projectType, "Web App");
      return analysis;
    },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
  await rm(dataDir, { recursive: true, force: true });
});

test("registers, authenticates, and analyzes a project", async () => {
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    }),
  });

  assert.equal(registerResponse.status, 201);
  const setCookie = registerResponse.headers.get("set-cookie");
  assert.match(setCookie, /SameSite=None/);
  assert.match(setCookie, /Secure/);
  const cookie = setCookie.split(";")[0];

  const analysisResponse = await fetch(`${baseUrl}/api/brief/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify({
      projectDescription: "A student study tracker app",
      projectType: "Web App",
    }),
  });

  assert.equal(analysisResponse.status, 200);
  assert.deepEqual((await analysisResponse.json()).data, analysis);
});

test("rejects analysis without authentication", async () => {
  const response = await fetch(`${baseUrl}/api/brief/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      projectDescription: "A student study tracker app",
      projectType: "Web App",
    }),
  });

  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "Authentication is required.");
});

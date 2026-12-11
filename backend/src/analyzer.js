import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ANALYSIS_SCHEMA, validateAnalysis } from "./analysis-schema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SYSTEM_PROMPT_PATH = path.join(__dirname, "..", "..", "frontend", "src", "ai", "system_prompt.txt");

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("Gemini returned no JSON analysis.");
  }
  return JSON.parse(match[0]);
}

export async function analyzeProject({ projectDescription, projectType }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error("AI analysis is not configured. Set GEMINI_API_KEY on the backend."),
      { statusCode: 503 },
    );
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const systemPrompt = await readFile(SYSTEM_PROMPT_PATH, "utf8");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{
          role: "user",
          parts: [{
            text: `Project type: ${projectType || "Not specified"}\nProject description: ${projectDescription}`,
          }],
        }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_SCHEMA,
        },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    console.error(`Gemini request failed (${response.status}): ${detail}`);
    throw Object.assign(new Error("AI analysis is temporarily unavailable."), { statusCode: 502 });
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  if (!text) {
    throw Object.assign(new Error("AI analysis returned an empty response."), { statusCode: 502 });
  }

  try {
    return validateAnalysis(extractJson(text));
  } catch (error) {
    console.error(error);
    throw Object.assign(new Error("AI analysis returned an invalid response."), { statusCode: 502 });
  }
}

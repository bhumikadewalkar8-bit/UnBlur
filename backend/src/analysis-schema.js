export const ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    clarityScore: { type: "integer", minimum: 0, maximum: 100 },
    confirmedRequirements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          requirement: { type: "string" },
        },
        required: ["requirement"],
      },
    },
    unclearRequirements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          reason: { type: "string" },
        },
        required: ["item", "reason"],
      },
    },
    missingDecisions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          decision: { type: "string" },
          reason: { type: "string" },
        },
        required: ["decision", "reason"],
      },
    },
    scopeRisks: {
      type: "array",
      items: {
        type: "object",
        properties: {
          risk: { type: "string" },
          severity: { type: "string", enum: ["low", "medium", "high"] },
        },
        required: ["risk", "severity"],
      },
    },
    clientQuestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
        },
        required: ["question"],
      },
    },
    deliverables: {
      type: "array",
      items: {
        type: "object",
        properties: {
          task: { type: "string" },
        },
        required: ["task"],
      },
    },
    keyFindings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          detail: { type: "string" },
          tone: { type: "string", enum: ["alert", "box", "bolt"] },
        },
        required: ["title", "detail", "tone"],
      },
    },
    quickInsight: { type: "string" },
  },
  required: [
    "clarityScore",
    "confirmedRequirements",
    "unclearRequirements",
    "missingDecisions",
    "scopeRisks",
    "clientQuestions",
    "deliverables",
    "keyFindings",
    "quickInsight",
  ],
};

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateStringArray(value, fieldName) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || !item.trim())) {
    throw new Error(`Gemini returned invalid ${fieldName}.`);
  }
}

function validateObjectArray(value, fieldName, fields) {
  if (!Array.isArray(value)) {
    throw new Error(`Gemini returned invalid ${fieldName}.`);
  }

  for (const item of value) {
    if (!isObject(item)) {
      throw new Error(`Gemini returned invalid ${fieldName}.`);
    }
    for (const field of fields) {
      if (typeof item[field] !== "string" || !item[field].trim()) {
        throw new Error(`Gemini returned invalid ${fieldName}.`);
      }
    }
  }
}

export function validateAnalysis(value) {
  if (!isObject(value)
    || !Number.isInteger(value.clarityScore)
    || value.clarityScore < 0
    || value.clarityScore > 100
    || typeof value.quickInsight !== "string"
    || !value.quickInsight.trim()) {
    throw new Error("Gemini returned an invalid analysis.");
  }

  validateObjectArray(value.confirmedRequirements, "confirmedRequirements", ["requirement"]);
  validateObjectArray(value.unclearRequirements, "unclearRequirements", ["item", "reason"]);
  validateObjectArray(value.missingDecisions, "missingDecisions", ["decision", "reason"]);
  validateObjectArray(value.scopeRisks, "scopeRisks", ["risk", "severity"]);
  validateObjectArray(value.clientQuestions, "clientQuestions", ["question"]);
  validateObjectArray(value.deliverables, "deliverables", ["task"]);
  validateObjectArray(value.keyFindings, "keyFindings", ["title", "detail", "tone"]);
  validateStringArray(
    value.keyFindings.map((item) => item.tone),
    "keyFinding tones",
  );

  if (value.scopeRisks.some((item) => !["low", "medium", "high"].includes(item.severity))) {
    throw new Error("Gemini returned invalid scope risk severity.");
  }
  if (value.keyFindings.some((item) => !["alert", "box", "bolt"].includes(item.tone))) {
    throw new Error("Gemini returned invalid key finding tones.");
  }

  return value;
}

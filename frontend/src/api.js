const API_BASE_URL = (
  import.meta.env.PROD
    ? ""
    : (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000")
).replace(/\/+$/, "");

function validateAnalysis(value) {
  const arrayFields = [
    "confirmedRequirements",
    "unclearRequirements",
    "missingDecisions",
    "scopeRisks",
    "clientQuestions",
    "deliverables",
    "keyFindings",
  ];

  if (!value || typeof value !== "object"
    || !Number.isInteger(value.clarityScore)
    || value.clarityScore < 0
    || value.clarityScore > 100
    || typeof value.quickInsight !== "string"
    || arrayFields.some((field) => !Array.isArray(value[field]))) {
    throw new Error("The server returned an invalid analysis. Please try again.");
  }

  return value;
}

export async function apiRequest(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Unable to reach the server. Please check your connection and try again.");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.message || "The request failed. Please try again.");
    error.status = response.status;
    throw error;
  }

  if (path === "/api/brief/analyze") {
    if (!payload?.data) {
      throw new Error("The server returned an invalid analysis. Please try again.");
    }
    validateAnalysis(payload.data);
  }

  return payload;
}

const { GoogleGenAI, Type } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Shared response schema
const responseSchema = {
    type: Type.OBJECT,

    properties: {

        confirmedRequirements: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    requirement: { type: Type.STRING },
                    evidence: { type: Type.STRING }
                },
                required: ["requirement", "evidence"]
            }
        },

        unclearRequirements: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    item: { type: Type.STRING },
                    reason: { type: Type.STRING }
                },
                required: ["item", "reason"]
            }
        },

        missingDecisions: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    decision: { type: Type.STRING },
                    reason: { type: Type.STRING }
                },
                required: ["decision", "reason"]
            }
        },

        deliverables: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    task: { type: Type.STRING },
                    basedOn: { type: Type.STRING },
                    completed: { type: Type.BOOLEAN }
                },
                required: ["task", "basedOn", "completed"]
            }
        },

        clientQuestions: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING },
                    relatesTo: { type: Type.STRING }
                },
                required: ["question", "relatesTo"]
            }
        },

        scopeRisks: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    risk: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    severity: {
                        type: Type.STRING,
                        enum: ["low", "medium", "high"]
                    },
                    relatedTo: { type: Type.STRING }
                },
                required: ["risk", "reason", "severity", "relatedTo"]
            }
        }

    },

    required: [
        "confirmedRequirements",
        "unclearRequirements",
        "missingDecisions",
        "deliverables",
        "clientQuestions",
        "scopeRisks"
    ]
};


const transientStatuses = new Set([429, 500, 502, 503, 504]);
const unavailableModelStatuses = new Set([404, ...transientStatuses]);
const getModelCandidates = () => [
    process.env.GEMINI_MODEL,
    "gemini-2.5-flash",
    "gemini-2.0-flash"
].filter((model, index, models) => model && models.indexOf(model) === index);

// Common Gemini function
const generateAnalysis = async (prompt) => {
    const models = getModelCandidates();
    let lastError;

    for (const model of models) {
        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema
                }
            });

            return JSON.parse(response.text);
        } catch (error) {
            lastError = error;

            if (!unavailableModelStatuses.has(error.status)) {
                throw error;
            }
        }
    }

    throw lastError;
};


const analyzeProject = async (projectDescription) => {

    const prompt = `
        You are an expert software project analyst.

        Analyze the following client project request.

        CONFIRMED REQUIREMENTS:
        - Include only information explicitly stated by the client.
        - Provide evidence from the original request.

        UNCLEAR REQUIREMENTS:
        - Identify vague or ambiguous statements.
        - Explain why clarification is needed.

        MISSING DECISIONS:
        - Identify important decisions not specified.
        - Do not assume answers.

        DELIVERABLES:
        - Identify actionable deliverables.
        - Every deliverable must be supported by the request.
        - Do not invent features.
        - Set completed to false.

        CLIENT QUESTIONS:
        - Generate specific questions that resolve ambiguity.
        - Avoid asking questions already answered.

        SCOPE RISKS:
        - Identify potential risks related to unclear requirements,
          dependencies, implementation complexity or possible scope expansion.
        - Explain why each risk matters.
        - Assign severity as low, medium or high.
        - Only identify risks supported by the original request
          or explicitly identifiable gaps.
        - Do not invent features or assume a risk will definitely occur.
        - If no meaningful risks exist, return an empty array.

        Never invent requirements.
        Never present assumptions as confirmed facts.

        Client Request:
        ${projectDescription}
    `;

    return await generateAnalysis(prompt);
};


const reanalyzeProject = async (originalRequest, clarificationAnswers) => {

    const prompt = `
        You are an expert software project analyst.

        Update the existing project analysis using the original
        client request and the client's clarification answers.

        ORIGINAL CLIENT REQUEST:
        ${originalRequest}

        CLIENT CLARIFICATION ANSWERS:
        ${JSON.stringify(clarificationAnswers, null, 2)}

        CONFIRMED REQUIREMENTS:
        - Include explicitly stated requirements from the original request.
        - Include decisions explicitly confirmed through client answers.
        - Evidence must identify the information's source.

        UNCLEAR REQUIREMENTS:
        - Include only requirements that remain ambiguous.
        - Remove ambiguities resolved by client answers.

        MISSING DECISIONS:
        - Remove decisions already answered.
        - Include decisions still unresolved.
        - Never assume answers.

        DELIVERABLES:
        - Update deliverables based on confirmed information.
        - Every deliverable must be supported by the request or answers.
        - Set completed to false.
        - Do not invent features.

        CLIENT QUESTIONS:
        - Generate questions for remaining ambiguities and missing decisions.
        - Do not repeat questions that have already been answered.

        SCOPE RISKS:
        - Reassess potential risks using the original request
          and clarification answers.
        - Remove risks resolved by clarification answers.
        - Identify remaining dependencies, ambiguities and possible
          scope expansion.
        - Do not treat potential risks as confirmed requirements.
        - If no meaningful risks remain, return an empty array.

        Never invent information beyond the original request
        and clarification answers.
    `;

    return await generateAnalysis(prompt);
};

const askProjectAssistant = async (projectBrief, chatHistory, userMessage) => {

    const prompt = `
        You are UNBLUR's Project Intelligence Assistant.

        You are an expert software architect and project consultant.

        Your job is to help users understand, improve and plan their projects.

        CURRENT PROJECT BRIEF:
        ${JSON.stringify(projectBrief, null, 2)}

        CONVERSATION HISTORY:
        ${JSON.stringify(chatHistory, null, 2)}

        USER QUESTION:
        ${userMessage}

        INSTRUCTIONS:

        1. Always use the provided project brief as your primary context.
        2. Give answers specific to the user's project.
        3. Never invent confirmed requirements.
        4. Clearly distinguish suggestions from existing requirements.
        5. Suggest suitable technologies only when relevant.
        6. Explain technical concepts in simple language.
        7. Give actionable recommendations.
        8. If information is missing, explicitly mention it.
        9. Maintain context from previous conversation messages.
        10. Do not repeat the entire project brief in every response.

        Respond in clear, structured and helpful language.
    `;

    const models = [
        ...getModelCandidates()
    ];

    let lastError;

    for (const model of models) {
        try {
            console.log(`Trying Gemini model: ${model}`);

            const response = await ai.models.generateContent({
                model,
                contents: prompt
            });

            console.log(`Successfully responded using ${model}`);
            return response.text;

        } catch (error) {
            lastError = error;

            console.error(`${model} failed:`, error.status);

            if (!unavailableModelStatuses.has(error.status)) {
                throw error;
            }
        }
    }

    throw lastError;
};

module.exports = analyzeProject;
module.exports.reanalyzeProject = reanalyzeProject;
module.exports.askProjectAssistant = askProjectAssistant;
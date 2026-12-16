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


// Common Gemini function
const generateAnalysis = async (prompt) => {

    const response = await ai.models.generateContent({

        model: "gemini-3.5-flash",

        contents: prompt,

        config: {
            responseMimeType: "application/json",
            responseSchema
        }

    });

    return JSON.parse(response.text);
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

const askProjectAssistant = async (projectContext, chatHistory, userMessage) => {

    const isDraft = projectContext.mode === "draft";

    const projectInformation = isDraft
        ? `
            PROJECT IDEA:
            ${projectContext.projectDescription}

            PROJECT TYPE:
            ${projectContext.projectType}

            NOTE:
            This project has not been analyzed yet.
            Help the user explore and clarify their idea.
            Do not pretend that confirmed requirements or
            a complete project brief already exist.
        `
        : `
            EXISTING PROJECT BRIEF:
            ${JSON.stringify(projectContext.brief, null, 2)}
        `;

    const prompt = `
        You are UNBLUR's Project Intelligence Assistant.

        You are an expert software architect and project consultant.

        Help users understand, improve, clarify and plan their projects.

        PROJECT CONTEXT:
        ${projectInformation}

        CONVERSATION HISTORY:
        ${JSON.stringify(chatHistory, null, 2)}

        USER QUESTION:
        ${userMessage}

        INSTRUCTIONS:

        1. Give answers specific to the user's project.
        2. Never invent confirmed requirements.
        3. Clearly distinguish suggestions from existing requirements.
        4. Suggest suitable technologies when relevant.
        5. Explain technical concepts in simple language.
        6. Give actionable recommendations.
        7. If information is missing, explicitly mention it.
        8. Maintain context from previous conversation messages.
        9. Do not repeat the entire project context in every response.
        10. If the project is still a draft, help the user clarify
            their idea before making assumptions.
        11. Never claim that the project has been analyzed if it has not.

        Respond in clear, structured and helpful language.
    `;

    const models = [
        "gemini-3.8-flash",
        "gemini-3.5-flash"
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

            if (![429, 500, 502, 503, 504].includes(error.status)) {
                throw error;
            }
        }
    }

    throw lastError;
};

module.exports = analyzeProject;
module.exports.reanalyzeProject = reanalyzeProject;
module.exports.askProjectAssistant = askProjectAssistant;
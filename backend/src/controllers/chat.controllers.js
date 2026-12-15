const Brief = require("../models/brief.models");
const analyzeProject = require("../services/gemini.service");

const chatWithAssistant = async (req, res) => {
    try {
        const { briefId, draftContext, message, chatHistory = [] } = req.body;

        if ((!briefId && !draftContext?.projectDescription?.trim()) || !message?.trim()) {
            return res.status(400).json({
                success: false,
                message: "A project brief or draft idea and message are required."
            });
        }

        if (!Array.isArray(chatHistory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid chat history."
            });
        }

        if (chatHistory.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Conversation is too long. Start a new chat."
            });
        }

        let projectContext = draftContext;

        if (briefId) {
            const brief = await Brief.findOne({
                _id: briefId,
                user: req.user.id
            });

            if (!brief) {
                return res.status(404).json({
                    success: false,
                    message: "Project brief not found."
                });
            }

            projectContext = brief.toObject();
        }

        const answer = await analyzeProject.askProjectAssistant(
            projectContext,
            chatHistory,
            message.trim()
        );

        return res.status(200).json({
            success: true,
            answer
        });

    } catch (error) {
        console.error("Chat Assistant Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process your question right now."
        });
    }
};

module.exports = { chatWithAssistant };
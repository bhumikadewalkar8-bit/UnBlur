const Brief = require("../models/brief.models");
const analyzeProject = require("../services/gemini.service");

const chatWithAssistant = async (req, res) => {
    try {
        const {
            briefId,
            projectDescription,
            projectType,
            message,
            chatHistory = []
        } = req.body;

        if (!message?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message is required."
            });
        }

        if (!Array.isArray(chatHistory) || chatHistory.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Invalid or excessively long conversation."
            });
        }

        let projectContext;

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

            projectContext = {
                mode: "analyzed",
                brief: brief.toObject()
            };

        } else {
            if (!projectDescription?.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide your project idea first."
                });
            }

            projectContext = {
                mode: "draft",
                projectDescription: projectDescription.trim(),
                projectType: projectType || "Not specified"
            };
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
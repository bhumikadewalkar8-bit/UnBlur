const analyzeProject = require("../services/gemini.service");
const Brief = require("../models/brief.models");

const generateBrief = async (req, res) => {
  try {
    const { projectDescription } = req.body;

    if (!projectDescription || !projectDescription.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project description is required",
      });
    }

    const analysis = await analyzeProject(projectDescription);

    const newBrief = new Brief({
      originalRequest: projectDescription,
      ...analysis,
      user: req.user.id,
    });

    await newBrief.save();

    return res.status(201).json({
      success: true,
      message: "Project brief generated and saved successfully",
      data: newBrief,
    });
  } catch (error) {
    console.log("Error generating brief:", error.message);

    if ([429, 500, 502, 503, 504].includes(error.status)) {
      return res.status(503).json({
        success: false,
        message:
          "AI analysis is temporarily unavailable. Please wait a moment and try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to generate project brief",
    });
  }
};

const getAllBriefs = async (req, res) => {
  try {
    const briefs = await Brief.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: briefs.length,
      data: briefs,
    });
  } catch (error) {
    console.log("Error fetching briefs:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch project briefs",
    });
  }
};

const getBriefById = async (req, res) => {
  try {
    const { id } = req.params;

    const brief = await Brief.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!brief) {
      return res.status(404).json({
        success: false,
        message: "Project brief not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: brief,
    });
  } catch (error) {
    console.log("Error fetching brief:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch project brief",
    });
  }
};

const updateBrief = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      confirmedRequirements,
      unclearRequirements,
      missingDecisions,
      deliverables,
      clientQuestions,
      scopeRisks,
    } = req.body;

    const brief = await Brief.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!brief) {
      return res.status(404).json({
        success: false,
        message: "Project brief not found",
      });
    }

    if (confirmedRequirements !== undefined) {
      brief.confirmedRequirements = confirmedRequirements;
    }

    if (unclearRequirements !== undefined) {
      brief.unclearRequirements = unclearRequirements;
    }

    if (missingDecisions !== undefined) {
      brief.missingDecisions = missingDecisions;
    }

    if (deliverables !== undefined) {
      brief.deliverables = deliverables;
    }

    if (clientQuestions !== undefined) {
      brief.clientQuestions = clientQuestions;
    }

    if (scopeRisks !== undefined) {
      brief.scopeRisks = scopeRisks;
    }

    await brief.save();

    return res.status(200).json({
      success: true,
      message: "Project brief updated successfully",
      data: brief,
    });
  } catch (error) {
    console.log("Error updating brief:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update project brief",
    });
  }
};

const deleteBrief = async (req, res) => {
  try {
    const { id } = req.params;

    const brief = await Brief.findOneAndDelete({
      _id: id,
      user: req.user.id,
    });

    if (!brief) {
      return res.status(404).json({
        success: false,
        message: "Project brief not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project brief deleted successfully",
    });
  } catch (error) {
    console.log("Error deleting brief:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete project brief",
    });
  }
};

const submitClarification = async (req, res) => {
  try {
    const { id } = req.params;
    const { questionId, answer } = req.body;

    if (!questionId || !answer || !answer.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question ID and answer are required",
      });
    }

    const brief = await Brief.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!brief) {
      return res.status(404).json({
        success: false,
        message: "Project brief not found",
      });
    }

    const question = brief.clientQuestions.id(questionId);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Clarification question not found",
      });
    }

    question.answer = answer.trim();
    question.status = "answered";

    await brief.save();

    return res.status(200).json({
      success: true,
      message: "Clarification answer submitted successfully",
      data: question,
    });
  } catch (error) {
    console.log("Error submitting clarification:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to submit clarification",
    });
  }
};

const reanalyzeBrief = async (req, res) => {
  try {
    const { id } = req.params;

    const brief = await Brief.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!brief) {
      return res.status(404).json({
        success: false,
        message: "Project brief not found",
      });
    }

    const clarificationAnswers = brief.clientQuestions
      .filter((question) => question.status === "answered")
      .map((question) => ({
        question: question.question,
        answer: question.answer,
      }));

    if (clarificationAnswers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No clarification answers available for re-analysis",
      });
    }

    const updatedAnalysis = await analyzeProject.reanalyzeProject(
      brief.originalRequest,
      clarificationAnswers,
    );

    const previousRequirements = brief.confirmedRequirements.map((item) =>
      item.requirement.trim().toLowerCase(),
    );

    const previousQuestions = brief.clientQuestions.map((item) =>
      item.question.trim().toLowerCase(),
    );

    const addedRequirements = updatedAnalysis.confirmedRequirements.filter(
      (item) =>
        !previousRequirements.includes(item.requirement.trim().toLowerCase()),
    );

    const resolvedAmbiguities = brief.unclearRequirements.filter(
      (item) =>
        !updatedAnalysis.unclearRequirements.some(
          (updated) =>
            updated.item.trim().toLowerCase() ===
            item.item.trim().toLowerCase(),
        ),
    );

    const newQuestions = updatedAnalysis.clientQuestions.filter(
      (item) => !previousQuestions.includes(item.question.trim().toLowerCase()),
    );

    brief.confirmedRequirements = updatedAnalysis.confirmedRequirements;
    brief.unclearRequirements = updatedAnalysis.unclearRequirements;
    brief.missingDecisions = updatedAnalysis.missingDecisions;
    brief.deliverables = updatedAnalysis.deliverables;
    brief.scopeRisks = updatedAnalysis.scopeRisks;

    brief.clientQuestions.push(...newQuestions);
    brief.changeHistory = brief.changeHistory || [];
    brief.changeHistory.push({
      summary: `Reanalysis identified ${addedRequirements.length} new requirements, resolved ${resolvedAmbiguities.length} ambiguities, and ${updatedAnalysis.scopeRisks.length} remaining risks.`,

      addedRequirements,
      resolvedAmbiguities,
      remainingRisks: updatedAnalysis.scopeRisks,
      newQuestions,
    });

    await brief.save();

    return res.status(200).json({
      success: true,
      message: "Project brief re-analyzed successfully",
      data: brief,
    });
  } catch (error) {
    console.log("Error re-analyzing brief:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to re-analyze project brief",
    });
  }
};

module.exports = {
  generateBrief,
  getAllBriefs,
  getBriefById,
  updateBrief,
  deleteBrief,
  submitClarification,
  reanalyzeBrief,
};

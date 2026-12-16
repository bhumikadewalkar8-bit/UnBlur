import { useState ,useEffect} from "react";
import { apiRequest } from "../api";
import ChatAssistant from "./ChatAssistant";

function getAnalysis() {
  const storedAnalysis = sessionStorage.getItem("unblur-analysis");

  if (!storedAnalysis) {
    return null;
  }

  try {
    return JSON.parse(storedAnalysis);
  } catch {
    sessionStorage.removeItem("unblur-analysis");
    return null;
  }
}

function Icon({ name }) {
  const paths = {
    analysis: (
      <>
        <path d="M5 20V10m7 10V4m7 16v-7" />
        <path d="M3 20h18" />
      </>
    ),
    radar: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
        <path d="M12 4V2m8 10h2M12 20v2" />
      </>
    ),
    chat: (
      <>
        <path d="M5 5h14v11H9l-4 3v-3H5V5Z" />
        <path d="M8.5 9h7M8.5 12h4" />
      </>
    ),
    brief: (
      <>
        <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v5h5M9 13h6m-6 4h6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4M5 21h14" />
      </>
    ),
    sparkle: (
      <path d="M12 2c1.3 5.5 4.5 8.7 10 10-5.5 1.3-8.7 4.5-10 10-1.3-5.5-4.5-8.7-10-10 5.5-1.3 8.7-4.5 10-10Z" />
    ),
    alert: (
      <>
        <path d="M12 3 21 20H3L12 3Z" />
        <path d="M12 9v5m0 3h.01" />
      </>
    ),
    box: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="M3 8v9l9 5 9-5V8M12 13v9" />
      </>
    ),
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z" />,
    arrow: <path d="m9 18 6-6-6-6" />,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function getClarityScore(analysis) {
  if (Number.isFinite(analysis?.clarityScore)) {
    return Math.min(100, Math.max(0, analysis.clarityScore));
  }

  const ambiguityCount = analysis?.unclearRequirements?.length || 0;
  const missingCount = analysis?.missingDecisions?.length || 0;
  const riskCount = analysis?.scopeRisks?.length || 0;
  return Math.max(
    25,
    100 - ambiguityCount * 6 - missingCount * 5 - riskCount * 4,
  );
}

async function downloadReport(
  analysis,
  projectIdea,
  projectType,
  completedDeliverables = new Set(),
) {
  const { jsPDF } = await import("jspdf");
  const document = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const colors = {
    ink: [23, 23, 23],
    text: [80, 74, 68],
    muted: [119, 112, 105],
    cream: [248, 245, 240],
    card: [255, 255, 255],
    border: [235, 229, 222],
    green: [97, 145, 107],
    amber: [193, 128, 37],
    lavender: [122, 93, 186],
    red: [189, 79, 61],
  };
  let y = 0;

  function paintPage() {
    document.setFillColor(...colors.cream);
    document.rect(0, 0, pageWidth, pageHeight, "F");
    document.setFillColor(...colors.ink);
    document.rect(0, 0, pageWidth, 76, "F");
    document.setTextColor(255, 255, 255);
    document.setFont("helvetica", "bold");
    document.setFontSize(22);
    document.text("UnBlur.", margin, 48);
    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.text("DETAILED PROJECT BRIEF", pageWidth - margin, 48, {
      align: "right",
    });
    y = 104;
  }

  function ensureSpace(height) {
    if (y + height <= pageHeight - 48) {
      return;
    }
    document.addPage();
    paintPage();
  }

  function drawCard(title, body, accent = colors.amber) {
    const bodyLines = document.splitTextToSize(body, contentWidth - 54);
    const cardHeight = Math.max(64, 32 + bodyLines.length * 13);
    ensureSpace(cardHeight + 12);
    document.setFillColor(...colors.card);
    document.setDrawColor(...colors.border);
    document.roundedRect(margin, y, contentWidth, cardHeight, 10, 10, "FD");
    document.setFillColor(...accent);
    document.roundedRect(margin, y, 5, cardHeight, 2.5, 2.5, "F");
    document.setTextColor(...colors.ink);
    document.setFont("helvetica", "bold");
    document.setFontSize(11);
    document.text(title, margin + 18, y + 20);
    document.setTextColor(...colors.text);
    document.setFont("helvetica", "normal");
    document.setFontSize(10);
    document.text(bodyLines, margin + 18, y + 38);
    y += cardHeight + 12;
  }

  function drawSection(title, items, accent) {
    ensureSpace(48);
    document.setTextColor(...colors.ink);
    document.setFont("helvetica", "bold");
    document.setFontSize(16);
    document.text(title, margin, y);
    document.setDrawColor(...accent);
    document.setLineWidth(2);
    document.line(margin, y + 10, margin + 44, y + 10);
    y += 28;

    if (!items.length) {
      drawCard(
        "No items identified",
        "No information was returned for this section.",
        accent,
      );
      return;
    }

    items.forEach((item, index) => {
      const lines = document.splitTextToSize(item.text, contentWidth - 72);
      const cardHeight = Math.max(52, 28 + lines.length * 13);
      ensureSpace(cardHeight + 9);
      document.setFillColor(...colors.card);
      document.setDrawColor(...colors.border);
      document.roundedRect(margin, y, contentWidth, cardHeight, 8, 8, "FD");
      document.setFillColor(...accent);
      document.circle(margin + 20, y + 21, 4, "F");
      document.setTextColor(...colors.ink);
      document.setFont("helvetica", "bold");
      document.setFontSize(10);
      document.text(lines, margin + 34, y + 20);
      if (item.meta) {
        document.setFillColor(...item.metaBackground);
        document.roundedRect(
          margin + 34,
          y + cardHeight - 25,
          58,
          16,
          8,
          8,
          "F",
        );
        document.setTextColor(...item.metaColor);
        document.setFont("helvetica", "bold");
        document.setFontSize(8);
        document.text(item.meta, margin + 63, y + cardHeight - 14, {
          align: "center",
        });
      }
      document.setTextColor(...colors.muted);
      document.setFont("helvetica", "normal");
      document.setFontSize(8);
      document.text(
        String(index + 1).padStart(2, "0"),
        pageWidth - margin - 16,
        y + 20,
      );
      y += cardHeight + 9;
    });
  }

  paintPage();

  document.setTextColor(...colors.ink);
  document.setFont("helvetica", "bold");
  document.setFontSize(28);
  const ideaLines = document.splitTextToSize(projectIdea, contentWidth);
  document.text(ideaLines, margin, y);
  y += ideaLines.length * 30 + 15;

  document.setFillColor(...colors.card);
  document.setDrawColor(...colors.border);
  document.roundedRect(margin, y, contentWidth, 64, 10, 10, "FD");
  document.setTextColor(...colors.muted);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.text("PROJECT TYPE", margin + 18, y + 21);
  document.text("CLARITY SCORE", margin + contentWidth / 2, y + 21);
  document.setTextColor(...colors.ink);
  document.setFont("helvetica", "bold");
  document.setFontSize(13);
  document.text(projectType, margin + 18, y + 44);
  document.text(
    `${getClarityScore(analysis)}%`,
    margin + contentWidth / 2,
    y + 44,
  );
  y += 82;

  drawCard(
    "Quick Insight",
    analysis?.quickInsight || "No quick insight was provided.",
    colors.lavender,
  );

  drawSection(
    "Confirmed Requirements",
    (analysis?.confirmedRequirements || []).map((item) => ({
      text: item.requirement,
    })),
    colors.green,
  );
  drawSection(
    "Ambiguities",
    (analysis?.unclearRequirements || []).map((item) => ({
      text: `${item.item}\n${item.reason}`,
    })),
    colors.amber,
  );
  drawSection(
    "Missing Decisions",
    (analysis?.missingDecisions || []).map((item) => ({
      text: `${item.decision}\n${item.reason}`,
    })),
    colors.amber,
  );
  drawSection(
    "Scope Risks",
    (analysis?.scopeRisks || []).map((item) => {
      const severityColors = {
        low: { background: [231, 236, 231], color: [100, 114, 102] },
        medium: { background: [250, 229, 186], color: [154, 106, 33] },
        high: { background: [247, 216, 210], color: [179, 72, 56] },
      };
      const severity = severityColors[item.severity] || severityColors.medium;
      return {
        text: item.risk,
        meta: item.severity,
        metaBackground: severity.background,
        metaColor: severity.color,
      };
    }),
    colors.red,
  );
  drawSection(
    "Clarification Questions",
    (analysis?.clientQuestions || []).map((item) => ({ text: item.question })),
    colors.lavender,
  );
  drawSection(
    "Tasks to Be Completed",
    (analysis?.deliverables || []).map((item) => ({
      text: `[${completedDeliverables.has(item.task) ? "x" : " "}] ${item.task}`,
    })),
    colors.green,
  );

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setTextColor(...colors.muted);
    document.setFont("helvetica", "normal");
    document.setFontSize(8);
    document.text(
      `UnBlur Project Brief  •  ${page} / ${pageCount}`,
      pageWidth / 2,
      pageHeight - 22,
      {
        align: "center",
      },
    );
  }

  document.save("unblur-detailed-project-brief.pdf");
}

function calculateReadiness(analysis) {
  if (!analysis) return 0;

  const ambiguities = analysis.unclearRequirements?.length || 0;
  const missingDecisions = analysis.missingDecisions?.length || 0;

  const unansweredQuestions =
    analysis.clientQuestions?.filter(
      q => q.status !== "answered"
    ).length || 0;

  const risks = analysis.scopeRisks || [];

  const highRisks = risks.filter(r => r.severity === "high").length;
  const mediumRisks = risks.filter(r => r.severity === "medium").length;
  const lowRisks = risks.filter(r => r.severity === "low").length;

  const penalty =
    Math.min(ambiguities * 5, 25) +
    Math.min(missingDecisions * 6, 30) +
    Math.min(unansweredQuestions * 3, 15) +
    Math.min(highRisks * 8 + mediumRisks * 4 + lowRisks * 2, 30);

  return Math.max(0, Math.min(100, 100 - penalty));
}

function getReadinessLabel(score) {
  if (score >= 85) return "Development Ready";
  if (score >= 65) return "Nearly Ready";
  if (score >= 40) return "Needs Clarification";
  return "Not Ready";
}

function ResultsPage() {
  const projectIdea =
    sessionStorage.getItem("unblur-project-idea") || "Your project idea";
  const projectType =
    sessionStorage.getItem("unblur-project-type") || "Project";
  const [analysis, setAnalysis] = useState(() => getAnalysis());
  const [expandedBriefSections, setExpandedBriefSections] = useState({
  confirmedRequirements: true,
  unclearRequirements: true,
  missingDecisions: true,
  deliverables: true,
  clientQuestions: true,
  scopeRisks: true,
});

function toggleBriefSection(field) {
  setExpandedBriefSections((prev) => ({
    ...prev,
    [field]: !prev[field],
  }));
}
  const readinessScore = calculateReadiness(analysis);
const readinessLabel = getReadinessLabel(readinessScore);
  const [clarificationAnswers, setClarificationAnswers] = useState(() =>
  Object.fromEntries(
    (getAnalysis()?.clientQuestions || []).map((q) => [
      q._id,
      q.answer || "",
    ])
  )
);

const [submittingAnswers, setSubmittingAnswers] = useState(false);
const [reanalyzing, setReanalyzing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

useEffect(() => {
  const checkAuth = async () => {
    try {
      await apiRequest("/api/auth/me");
      setIsAuthenticated(true);
    } catch {
      setIsAuthenticated(false);
    }
  };

  checkAuth();
}, []);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState(null);
const [completedDeliverables, setCompletedDeliverables] = useState(
  () =>
    new Set(
      (getAnalysis()?.deliverables || [])
        .filter((item) => item.completed)
        .map((item) => item.task)
    )
);

const [updatingTaskIndex, setUpdatingTaskIndex] = useState(null);
  const startEditing = () => {
    setEditData(JSON.parse(JSON.stringify(analysis)));
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setEditData(null);
    setIsEditing(false);
  };

  const updateItem = (field, index, key, value) => {
    setEditData((prev) => ({
      ...prev,
      [field]: prev[field].map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addItem = (field, newItem) => {
    setEditData((prev) => ({
      ...prev,
      [field]: [...(prev[field] || []), newItem],
    }));
  };

  const removeItem = (field, index) => {
    setEditData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const toggleDeliverable = async (index) => {
  if (!analysis?._id || updatingTaskIndex !== null) return;

  const previousAnalysis = analysis;

  const updatedDeliverables = analysis.deliverables.map((item, i) =>
    i === index
      ? { ...item, completed: !item.completed }
      : item
  );

  const updatedAnalysis = {
    ...analysis,
    deliverables: updatedDeliverables,
  };

  setUpdatingTaskIndex(index);
  setAnalysis(updatedAnalysis);

  setCompletedDeliverables(
    new Set(
      updatedDeliverables
        .filter((item) => item.completed)
        .map((item) => item.task)
    )
  );

  sessionStorage.setItem(
    "unblur-analysis",
    JSON.stringify(updatedAnalysis)
  );

  try {
    const response = await apiRequest(`/api/brief/${analysis._id}`, {
      method: "PUT",
      body: JSON.stringify({
        deliverables: updatedDeliverables,
      }),
    });

    const savedAnalysis = response.data;

    setAnalysis(savedAnalysis);

    setCompletedDeliverables(
      new Set(
        (savedAnalysis.deliverables || [])
          .filter((item) => item.completed)
          .map((item) => item.task)
      )
    );

    sessionStorage.setItem(
      "unblur-analysis",
      JSON.stringify(savedAnalysis)
    );

  } catch (error) {
    setAnalysis(previousAnalysis);

    setCompletedDeliverables(
      new Set(
        previousAnalysis.deliverables
          .filter((item) => item.completed)
          .map((item) => item.task)
      )
    );

    sessionStorage.setItem(
      "unblur-analysis",
      JSON.stringify(previousAnalysis)
    );

    alert("Unable to update task. Please try again.");
  } finally {
    setUpdatingTaskIndex(null);
  }
};

  const saveChanges = async () => {
    try {
      setSaving(true);

      const payload = await apiRequest(`/api/brief/${analysis._id}`, {
        method: "PUT",
        body: JSON.stringify({
          confirmedRequirements: editData.confirmedRequirements,
          unclearRequirements: editData.unclearRequirements,
          missingDecisions: editData.missingDecisions,
          deliverables: editData.deliverables,
          clientQuestions: editData.clientQuestions,
          scopeRisks: editData.scopeRisks,
        }),
      });

      setAnalysis(payload.data);
      sessionStorage.setItem("unblur-analysis", JSON.stringify(payload.data));

      setEditData(null);
      setIsEditing(false);

      alert("Project brief updated successfully!");
    } catch (error) {
      alert(error.message || "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const submitClarifications = async () => {
  const questions = (analysis?.clientQuestions || []).filter(
    (q) => (clarificationAnswers[q._id] || "").trim()
  );

  if (!questions.length) {
    alert("Please answer at least one clarification question.");
    return;
  }

  try {
    setSubmittingAnswers(true);

    for (const question of questions) {
      await apiRequest(`/api/brief/${analysis._id}/clarifications`, {
        method: "POST",
        body: JSON.stringify({
          questionId: question._id,
          answer: clarificationAnswers[question._id].trim(),
        }),
      });
    }

    const updatedQuestions = analysis.clientQuestions.map((q) => {
      const answer = clarificationAnswers[q._id]?.trim();

      return answer
        ? { ...q, answer, status: "answered" }
        : q;
    });

    const updatedAnalysis = {
      ...analysis,
      clientQuestions: updatedQuestions,
    };

    setAnalysis(updatedAnalysis);
    sessionStorage.setItem(
      "unblur-analysis",
      JSON.stringify(updatedAnalysis)
    );

    alert("Your answers have been submitted!");
  } catch (error) {
    alert(error.message || "Unable to submit answers.");
  } finally {
    setSubmittingAnswers(false);
  }
};

const reanalyzeWithAI = async () => {
  try {
    setReanalyzing(true);

    const response = await apiRequest(
      `/api/brief/${analysis._id}/reanalyze`,
      { method: "POST" }
    );

    setAnalysis(response.data);
    sessionStorage.setItem(
      "unblur-analysis",
      JSON.stringify(response.data)
    );

    setClarificationAnswers(
      Object.fromEntries(
        (response.data.clientQuestions || []).map((q) => [
          q._id,
          q.answer || "",
        ])
      )
    );

    alert("Your project has been reanalyzed successfully!");
  } catch (error) {
    alert(error.message || "Unable to reanalyze project.");
  } finally {
    setReanalyzing(false);
  }
};
  const clarityScore = getClarityScore(analysis);
  const ambiguousCount = analysis?.unclearRequirements?.length || 0;
  const missingCount = analysis?.missingDecisions?.length || 0;
  const riskCount = analysis?.scopeRisks?.length || 0;
  const radarItems = [
    { label: "Vague Terminology", count: ambiguousCount, tone: "high" },
    { label: "Missing Decisions", count: missingCount, tone: "medium" },
    { label: "Scope Risks", count: riskCount, tone: "low" },
  ];
  const keyFindings = analysis?.keyFindings?.length
    ? analysis.keyFindings
    : [
        {
          title: "Ambiguous phrases detected",
          detail: ambiguousCount
            ? `${ambiguousCount} areas need clearer language.`
            : "No major ambiguity detected.",
          tone: "alert",
        },
        {
          title: "Missing details",
          detail: missingCount
            ? `${missingCount} decisions are not specified yet.`
            : "No required decisions are missing.",
          tone: "box",
        },
        {
          title: "Scope risk",
          detail: riskCount
            ? `${riskCount} potential scope risks were identified.`
            : "No significant scope risk was identified.",
          tone: "bolt",
        },
      ];
  const findingTargets = {
    alert: "#ambiguity-radar",
    box: "#clarification",
    bolt: "#project-brief",
  };

  return (
    <main className="results-page">
      <header className="results-header">
        <a className="results-brand" href="/" aria-label="UnBlur home">
          UnBlur.
        </a>
        <nav aria-label="Main navigation">
          <a href="/analyze">Analyze</a>
          <a href="/#features">Features</a>
          <a href="/#about">About</a>
        </nav>
        <span className="results-avatar" aria-label="Profile">
          B
        </span>
      </header>

      <section className="results-content">
        <div className="results-intro">
          <span className="results-status">
            <Icon name="sparkle" /> Analysis complete <i />
          </span>
          <div className="results-title-row">
            <div>
              <h1>Here's what we found!</h1>
              <p>
                A detailed breakdown of your project requirements with insights,
                <br className="desktop-break" /> clarifications and a structured
                project brief.
              </p>
            </div>

            <div className="brief-edit-actions">
              <a href="/my-briefs" className="my-briefs-report-button">
  My Briefs →
</a>
              {!isEditing ? (
                <button type="button" onClick={startEditing}>
                  Edit Brief
                </button>
              ) : (
                <>
                  <button type="button" onClick={cancelEditing}>
                    Cancel
                  </button>

                  <button type="button" onClick={saveChanges} disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <nav className="results-tabs" aria-label="Analysis sections">
          <a href="#analysis-overview" className="active">
            <span>
              <Icon name="analysis" />
            </span>
            Analysis
          </a>
          <a href="#ambiguity-radar">
            <span>
              <Icon name="radar" />
            </span>
            Ambiguity Radar
          </a>
          <a href="#clarification">
            <span>
              <Icon name="chat" />
            </span>
            Clarification
          </a>
          <a href="#project-brief">
            <span>
              <Icon name="brief" />
            </span>
            Project Brief
          </a>
        </nav>

        <section className="analysis-overview" id="analysis-overview">
          <div className="section-heading">
            <h2>
              <Icon name="sparkle" /> Analysis Overview
            </h2>
            <p>A quick snapshot of your project request.</p>
          </div>

          <div className="overview-grid">
            <article className="clarity-card">
              <div
                className="clarity-ring"
                style={{ "--score": `${clarityScore * 3.6}deg` }}
              >
                <div>
                  <strong>{clarityScore}%</strong>
                  <span>
                    Clarity Score <i />
                  </span>
                </div>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-row">
                <span className="summary-icon alert">
                  <Icon name="alert" />
                </span>
                <strong>{ambiguousCount} Ambiguous Phrases</strong>
                <a href="#ambiguity-radar">
                  View <Icon name="arrow" />
                </a>
              </div>
              <div className="summary-row">
                <span className="summary-icon box">
                  <Icon name="box" />
                </span>
                <strong>{missingCount} Missing Requirements</strong>
                <a href="#clarification">
                  View <Icon name="arrow" />
                </a>
              </div>
              <div className="summary-row">
                <span className="summary-icon risk">
                  <Icon name="alert" />
                </span>
                <strong>
                  {riskCount} Scope Risk{riskCount === 1 ? "" : "s"}
                </strong>
                <a href="#ambiguity-radar">
                  View <Icon name="arrow" />
                </a>
              </div>
            </article>

            <article className="quick-insight-card">
              <h3>
                <Icon name="bolt" /> Quick Insight
              </h3>
              <p>
                {analysis?.quickInsight ||
                  "Your request has a clear direction, but a few details still need clarification before development begins."}
              </p>
              <a href="#clarification">
                Explore Details <Icon name="arrow" />
              </a>
            </article>
          </div>

          <div className="readiness-card">
  <div className="readiness-header">
    <div>
      <span className="section-eyebrow">PROJECT HEALTH</span>
      <h3>Project Readiness</h3>
    </div>

    <span className="readiness-status">
      {readinessLabel}
    </span>
  </div>

  <div className="readiness-score">
    <strong>{readinessScore}</strong>
    <span>/100</span>
  </div>

  <div className="readiness-progress">
    <div
      className="readiness-progress-fill"
      style={{ width: `${readinessScore}%` }}
    />
  </div>

  <p>
    {readinessScore >= 85
      ? "Your project specification is well-defined and ready to move towards development."
      : readinessScore >= 65
      ? "Your project is progressing well, but a few details need clarification."
      : readinessScore >= 40
      ? "Several requirements and decisions need attention before development."
      : "Your project needs substantial clarification before development can begin."}
  </p>
</div>
        </section>

        <div className="results-detail-grid">
          <section className="radar-section" id="ambiguity-radar">
            <div className="section-heading">
              <h2>
                <Icon name="radar" /> Ambiguity &amp; Scope Radar
              </h2>
              <p>Potential risks and unclear areas in your request.</p>
            </div>
            <article className="radar-card">
              <div className="risk-meter">
                <div className="risk-meter-fill" />
                <strong>
                  {riskCount > 2 ? "High" : riskCount ? "Medium" : "Low"}
                </strong>
                <span>
                  Ambiguity Risk <i />
                </span>
              </div>
              <div className="radar-list">
                {radarItems.map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <b className={item.tone}>{item.count}</b>
                  </div>
                ))}
              </div>
              <p className="radar-note">
                <Icon name="alert" /> Review the highlighted areas before
                development starts.
              </p>
            </article>
          </section>

          <section className="findings-section" id="key-findings">
            <div className="section-heading">
              <h2>
                <Icon name="chat" /> Key Findings
              </h2>
              <p>Important insights from our analysis.</p>
            </div>
            <article className="findings-card">
              {keyFindings.slice(0, 3).map((finding, index) => (
                <a
                  className="finding-row"
                  href={findingTargets[finding.tone]}
                  key={`${finding.title}-${index}`}
                >
                  <span className={`finding-icon ${finding.tone}`}>
                    <Icon name={finding.tone} />
                  </span>
                  <div>
                    <strong>{finding.title}</strong>
                    <p>{finding.detail}</p>
                  </div>
                  <Icon name="arrow" />
                </a>
              ))}
            </article>
          </section>
        </div>
<section className="clarification-details" id="clarification">

  <div className="section-heading">
    <h2>
      <Icon name="chat" /> Clarification Details
    </h2>
    <p>Decisions and questions to resolve before development begins.</p>
  </div>

  <div className="clarification-grid">

    {/* MISSING DECISIONS */}
    <article className="clarification-card decisions-card">

      <div className="clarification-card-heading">
        <span className="clarification-icon decisions-icon">!</span>

        <div>
          <h3>4. Missing Decisions</h3>
          <p>Key decisions required from the client.</p>
        </div>
      </div>

      <div className="decision-list">
        {analysis?.missingDecisions?.length > 0 ? (
          analysis.missingDecisions.map((item, index) => (
            <div className="decision-item" key={index}>
              <span className="decision-dot" />

              <div className="decision-content">
                <div className="decision-title-row">
                  <strong>{item.decision}</strong>
                  <span className="decision-badge">Needs Decision</span>
                </div>

                <p>{item.reason}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="clarification-empty">
            No missing decisions were identified.
          </p>
        )}
      </div>

    </article>


    {/* CLARIFICATION QUESTIONS */}
    <article className="clarification-card questions-card">

      <div className="clarification-card-heading">
        <span className="clarification-icon questions-icon">☏</span>

        <div>
          <h3>6. Clarification Questions</h3>
          <p>Help us understand more about your idea.</p>
        </div>
      </div>

      {analysis?.clientQuestions?.length > 0 ? (
        <>
          <div className="clarification-question-list">

            {analysis.clientQuestions.map((item, index) => (
              <div
                key={item._id || index}
                className="clarification-question"
              >

                <div className="question-top">
                  <span className="question-number">{index + 1}</span>

                  <div className="question-content">
                    <p>{item.question}</p>

                    <textarea
                      placeholder="Write your answer here..."
                      value={clarificationAnswers[item._id] || ""}
                      onChange={(e) =>
                        setClarificationAnswers((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      disabled={item.status === "answered"}
                    />

                    {item.status === "answered" && (
                      <span className="answered-label">
                        ✓ Answer submitted
                      </span>
                    )}
                  </div>
                </div>

              </div>
            ))}

          </div>

          <div className="clarification-actions">

            <button
              type="button"
              className="submit-answers-btn"
              onClick={submitClarifications}
              disabled={submittingAnswers}
            >
              {submittingAnswers ? "Submitting..." : "➤ Submit Answers"}
            </button>

            <button
              type="button"
              className="reanalyze-btn"
              onClick={reanalyzeWithAI}
              disabled={
                reanalyzing ||
                !analysis.clientQuestions.some(
                  (q) => q.status === "answered"
                )
              }
            >
              {reanalyzing ? "Analyzing..." : "✧ Reanalyze with AI"}
            </button>

          </div>
        </>
      ) : (
        <p className="clarification-empty">
          No clarification questions are needed.
        </p>
      )}

    </article>


    {/* SCOPE RISKS */}
    <article className="clarification-card risks-card">

      <div className="clarification-card-heading">
        <span className="clarification-icon risks-icon">!</span>

        <div>
          <h3>7. Scope Risks</h3>
          <p>Potential risks to keep in mind.</p>
        </div>
      </div>

      <div className="risk-list">

        {analysis?.scopeRisks?.length > 0 ? (
          analysis.scopeRisks.map((item, index) => (
            <div
              className={`risk-item risk-${(item.severity || "medium").toLowerCase()}`}
              key={index}
            >

              <span className="risk-dot" />

              <div className="risk-content">

                <div className="risk-title-row">
                  <strong>{item.risk}</strong>

                  <span className={`severity-badge severity-${item.severity}`}>
                    {item.severity}
                  </span>
                </div>

                {item.reason && <p>{item.reason}</p>}

              </div>

            </div>
          ))
        ) : (
          <p className="clarification-empty">
            No scope risks were identified.
          </p>
        )}

      </div>

    </article>

  </div>
</section>

        {analysis.changeHistory?.length > 0 && (
  <section className="change-history-section">
    <div className="change-history-heading">
      <div>
        <span className="section-eyebrow">AI TRACKER</span>
        <h2>Project Change History</h2>
        <p>Track how your project evolves with every AI reanalysis.</p>
      </div>
      <span className="change-count">
        {analysis.changeHistory.length} Updates
      </span>
    </div>

    <div className="change-history-list">
      {[...analysis.changeHistory].reverse().map((change, index) => (
        <article className="change-history-card" key={index}>
          <div className="change-card-header">
            <h3>Update #{analysis.changeHistory.length - index}</h3>
            <span>
              {change.createdAt
                ? new Date(change.createdAt).toLocaleString()
                : "Recently updated"}
            </span>
          </div>

          <p className="change-summary">{change.summary}</p>

          {[
            {
              title: "New Requirements",
              items: change.addedRequirements,
              getText: item => item.requirement,
            },
            {
              title: "Resolved Ambiguities",
              items: change.resolvedAmbiguities,
              getText: item => item.item,
            },
            {
              title: "Remaining Risks",
              items: change.remainingRisks,
              getText: item => item.risk,
            },
            {
              title: "New Questions",
              items: change.newQuestions,
              getText: item => item.question,
            },
          ].map((group, groupIndex) =>
            group.items?.length > 0 && (
              <div className="change-group" key={groupIndex}>
                <h4>{group.title} ({group.items.length})</h4>
                <ul>
                  {group.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{group.getText(item)}</li>
                  ))}
                </ul>
              </div>
            )
          )}
        </article>
      ))}
    </div>
  </section>
)}

{analysis?.deliverables?.length > 0 && (
  <section className="execution-roadmap-section" id="execution-roadmap">

    <div className="section-heading">
      <h2>Project Execution Roadmap</h2>
      <p>
        Turn your project requirements into actionable tasks.
        Track your progress as you build.
      </p>
    </div>

    {(() => {
      const tasks = analysis.deliverables;
      const completed = tasks.filter(task => task.completed).length;
      const progress = Math.round((completed / tasks.length) * 100);

      return (
        <div className="roadmap-card">

          <div className="roadmap-header">
            <div>
              <span className="section-eyebrow">YOUR PROJECT JOURNEY</span>
              <h3>Tasks to be completed</h3>
            </div>

            <strong>{progress}%</strong>
          </div>

          <div className="roadmap-progress-track">
            <div
              className="roadmap-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="roadmap-stats">
            <span>✓ {completed} Completed</span>
            <span>{tasks.length - completed} Remaining</span>
          </div>

          <div className="roadmap-list">

            {tasks.map((item, index) => (
              <label
                key={item._id || index}
                className={`roadmap-task ${
                  item.completed ? "is-complete" : ""
                }`}
              >

                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  disabled={updatingTaskIndex !== null}
                  onChange={() => toggleDeliverable(index)}
                />

                <span className="roadmap-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="roadmap-task-content">
                  <strong>{item.task}</strong>

                  {item.basedOn && (
                    <small>{item.basedOn}</small>
                  )}
                </span>

                <span className="roadmap-task-status">
                  {item.completed ? "Completed" : "Pending"}
                </span>

              </label>
            ))}

          </div>

        </div>
      );
    })()}

  </section>
)}
<section className="project-brief-section" id="project-brief">

  <div className="section-heading">
    <h2>
      <Icon name="brief" /> Project Brief
    </h2>
    <p>A structured summary ready to share with your team.</p>
  </div>

  <div className="project-brief-topbar">
    <div>
      <span>PROJECT OVERVIEW</span>
      <h3>{projectIdea}</h3>
      <b>{projectType}</b>
    </div>

    {!isEditing && (
      <button
        type="button"
        className="brief-download"
        onClick={() =>
          downloadReport(
            analysis,
            projectIdea,
            projectType,
            completedDeliverables,
          )
        }
      >
        <Icon name="download" /> Download PDF
      </button>
    )}
  </div>

  <div className="project-brief-grid">

    {[
      {
        field: "confirmedRequirements",
        number: "2",
        title: "Confirmed Requirements",
        icon: "✓",
        iconClass: "confirmed",
        keys: ["requirement", "evidence"],
        labels: ["Requirement", "Evidence"],
        empty: { requirement: "", evidence: "" },
      },
      {
        field: "unclearRequirements",
        number: "3",
        title: "Unclear Requirements",
        icon: "⚠",
        iconClass: "unclear",
        keys: ["item", "reason"],
        labels: ["Item", "Reason"],
        empty: { item: "", reason: "" },
      },
      {
        field: "missingDecisions",
        number: "4",
        title: "Missing Decisions",
        icon: "!",
        iconClass: "missing",
        keys: ["decision", "reason"],
        labels: ["Decision", "Reason"],
        empty: { decision: "", reason: "" },
      },
      {
        field: "deliverables",
        number: "5",
        title: "Deliverables",
        icon: "◇",
        iconClass: "deliverables",
        keys: ["task", "basedOn"],
        labels: ["Task", "Based on"],
        empty: { task: "", basedOn: "", completed: false },
      },
      {
        field: "clientQuestions",
        number: "6",
        title: "Client Questions",
        icon: "☏",
        iconClass: "questions",
        keys: ["question", "relatesTo", "answer"],
        labels: ["Question", "Relates to", "Answer"],
        empty: {
          question: "",
          relatesTo: "",
          answer: "",
          status: "pending",
        },
      },
      {
        field: "scopeRisks",
        number: "7",
        title: "Scope Risks",
        icon: "!",
        iconClass: "risks",
        keys: ["risk", "reason"],
        labels: ["Risk", "Reason"],
        empty: { risk: "", reason: "", severity: "medium" },
      },
    ].map(({ field, number, title, icon, iconClass, keys, labels, empty }) => {

      const items = isEditing
        ? editData?.[field] || []
        : analysis?.[field] || [];

      const expanded = expandedBriefSections[field];

      return (
        <article
          className={`brief-category-card ${iconClass}`}
          key={field}
        >

          <button
            type="button"
            className="brief-category-heading"
            onClick={() => toggleBriefSection(field)}
            aria-expanded={expanded}
          >
            <span className={`brief-category-icon ${iconClass}`}>
              {icon}
            </span>

            <span className="brief-category-title">
              {number}. {title}
            </span>

            <span className={`brief-chevron ${expanded ? "expanded" : ""}`}>
              ⌄
            </span>
          </button>

          {expanded && (
            <div className="brief-category-content">

              {items.length > 0 ? (
                items.map((item, index) => (

                  <div className="brief-category-item" key={index}>

                    {keys.map((key, i) => {
                      const value = item[key];

                      return (
                        <div className="brief-category-field" key={key}>

                          {isEditing ? (
                            <>
                              <label>{labels[i]}</label>
                              <textarea
                                value={value ?? ""}
                                onChange={(e) =>
                                  updateItem(field, index, key, e.target.value)
                                }
                              />
                            </>
                          ) : (
                            value && (
                              <div className="brief-item-text">
                                {key === keys[0] && (
                                  <span className="brief-item-bullet">
                                    {field === "confirmedRequirements" ||
                                    field === "deliverables"
                                      ? "✓"
                                      : field === "clientQuestions"
                                      ? "→"
                                      : "•"}
                                  </span>
                                )}

                                <div>
                                  <p>{value}</p>

                                  {key === keys[0] &&
                                    field === "unclearRequirements" &&
                                    item.reason && (
                                      <small>{item.reason}</small>
                                    )}

                                  {key === keys[0] &&
                                    field === "scopeRisks" &&
                                    item.reason && (
                                      <small>{item.reason}</small>
                                    )}

                                  {key === keys[0] &&
                                    field === "clientQuestions" &&
                                    item.answer && (
                                      <small>Answer: {item.answer}</small>
                                    )}

                                  {key === keys[0] &&
                                    field === "missingDecisions" &&
                                    item.reason && (
                                      <small>{item.reason}</small>
                                    )}
                                </div>
                              </div>
                            )
                          )}

                        </div>
                      );
                    })}

                    {field === "scopeRisks" && isEditing && (
                      <div className="brief-category-field">
                        <label>Severity</label>
                        <select
                          value={item.severity || "medium"}
                          onChange={(e) =>
                            updateItem(
                              field,
                              index,
                              "severity",
                              e.target.value,
                            )
                          }
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    )}

                    {!isEditing && field === "scopeRisks" && (
                      <span className={`risk-severity ${item.severity || "medium"}`}>
                        {item.severity || "medium"} severity
                      </span>
                    )}

                    {isEditing && (
                      <button
                        type="button"
                        className="brief-remove-item"
                        onClick={() => removeItem(field, index)}
                      >
                        Remove
                      </button>
                    )}

                  </div>
                ))
              ) : (
                <p className="brief-empty">
                  Nothing to display here yet.
                </p>
              )}

              {isEditing && (
                <button
                  type="button"
                  className="brief-add-item"
                  onClick={() => addItem(field, { ...empty })}
                >
                  + Add {title.slice(0, -1)}
                </button>
              )}

            </div>
          )}

        </article>
      );
    })}

  </div>

</section>
        {analysis?._id && (
  <ChatAssistant briefId={analysis._id} />
)}
      </section>
    </main>
  );
}

export default ResultsPage;

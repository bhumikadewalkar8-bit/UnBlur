import { useState } from "react";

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
    analysis: <><path d="M5 20V10m7 10V4m7 16v-7" /><path d="M3 20h18" /></>,
    radar: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 4V2m8 10h2M12 20v2" /></>,
    chat: <><path d="M5 5h14v11H9l-4 3v-3H5V5Z" /><path d="M8.5 9h7M8.5 12h4" /></>,
    brief: <><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5M9 13h6m-6 4h6" /></>,
    download: <><path d="M12 3v12m-4-4 4 4 4-4M5 21h14" /></>,
    sparkle: <path d="M12 2c1.3 5.5 4.5 8.7 10 10-5.5 1.3-8.7 4.5-10 10-1.3-5.5-4.5-8.7-10-10 5.5-1.3 8.7-4.5 10-10Z" />,
    alert: <><path d="M12 3 21 20H3L12 3Z" /><path d="M12 9v5m0 3h.01" /></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="M3 8v9l9 5 9-5V8M12 13v9" /></>,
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
  return Math.max(25, 100 - ambiguityCount * 6 - missingCount * 5 - riskCount * 4);
}

async function downloadReport(analysis, projectIdea, projectType, completedDeliverables = new Set()) {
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
    document.text("DETAILED PROJECT BRIEF", pageWidth - margin, 48, { align: "right" });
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
      drawCard("No items identified", "No information was returned for this section.", accent);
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
        document.roundedRect(margin + 34, y + cardHeight - 25, 58, 16, 8, 8, "F");
        document.setTextColor(...item.metaColor);
        document.setFont("helvetica", "bold");
        document.setFontSize(8);
        document.text(item.meta, margin + 63, y + cardHeight - 14, { align: "center" });
      }
      document.setTextColor(...colors.muted);
      document.setFont("helvetica", "normal");
      document.setFontSize(8);
      document.text(String(index + 1).padStart(2, "0"), pageWidth - margin - 16, y + 20);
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
  document.text(`${getClarityScore(analysis)}%`, margin + contentWidth / 2, y + 44);
  y += 82;

  drawCard(
    "Quick Insight",
    analysis?.quickInsight || "No quick insight was provided.",
    colors.lavender,
  );

  drawSection(
    "Confirmed Requirements",
    (analysis?.confirmedRequirements || []).map((item) => ({ text: item.requirement })),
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
    document.text(`UnBlur Project Brief  •  ${page} / ${pageCount}`, pageWidth / 2, pageHeight - 22, {
      align: "center",
    });
  }

  document.save("unblur-detailed-project-brief.pdf");
}

function ResultsPage() {
  const projectIdea = sessionStorage.getItem("unblur-project-idea") || "Your project idea";
  const projectType = sessionStorage.getItem("unblur-project-type") || "Project";
  const analysis = getAnalysis();
  const [completedDeliverables, setCompletedDeliverables] = useState(() => new Set());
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
          detail: ambiguousCount ? `${ambiguousCount} areas need clearer language.` : "No major ambiguity detected.",
          tone: "alert",
        },
        {
          title: "Missing details",
          detail: missingCount ? `${missingCount} decisions are not specified yet.` : "No required decisions are missing.",
          tone: "box",
        },
        {
          title: "Scope risk",
          detail: riskCount ? `${riskCount} potential scope risks were identified.` : "No significant scope risk was identified.",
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
        <a className="results-brand" href="/" aria-label="UnBlur home">UnBlur.</a>
        <nav aria-label="Main navigation">
          <a href="/analyze">Analyze</a>
          <a href="/#features">Features</a>
          <a href="/#about">About</a>
        </nav>
        <span className="results-avatar" aria-label="Profile">B</span>
      </header>

      <section className="results-content">
        <div className="results-intro">
          <span className="results-status"><Icon name="sparkle" /> Analysis complete <i /></span>
          <div className="results-title-row">
            <div>
              <h1>Here&apos;s what we found!</h1>
              <p>A detailed breakdown of your project requirements with insights,<br className="desktop-break" /> clarifications and a structured project brief.</p>
            </div>
            <button
              type="button"
              className="results-download"
              onClick={() => downloadReport(analysis, projectIdea, projectType)}
              disabled={!analysis}
            >
              <Icon name="download" /> Download Report
            </button>
          </div>
        </div>

        <nav className="results-tabs" aria-label="Analysis sections">
          <a href="#analysis-overview" className="active"><span><Icon name="analysis" /></span>Analysis</a>
          <a href="#ambiguity-radar"><span><Icon name="radar" /></span>Ambiguity Radar</a>
          <a href="#clarification"><span><Icon name="chat" /></span>Clarification</a>
          <a href="#project-brief"><span><Icon name="brief" /></span>Project Brief</a>
        </nav>

        <section className="analysis-overview" id="analysis-overview">
          <div className="section-heading">
            <h2><Icon name="sparkle" /> Analysis Overview</h2>
            <p>A quick snapshot of your project request.</p>
          </div>

          <div className="overview-grid">
            <article className="clarity-card">
              <div className="clarity-ring" style={{ "--score": `${clarityScore * 3.6}deg` }}>
                <div><strong>{clarityScore}%</strong><span>Clarity Score <i /></span></div>
              </div>
            </article>

            <article className="summary-card">
              <div className="summary-row">
                <span className="summary-icon alert"><Icon name="alert" /></span>
                <strong>{ambiguousCount} Ambiguous Phrases</strong>
                <a href="#ambiguity-radar">View <Icon name="arrow" /></a>
              </div>
              <div className="summary-row">
                <span className="summary-icon box"><Icon name="box" /></span>
                <strong>{missingCount} Missing Requirements</strong>
                <a href="#clarification">View <Icon name="arrow" /></a>
              </div>
              <div className="summary-row">
                <span className="summary-icon risk"><Icon name="alert" /></span>
                <strong>{riskCount} Scope Risk{riskCount === 1 ? "" : "s"}</strong>
                <a href="#ambiguity-radar">View <Icon name="arrow" /></a>
              </div>
            </article>

            <article className="quick-insight-card">
              <h3><Icon name="bolt" /> Quick Insight</h3>
              <p>{analysis?.quickInsight || "Your request has a clear direction, but a few details still need clarification before development begins."}</p>
              <a href="#clarification">Explore Details <Icon name="arrow" /></a>
            </article>
          </div>
        </section>

        <div className="results-detail-grid">
          <section className="radar-section" id="ambiguity-radar">
            <div className="section-heading">
              <h2><Icon name="radar" /> Ambiguity &amp; Scope Radar</h2>
              <p>Potential risks and unclear areas in your request.</p>
            </div>
            <article className="radar-card">
              <div className="risk-meter">
                <div className="risk-meter-fill" />
                <strong>{riskCount > 2 ? "High" : riskCount ? "Medium" : "Low"}</strong>
                <span>Ambiguity Risk <i /></span>
              </div>
              <div className="radar-list">
                {radarItems.map((item) => (
                  <div key={item.label}>
                    <span>{item.label}</span>
                    <b className={item.tone}>{item.count}</b>
                  </div>
                ))}
              </div>
              <p className="radar-note"><Icon name="alert" /> Review the highlighted areas before development starts.</p>
            </article>
          </section>

          <section className="findings-section" id="key-findings">
            <div className="section-heading">
              <h2><Icon name="chat" /> Key Findings</h2>
              <p>Important insights from our analysis.</p>
            </div>
            <article className="findings-card">
              {keyFindings.slice(0, 3).map((finding, index) => (
                <a
                  className="finding-row"
                  href={findingTargets[finding.tone]}
                  key={`${finding.title}-${index}`}
                >
                  <span className={`finding-icon ${finding.tone}`}><Icon name={finding.tone} /></span>
                  <div><strong>{finding.title}</strong><p>{finding.detail}</p></div>
                  <Icon name="arrow" />
                </a>
              ))}
            </article>
          </section>
        </div>

        <section className="clarification-details" id="clarification">
          <div className="section-heading">
            <h2><Icon name="chat" /> Clarification Details</h2>
            <p>Decisions and questions to resolve before development begins.</p>
          </div>
          <div className="clarification-grid">
            <article className="clarification-card">
              <h3>Missing Decisions</h3>
              {analysis?.missingDecisions?.length > 0 ? (
                <ul>
                  {analysis.missingDecisions.map((item, index) => (
                    <li key={`${item.decision}-${index}`}>
                      <span className="missing-detail-bullet" aria-hidden="true" />
                      <strong>{item.decision}</strong>
                      <p>{item.reason}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="clarification-empty">No missing decisions were identified.</p>
              )}
            </article>

            <article className="clarification-card">
              <h3>Clarification Questions</h3>
              {analysis?.clientQuestions?.length > 0 ? (
                <ul>
                  {analysis.clientQuestions.map((item, index) => (
                    <li key={`${item.question}-${index}`}>
                      <span aria-hidden="true">?</span>
                      <p>{item.question}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="clarification-empty">No clarification questions are needed.</p>
              )}
            </article>

            <article className="clarification-card">
              <h3>Scope Risks</h3>
              {analysis?.scopeRisks?.length > 0 ? (
                <ul>
                  {analysis.scopeRisks.map((item, index) => (
                    <li key={`${item.risk}-${index}`}>
                      <span className="scope-risk-bullet" aria-hidden="true" />
                      <strong>{item.risk}</strong>
                      <b className={`severity-${item.severity}`}>{item.severity}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="clarification-empty">No scope risks were identified.</p>
              )}
            </article>
          </div>
        </section>

        <section className="project-brief-section" id="project-brief">
          <div className="section-heading">
            <h2><Icon name="brief" /> Project Brief</h2>
            <p>A structured summary ready to share with your team.</p>
          </div>
          <article className="project-brief-card">
            <div className="brief-heading">
              <div><span>Project overview</span><h3>{projectIdea}</h3></div>
              <div className="brief-heading-actions">
                <b>{projectType}</b>
                <button
                  type="button"
                  className="brief-download"
                  onClick={() => downloadReport(
                    analysis,
                    projectIdea,
                    projectType,
                    completedDeliverables,
                  )}
                  disabled={!analysis}
                >
                  <Icon name="download" /> Download Detailed PDF
                </button>
              </div>
            </div>
            <div className="brief-facts">
              <div><strong>{analysis?.confirmedRequirements?.length || 0}</strong><span>Confirmed requirements</span></div>
              <div><strong>{analysis?.deliverables?.length || 0}</strong><span>Deliverables</span></div>
              <div><strong>{analysis?.clientQuestions?.length || 0}</strong><span>Clarification questions</span></div>
            </div>
            {analysis?.deliverables?.length > 0 && (
              <div className="deliverable-section">
                <h4>Tasks to be completed</h4>
                <ul className="deliverable-list">
                  {analysis.deliverables.slice(0, 4).map((deliverable, index) => (
                    <li key={`${deliverable.task}-${index}`}>
                      <label>
                        <input
                          type="checkbox"
                          checked={completedDeliverables.has(deliverable.task)}
                          onChange={() => {
                            setCompletedDeliverables((current) => {
                              const next = new Set(current);
                              if (next.has(deliverable.task)) {
                                next.delete(deliverable.task);
                              } else {
                                next.add(deliverable.task);
                              }
                              return next;
                            });
                          }}
                        />
                        <span>{deliverable.task}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        </section>
      </section>
    </main>
  );
}

export default ResultsPage;

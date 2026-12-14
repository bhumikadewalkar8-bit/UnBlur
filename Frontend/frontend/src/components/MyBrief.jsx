import { useEffect, useState } from "react";
import { apiRequest } from "../api";

function MyBriefs() {
  const [briefs, setBriefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchBriefs();
  }, []);

  const fetchBriefs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiRequest("/api/brief");
      setBriefs(response.data || []);
    } catch (err) {
      setError(err.message || "Unable to load your briefs.");
    } finally {
      setLoading(false);
    }
  };

  const openBrief = (brief) => {
    sessionStorage.setItem("unblur-analysis", JSON.stringify(brief));
    sessionStorage.setItem("unblur-project-idea", brief.originalRequest);
    sessionStorage.setItem("unblur-project-type", "Project");

    window.location.href = "/results";
  };

  const deleteBrief = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project brief?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/api/brief/${id}`, {
        method: "DELETE",
      });

      setBriefs((prev) => prev.filter((brief) => brief._id !== id));
    } catch (err) {
      alert(err.message || "Unable to delete this brief.");
    }
  };

  if (loading) {
    return <div className="my-briefs-loading">Loading your briefs...</div>;
  }

  return (
    <main className="my-briefs-page">
      <header className="my-briefs-header">
        <a href="/" className="results-brand">UnBlur.</a>
        <a href="/analyze">+ New Analysis</a>
      </header>

      <section className="my-briefs-content">
        <div className="my-briefs-heading">
          <span>YOUR WORKSPACE</span>
          <h1>My Briefs</h1>
          <p>All your saved project analyses in one place.</p>
        </div>

        {error && <p className="my-briefs-error">{error}</p>}

        {!error && briefs.length === 0 ? (
          <div className="empty-briefs">
            <h2>No project briefs yet.</h2>
            <p>Start by analyzing your first project idea.</p>
            <a href="/analyze">Analyze a Project →</a>
          </div>
        ) : (
          <div className="my-briefs-grid">
            {briefs.map((brief) => (
              <article className="my-brief-card" key={brief._id}>
                <span className="my-brief-label">PROJECT BRIEF</span>

                <h2>{brief.originalRequest}</h2>

                <div className="my-brief-stats">
                  <span>
                    {brief.confirmedRequirements?.length || 0} Requirements
                  </span>
                  <span>
                    {brief.deliverables?.length || 0} Deliverables
                  </span>
                  <span>
                    {brief.scopeRisks?.length || 0} Risks
                  </span>
                </div>

                <p className="my-brief-date">
                  Created:{" "}
                  {new Date(brief.createdAt).toLocaleDateString()}
                </p>

                <div className="my-brief-actions">
                  <button onClick={() => openBrief(brief)}>
                    View Brief →
                  </button>

                  <button
                    className="delete-brief-button"
                    onClick={() => deleteBrief(brief._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default MyBriefs;
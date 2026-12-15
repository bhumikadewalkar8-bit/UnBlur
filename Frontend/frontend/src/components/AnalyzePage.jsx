import { useState,useEffect } from "react";
import { apiRequest } from "../api";
import ChatAssistant from "./ChatAssistant";


const PROJECT_TYPES = ["Web App", "Mobile App", "Software", "Other"];
const EXAMPLE_PROMPTS = [
  "A farmer price prediction app",
  "A social media dashboard",
  "An online learning platform",
];

function AnalyzePage() {
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [idea, setIdea] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

useEffect(() => {
  async function checkAuth() {
    try {
      const response = await apiRequest("/api/auth/me");

      console.log("AUTH RESPONSE:", response);

      setIsAuthenticated(true);
    } catch (error) {
      console.log("AUTH ERROR:", error);
      setIsAuthenticated(false);
    }
  }

  checkAuth();
}, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsAnalyzing(true);
    setError("");

    try {
      const payload = await apiRequest("/api/brief/analyze", {
        method: "POST",
        body: JSON.stringify({
          projectDescription: idea.trim(),
          projectType,
        }),
      });

      

      sessionStorage.setItem("unblur-project-idea", idea.trim());
      sessionStorage.setItem("unblur-project-type", projectType);
      sessionStorage.setItem("unblur-analysis", JSON.stringify(payload.data));
      window.location.assign("/results");
    } catch (requestError) {
      if (requestError.status === 401) {
        window.location.assign("/login");
        return;
      }

      setError(requestError.message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <main className="analyze-page">
      <header className="analyze-header">
        <a className="analyze-brand" href="/" aria-label="UnBlur home">UnBlur.</a>
        <nav className="analyze-nav" aria-label="Main navigation">
          <a href="/#features">Features</a>
          <a href="/#how-it-works">How it works</a>
          <a href="/#about">About⌄</a>
            {isAuthenticated && (
    <a href="/my-briefs">My Briefs →</a>
  )}
        </nav>
        <button className="analyze-avatar" type="button" aria-label="Profile">B</button>
      </header>

      <section className="analyze-content">
        <div className="analyze-heading">
          <h1>Analyze Your Idea</h1>
          <p>Tell us about your project, and we&apos;ll help you get clarity.</p>
        </div>

        <form className="analyze-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="project-idea">Describe your project idea</label>
          <textarea
            id="project-idea"
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            placeholder="e.g. Build a web app for students to track their study progress with AI recommendations..."
            required
          />

          <fieldset className="project-type-field">
            <legend>Project Type <span>(Optional)</span></legend>
            <div className="project-type-options">
              {PROJECT_TYPES.map((type) => (
                <button
                  key={type}
                  className={projectType === type ? "project-type active" : "project-type"}
                  type="button"
                  aria-pressed={projectType === type}
                  onClick={() => setProjectType(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="auth-message" role="alert">{error}</p>}

          <button className="analyze-submit" type="submit" disabled={isAnalyzing}>
            {isAnalyzing ? (
              <>
                <span>Analyzing...</span>
                <div className="unblur-dots-loader" aria-hidden="true">
                  <div className="unblur-dots-loader__dot" />
                  <div className="unblur-dots-loader__dot" />
                  <div className="unblur-dots-loader__dot" />
                </div>
              </>
            ) : (
              <>Analyze Requirements <span aria-hidden="true">→</span></>
            )}
          </button>
        </form>

        <aside className="example-prompts">
          <h2><span aria-hidden="true">♧</span>Example Prompts</h2>
          <div className="example-prompt-list">
            {EXAMPLE_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" onClick={() => setIdea(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
        </aside>

        <ChatAssistant
          draftContext={{
            projectDescription: idea.trim(),
            projectType,
          }}
        />
      </section>
    </main>
  );
}

export default AnalyzePage;

import Navbar from "./components/Navbar";
import HeroOrbit from "./components/HeroOrbit";
import AuthPage from "./components/AuthPage";
import AnalyzePage from "./components/AnalyzePage";
import ResultsPage from "./components/ResultsPage";
import MyBriefs from './components/MyBrief'
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from './components/ResetPassword'
import "./App.css";

const FEATURES = [
  {
    title: "AI-Powered Analysis",
    description: "Get smart insights on your project requirements.",
    icon: (
      <>
        <path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
  },
  {
    title: "Requirement Validation",
    description: "Ensure your idea is complete and feasible.",
    icon: <path d="m5 12 4 4L19 6" />,
  },
  {
    title: "Risk Detection",
    description: "Identify potential scope risks early.",
    icon: (
      <>
        <path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
        <path d="M12 8v5m0 3h.01" />
      </>
    ),
  },
  {
    title: "Clarification Questions",
    description: "Get the right questions to refine your idea.",
    icon: (
      <>
        <path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-3-.5L4 20l1.5-4A7 7 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z" />
        <path d="M9 10h6m-6 3h4" />
      </>
    ),
  },
  {
    title: "Structured Project Brief",
    description: "Receive a detailed, well-organized project plan.",
    icon: (
      <>
        <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v5h5M9 13h6m-6 4h6" />
      </>
    ),
  },
  {
    title: "Save & Export",
    description: "Download your brief for future use.",
    icon: <path d="M13 2 5 13h6l-1 9 9-12h-6l1-8Z" />,
  },
];

function App() {
  const authPage = window.location.pathname.replace(/\/+$/, "");
  if (authPage === "/forgot-password") {
    return <ForgotPassword />;
}

if (authPage.startsWith("/reset-password/")) {
    return <ResetPassword />;
}

  if (authPage === "/analyze") {
    return <AnalyzePage />;
  }

  if (authPage === "/results") {
    return <ResultsPage />;
  }

  if (authPage === "/my-briefs") return <MyBriefs />;

  if (authPage === "/login" || authPage === "/signup") {
    return <AuthPage mode={authPage.slice(1)} />;
  }

  return (
    <div className="app">
      <Navbar />

      <main>
        <section className="hero">
          <h1>
            Know what to build
            <br />
            <span>before you build</span>
          </h1>

          <p>
            Because great projects don&apos;t begin with guesswork. They begin
            <br className="desktop-break" /> with clear requirements and the right questions.
          </p>

          <button
  className="hero-button"
  onClick={() => window.location.href = "/signup"}
>
  Get Started
</button>
        </section>

        <section className="visual-section" aria-label="Build with more clarity">
          <svg
            className="visual-connectors"
            viewBox="0 0 1000 380"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M 145 22 C 190 135, 235 167, 320 257" />
            <path d="M 870 0 C 850 150, 770 218, 685 267" />
          </svg>
          <HeroOrbit personSrc="/portrait.png" />

          <article className="callout callout-left">
            <span className="wave-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <h2>Stop Guessing.<br />Start Building.</h2>
            <p>Turn every project idea into an actionable plan.</p>
          </article>

          <article className="callout callout-right">
            <svg className="sparkle-mark" viewBox="0 0 42 42" aria-hidden="true">
              <circle cx="17" cy="17" r="9" />
              <path d="m24 24 10 10M17 11v5m-2.5-2.5h5M31 5v6m-3-3h6" />
            </svg>
            <h2>From Unclear to<br />Unmistakable.</h2>
            <p>Understand the vision. Define the scope. Build without guesswork.</p>
          </article>

          <p className="clarity-note"><span />less Chaos,<br />more clarity</p>
        </section>

        <section className="features-section" id="features">
          <div className="features-heading">
            <h2>
              Powerful features
              <br />
              <span>for clearer projects</span>
            </h2>
            <p>
              Turn your ideas into well-defined, actionable project plans
              <br className="desktop-break" /> with the help of UnBlur.
            </p>
          </div>

          <div className="features-grid">
            {FEATURES.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <span className="feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    {feature.icon}
                  </svg>
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>

          <aside className="features-banner">
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d="M24 2C27 14 34 21 46 24 34 27 27 34 24 46 21 34 14 27 2 24 14 21 21 14 24 2Z" />
            </svg>
            <div>
              <h3>Build smarter. With clarity.</h3>
              <p>UnBlur helps you move from idea to execution with confidence.</p>
            </div>
          </aside>

          <div className="special-features">
            <h2>Special features</h2>
            <div className="special-features-grid">
              <article className="special-feature-card">
                <span className="special-feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 3l7 3v5c0 4.4-3 7.7-7 9.5C8 18.7 5 15.4 5 11V6l7-3Z" />
                    <path d="m8.5 12 2.2 2.2 4.8-5" />
                  </svg>
                </span>
                <h3>Evidence-backed analysis</h3>
                <p>Get reliable, research-backed insights, trends, and best practices to support every idea.</p>
                <div className="mini-evidence" aria-hidden="true">
                  <div><span><i />Based on research</span><b>2024-25</b></div>
                  <div><span><i />Industry trends</span><b>Trending</b></div>
                  <div><span><i />Real-world examples</span><b>Verified</b></div>
                </div>
                <a href="#features">Learn more <span aria-hidden="true">→</span></a>
              </article>

              <article className="special-feature-card">
                <span className="special-feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="8" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="12" cy="12" r="1" />
                    <path d="M12 4V2m8 10h2M12 20v2" />
                  </svg>
                </span>
                <h3>Ambiguity &amp; Scope Radar</h3>
                <p>Detect unclear points, identify scope risks, and get smart suggestions to refine your idea.</p>
                <div className="mini-radar" aria-hidden="true">
                  <span className="radar-ring radar-ring-1" />
                  <span className="radar-ring radar-ring-2" />
                  <span className="radar-dot radar-dot-1">Ambiguities</span>
                  <span className="radar-dot radar-dot-2">Scope Risk</span>
                  <span className="radar-dot radar-dot-3">Needs clarification</span>
                </div>
                <a href="#features">Learn more <span aria-hidden="true">→</span></a>
              </article>

              <article className="special-feature-card">
                <span className="special-feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M5 5h14v11H9l-4 3v-3H5V5Z" />
                    <path d="M8.5 9h7M8.5 12h4" />
                  </svg>
                </span>
                <h3>Interactive clarification</h3>
                <p>Answer intelligent follow-up questions and refine your idea step by step.</p>
                <div className="mini-chat" aria-hidden="true">
                  <span>What's the main goal of your project?</span>
                  <span>Launch a support crew and track tasks?</span>
                  <div><b>Yes</b><b>No</b></div>
                </div>
                <a href="#features">Learn more <span aria-hidden="true">→</span></a>
              </article>
            </div>
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="how-heading">
            <h2>How it works</h2>
            <p>Get clarity in just a few simple steps.</p>
          </div>

          <div className="how-content">
            <div className="how-steps">
              <article className="how-step">
                <span className="step-number">1</span>
                <div>
                  <h3>Enter Your Idea</h3>
                  <p>Share your project idea or requirements<br />in simple words.</p>
                </div>
              </article>
              <article className="how-step">
                <span className="step-number">2</span>
                <div>
                  <h3>Let UnBlur Analyze</h3>
                  <p>Our AI reviews your input, finds gaps,<br />and asks the right questions.</p>
                </div>
              </article>
              <article className="how-step">
                <span className="step-number">3</span>
                <div>
                  <h3>Get Your Project Brief</h3>
                  <p>Receive a clear, structured plan with<br />key details and insights.</p>
                </div>
              </article>
            </div>

            <div className="how-preview" aria-hidden="true">
              <div className="preview-input">
                <span>Build a student study tracker app...</span>
                <button type="button" tabIndex="-1">Analyze Requirements <b>→</b></button>
              </div>
              <div className="preview-results">
                <div>
                  <h3>Analysis Complete <span>✦</span></h3>
                  <p><i>✓</i> Confirmed Requirements</p>
                  <p><i>✓</i> Missing Information</p>
                  <p><i>✓</i> Scope Risks</p>
                </div>
                <div className="preview-chart">
                  <i /><i /><i /><i />
                </div>
              </div>
            </div>
          </div>

          <div className="how-slogan">
            <span aria-hidden="true">✦</span>
            <p>A clearer plan. A smoother build.</p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;

import { useState } from "react";
import { apiRequest } from "../api";

const CONTENT = {
  login: {
    title: "Welcome back",
    subtitle: "Continue where you left off.",
    benefits: ["Access your saved projects", "Explore more insights", "Keep building with clarity"],
    formTitle: "Log In",
    formSubtitle: "Sign in to your account",
    submitLabel: "Log In",
    switchText: "Don't have an account?",
    switchLabel: "Get Started",
    switchHref: "/signup",
  },
  signup: {
    title: "Create your\nUnBlur account",
    subtitle: "Turn your ideas into clear, actionable project plans.",
    benefits: ["Analyze your project idea", "Get detailed insights", "Generate a project brief"],
    formTitle: "Sign Up",
    formSubtitle: "Let's get you started",
    submitLabel: "Create Account",
    switchText: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
  },
};

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="10" width="14" height="11" rx="1.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
    </svg>
  );
}

function AuthPage({ mode }) {
  const content = CONTENT[mode];
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (mode === "signup" && formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Your passwords don't match.");
      return;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const endpoint = mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const body = {
        email: formData.get("email").trim().toLowerCase(),
        password: formData.get("password"),
      };

      if (mode === "signup") {
        body.name = formData.get("name").trim();
      }

      await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(body),
      });

      window.location.assign("/analyze");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={`auth-page auth-page-${mode}`}>
      <header className="auth-header">
        <a className="auth-brand" href="/" aria-label="UnBlur home">UnBlur.</a>
        <div className="auth-header-actions">
          {mode === "signup" && <a className="auth-login-link" href="/login">Log in</a>}
          <a className="auth-start-link" href="/signup">Get Started</a>
        </div>
      </header>

      <div className="auth-layout">
        <section className="auth-intro">
          <h1>{content.title}</h1>
          <p>{content.subtitle}</p>
          <ul>
            {content.benefits.map((benefit) => (
              <li key={benefit}><span aria-hidden="true">✓</span>{benefit}</li>
            ))}
          </ul>
        </section>

        <section className="auth-card" aria-labelledby="auth-form-title">
          <h2 id="auth-form-title">{content.formTitle}</h2>
          <p className="auth-card-subtitle">{content.formSubtitle}</p>

          <form onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label className="auth-input">
                <MailIcon />
                <input type="text" name="name" placeholder="Full name" autoComplete="name" required />
              </label>
            )}
            <label className="auth-input">
              <MailIcon />
              <input type="email" name="email" placeholder="Email address" autoComplete="email" required />
            </label>
            <label className="auth-input">
              <LockIcon />
              <input
                type="password"
                name="password"
                placeholder="Password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "signup" ? 8 : undefined}
                required
              />
            </label>
            {mode === "signup" && (
              <label className="auth-input">
                <LockIcon />
                <input type="password" name="confirm-password" placeholder="Confirm password" autoComplete="new-password" required />
              </label>
            )}
            
              {mode === "login" && (
  <button
    className="auth-forgot"
    type="button"
    onClick={() => window.location.assign("/forgot-password")}
  >
    Forgot password?
  </button>
)}
            <button className="auth-submit" type="submit" disabled={isSubmitting}>
  {isSubmitting ? (
    <>
      <span>Please wait</span>
      <div className="unblur-dots-loader" aria-hidden="true">
        <div className="unblur-dots-loader__dot" />
        <div className="unblur-dots-loader__dot" />
        <div className="unblur-dots-loader__dot" />
      </div>
    </>
  ) : content.submitLabel}
            </button>
          </form>

          {message && <p className="auth-message" role="alert">{message}</p>}
          <p className="auth-switch">
            {content.switchText} <a href={content.switchHref}>{content.switchLabel}</a>
          </p>
        </section>
      </div>
    </main>
  );
}

export default AuthPage;

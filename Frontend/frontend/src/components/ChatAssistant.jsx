import { useState } from "react";
import { apiRequest } from "../api";

function ChatAssistant({ briefId, projectIdea, projectType }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event) {
    event.preventDefault();

    const question = input.trim();

    if (!question || loading) return;

    if (!briefId && !projectIdea?.trim()) {
      setError("Enter your project idea above before starting a conversation.");
      return;
    }

    const updatedHistory = [
      ...messages,
      { role: "user", content: question }
    ];

    setMessages(updatedHistory);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await apiRequest("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          briefId: briefId || undefined,
          projectDescription: projectIdea,
          projectType,
          message: question,
          chatHistory: messages
        })
      });

      setMessages([
        ...updatedHistory,
        { role: "model", content: response.answer }
      ]);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const isDraft = !briefId;

  return (
    <section className="project-chat-section">

      <div className="project-chat-heading">
        <span className="section-eyebrow">
          AI PROJECT INTELLIGENCE
        </span>

        <h2>Ask Your Project Assistant</h2>

        <p>
          {isDraft
            ? "Explore your idea, clarify requirements and discuss your project before analysis."
            : "Have questions about your project? Your AI assistant understands your project brief."}
        </p>
      </div>

      <div className="project-chat-box">

        <div className="project-chat-messages">

          {messages.length === 0 && (
            <div className="chat-welcome">
              <h3>Hey! I'm your Project Assistant 👋</h3>

              <p>
                {isDraft
                  ? "Let's discuss your project idea. Ask me questions, explore technologies or clarify your requirements."
                  : "Ask me anything about your project, its requirements, technologies, risks or development strategy."}
              </p>

              <div className="chat-suggestions">
                {[
                  "What technologies should I use?",
                  "What features should I consider?",
                  "How should I divide development into phases?"
                ].map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => setInput(question)}
                  >
                    {question} →
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={
                message.role === "user"
                  ? "chat-message user-message"
                  : "chat-message assistant-message"
              }
            >
              <span>
                {message.role === "user" ? "You" : "UNBLUR AI"}
              </span>

              <p>{message.content}</p>
            </div>
          ))}

          {loading && (
            <div className="chat-message assistant-message">
              <span>UNBLUR AI</span>
              <p>Thinking about your project...</p>
            </div>
          )}

        </div>

        {error && (
          <p className="chat-error" role="alert">
            {error}
          </p>
        )}

        <form className="project-chat-input" onSubmit={sendMessage}>
          <input
            type="text"
            placeholder="Ask something about your project..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
          >
            {loading ? "..." : "Send →"}
          </button>
        </form>

      </div>
    </section>
  );
}

export default ChatAssistant;
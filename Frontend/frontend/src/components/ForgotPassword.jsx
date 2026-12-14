import { useState } from "react";
import { apiRequest } from "../api";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setMessage("");
        setError("");

        try {
            const response = await apiRequest("/api/auth/forgot-password", {
                method: "POST",
                body: JSON.stringify({ email })
            });

            setMessage(
                response.message || "If an account exists, a reset link will be sent."
            );

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-layout">
                <div className="auth-card">

                    <h1>Forgot Password?</h1>

                    <p>
                        Enter your registered email address.
                        We'll send you a password reset link.
                    </p>

                    <form onSubmit={handleSubmit}>

                        <input
                            className="auth-input"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        {message && <p>{message}</p>}
                        {error && <p>{error}</p>}

                        <button
                            className="auth-submit"
                            disabled={loading}
                        >
                            {loading ? "Sending..." : "Send Reset Link"}
                        </button>

                    </form>

                    <button
                        className="auth-forgot"
                        onClick={() => window.location.href = "/login"}
                    >
                        Back to Login
                    </button>

                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;
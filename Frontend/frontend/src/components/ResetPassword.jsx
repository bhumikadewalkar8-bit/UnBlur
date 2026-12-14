import { useState } from "react";
import { apiRequest } from "../api";

function ResetPassword() {
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const token = window.location.pathname.split("/").pop();

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);

        try {
            const response = await apiRequest(
                `/api/auth/reset-password/${token}`,
                {
                    method: "POST",
                    body: JSON.stringify({ password })
                }
            );

            setMessage(response.message || "Password reset successfully.");

        } catch (err) {
            setError(err.message || "Password reset failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-layout">
                <div className="auth-card">

                    <h1>Reset Password</h1>

                    <p>Create a new password for your UNBLUR account.</p>

                    <form onSubmit={handleSubmit}>

                        <input
                            className="auth-input"
                            type="password"
                            placeholder="New password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <input
                            className="auth-input"
                            type="password"
                            placeholder="Confirm new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />

                        {message && <p>{message}</p>}
                        {error && <p>{error}</p>}

                        <button
                            className="auth-submit"
                            disabled={loading}
                        >
                            {loading ? "Updating..." : "Reset Password"}
                        </button>

                    </form>

                    {message && (
                        <button
                            className="auth-forgot"
                            onClick={() => window.location.href = "/login"}
                        >
                            Back to Login
                        </button>
                    )}

                </div>
            </div>
        </div>
    );
}

export default ResetPassword;
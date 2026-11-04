import { useState } from "react";
import Link from "../../components/Link";
import { loginUser } from "../../services/auth";

export default function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const user = await loginUser({
        email: formData.email.trim(),
        password: formData.password,
      });
      window.location.assign(user.role === "admin" ? "/admin" : "/report");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-brand" aria-hidden="true">
          <svg viewBox="0 0 48 48" role="img">
            <rect x="4" y="4" width="40" height="40" rx="12" />
            <path d="M17 11 13 37M31 11l4 26M24 12v5m0 6v5m0 6v5" />
            <circle cx="31" cy="30" r="2.5" />
          </svg>
        </div>
        <p className="auth-eyebrow">ROAD CARE PORTAL</p>
        <h1 id="login-title">Welcome back</h1>
        <p className="auth-subtitle">
          Sign in to report road damage and follow repairs in your ward.
        </p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        <form className="auth-form" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <div className="password-input">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
              />
              <button
                className="password-toggle"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((current) => !current)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {showPassword ? (
                    <>
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.5 5 9.5 7a17.7 17.7 0 0 1-3.1 3.9M6.2 6.2C3.9 7.7 2.7 10 2.5 12c.5 1 2.2 3.5 5.5 5.1A10.5 10.5 0 0 0 12 19c1 0 2-.2 2.8-.5" />
                    </>
                  ) : (
                    <>
                      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                      <circle cx="12" cy="12" r="2.5" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          <button className="auth-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          New to Road Care? <Link to="/register">Create an account</Link>
        </p>
        <p className="auth-footer">A safer road network starts with your report.</p>
      </section>
    </main>
  );
}

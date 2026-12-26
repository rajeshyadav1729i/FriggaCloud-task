import { useState } from "react";
import { ArrowRight, CheckCircle2, CircleCheck, Layers3 } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { getApiError } from "../api";
import { useAuth } from "../context/auth-hooks";

const displayYear = new Date().getFullYear();

function AuthFrame({ children, footer }) {
  return (
    <main className="auth-page">
      <div className="auth-brand">
        <span className="brand-mark"><Layers3 size={20} strokeWidth={2.4} /></span>
        <span>taskflow</span>
      </div>
      <div className="auth-content">{children}</div>
      <footer className="auth-footer">{footer}</footer>
    </main>
  );
}

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const destination = location.state?.from?.pathname || "/dashboard";

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(getApiError(loginError, "We couldn’t sign you in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame footer={<>© {displayYear} TaskFlow. Built for focused work.</>}>
      <div className="auth-card">
        <div className="auth-icon"><CircleCheck size={22} /></div>
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Sign in to TaskFlow</h1>
        <p className="auth-subtitle">Pick up where you left off and keep your work moving.</p>
        {location.state?.notice && <p className="form-success" role="status">{location.state.notice}</p>}
        <form className="auth-form" onSubmit={submit}>
          <label>
            Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} placeholder="Enter your password" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-primary auth-submit" disabled={loading}>
            {loading ? <><span className="button-spinner" /> Signing in...</> : <>Sign in <ArrowRight size={17} /></>}
          </button>
        </form>
        <p className="auth-switch">New to TaskFlow? <Link to="/register">Create an account</Link></p>
      </div>
      <div className="auth-points">
        <span><CheckCircle2 size={15} /> All your tasks, one clear view</span>
        <span><CheckCircle2 size={15} /> Make progress at your own pace</span>
      </div>
    </AuthFrame>
  );
}

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate("/login", {
        replace: true,
        state: { notice: "Account created. Sign in to get started." },
      });
    } catch (registrationError) {
      setError(getApiError(registrationError, "We couldn’t create your account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame footer={<>© {displayYear} TaskFlow. Built for focused work.</>}>
      <div className="auth-card">
        <div className="auth-icon"><Layers3 size={22} /></div>
        <span className="eyebrow">GET STARTED</span>
        <h1>Create your account</h1>
        <p className="auth-subtitle">A little structure makes a big difference.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Your name
            <input type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} placeholder="Alex Morgan" />
          </label>
          <label>
            Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} placeholder="At least 6 characters" />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-primary auth-submit" disabled={loading}>
            {loading ? <><span className="button-spinner" /> Creating account...</> : <>Create account <ArrowRight size={17} /></>}
          </button>
        </form>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </AuthFrame>
  );
}

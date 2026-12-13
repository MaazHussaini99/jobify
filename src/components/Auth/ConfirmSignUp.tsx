import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './Auth.css';

const RESEND_COOLDOWN_SECONDS = 30;

const ConfirmSignUp: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { confirmSignUpUser, resendSignUpCodeUser, error, isSubmitting: isLoading, clearError } = useAuth();

  const email = (location.state as any)?.email || '';
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState('');
  const [resendMessage, setResendMessage] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Errors from a previous screen or attempt must not carry over.
  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(e.target.value);
    if (formError) setFormError('');
    if (error) clearError();
  };

  const handleResend = async () => {
    if (isResending || cooldown > 0) return;
    setResendMessage('');
    setFormError('');
    setIsResending(true);
    try {
      await resendSignUpCodeUser(email);
      setResendMessage(`A new code has been sent to ${email}.`);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      // Error message is set by AuthContext
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setResendMessage('');

    if (!code.trim()) {
      setFormError('Verification code is required');
      return;
    }

    try {
      await confirmSignUpUser(email, code);
      navigate('/signin', { state: { message: 'Account verified successfully. Please sign in.' } });
    } catch (err) {
      // Error is handled by AuthContext
    }
  };

  if (!email) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h1>Verification Required</h1>
            <p>Please complete the sign up process first.</p>
          </div>
          <Link to="/signup" className="auth-button">
            Go to Sign Up
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Verify Your Email</h1>
          <p>We sent a verification code to <strong>{email}</strong></p>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}
        {resendMessage && <div className="auth-success" role="status">{resendMessage}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="code">Verification Code</label>
            <input
              type="text"
              id="code"
              name="code"
              value={code}
              onChange={handleChange}
              placeholder="Enter 6-digit code"
              maxLength={6}
              disabled={isLoading}
            />
            {formError && <span className="form-error">{formError}</span>}
          </div>

          <button type="submit" className="auth-button" disabled={isLoading}>
            {isLoading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Didn't receive the code?{' '}
            <button
              type="button"
              className="link-button"
              onClick={handleResend}
              disabled={isResending || isLoading || cooldown > 0}
            >
              {isResending ? 'Sending...' : cooldown > 0 ? `Resend Code (${cooldown}s)` : 'Resend Code'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ConfirmSignUp;

// Maps Cognito / Amplify Auth errors to fixed, user-facing messages.
// Raw provider messages (for example "User does not exist." or
// "Username/client id combination not found.") must never reach the UI:
// they reveal which emails are registered and expose backend details.

export type AuthAction =
  | 'signIn'
  | 'signUp'
  | 'confirmSignUp'
  | 'resendCode'
  | 'resetPassword'
  | 'confirmResetPassword'
  | 'newPassword'
  | 'signOut';

const FALLBACK: Record<AuthAction, string> = {
  signIn: 'Sign in failed. Please try again.',
  signUp: 'We could not create your account. Please try again.',
  confirmSignUp: 'We could not verify your email. Please try again.',
  resendCode: 'We could not send a new code. Please try again.',
  resetPassword: 'We could not start the password reset. Please try again.',
  confirmResetPassword: 'We could not reset your password. Please try again.',
  newPassword: 'We could not set your new password. Please try again.',
  signOut: 'Sign out failed. Please try again.',
};

const INVALID_CREDENTIALS = 'Incorrect email or password.';
const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a few minutes and try again.';
const INVALID_CODE = 'That code is invalid or has expired. Please check it or request a new one.';
const PASSWORD_POLICY =
  'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.';

const errorName = (err: unknown): string =>
  (err as { name?: string })?.name || '';

const errorMessage = (err: unknown): string =>
  (err as { message?: string })?.message || '';

/**
 * Errors that mean "no such user". Callers of reset/resend treat these as
 * success so the response is identical whether or not the account exists.
 */
export const isUserNotFoundError = (err: unknown): boolean => {
  const name = errorName(err);
  return (
    name === 'UserNotFoundException' ||
    /user does not exist|username\/client id combination not found/i.test(errorMessage(err))
  );
};

export const toFriendlyAuthError = (err: unknown, action: AuthAction): string => {
  const name = errorName(err);
  const message = errorMessage(err);

  switch (name) {
    case 'NotAuthorizedException':
      if (/attempts exceeded/i.test(message)) return TOO_MANY_ATTEMPTS;
      return action === 'signIn' ? INVALID_CREDENTIALS : FALLBACK[action];
    case 'UserNotFoundException':
      return action === 'signIn' ? INVALID_CREDENTIALS : INVALID_CODE;
    case 'UserNotConfirmedException':
      return 'Please verify your email before signing in.';
    case 'PasswordResetRequiredException':
      return 'You need to reset your password. Use "Forgot password?" to continue.';
    case 'UsernameExistsException':
      return 'An account with this email already exists. Try signing in instead.';
    case 'InvalidPasswordException':
      return PASSWORD_POLICY;
    case 'CodeMismatchException':
    case 'ExpiredCodeException':
      return INVALID_CODE;
    case 'LimitExceededException':
    case 'TooManyRequestsException':
    case 'TooManyFailedAttemptsException':
      return TOO_MANY_ATTEMPTS;
    case 'UserAlreadyAuthenticatedException':
      return 'You are already signed in.';
    case 'NetworkError':
      return 'Network error. Check your connection and try again.';
    default:
      if (isUserNotFoundError(err)) {
        return action === 'signIn' ? INVALID_CREDENTIALS : INVALID_CODE;
      }
      return FALLBACK[action];
  }
};

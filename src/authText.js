// The words and checks of the account screen. Nothing here talks to Firebase.

export const MIN_PASSWORD = 8;

// Checks done before asking Firebase. Returns a message, or "" when all is well.
export function checkEmailPassword(email, password, creating = false) {
  const mail = String(email || "").trim();
  if (!mail) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    return "That email address does not look right. Check it and try again.";
  }
  if (!password) return "Enter your password.";
  if (creating && password.length < MIN_PASSWORD) {
    return `Choose a password with at least ${MIN_PASSWORD} characters.`;
  }
  return "";
}

// A short, plain message for what went wrong (Firebase's own codes are not for patients)
export function friendlyAuthError(err) {
  switch (err?.code) {
    case "auth/email-already-in-use":
    case "auth/credential-already-in-use":
      return "That email already has an account. Tap I already have an account to sign in.";
    case "auth/invalid-email":
      return "That email address does not look right. Check it and try again.";
    case "auth/weak-password":
      return `Choose a password with at least ${MIN_PASSWORD} characters.`;
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "The email or password is not correct.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "No internet connection. Check your network and try again.";
    case "auth/operation-not-allowed":
      return "Email sign-in is not turned on for this app yet.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function canUsePopupAuth(protocol: string): boolean {
  return protocol === "https:" || protocol === "http:";
}

export function describeAuthError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : "";
  switch (code) {
    case "auth/operation-not-allowed": return "Email/password sign-in is not enabled. Ask the administrator to configure the authentication provider.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found": return "Incorrect email or password.";
    case "auth/email-already-in-use": return "An account with this email already exists. Try Sign In instead.";
    case "auth/weak-password": return "Choose a stronger password.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/network-request-failed": return "Unable to reach the account service. Check your internet connection and try again.";
    case "auth/popup-blocked":
    case "auth/popup-closed-by-user": return "The sign-in window was blocked or closed. Try again or use email login.";
    case "auth/operation-not-supported-in-this-environment":
    case "auth/unauthorized-domain":
    case "auth/configuration-not-found":
    case "auth/invalid-api-key": return "Account service configuration is not available for this app. Contact the administrator.";
    case "auth/too-many-requests": return "Too many attempts. Wait before trying again.";
    default: return "Sign-in failed. Please try again or contact support.";
  }
}

// Stands in for Clerk's packages while verifying. The token is a real one, for
// a test user on Clerk's development instance, so Convex still checks it.
const auth = {
  getToken: async () => {
    const response = await fetch(process.env.EXPO_PUBLIC_VERIFY_TOKEN_URL);
    return response.ok ? response.text() : null;
  },
  isLoaded: true,
  isSignedIn: true,
  orgId: null,
  orgRole: null,
  sessionClaims: { aud: "convex" },
  sessionId: "verify",
};
const user = {
  user: { primaryEmailAddress: { emailAddress: "test.user@example.com" } },
};
const clerk = { signOut: () => undefined };

export const ClerkProvider = ({ children }) => children;
export const useAuth = () => auth;
export const useUser = () => user;
export const useClerk = () => clerk;
export const SignIn = () => null;
export const AuthView = () => null;
export const resourceCache = undefined;
export const tokenCache = undefined;

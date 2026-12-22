import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import {
  checkIsUserAdmin,
  DEFAULT_APP_PUBLIC_CONFIG,
  fetchPublicConfig,
  fetchUserPrivateSettings,
  fetchUserProfile,
  listUserSkills,
  saveUserPrivateSettings,
  seedStarterSkills,
  upsertUserProfile,
} from "../lib/dataService";
import { OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL } from "../config/brand";
import type {
  AppPublicConfig,
  UserPrivateSettings,
  UserProfile,
} from "../types/ecosystem";

type AuthModalMode = "signin" | "signup";

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  privateSettings: UserPrivateSettings | null;
  publicConfig: AppPublicConfig;
  isAdminUser: boolean;
  isBootstrappedOwner: boolean;
  isVerified: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserState: () => Promise<void>;
  logout: () => Promise<void>;
  reloadPublicConfig: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateSettings, setPrivateSettings] =
    useState<UserPrivateSettings | null>(null);
  const [publicConfig, setPublicConfig] = useState<AppPublicConfig>(
    DEFAULT_APP_PUBLIC_CONFIG,
  );
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("signin");

  const reloadPublicConfig = useCallback(async () => {
    try {
      const cfg = await fetchPublicConfig();
      setPublicConfig(cfg);
    } catch {
      // Keep default public config on initial unauthenticated read failures
    }
  }, []);

  const hydrateUserRecords = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setPrivateSettings(null);
      setIsAdminUser(false);
      return;
    }

    const stillCurrent = () => auth.currentUser?.uid === firebaseUser.uid;
    try {
      const adminFlag = await checkIsUserAdmin(firebaseUser.uid, firebaseUser.email);
      if (!stillCurrent()) return;
      setIsAdminUser(adminFlag && firebaseUser.emailVerified);
      let existingProfile = await fetchUserProfile(firebaseUser.uid);

      if (!existingProfile && firebaseUser.emailVerified) {
        await upsertUserProfile(
          firebaseUser.uid,
          {
            displayName:
              firebaseUser.displayName ||
              firebaseUser.email?.split("@")[0] ||
              "Faizan User",
            onboardingCompleted: false,
            primaryGoal: "Daily companion & desktop productivity",
            preferredGreeting: "Hey",
            selectedCharacter: "assistant",
            customCharacterName: "Nova",
            customCharacterPersona: "",
            selectedVoiceGender: "female",
            pushToTalkKey: "Backquote",
          },
          true,
        );
        existingProfile = await fetchUserProfile(firebaseUser.uid);
      }

      if (!stillCurrent()) return;
      setProfile(existingProfile);

      if (firebaseUser.emailVerified && existingProfile) {
        const skills = await listUserSkills(firebaseUser.uid);
        if (skills.length === 0) {
          await seedStarterSkills(firebaseUser.uid);
        }
      }

      let priv = await fetchUserPrivateSettings(firebaseUser.uid);
      if (!priv && firebaseUser.emailVerified && existingProfile) {
        await saveUserPrivateSettings(firebaseUser.uid, {
          email: firebaseUser.email || "",
          aiProvider: "faizan-cloud",
          customEndpointUrl: "",
          customModelName: "gpt-4o-mini",
          voicePitch: 1,
          voiceRate: 1,
          speechLanguage: "en-US",
        });
        priv = await fetchUserPrivateSettings(firebaseUser.uid);
      }
      if (stillCurrent()) setPrivateSettings(priv);
    } catch {
      // Allow UI to handle verification/permission gracefully
    }
  }, []);

  useEffect(() => {
    void reloadPublicConfig();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      // Authentication readiness must not wait for Firestore profile/skills queries.
      // Clear the prior account's role and data before asynchronous hydration.
      setProfile(null);
      setPrivateSettings(null);
      setIsAdminUser(false);
      setUser(nextUser);
      setAuthReady(true);
      void hydrateUserRecords(nextUser);
    }, () => {
      setProfile(null);
      setPrivateSettings(null);
      setIsAdminUser(false);
      setUser(null);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [hydrateUserRecords, reloadPublicConfig]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    setIsAuthModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setIsAuthModalOpen(false);
    },
    [],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await sendEmailVerification(cred.user);
      setIsAuthModalOpen(false);
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserState = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setUser({ ...refreshed } as User);
      await hydrateUserRecords(refreshed);
    }
  }, [hydrateUserRecords]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setPrivateSettings(null);
    setIsAdminUser(false);
  }, []);

  const openAuthModal = useCallback((mode: AuthModalMode = "signin") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const isBootstrappedOwner = Boolean(
    user?.emailVerified &&
      user.email?.trim().toLowerCase() === OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
  );

  const value = useMemo<FirebaseContextValue>(
    () => ({
      authReady,
      user,
      profile,
      privateSettings,
      publicConfig,
      isAdminUser: isAdminUser || isBootstrappedOwner,
      isBootstrappedOwner,
      isVerified: Boolean(user?.emailVerified),
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendVerificationEmail,
      refreshUserState,
      logout,
      reloadPublicConfig,
    }),
    [
      authReady,
      user,
      profile,
      privateSettings,
      publicConfig,
      isAdminUser,
      isBootstrappedOwner,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendVerificationEmail,
      refreshUserState,
      logout,
      reloadPublicConfig,
    ],
  );

  return (
    <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebase must be used inside FirebaseProvider");
  }
  return ctx;
}

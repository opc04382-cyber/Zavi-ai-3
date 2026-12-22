import {
  OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
  OFFICIAL_INSTALLER_FILENAME,
  OFFICIAL_PRODUCT_NAME,
  OFFICIAL_COMPANY_NAME,
  OFFICIAL_FOUNDER_NAME,
} from "./brand";
import {
  ReleaseDistributionConfig,
  SuperAdminSettings,
} from "../types/superAdmin";

export const SUPER_ADMIN_SETTINGS_STORAGE_KEY =
  "faizan.super-admin.settings.v2";

export const SITE_URL = "https://zavi-ai-website.vercel.app";

export const DEFAULT_RELEASE_DISTRIBUTION: ReleaseDistributionConfig = {
  githubOwner: "opc04382-cyber",
  githubRepo: "Zavi-ai-3",
  installerAssetName: OFFICIAL_INSTALLER_FILENAME,
  appVersion: "1.0.0",
  releaseChannel: "stable",
};

export const defaultSuperAdminSettings: SuperAdminSettings = {
  website: {
    brandName: OFFICIAL_PRODUCT_NAME,
    applicationName: OFFICIAL_PRODUCT_NAME,
    supportEmail: "support@faizanservice.com",
    allowPublicRegistration: true,
  },
  ownerControl: {
    ownerName: OFFICIAL_FOUNDER_NAME,
    serviceName: OFFICIAL_COMPANY_NAME,
    ownerEmail: OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
    ownerPhone: "+92-300-0000000",
    whatsappNumber: "+92-300-0000000",
    paymentAccountTitle: "",
    paymentAccountNumber: "0000-0000000-0",
    paymentInstructions:
      "All current Gen 3 plans are FREE. Submit a feedback or proof reference code if prompted by support.",
    adminAccessCode: "",
  },
  release: DEFAULT_RELEASE_DISTRIBUTION,
  auth: {
    mode: "custom",
    provider: "firebase",
    authBaseUrl: "",
    sessionStrategy: "stateless-token",
    allowLogin: true,
    allowSignup: true,
    allowPasswordReset: true,
  },
  database: {
    mode: "custom",
    provider: "firestore",
    connectionLabel: "Firebase Cloud Firestore",
    persistenceKey: "appConfig/public",
    notes: "Connected to Firebase Firestore & Authentication.",
  },
  api: {
    mode: "custom",
    baseUrl: "/api/ai/chat",
    healthPath: "/api/health",
    notes: "ZAVI AI Cloud server proxy.",
  },
  storage: {
    mode: "custom",
    provider: "firebase-storage",
    bucketOrContainer: "",
    notes: "Synced cloud records stored in Firestore.",
  },
  firebase: {
    mode: "custom",
    projectId: "",
    authDomain: "",
    storageBucket: "",
    appId: "",
    measurementId: "",
  },
  userManagement: {
    mode: "custom",
    defaultRole: "viewer",
    allowSelfDelete: true,
    allowEmailChange: false,
  },
  roles: [
    {
      roleName: "owner",
      capabilities: [
        "manage_users",
        "manage_roles",
        "manage_content",
        "manage_branding",
        "manage_integrations",
        "manage_security",
        "manage_billing",
      ],
    },
    {
      roleName: "admin",
      capabilities: ["manage_content", "manage_branding", "manage_users"],
    },
    {
      roleName: "viewer",
      capabilities: [],
    },
  ],
};

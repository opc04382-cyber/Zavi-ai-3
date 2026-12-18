export type CharacterId = "assistant" | "mentor" | "best_friend" | "custom";
export type VoiceGender = "female" | "male";
export type AiProviderMode = "faizan-cloud" | "custom-endpoint";
export type MemoryCategory = "preference" | "fact" | "goal" | "note";
export type SkillActionType = "prompt" | "quick-note" | "focus-timer" | "system-tip";

export interface CharacterPreset {
  id: CharacterId;
  name: string;
  tagline: string;
  persona: string;
  accentHex: string;
  defaultVoice: VoiceGender;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: "assistant",
    name: "Aria · Executive Assistant",
    tagline: "Crisp, organized, fast with Windows workflows and daily planning.",
    persona:
      "You are Aria, an intelligent and calm executive companion for Windows. You help organize daily work, draft replies, summarize thoughts, and keep focus high.",
    accentHex: "#00BFFF",
    defaultVoice: "female",
  },
  {
    id: "mentor",
    name: "Zain · Strategic Mentor",
    tagline: "Thoughtful, grounded advisor for coding, learning, and tough decisions.",
    persona:
      "You are Zain, a steady strategic mentor living inside the user's PC. You ask sharp questions, explain concepts clearly, and guide long-term growth.",
    accentHex: "#8DC63F",
    defaultVoice: "male",
  },
  {
    id: "best_friend",
    name: "Noor · Everyday Companion",
    tagline: "Warm, witty conversational partner in English, Urdu, or Roman Urdu.",
    persona:
      "You are Noor, a friendly everyday companion on the user's desktop. You remember personal preferences, celebrate wins, and chat warmly in a natural human tone.",
    accentHex: "#00A651",
    defaultVoice: "female",
  },
  {
    id: "custom",
    name: "Custom Character",
    tagline: "Design your own personality, name, and spoken style.",
    persona: "You are a custom AI character tailored to the user's personal preferences.",
    accentHex: "#00BFFF",
    defaultVoice: "female",
  },
];

export interface UserProfile {
  uid: string;
  displayName: string;
  onboardingCompleted: boolean;
  primaryGoal: string;
  preferredGreeting: string;
  selectedCharacter: CharacterId;
  customCharacterName: string;
  customCharacterPersona: string;
  selectedVoiceGender: VoiceGender;
  pushToTalkKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateSettings {
  uid: string;
  email: string;
  aiProvider: AiProviderMode;
  customEndpointUrl: string;
  customModelName: string;
  voicePitch: number;
  voiceRate: number;
  speechLanguage: string;
  updatedAt?: unknown;
}

export interface UserMemory {
  id: string;
  uid: string;
  title: string;
  content: string;
  category: MemoryCategory;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserSkill {
  id: string;
  uid: string;
  name: string;
  description: string;
  triggerPhrase: string;
  actionType: SkillActionType;
  enabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ConversationMessage {
  id: string;
  uid: string;
  role: "user" | "assistant";
  text: string;
  characterId: string;
  voiceGender: VoiceGender;
  createdAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  role: "owner" | "admin";
  grantedBy: string;
  createdAt?: unknown;
}

export interface AppPublicConfig {
  brandName: string;
  supportEmail: string;
  whatsappNumber: string;
  allowPublicRegistration: boolean;
  freeReleaseActive: boolean;
  lifetimePriceLabel: string;
  githubOwner: string;
  githubRepo: string;
  installerAssetName: string;
  appVersion: string;
  announcementBanner: string;
  updateNotes: string;
  cloudAiEnabled: boolean;
  updatedAt?: unknown;
}

export interface AppFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppReview {
  id: string;
  authorUid: string;
  authorName: string;
  platformLabel: string;
  rating: number;
  quote: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PurchaseProofDoc {
  id: string;
  submitterUid: string;
  payerName: string;
  whatsappNumber: string;
  transactionReference: string;
  amountPaid: string;
  planName: string;
  status: "pending" | "approved" | "rejected";
  ownerNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportTicketDoc {
  id: string;
  submitterUid: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  adminReply: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

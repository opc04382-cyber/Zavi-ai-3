import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import {
  OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL,
  OFFICIAL_INSTALLER_FILENAME,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";
import type {
  AdminRecord,
  AppFaqItem,
  AppPublicConfig,
  AppReview,
  CharacterId,
  ConversationMessage,
  MemoryCategory,
  PurchaseProofDoc,
  SkillActionType,
  SupportTicketDoc,
  UserMemory,
  UserPrivateSettings,
  UserProfile,
  UserSkill,
  VoiceGender,
} from "../types/ecosystem";

export const DEFAULT_APP_PUBLIC_CONFIG: AppPublicConfig = {
  brandName: OFFICIAL_PRODUCT_NAME,
  supportEmail: "support@faizanservice.com",
  whatsappNumber: "+92-300-0000000",
  allowPublicRegistration: true,
  freeReleaseActive: true,
  lifetimePriceLabel: "$0 · FREE",
  githubOwner: "opc04382-cyber",
  githubRepo: "Zavi-ai-3",
  installerAssetName: OFFICIAL_INSTALLER_FILENAME,
  appVersion: "1.0.0",
  announcementBanner:
    "Faizan Service Gen 3 is live — Free Release with Cloud Sync & Windows 64-bit Desktop App.",
  updateNotes:
    "Official Faizan Service branding, FS logo icons, Cloud AI chat, Voice Selection (Male/Female), Memory & Skills sync.",
  cloudAiEnabled: true,
};

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// =========================================================================
// Public Config & CMS
// =========================================================================
export async function fetchPublicConfig(): Promise<AppPublicConfig> {
  const path = "appConfig/public";
  try {
    const snap = await getDoc(doc(db, "appConfig", "public"));
    if (!snap.exists()) {
      return DEFAULT_APP_PUBLIC_CONFIG;
    }
    const data = snap.data() as Partial<AppPublicConfig>;
    return {
      ...DEFAULT_APP_PUBLIC_CONFIG,
      ...data,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePublicConfig(config: AppPublicConfig): Promise<void> {
  const path = "appConfig/public";
  try {
    await setDoc(doc(db, "appConfig", "public"), {
      brandName: clip(config.brandName || OFFICIAL_PRODUCT_NAME, 80),
      supportEmail: clip(config.supportEmail || "support@faizanservice.com", 160),
      whatsappNumber: clip(config.whatsappNumber || "", 40),
      allowPublicRegistration: Boolean(config.allowPublicRegistration),
      freeReleaseActive: Boolean(config.freeReleaseActive),
      lifetimePriceLabel: clip(config.lifetimePriceLabel || "$0 · FREE", 40),
      githubOwner: clip(config.githubOwner || "opc04382-cyber", 80),
      githubRepo: clip(config.githubRepo || "Zavi-ai-3", 120),
      installerAssetName: clip(
        config.installerAssetName || OFFICIAL_INSTALLER_FILENAME,
        120,
      ),
      appVersion: clip(config.appVersion || "1.0.0", 32),
      announcementBanner: clip(config.announcementBanner || "", 240),
      updateNotes: clip(config.updateNotes || "", 1000),
      cloudAiEnabled: Boolean(config.cloudAiEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// User Profile & Private Settings (Synced Website <-> Desktop App)
// =========================================================================
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  input: {
    displayName: string;
    onboardingCompleted: boolean;
    primaryGoal?: string;
    preferredGreeting?: string;
    selectedCharacter: CharacterId;
    customCharacterName?: string;
    customCharacterPersona?: string;
    selectedVoiceGender: VoiceGender;
    pushToTalkKey?: string;
  },
  isNew: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    if (isNew) {
      await setDoc(doc(db, "users", uid), {
        uid,
        displayName: clip(input.displayName || "Faizan User", 80),
        onboardingCompleted: Boolean(input.onboardingCompleted),
        primaryGoal: clip(input.primaryGoal || "Daily companion & productivity", 160),
        preferredGreeting: clip(input.preferredGreeting || "Hey", 80),
        selectedCharacter: input.selectedCharacter,
        customCharacterName: clip(input.customCharacterName || "Nova", 60),
        customCharacterPersona: clip(input.customCharacterPersona || "", 500),
        selectedVoiceGender: input.selectedVoiceGender,
        pushToTalkKey: clip(input.pushToTalkKey || "Backquote", 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, "users", uid), {
        displayName: clip(input.displayName || "Faizan User", 80),
        onboardingCompleted: Boolean(input.onboardingCompleted),
        primaryGoal: clip(input.primaryGoal || "", 160),
        preferredGreeting: clip(input.preferredGreeting || "Hey", 80),
        selectedCharacter: input.selectedCharacter,
        customCharacterName: clip(input.customCharacterName || "Nova", 60),
        customCharacterPersona: clip(input.customCharacterPersona || "", 500),
        selectedVoiceGender: input.selectedVoiceGender,
        pushToTalkKey: clip(input.pushToTalkKey || "Backquote", 32),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fetchUserPrivateSettings(
  uid: string,
): Promise<UserPrivateSettings | null> {
  const path = `users/${uid}/private/settings`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "private", "settings"));
    return snap.exists() ? (snap.data() as UserPrivateSettings) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrivateSettings(
  uid: string,
  input: Omit<UserPrivateSettings, "uid" | "updatedAt">,
): Promise<void> {
  const path = `users/${uid}/private/settings`;
  try {
    await setDoc(doc(db, "users", uid, "private", "settings"), {
      uid,
      email: clip(input.email || "", 160),
      aiProvider: input.aiProvider,
      customEndpointUrl: clip(input.customEndpointUrl || "", 300),
      customModelName: clip(input.customModelName || "", 80),
      voicePitch: Math.min(2, Math.max(0.5, Number(input.voicePitch) || 1)),
      voiceRate: Math.min(2, Math.max(0.5, Number(input.voiceRate) || 1)),
      speechLanguage: clip(input.speechLanguage || "en-US", 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// Memories, Skills, Conversations Subcollections
// =========================================================================
export async function listMemoryHistoryPage(uid: string, afterId?: string): Promise<{ items: UserMemory[]; nextCursor: string | null }> {
  const path = `users/${uid}/memories`;
  try {
    const ref = collection(db, "users", uid, "memories");
    const cursor = afterId ? await getDoc(doc(ref, afterId)) : null;
    if (cursor && !cursor.exists()) throw new Error("Memory cursor expired; refresh the list.");
    const q = query(ref, orderBy("updatedAt", "desc"), orderBy(documentId(), "desc"),
      ...(cursor ? [startAfter(cursor)] : []), limit(51));
    const snap = await getDocs(q);
    const items = snap.docs.slice(0, 50).map(d => ({ ...(d.data() as Omit<UserMemory, "id">), id: d.id }));
    return { items, nextCursor: snap.docs.length > 50 ? items[items.length - 1].id : null };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listUserMemories(uid: string): Promise<UserMemory[]> {
  return (await listMemoryHistoryPage(uid)).items;
}

export async function createUserMemory(
  uid: string,
  input: { title: string; content: string; category: MemoryCategory },
): Promise<string> {
  const id = makeDocId("mem");
  const path = `users/${uid}/memories/${id}`;
  try {
    await setDoc(doc(db, "users", uid, "memories", id), {
      uid,
      title: clip(input.title, 120),
      content: clip(input.content, 1000),
      category: input.category,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserMemory(uid: string, memoryId: string): Promise<void> {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "memories", memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUserSkills(uid: string): Promise<UserSkill[]> {
  const path = `users/${uid}/skills`;
  try {
    const q = query(
      collection(db, "users", uid, "skills"),
      orderBy("createdAt", "asc"),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<UserSkill, "id">), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserSkill(
  uid: string,
  input: {
    name: string;
    description: string;
    triggerPhrase: string;
    actionType: SkillActionType;
    enabled: boolean;
  },
): Promise<string> {
  const id = makeDocId("skill");
  const path = `users/${uid}/skills/${id}`;
  try {
    await setDoc(doc(db, "users", uid, "skills", id), {
      uid,
      name: clip(input.name, 80),
      description: clip(input.description, 280),
      triggerPhrase: clip(input.triggerPhrase, 80),
      actionType: input.actionType,
      enabled: Boolean(input.enabled),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleUserSkill(
  uid: string,
  skillId: string,
  enabled: boolean,
): Promise<void> {
  const path = `users/${uid}/skills/${skillId}`;
  try {
    await updateDoc(doc(db, "users", uid, "skills", skillId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserSkill(uid: string, skillId: string): Promise<void> {
  const path = `users/${uid}/skills/${skillId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "skills", skillId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterSkills(uid: string): Promise<void> {
  const defaults: Array<{
    id: string;
    name: string;
    description: string;
    triggerPhrase: string;
    actionType: SkillActionType;
  }> = [
    {
      id: "skill_daily_briefing",
      name: "Daily Picks & Priorities",
      description: "Organizes your top 3 priorities and reminds you of key memories.",
      triggerPhrase: "daily picks",
      actionType: "prompt",
    },
    {
      id: "skill_focus_sprint",
      name: "25m Focus Timer",
      description: "Starts a 25-minute distraction-free PC work session.",
      triggerPhrase: "start focus",
      actionType: "focus-timer",
    },
    {
      id: "skill_quick_memory",
      name: "Instant Memory Capture",
      description: "Saves important details you speak directly into synced cloud memory.",
      triggerPhrase: "remember that",
      actionType: "quick-note",
    },
    {
      id: "skill_desktop_shortcut",
      name: "PC Companion Helper",
      description: "Suggests fast Windows productivity workflows and shortcuts.",
      triggerPhrase: "pc help",
      actionType: "system-tip",
    },
  ];

  for (const item of defaults) {
    const path = `users/${uid}/skills/${item.id}`;
    try {
      await setDoc(doc(db, "users", uid, "skills", item.id), {
        uid,
        name: item.name,
        description: item.description,
        triggerPhrase: item.triggerPhrase,
        actionType: item.actionType,
        enabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function listConversationHistoryPage(uid: string, afterId?: string): Promise<{ items: ConversationMessage[]; nextCursor: string | null }> {
  const path = `users/${uid}/conversations`;
  try {
    const ref = collection(db, "users", uid, "conversations");
    const cursor = afterId ? await getDoc(doc(ref, afterId)) : null;
    if (cursor && !cursor.exists()) throw new Error("Conversation cursor expired; refresh the list.");
    const q = query(ref, orderBy("createdAt", "desc"), orderBy(documentId(), "desc"),
      ...(cursor ? [startAfter(cursor)] : []), limit(41));
    const snap = await getDocs(q);
    const items = snap.docs.slice(0, 40).map(d => ({ ...(d.data() as Omit<ConversationMessage, "id">), id: d.id }));
    return { items, nextCursor: snap.docs.length > 40 ? items[items.length - 1].id : null };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listConversationMessages(uid: string): Promise<ConversationMessage[]> {
  return (await listConversationHistoryPage(uid)).items.reverse();
}

export async function appendConversationMessage(
  uid: string,
  input: {
    role: "user" | "assistant";
    text: string;
    characterId: string;
    voiceGender: VoiceGender;
  },
): Promise<string> {
  const id = makeDocId("msg");
  const path = `users/${uid}/conversations/${id}`;
  try {
    await setDoc(doc(db, "users", uid, "conversations", id), {
      uid,
      role: input.role,
      text: clip(input.text, 4000),
      characterId: clip(input.characterId, 32),
      voiceGender: input.voiceGender,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// =========================================================================
// Reviews, Purchase Proofs, FAQs & Support Tickets
// =========================================================================
export async function listDynamicFaqs(): Promise<AppFaqItem[]> {
  const path = "faqItems";
  try {
    const q = query(collection(db, "faqItems"), orderBy("order", "asc"), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AppFaqItem, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertFaqItem(
  input: { id?: string; question: string; answer: string; category: string; order: number },
): Promise<string> {
  const id = input.id || makeDocId("faq");
  const path = `faqItems/${id}`;
  try {
    if (input.id) {
      await updateDoc(doc(db, "faqItems", id), {
        question: clip(input.question, 240),
        answer: clip(input.answer, 2000),
        category: clip(input.category || "General", 64),
        order: Math.trunc(input.order),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, "faqItems", id), {
        question: clip(input.question, 240),
        answer: clip(input.answer, 2000),
        category: clip(input.category || "General", 64),
        order: Math.trunc(input.order),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFaqItem(id: string): Promise<void> {
  const path = `faqItems/${id}`;
  try {
    await deleteDoc(doc(db, "faqItems", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listApprovedReviews(): Promise<AppReview[]> {
  const path = "reviews";
  try {
    const q = query(
      collection(db, "reviews"),
      where("status", "==", "approved"),
      orderBy("createdAt", "desc"),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AppReview, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllReviewsAdmin(): Promise<AppReview[]> {
  const path = "reviews";
  try {
    const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AppReview, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReview(
  uid: string,
  input: { authorName: string; platformLabel: string; rating: number; quote: string },
): Promise<string> {
  const id = makeDocId("rev");
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, "reviews", id), {
      authorUid: uid,
      authorName: clip(input.authorName, 80),
      platformLabel: clip(input.platformLabel || "Windows · Faizan Service", 60),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      quote: clip(input.quote, 600),
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function moderateReview(
  id: string,
  status: "pending" | "approved" | "rejected",
): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await updateDoc(doc(db, "reviews", id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitPurchaseProof(
  uid: string,
  input: {
    payerName: string;
    whatsappNumber: string;
    transactionReference: string;
    amountPaid: string;
    planName: string;
  },
): Promise<string> {
  const id = makeDocId("proof");
  const path = `purchaseProofs/${id}`;
  try {
    await setDoc(doc(db, "purchaseProofs", id), {
      submitterUid: uid,
      payerName: clip(input.payerName || "Faizan Service User", 80),
      whatsappNumber: clip(input.whatsappNumber || "", 40),
      transactionReference: clip(input.transactionReference, 120),
      amountPaid: clip(input.amountPaid || "$0 (Free Release)", 60),
      planName: clip(input.planName || "Free Gen 3", 60),
      status: "pending",
      ownerNote: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listPurchaseProofsAdmin(): Promise<PurchaseProofDoc[]> {
  const path = "purchaseProofs";
  try {
    const q = query(
      collection(db, "purchaseProofs"),
      orderBy("createdAt", "desc"),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<PurchaseProofDoc, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function moderatePurchaseProof(
  id: string,
  status: "pending" | "approved" | "rejected",
  ownerNote: string,
): Promise<void> {
  const path = `purchaseProofs/${id}`;
  try {
    await updateDoc(doc(db, "purchaseProofs", id), {
      status,
      ownerNote: clip(ownerNote, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitSupportTicket(
  uid: string,
  input: { senderName: string; senderEmail: string; subject: string; message: string },
): Promise<string> {
  const id = makeDocId("tkt");
  const path = `supportTickets/${id}`;
  try {
    await setDoc(doc(db, "supportTickets", id), {
      submitterUid: uid,
      senderName: clip(input.senderName, 80),
      senderEmail: clip(input.senderEmail, 160),
      subject: clip(input.subject, 140),
      message: clip(input.message, 2000),
      status: "open",
      adminReply: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMySupportTickets(uid: string): Promise<SupportTicketDoc[]> {
  const path = "supportTickets";
  try {
    const q = query(
      collection(db, "supportTickets"),
      where("submitterUid", "==", uid),
      orderBy("createdAt", "desc"),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<SupportTicketDoc, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listSupportTicketsAdmin(): Promise<SupportTicketDoc[]> {
  const path = "supportTickets";
  try {
    const q = query(
      collection(db, "supportTickets"),
      orderBy("createdAt", "desc"),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<SupportTicketDoc, "id">),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSupportTicketAdmin(
  id: string,
  status: "open" | "in_progress" | "resolved",
  adminReply: string,
): Promise<void> {
  const path = `supportTickets/${id}`;
  try {
    await updateDoc(doc(db, "supportTickets", id), {
      status,
      adminReply: clip(adminReply, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Admin User & Role Management
// =========================================================================
export async function checkIsUserAdmin(uid: string, email?: string | null): Promise<boolean> {
  if (email?.trim().toLowerCase() === OFFICIAL_BOOTSTRAPPED_OWNER_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, "admins", uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function listUsersAdmin(): Promise<UserProfile[]> {
  const path = "users";
  try {
    const q = query(
      collection(db, "users"),
      orderBy(documentId()),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAdmins(): Promise<AdminRecord[]> {
  const path = "admins";
  try {
    const q = query(collection(db, "admins"), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantAdminRole(
  targetUid: string,
  targetEmail: string,
  role: "owner" | "admin",
  grantedByUid: string,
): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await setDoc(doc(db, "admins", targetUid), {
      uid: clip(targetUid, 128),
      email: clip(targetEmail, 160),
      role,
      grantedBy: grantedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminRole(targetUid: string): Promise<void> {
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, "admins", targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


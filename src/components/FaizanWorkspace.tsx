import { StudioMedia, StudioActivity, type RequestStage } from "./WorkspaceStudio";
import { HologramConsole } from "./HologramConsole";
import { useDashboardConfig } from "../lib/dashboardConfig";
import { ConversationArchive, OlderMemories } from "./ConversationArchive";
import { SkillPermissions } from "./SkillPermissions";
import { CONTROL_TABS, THEMES, type WorkspaceTheme, resolveTheme, readPreference, savePreference, microphonePermitted } from "./workspace-preferences";
import "./workspace-theme.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  HelpCircle,
  KeyRound,
  LogOut,
  Mic,
  MicOff,
  Plus,
  Send,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  User as UserIcon,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useFirebase } from "../contexts/FirebaseContext";
import {
  OFFICIAL_LOGO_SRC,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";
import {
  appendConversationMessage,
  createUserMemory,
  createUserSkill,
  deleteUserMemory,
  deleteUserSkill,
  listConversationMessages,
  listMySupportTickets,
  listUserMemories,
  listUserSkills,
  saveUserPrivateSettings,
  submitSupportTicket,
  toggleUserSkill,
  upsertUserProfile,
} from "../lib/dataService";
import { verifyLatestWindowsRelease } from "../lib/releaseService";
import { notifyApp } from "../lib/notify";
import {
  CHARACTER_PRESETS,
  type AiProviderMode,
  type CharacterId,
  type ConversationMessage,
  type MemoryCategory,
  type SkillActionType,
  type SupportTicketDoc,
  type UserMemory,
  type UserSkill,
  type VoiceGender,
} from "../types/ecosystem";

type WorkspaceTab =
  | "companion"
  | "memories"
  | "skills"
  | "character"
  | "settings"
  | "support";

type FaizanWorkspaceProps = {
  onOpenWebsite: () => void;
  onOpenAdmin: () => void;
};

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const DESKTOP_CUSTOM_KEY_STORAGE = "faizan.desktop.customApiKey.session";
const DESKTOP_CLOUD_HOST_STORAGE = "faizan.desktop.cloudBaseUrl";

function resolveApiEndpoint(path: string): string {
  const envBase = import.meta.env.VITE_CLOUD_API_BASE_URL as string | undefined;
  const localBase = window.localStorage.getItem(DESKTOP_CLOUD_HOST_STORAGE)?.trim();
  const base = (localBase || envBase || "").replace(/\/+$/, "");

  if (window.location.protocol === "file:") {
    return base ? `${base}${path}` : "";
  }
  return base ? `${base}${path}` : path;
}

export function FaizanWorkspace(props: FaizanWorkspaceProps) {
  const { user } = useFirebase();
  return <FaizanWorkspaceInner key={user?.uid ?? "anonymous"} {...props} />;
}

function FaizanWorkspaceInner({
  onOpenWebsite,
  onOpenAdmin,
}: FaizanWorkspaceProps) {
  const {
    user,
    profile,
    privateSettings,
    publicConfig,
    isAdminUser,
    isVerified,
    openAuthModal,
    resendVerificationEmail,
    refreshUserState,
    logout,
  } = useFirebase();

  const dashboard = useDashboardConfig(Boolean(user && isVerified));
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(()=>{const tab=window.location.hash.split("/")[1];return tab==="memories"||tab==="skills"||tab==="character"||tab==="settings"?tab:"companion";});
  const [devicePreferences, setDevicePreferences] = useState<{ uid: string; theme: WorkspaceTheme; microphone: boolean }>({ uid: "", theme: "ocean", microphone: false });
  const theme = user?.uid === devicePreferences.uid ? devicePreferences.theme : "ocean";
  const microphoneAllowed = Boolean(user && user.uid === devicePreferences.uid && devicePreferences.microphone);
  const [memories, setMemories] = useState<UserMemory[]>([]);
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [requestStage,setRequestStage]=useState<RequestStage>("idle");
  const [isListening, setIsListening] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [focusSecondsRemaining, setFocusSecondsRemaining] = useState<number | null>(null);
  const [updateCheckStatus, setUpdateCheckStatus] = useState<string>("");

  // Onboarding / Profile Draft
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [primaryGoal, setPrimaryGoal] = useState(profile?.primaryGoal ?? "");
  const [preferredGreeting, setPreferredGreeting] = useState(
    profile?.preferredGreeting ?? "Hey",
  );
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>(
    profile?.selectedCharacter ?? "assistant",
  );
  const [customCharacterName, setCustomCharacterName] = useState(
    profile?.customCharacterName ?? "Nova",
  );
  const [customCharacterPersona, setCustomCharacterPersona] = useState(
    profile?.customCharacterPersona ?? "",
  );
  const [selectedVoiceGender, setSelectedVoiceGender] = useState<VoiceGender>(
    profile?.selectedVoiceGender ?? "female",
  );
  const [pushToTalkKey, setPushToTalkKey] = useState(
    profile?.pushToTalkKey ?? "Backquote",
  );

  // Private AI / Voice Settings Draft
  const [aiProvider, setAiProvider] = useState<AiProviderMode>(
    privateSettings?.aiProvider ?? "faizan-cloud",
  );
  const [customEndpointUrl, setCustomEndpointUrl] = useState(
    privateSettings?.customEndpointUrl ?? "",
  );
  const [customModelName, setCustomModelName] = useState(
    privateSettings?.customModelName ?? "gpt-4o-mini",
  );
  const [customBearerKey, setCustomBearerKey] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(DESKTOP_CUSTOM_KEY_STORAGE) ?? "";
    } catch {
      return "";
    }
  });
  const [cloudBaseOverride, setCloudBaseOverride] = useState<string>(() => {
    try {
      return window.localStorage.getItem(DESKTOP_CLOUD_HOST_STORAGE) ?? "";
    } catch {
      return "";
    }
  });
  const [voicePitch, setVoicePitch] = useState(privateSettings?.voicePitch ?? 1);
  const [voiceRate, setVoiceRate] = useState(privateSettings?.voiceRate ?? 1);
  const [speechLanguage, setSpeechLanguage] = useState(
    privateSettings?.speechLanguage ?? "en-US",
  );

  // Memory form
  const [memTitle, setMemTitle] = useState("");
  const [memContent, setMemContent] = useState("");
  const [memCategory, setMemCategory] = useState<MemoryCategory>("fact");

  // Skill form
  const [skillName, setSkillName] = useState("");
  const [skillDesc, setSkillDesc] = useState("");
  const [skillTrigger, setSkillTrigger] = useState("");
  const [skillType, setSkillType] = useState<SkillActionType>("prompt");

  // Support ticket form
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const workspaceLive = useRef(true);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    workspaceLive.current = true;
    const uid = user?.uid || "";
    setIsListening(false);
    setDevicePreferences({ uid, theme: resolveTheme(readPreference(uid, "theme")), microphone: microphonePermitted(readPreference(uid, "microphone")) });
    return () => {
      workspaceLive.current = false;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onresult = null; recognition.onerror = null; recognition.onend = null;
        try { recognition.stop(); } catch { /* already ended */ }
      }
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [user?.uid]);

  function changeTheme(next: WorkspaceTheme) {
    if (!user) return;
    setDevicePreferences({ uid: user.uid, theme: next, microphone: microphoneAllowed });
    if (!savePreference(user.uid, "theme", next)) notifyApp("Theme applied for this session only.", "info");
  }

  function changeMicrophonePermission(allowed: boolean) {
    if (!user) return;
    if (!allowed) {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onresult = null; recognition.onerror = null; recognition.onend = null;
        try { recognition.stop(); } catch { /* already ended */ }
      }
      setIsListening(false);
    }
    setDevicePreferences({ uid: user.uid, theme, microphone: allowed });
    if (!savePreference(user.uid, "microphone", allowed ? "allow" : "deny")) notifyApp("Permission applies to this session only.", "info");
  }


  const isDesktop = Boolean(window.faizanDesktop?.isDesktop || window.zaviDesktop?.isDesktop);
  const desktopVersion =
    window.faizanDesktop?.appVersion ??
    window.zaviDesktop?.appVersion ??
    publicConfig.appVersion;

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPrimaryGoal(profile.primaryGoal);
      setPreferredGreeting(profile.preferredGreeting);
      setSelectedCharacter(profile.selectedCharacter);
      setCustomCharacterName(profile.customCharacterName);
      setCustomCharacterPersona(profile.customCharacterPersona);
      setSelectedVoiceGender(profile.selectedVoiceGender);
      setPushToTalkKey(profile.pushToTalkKey);
    }
  }, [profile]);

  useEffect(() => {
    if (privateSettings) {
      setAiProvider(privateSettings.aiProvider);
      setCustomEndpointUrl(privateSettings.customEndpointUrl);
      setCustomModelName(privateSettings.customModelName);
      setVoicePitch(privateSettings.voicePitch);
      setVoiceRate(privateSettings.voiceRate);
      setSpeechLanguage(privateSettings.speechLanguage);
    }
  }, [privateSettings]);

  // Load Web Speech API voices
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  // Focus timer countdown
  useEffect(() => {
    if (focusSecondsRemaining === null || focusSecondsRemaining <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setFocusSecondsRemaining((prev) => {
        if (prev === null || prev <= 1) {
          notifyApp("Focus sprint completed! Great job.", "success");
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [focusSecondsRemaining]);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid || !isVerified) return;
    let live = true;
    void Promise.all([
      listUserMemories(uid),
      listUserSkills(uid),
      listConversationMessages(uid),
      listMySupportTickets(uid),
    ]).then(([mems, sks, convs, tkts]) => {
      if (!live) return;
      setMemories(mems);
      setSkills(sks);
      setMessages(convs);
      setTickets(tkts);
    }).catch(() => {
      if (live) notifyApp("Could not load saved workspace data.", "error");
    });
    return () => { live = false; };
  }, [user?.uid, isVerified]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const activePreset = useMemo(
    () =>
      CHARACTER_PRESETS.find((c) => c.id === selectedCharacter) ??
      CHARACTER_PRESETS[0],
    [selectedCharacter],
  );

  const resolvedCharacterName =
    selectedCharacter === "custom"
      ? customCharacterName.trim() || "Custom Character"
      : activePreset.name.split("·")[0].trim();

  const resolvedPersona =
    selectedCharacter === "custom"
      ? customCharacterPersona.trim() || activePreset.persona
      : activePreset.persona;

  const speakText = useCallback(
    (text: string) => {
      if (!workspaceLive.current || !voiceOutputEnabled || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = speechLanguage || "en-US";
      utterance.rate = voiceRate;
      utterance.pitch =
        selectedVoiceGender === "male"
          ? Math.max(0.7, voicePitch - 0.14)
          : Math.min(1.4, voicePitch + 0.08);

      const lowerHints =
        selectedVoiceGender === "male"
          ? ["male", "david", "mark", "guy", "daniel", "james", "ryan"]
          : ["female", "zira", "samantha", "aria", "jenny", "sonia", "libby", "google us english"];

      const matched =
        availableVoices.find((v) =>
          lowerHints.some((hint) => v.name.toLowerCase().includes(hint)),
        ) ?? availableVoices[0];

      if (matched) {
        utterance.voice = matched;
      }
      window.speechSynthesis.speak(utterance);
    },
    [availableVoices, selectedVoiceGender, speechLanguage, voiceOutputEnabled, voicePitch, voiceRate],
  );

  const handleSendMessage = useCallback(
    async (rawText?: string) => {
      const prompt = (rawText ?? chatInput).trim();
      if (!prompt || isSending) return;
      if (!user || !isVerified) {
        openAuthModal("signin");
        return;
      }

      setIsSending(true);
      setRequestStage("saving");
      if (!rawText) setChatInput("");

      try {
        // Check quick skill triggers locally first
        if (prompt.toLowerCase().startsWith("remember ")) {
          const memoryFact = prompt.slice("remember ".length).trim();
          if (memoryFact.length > 2) {
            await createUserMemory(user.uid, {
              title: memoryFact.slice(0, 48),
              content: memoryFact,
              category: "note",
            });
            setMemories(await listUserMemories(user.uid));
          }
        }

        if (prompt.toLowerCase().includes("start focus")) {
          setFocusSecondsRemaining(25 * 60);
        }

        const userMsgObj: ConversationMessage = {
          id: `temp_${Date.now()}`,
          uid: user.uid,
          role: "user",
          text: prompt,
          characterId: selectedCharacter,
          voiceGender: selectedVoiceGender,
        };
        setMessages((prev) => [...prev, userMsgObj]);
        await appendConversationMessage(user.uid, {
          role: "user",
          text: prompt,
          characterId: selectedCharacter,
          voiceGender: selectedVoiceGender,
        });

        let assistantReply = "";
        setRequestStage("request");

        if (aiProvider === "custom-endpoint" && customEndpointUrl.trim()) {
          const response = await fetch(customEndpointUrl.trim(), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(customBearerKey.trim()
                ? { Authorization: `Bearer ${customBearerKey.trim()}` }
                : {}),
            },
            body: JSON.stringify({
              model: customModelName.trim() || "gpt-4o-mini",
              messages: [
                { role: "system", content: resolvedPersona },
                ...messages.slice(-6).map((m) => ({
                  role: m.role,
                  content: m.text,
                })),
                { role: "user", content: prompt },
              ],
            }),
          });
          const json = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string };
          };
          if (!response.ok) {
            throw new Error(json.error?.message || `Endpoint returned HTTP ${response.status}`);
          }
          assistantReply = json.choices?.[0]?.message?.content?.trim() || "";
        } else {
          const endpoint = resolveApiEndpoint("/api/ai/chat");
          if (!endpoint) {
            throw new Error(
              "ZAVI AI Cloud URL is not set for offline desktop mode. Enter your Cloud Server URL or configure a Custom Endpoint in Settings.",
            );
          }

          // Only the same-origin HTTPS ZAVI backend may receive the Firebase session token.
          const headers: Record<string, string> = { "Content-Type": "application/json" };
          const cloudUrl = new URL(endpoint, window.location.href);
          if (window.location.protocol === "https:" && cloudUrl.origin === window.location.origin) {
            headers.Authorization = `Bearer ${await user.getIdToken()}`;
          }
          const response = await fetch(endpoint, {
            method: "POST",
            redirect: "error",
            headers,
            body: JSON.stringify({
              message: prompt,
              history: messages.slice(-8).map((m) => ({
                role: m.role,
                text: m.text,
              })),
              characterName: resolvedCharacterName,
              characterPersona: resolvedPersona,
              userName: displayName || user.displayName || "Friend",
              preferredGreeting: preferredGreeting || "Hey",
              voiceGender: selectedVoiceGender,
              memories: memories.map((m) => ({
                title: m.title,
                content: m.content,
                category: m.category,
              })),
              enabledSkills: skills
                .filter((s) => s.enabled)
                .map((s) => ({
                  name: s.name,
                  description: s.description,
                  triggerPhrase: s.triggerPhrase,
                })),
            }),
          });
          const data = (await response.json()) as { reply?: string; error?: string };
          if (!response.ok) {
            throw new Error(data.error || `Cloud AI error (${response.status})`);
          }
          assistantReply = data.reply?.trim() || "";
        }

        if (!assistantReply) {
          throw new Error("No reply returned by AI service.");
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `temp_ai_${Date.now()}`,
            uid: user.uid,
            role: "assistant",
            text: assistantReply,
            characterId: selectedCharacter,
            voiceGender: selectedVoiceGender,
          },
        ]);

        setRequestStage("reply");
        await appendConversationMessage(user.uid, {
          role: "assistant",
          text: assistantReply,
          characterId: selectedCharacter,
          voiceGender: selectedVoiceGender,
        });

        setRequestStage("complete");
        speakText(assistantReply);
      } catch (err) {
        setRequestStage("failed");
        const msg = err instanceof Error ? err.message : "Could not send message.";
        notifyApp(msg, "error");
      } finally {
        setIsSending(false);
      }
    },
    [
      aiProvider,
      chatInput,
      customBearerKey,
      customEndpointUrl,
      customModelName,
      displayName,
      isSending,
      isVerified,
      memories,
      messages,
      openAuthModal,
      preferredGreeting,
      resolvedCharacterName,
      resolvedPersona,
      selectedCharacter,
      selectedVoiceGender,
      skills,
      speakText,
      user,
    ],
  );

  const startVoiceCapture = useCallback(() => {
    if (!user || !isVerified) return;
    if (!microphoneAllowed) {
      setActiveTab("skills");
      notifyApp("Enable microphone access under Skill → Local permissions before using voice input.", "info");
      return;
    }
    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      notifyApp(
        "Voice recognition is not supported in this browser/webview. Type your message below.",
        "info",
      );
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRecCtor();
    rec.lang = speechLanguage || "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      if (recognitionRef.current !== rec) return;
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setChatInput(transcript);
        void handleSendMessage(transcript);
      }
    };
    rec.onerror = (event) => {
      if (recognitionRef.current !== rec) return;
      notifyApp(`Microphone status: ${event.error}`, "error");
      setIsListening(false);
    };
    rec.onend = () => {
      if (recognitionRef.current !== rec) return;
      recognitionRef.current = null;
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    try { rec.start(); } catch {
      recognitionRef.current = null;
      setIsListening(false);
      notifyApp("Could not start microphone. Check device permissions.", "error");
    }
  }, [handleSendMessage, isListening, speechLanguage, user, isVerified, microphoneAllowed]);

  // Global Push-to-Talk hotkey inside workspace
  useEffect(() => {
    const matchesKey = (event: KeyboardEvent) => {
      if (pushToTalkKey === "Ctrl+Space") {
        return event.ctrlKey && event.code === "Space";
      }
      if (pushToTalkKey === "Insert") {
        return event.code === "Insert";
      }
      return event.code === "Backquote";
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (matchesKey(event)) {
        event.preventDefault();
        startVoiceCapture();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pushToTalkKey, startVoiceCapture]);

  const handleSaveProfileAndOnboarding = async (
    event: React.FormEvent,
    markComplete = true,
  ) => {
    event.preventDefault();
    if (!user) return;
    try {
      await upsertUserProfile(
        user.uid,
        {
          displayName: displayName.trim() || "Faizan User",
          onboardingCompleted: markComplete,
          primaryGoal,
          preferredGreeting,
          selectedCharacter,
          customCharacterName,
          customCharacterPersona,
          selectedVoiceGender,
          pushToTalkKey,
        },
        !profile,
      );
      await refreshUserState();
      notifyApp("Profile & AI companion preferences synced to cloud.", "success");
    } catch {
      notifyApp("Could not save profile preferences.", "error");
    }
  };

  const handleSavePrivateSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    try {
      window.sessionStorage.setItem(DESKTOP_CUSTOM_KEY_STORAGE, customBearerKey);
      window.localStorage.setItem(DESKTOP_CLOUD_HOST_STORAGE, cloudBaseOverride.trim());
    } catch {
      // ignore storage errors
    }

    try {
      await saveUserPrivateSettings(user.uid, {
        email: user.email || "",
        aiProvider,
        customEndpointUrl,
        customModelName,
        voicePitch,
        voiceRate,
        speechLanguage,
      });
      await refreshUserState();
      notifyApp("Voice & AI provider settings saved.", "success");
    } catch {
      notifyApp("Could not save settings.", "error");
    }
  };

  const handleAddMemory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !memTitle.trim() || !memContent.trim()) return;
    try {
      await createUserMemory(user.uid, {
        title: memTitle,
        content: memContent,
        category: memCategory,
      });
      setMemTitle("");
      setMemContent("");
      setMemories(await listUserMemories(user.uid));
      notifyApp("Memory saved & synced.", "success");
    } catch {
      notifyApp("Failed to save memory.", "error");
    }
  };

  const handleAddSkill = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !skillName.trim() || !skillDesc.trim() || !skillTrigger.trim()) return;
    try {
      await createUserSkill(user.uid, {
        name: skillName,
        description: skillDesc,
        triggerPhrase: skillTrigger,
        actionType: skillType,
        enabled: true,
      });
      setSkillName("");
      setSkillDesc("");
      setSkillTrigger("");
      setSkills(await listUserSkills(user.uid));
      notifyApp("Skill added & synced.", "success");
    } catch {
      notifyApp("Failed to add skill.", "error");
    }
  };

  const handleSubmitTicket = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !ticketSubject.trim() || !ticketMessage.trim()) return;
    try {
      await submitSupportTicket(user.uid, {
        senderName: displayName || user.displayName || "User",
        senderEmail: user.email || "user@faizanservice.com",
        subject: ticketSubject,
        message: ticketMessage,
      });
      setTicketSubject("");
      setTicketMessage("");
      setTickets(await listMySupportTickets(user.uid));
      notifyApp("Support request submitted to ZAVI AI.", "success");
    } catch {
      notifyApp("Could not send support request.", "error");
    }
  };

  const handleCheckUpdates = async () => {
    setUpdateCheckStatus("Checking official ZAVI AI Windows release...");
    const result = await verifyLatestWindowsRelease(true);
    if (result.status === "verified") {
      setUpdateCheckStatus(
        `Latest verified version ${result.version} (${result.assetName}) is available.`,
      );
    } else {
      setUpdateCheckStatus(
        `You are on v${desktopVersion}. ${result.reason}`,
      );
    }
  };

  // Unauthenticated Welcome Gate
  if (!user) {
    return (
      <div className="zavi-welcome">
        <header className="zavi-welcome-header">
          <div className="zavi-welcome-brand">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="ZAVI AI logo"
              className="size-10 rounded-xl object-contain border border-[#8DC63F]/40"
            />
            <div>
              <p className="text-sm font-bold uppercase tracking-tight">
                {OFFICIAL_PRODUCT_NAME}
              </p>
              <p className="text-[11px] text-[#8DC63F]">
                {isDesktop ? `Desktop App v${desktopVersion}` : "Web & Desktop Workspace"}
              </p>
            </div>
          </div>

          <div className="zavi-welcome-links">
            <button
              type="button"
              onClick={onOpenWebsite}
              className="rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-[#C0C0C0] hover:text-white hover:bg-white/10"
            >
              Website
            </button>
            <button
              type="button"
              onClick={() => (window.location.hash = "#download")}
              className="rounded-full border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-4 py-2 text-xs font-semibold text-[#00BFFF] hover:bg-[#00BFFF]/20"
            >
              Get Windows App
            </button>

          </div>
        </header>

        <main className="zavi-welcome-card">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="ZAVI AI official logo"
            className="mx-auto size-20 rounded-2xl object-contain border border-[#8DC63F]/35"
          />
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome to {OFFICIAL_PRODUCT_NAME}
            </h1>
            <p className="text-sm text-[#C0C0C0] leading-relaxed">
              Sign in or create an account to access your workspace. Cloud features require a configured account service.
            </p>
          </div>

          <div className="zavi-welcome-actions">
            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-7 py-3 text-sm font-semibold text-black hover:brightness-110"
            >
              Start Free · Create Account
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="rounded-full border border-white/20 px-7 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Sign In
            </button>
          </div>
        </main>

        <footer className="mx-auto max-w-5xl w-full text-center text-xs text-gray-500">
          {OFFICIAL_PRODUCT_NAME} · Windows 10/11 &amp; Cloud Sync
        </footer>
      </div>
    );
  }

  // Email verification guard for Email/Password registrants
  if (!isVerified) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl border border-[#00BFFF]/35 bg-[#070b09] p-7 text-center space-y-4">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="ZAVI AI logo"
            className="mx-auto size-14 rounded-2xl object-contain"
          />
          <h1 className="text-2xl font-semibold">Verify Your Email</h1>
          <p className="text-sm text-[#C0C0C0]">
            A verification link was sent to <span className="text-white">{user.email}</span>.
            Verify your inbox to enable secure cloud sync, or sign in with Google for instant verification.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void refreshUserState()}
              className="rounded-full bg-[#8DC63F] px-5 py-2 text-xs font-semibold text-black hover:bg-[#00A651] hover:text-white"
            >
              I Verified · Continue
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail();
                notifyApp("Verification email resent.", "info");
              }}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-full border border-red-400/30 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/10"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // First-Run Onboarding Interview
  if (profile && !profile.onboardingCompleted) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 sm:p-6">
        <form
          onSubmit={(e) => void handleSaveProfileAndOnboarding(e, true)}
          className="w-full max-w-2xl rounded-3xl border border-[#8DC63F]/30 bg-[#070b09] p-6 sm:p-8 space-y-6 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="ZAVI AI logo"
              className="size-12 rounded-2xl object-contain border border-[#8DC63F]/35"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8DC63F]">
                Personalize Your Companion
              </p>
              <h1 className="text-2xl font-bold">
                Set Up {OFFICIAL_PRODUCT_NAME}
              </h1>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm">
              <span className="text-[#C0C0C0]">What should it call you?</span>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="text-[#C0C0C0]">Preferred Greeting</span>
              <input
                type="text"
                maxLength={80}
                value={preferredGreeting}
                onChange={(e) => setPreferredGreeting(e.target.value)}
                placeholder="Hey / Assalam-o-Alaikum"
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5 text-sm sm:col-span-2">
              <span className="text-[#C0C0C0]">
                What do you want help with most?
              </span>
              <input
                type="text"
                maxLength={160}
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value)}
                placeholder="e.g. Daily companion, coding mentor, focus sprints, study help"
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C0C0C0]">
              Choose AI Character
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {CHARACTER_PRESETS.map((preset) => {
                const active = selectedCharacter === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedCharacter(preset.id);
                      setSelectedVoiceGender(preset.defaultVoice);
                    }}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-[#8DC63F] bg-[#8DC63F]/10"
                        : "border-white/10 bg-black/40 hover:border-white/25"
                    }`}
                  >
                    <p className="font-semibold text-white text-sm">
                      {preset.name}
                    </p>
                    <p className="mt-1 text-xs text-[#C0C0C0]">
                      {preset.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C0C0C0]">
              Voice Gender
            </p>
            <div className="flex gap-3">
              {(["female", "male"] as const).map((gender) => (
                <button
                  key={gender}
                  type="button"
                  onClick={() => setSelectedVoiceGender(gender)}
                  className={`flex-1 rounded-2xl border py-3 px-4 text-sm font-semibold capitalize transition-all ${
                    selectedVoiceGender === gender
                      ? "border-[#00BFFF] bg-[#00BFFF]/15 text-white"
                      : "border-white/10 bg-black/40 text-[#C0C0C0] hover:border-white/25"
                  }`}
                >
                  {gender} Voice
                </button>
              ))}
            </div>
          </div>

          <HologramConsole key={user.uid + ":" + selectedVoiceGender} accountId={user.uid} gender={selectedVoiceGender} name={resolvedCharacterName} dashboardSkin={dashboard.active} />

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              className="rounded-full bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-7 py-3 text-sm font-semibold text-black hover:brightness-110"
            >
              Launch {OFFICIAL_PRODUCT_NAME}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="zavi-themed-workspace min-h-screen bg-black text-white flex flex-col" data-zavi-theme={theme}>
      {/* Top Desktop Application Bar */}
      <header className="zavi-workspace-header border-b border-white/10 bg-[#050806]/95 px-4 sm:px-6 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="ZAVI AI logo"
              className="size-9 rounded-xl object-contain border border-[#8DC63F]/35"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight">
                  {OFFICIAL_PRODUCT_NAME}
                </span>
                <span className="rounded-full border border-[#8DC63F]/35 bg-[#8DC63F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#8DC63F]">
                  v{desktopVersion}
                </span>
              </div>
              <p className="text-[11px] text-[#C0C0C0]">
                {resolvedCharacterName} · {selectedVoiceGender === "male" ? "Male Voice" : "Female Voice"} · Cloud Synced
              </p>
            </div>
          </div>

          {focusSecondsRemaining !== null ? (
            <div className="rounded-full border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-3.5 py-1 text-xs font-semibold text-[#00BFFF]">
              Focus Sprint: {Math.floor(focusSecondsRemaining / 60)}:
              {String(focusSecondsRemaining % 60).padStart(2, "0")}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenWebsite}
              className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#C0C0C0] hover:text-white hover:bg-white/10"
            >
              Website
            </button>
            {isAdminUser ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/10 px-3.5 py-1.5 text-xs font-semibold text-[#8DC63F] hover:bg-[#8DC63F]/20"
              >
                <Shield className="size-3.5" />
                Open Admin Panel
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-gray-300 hover:bg-white/10"
            >
              <LogOut className="size-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Desktop Shell */}
      <div className="zavi-studio-shell">
        <StudioMedia/>
        <div className="zavi-studio-center">
        {/* Connected workspace navigation and hologram */}
        <HologramConsole
          key={user.uid + ":" + selectedVoiceGender}
          accountId={user.uid}
          dashboardSkin={dashboard.active}
          gender={selectedVoiceGender}
          name={resolvedCharacterName}
          listening={isListening}
          appearanceOpen={activeTab === "character"}
          enabledSkills={skills.filter((skill) => skill.enabled).map((skill) => skill.name)}
          navigation={CONTROL_TABS.map(id => {
            const entries = {
              memories: { label: `Memory (${memories.length})`, icon: Brain },
              skills: { label: `Skill (${skills.filter(s => s.enabled).length})`, icon: Zap },
              character: { label: "Character", icon: UserIcon },
              settings: { label: "Setting", icon: Settings },
            };
            const entry = entries[id];
            const Icon = entry.icon;
            return { id, label: entry.label, icon: <Icon className="size-4" />,
              active: activeTab === id, onClick: () => setActiveTab(id) };
          })}
          accountDetails={
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-1 text-xs">
              <div className="flex items-center gap-2 text-white font-semibold">
                <UserIcon className="size-3.5 text-[#00BFFF]" />
                <span className="truncate">{displayName || user.email}</span>
              </div>
              <p className="text-[11px] text-[#C0C0C0] truncate">{user.email}</p>
              <p className="text-[11px] text-[#00A651]">
                {aiProvider === "faizan-cloud" ? "ZAVI AI Cloud selected" : "Custom endpoint selected"}
              </p>
            </div>
          }
        />

        <div className="flex flex-wrap gap-2" aria-label="Other workspace actions">
          <a className="zavi-theme-button" href="#pair">Pair Android via QR</a>
          {isAdminUser && <a className="zavi-theme-button" href="#voice-preview">ElevenLabs voice preview</a>}
          <button type="button" className="zavi-theme-button" onClick={() => setActiveTab("companion")}><Sparkles className="inline size-4 mr-1" /> AI Companion</button>
          <button type="button" className="zavi-theme-button" onClick={() => setActiveTab("support")}><HelpCircle className="inline size-4 mr-1" /> Updates &amp; Support</button>
        </div>
        <StudioActivity stage={requestStage} memoryCount={memories.length} skillCount={skills.filter(s=>s.enabled).length} provider={aiProvider==="faizan-cloud"?"ZAVI cloud":"Custom endpoint"} messageCount={messages.length}/>
        </div>
        {/* Active Workspace Panel */}
        <section className="zavi-workspace-panel flex-1 min-w-0 rounded-3xl border border-white/10 bg-[#060908] p-4 sm:p-6 flex flex-col">
          {activeTab === "companion" ? (
            <div className="flex flex-1 flex-col gap-4 h-full">
              {/* Interactive AI Character Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#8DC63F]/20 bg-black/50 p-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={startVoiceCapture}
                    title="Click to talk with voice"
                    className={`relative flex size-16 items-center justify-center rounded-2xl border transition-all ${
                      isListening
                        ? "border-[#00BFFF] bg-[#00BFFF]/20 scale-105 shadow-[0_0_35px_rgba(0,191,255,0.45)]"
                        : "border-[#8DC63F]/35 bg-black hover:border-[#8DC63F]"
                    }`}
                  >
                    <img
                      src={OFFICIAL_LOGO_SRC}
                      alt="ZAVI AI AI orb"
                      className="size-12 rounded-xl object-contain"
                    />
                  </button>
                  <div>
                    <p className="text-base font-semibold text-white">
                      {resolvedCharacterName}
                    </p>
                    <p className="text-xs text-[#C0C0C0]">
                      {isListening
                        ? "Listening to your microphone..."
                        : `Hold or press ${pushToTalkKey === "Backquote" ? "` (Backquote)" : pushToTalkKey} to speak`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select AI character"
                    value={selectedCharacter}
                    onChange={(e) => {
                      const next = e.target.value as CharacterId;
                      setSelectedCharacter(next);
                      const preset = CHARACTER_PRESETS.find((c) => c.id === next);
                      if (preset && user) {
                        void upsertUserProfile(
                          user.uid,
                          {
                            displayName: displayName || "Faizan User",
                            onboardingCompleted: true,
                            primaryGoal,
                            preferredGreeting,
                            selectedCharacter: next,
                            customCharacterName,
                            customCharacterPersona,
                            selectedVoiceGender,
                            pushToTalkKey,
                          },
                          !profile,
                        );
                      }
                    }}
                    className="rounded-xl border border-white/15 bg-black px-3 py-1.5 text-xs text-white"
                  >
                    {CHARACTER_PRESETS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select voice gender"
                    value={selectedVoiceGender}
                    onChange={(e) => {
                      const next = e.target.value as VoiceGender;
                      setSelectedVoiceGender(next);
                      if (user) {
                        void upsertUserProfile(
                          user.uid,
                          {
                            displayName: displayName || "Faizan User",
                            onboardingCompleted: true,
                            primaryGoal,
                            preferredGreeting,
                            selectedCharacter,
                            customCharacterName,
                            customCharacterPersona,
                            selectedVoiceGender: next,
                            pushToTalkKey,
                          },
                          !profile,
                        );
                      }
                    }}
                    className="rounded-xl border border-white/15 bg-black px-3 py-1.5 text-xs text-white"
                  >
                    <option value="female">Female Voice</option>
                    <option value="male">Male Voice</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setVoiceOutputEnabled((v) => !v)}
                    className="rounded-xl border border-white/15 bg-black p-2 text-gray-300 hover:text-white"
                    aria-label={voiceOutputEnabled ? "Mute voice output" : "Enable voice output"}
                  >
                    {voiceOutputEnabled ? (
                      <Volume2 className="size-4 text-[#8DC63F]" />
                    ) : (
                      <VolumeX className="size-4 text-gray-500" />
                    )}
                  </button>
                </div>
              </div>


              {/* Conversation Thread */}
              <div className="flex-1 min-h-[300px] max-h-[460px] overflow-y-auto space-y-3 rounded-2xl border border-white/10 bg-black/50 p-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center space-y-2">
                    <p className="text-sm font-medium text-white">
                      {preferredGreeting || "Hey"} {displayName || "there"} —{" "}
                      {resolvedCharacterName} is ready on your PC.
                    </p>
                    <p className="text-xs text-[#C0C0C0] max-w-md">
                      Try saying: &ldquo;Give me my daily picks&rdquo;, &ldquo;Start
                      focus timer&rdquo;, or &ldquo;Remember I prefer dark green
                      themes&rdquo;.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-gradient-to-r from-[#8DC63F] to-[#00A651] text-black font-medium"
                            : "border border-[#00BFFF]/25 bg-[#091217] text-white"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                        {msg.role === "assistant" ? (
                          <button
                            type="button"
                            onClick={() => speakText(msg.text)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-[#00BFFF] hover:underline"
                          >
                            <Volume2 className="size-3" />
                            Speak aloud
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input & Voice Controls */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendMessage();
                }}
                className="flex items-center gap-2.5"
              >
                <button
                  type="button"
                  onClick={startVoiceCapture}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border transition-all ${
                    isListening
                      ? "border-[#00BFFF] bg-[#00BFFF] text-black"
                      : "border-white/15 bg-white/[0.04] text-white hover:border-[#8DC63F]"
                  }`}
                  aria-label="Toggle voice microphone"
                >
                  {isListening ? <Mic className="size-5" /> : <MicOff className="size-5" />}
                </button>

                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Talk to ${resolvedCharacterName} (English, Urdu, Roman Urdu)...`}
                  className="flex-1 rounded-2xl border border-white/15 bg-black/70 px-4 py-3 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isSending || !chatInput.trim()}
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-5 text-sm font-semibold text-black hover:brightness-110 disabled:opacity-50"
                >
                  <Send className="size-4" />
                  <span>{isSending ? "..." : "Send"}</span>
                </button>
              </form>
            </div>
          ) : null}

          {activeTab === "memories" ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold">Synced Memory Vault</h2>
                <p className="text-xs text-[#C0C0C0] mt-1">
                  Everything stored here is remembered automatically across both
                  the website and Windows desktop app.
                </p>
              </div>

              <form
                onSubmit={(e) => void handleAddMemory(e)}
                className="grid gap-3 rounded-2xl border border-white/10 bg-black/40 p-4 sm:grid-cols-3"
              >
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={memTitle}
                  onChange={(e) => setMemTitle(e.target.value)}
                  placeholder="Memory title (e.g. Coding stack)"
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <select
                  value={memCategory}
                  onChange={(e) => setMemCategory(e.target.value as MemoryCategory)}
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                >
                  <option value="fact">Fact</option>
                  <option value="preference">Preference</option>
                  <option value="goal">Goal</option>
                  <option value="note">Quick Note</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#8DC63F] px-4 py-2 text-sm font-semibold text-black hover:bg-[#00A651] hover:text-white"
                >
                  <Plus className="size-4" />
                  Add Memory
                </button>
                <textarea
                  required
                  maxLength={1000}
                  value={memContent}
                  onChange={(e) => setMemContent(e.target.value)}
                  placeholder="What should ZAVI AI remember about you?"
                  rows={2}
                  className="sm:col-span-3 rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
              </form>

              <div className="space-y-3">
                {memories.length === 0 ? (
                  <p className="text-sm text-gray-400">
                    No memories saved yet. Add one above or say &ldquo;Remember
                    ...&rdquo; in chat.
                  </p>
                ) : (
                  memories.map((mem) => (
                    <div
                      key={mem.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-[#8DC63F]/35 bg-[#8DC63F]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#8DC63F]">
                            {mem.category}
                          </span>
                          <p className="text-sm font-semibold text-white">
                            {mem.title}
                          </p>
                        </div>
                        <p className="text-xs text-[#C0C0C0]">{mem.content}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteUserMemory(user.uid, mem.id);
                          setMemories(await listUserMemories(user.uid));
                        }}
                        aria-label="Delete memory"
                        className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-red-300"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <OlderMemories key={user.uid + ":" + (memories[0]?.id || "") + ":" + (memories[memories.length - 1]?.id || "")} accountId={user.uid} recent={memories}
                onDelete={async id => { await deleteUserMemory(user.uid, id); setMemories(await listUserMemories(user.uid)); }} />
              <ConversationArchive key={user.uid} accountId={user.uid} />
            </div>
          ) : null}

          {activeTab === "skills" ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold">Desktop Skills Engine</h2>
                <p className="text-xs text-[#C0C0C0] mt-1">
                  Enable or create skills that your character uses during voice
                  and text conversations.
                </p>
              </div>

              <SkillPermissions key={user.uid} microphoneAllowed={microphoneAllowed} onMicrophoneChange={changeMicrophonePermission} />
              <div className="grid gap-4 sm:grid-cols-2">
                {skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="rounded-2xl border border-white/10 bg-black/40 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-white text-sm">
                          {skill.name}
                        </p>
                        <input
                          type="checkbox"
                          checked={skill.enabled}
                          onChange={async (e) => {
                            await toggleUserSkill(
                              user.uid,
                              skill.id,
                              e.target.checked,
                            );
                            setSkills(await listUserSkills(user.uid));
                          }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#C0C0C0]">
                        {skill.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10">
                      <span className="text-[11px] font-mono text-[#00BFFF]">
                        &ldquo;{skill.triggerPhrase}&rdquo;
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!skill.enabled) return;
                            setActiveTab("companion");
                            void handleSendMessage(skill.triggerPhrase);
                          }}
                          disabled={!skill.enabled}
                          className="rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/10 px-3 py-1 text-[11px] font-semibold text-[#8DC63F] hover:bg-[#8DC63F]/20 disabled:opacity-40"
                        >
                          Run Now
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteUserSkill(user.uid, skill.id);
                            setSkills(await listUserSkills(user.uid));
                          }}
                          aria-label="Delete skill"
                          className="text-gray-400 hover:text-red-300"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => void handleAddSkill(e)}
                className="grid gap-3 rounded-2xl border border-white/10 bg-black/40 p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  required
                  value={skillName}
                  onChange={(e) => setSkillName(e.target.value)}
                  placeholder="New skill name"
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={skillTrigger}
                  onChange={(e) => setSkillTrigger(e.target.value)}
                  placeholder="Trigger phrase (e.g. morning plan)"
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={skillDesc}
                  onChange={(e) => setSkillDesc(e.target.value)}
                  placeholder="What should your character do?"
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <select
                  value={skillType}
                  onChange={(e) => setSkillType(e.target.value as SkillActionType)}
                  className="rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                >
                  <option value="prompt">AI Prompt Skill</option>
                  <option value="quick-note">Memory / Note Skill</option>
                  <option value="focus-timer">Focus Timer</option>
                  <option value="system-tip">PC Workflow Helper</option>
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-full bg-[#8DC63F] px-5 py-2.5 text-sm font-semibold text-black hover:bg-[#00A651] hover:text-white"
                >
                  Create Custom Skill
                </button>
              </form>
            </div>
          ) : null}

          {activeTab === "character" ? (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void handleSaveProfileAndOnboarding(e, true)}
                className="space-y-4 rounded-2xl border border-white/10 bg-black/40 p-5"
              >
                <div className="flex items-center gap-2 text-base font-semibold">
                  <UserIcon className="size-4 text-[#8DC63F]" />
                  <span>Character &amp; Profile</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">AI Character</span>
                    <select value={selectedCharacter} onChange={e => setSelectedCharacter(e.target.value as CharacterId)} className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white">
                      {CHARACTER_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Character gender &amp; voice</span>
                    <select value={selectedVoiceGender} onChange={e => setSelectedVoiceGender(e.target.value as VoiceGender)} className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white">
                      <option value="female">Female</option><option value="male">Male</option>
                    </select>
                  </label>
                  <p className="sm:col-span-2 text-xs text-gray-300">Choose a hologram in the panel above; save the profile to sync the character and voice gender.</p>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Display Name</span>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Push-to-Talk Hotkey</span>
                    <select
                      value={pushToTalkKey}
                      onChange={(e) => setPushToTalkKey(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    >
                      <option value="Backquote">Backquote (` below Esc)</option>
                      <option value="Ctrl+Space">Ctrl + Space</option>
                      <option value="Insert">Insert</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Custom Character Name</span>
                    <input
                      value={customCharacterName}
                      onChange={(e) => setCustomCharacterName(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Preferred Greeting</span>
                    <input
                      value={preferredGreeting}
                      onChange={(e) => setPreferredGreeting(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs sm:col-span-2">
                    <span className="text-[#C0C0C0]">Custom Character Persona</span>
                    <textarea
                      rows={2}
                      value={customCharacterPersona}
                      onChange={(e) => setCustomCharacterPersona(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-[#8DC63F] px-5 py-2 text-xs font-semibold text-black hover:bg-[#00A651] hover:text-white"
                >
                  Save Profile &amp; Character
                </button>
              </form>

            </div>
          ) : null}

          {activeTab === "settings" ? (
            <div className="space-y-6">
              <section className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-5">
                <h2 className="font-semibold">App theme &amp; color</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {THEMES.map(option => <button key={option} type="button" aria-pressed={theme === option} className="zavi-theme-choice" onClick={() => changeTheme(option)}>
                    <i style={{ background: { ocean: "#5de9f1", emerald: "#86eb9d", violet: "#c1a4ff", graphite: "#e0e7ee" }[option] }} />{option[0].toUpperCase() + option.slice(1)}
                  </button>)}
                </div>
                <p className="text-xs text-gray-300">Theme saved on this device.</p>
              </section>
              <form
                onSubmit={(e) => void handleSavePrivateSettings(e)}
                className="space-y-4 rounded-2xl border border-white/10 bg-black/40 p-5"
              >
                <div className="flex items-center gap-2 text-base font-semibold">
                  <Cpu className="size-4 text-[#00BFFF]" />
                  <span>ZAVI AI Cloud, Voice &amp; Optional API Config</span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">AI Engine Mode</span>
                    <select
                      value={aiProvider}
                      onChange={(e) => setAiProvider(e.target.value as AiProviderMode)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    >
                      <option value="faizan-cloud">ZAVI AI Cloud (Included Free)</option>
                      <option value="custom-endpoint">Custom OpenAI-Compatible Endpoint</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Speech Language</span>
                    <select
                      value={speechLanguage}
                      onChange={(e) => setSpeechLanguage(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                    >
                      <option value="en-US">English (US)</option>
                      <option value="en-GB">English (UK)</option>
                      <option value="ur-PK">Urdu (Pakistan)</option>
                      <option value="hi-IN">Hindi</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Voice Pitch ({voicePitch.toFixed(2)})</span>
                    <input
                      type="range"
                      min="0.6"
                      max="1.5"
                      step="0.05"
                      value={voicePitch}
                      onChange={(e) => setVoicePitch(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[#C0C0C0]">Voice Speed ({voiceRate.toFixed(2)})</span>
                    <input
                      type="range"
                      min="0.7"
                      max="1.5"
                      step="0.05"
                      value={voiceRate}
                      onChange={(e) => setVoiceRate(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>

                  {isDesktop ? (
                    <label className="space-y-1 text-xs sm:col-span-2">
                      <span className="text-[#C0C0C0]">
                        Faizan Cloud Server URL (used by standalone Windows Desktop App)
                      </span>
                      <input
                        value={cloudBaseOverride}
                        onChange={(e) => setCloudBaseOverride(e.target.value)}
                        placeholder="https://your-faizan-cloud-server.run.app"
                        className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                      />
                    </label>
                  ) : null}

                  {aiProvider === "custom-endpoint" ? (
                    <>
                      <label className="space-y-1 text-xs">
                        <span className="text-[#C0C0C0]">Custom Endpoint URL</span>
                        <input
                          value={customEndpointUrl}
                          onChange={(e) => setCustomEndpointUrl(e.target.value)}
                          placeholder="https://api.openai.com/v1/chat/completions"
                          className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="text-[#C0C0C0]">Model Identifier</span>
                        <input
                          value={customModelName}
                          onChange={(e) => setCustomModelName(e.target.value)}
                          placeholder="gpt-4o-mini"
                          className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                        />
                      </label>
                      <label className="space-y-1 text-xs sm:col-span-2">
                        <span className="flex items-center gap-1.5 text-[#C0C0C0]">
                          <KeyRound className="size-3.5 text-[#00BFFF]" />
                          Optional Custom Endpoint Token (session-only on your device, never saved in database)
                        </span>
                        <input
                          type="password"
                          value={customBearerKey}
                          onChange={(e) => setCustomBearerKey(e.target.value)}
                          placeholder="Enter optional external endpoint token"
                          className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                        />
                      </label>
                    </>
                  ) : null}
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-[#00BFFF] px-5 py-2 text-xs font-semibold text-black hover:brightness-110"
                >
                  Save AI &amp; Voice Settings
                </button>
              </form>
            </div>
          ) : null}

          {activeTab === "support" ? (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#8DC63F]/25 bg-black/40 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {OFFICIAL_PRODUCT_NAME} Updates &amp; Windows Installer
                    </h2>
                    <p className="text-xs text-[#C0C0C0]">
                      Current configured version: v{publicConfig.appVersion} ·{" "}
                      {publicConfig.installerAssetName}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCheckUpdates()}
                      className="rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/10 px-4 py-2 text-xs font-semibold text-[#8DC63F] hover:bg-[#8DC63F]/20"
                    >
                      Check for Updates
                    </button>
                    <button
                      type="button"
                      onClick={() => (window.location.hash = "#download")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-gray-200"
                    >
                      <Download className="size-3.5" />
                      Download Center
                    </button>
                  </div>
                </div>
                {publicConfig.announcementBanner ? (
                  <p className="rounded-xl border border-[#00BFFF]/25 bg-[#00BFFF]/10 px-3 py-2 text-xs text-[#00BFFF]">
                    {publicConfig.announcementBanner}
                  </p>
                ) : null}
                {updateCheckStatus ? (
                  <p className="text-xs text-emerald-300">{updateCheckStatus}</p>
                ) : null}
              </div>

              <form
                onSubmit={(e) => void handleSubmitTicket(e)}
                className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-5"
              >
                <h3 className="text-base font-semibold">Contact Direct Support</h3>
                <p className="text-xs text-[#C0C0C0]">
                  Reach us at {publicConfig.supportEmail} or submit a tracked ticket below.
                </p>
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <textarea
                  required
                  rows={3}
                  value={ticketMessage}
                  onChange={(e) => setTicketMessage(e.target.value)}
                  placeholder="Describe how we can help..."
                  className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#8DC63F] px-5 py-2 text-xs font-semibold text-black hover:bg-[#00A651] hover:text-white"
                >
                  Send Support Ticket
                </button>
              </form>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#C0C0C0]">
                  Your Recent Support Tickets
                </h3>
                {tickets.length === 0 ? (
                  <p className="text-xs text-gray-400">No support tickets yet.</p>
                ) : (
                  tickets.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white">{t.subject}</p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase text-[#00BFFF]">
                          <CheckCircle2 className="size-3" />
                          {t.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#C0C0C0]">{t.message}</p>
                      {t.adminReply ? (
                        <p className="mt-1 rounded-xl border border-[#8DC63F]/25 bg-[#8DC63F]/10 p-2 text-xs text-[#8DC63F]">
                          Support Reply: {t.adminReply}
                        </p>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}


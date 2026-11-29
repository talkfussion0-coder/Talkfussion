import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Phone,
  Video,
  Search,
  MoreVertical,
  Paperclip,
  Smile,
  Mic,
  MicOff,
  Send,
  Pin,
  X,
  Palette,
  Star,
  Zap,
  BarChart2,
  Clock,
  Download,
  BellOff,
  Bell,
  Ban,
  Trash2,
  Check,
  CheckCheck,
  CornerUpLeft,
  ArrowLeft,
  FileText,
  MapPin,
  Share2,
  Play,
  Pause,
  ExternalLink,
  Volume2,
  Settings,
  Edit3,
  Eye,
  EyeOff,
  Sparkles,
  PenTool,
  Undo2,
  ChevronUp,
  ChevronDown,
  ArrowDown,
  Bold,
  Italic,
  Strikethrough,
  Code,
  Type,
  Info,
  Square,
  Heart,
  Link2,
  Image as ImageIcon,
  File as FileIcon,
} from "lucide-react";
import {
  ref,
  set,
  get,
  onValue,
  remove,
  update,
  push,
  db,
  chatKey,
  formatTime,
} from "../firebase";
import { formatRichText, extractFirstUrl, extractYouTubeId } from "../utils/formatRichText";
import { ChatMessage, ContactData, UserProfile } from "../types";

interface ChatPanelProps {
  activeChatUid: string | null;
  currentUser: UserProfile;
  contactData: Record<string, ContactData>;
  nicknames: Record<string, string>;
  isGroup: boolean;
  messages: ChatMessage[];
  presenceData: Record<string, { state: string; last_changed: number }>;
  typingData: Record<string, boolean>;
  isBlocked: boolean;
  wallpapers: Record<string, string>;
  onSelectWallpaper: (wp: string) => void;
  onStartVoiceCall: () => void;
  onStartVideoCall?: () => void;
  // Modals & Menu Actions
  onOpenStarredModal: () => void;
  onOpenQuickReplies: () => void;
  onOpenCreatePoll: () => void;
  onOpenNotes: () => void;
  onOpenSchedule: () => void;
  onOpenStickers: () => void;
  onOpenDisappearing: () => void;
  onOpenContactCard: () => void;
  onOpenLiveLocation: () => void;
  onOpenChatSettings?: () => void;
  onToggleBlockUser: () => void;
  onClearChat: () => void;
  onToggleStatusMute: (uid: string) => void;
  isStatusMuted: boolean;
  onOpenInfo: (msg: ChatMessage) => void;
  onOpenImage: (url: string) => void;
  onForwardMessage: (msg: ChatMessage) => void;
  onAddContactFromCard: (id: string) => void;
  onBackMobile: () => void;
}

const EMOJIS = [
  "😀","😂","🥰","😎","😭","😡","👍","🙏","🔥","❤️",
  "💯","🎉","✨","👀","💀","🤔","🙌","😊","😍","🤣",
  "😘","😜","🤩","😇","🤗","🤫","🤭","🥳","😏","😒",
  "🙄","😬","🤐","🤥","😴","🤤","🤒","🤕","🤢","🤮",
  "🤧","😷","🤠","🤑","🤓","😈","👿","👻","👽","🤖",
  "🍕","☕","🎈","🚀","🐱","🦄","🌸","⭐","🍰","🍔"
];

const BIG_STICKERS = [
  "🔥", "❤️", "🎉", "😂", "🥳", "🚀", "💯", "🙌",
  "👑", "💎", "🦄", "🌈", "⚡", "🍕", "🏆", "🤩"
];

const SLASH_COMMANDS: { cmd: string; desc: string; expand: () => string }[] = [
  { cmd: "/shrug", desc: "Insert ¯\\_(ツ)_/¯", expand: () => "¯\\_(ツ)_/¯" },
  { cmd: "/flip", desc: "Table flip (╯°□°)╯︵ ┻━┻", expand: () => "(╯°□°)╯︵ ┻━┻" },
  { cmd: "/lenny", desc: "Insert ( ͡° ͜ʖ ͡°)", expand: () => "( ͡° ͜ʖ ͡°)" },
  { cmd: "/sparkle", desc: "Sparkle wrap ✨", expand: () => "✨ Hey everyone! ✨" },
  { cmd: "/time", desc: "Insert current time", expand: () => `🕒 ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` },
  { cmd: "/heart", desc: "Big heart ❤️", expand: () => "❤️💖❤️" },
];

const SKETCH_COLORS = ["#111827", "#ef4444", "#10b981", "#3b82f6", "#f59e0b", "#a855f7"];

function formatDateLabel(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(d, today)) return "Today";
  if (isSameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  activeChatUid,
  currentUser,
  contactData,
  nicknames,
  isGroup,
  messages,
  presenceData,
  typingData,
  isBlocked,
  wallpapers,
  onSelectWallpaper,
  onStartVoiceCall,
  onStartVideoCall,
  onOpenStarredModal,
  onOpenQuickReplies,
  onOpenCreatePoll,
  onOpenNotes,
  onOpenSchedule,
  onOpenDisappearing,
  onOpenContactCard,
  onOpenLiveLocation,
  onOpenChatSettings,
  onToggleBlockUser,
  onClearChat,
  onToggleStatusMute,
  isStatusMuted,
  onOpenInfo,
  onOpenImage,
  onForwardMessage,
  onAddContactFromCard,
  onBackMobile,
}) => {
  const [inputText, setInputText] = useState("");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiTab, setEmojiTab] = useState<"emoji" | "stickers">("emoji");
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const [showFormatBar, setShowFormatBar] = useState(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [pinnedMsg, setPinnedMsg] = useState<{ id: string; text: string } | null>(null);

  // Non-blocking toast
  const [chatToast, setChatToast] = useState<string | null>(null);
  const triggerToast = (msg: string) => {
    setChatToast(msg);
    setTimeout(() => setChatToast((prev) => (prev === msg ? null : prev)), 3000);
  };

  // Feature: View-Once & Send Effects
  const [isViewOnce, setIsViewOnce] = useState(false);
  const [sendEffect, setSendEffect] = useState<"none" | "confetti" | "hearts" | "buzz">("none");
  const [activeParticleEffect, setActiveParticleEffect] = useState<"confetti" | "hearts" | null>(null);
  const [buzzMsgId, setBuzzMsgId] = useState<string | null>(null);
  const seenEffectIdsRef = useRef<Set<string>>(new Set());

  // Feature: View-Once viewer modal
  const [viewingOnceMsg, setViewingOnceMsg] = useState<ChatMessage | null>(null);

  // Feature: Shared Media & Chat Stats Drawer
  const [showChatInfoDrawer, setShowChatInfoDrawer] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"media" | "files" | "links">("media");

  // Feature: Audio voice recording state + timer + cancel
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const cancelRecordingFlagRef = useRef(false);

  // Feature: Live Voice-to-Text Dictation
  const [isDictating, setIsDictating] = useState(false);
  const speechRecRef = useRef<any>(null);

  // Feature: Text-to-Speech Reading
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  // Silent send hold timer
  const [isHoldSilent, setIsHoldSilent] = useState(false);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Audio player speeds per message
  const [audioSpeeds, setAudioSpeeds] = useState<Record<string, number>>({});
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioElementsRef = useRef<Record<string, HTMLAudioElement>>({});

  // Context menu for message bubbles
  const [bubbleMenu, setBubbleMenu] = useState<{
    x: number;
    y: number;
    msg: ChatMessage;
  } | null>(null);

  // Quick reaction picker
  const [reactionPicker, setReactionPicker] = useState<{
    x: number;
    y: number;
    msgId: string;
  } | null>(null);

  // Feature: Scroll-to-bottom floating button + unread count
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [newMsgsWhileScrolled, setNewMsgsWhileScrolled] = useState(0);
  const prevMsgCountRef = useRef(0);

  // Feature: Touch Swipe-to-Reply state
  const [swipingId, setSwipingId] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; msg: ChatMessage } | null>(null);

  // Feature: Drawing Sketch Pad Modal
  const [isSketchOpen, setIsSketchOpen] = useState(false);
  const [sketchColor, setSketchColor] = useState("#111827");
  const [sketchWidth, setSketchWidth] = useState(4);
  const sketchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sketchDrawingRef = useRef(false);
  const sketchHistoryRef = useRef<ImageData[]>([]);

  const messagesFeedRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageRefsMap = useRef<Record<string, HTMLDivElement | null>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleCloseMenus = () => {
      setShowOptionsMenu(false);
      setShowAttachMenu(false);
      setShowEmojiPicker(false);
      setBubbleMenu(null);
      setReactionPicker(null);
    };
    window.addEventListener("click", handleCloseMenus);
    return () => window.removeEventListener("click", handleCloseMenus);
  }, []);

  // Listen to pinned message for active chat
  useEffect(() => {
    if (!activeChatUid) return;
    const pinRef = ref(db, `users/${currentUser.uid}/pinnedMessages/${activeChatUid}`);
    const unsubscribe = onValue(pinRef, (snap) => {
      setPinnedMsg(snap.val() || null);
    });
    return () => unsubscribe();
  }, [activeChatUid, currentUser.uid]);

  // Reset per-chat states when switching chats
  useEffect(() => {
    if (!activeChatUid) return;
    const savedDraft = localStorage.getItem(`chatbuzz_draft_${currentUser.uid}_${activeChatUid}`) || "";
    setInputText(savedDraft);
    setReplyingTo(null);
    setEditingMsg(null);
    setIsViewOnce(false);
    setSendEffect("none");
    setShowChatInfoDrawer(false);
    setNewMsgsWhileScrolled(0);
    setIsScrolledUp(false);
    prevMsgCountRef.current = 0;
  }, [activeChatUid, currentUser.uid]);

  // Recording timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const interval = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isRecording]);

  // Trigger particle/buzz effects on newly arriving effect messages
  const triggerVisualEffect = (effect: "confetti" | "hearts" | "buzz", msgId?: string) => {
    if (effect === "buzz") {
      setBuzzMsgId(msgId || "buzz");
      setTimeout(() => setBuzzMsgId(null), 1000);
    } else {
      setActiveParticleEffect(effect);
      setTimeout(() => setActiveParticleEffect(null), 2000);
    }
  };

  useEffect(() => {
    if (!messages.length) return;
    const latest = messages[messages.length - 1];
    if (latest.effect && !seenEffectIdsRef.current.has(latest.id)) {
      seenEffectIdsRef.current.add(latest.id);
      if (Date.now() - latest.ts < 15000) {
        triggerVisualEffect(latest.effect, latest.id);
      }
    }
  }, [messages]);

  // Scroll to bottom on new messages (unless user scrolled up)
  useEffect(() => {
    const added = messages.length - prevMsgCountRef.current;
    prevMsgCountRef.current = messages.length;

    if (!showSearchBar) {
      if (!isScrolledUp) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      } else if (added > 0) {
        setNewMsgsWhileScrolled((c) => c + added);
      }
    }
  }, [messages.length, showSearchBar, isScrolledUp]);

  // Search matches (for Prev / Next jump navigation)
  const searchMatchIds = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return messages.filter((m) => !m.deleted && m.text?.toLowerCase().includes(q)).map((m) => m.id);
  }, [messages, searchQuery]);

  useEffect(() => {
    if (searchMatchIds.length > 0) {
      const idx = searchMatchIds.length - 1;
      setActiveMatchIdx(idx);
      const targetId = searchMatchIds[idx];
      messageRefsMap.current[targetId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      setActiveMatchIdx(0);
    }
  }, [searchQuery, searchMatchIds.length]);

  const jumpToMatch = (direction: "prev" | "next") => {
    if (!searchMatchIds.length) return;
    const nextIdx =
      direction === "prev"
        ? (activeMatchIdx - 1 + searchMatchIds.length) % searchMatchIds.length
        : (activeMatchIdx + 1) % searchMatchIds.length;
    setActiveMatchIdx(nextIdx);
    const targetId = searchMatchIds[nextIdx];
    messageRefsMap.current[targetId]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // Shared Vault items for Info Drawer
  const sharedVault = useMemo(() => {
    const photos: ChatMessage[] = [];
    const files: ChatMessage[] = [];
    const links: { msg: ChatMessage; url: string }[] = [];

    messages.forEach((m) => {
      if (m.deleted) return;
      if (m.imageUrl && !m.viewOnce) photos.push(m);
      if (m.fileData) files.push(m);
      if (m.text) {
        const u = extractFirstUrl(m.text);
        if (u) links.push({ msg: m, url: u });
      }
    });
    return { photos, files, links };
  }, [messages]);

  // Initialize Sketch Canvas only when the sketch modal opens
  useEffect(() => {
    if (!isSketchOpen) return;
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    sketchHistoryRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
  }, [isSketchOpen]);

  if (!activeChatUid) {
    return (
      <main className="flex-1 hidden md:flex flex-col items-center justify-center p-8 bg-[#f0f2f5] dark:bg-[#111b21] text-center border-l border-slate-200 dark:border-[#2a3942] select-none">
        <div className="max-w-md flex flex-col items-center">
          <img
            src="/logo_talkfussion.jpg"
            alt="TalkFussion Logo"
            className="w-24 h-24 object-cover rounded-3xl shadow-xl mb-6 ring-4 ring-emerald-500/20"
          />
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
            TalkFussion for Web
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            Send and receive instant messages, share live locations, sketches, documents, voice notes, and WhatsApp-style status updates.
          </p>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-xs text-slate-700 dark:text-slate-300 font-medium">
            <span className="text-slate-400">Your Chat ID:</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              @{currentUser.id}
            </span>
          </div>
        </div>
      </main>
    );
  }

  const contact = contactData[activeChatUid] || { id: activeChatUid };
  const displayName = nicknames[activeChatUid] || contact.displayName || contact.id;
  const isOnline = !isGroup && presenceData[activeChatUid]?.state === "online";
  const isTyping = !isGroup && typingData[activeChatUid];
  const wallpaper = wallpapers[activeChatUid] || "doodle";

  const getChatKey = () =>
    isGroup ? `${activeChatUid}__${activeChatUid}` : chatKey(currentUser.uid, activeChatUid);

  // Handle typing & draft persistence
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);

    if (!editingMsg) {
      if (val) {
        localStorage.setItem(`chatbuzz_draft_${currentUser.uid}_${activeChatUid}`, val);
      } else {
        localStorage.removeItem(`chatbuzz_draft_${currentUser.uid}_${activeChatUid}`);
      }
    }

    const key = getChatKey();
    const typingRef = ref(db, `typing/${key}/${currentUser.uid}`);
    set(typingRef, true);
    setTimeout(() => set(typingRef, false), 2000);
  };

  // Apply markdown formatting to selected text or append template
  const applyFormat = (wrapLeft: string, wrapRight = wrapLeft) => {
    const el = textInputRef.current;
    if (!el) {
      setInputText((prev) => `${prev}${wrapLeft}text${wrapRight}`);
      return;
    }
    const start = el.selectionStart ?? inputText.length;
    const end = el.selectionEnd ?? inputText.length;
    const selected = inputText.slice(start, end) || "text";
    const next = inputText.slice(0, start) + wrapLeft + selected + wrapRight + inputText.slice(end);
    setInputText(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + wrapLeft.length, start + wrapLeft.length + selected.length);
    }, 10);
  };

  // Expand slash commands on send
  const expandSlashCommand = (raw: string): string => {
    const trimmed = raw.trim();
    const matched = SLASH_COMMANDS.find((c) => trimmed === c.cmd);
    if (matched) return matched.expand();
    if (trimmed.startsWith("/me ")) {
      return `_${currentUser.displayName || currentUser.id} ${trimmed.slice(4)}_`;
    }
    return trimmed;
  };

  // Send or Save Edited message
  const handleSendMessage = async (isSilent = false) => {
    const rawText = inputText.trim();
    if (!rawText) return;

    const finalText = expandSlashCommand(rawText);
    const key = getChatKey();

    // Editing existing message
    if (editingMsg) {
      setInputText("");
      const targetId = editingMsg.id;
      setEditingMsg(null);
      await update(ref(db, `chats/${key}/${targetId}`), {
        text: finalText,
        edited: true,
        editedAt: Date.now(),
      });
      triggerToast("Message updated");
      return;
    }

    setInputText("");
    localStorage.removeItem(`chatbuzz_draft_${currentUser.uid}_${activeChatUid}`);

    const msgRef = push(ref(db, `chats/${key}`));
    const payload: any = {
      senderUid: currentUser.uid,
      senderName: currentUser.displayName || currentUser.id,
      text: finalText,
      ts: Date.now(),
      read: false,
      silent: isSilent,
      readBy: { [currentUser.uid]: true },
    };

    if (isViewOnce) {
      payload.viewOnce = true;
      setIsViewOnce(false);
    }

    if (sendEffect !== "none") {
      payload.effect = sendEffect;
      seenEffectIdsRef.current.add(msgRef.key || "");
      triggerVisualEffect(sendEffect, msgRef.key || undefined);
      setSendEffect("none");
    }

    if (replyingTo) {
      payload.replyTo = {
        senderUid: replyingTo.senderUid,
        senderName: replyingTo.senderName,
        text: replyingTo.viewOnce ? "🔒 View-once message" : replyingTo.text,
        type: replyingTo.imageUrl
          ? "image"
          : replyingTo.audioUrl
          ? "audio"
          : replyingTo.fileData
          ? "file"
          : replyingTo.location
          ? "location"
          : "text",
      };
      setReplyingTo(null);
    }

    await set(msgRef, payload);

    if (!isGroup) {
      const uRef = ref(db, `unread/${activeChatUid}/${currentUser.uid}`);
      const snap = await get(uRef);
      await set(uRef, (snap.val() || 0) + 1);
    }
  };

  // Send big sticker directly
  const handleSendSticker = async (stickerChar: string) => {
    const key = getChatKey();
    const msgRef = push(ref(db, `chats/${key}`));
    await set(msgRef, {
      senderUid: currentUser.uid,
      senderName: currentUser.displayName || currentUser.id,
      text: stickerChar,
      sticker: stickerChar,
      ts: Date.now(),
      read: false,
      readBy: { [currentUser.uid]: true },
    });
    setShowEmojiPicker(false);
  };

  // Photo upload
  const handleImageSend = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 700000) {
      triggerToast("Image too large. Please select an image under 700KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const key = getChatKey();
      const msgRef = push(ref(db, `chats/${key}`));
      const payload: any = {
        senderUid: currentUser.uid,
        senderName: currentUser.displayName || currentUser.id,
        text: "📷 Photo",
        imageUrl: ev.target?.result as string,
        ts: Date.now(),
        read: false,
        readBy: { [currentUser.uid]: true },
      };
      if (isViewOnce) {
        payload.viewOnce = true;
        setIsViewOnce(false);
      }
      await set(msgRef, payload);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Document / File upload
  const handleDocumentSend = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 650000) {
      triggerToast("Document too large. Please choose a file under 650KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const key = getChatKey();
      const msgRef = push(ref(db, `chats/${key}`));
      await set(msgRef, {
        senderUid: currentUser.uid,
        senderName: currentUser.displayName || currentUser.id,
        text: `📎 ${file.name}`,
        fileData: {
          name: file.name,
          size: file.size,
          mime: file.type || "application/octet-stream",
          url: ev.target?.result as string,
        },
        ts: Date.now(),
        read: false,
        readBy: { [currentUser.uid]: true },
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Open & wipe View-Once message
  const handleOpenViewOnce = (msg: ChatMessage) => {
    if (msg.senderUid === currentUser.uid) {
      triggerToast("You sent this view-once message.");
      return;
    }
    if (msg.openedBy?.[currentUser.uid]) {
      triggerToast("This view-once message has already been opened.");
      return;
    }
    setViewingOnceMsg(msg);
  };

  const handleCloseViewOnce = async () => {
    if (!viewingOnceMsg) return;
    const msg = viewingOnceMsg;
    setViewingOnceMsg(null);
    const key = getChatKey();
    await update(ref(db, `chats/${key}/${msg.id}`), {
      [`openedBy/${currentUser.uid}`]: true,
      imageUrl: null,
    });
  };

  // Multi-user emoji reaction toggle
  const handleToggleReaction = async (msgId: string, emoji: string) => {
    const key = getChatKey();
    const targetMsg = messages.find((m) => m.id === msgId);
    const currentUserReaction = targetMsg?.reactions?.[currentUser.uid];
    const rRef = ref(db, `chats/${key}/${msgId}/reactions/${currentUser.uid}`);

    if (currentUserReaction === emoji) {
      await remove(rRef);
    } else {
      await set(rRef, emoji);
    }
  };

  // Voice recording with live timer & cancel
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      cancelRecordingFlagRef.current = false;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (cancelRecordingFlagRef.current) {
          audioChunksRef.current = [];
          return;
        }
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          const key = getChatKey();
          const msgRef = push(ref(db, `chats/${key}`));
          await set(msgRef, {
            senderUid: currentUser.uid,
            senderName: currentUser.displayName || currentUser.id,
            text: "🎤 Voice Message",
            audioUrl: base64Audio,
            ts: Date.now(),
            read: false,
            readBy: { [currentUser.uid]: true },
          });
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      triggerToast("Microphone permission denied.");
    }
  };

  const stopRecording = (discard = false) => {
    if (mediaRecorderRef.current && isRecording) {
      cancelRecordingFlagRef.current = discard;
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Voice-to-Text Dictation
  const toggleDictation = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      triggerToast("Voice dictation is not supported in this browser.");
      return;
    }

    if (isDictating && speechRecRef.current) {
      speechRecRef.current.stop();
      setIsDictating(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = true;
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      if (transcript.trim()) {
        setInputText((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      }
    };
    recognition.onerror = () => setIsDictating(false);
    recognition.onend = () => setIsDictating(false);

    speechRecRef.current = recognition;
    recognition.start();
    setIsDictating(true);
  };

  // Text-to-Speech Read Aloud
  const handleReadAloud = (msg: ChatMessage) => {
    if (!("speechSynthesis" in window)) {
      triggerToast("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingMsgId === msg.id) {
      setSpeakingMsgId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(msg.text);
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  // Drawing Sketch Pad Helpers
  const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = sketchCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startSketchStroke = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = sketchCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    sketchDrawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = sketchColor;
    ctx.lineWidth = sketchWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  const moveSketchStroke = (e: React.MouseEvent | React.TouchEvent) => {
    if (!sketchDrawingRef.current) return;
    const ctx = sketchCanvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endSketchStroke = () => {
    if (!sketchDrawingRef.current) return;
    sketchDrawingRef.current = false;
    const canvas = sketchCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      sketchHistoryRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (sketchHistoryRef.current.length > 25) sketchHistoryRef.current.shift();
    }
  };

  const undoSketch = () => {
    const canvas = sketchCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || sketchHistoryRef.current.length <= 1) return;
    sketchHistoryRef.current.pop();
    const prev = sketchHistoryRef.current[sketchHistoryRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
  };

  const clearSketch = () => {
    const canvas = sketchCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    sketchHistoryRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
  };

  const sendSketch = async () => {
    const canvas = sketchCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const key = getChatKey();
    const msgRef = push(ref(db, `chats/${key}`));
    await set(msgRef, {
      senderUid: currentUser.uid,
      senderName: currentUser.displayName || currentUser.id,
      text: "🎨 Sketch",
      imageUrl: dataUrl,
      ts: Date.now(),
      read: false,
      readBy: { [currentUser.uid]: true },
    });
    setIsSketchOpen(false);
  };

  // Silent send hold handlers
  const handleSendMouseDown = () => {
    setIsHoldSilent(false);
    holdTimerRef.current = setTimeout(() => {
      setIsHoldSilent(true);
    }, 600);
  };

  const handleSendMouseUp = () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    handleSendMessage(isHoldSilent);
    setIsHoldSilent(false);
  };

  // Export conversation as text file
  const handleExportChat = () => {
    if (!messages.length) {
      triggerToast("No messages to export.");
      return;
    }
    let content = `TalkFussion Transcript\nChat: ${displayName}\nDate: ${new Date().toLocaleString()}\n`;
    content += "========================================\n\n";

    messages.forEach((m) => {
      const time = new Date(m.ts).toLocaleString();
      const sender = m.senderUid === currentUser.uid ? "You" : m.senderName;
      const text = m.deleted ? "[deleted]" : m.text || "[Media]";
      content += `[${time}] ${sender}: ${text}\n`;
    });

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TalkFussion_${displayName}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    triggerToast("Chat transcript exported.");
  };

  // Scroll detection for Jump to Bottom button
  const handleFeedScroll = () => {
    const el = messagesFeedRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const up = distFromBottom > 160;
    setIsScrolledUp(up);
    if (!up) setNewMsgsWhileScrolled(0);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setNewMsgsWhileScrolled(0);
    setIsScrolledUp(false);
  };

  const showSlashAutocomplete = inputText.startsWith("/") && !inputText.includes(" ");
  const filteredSlashCommands = showSlashAutocomplete
    ? SLASH_COMMANDS.filter((c) => c.cmd.startsWith(inputText.toLowerCase()))
    : [];

  return (
    <main className="flex-1 flex flex-col h-full w-full min-w-0 min-h-0 bg-[#efeae2] dark:bg-[#0b141a] relative overflow-hidden select-none">
      {/* Particle Effect Overlay (Confetti / Hearts) */}
      {activeParticleEffect && (
        <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          {Array.from({ length: 24 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 text-xl sm:text-2xl animate-particle-drop"
              style={{
                left: `${(i * 4.1 + 3) % 95}%`,
                animationDelay: `${(i % 6) * 0.12}s`,
              }}
            >
              {activeParticleEffect === "hearts"
                ? ["❤️", "💖", "💕", "💘"][i % 4]
                : ["🎉", "✨", "🎊", "⭐", "🎈"][i % 5]}
            </span>
          ))}
        </div>
      )}

      {/* Non-blocking Chat Toast */}
      {chatToast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-xl border border-slate-700">
          {chatToast}
        </div>
      )}

      {/* Speaking TTS Floating Indicator */}
      {speakingMsgId && (
        <div className="absolute top-16 right-4 z-40 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-lg flex items-center gap-2">
          <Volume2 size={14} className="animate-pulse" />
          <span>Reading aloud...</span>
          <button
            onClick={() => {
              window.speechSynthesis.cancel();
              setSpeakingMsgId(null);
            }}
            className="p-0.5 rounded-full bg-black/20 hover:bg-black/40 cursor-pointer"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* 1. WhatsApp Chat Header */}
      <header className="sticky top-0 z-30 shrink-0 w-full h-[60px] px-2.5 sm:px-4 py-2 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-slate-200 dark:border-[#2a3942] flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 mr-2">
          <button
            onClick={onBackMobile}
            className="md:hidden p-2 -ml-1 text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            title="Back to chats"
            aria-label="Back to chats"
          >
            <ArrowLeft size={20} />
          </button>

          {/* Clickable Contact Header -> Opens Shared Media & Stats Drawer */}
          <button
            type="button"
            onClick={() => setShowChatInfoDrawer(!showChatInfoDrawer)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left hover:opacity-90 cursor-pointer"
            title="View chat info, shared media & links"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-300 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-800 dark:text-slate-200 text-sm shrink-0">
              {contact.avatar ? (
                <img src={contact.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                displayName.slice(0, 2).toUpperCase()
              )}
            </div>

            <div className="min-w-0 flex-1 leading-tight">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm truncate flex items-center gap-1">
                <span className="truncate">{displayName}</span>
              </h3>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isTyping ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold italic">
                    typing...
                  </span>
                ) : isOnline ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Online</span>
                ) : isGroup ? (
                  <span>Group · Tap for shared media</span>
                ) : (
                  <span>
                    {presenceData[activeChatUid]?.last_changed
                      ? "Offline · Tap for info"
                      : "Tap for media & stats"}
                  </span>
                )}
              </div>
            </div>
          </button>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-0.5 sm:gap-1 text-slate-600 dark:text-slate-300 shrink-0">
          {!isGroup && (
            <>
              {onStartVideoCall && (
                <button
                  onClick={onStartVideoCall}
                  className="p-2 sm:p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors shrink-0 flex items-center justify-center cursor-pointer"
                  title="Video Call"
                >
                  <Video size={19} />
                </button>
              )}
              <button
                onClick={onStartVoiceCall}
                className="p-2 sm:p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors shrink-0 flex items-center justify-center cursor-pointer"
                title="Voice Call"
              >
                <Phone size={19} />
              </button>
            </>
          )}

          <button
            onClick={() => {
              setShowSearchBar(!showSearchBar);
              if (showSearchBar) setSearchQuery("");
            }}
            className={`p-2 sm:p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0 flex items-center justify-center cursor-pointer ${
              showSearchBar ? "text-emerald-600 dark:text-emerald-400" : "text-slate-700 dark:text-slate-200"
            }`}
            title="Search in Chat"
          >
            <Search size={19} />
          </button>

          <button
            onClick={() => setShowChatInfoDrawer(!showChatInfoDrawer)}
            className={`hidden sm:flex p-2 sm:p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0 items-center justify-center cursor-pointer ${
              showChatInfoDrawer ? "text-emerald-600 dark:text-emerald-400" : "text-slate-700 dark:text-slate-200"
            }`}
            title="Chat Media & Info"
          >
            <Info size={19} />
          </button>

          {/* 3-dots Menu Button */}
          <div className="relative shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowOptionsMenu(!showOptionsMenu);
              }}
              className="p-2 sm:p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center cursor-pointer"
              title="More options"
            >
              <MoreVertical size={19} />
            </button>

            {showOptionsMenu && (
              <div
                className="absolute right-0 top-11 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl py-2 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 z-50 divide-y divide-slate-100 dark:divide-slate-700"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowChatInfoDrawer(true);
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Info size={14} className="text-blue-500" />
                    <span>Shared Media & Stats</span>
                  </button>

                  {onOpenChatSettings && (
                    <button
                      onClick={() => {
                        onOpenChatSettings();
                        setShowOptionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 font-bold"
                    >
                      <Settings size={14} className="text-emerald-500" />
                      <span>Chat Settings</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const next = wallpaper === "doodle" ? "nature" : wallpaper === "nature" ? "light" : "doodle";
                      onSelectWallpaper(next);
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Palette size={14} className="text-emerald-500" />
                    <span>Change Wallpaper</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenStarredModal();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Star size={14} className="text-yellow-400" />
                    <span>Starred Messages</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenQuickReplies();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Zap size={14} className="text-emerald-500" />
                    <span>Quick Replies</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenNotes();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <FileText size={14} className="text-amber-500" />
                    <span>Chat Notes</span>
                  </button>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      onOpenSchedule();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Clock size={14} className="text-blue-500" />
                    <span>Schedule Message</span>
                  </button>

                  <button
                    onClick={() => {
                      onOpenDisappearing();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Clock size={14} className="text-emerald-500" />
                    <span>Disappearing Messages</span>
                  </button>

                  <button
                    onClick={() => {
                      handleExportChat();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                  >
                    <Download size={14} className="text-slate-500" />
                    <span>Export Chat</span>
                  </button>

                  {!isGroup && (
                    <button
                      onClick={() => {
                        onToggleStatusMute(activeChatUid);
                        setShowOptionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5"
                    >
                      {isStatusMuted ? <Bell size={14} /> : <BellOff size={14} />}
                      <span>{isStatusMuted ? "Unmute Status" : "Mute Status"}</span>
                    </button>
                  )}
                </div>

                <div className="py-1">
                  {!isGroup && (
                    <button
                      onClick={() => {
                        onToggleBlockUser();
                        setShowOptionsMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 flex items-center gap-2.5"
                    >
                      <Ban size={14} />
                      <span>{isBlocked ? "Unblock User" : "Block User"}</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      onClearChat();
                      setShowOptionsMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 flex items-center gap-2.5"
                  >
                    <Trash2 size={14} />
                    <span>Clear Chat</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. Pinned Message Banner */}
      {pinnedMsg && (
        <div
          onClick={() => messageRefsMap.current[pinnedMsg.id]?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900/40 flex items-center justify-between z-10 cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs truncate">
            <Pin size={13} className="text-emerald-600 rotate-45 shrink-0" />
            <span className="font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
              Pinned:
            </span>
            <span className="text-slate-700 dark:text-slate-300 truncate">{pinnedMsg.text}</span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              remove(ref(db, `users/${currentUser.uid}/pinnedMessages/${activeChatUid}`));
              setPinnedMsg(null);
            }}
            className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
            title="Unpin"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 3. Upgraded In-Chat Search Bar with Match Counter & Prev/Next */}
      {showSearchBar && (
        <div className="px-3 sm:px-4 py-2 bg-white dark:bg-[#202c33] border-b border-slate-200 dark:border-[#2a3942] flex items-center gap-2 z-10">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search and jump between matches..."
            className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 outline-none"
            autoFocus
          />
          {searchQuery.trim() && (
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              <span className="font-mono">
                {searchMatchIds.length > 0 ? `${activeMatchIdx + 1}/${searchMatchIds.length}` : "0/0"}
              </span>
              <button
                onClick={() => jumpToMatch("prev")}
                disabled={!searchMatchIds.length}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="Previous match"
              >
                <ChevronUp size={15} />
              </button>
              <button
                onClick={() => jumpToMatch("next")}
                disabled={!searchMatchIds.length}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="Next match"
              >
                <ChevronDown size={15} />
              </button>
            </div>
          )}
          <button
            onClick={() => {
              setShowSearchBar(false);
              setSearchQuery("");
            }}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Main Content Body + Optional Shared Vault Drawer */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* 4. Messages Feed Area */}
        <div
          ref={messagesFeedRef}
          onScroll={handleFeedScroll}
          className={`flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 md:px-10 py-4 space-y-2.5 relative ${
            wallpaper === "nature"
              ? "bg-whatsapp-nature"
              : wallpaper === "doodle"
              ? "bg-whatsapp-doodle"
              : "bg-[#efeae2] dark:bg-[#0b141a]"
          }`}
        >
          {messages.length > 0 ? (
            messages.map((m, idx) => {
              const isMe = m.senderUid === currentUser.uid;
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const showDateDivider =
                !prevMsg ||
                new Date(prevMsg.ts).toDateString() !== new Date(m.ts).toDateString();

              const isFocusedMatch =
                searchMatchIds.length > 0 && searchMatchIds[activeMatchIdx] === m.id;

              // Aggregate reactions (new reactions map + legacy single reaction)
              const reactionCounts: Record<string, number> = {};
              let myReaction: string | undefined;
              if (m.reactions) {
                Object.entries(m.reactions).forEach(([uid, em]) => {
                  reactionCounts[em] = (reactionCounts[em] || 0) + 1;
                  if (uid === currentUser.uid) myReaction = em;
                });
              } else if (m.reaction) {
                reactionCounts[m.reaction] = 1;
              }
              const reactionEntries = Object.entries(reactionCounts);

              const firstUrl = !m.deleted && !m.viewOnce && m.text ? extractFirstUrl(m.text) : null;
              const ytId = firstUrl ? extractYouTubeId(firstUrl) : null;
              const isOpenedViewOnce = Boolean(m.viewOnce && m.openedBy?.[currentUser.uid]);

              return (
                <React.Fragment key={m.id}>
                  {/* Smart Date Separator */}
                  {showDateDivider && (
                    <div className="flex justify-center my-2 sticky top-1 z-10 pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-white/90 dark:bg-[#182229]/90 text-[11px] font-semibold text-slate-600 dark:text-slate-300 shadow-sm border border-slate-200/70 dark:border-slate-700/70">
                        {formatDateLabel(m.ts)}
                      </span>
                    </div>
                  )}

                  <div
                    ref={(el) => {
                      messageRefsMap.current[m.id] = el;
                    }}
                    onTouchStart={(e) => {
                      if (m.deleted) return;
                      touchStartRef.current = {
                        x: e.touches[0].clientX,
                        y: e.touches[0].clientY,
                        msg: m,
                      };
                    }}
                    onTouchMove={(e) => {
                      if (!touchStartRef.current) return;
                      const dx = e.touches[0].clientX - touchStartRef.current.x;
                      const dy = Math.abs(e.touches[0].clientY - touchStartRef.current.y);
                      if (dx > 12 && dy < 30) {
                        setSwipingId(m.id);
                        setSwipeOffset(Math.min(dx, 64));
                      }
                    }}
                    onTouchEnd={() => {
                      if (swipingId === m.id && swipeOffset >= 45) {
                        setReplyingTo(m);
                        textInputRef.current?.focus();
                      }
                      touchStartRef.current = null;
                      setSwipingId(null);
                      setSwipeOffset(0);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setReactionPicker({ x: e.clientX, y: e.clientY, msgId: m.id });
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setBubbleMenu({ x: e.clientX, y: e.clientY, msg: m });
                    }}
                    style={
                      swipingId === m.id && swipeOffset > 0
                        ? { transform: `translateX(${swipeOffset}px)` }
                        : undefined
                    }
                    className={`flex flex-col group transition-transform duration-150 ${
                      isMe ? "items-end" : "items-start"
                    } ${reactionEntries.length > 0 ? "mb-3" : ""}`}
                  >
                    <div className={`flex items-center gap-1.5 max-w-full ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                      {/* Message Bubble Container */}
                      <div
                        className={`relative max-w-[85vw] sm:max-w-[75%] md:max-w-[65%] rounded-2xl px-3.5 py-2 text-xs md:text-sm shadow-sm transition-all ${
                          m.sticker
                            ? "bg-transparent shadow-none px-1 py-0"
                            : isMe
                            ? "bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-900 dark:text-slate-100 rounded-tr-none"
                            : "bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 rounded-tl-none"
                        } ${isFocusedMatch ? "ring-2 ring-amber-400" : ""} ${
                          buzzMsgId === m.id ? "animate-buzz-shake" : ""
                        }`}
                      >
                        {/* Forwarded Tag */}
                        {m.forwarded && (
                          <div className="text-[10px] italic text-slate-500 dark:text-slate-400 flex items-center gap-1 mb-1">
                            <Share2 size={10} />
                            <span>Forwarded</span>
                          </div>
                        )}

                        {/* Quoted Message / Reply Preview */}
                        {m.replyTo && (
                          <div className="mb-1.5 p-2 rounded-lg bg-black/5 dark:bg-white/5 border-l-4 border-emerald-500 text-[11px] leading-tight">
                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                              {m.replyTo.senderUid === currentUser.uid ? "You" : m.replyTo.senderName}
                            </div>
                            <div className="truncate text-slate-600 dark:text-slate-300">
                              {m.replyTo.text}
                            </div>
                          </div>
                        )}

                        {/* Status Reply Quote */}
                        {m.statusReply && (
                          <div className="mb-1.5 p-2 rounded-lg bg-black/5 dark:bg-white/5 border-l-4 border-emerald-500 flex items-center gap-2 text-[11px]">
                            {m.statusReply.statusImage && (
                              <img
                                src={m.statusReply.statusImage}
                                alt=""
                                className="w-9 h-9 rounded object-cover shrink-0"
                              />
                            )}
                            <div className="truncate">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[10px]">
                                Status reply to {m.statusReply.authorName}
                              </span>
                              <span className="truncate text-slate-600 dark:text-slate-300">
                                {m.statusReply.statusText || "(Photo status)"}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Group Sender Name */}
                        {isGroup && !isMe && (
                          <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-0.5">
                            {m.senderName}
                          </div>
                        )}

                        {/* Content */}
                        {m.deleted ? (
                          <span className="italic text-slate-400 flex items-center gap-1">
                            🚫 This message was deleted
                          </span>
                        ) : m.viewOnce ? (
                          <button
                            type="button"
                            onClick={() => handleOpenViewOnce(m)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                              isOpenedViewOnce
                                ? "bg-black/5 dark:bg-white/5 border-slate-300/50 dark:border-slate-700 text-slate-400 italic"
                                : "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full border-2 border-current flex items-center justify-center text-[10px] font-bold">
                              1
                            </span>
                            <span>
                              {m.senderUid === currentUser.uid
                                ? m.imageUrl
                                  ? "Sent view-once photo"
                                  : "Sent view-once message"
                                : isOpenedViewOnce
                                ? "Opened"
                                : m.imageUrl
                                ? "Tap to view photo once"
                                : "Tap to view secret message"}
                            </span>
                          </button>
                        ) : m.sticker ? (
                          <div className="text-5xl sm:text-6xl leading-none py-1 select-none">
                            {m.sticker}
                          </div>
                        ) : m.imageUrl ? (
                          <div className="space-y-1">
                            <img
                              src={m.imageUrl}
                              alt=""
                              onClick={() => onOpenImage(m.imageUrl!)}
                              className="rounded-lg max-h-60 max-w-full object-cover cursor-pointer hover:opacity-95"
                            />
                            {m.text && m.text !== "📷 Photo" && m.text !== "🎨 Sketch" && (
                              <div>{formatRichText(m.text, searchQuery)}</div>
                            )}
                          </div>
                        ) : m.fileData ? (
                          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 min-w-[200px]">
                            <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                              <FileIcon size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-xs truncate">{m.fileData.name}</div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {formatBytes(m.fileData.size)}
                              </div>
                            </div>
                            <a
                              href={m.fileData.url}
                              download={m.fileData.name}
                              onClick={(e) => e.stopPropagation()}
                              className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                              title="Download file"
                            >
                              <Download size={14} />
                            </a>
                          </div>
                        ) : m.audioUrl ? (
                          <div className="flex items-center gap-3 py-1 min-w-[200px]">
                            <button
                              onClick={() => {
                                const audio = audioElementsRef.current[m.id];
                                if (audio) {
                                  if (playingAudioId === m.id) {
                                    audio.pause();
                                    setPlayingAudioId(null);
                                  } else {
                                    audio.play();
                                    setPlayingAudioId(m.id);
                                  }
                                }
                              }}
                              className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm cursor-pointer"
                            >
                              {playingAudioId === m.id ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                            </button>
                            <audio
                              ref={(el) => {
                                if (el) audioElementsRef.current[m.id] = el;
                              }}
                              src={m.audioUrl}
                              onEnded={() => setPlayingAudioId(null)}
                              className="hidden"
                            />
                            <div className="flex-1">
                              <div className="h-1.5 bg-black/20 dark:bg-white/20 rounded-full overflow-hidden">
                                <div className={`h-full bg-emerald-500 ${playingAudioId === m.id ? "w-full animate-pulse" : "w-1/2"}`} />
                              </div>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                                Voice message
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                const current = audioSpeeds[m.id] || 1;
                                const next = current === 1 ? 1.5 : current === 1.5 ? 2 : 1;
                                setAudioSpeeds({ ...audioSpeeds, [m.id]: next });
                                if (audioElementsRef.current[m.id]) {
                                  audioElementsRef.current[m.id].playbackRate = next;
                                }
                              }}
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-black/10 dark:bg-white/10 cursor-pointer"
                            >
                              {audioSpeeds[m.id] || 1}x
                            </button>
                          </div>
                        ) : m.poll ? (
                          <div className="p-1 space-y-2 min-w-[220px]">
                            <div className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                              <BarChart2 size={15} className="text-emerald-500" />
                              {m.poll.question}
                            </div>
                            <div className="space-y-1.5">
                              {m.poll.options.map((opt, oIdx) => {
                                const votes = m.poll?.votes || {};
                                const totalVotes = Object.keys(votes).length;
                                const optVotes = Object.values(votes).filter((v) => v === oIdx).length;
                                const pct = totalVotes > 0 ? Math.round((optVotes / totalVotes) * 100) : 0;
                                const hasVoted = votes[currentUser.uid] === oIdx;

                                return (
                                  <button
                                    key={oIdx}
                                    onClick={async () => {
                                      const key = getChatKey();
                                      await update(ref(db, `chats/${key}/${m.id}/poll/votes`), {
                                        [currentUser.uid]: oIdx,
                                      });
                                    }}
                                    className={`w-full p-2 rounded-xl text-left text-xs transition-all border cursor-pointer ${
                                      hasVoted
                                        ? "border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 font-semibold"
                                        : "border-slate-200 dark:border-slate-700 bg-black/5 dark:bg-white/5 hover:border-emerald-400"
                                    }`}
                                  >
                                    <div className="flex justify-between mb-1">
                                      <span>{opt}</span>
                                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                        {pct}%
                                      </span>
                                    </div>
                                    <div className="w-full h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-emerald-500 transition-all duration-300"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                            <div className="text-[10px] text-slate-400 text-right">
                              {Object.keys(m.poll.votes || {}).length} vote(s)
                            </div>
                          </div>
                        ) : m.contactCard ? (
                          <div className="p-2 space-y-2 bg-white/40 dark:bg-black/20 rounded-xl min-w-[200px]">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                                {m.contactCard.avatar ? (
                                  <img src={m.contactCard.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                                ) : (
                                  m.contactCard.id.slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="leading-tight">
                                <div className="font-bold text-sm">@{m.contactCard.id}</div>
                                <div className="text-[11px] text-slate-500">{m.contactCard.bio || "TalkFussion user"}</div>
                              </div>
                            </div>
                            <button
                              onClick={() => onAddContactFromCard(m.contactCard!.id)}
                              className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs transition-colors cursor-pointer"
                            >
                              Add to Contacts
                            </button>
                          </div>
                        ) : m.liveLocation ? (
                          <div className="p-2 space-y-1.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/30 min-w-[220px]">
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              <MapPin size={15} className="animate-pulse" />
                              <span>Live Location</span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              {m.liveLocation.active ? "Sharing current GPS coordinates" : "Live sharing ended"}
                            </p>
                            <a
                              href={`https://www.google.com/maps?q=${m.liveLocation.lat},${m.liveLocation.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 underline"
                            >
                              Open in Google Maps <ExternalLink size={11} />
                            </a>
                          </div>
                        ) : m.location ? (
                          <div className="p-2 space-y-1.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-500/30">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              <MapPin size={14} /> Location
                            </div>
                            <a
                              href={`https://www.google.com/maps?q=${m.location.lat},${m.location.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 underline"
                            >
                              View on Google Maps <ExternalLink size={11} />
                            </a>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="whitespace-pre-wrap break-words leading-relaxed">
                              {formatRichText(m.text, searchQuery)}
                            </div>

                            {/* Automatic Link / YouTube Preview Card */}
                            {firstUrl && (
                              <a
                                href={firstUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="block rounded-xl overflow-hidden bg-black/5 dark:bg-black/25 border border-black/10 dark:border-white/10 hover:opacity-90 transition-opacity"
                              >
                                {ytId && (
                                  <img
                                    src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                                    alt="YouTube preview"
                                    className="w-full h-32 object-cover"
                                  />
                                )}
                                <div className="px-2.5 py-1.5 flex items-center gap-2 text-[11px]">
                                  <Link2 size={13} className="text-blue-500 shrink-0" />
                                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                                    {(() => {
                                      try {
                                        return new URL(firstUrl).hostname;
                                      } catch {
                                        return firstUrl;
                                      }
                                    })()}
                                  </span>
                                  <ExternalLink size={11} className="ml-auto shrink-0 text-slate-400" />
                                </div>
                              </a>
                            )}
                          </div>
                        )}

                        {/* Replay Effect Pill */}
                        {m.effect && !m.deleted && (
                          <button
                            type="button"
                            onClick={() => triggerVisualEffect(m.effect!, m.id)}
                            className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10 text-[10px] font-semibold cursor-pointer hover:opacity-80"
                            title="Replay effect"
                          >
                            <Sparkles size={10} />
                            <span className="capitalize">{m.effect}</span>
                          </button>
                        )}

                        {/* Multi-User Reaction Pills */}
                        {reactionEntries.length > 0 && (
                          <div
                            className={`absolute -bottom-3 ${
                              isMe ? "right-2" : "left-2"
                            } flex items-center gap-1 z-10`}
                          >
                            {reactionEntries.map(([em, count]) => (
                              <button
                                key={em}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleReaction(m.id, em);
                                }}
                                className={`px-1.5 py-0.5 rounded-full border shadow-sm text-[11px] flex items-center gap-0.5 cursor-pointer ${
                                  myReaction === em
                                    ? "bg-emerald-100 dark:bg-emerald-900 border-emerald-500 text-emerald-900 dark:text-emerald-100"
                                    : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                <span>{em}</span>
                                {count > 1 && <span className="font-bold text-[10px]">{count}</span>}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Bottom Metadata: Edited + Time + Double Ticks */}
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-slate-500 dark:text-slate-400 select-none">
                          {m.silent && (
                            <span title="Sent silently" className="mr-0.5 inline-flex">
                              <BellOff size={10} />
                            </span>
                          )}
                          {m.edited && <span className="italic mr-0.5">edited</span>}
                          <span>{formatTime(m.ts)}</span>
                          {isMe && !m.deleted && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenInfo(m);
                              }}
                              className="hover:opacity-80 cursor-pointer"
                              title="Message info"
                            >
                              {!isGroup && currentUser.readReceipts === false ? (
                                m.read || m.delivered ? (
                                  <CheckCheck size={14} className="text-slate-400" />
                                ) : (
                                  <Check size={14} className="text-slate-400" />
                                )
                              ) : m.read ? (
                                <CheckCheck size={14} className="text-[#53bdeb]" />
                              ) : m.delivered ? (
                                <CheckCheck size={14} className="text-slate-400" />
                              ) : (
                                <Check size={14} className="text-slate-400" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick Action Buttons (Hover on Desktop, Accessible on Tap) */}
                      {!m.deleted && (
                        <div className="flex items-center gap-0.5 opacity-60 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setReactionPicker({
                                x: Math.min(Math.max(rect.left, 90), window.innerWidth - 150),
                                y: Math.max(rect.top, 60),
                                msgId: m.id,
                              });
                            }}
                            className="p-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 shadow-sm cursor-pointer"
                            title="React"
                          >
                            <Smile size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setBubbleMenu({
                                x: Math.min(rect.left, window.innerWidth - 180),
                                y: Math.min(rect.bottom + 4, window.innerHeight - 280),
                                msg: m,
                              });
                            }}
                            className="p-1.5 rounded-full bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 shadow-sm cursor-pointer"
                            title="Message actions"
                          >
                            <MoreVertical size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          ) : (
            <div className="py-20 text-center text-slate-400 text-xs">
              No messages yet. Say hello! 👋
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Floating Jump to Bottom Button */}
        {isScrolledUp && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute bottom-4 right-4 z-20 w-10 h-10 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-xl flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            title="Jump to latest message"
          >
            <ArrowDown size={18} />
            {newMsgsWhileScrolled > 0 && (
              <span className="absolute -top-2 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center">
                {newMsgsWhileScrolled}
              </span>
            )}
          </button>
        )}

        {/* Shared Media, Links & Chat Stats Drawer */}
        {showChatInfoDrawer && (
          <aside className="absolute md:relative inset-y-0 right-0 w-full sm:w-80 bg-white dark:bg-[#111b21] border-l border-slate-200 dark:border-[#2a3942] z-30 flex flex-col shadow-2xl">
            <div className="p-3.5 border-b border-slate-200 dark:border-[#2a3942] flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Chat Info & Vault
              </div>
              <button
                onClick={() => setShowChatInfoDrawer(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 dark:border-[#2a3942] flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-emerald-600 text-white flex items-center justify-center text-xl font-bold mb-2">
                {contact.avatar ? (
                  <img src={contact.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  displayName.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-slate-100">{displayName}</div>
              {contact.bio && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{contact.bio}</div>
              )}

              <div className="grid grid-cols-3 gap-2 w-full mt-4 text-center">
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#202c33]">
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{messages.length}</div>
                  <div className="text-[10px] text-slate-500">Messages</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#202c33]">
                  <div className="text-sm font-bold text-blue-500">{sharedVault.photos.length}</div>
                  <div className="text-[10px] text-slate-500">Photos</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#202c33]">
                  <div className="text-sm font-bold text-amber-500">{sharedVault.links.length}</div>
                  <div className="text-[10px] text-slate-500">Links</div>
                </div>
              </div>
            </div>

            <div className="flex border-b border-slate-200 dark:border-[#2a3942] text-xs font-semibold">
              {(["media", "files", "links"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setDrawerTab(t)}
                  className={`flex-1 py-2.5 capitalize cursor-pointer ${
                    drawerTab === t
                      ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
                      : "text-slate-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {drawerTab === "media" && (
                sharedVault.photos.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">No shared photos yet.</div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {sharedVault.photos.map((p) => (
                      <img
                        key={p.id}
                        src={p.imageUrl}
                        alt=""
                        onClick={() => onOpenImage(p.imageUrl!)}
                        className="w-full h-20 object-cover rounded-lg cursor-pointer hover:opacity-90"
                      />
                    ))}
                  </div>
                )
              )}

              {drawerTab === "files" && (
                sharedVault.files.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">No shared documents yet.</div>
                ) : (
                  <div className="space-y-2">
                    {sharedVault.files.map((f) => (
                      <a
                        key={f.id}
                        href={f.fileData!.url}
                        download={f.fileData!.name}
                        className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-100 dark:bg-[#202c33] hover:opacity-90 text-xs"
                      >
                        <FileIcon size={16} className="text-blue-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold truncate text-slate-800 dark:text-slate-100">{f.fileData!.name}</div>
                          <div className="text-[10px] text-slate-500">{formatBytes(f.fileData!.size)}</div>
                        </div>
                        <Download size={14} className="text-emerald-500 shrink-0" />
                      </a>
                    ))}
                  </div>
                )
              )}

              {drawerTab === "links" && (
                sharedVault.links.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">No shared links yet.</div>
                ) : (
                  <div className="space-y-2">
                    {sharedVault.links.map(({ msg, url }) => (
                      <a
                        key={msg.id}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-2.5 rounded-xl bg-slate-100 dark:bg-[#202c33] hover:opacity-90 text-xs"
                      >
                        <div className="text-blue-600 dark:text-blue-400 font-medium truncate">{url}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{formatTime(msg.ts)}</div>
                      </a>
                    ))}
                  </div>
                )
              )}
            </div>
          </aside>
        )}
      </div>

      {/* 5. Replying To or Editing Snippet Preview */}
      {(replyingTo || editingMsg) && (
        <div className="px-4 py-2 bg-slate-100 dark:bg-[#202c33] border-t border-slate-200 dark:border-[#2a3942] flex items-center justify-between text-xs z-10">
          <div className="border-l-4 border-emerald-500 pl-2.5 truncate">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 block text-[11px]">
              {editingMsg
                ? "Editing message"
                : `Replying to ${replyingTo!.senderUid === currentUser.uid ? "yourself" : replyingTo!.senderName}`}
            </span>
            <span className="text-slate-600 dark:text-slate-300 truncate block">
              {editingMsg ? editingMsg.text : replyingTo!.text}
            </span>
          </div>
          <button
            onClick={() => {
              setReplyingTo(null);
              if (editingMsg) {
                setEditingMsg(null);
                setInputText("");
              }
            }}
            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Slash Command Autocomplete Bar */}
      {filteredSlashCommands.length > 0 && (
        <div className="px-3 py-1.5 bg-white dark:bg-[#1a242b] border-t border-slate-200 dark:border-[#2a3942] flex items-center gap-1.5 overflow-x-auto z-20">
          {filteredSlashCommands.map((c) => (
            <button
              key={c.cmd}
              type="button"
              onClick={() => {
                setInputText(c.expand());
                textInputRef.current?.focus();
              }}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{c.cmd}</span>
              <span className="text-slate-500 dark:text-slate-400 text-[11px]">{c.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Rich Formatting Toolbar */}
      {showFormatBar && (
        <div className="px-3 py-1.5 bg-slate-100 dark:bg-[#1a242b] border-t border-slate-200 dark:border-[#2a3942] flex items-center gap-1.5 overflow-x-auto z-20">
          <button
            type="button"
            onClick={() => applyFormat("*")}
            className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Bold (*text*)"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("_")}
            className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Italic (_text_)"
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("~")}
            className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Strikethrough (~text~)"
          >
            <Strikethrough size={14} />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("`")}
            className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            title="Inline Code (`text`)"
          >
            <Code size={14} />
          </button>
          <button
            type="button"
            onClick={() => applyFormat("||")}
            className="px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            title="Spoiler Blur (||secret||)"
          >
            <EyeOff size={13} />
            <span>Spoiler</span>
          </button>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1 shrink-0" />

          {/* Effect Selector */}
          <button
            type="button"
            onClick={() =>
              setSendEffect((prev) =>
                prev === "none" ? "confetti" : prev === "confetti" ? "hearts" : prev === "hearts" ? "buzz" : "none"
              )
            }
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
              sendEffect !== "none"
                ? "bg-purple-600 text-white"
                : "hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            }`}
            title="Attach visual effect to next message"
          >
            <Sparkles size={13} />
            <span>{sendEffect === "none" ? "Effect" : sendEffect}</span>
          </button>

          {/* Voice-to-Text Dictation */}
          <button
            type="button"
            onClick={toggleDictation}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
              isDictating
                ? "bg-red-600 text-white animate-pulse"
                : "hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            }`}
            title="Voice-to-Text Dictation"
          >
            <Mic size={13} />
            <span>{isDictating ? "Listening..." : "Dictate"}</span>
          </button>
        </div>
      )}

      {/* 6. Blocked Notice */}
      {isBlocked && (
        <div className="p-2.5 bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-300 text-xs text-center font-medium border-t border-red-200 dark:border-red-900/50">
          You have blocked this contact. You can unblock them from the top right menu.
        </div>
      )}

      {/* 7. Bottom Input Bar (Live Voice Recorder OR Standard Composer) */}
      {isRecording ? (
        <div className="shrink-0 p-2.5 sm:p-3 bg-[#f0f2f5] dark:bg-[#202c33] border-t border-slate-200 dark:border-[#2a3942] flex items-center justify-between gap-3 z-20">
          <button
            type="button"
            onClick={() => stopRecording(true)}
            className="p-2.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 hover:bg-red-200 cursor-pointer"
            title="Discard voice note"
          >
            <Trash2 size={18} />
          </button>

          <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-full bg-white dark:bg-[#2a3942]">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
            <span className="font-mono text-xs font-bold text-red-500">
              {formatDuration(recordingSeconds)}
            </span>
            <div className="flex-1 flex items-center gap-1 h-4 overflow-hidden">
              {Array.from({ length: 18 }).map((_, i) => (
                <span
                  key={i}
                  className="flex-1 bg-emerald-500/70 rounded-full animate-pulse"
                  style={{
                    height: `${30 + ((i * 23) % 70)}%`,
                    animationDelay: `${(i % 5) * 0.12}s`,
                  }}
                />
              ))}
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Recording...</span>
          </div>

          <button
            type="button"
            onClick={() => stopRecording(false)}
            className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-md cursor-pointer"
            title="Send voice note"
          >
            <Send size={16} />
          </button>
        </div>
      ) : (
        <div className="shrink-0 p-2 sm:p-2.5 md:p-3 bg-[#f0f2f5] dark:bg-[#202c33] border-t border-slate-200 dark:border-[#2a3942] flex items-center gap-1 sm:gap-2 z-20">
          {/* Emoji & Stickers Button */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowEmojiPicker(!showEmojiPicker);
              }}
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Emoji & Stickers"
            >
              <Smile size={20} />
            </button>

            {showEmojiPicker && (
              <div
                className="absolute bottom-12 left-0 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 z-50 overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex border-b border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <button
                    onClick={() => setEmojiTab("emoji")}
                    className={`flex-1 py-2 cursor-pointer ${
                      emojiTab === "emoji"
                        ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
                        : "text-slate-500"
                    }`}
                  >
                    Emojis
                  </button>
                  <button
                    onClick={() => setEmojiTab("stickers")}
                    className={`flex-1 py-2 cursor-pointer ${
                      emojiTab === "stickers"
                        ? "text-emerald-600 dark:text-emerald-400 border-b-2 border-emerald-500"
                        : "text-slate-500"
                    }`}
                  >
                    Big Stickers
                  </button>
                </div>

                {emojiTab === "emoji" ? (
                  <div className="p-3 grid grid-cols-6 gap-2 max-h-48 overflow-y-auto">
                    {EMOJIS.map((em) => (
                      <button
                        key={em}
                        onClick={() => {
                          setInputText((prev) => prev + em);
                          setShowEmojiPicker(false);
                        }}
                        className="text-xl p-1 hover:scale-125 transition-transform cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                    {BIG_STICKERS.map((st) => (
                      <button
                        key={st}
                        onClick={() => handleSendSticker(st)}
                        className="text-3xl p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 hover:scale-110 transition-all cursor-pointer"
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Attachment Button */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowAttachMenu(!showAttachMenu);
              }}
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title="Attach"
            >
              <Paperclip size={20} />
            </button>

            {showAttachMenu && (
              <div
                className="absolute bottom-12 left-0 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl py-2 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 z-50 space-y-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    fileInputRef.current?.click();
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center">
                    <ImageIcon size={13} />
                  </div>
                  <span>Photo</span>
                </button>

                <button
                  onClick={() => {
                    docInputRef.current?.click();
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                    <FileText size={13} />
                  </div>
                  <span>Document / File</span>
                </button>

                <button
                  onClick={() => {
                    setIsSketchOpen(true);
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center">
                    <PenTool size={13} />
                  </div>
                  <span>Draw Sketch</span>
                </button>

                <button
                  onClick={() => {
                    onOpenLiveLocation();
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center">
                    <MapPin size={13} />
                  </div>
                  <span>Live Location</span>
                </button>

                <button
                  onClick={() => {
                    onOpenContactCard();
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                    <Share2 size={13} />
                  </div>
                  <span>Contact Card</span>
                </button>

                <button
                  onClick={() => {
                    onOpenCreatePoll();
                    setShowAttachMenu(false);
                  }}
                  className="w-full px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center">
                    <BarChart2 size={13} />
                  </div>
                  <span>Create Poll</span>
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSend}
              className="hidden"
            />
            <input
              ref={docInputRef}
              type="file"
              onChange={handleDocumentSend}
              className="hidden"
            />
          </div>

          {/* Formatting Bar Toggle */}
          <button
            type="button"
            onClick={() => setShowFormatBar(!showFormatBar)}
            className={`hidden sm:flex p-2 rounded-full transition-colors cursor-pointer ${
              showFormatBar
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
            title="Formatting, Effects & Dictation"
          >
            <Type size={18} />
          </button>

          {/* View-Once Toggle */}
          {!editingMsg && (
            <button
              type="button"
              onClick={() => setIsViewOnce(!isViewOnce)}
              className={`w-7 h-7 rounded-full border-2 text-[11px] font-bold flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                isViewOnce
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-slate-400 text-slate-500 dark:text-slate-400 hover:border-emerald-500"
              }`}
              title={isViewOnce ? "View-Once Enabled" : "Send as View-Once"}
            >
              1
            </button>
          )}

          {/* Message Input */}
          <input
            ref={textInputRef}
            type="text"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(false);
              }
            }}
            placeholder={
              editingMsg
                ? "Edit your message..."
                : isViewOnce
                ? "Type view-once secret message..."
                : "Type a message or / for commands..."
            }
            className="flex-1 min-w-0 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-white dark:bg-[#2a3942] text-slate-900 dark:text-slate-100 placeholder-slate-400 text-xs md:text-sm outline-none border border-transparent focus:border-emerald-500 transition-colors"
          />

          {/* Microphone Recording Button */}
          <button
            onClick={() => startRecording()}
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            title="Record Voice Note"
          >
            <Mic size={20} />
          </button>

          {/* Send Button (Click to send, hold for silent send) */}
          <button
            type="button"
            onMouseDown={handleSendMouseDown}
            onMouseUp={handleSendMouseUp}
            onTouchStart={handleSendMouseDown}
            onTouchEnd={handleSendMouseUp}
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-md shrink-0 cursor-pointer ${
              isHoldSilent
                ? "bg-slate-700 shadow-slate-700/30"
                : editingMsg
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-emerald-600 hover:bg-emerald-700 active:scale-95 shadow-emerald-600/30"
            }`}
            title="Click to send · Hold for silent send"
          >
            {editingMsg ? <Check size={17} /> : <Send size={16} />}
          </button>
        </div>
      )}

      {/* Bubble Context Menu */}
      {bubbleMenu && (
        <div
          className="fixed z-50 bg-white dark:bg-slate-800 rounded-xl shadow-2xl py-1 min-w-[175px] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
          style={{
            top: Math.min(bubbleMenu.y, window.innerHeight - 310),
            left: Math.min(bubbleMenu.x, window.innerWidth - 190),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setReplyingTo(bubbleMenu.msg);
              setBubbleMenu(null);
              textInputRef.current?.focus();
            }}
            className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 cursor-pointer"
          >
            <CornerUpLeft size={13} /> Reply
          </button>

          {bubbleMenu.msg.senderUid === currentUser.uid &&
            !bubbleMenu.msg.deleted &&
            !bubbleMenu.msg.imageUrl &&
            !bubbleMenu.msg.audioUrl &&
            !bubbleMenu.msg.fileData &&
            !bubbleMenu.msg.sticker && (
              <button
                onClick={() => {
                  setEditingMsg(bubbleMenu.msg);
                  setInputText(bubbleMenu.msg.text || "");
                  setReplyingTo(null);
                  setBubbleMenu(null);
                  setTimeout(() => textInputRef.current?.focus(), 20);
                }}
                className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 text-blue-500 cursor-pointer"
              >
                <Edit3 size={13} /> Edit Message
              </button>
            )}

          {bubbleMenu.msg.text && !bubbleMenu.msg.deleted && !bubbleMenu.msg.viewOnce && (
            <button
              onClick={() => {
                handleReadAloud(bubbleMenu.msg);
                setBubbleMenu(null);
              }}
              className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 cursor-pointer"
            >
              {speakingMsgId === bubbleMenu.msg.id ? <Square size={13} /> : <Volume2 size={13} />}
              {speakingMsgId === bubbleMenu.msg.id ? "Stop Reading" : "Read Aloud"}
            </button>
          )}

          <button
            onClick={() => {
              onForwardMessage(bubbleMenu.msg);
              setBubbleMenu(null);
            }}
            className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 cursor-pointer"
          >
            <Share2 size={13} /> Forward
          </button>

          <button
            onClick={() => {
              navigator.clipboard.writeText(bubbleMenu.msg.text || "");
              triggerToast("Copied to clipboard");
              setBubbleMenu(null);
            }}
            className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 cursor-pointer"
          >
            <Check size={13} /> Copy Text
          </button>

          <button
            onClick={async () => {
              const starRef = ref(db, `users/${currentUser.uid}/starred/${bubbleMenu.msg.id}`);
              const snap = await get(starRef);
              if (snap.exists()) {
                await remove(starRef);
                triggerToast("Removed from Starred");
              } else {
                await set(starRef, {
                  text: bubbleMenu.msg.text || "Media Message",
                  senderName: bubbleMenu.msg.senderName,
                  chatId: displayName,
                  chatUid: activeChatUid,
                  ts: bubbleMenu.msg.ts,
                });
                triggerToast("Message starred");
              }
              setBubbleMenu(null);
            }}
            className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 text-yellow-500 cursor-pointer"
          >
            <Star size={13} /> Star / Unstar
          </button>

          <button
            onClick={async () => {
              await set(ref(db, `users/${currentUser.uid}/pinnedMessages/${activeChatUid}`), {
                id: bubbleMenu.msg.id,
                text: bubbleMenu.msg.text || "Media message",
              });
              setBubbleMenu(null);
            }}
            className="w-full px-3.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2 text-emerald-500 cursor-pointer"
          >
            <Pin size={13} /> Pin Message
          </button>

          <div className="h-px bg-slate-100 dark:bg-slate-700 my-1" />

          {bubbleMenu.msg.senderUid === currentUser.uid && Date.now() - bubbleMenu.msg.ts < 2 * 60 * 1000 && (
            <button
              onClick={async () => {
                const key = getChatKey();
                await update(ref(db, `chats/${key}/${bubbleMenu.msg.id}`), {
                  deleted: true,
                  text: "",
                });
                setBubbleMenu(null);
              }}
              className="w-full px-3.5 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 text-left flex items-center gap-2 cursor-pointer"
            >
              <Trash2 size={13} /> Delete for Everyone
            </button>
          )}

          <button
            onClick={async () => {
              const key = getChatKey();
              await remove(ref(db, `chats/${key}/${bubbleMenu.msg.id}`));
              setBubbleMenu(null);
            }}
            className="w-full px-3.5 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 text-left flex items-center gap-2 cursor-pointer"
          >
            <Trash2 size={13} /> Delete for Me
          </button>
        </div>
      )}

      {/* Reaction Picker Pill */}
      {reactionPicker && (
        <div
          className="fixed z-50 bg-white dark:bg-slate-800 rounded-full shadow-2xl px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 flex items-center gap-2"
          style={{
            top: Math.max(reactionPicker.y - 45, 12),
            left: Math.min(Math.max(reactionPicker.x - 90, 12), window.innerWidth - 230),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {["❤️", "👍", "😂", "😮", "😢", "🔥"].map((em) => (
            <button
              key={em}
              onClick={() => {
                handleToggleReaction(reactionPicker.msgId, em);
                setReactionPicker(null);
              }}
              className="text-lg hover:scale-125 transition-transform cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* View-Once Secret Viewer Modal */}
      {viewingOnceMsg && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-5 text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Eye size={16} />
                <span>View-Once Message · Disappears after closing</span>
              </div>
              <button
                onClick={handleCloseViewOnce}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {viewingOnceMsg.imageUrl ? (
              <img
                src={viewingOnceMsg.imageUrl}
                alt="View once"
                className="w-full max-h-[60vh] object-contain rounded-2xl bg-black"
              />
            ) : (
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-sm leading-relaxed whitespace-pre-wrap break-words text-center">
                {viewingOnceMsg.text}
              </div>
            )}

            <button
              onClick={handleCloseViewOnce}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              Close & Burn Message
            </button>
          </div>
        </div>
      )}

      {/* Drawing Sketch Pad Modal */}
      {isSketchOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#111b21] border border-slate-200 dark:border-[#2a3942] rounded-3xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <PenTool size={16} className="text-pink-500" />
                <span>Draw & Send Sketch</span>
              </h3>
              <button
                onClick={() => setIsSketchOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white touch-none">
              <canvas
                ref={sketchCanvasRef}
                width={420}
                height={300}
                onMouseDown={startSketchStroke}
                onMouseMove={moveSketchStroke}
                onMouseUp={endSketchStroke}
                onMouseLeave={endSketchStroke}
                onTouchStart={startSketchStroke}
                onTouchMove={moveSketchStroke}
                onTouchEnd={endSketchStroke}
                className="w-full h-60 cursor-crosshair block"
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                {SKETCH_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSketchColor(c)}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      sketchColor === c ? "border-emerald-500 scale-110" : "border-slate-300"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {[2, 4, 8].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setSketchWidth(w)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      sketchWidth === w
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {w}px
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={undoSketch}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Undo2 size={14} /> Undo
              </button>
              <button
                type="button"
                onClick={clearSketch}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-red-500 text-xs font-semibold cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={sendSketch}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send size={14} /> Send Sketch
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

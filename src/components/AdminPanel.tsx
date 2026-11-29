import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  X,
  MessageSquare,
  Users,
  Phone,
  Radio,
  Trash2,
  Download,
  Send,
  Search,
  RefreshCw,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle,
  Eye,
  EyeOff,
  UserX,
  UserCheck,
  ArrowRightLeft,
  Volume2,
  Image as ImageIcon,
  Sliders,
  Database,
  LogOut,
  AlertOctagon,
  ArrowLeft,
  KeyRound,
  Copy,
  Check,
  BarChart3,
  Layers,
  Mail,
  Power,
  Video,
  Bell,
  Edit3,
  UserMinus,
  Activity,
} from "lucide-react";
import {
  auth,
  sendPasswordResetEmail,
  ref,
  get,
  set,
  push,
  onValue,
  remove,
  update,
  db,
  chatKey,
  formatTime,
} from "../firebase";
import { ChatMessage, UserProfile } from "../types";

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
}

type AdminTab =
  | "overview"
  | "chats"
  | "users"
  | "groups"
  | "search"
  | "media"
  | "statuses"
  | "calls"
  | "broadcast"
  | "database";

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  // Real Administrator Authentication
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem("tf_admin_auth") === "true";
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Global loaded data
  const [usersMap, setUsersMap] = useState<Record<string, any>>({});
  const [idsMap, setIdsMap] = useState<Record<string, any>>({});
  const [chatsMap, setChatsMap] = useState<Record<string, Record<string, ChatMessage>>>({});
  const [groupsMap, setGroupsMap] = useState<Record<string, any>>({});
  const [statusesMap, setStatusesMap] = useState<Record<string, Record<string, any>>>({});
  const [callsMap, setCallsMap] = useState<Record<string, any>>({});
  const [presenceMap, setPresenceMap] = useState<Record<string, any>>({});
  const [announcementsMap, setAnnouncementsMap] = useState<Record<string, any>>({});
  const [systemConfig, setSystemConfig] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);

  // In-app toast & confirm modal (mobile & iframe safe)
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "info") => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  // Chat Inspection State
  const [selectedChatKey, setSelectedChatKey] = useState<string | null>(null);
  const [chatSearchQuery, setChatSearchQuery] = useState("");
  const [pickerUserA, setPickerUserA] = useState("");
  const [pickerUserB, setPickerUserB] = useState("");
  const [adminNoticeText, setAdminNoticeText] = useState("");
  const [isSendingNotice, setIsSendingNotice] = useState(false);

  // User Management State
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState<"all" | "online" | "banned">("all");
  const [selectedUserForAction, setSelectedUserForAction] = useState<any | null>(null);
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [banReason, setBanReason] = useState("Violation of community terms");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");

  // Account Security & Password Recovery Modal State
  const [securityModalUser, setSecurityModalUser] = useState<any | null>(null);
  const [revealPasswordInfo, setRevealPasswordInfo] = useState(false);
  const [sendingResetForUid, setSendingResetForUid] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Direct Warning Modal State
  const [directWarnUser, setDirectWarnUser] = useState<any | null>(null);
  const [directWarnText, setDirectWarnText] = useState("");
  const [isSendingDirectWarn, setIsSendingDirectWarn] = useState(false);

  // Group Management State
  const [groupSearchQuery, setGroupSearchQuery] = useState("");

  // Global Message Audit Search
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");

  // Broadcast & Maintenance State
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState("");
  const [maintenanceModeActive, setMaintenanceModeActive] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("System under maintenance. We will be back shortly.");

  // Load all platform data
  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [uSnap, iSnap, cSnap, gSnap, sSnap, callSnap, pSnap, aSnap, sysSnap] = await Promise.all([
        get(ref(db, "users")),
        get(ref(db, "ids")),
        get(ref(db, "chats")),
        get(ref(db, "groups")),
        get(ref(db, "statuses")),
        get(ref(db, "calls")),
        get(ref(db, "status")),
        get(ref(db, "announcements")),
        get(ref(db, "system")),
      ]);

      setUsersMap(uSnap.val() || {});
      setIdsMap(iSnap.val() || {});
      setChatsMap(cSnap.val() || {});
      setGroupsMap(gSnap.val() || {});
      setStatusesMap(sSnap.val() || {});
      setCallsMap(callSnap.val() || {});
      setPresenceMap(pSnap.val() || {});
      setAnnouncementsMap(aSnap.val() || {});

      const sys = sysSnap.val() || {};
      setSystemConfig(sys);
      setMaintenanceModeActive(sys?.maintenance?.active || false);
      if (sys?.maintenance?.message) setMaintenanceMessage(sys.maintenance.message);
    } catch (err: any) {
      console.error("Admin data load error:", err);
      showToast("Failed to refresh database snapshot.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      loadAllData();

      const unsubUsers = onValue(ref(db, "users"), (snap) => setUsersMap(snap.val() || {}));
      const unsubChats = onValue(ref(db, "chats"), (snap) => setChatsMap(snap.val() || {}));
      const unsubGroups = onValue(ref(db, "groups"), (snap) => setGroupsMap(snap.val() || {}));
      const unsubStatuses = onValue(ref(db, "statuses"), (snap) => setStatusesMap(snap.val() || {}));
      const unsubCalls = onValue(ref(db, "calls"), (snap) => setCallsMap(snap.val() || {}));
      const unsubPresence = onValue(ref(db, "status"), (snap) => setPresenceMap(snap.val() || {}));
      const unsubAnnouncements = onValue(ref(db, "announcements"), (snap) => setAnnouncementsMap(snap.val() || {}));
      const unsubSystem = onValue(ref(db, "system"), (snap) => {
        const sys = snap.val() || {};
        setSystemConfig(sys);
        setMaintenanceModeActive(sys?.maintenance?.active || false);
      });

      return () => {
        unsubUsers();
        unsubChats();
        unsubGroups();
        unsubStatuses();
        unsubCalls();
        unsubPresence();
        unsubAnnouncements();
        unsubSystem();
      };
    }
  }, [isOpen, isAuthenticated]);

  // Real Admin Login Handler
  const handleRealLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsSubmittingAuth(true);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    setTimeout(() => {
      if (cleanUser === "admin" && cleanPass === "Rock@Cracked@633") {
        setIsAuthenticated(true);
        sessionStorage.setItem("tf_admin_auth", "true");
        sessionStorage.setItem("tf_admin_user", "admin");
        setUsername("");
        setPassword("");
        setAuthError("");
        loadAllData();
      } else {
        setAuthError("Invalid administrator credentials. Access denied.");
      }
      setIsSubmittingAuth(false);
    }, 250);
  };

  // Secure Logout
  const handleAdminLogout = () => {
    sessionStorage.removeItem("tf_admin_auth");
    sessionStorage.removeItem("tf_admin_user");
    setIsAuthenticated(false);
    setSelectedChatKey(null);
  };

  // Copy text helper
  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField((prev) => (prev === label ? null : prev)), 1800);
    } catch {
      showToast("Could not copy to clipboard.", "error");
    }
  };

  // Resolve user info from UID or Chat ID or Group ID
  const resolveUser = (identifier: string) => {
    if (!identifier) return { name: "Unknown", id: "UNKNOWN", avatar: null, email: "", uid: "", bio: "", isBanned: false, banReason: "" };
    if (identifier.startsWith("GROUP_") && groupsMap[identifier]) {
      const g = groupsMap[identifier];
      return {
        name: g.name || identifier,
        id: identifier,
        avatar: null,
        email: "",
        uid: identifier,
        bio: `${Object.keys(g.members || {}).length} members`,
        isBanned: false,
        banReason: "",
      };
    }
    if (usersMap[identifier]) {
      const u = usersMap[identifier];
      return {
        name: u.displayName || u.id || "User",
        id: u.id || identifier,
        avatar: u.avatar || null,
        email: u.email || "",
        uid: identifier,
        bio: u.bio || "",
        isBanned: u.isBanned || false,
        banReason: u.banReason || "",
      };
    }
    for (const [uid, u] of Object.entries(usersMap) as [string, any][]) {
      if (u?.id === identifier) {
        return {
          name: u.displayName || u.id || "User",
          id: u.id,
          avatar: u.avatar || null,
          email: u.email || "",
          uid,
          bio: u.bio || "",
          isBanned: u.isBanned || false,
          banReason: u.banReason || "",
        };
      }
    }
    return { name: identifier, id: identifier, avatar: null, email: "", uid: identifier, bio: "", isBanned: false, banReason: "" };
  };

  // Parse chat threads into structured objects
  const parsedThreads = useMemo(() => {
    return Object.entries(chatsMap)
      .map(([key, msgsObj]) => {
        const parts = key.split("__");
        const p1 = resolveUser(parts[0]);
        const p2 = resolveUser(parts[1] || parts[0]);
        const isGroup = key.startsWith("GROUP_");

        const msgs = Object.entries(msgsObj || {})
          .filter(([_, m]) => m && m.text !== undefined)
          .map(([id, m]) => ({ ...m, id: m.id || id }))
          .sort((a, b) => (a.ts || 0) - (b.ts || 0));

        const lastMsg = msgs[msgs.length - 1];

        return {
          key,
          p1,
          p2,
          isGroup,
          messageCount: msgs.length,
          lastMessageText: lastMsg?.text || (lastMsg?.imageUrl ? "📷 Photo" : "No messages"),
          lastMessageTime: lastMsg?.ts || 0,
          messages: msgs,
        };
      })
      .sort((a, b) => b.lastMessageTime - a.lastMessageTime);
  }, [chatsMap, usersMap, groupsMap]);

  // Filtered threads based on search
  const filteredThreads = useMemo(() => {
    if (!chatSearchQuery.trim()) return parsedThreads;
    const q = chatSearchQuery.toLowerCase();
    return parsedThreads.filter((t) => {
      return (
        t.p1.name.toLowerCase().includes(q) ||
        t.p1.id.toLowerCase().includes(q) ||
        t.p2.name.toLowerCase().includes(q) ||
        t.p2.id.toLowerCase().includes(q) ||
        t.key.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text?.toLowerCase().includes(q))
      );
    });
  }, [parsedThreads, chatSearchQuery]);

  // Currently selected thread object
  const activeThread = useMemo(() => {
    if (!selectedChatKey) return null;
    return parsedThreads.find((t) => t.key === selectedChatKey) || null;
  }, [selectedChatKey, parsedThreads]);

  // Two-User Matchmaker Inspector
  const handleInspectMatch = () => {
    if (!pickerUserA || !pickerUserB) return;
    if (pickerUserA === pickerUserB) {
      showToast("Select two different users to inspect their conversation.", "error");
      return;
    }

    const standardKey = chatKey(pickerUserA, pickerUserB);
    if (chatsMap[standardKey]) {
      setSelectedChatKey(standardKey);
      return;
    }

    const userA = usersMap[pickerUserA];
    const userB = usersMap[pickerUserB];
    if (userA?.id && userB?.id) {
      const idKey = [userA.id, userB.id].sort().join("__");
      if (chatsMap[idKey]) {
        setSelectedChatKey(idKey);
        return;
      }
    }

    setSelectedChatKey(standardKey);
  };

  // Delete single message from a chat
  const handleDeleteMessage = (msgId: string) => {
    if (!selectedChatKey) return;
    setConfirmDialog({
      title: "Delete Message",
      message: "Permanently delete this message from the chat? Both participants will no longer see it.",
      confirmLabel: "Delete Message",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `chats/${selectedChatKey}/${msgId}`));
        showToast("Message deleted.", "success");
      },
    });
  };

  // Clear entire conversation
  const handleClearEntireChat = () => {
    if (!selectedChatKey) return;
    setConfirmDialog({
      title: "Clear Entire Conversation",
      message: "Are you sure you want to completely erase this entire conversation between the participants?",
      confirmLabel: "Erase Conversation",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `chats/${selectedChatKey}`));
        showToast("Conversation cleared successfully.", "success");
      },
    });
  };

  // Inject Admin Notice into conversation
  const handleSendAdminNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatKey || !adminNoticeText.trim()) return;

    setIsSendingNotice(true);
    try {
      const msgRef = push(ref(db, `chats/${selectedChatKey}`));
      await set(msgRef, {
        senderUid: currentUser?.uid || "ADMIN_OFFICIAL",
        senderName: "TalkFussion Admin",
        text: `🛡️ [ADMIN NOTICE]: ${adminNoticeText.trim()}`,
        ts: Date.now(),
        read: false,
        isAdminIntervention: true,
      });
      setAdminNoticeText("");
      showToast("Admin notice injected into chat.", "success");
    } catch (err: any) {
      showToast("Failed to inject notice: " + err.message, "error");
    } finally {
      setIsSendingNotice(false);
    }
  };

  // Export transcript
  const handleExportTranscript = () => {
    if (!activeThread) return;
    let content = `TalkFussion Admin Inspection Transcript\n`;
    content += `Channel: ${activeThread.p1.name} (@${activeThread.p1.id}) <--> ${activeThread.p2.name} (@${activeThread.p2.id})\n`;
    content += `Key: ${activeThread.key}\n`;
    content += `Export Date: ${new Date().toLocaleString()}\n`;
    content += `Total Messages: ${activeThread.messages.length}\n`;
    content += `====================================================\n\n`;

    activeThread.messages.forEach((m) => {
      content += `[${new Date(m.ts).toLocaleString()}] ${m.senderName}: ${m.text || "[Media attachment]"}\n`;
    });

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TalkFussion_Inspection_${activeThread.p1.id}_${activeThread.p2.id}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Transcript exported.", "success");
  };

  // Global Message Search across ALL conversation threads
  const globalSearchResults = useMemo(() => {
    if (!globalSearchTerm.trim() || globalSearchTerm.length < 2) return [];
    const q = globalSearchTerm.toLowerCase();
    const matches: any[] = [];

    parsedThreads.forEach((thread) => {
      thread.messages.forEach((m) => {
        if (m.text && m.text.toLowerCase().includes(q)) {
          matches.push({
            threadKey: thread.key,
            thread,
            message: m,
          });
        }
      });
    });

    return matches.sort((a, b) => (b.message.ts || 0) - (a.message.ts || 0));
  }, [parsedThreads, globalSearchTerm]);

  // Platform Media Vault
  const allMediaVault = useMemo(() => {
    const media: any[] = [];
    parsedThreads.forEach((thread) => {
      thread.messages.forEach((m) => {
        if (m.imageUrl || m.audioUrl) {
          media.push({
            threadKey: thread.key,
            thread,
            message: m,
            type: m.imageUrl ? "image" : "audio",
            url: m.imageUrl || m.audioUrl,
            ts: m.ts,
            sender: m.senderName,
          });
        }
      });
    });
    return media.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }, [parsedThreads]);

  // Per-user message count map
  const userMessageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    parsedThreads.forEach((thread) => {
      thread.messages.forEach((m) => {
        if (m.senderUid) {
          counts[m.senderUid] = (counts[m.senderUid] || 0) + 1;
        }
      });
    });
    return counts;
  }, [parsedThreads]);

  // Overview analytics breakdown
  const analyticsData = useMemo(() => {
    let textCount = 0;
    let imageCount = 0;
    let audioCount = 0;
    let richCount = 0;

    parsedThreads.forEach((t) => {
      t.messages.forEach((m) => {
        if (m.imageUrl) imageCount++;
        else if (m.audioUrl) audioCount++;
        else if (m.poll || m.location || m.liveLocation || m.contactCard) richCount++;
        else textCount++;
      });
    });

    const topUsers = Object.entries(usersMap)
      .map(([uid, u]) => ({
        uid,
        name: u?.displayName || u?.id || "User",
        id: u?.id || uid,
        avatar: u?.avatar || null,
        msgCount: userMessageCounts[uid] || 0,
        contactCount: Object.keys(u?.contacts || {}).length,
        isBanned: Boolean(u?.isBanned),
      }))
      .sort((a, b) => b.msgCount - a.msgCount)
      .slice(0, 5);

    const recentUsers = Object.entries(usersMap)
      .map(([uid, u]) => ({
        uid,
        name: u?.displayName || u?.id || "User",
        id: u?.id || uid,
        email: u?.email || "",
        createdAt: u?.createdAt || 0,
      }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, 5);

    return {
      textCount,
      imageCount,
      audioCount,
      richCount,
      topUsers,
      recentUsers,
      bannedCount: Object.values(usersMap).filter((u: any) => u?.isBanned).length,
    };
  }, [parsedThreads, usersMap, userMessageCounts]);

  // Ban / Unban User with Reason
  const handleOpenBanModal = (u: any) => {
    setSelectedUserForAction(u);
    setBanReason(u.banReason || "Violation of community standards");
    setBanModalOpen(true);
  };

  const handleConfirmBanToggle = async () => {
    if (!selectedUserForAction) return;
    const nextBanned = !selectedUserForAction.isBanned;

    await update(ref(db, `users/${selectedUserForAction.uid}`), {
      isBanned: nextBanned,
      banReason: nextBanned ? banReason.trim() : null,
      bannedAt: nextBanned ? Date.now() : null,
    });

    setBanModalOpen(false);
    setSelectedUserForAction(null);
    showToast(
      nextBanned ? `Suspended @${selectedUserForAction.id}.` : `Unbanned @${selectedUserForAction.id}.`,
      "success"
    );
  };

  // Edit User Profile in DB
  const handleOpenEditUser = (u: any) => {
    setSelectedUserForAction(u);
    setEditDisplayName(u.displayName || u.id);
    setEditBio(u.bio || "");
    setEditModalOpen(true);
  };

  const handleSaveUserEdit = async () => {
    if (!selectedUserForAction) return;
    await update(ref(db, `users/${selectedUserForAction.uid}`), {
      displayName: editDisplayName.trim() || selectedUserForAction.id,
      bio: editBio.trim(),
    });
    setEditModalOpen(false);
    setSelectedUserForAction(null);
    showToast("User profile updated.", "success");
  };

  // Send Password Reset Email for a user
  const handleSendPasswordReset = async (u: any) => {
    if (!u?.email) {
      showToast("This account has no registered email address.", "error");
      return;
    }
    setSendingResetForUid(u.uid);
    try {
      await sendPasswordResetEmail(auth, u.email);
      showToast(`Password reset email sent to ${u.email}.`, "success");
    } catch (err: any) {
      showToast(err?.message?.replace("Firebase: ", "") || "Failed to send reset email.", "error");
    } finally {
      setSendingResetForUid(null);
    }
  };

  // Force sign out user session
  const handleForceLogoutUser = async (u: any) => {
    await update(ref(db, `users/${u.uid}`), {
      forceLogoutAt: Date.now(),
    });
    await set(ref(db, `status/${u.uid}`), { state: "offline", last_changed: Date.now() });
    showToast(`Forced session sign-out for @${u.id}.`, "success");
  };

  // Send direct admin warning message to a user
  const handleSendDirectWarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directWarnUser || !directWarnText.trim()) return;
    setIsSendingDirectWarn(true);
    try {
      const senderUid = currentUser?.uid || "ADMIN_OFFICIAL";
      const k = chatKey(senderUid, directWarnUser.uid);
      const msgRef = push(ref(db, `chats/${k}`));
      await set(msgRef, {
        senderUid,
        senderName: "TalkFussion Admin",
        text: `⚠️ [OFFICIAL WARNING]: ${directWarnText.trim()}`,
        ts: Date.now(),
        read: false,
        isAdminIntervention: true,
      });
      // Ensure user has contact entry if sent by logged-in admin
      if (currentUser?.uid && currentUser.uid !== directWarnUser.uid) {
        await set(ref(db, `users/${directWarnUser.uid}/contacts/${currentUser.uid}`), true);
      }
      showToast(`Warning delivered to @${directWarnUser.id}.`, "success");
      setDirectWarnUser(null);
      setDirectWarnText("");
    } catch (err: any) {
      showToast("Failed to deliver warning: " + err.message, "error");
    } finally {
      setIsSendingDirectWarn(false);
    }
  };

  // Delete User Account
  const handleDeleteUserAccount = (uid: string, id: string) => {
    setConfirmDialog({
      title: "Delete User Account",
      message: `Permanently delete user @${id}? This removes their database record and frees their Chat ID.`,
      confirmLabel: "Delete Account",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `users/${uid}`));
        if (id) await remove(ref(db, `ids/${id}`));
        showToast(`User @${id} has been removed.`, "success");
      },
    });
  };

  // Groups list
  const parsedGroups = useMemo(() => {
    const list = Object.entries(groupsMap).map(([id, g]: [string, any]) => {
      const membersObj = g?.members || {};
      const memberUids = Object.keys(membersObj);
      const threadKey = `${id}__${id}`;
      const msgCount = Object.keys(chatsMap[threadKey] || {}).length;
      return {
        id,
        name: g?.name || id,
        createdBy: g?.createdBy || "",
        createdAt: g?.createdAt || 0,
        memberUids,
        msgCount,
        threadKey,
      };
    });
    const q = groupSearchQuery.trim().toLowerCase();
    const filtered = q
      ? list.filter((g) => g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q))
      : list;
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  }, [groupsMap, chatsMap, groupSearchQuery]);

  // Remove member from group
  const handleRemoveGroupMember = (groupId: string, memberUid: string, memberId: string) => {
    setConfirmDialog({
      title: "Remove Group Member",
      message: `Remove @${memberId} from this group?`,
      confirmLabel: "Remove Member",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `groups/${groupId}/members/${memberUid}`));
        await remove(ref(db, `users/${memberUid}/contacts/${groupId}`));
        showToast(`Removed @${memberId} from group.`, "success");
      },
    });
  };

  // Delete group
  const handleDeleteGroup = (groupId: string, groupName: string, memberUids: string[]) => {
    setConfirmDialog({
      title: "Delete Group",
      message: `Permanently delete group "${groupName}" and its chat history?`,
      confirmLabel: "Delete Group",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `groups/${groupId}`));
        await remove(ref(db, `chats/${groupId}__${groupId}`));
        for (const mUid of memberUids) {
          await remove(ref(db, `users/${mUid}/contacts/${groupId}`)).catch(() => {});
        }
        showToast(`Group "${groupName}" deleted.`, "success");
      },
    });
  };

  // Toggle Maintenance Mode
  const handleToggleMaintenance = async () => {
    const nextState = !maintenanceModeActive;
    await update(ref(db, "system/maintenance"), {
      active: nextState,
      message: maintenanceMessage.trim(),
      updatedAt: Date.now(),
    });
    setMaintenanceModeActive(nextState);
    showToast(nextState ? "Maintenance banner enabled." : "Maintenance banner disabled.", "success");
  };

  // Download Complete Database Backup Snapshot (JSON)
  const handleExportFullDatabaseJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      platform: "TalkFussion SuperAdmin Backup",
      users: usersMap,
      ids: idsMap,
      groups: groupsMap,
      chats: chatsMap,
      statuses: statusesMap,
      calls: callsMap,
      announcements: announcementsMap,
      system: systemConfig,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TalkFussion_DB_Backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Database JSON snapshot downloaded.", "success");
  };

  // Purge expired (>24h) statuses
  const handlePurgeExpiredStatuses = () => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    let expiredCount = 0;
    Object.values(statusesMap).forEach((stories: any) => {
      Object.values(stories || {}).forEach((st: any) => {
        if (st?.ts && st.ts < cutoff) expiredCount++;
      });
    });

    if (expiredCount === 0) {
      showToast("No expired status stories found.", "info");
      return;
    }

    setConfirmDialog({
      title: "Purge Expired Statuses",
      message: `Remove ${expiredCount} status stories older than 24 hours?`,
      confirmLabel: "Purge Expired",
      danger: true,
      onConfirm: async () => {
        for (const [uid, stories] of Object.entries(statusesMap)) {
          for (const [sid, st] of Object.entries(stories || {}) as [string, any][]) {
            if (st?.ts && st.ts < cutoff) {
              await remove(ref(db, `statuses/${uid}/${sid}`));
            }
          }
        }
        showToast(`Purged ${expiredCount} expired statuses.`, "success");
      },
    });
  };

  // Delete violating status story
  const handleDeleteStatus = (userUid: string, statusId: string) => {
    setConfirmDialog({
      title: "Remove Status Story",
      message: "Delete this status story permanently from the platform?",
      confirmLabel: "Remove Story",
      danger: true,
      onConfirm: async () => {
        await remove(ref(db, `statuses/${userUid}/${statusId}`));
        showToast("Status story removed.", "success");
      },
    });
  };

  // Terminate active call
  const handleTerminateCall = (callId: string) => {
    setConfirmDialog({
      title: "Terminate Call",
      message: "Forcefully end this call immediately?",
      confirmLabel: "Force End",
      danger: true,
      onConfirm: async () => {
        await update(ref(db, `calls/${callId}`), { status: "ended" });
        setTimeout(() => remove(ref(db, `calls/${callId}`)), 1000);
        showToast("Call terminated.", "success");
      },
    });
  };

  // Global Broadcast
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;

    setIsSendingBroadcast(true);
    setBroadcastSuccess("");

    try {
      const annRef = push(ref(db, "announcements"));
      await set(annRef, {
        title: broadcastTitle.trim() || "Administrative Notice",
        message: broadcastMessage.trim(),
        sender: "TalkFussion SuperAdmin",
        timestamp: Date.now(),
      });

      const uids = Object.keys(usersMap);
      for (const u of uids.slice(0, 50)) {
        if (currentUser && u !== currentUser.uid) {
          const k = chatKey(currentUser.uid, u);
          push(ref(db, `chats/${k}`), {
            senderUid: currentUser.uid,
            senderName: "ADMIN BROADCAST",
            text: `📢 ${broadcastTitle.trim() ? `[${broadcastTitle.trim()}]: ` : ""}${broadcastMessage.trim()}`,
            ts: Date.now(),
            read: false,
            isAdminIntervention: true,
          }).catch(() => {});
        }
      }

      setBroadcastSuccess("Official broadcast dispatched to all registered users!");
      setBroadcastTitle("");
      setBroadcastMessage("");
      showToast("Broadcast sent.", "success");
    } catch (err: any) {
      showToast("Failed to send broadcast: " + err.message, "error");
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  // Announcement history list
  const announcementHistory = useMemo(() => {
    return Object.entries(announcementsMap)
      .map(([id, a]: [string, any]) => ({ id, ...a }))
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [announcementsMap]);

  // Filtered users list
  const filteredUsers = useMemo(() => {
    let list = Object.entries(usersMap).map(([uid, u]) => ({ uid, ...u }));
    if (userFilter === "online") {
      list = list.filter((u) => presenceMap[u.uid]?.state === "online");
    } else if (userFilter === "banned") {
      list = list.filter((u) => Boolean(u.isBanned));
    }
    if (!userSearchQuery.trim()) return list;
    const q = userSearchQuery.toLowerCase();
    return list.filter((u) => {
      return (
        u.displayName?.toLowerCase().includes(q) ||
        u.id?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.bio?.toLowerCase().includes(q) ||
        u.uid?.toLowerCase().includes(q)
      );
    });
  }, [usersMap, userSearchQuery, userFilter, presenceMap]);

  // Flattened status stories list
  const allStatusesList = useMemo(() => {
    const list: any[] = [];
    Object.entries(statusesMap).forEach(([uid, userStories]) => {
      if (!userStories) return;
      const u = resolveUser(uid);
      Object.entries(userStories).forEach(([sid, story]: [string, any]) => {
        if (story && story.ts) {
          list.push({
            statusId: sid,
            authorUid: uid,
            author: u,
            ...story,
          });
        }
      });
    });
    return list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  }, [statusesMap, usersMap]);

  // Active voice/video calls list
  const activeCallsList = useMemo(() => {
    return Object.entries(callsMap)
      .map(([id, c]: [string, any]) => {
        const rawStatus = typeof c?.status === "string" ? c.status : c?.status?.status;
        return {
          id,
          caller: resolveUser(c.callerUid),
          receiver: resolveUser(c.receiverUid),
          status: rawStatus || "unknown",
          isVideo: Boolean(c.isVideo),
          timestamp: c.timestamp || 0,
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [callsMap, usersMap]);

  // Metrics
  const totalUsersCount = Object.keys(usersMap).length;
  const totalChatChannels = Object.keys(chatsMap).length;
  const totalGroupsCount = Object.keys(groupsMap).length;
  const totalMessagesCount = useMemo(() => {
    let count = 0;
    Object.values(chatsMap).forEach((mObj) => {
      count += Object.keys(mObj || {}).length;
    });
    return count;
  }, [chatsMap]);
  const onlineUsersCount = useMemo(() => {
    return Object.values(presenceMap).filter((p: any) => p && p.state === "online").length;
  }, [presenceMap]);

  const navItems: { id: AdminTab; label: string; shortLabel: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "overview", label: "Analytics & Overview", shortLabel: "Overview", icon: <BarChart3 size={16} /> },
    { id: "chats", label: "Chats Between Users", shortLabel: "Chats", icon: <MessageSquare size={16} />, badge: totalChatChannels },
    { id: "users", label: "Users & Security", shortLabel: "Users", icon: <Users size={16} />, badge: totalUsersCount },
    { id: "groups", label: "Groups Manager", shortLabel: "Groups", icon: <Layers size={16} />, badge: totalGroupsCount },
    { id: "search", label: "Global Message Audit", shortLabel: "Audit", icon: <Search size={16} /> },
    { id: "media", label: "Platform Media Vault", shortLabel: "Media", icon: <ImageIcon size={16} />, badge: allMediaVault.length },
    { id: "statuses", label: "Status Stories", shortLabel: "Stories", icon: <Radio size={16} />, badge: allStatusesList.length },
    { id: "calls", label: "Calls Monitor", shortLabel: "Calls", icon: <Phone size={16} />, badge: activeCallsList.length },
    { id: "broadcast", label: "Broadcast & Maintenance", shortLabel: "Broadcast", icon: <AlertTriangle size={16} /> },
    { id: "database", label: "Database & Tools", shortLabel: "Database", icon: <Database size={16} /> },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col font-sans select-text">
      {/* ==================== TOP NAVIGATION HEADER ==================== */}
      <header className="px-3 sm:px-5 py-2.5 sm:py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 shadow-xl shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-red-600/30 shrink-0">
            <Shield size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-bold text-sm sm:text-base tracking-tight text-white truncate">
                TalkFussion Admin
              </h1>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-500/30 uppercase tracking-wider">
                Root Admin
              </span>
              {maintenanceModeActive && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/80 text-amber-400 border border-amber-500/30 animate-pulse">
                  Maintenance
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 inline-block" />
              <span className="truncate">Live Firebase RTDB Oversight</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isAuthenticated && (
            <>
              <button
                onClick={loadAllData}
                disabled={isLoading}
                className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer text-xs flex items-center gap-1.5 min-h-[36px]"
                title="Refresh all data"
              >
                <RefreshCw size={15} className={isLoading ? "animate-spin text-emerald-400" : ""} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={handleAdminLogout}
                className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer min-h-[36px]"
                title="Lock Console / Sign Out"
              >
                <LogOut size={15} />
                <span className="hidden sm:inline">Lock</span>
              </button>
            </>
          )}

          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-md shadow-red-600/20 min-h-[36px]"
          >
            <X size={16} />
            <span className="hidden xs:inline sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm z-[70] pointer-events-none">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl border text-xs font-semibold flex items-center gap-2 pointer-events-auto ${
              toast.type === "error"
                ? "bg-red-950/95 border-red-700 text-red-200"
                : toast.type === "success"
                ? "bg-emerald-950/95 border-emerald-700 text-emerald-200"
                : "bg-slate-900/95 border-slate-700 text-slate-200"
            }`}
          >
            {toast.type === "error" ? (
              <AlertOctagon size={16} className="shrink-0 text-red-400" />
            ) : (
              <CheckCircle size={16} className="shrink-0 text-emerald-400" />
            )}
            <span className="flex-1">{toast.text}</span>
          </div>
        </div>
      )}

      {/* ==================== REAL LOGIN SCREEN ==================== */}
      {!isAuthenticated ? (
        <div className="flex-1 flex items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl text-center space-y-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/30 mx-auto flex items-center justify-center shadow-lg shadow-red-500/10">
              <Lock size={30} />
            </div>

            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white mb-1.5">Admin Portal Authentication</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Authorized credentials required to inspect private chats, moderate user accounts, and manage system settings.
              </p>
            </div>

            <form onSubmit={handleRealLogin} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm sm:text-xs outline-none focus:border-red-500"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Master Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm sm:text-xs outline-none focus:border-red-500 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                  <AlertOctagon size={16} className="shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingAuth || !username.trim() || !password.trim()}
                className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock size={16} />
                <span>{isSubmittingAuth ? "Authenticating..." : "Login to SuperAdmin"}</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ==================== AUTHENTICATED ADMIN CONSOLE ==================== */
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* NAVIGATION SIDEBAR (Mobile Horizontal Swipeable Tabs + Desktop Vertical Sidebar) */}
          <nav className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col shrink-0">
            {/* Desktop Live Platform Stats */}
            <div className="hidden md:block p-4 border-b border-slate-800 bg-slate-950/40">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Live Status
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-emerald-400">{totalUsersCount}</div>
                  <div className="text-[10px] text-slate-400">Users</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-blue-400">{totalChatChannels}</div>
                  <div className="text-[10px] text-slate-400">Chats</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-amber-400">{onlineUsersCount}</div>
                  <div className="text-[10px] text-slate-400">Online</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-purple-400">{totalMessagesCount}</div>
                  <div className="text-[10px] text-slate-400">Messages</div>
                </div>
              </div>
            </div>

            {/* Mobile Compact Stats Strip */}
            <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-2 pb-1 md:hidden bg-slate-950/50">
              <div className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1.5 text-center">
                <div className="text-xs font-bold text-emerald-400">{totalUsersCount}</div>
                <div className="text-[9px] text-slate-400">Users</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1.5 text-center">
                <div className="text-xs font-bold text-amber-400">{onlineUsersCount}</div>
                <div className="text-[9px] text-slate-400">Online</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1.5 text-center">
                <div className="text-xs font-bold text-blue-400">{totalChatChannels}</div>
                <div className="text-[9px] text-slate-400">Chats</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1.5 text-center">
                <div className="text-xs font-bold text-purple-400">{totalMessagesCount}</div>
                <div className="text-[9px] text-slate-400">Msgs</div>
              </div>
            </div>

            {/* Nav Menu */}
            <div className="flex md:flex-col p-2 gap-1.5 md:gap-1 overflow-x-auto md:overflow-y-auto md:flex-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`shrink-0 whitespace-nowrap md:w-full flex items-center gap-2 px-3 py-2 md:py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800 bg-slate-950/40 md:bg-transparent"
                    }`}
                  >
                    {item.icon}
                    <span className="md:hidden">{item.shortLabel}</span>
                    <span className="hidden md:inline truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="md:ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* MAIN CONTENT WORKSPACE */}
          <main className="flex-1 flex flex-col overflow-hidden bg-slate-950 min-h-0">
            {/* ======================================================== */}
            {/* TAB 0: ANALYTICS & OVERVIEW                              */}
            {/* ======================================================== */}
            {activeTab === "overview" && (
              <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <BarChart3 size={20} className="text-red-400" />
                    Platform Analytics & Live Activity
                  </h2>
                  <p className="text-xs text-slate-400">
                    Real-time health overview, top contributors, and quick navigation.
                  </p>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    onClick={() => setActiveTab("users")}
                    className="p-3.5 bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                      <span>Total Users</span>
                      <Users size={15} className="text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{totalUsersCount}</div>
                    <div className="text-[11px] text-emerald-400 mt-0.5">{onlineUsersCount} online now</div>
                  </button>

                  <button
                    onClick={() => setActiveTab("chats")}
                    className="p-3.5 bg-slate-900 border border-slate-800 hover:border-blue-500/40 rounded-2xl text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                      <span>Chat Channels</span>
                      <MessageSquare size={15} className="text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{totalChatChannels}</div>
                    <div className="text-[11px] text-blue-400 mt-0.5">{totalMessagesCount} messages</div>
                  </button>

                  <button
                    onClick={() => setActiveTab("groups")}
                    className="p-3.5 bg-slate-900 border border-slate-800 hover:border-purple-500/40 rounded-2xl text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                      <span>Active Groups</span>
                      <Layers size={15} className="text-purple-400" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{totalGroupsCount}</div>
                    <div className="text-[11px] text-purple-400 mt-0.5">{allMediaVault.length} media files</div>
                  </button>

                  <button
                    onClick={() => {
                      setUserFilter("banned");
                      setActiveTab("users");
                    }}
                    className="p-3.5 bg-slate-900 border border-slate-800 hover:border-red-500/40 rounded-2xl text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                      <span>Banned / Calls</span>
                      <AlertOctagon size={15} className="text-red-400" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{analyticsData.bannedCount}</div>
                    <div className="text-[11px] text-amber-400 mt-0.5">{activeCallsList.length} call records</div>
                  </button>
                </div>

                {/* Message Breakdown */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Activity size={15} className="text-emerald-400" />
                    Message Content Breakdown
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">Text Messages</div>
                      <div className="text-lg font-bold text-slate-100 mt-0.5">{analyticsData.textCount}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">Photos Shared</div>
                      <div className="text-lg font-bold text-blue-400 mt-0.5">{analyticsData.imageCount}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">Voice Notes</div>
                      <div className="text-lg font-bold text-emerald-400 mt-0.5">{analyticsData.audioCount}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-slate-400 text-[11px]">Polls & Locations</div>
                      <div className="text-lg font-bold text-amber-400 mt-0.5">{analyticsData.richCount}</div>
                    </div>
                  </div>
                </div>

                {/* Two-Column Activity Lists */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Top Active Users */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-bold text-white">Most Active Users</div>
                    {analyticsData.topUsers.length === 0 ? (
                      <div className="text-xs text-slate-500 py-4 text-center">No users found.</div>
                    ) : (
                      <div className="space-y-2">
                        {analyticsData.topUsers.map((u, idx) => (
                          <div
                            key={u.uid}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-5 text-center text-[11px] font-mono text-slate-500">#{idx + 1}</span>
                              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white overflow-hidden shrink-0">
                                {u.avatar ? <img src={u.avatar} alt="" className="w-full h-full object-cover" /> : u.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{u.name}</div>
                                <div className="text-[10px] text-emerald-400 font-mono truncate">@{u.id}</div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs font-bold text-white">{u.msgCount} msgs</div>
                              <div className="text-[10px] text-slate-400">{u.contactCount} contacts</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Latest Active Conversations */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-bold text-white">Latest Active Conversations</div>
                    {parsedThreads.length === 0 ? (
                      <div className="text-xs text-slate-500 py-4 text-center">No conversations yet.</div>
                    ) : (
                      <div className="space-y-2">
                        {parsedThreads.slice(0, 5).map((t) => (
                          <button
                            key={t.key}
                            onClick={() => {
                              setSelectedChatKey(t.key);
                              setActiveTab("chats");
                            }}
                            className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-red-500/40 text-left transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {t.isGroup ? t.p1.name : `${t.p1.name} ↔ ${t.p2.name}`}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">{t.lastMessageText}</div>
                            </div>
                            <div className="shrink-0 text-right">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-emerald-400">
                                {t.messageCount}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 1: CHATS BETWEEN USERS (MOBILE MASTER-DETAIL)        */}
            {/* ======================================================== */}
            {activeTab === "chats" && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
                {/* Left Panel: Conversation List & Matchmaker (hidden on mobile when thread selected) */}
                <div
                  className={`${
                    selectedChatKey ? "hidden md:flex" : "flex"
                  } w-full md:w-80 bg-slate-900 md:border-r border-slate-800 flex-col shrink-0 flex-1 md:flex-initial min-h-0`}
                >
                  {/* Two-User Matchmaker Inspector Bar */}
                  <div className="p-3 bg-slate-950 border-b border-slate-800 space-y-2 shrink-0">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowRightLeft size={13} />
                      Inspect Any Two Users
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={pickerUserA}
                        onChange={(e) => setPickerUserA(e.target.value)}
                        className="px-2 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 outline-none"
                      >
                        <option value="">User A...</option>
                        {Object.entries(usersMap).map(([uid, u]) => (
                          <option key={uid} value={uid}>
                            {u.displayName || u.id} (@{u.id})
                          </option>
                        ))}
                      </select>

                      <select
                        value={pickerUserB}
                        onChange={(e) => setPickerUserB(e.target.value)}
                        className="px-2 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 outline-none"
                      >
                        <option value="">User B...</option>
                        {Object.entries(usersMap).map(([uid, u]) => (
                          <option key={uid} value={uid}>
                            {u.displayName || u.id} (@{u.id})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={handleInspectMatch}
                      disabled={!pickerUserA || !pickerUserB}
                      className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Inspect Their Chat</span>
                    </button>
                  </div>

                  {/* Filter Search */}
                  <div className="p-3 border-b border-slate-800 shrink-0">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        placeholder="Search conversation by name, @ID..."
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                      />
                    </div>
                  </div>

                  {/* Conversation List */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-800 min-h-0">
                    <div className="p-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-950/60">
                      All Chat Channels ({filteredThreads.length})
                    </div>
                    {filteredThreads.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No conversations found matching query.
                      </div>
                    ) : (
                      filteredThreads.map((thread) => {
                        const isSelected = selectedChatKey === thread.key;
                        return (
                          <div
                            key={thread.key}
                            onClick={() => setSelectedChatKey(thread.key)}
                            className={`p-3 cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-slate-800 border-l-4 border-red-500"
                                : "hover:bg-slate-800/60"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="font-bold text-xs text-white truncate flex items-center gap-1">
                                {thread.isGroup ? (
                                  <span className="truncate">{thread.p1.name} (Group)</span>
                                ) : (
                                  <>
                                    <span className="truncate">{thread.p1.name}</span>
                                    <span className="text-slate-500 text-[10px] shrink-0">↔</span>
                                    <span className="truncate">{thread.p2.name}</span>
                                  </>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono shrink-0">
                                {thread.lastMessageTime ? formatTime(thread.lastMessageTime) : ""}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                              <span className="truncate">{thread.lastMessageText}</span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-emerald-400 shrink-0">
                                {thread.messageCount}
                              </span>
                            </div>

                            <div className="text-[9px] text-slate-500 font-mono truncate mt-0.5">
                              @{thread.p1.id} ↔ @{thread.p2.id}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right Panel: Live Full Transcript & Message Actions */}
                <div
                  className={`${
                    selectedChatKey ? "flex" : "hidden md:flex"
                  } flex-1 flex-col bg-slate-950 overflow-hidden min-h-0`}
                >
                  {activeThread ? (
                    <>
                      {/* Thread Top Bar */}
                      <div className="p-3 sm:p-4 bg-slate-900 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-md shrink-0">
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                          <button
                            onClick={() => setSelectedChatKey(null)}
                            className="md:hidden p-2 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 shrink-0 cursor-pointer"
                            title="Back to conversation list"
                          >
                            <ArrowLeft size={16} />
                          </button>

                          {/* Participant 1 */}
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs text-white overflow-hidden shadow shrink-0">
                              {activeThread.p1.avatar ? (
                                <img src={activeThread.p1.avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                activeThread.p1.name.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-white truncate">{activeThread.p1.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">@{activeThread.p1.id}</div>
                            </div>
                          </div>

                          {!activeThread.isGroup && (
                            <>
                              <div className="p-1 rounded-full bg-slate-800 text-amber-400 font-bold text-[10px] shrink-0">
                                ↔
                              </div>

                              {/* Participant 2 */}
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs text-white overflow-hidden shadow shrink-0">
                                  {activeThread.p2.avatar ? (
                                    <img src={activeThread.p2.avatar} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    activeThread.p2.name.slice(0, 2).toUpperCase()
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-xs text-white truncate">{activeThread.p2.name}</div>
                                  <div className="text-[10px] text-slate-400 truncate">@{activeThread.p2.id}</div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={handleExportTranscript}
                            className="flex-1 sm:flex-initial px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Export chat transcript"
                          >
                            <Download size={14} />
                            <span>Export</span>
                          </button>

                          <button
                            onClick={handleClearEntireChat}
                            className="flex-1 sm:flex-initial px-2.5 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Erase all messages between these users"
                          >
                            <Trash2 size={14} />
                            <span>Clear Chat</span>
                          </button>
                        </div>
                      </div>

                      {/* Chat Messages Log */}
                      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 min-h-0">
                        <div className="text-center py-1">
                          <span className="inline-block max-w-full truncate px-3 py-1 rounded-full text-[10px] bg-slate-900 text-slate-400 border border-slate-800 font-mono">
                            {activeThread.messages.length} Messages · {activeThread.key}
                          </span>
                        </div>

                        {activeThread.messages.length === 0 ? (
                          <div className="py-16 text-center text-slate-500 text-xs">
                            No messages recorded yet between these participants.
                          </div>
                        ) : (
                          activeThread.messages.map((m) => {
                            const isP1 = m.senderUid === activeThread.p1.uid;
                            return (
                              <div
                                key={m.id}
                                className={`flex items-start gap-2 max-w-[92%] sm:max-w-2xl ${
                                  m.isAdminIntervention
                                    ? "mx-auto w-full sm:max-w-xl"
                                    : isP1
                                    ? "mr-auto"
                                    : "ml-auto flex-row-reverse"
                                }`}
                              >
                                {!m.isAdminIntervention && (
                                  <div
                                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] text-white shrink-0 shadow ${
                                      isP1 ? "bg-emerald-600" : "bg-blue-600"
                                    }`}
                                  >
                                    {m.senderName?.slice(0, 2).toUpperCase() || "??"}
                                  </div>
                                )}

                                <div
                                  className={`p-3 rounded-2xl text-xs space-y-1.5 relative group shadow-md min-w-0 ${
                                    m.isAdminIntervention
                                      ? "bg-red-950/60 border border-red-500/50 text-red-200 w-full"
                                      : isP1
                                      ? "bg-emerald-950/70 border border-emerald-600/30 text-emerald-100"
                                      : "bg-slate-800 border border-slate-700 text-slate-200"
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[10px] font-bold opacity-75 gap-3 flex-wrap">
                                    <span className="flex items-center gap-1">
                                      {m.senderName}
                                      {m.isAdminIntervention && (
                                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-mono text-[9px]">
                                          ADMIN NOTICE
                                        </span>
                                      )}
                                    </span>
                                    <span className="font-mono text-slate-400">
                                      {new Date(m.ts).toLocaleString([], {
                                        month: "short",
                                        day: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </span>
                                  </div>

                                  {m.imageUrl && (
                                    <div className="rounded-xl overflow-hidden my-1 max-w-xs border border-white/10">
                                      <img
                                        src={m.imageUrl}
                                        alt="attachment"
                                        className="max-h-48 w-full object-cover cursor-pointer hover:scale-105 transition-transform"
                                        onClick={() => setPreviewImageUrl(m.imageUrl!)}
                                      />
                                    </div>
                                  )}

                                  {m.audioUrl && (
                                    <div className="flex items-center gap-2 p-2 rounded-xl bg-black/40 border border-white/10 my-1">
                                      <audio controls src={m.audioUrl} className="h-8 w-full max-w-[220px]" />
                                    </div>
                                  )}

                                  {m.text && (
                                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                                      {m.text}
                                    </p>
                                  )}

                                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10 text-[10px] text-slate-400">
                                    <span>
                                      {m.read
                                        ? `Read ${m.readAt ? `at ${formatTime(m.readAt)}` : ""}`
                                        : "Delivered"}
                                    </span>

                                    <button
                                      onClick={() => handleDeleteMessage(m.id)}
                                      className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-950/60 transition-colors cursor-pointer flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100"
                                      title="Delete message from database"
                                    >
                                      <Trash2 size={12} />
                                      <span className="text-[10px]">Delete</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Admin Message Injection Form */}
                      <form
                        onSubmit={handleSendAdminNotice}
                        className="p-2.5 sm:p-3 bg-slate-900 border-t border-slate-800 flex gap-2 items-center shrink-0"
                      >
                        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-red-950/80 border border-red-500/30 rounded-xl text-red-400 text-[11px] font-bold shrink-0">
                          <Shield size={14} />
                          <span>Admin Notice:</span>
                        </div>
                        <input
                          type="text"
                          value={adminNoticeText}
                          onChange={(e) => setAdminNoticeText(e.target.value)}
                          placeholder="Inject official admin message..."
                          className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                        />
                        <button
                          type="submit"
                          disabled={isSendingNotice || !adminNoticeText.trim()}
                          className="px-3 sm:px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-red-600/30 cursor-pointer shrink-0"
                        >
                          <Send size={14} />
                          <span className="hidden sm:inline">Send Notice</span>
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-3">
                      <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                        <MessageSquare size={32} />
                      </div>
                      <h3 className="text-base font-bold text-slate-300">
                        Select a Conversation to Inspect
                      </h3>
                      <p className="text-xs text-slate-500 max-w-md">
                        Choose any conversation thread or use the matchmaker to pick any two users and inspect their transcript, delete messages, or issue admin notices.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 2: USER MANAGEMENT, SECURITY & BAN SYSTEM            */}
            {/* ======================================================== */}
            {activeTab === "users" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-3 sm:space-y-4 min-h-0">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Users size={20} className="text-red-400" />
                      Users & Account Security ({filteredUsers.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Inspect credentials, trigger password resets, ban/unban accounts, or send direct admin warnings.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    {/* Filter Pills */}
                    <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                      {(["all", "online", "banned"] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setUserFilter(f)}
                          className={`flex-1 sm:flex-initial px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                            userFilter === f
                              ? "bg-red-600 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={userSearchQuery}
                        onChange={(e) => setUserSearchQuery(e.target.value)}
                        placeholder="Search name, email, @ID..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Card List (< md) */}
                <div className="flex-1 overflow-y-auto space-y-2.5 md:hidden min-h-0">
                  {filteredUsers.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">No users match your filter.</div>
                  ) : (
                    filteredUsers.map((u) => {
                      const isOnline = presenceMap[u.uid]?.state === "online";
                      const msgCount = userMessageCounts[u.uid] || 0;
                      return (
                        <div
                          key={u.uid}
                          className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-3 shadow"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0">
                                {u.avatar ? (
                                  <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  (u.displayName || u.id || "??").slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-sm text-white flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{u.displayName || u.id}</span>
                                  {u.isBanned && (
                                    <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-800 text-[9px] font-mono">
                                      BANNED
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs font-mono text-emerald-400">@{u.id}</div>
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                                isOnline
                                  ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                              {isOnline ? "Online" : "Offline"}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-300 space-y-1 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Email:</span>
                              <span className="font-mono truncate">{u.email || "N/A"}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Activity:</span>
                              <span>{msgCount} msgs · Joined {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}</span>
                            </div>
                            {u.isBanned && (
                              <div className="text-red-400 pt-0.5">Reason: {u.banReason || "Policy violation"}</div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              onClick={() => {
                                setSecurityModalUser(u);
                                setRevealPasswordInfo(false);
                              }}
                              className="px-2.5 py-2 rounded-xl bg-amber-950/60 hover:bg-amber-900/70 border border-amber-700/60 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <KeyRound size={13} />
                              <span>Account & Password</span>
                            </button>

                            <button
                              onClick={() => {
                                setDirectWarnUser(u);
                                setDirectWarnText("");
                              }}
                              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Bell size={13} />
                              <span>Warn User</span>
                            </button>

                            <button
                              onClick={() => handleOpenEditUser(u)}
                              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Edit3 size={13} />
                              <span>Edit Profile</span>
                            </button>

                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleOpenBanModal(u)}
                                className={`flex-1 px-2 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                                  u.isBanned
                                    ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800"
                                    : "bg-red-950/80 text-red-400 border border-red-800"
                                }`}
                              >
                                {u.isBanned ? <UserCheck size={13} /> : <UserX size={13} />}
                                <span>{u.isBanned ? "Unban" : "Ban"}</span>
                              </button>
                              <button
                                onClick={() => handleDeleteUserAccount(u.uid, u.id)}
                                className="px-2.5 py-2 rounded-xl bg-red-950/60 text-red-400 border border-red-800/60 cursor-pointer"
                                title="Delete account"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Users Table (md+) */}
                <div className="hidden md:block flex-1 overflow-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th className="p-3">User</th>
                        <th className="p-3">Chat ID</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Activity</th>
                        <th className="p-3 text-right">Moderation & Security</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.map((u) => {
                        const isOnline = presenceMap[u.uid]?.state === "online";
                        const msgCount = userMessageCounts[u.uid] || 0;

                        return (
                          <tr key={u.uid} className="hover:bg-slate-800/40 transition-colors">
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0">
                                  {u.avatar ? (
                                    <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    (u.displayName || u.id || "??").slice(0, 2).toUpperCase()
                                  )}
                                </div>
                                <div className="truncate max-w-[160px]">
                                  <div className="font-bold text-white flex items-center gap-1.5">
                                    <span className="truncate">{u.displayName || u.id}</span>
                                    {u.isBanned && (
                                      <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-400 border border-red-800 text-[9px] font-mono">
                                        BANNED
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {u.isBanned ? `Reason: ${u.banReason || "Policy violation"}` : u.bio || "No bio"}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="p-3 font-mono text-emerald-400 font-semibold">@{u.id}</td>

                            <td className="p-3 text-slate-300 font-mono text-[11px]">{u.email || "N/A"}</td>

                            <td className="p-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  isOnline
                                    ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800"
                                    : "bg-slate-800 text-slate-400"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                                {isOnline ? "Online" : "Offline"}
                              </span>
                            </td>

                            <td className="p-3 text-slate-400 text-[11px] font-mono">
                              {msgCount} msgs · {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}
                            </td>

                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setSecurityModalUser(u);
                                    setRevealPasswordInfo(false);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 border border-amber-700/60 text-amber-300 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Inspect account credentials & password reset"
                                >
                                  <KeyRound size={12} />
                                  <span>Password / Security</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setDirectWarnUser(u);
                                    setDirectWarnText("");
                                  }}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                                  title="Send direct admin warning"
                                >
                                  <Bell size={13} />
                                </button>

                                <button
                                  onClick={() => handleOpenEditUser(u)}
                                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                                  title="Edit display name or bio"
                                >
                                  Edit
                                </button>

                                <button
                                  onClick={() => handleOpenBanModal(u)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                                    u.isBanned
                                      ? "bg-emerald-950/80 hover:bg-emerald-900 text-emerald-400 border border-emerald-800"
                                      : "bg-red-950/80 hover:bg-red-900 text-red-400 border border-red-800"
                                  }`}
                                  title={u.isBanned ? "Unban user" : "Ban user with reason"}
                                >
                                  {u.isBanned ? <UserCheck size={13} /> : <UserX size={13} />}
                                  <span>{u.isBanned ? "Unban" : "Ban"}</span>
                                </button>

                                <button
                                  onClick={() => handleDeleteUserAccount(u.uid, u.id)}
                                  className="p-1.5 rounded-lg bg-red-950/50 hover:bg-red-900 text-red-400 transition-colors cursor-pointer"
                                  title="Delete user account"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB: GROUPS MANAGEMENT                                   */}
            {/* ======================================================== */}
            {activeTab === "groups" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-4 min-h-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Layers size={20} className="text-purple-400" />
                      Groups Management ({parsedGroups.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Inspect group chats, moderate members, or dissolve groups.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={groupSearchQuery}
                      onChange={(e) => setGroupSearchQuery(e.target.value)}
                      placeholder="Search groups..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-0 content-start">
                  {parsedGroups.length === 0 ? (
                    <div className="col-span-full py-16 text-center text-xs text-slate-500">
                      No groups found on the platform.
                    </div>
                  ) : (
                    parsedGroups.map((g) => (
                      <div
                        key={g.id}
                        className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-bold text-sm text-white truncate">{g.name}</h3>
                              <div className="text-[11px] font-mono text-purple-400 truncate">{g.id}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 text-[10px] font-mono shrink-0">
                              {g.msgCount} msgs
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-400">
                            {g.memberUids.length} member(s) · Created {g.createdAt ? new Date(g.createdAt).toLocaleDateString() : "N/A"}
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {g.memberUids.map((mUid) => {
                              const mUser = resolveUser(mUid);
                              return (
                                <span
                                  key={mUid}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300"
                                >
                                  <span>@{mUser.id}</span>
                                  <button
                                    onClick={() => handleRemoveGroupMember(g.id, mUid, mUser.id)}
                                    className="text-red-400 hover:text-red-300 cursor-pointer"
                                    title={`Remove @${mUser.id} from group`}
                                  >
                                    <UserMinus size={11} />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                          <button
                            onClick={() => {
                              setSelectedChatKey(g.threadKey);
                              setActiveTab("chats");
                            }}
                            className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>Inspect Group Chat</span>
                          </button>
                          <button
                            onClick={() => handleDeleteGroup(g.id, g.name, g.memberUids)}
                            className="px-3 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-400 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 3: GLOBAL MESSAGE CONTENT AUDIT / SEARCH             */}
            {/* ======================================================== */}
            {activeTab === "search" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-4 min-h-0">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Search size={20} className="text-red-400" />
                    Global Message Audit & Keyword Search
                  </h2>
                  <p className="text-xs text-slate-400">
                    Scan across ALL conversations in the database simultaneously for keywords, phone numbers, or links.
                  </p>
                </div>

                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={globalSearchTerm}
                    onChange={(e) => setGlobalSearchTerm(e.target.value)}
                    placeholder="Search any phrase, phone number, link, or word..."
                    className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-2xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder-slate-500 outline-none focus:border-red-500 shadow-xl"
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 min-h-0">
                  {!globalSearchTerm.trim() ? (
                    <div className="py-16 text-center text-slate-500 text-xs">
                      Type a keyword above to search all chat messages in the database.
                    </div>
                  ) : globalSearchResults.length === 0 ? (
                    <div className="py-16 text-center text-slate-500 text-xs">
                      No messages matching "{globalSearchTerm}" were found.
                    </div>
                  ) : (
                    <>
                      <div className="text-xs font-semibold text-slate-400">
                        Found {globalSearchResults.length} matching messages:
                      </div>
                      {globalSearchResults.map((res, i) => (
                        <div
                          key={i}
                          className="p-3.5 sm:p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center flex-wrap gap-1.5 text-xs">
                              <span className="font-bold text-white">{res.message.senderName}</span>
                              <span className="text-slate-500">in</span>
                              <span className="text-emerald-400 font-semibold">@{res.thread.p1.id}</span>
                              <span className="text-slate-500">↔</span>
                              <span className="text-blue-400 font-semibold">@{res.thread.p2.id}</span>
                              <span className="text-slate-500 text-[10px]">
                                • {new Date(res.message.ts).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-200 bg-slate-950 p-2.5 rounded-xl border border-slate-800 font-mono break-words">
                              {res.message.text}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                setSelectedChatKey(res.threadKey);
                                setActiveTab("chats");
                              }}
                              className="flex-1 sm:flex-initial px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                            >
                              Jump to Chat
                            </button>
                            <button
                              onClick={() => {
                                setConfirmDialog({
                                  title: "Delete Message",
                                  message: "Delete this message permanently from the database?",
                                  confirmLabel: "Delete",
                                  danger: true,
                                  onConfirm: async () => {
                                    await remove(ref(db, `chats/${res.threadKey}/${res.message.id}`));
                                    showToast("Message deleted.", "success");
                                  },
                                });
                              }}
                              className="p-2 rounded-xl bg-red-950 hover:bg-red-900 text-red-400 border border-red-800 cursor-pointer"
                              title="Delete message"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 4: PLATFORM MEDIA VAULT                              */}
            {/* ======================================================== */}
            {activeTab === "media" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-4 min-h-0">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <ImageIcon size={20} className="text-red-400" />
                    Platform Media Vault ({allMediaVault.length} files)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Audit all shared photos and voice notes across conversations.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 min-h-0 content-start">
                  {allMediaVault.length === 0 ? (
                    <div className="col-span-full py-16 text-center text-slate-500 text-xs">
                      No media files uploaded yet in any conversation.
                    </div>
                  ) : (
                    allMediaVault.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col group relative shadow-md"
                      >
                        {item.type === "image" ? (
                          <div className="h-32 bg-slate-950 flex items-center justify-center overflow-hidden">
                            <img
                              src={item.url}
                              alt=""
                              className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setPreviewImageUrl(item.url)}
                            />
                          </div>
                        ) : (
                          <div className="h-32 bg-slate-950 flex flex-col items-center justify-center p-2.5 text-center space-y-2">
                            <Volume2 size={24} className="text-emerald-400" />
                            <audio controls src={item.url} className="w-full h-8" />
                          </div>
                        )}

                        <div className="p-2 text-[10px] text-slate-400 space-y-0.5">
                          <div className="font-bold text-white truncate">{item.sender}</div>
                          <div className="truncate">@{item.thread.p1.id} ↔ @{item.thread.p2.id}</div>
                          <div className="text-[9px] text-slate-500">{new Date(item.ts).toLocaleDateString()}</div>
                        </div>

                        <button
                          onClick={() => {
                            setConfirmDialog({
                              title: "Delete Media File",
                              message: "Purge this media file permanently from the conversation?",
                              confirmLabel: "Purge Media",
                              danger: true,
                              onConfirm: async () => {
                                await remove(ref(db, `chats/${item.threadKey}/${item.message.id}`));
                                showToast("Media file purged.", "success");
                              },
                            });
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-pointer shadow"
                          title="Purge media"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 5: STATUS STORIES MODERATION                         */}
            {/* ======================================================== */}
            {activeTab === "statuses" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-4 min-h-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                      <Radio size={20} className="text-red-400" />
                      Status Stories Moderation ({allStatusesList.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Inspect status stories posted by users and remove inappropriate media or text.
                    </p>
                  </div>
                  <button
                    onClick={handlePurgeExpiredStatuses}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Purge Expired (&gt;24h)
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 min-h-0 content-start">
                  {allStatusesList.length === 0 ? (
                    <div className="col-span-full py-16 text-center text-slate-500 text-xs">
                      No active status stories currently on the platform.
                    </div>
                  ) : (
                    allStatusesList.map((st) => (
                      <div
                        key={st.statusId}
                        className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-lg"
                      >
                        <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 truncate">
                            <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-[10px] text-white overflow-hidden shrink-0">
                              {st.author.avatar ? (
                                <img src={st.author.avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                st.author.name.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div className="truncate">
                              <div className="font-bold text-xs text-white truncate">{st.author.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">@{st.author.id}</div>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono shrink-0">{formatTime(st.ts)}</span>
                        </div>

                        <div
                          className="flex-1 min-h-[150px] p-4 flex items-center justify-center text-center relative"
                          style={{
                            background: st.bg || "#10b981",
                            color: "#ffffff",
                          }}
                        >
                          {st.image ? (
                            <img
                              src={st.image}
                              alt="status"
                              className="w-full h-40 object-cover rounded-xl cursor-pointer"
                              onClick={() => setPreviewImageUrl(st.image)}
                            />
                          ) : (
                            <p className="font-bold text-sm leading-relaxed whitespace-pre-wrap break-words">
                              {st.text}
                            </p>
                          )}
                        </div>

                        <div className="p-3 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-400 text-[11px]">
                            {Object.keys(st.viewers || {}).length} Viewers
                          </span>
                          <button
                            onClick={() => handleDeleteStatus(st.authorUid, st.statusId)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-950 hover:bg-red-900 text-red-400 border border-red-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 size={12} />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 6: VOICE & VIDEO CALLS MONITOR                       */}
            {/* ======================================================== */}
            {activeTab === "calls" && (
              <div className="flex-1 flex flex-col overflow-hidden p-3 sm:p-6 space-y-4 min-h-0">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Phone size={20} className="text-red-400" />
                    Real-time Calls Monitor ({activeCallsList.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Live supervision of WebRTC audio & video calls between platform users.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl min-h-0">
                  {activeCallsList.length === 0 ? (
                    <div className="py-16 text-center text-slate-500 text-xs">
                      No active calls in the system.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800">
                      {activeCallsList.map((call) => (
                        <div
                          key={call.id}
                          className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/40"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="p-2.5 rounded-xl bg-slate-800 text-emerald-400 shrink-0">
                              {call.isVideo ? <Video size={18} /> : <Volume2 size={18} />}
                            </div>

                            <div className="min-w-0">
                              <div className="font-bold text-xs sm:text-sm text-white flex items-center flex-wrap gap-1.5">
                                <span>{call.caller.name} (@{call.caller.id})</span>
                                <span className="text-slate-500 font-normal">→</span>
                                <span>{call.receiver.name} (@{call.receiver.id})</span>
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center flex-wrap gap-2">
                                <span>
                                  Status: <strong className="text-emerald-400 uppercase">{call.status}</strong>
                                </span>
                                <span>•</span>
                                <span>{call.isVideo ? "Video" : "Voice"}</span>
                                <span>•</span>
                                <span>{new Date(call.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleTerminateCall(call.id)}
                            className="self-start sm:self-auto px-3 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                          >
                            <Trash2 size={13} />
                            <span>Force End</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 7: BROADCAST, MAINTENANCE & ANNOUNCEMENT HISTORY     */}
            {/* ======================================================== */}
            {activeTab === "broadcast" && (
              <div className="flex-1 flex flex-col overflow-y-auto p-3 sm:p-6 max-w-2xl mx-auto w-full space-y-5">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <AlertTriangle size={20} className="text-amber-400" />
                    Platform Broadcast & Maintenance
                  </h2>
                  <p className="text-xs text-slate-400">
                    Send global messages or toggle live maintenance banners across user screens.
                  </p>
                </div>

                {/* Maintenance Mode Controller */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-white flex items-center gap-2">
                        <Sliders size={16} className="text-amber-400" />
                        System Maintenance Banner
                      </h3>
                      <p className="text-xs text-slate-400">
                        Displays an active warning banner across all connected user screens.
                      </p>
                    </div>

                    <button
                      onClick={handleToggleMaintenance}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                        maintenanceModeActive
                          ? "bg-amber-600 hover:bg-amber-700 text-white"
                          : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                      }`}
                    >
                      {maintenanceModeActive ? "Disable Maintenance" : "Enable Maintenance"}
                    </button>
                  </div>

                  <input
                    type="text"
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                    placeholder="Enter banner message shown to all users..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
                  />
                </div>

                {broadcastSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle size={18} className="shrink-0" />
                    <span>{broadcastSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleSendBroadcast} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <Radio size={16} className="text-red-400" />
                    Dispatch Global Broadcast Alert
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Announcement Title
                    </label>
                    <input
                      type="text"
                      value={broadcastTitle}
                      onChange={(e) => setBroadcastTitle(e.target.value)}
                      placeholder="e.g. TalkFussion Platform Update"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Broadcast Content
                    </label>
                    <textarea
                      value={broadcastMessage}
                      onChange={(e) => setBroadcastMessage(e.target.value)}
                      rows={4}
                      placeholder="Enter the broadcast notification message..."
                      className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500 resize-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingBroadcast || !broadcastMessage.trim()}
                    className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-red-600/30 cursor-pointer transition-colors"
                  >
                    <Radio size={16} />
                    <span>{isSendingBroadcast ? "Transmitting..." : "Send Global Broadcast"}</span>
                  </button>
                </form>

                {/* Announcement History */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                  <h3 className="font-bold text-sm text-white">Announcement History ({announcementHistory.length})</h3>
                  {announcementHistory.length === 0 ? (
                    <div className="text-xs text-slate-500 py-3 text-center">No announcements dispatched yet.</div>
                  ) : (
                    <div className="space-y-2">
                      {announcementHistory.map((ann) => (
                        <div
                          key={ann.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-bold text-white">{ann.title || "Notice"}</div>
                            <div className="text-xs text-slate-300 break-words">{ann.message}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {ann.timestamp ? new Date(ann.timestamp).toLocaleString() : ""}
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              await remove(ref(db, `announcements/${ann.id}`));
                              showToast("Announcement removed.", "success");
                            }}
                            className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-400 shrink-0 cursor-pointer"
                            title="Delete announcement"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 8: DATABASE BACKUP & MAINTENANCE TOOLS               */}
            {/* ======================================================== */}
            {activeTab === "database" && (
              <div className="flex-1 flex flex-col overflow-y-auto p-3 sm:p-6 max-w-xl mx-auto w-full space-y-5">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <Database size={20} className="text-purple-400" />
                    Database Snapshot & Cleanup Tools
                  </h2>
                  <p className="text-xs text-slate-400">
                    Download an offline JSON archival snapshot or clean expired status data.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
                  <div className="space-y-2 text-xs text-slate-300">
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span>Total Registered Users:</span>
                      <strong className="font-mono text-emerald-400">{totalUsersCount}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span>Total Groups:</span>
                      <strong className="font-mono text-purple-400">{totalGroupsCount}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span>Total Chat Threads:</span>
                      <strong className="font-mono text-blue-400">{totalChatChannels}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span>Total Chat Messages:</span>
                      <strong className="font-mono text-purple-400">{totalMessagesCount}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1.5 border-b border-slate-800">
                      <span>Active Status Stories:</span>
                      <strong className="font-mono text-amber-400">{allStatusesList.length}</strong>
                    </div>
                  </div>

                  <button
                    onClick={handleExportFullDatabaseJson}
                    className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer transition-colors"
                  >
                    <Download size={16} />
                    <span>Download Full Database Snapshot (.JSON)</span>
                  </button>

                  <button
                    onClick={handlePurgeExpiredStatuses}
                    className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Trash2 size={15} className="text-amber-400" />
                    <span>Purge Expired Status Stories (&gt;24h)</span>
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ==================== ACCOUNT SECURITY & PASSWORD MODAL ==================== */}
      {securityModalUser && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <KeyRound size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-white truncate">
                    Account Security · @{securityModalUser.id}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {securityModalUser.displayName || securityModalUser.id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSecurityModalUser(null)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Credentials Info */}
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Registered Email</div>
                  <div className="font-mono text-slate-200 truncate">{securityModalUser.email || "N/A"}</div>
                </div>
                {securityModalUser.email && (
                  <button
                    onClick={() => handleCopy("email", securityModalUser.email)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0 cursor-pointer"
                    title="Copy email"
                  >
                    {copiedField === "email" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Firebase UID</div>
                  <div className="font-mono text-slate-300 text-[11px] truncate">{securityModalUser.uid}</div>
                </div>
                <button
                  onClick={() => handleCopy("uid", securityModalUser.uid)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0 cursor-pointer"
                  title="Copy UID"
                >
                  {copiedField === "uid" ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                </button>
              </div>

              {/* Password Field + Explanation */}
              <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] text-amber-400 uppercase font-bold">Account Password</div>
                    <div className="font-mono text-slate-200 mt-0.5">
                      {revealPasswordInfo ? "Protected · Firebase Auth Encrypted Hash" : "••••••••••••"}
                    </div>
                  </div>
                  <button
                    onClick={() => setRevealPasswordInfo(!revealPasswordInfo)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {revealPasswordInfo ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{revealPasswordInfo ? "Hide" : "Inspect"}</span>
                  </button>
                </div>

                {revealPasswordInfo && (
                  <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800">
                    TalkFussion uses Firebase Authentication, which stores passwords using irreversible cryptographic hashing. Plaintext passwords are never stored or readable. Use the reset button below to email a password recovery link to this user.
                  </p>
                )}
              </div>
            </div>

            {/* Security Actions */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => handleSendPasswordReset(securityModalUser)}
                disabled={!securityModalUser.email || sendingResetForUid === securityModalUser.uid}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Mail size={15} />
                <span>
                  {sendingResetForUid === securityModalUser.uid
                    ? "Sending Reset Link..."
                    : "Send Password Reset Email"}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleForceLogoutUser(securityModalUser)}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Power size={14} className="text-amber-400" />
                  <span>Force Sign Out</span>
                </button>

                <button
                  onClick={() => {
                    const target = securityModalUser;
                    setSecurityModalUser(null);
                    handleOpenBanModal(target);
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    securityModalUser.isBanned
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : "bg-red-950 text-red-400 border border-red-800"
                  }`}
                >
                  {securityModalUser.isBanned ? <UserCheck size={14} /> : <UserX size={14} />}
                  <span>{securityModalUser.isBanned ? "Unban User" : "Ban User"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DIRECT ADMIN WARNING MODAL ==================== */}
      {directWarnUser && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Bell size={16} className="text-amber-400" />
                Send Warning to @{directWarnUser.id}
              </h3>
              <button onClick={() => setDirectWarnUser(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSendDirectWarning} className="space-y-3">
              <textarea
                value={directWarnText}
                onChange={(e) => setDirectWarnText(e.target.value)}
                rows={3}
                placeholder="Type official admin warning message..."
                className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-amber-500 resize-none"
                required
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDirectWarnUser(null)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingDirectWarn || !directWarnText.trim()}
                  className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {isSendingDirectWarn ? "Sending..." : "Send Warning"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== BAN WITH REASON MODAL ==================== */}
      {banModalOpen && selectedUserForAction && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <AlertOctagon size={16} className="text-red-400" />
                {selectedUserForAction.isBanned ? "Unban Account" : "Ban Account"}
              </h3>
              <button onClick={() => setBanModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              {selectedUserForAction.isBanned
                ? `Restore access for @${selectedUserForAction.id} (${selectedUserForAction.displayName})?`
                : `Suspend account @${selectedUserForAction.id} (${selectedUserForAction.displayName}) from TalkFussion?`}
            </p>

            {!selectedUserForAction.isBanned && (
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Official Ban Reason
                </label>
                <input
                  type="text"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Reason for suspension..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-red-500"
                />
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setBanModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBanToggle}
                className={`flex-1 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  selectedUserForAction.isBanned
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {selectedUserForAction.isBanned ? "Confirm Unban" : "Confirm Ban"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT USER PROFILE MODAL ==================== */}
      {editModalOpen && selectedUserForAction && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white">
                Edit User @{selectedUserForAction.id}
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Bio / Status
                </label>
                <input
                  type="text"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setEditModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveUserEdit}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONFIRMATION MODAL ==================== */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <AlertTriangle size={16} className={confirmDialog.danger ? "text-red-400" : "text-amber-400"} />
                {confirmDialog.title}
              </h3>
              <button onClick={() => setConfirmDialog(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{confirmDialog.message}</p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setConfirmDialog(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await fn();
                }}
                className={`flex-1 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  confirmDialog.danger ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MEDIA LIGHTBOX MODAL ==================== */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewImageUrl(null)}
        >
          <button
            onClick={() => setPreviewImageUrl(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-white hover:bg-slate-700 cursor-pointer"
          >
            <X size={20} />
          </button>
          <img
            src={previewImageUrl}
            alt="Preview"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};

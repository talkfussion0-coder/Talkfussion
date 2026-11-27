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
  Play,
  Pause,
  ArrowRightLeft,
  Volume2,
  Image as ImageIcon,
  FileText,
  Sliders,
  Database,
  Check,
  LogOut,
  AlertOctagon,
  Clock,
  Sparkles
} from "lucide-react";
import {
  ref,
  get,
  set,
  push,
  onValue,
  remove,
  update,
  db,
  chatKey,
  formatTime
} from "../firebase";
import { ChatMessage, UserProfile } from "../types";

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  // Real Administrator Authentication (NO quick login)
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem("tf_admin_auth") === "true";
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    "chats" | "users" | "search" | "media" | "statuses" | "calls" | "broadcast" | "database"
  >("chats");

  // Global loaded data
  const [usersMap, setUsersMap] = useState<Record<string, any>>({});
  const [idsMap, setIdsMap] = useState<Record<string, any>>({});
  const [chatsMap, setChatsMap] = useState<Record<string, Record<string, ChatMessage>>>({});
  const [statusesMap, setStatusesMap] = useState<Record<string, Record<string, any>>>({});
  const [callsMap, setCallsMap] = useState<Record<string, any>>({});
  const [presenceMap, setPresenceMap] = useState<Record<string, any>>({});
  const [systemConfig, setSystemConfig] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);

  // Chat Inspection State
  const [selectedChatKey, setSelectedChatKey] = useState<string | null>(null);
  const [chatSearchQuery, setChatSearchQuery] = useState("");
  const [pickerUserA, setPickerUserA] = useState("");
  const [pickerUserB, setPickerUserB] = useState("");
  const [adminNoticeText, setAdminNoticeText] = useState("");
  const [isSendingNotice, setIsSendingNotice] = useState(false);

  // User Management State
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [selectedUserForAction, setSelectedUserForAction] = useState<any | null>(null);
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [banReason, setBanReason] = useState("Violation of community terms");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState("");
  const [editBio, setEditBio] = useState("");

  // Global Message Audit Search
  const [globalSearchTerm, setGlobalSearchTerm] = useState("");

  // Broadcast & Maintenance State
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [isSendingBroadcast, setIsSendingBroadcast] = useState(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState("");
  const [maintenanceModeActive, setMaintenanceModeActive] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("System under maintenance. We will be back shortly.");

  // Audio player state
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);

  // Load all platform data
  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [uSnap, iSnap, cSnap, sSnap, callSnap, pSnap, sysSnap] = await Promise.all([
        get(ref(db, "users")),
        get(ref(db, "ids")),
        get(ref(db, "chats")),
        get(ref(db, "statuses")),
        get(ref(db, "calls")),
        get(ref(db, "status")),
        get(ref(db, "system")),
      ]);

      setUsersMap(uSnap.val() || {});
      setIdsMap(iSnap.val() || {});
      setChatsMap(cSnap.val() || {});
      setStatusesMap(sSnap.val() || {});
      setCallsMap(callSnap.val() || {});
      setPresenceMap(pSnap.val() || {});

      const sys = sysSnap.val() || {};
      setSystemConfig(sys);
      setMaintenanceModeActive(sys?.maintenance?.active || false);
      if (sys?.maintenance?.message) setMaintenanceMessage(sys.maintenance.message);
    } catch (err: any) {
      console.error("Admin data load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      loadAllData();

      // Real-time synchronization
      const unsubUsers = onValue(ref(db, "users"), (snap) => setUsersMap(snap.val() || {}));
      const unsubChats = onValue(ref(db, "chats"), (snap) => setChatsMap(snap.val() || {}));
      const unsubStatuses = onValue(ref(db, "statuses"), (snap) => setStatusesMap(snap.val() || {}));
      const unsubCalls = onValue(ref(db, "calls"), (snap) => setCallsMap(snap.val() || {}));
      const unsubPresence = onValue(ref(db, "status"), (snap) => setPresenceMap(snap.val() || {}));
      const unsubSystem = onValue(ref(db, "system"), (snap) => {
        const sys = snap.val() || {};
        setSystemConfig(sys);
        setMaintenanceModeActive(sys?.maintenance?.active || false);
      });

      return () => {
        unsubUsers();
        unsubChats();
        unsubStatuses();
        unsubCalls();
        unsubPresence();
        unsubSystem();
      };
    }
  }, [isOpen, isAuthenticated]);

  // Real Admin Login Handler
  // Requirements: username = "admin", password = "Rock@Cracked@633"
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
    }, 300);
  };

  // Secure Logout
  const handleAdminLogout = () => {
    sessionStorage.removeItem("tf_admin_auth");
    sessionStorage.removeItem("tf_admin_user");
    setIsAuthenticated(false);
    setSelectedChatKey(null);
  };

  // Resolve user info from UID or Chat ID
  const resolveUser = (identifier: string) => {
    if (!identifier) return { name: "Unknown", id: "UNKNOWN", avatar: null, email: "", uid: "" };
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
      if (u.id === identifier) {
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
    return { name: identifier, id: identifier, avatar: null, email: "", uid: identifier, bio: "", isBanned: false };
  };

  // Parse chat threads into structured objects
  const parsedThreads = useMemo(() => {
    return Object.entries(chatsMap).map(([key, msgsObj]) => {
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
    }).sort((a, b) => b.lastMessageTime - a.lastMessageTime);
  }, [chatsMap, usersMap]);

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
      alert("Please select two different users to inspect their conversation.");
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
  const handleDeleteMessage = async (msgId: string) => {
    if (!selectedChatKey) return;
    if (confirm("Delete this message permanently from the chat? Both participants will no longer see it.")) {
      await remove(ref(db, `chats/${selectedChatKey}/${msgId}`));
    }
  };

  // Clear entire conversation
  const handleClearEntireChat = async () => {
    if (!selectedChatKey) return;
    if (confirm("⚠️ Are you sure you want to completely erase this entire conversation between the two users?")) {
      await remove(ref(db, `chats/${selectedChatKey}`));
      alert("Conversation cleared successfully.");
    }
  };

  // Inject Admin Notice / Intervention into the conversation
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
    } catch (err: any) {
      alert("Failed to inject admin notice: " + err.message);
    } finally {
      setIsSendingNotice(false);
    }
  };

  // Export transcript between two people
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
  };

  // Global Message Search across ALL conversation threads in database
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

  // Platform Media Vault (all images & voice notes across chats)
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
  };

  // Delete User Account
  const handleDeleteUserAccount = async (uid: string, id: string) => {
    if (confirm(`⚠️ Permanently delete user @${id}? This will remove their user record and free their Chat ID.`)) {
      await remove(ref(db, `users/${uid}`));
      if (id) await remove(ref(db, `ids/${id}`));
      alert(`User @${id} has been removed.`);
    }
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
  };

  // Download Complete Database Backup Snapshot (JSON)
  const handleExportFullDatabaseJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      platform: "TalkFussion SuperAdmin Backup",
      users: usersMap,
      ids: idsMap,
      chats: chatsMap,
      statuses: statusesMap,
      calls: callsMap,
      system: systemConfig,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TalkFussion_DB_Backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Delete violating status story
  const handleDeleteStatus = async (userUid: string, statusId: string) => {
    if (confirm("Delete this status story permanently from the platform?")) {
      await remove(ref(db, `statuses/${userUid}/${statusId}`));
    }
  };

  // Terminate active call
  const handleTerminateCall = async (callId: string) => {
    if (confirm("Forcefully terminate this call?")) {
      await update(ref(db, `calls/${callId}`), { status: "ended" });
      setTimeout(() => remove(ref(db, `calls/${callId}`)), 1000);
    }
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
    } catch (err: any) {
      alert("Failed to send broadcast: " + err.message);
    } finally {
      setIsSendingBroadcast(false);
    }
  };

  // Filtered users list
  const filteredUsers = useMemo(() => {
    const list = Object.entries(usersMap).map(([uid, u]) => ({ uid, ...u }));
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
  }, [usersMap, userSearchQuery]);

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

  // Active voice calls list
  const activeCallsList = useMemo(() => {
    return Object.entries(callsMap).map(([id, c]: [string, any]) => {
      const rawStatus = typeof c?.status === "string" ? c.status : c?.status?.status;
      return {
        id,
        caller: resolveUser(c.callerUid),
        receiver: resolveUser(c.receiverUid),
        status: rawStatus || "unknown",
        timestamp: c.timestamp || 0,
      };
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [callsMap, usersMap]);

  // Metrics
  const totalUsersCount = Object.keys(usersMap).length;
  const totalChatChannels = Object.keys(chatsMap).length;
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col font-sans select-text">
      {/* ==================== TOP NAVIGATION HEADER ==================== */}
      <header className="px-5 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between shadow-xl shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 via-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-red-600/30">
            <Shield size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base tracking-tight text-white">
                TalkFussion SuperAdmin Control Center
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950/80 text-red-400 border border-red-500/30 uppercase tracking-wider">
                Root Admin
              </span>
              {maintenanceModeActive && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/80 text-amber-400 border border-amber-500/30 animate-pulse">
                  Maintenance Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
              Connected to Firebase RTDB · Live Oversight
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated && (
            <>
              <button
                onClick={loadAllData}
                disabled={isLoading}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer text-xs flex items-center gap-1.5"
                title="Refresh all data"
              >
                <RefreshCw size={15} className={isLoading ? "animate-spin text-emerald-400" : ""} />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                onClick={handleAdminLogout}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Lock Console / Sign Out"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Lock</span>
              </button>
            </>
          )}

          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-red-600/20"
          >
            <X size={16} />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* ==================== REAL LOGIN SCREEN (NO QUICK LOGIN) ==================== */}
      {!isAuthenticated ? (
        <div className="flex-1 flex items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
          <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/30 mx-auto flex items-center justify-center shadow-lg shadow-red-500/10">
              <Lock size={32} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-white mb-2">Admin Portal Authentication</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Authorized credentials required to inspect private chats, moderate user accounts, and control system maintenance.
              </p>
            </div>

            <form onSubmit={handleRealLogin} className="space-y-4 text-left">
              {/* Username Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Admin Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs outline-none focus:border-red-500"
                  required
                  autoFocus
                />
              </div>

              {/* Password Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Master Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs outline-none focus:border-red-500 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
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
          {/* NAVIGATION SIDEBAR */}
          <nav className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex md:flex-col shrink-0 overflow-x-auto md:overflow-y-auto">
            {/* Live Platform Stats */}
            <div className="hidden md:block p-4 border-b border-slate-800 bg-slate-950/40">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Live Status
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-emerald-400">{totalUsersCount}</div>
                  <div className="text-[10px] text-slate-400">Total Users</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-blue-400">{totalChatChannels}</div>
                  <div className="text-[10px] text-slate-400">Active Chats</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-amber-400">{onlineUsersCount}</div>
                  <div className="text-[10px] text-slate-400">Online Now</div>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800">
                  <div className="text-lg font-bold text-purple-400">{totalMessagesCount}</div>
                  <div className="text-[10px] text-slate-400">Messages</div>
                </div>
              </div>
            </div>

            {/* Nav Menu */}
            <div className="flex md:flex-col p-2 gap-1 flex-1">
              <button
                onClick={() => setActiveTab("chats")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "chats"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <MessageSquare size={16} />
                <span className="truncate">Chats Between Users</span>
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                  {totalChatChannels}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("users")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "users"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Users size={16} />
                <span className="truncate">User Moderation & Bans</span>
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                  {totalUsersCount}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("search")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "search"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Search size={16} />
                <span className="truncate">Global Message Audit</span>
              </button>

              <button
                onClick={() => setActiveTab("media")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "media"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <ImageIcon size={16} />
                <span className="truncate">Platform Media Vault</span>
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                  {allMediaVault.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("statuses")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "statuses"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Radio size={16} />
                <span className="truncate">Status Stories</span>
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                  {allStatusesList.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("calls")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "calls"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Phone size={16} />
                <span className="truncate">Voice Calls Monitor</span>
                <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-mono">
                  {activeCallsList.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab("broadcast")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "broadcast"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <AlertTriangle size={16} />
                <span className="truncate">Broadcast & Maintenance</span>
              </button>

              <button
                onClick={() => setActiveTab("database")}
                className={`flex-1 md:flex-initial flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === "database"
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Database size={16} />
                <span className="truncate">Database Backup</span>
              </button>
            </div>
          </nav>

          {/* MAIN CONTENT WORKSPACE */}
          <main className="flex-1 flex flex-col overflow-hidden bg-slate-950">
            {/* ======================================================== */}
            {/* TAB 1: CHATS BETWEEN TWO PEOPLE (CORE FEATURE)           */}
            {/* ======================================================== */}
            {activeTab === "chats" && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Left Panel: Conversation List & Custom Two-Person Picker */}
                <div className="w-full md:w-80 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
                  {/* Two-User Matchmaker Inspector Bar */}
                  <div className="p-3 bg-slate-950 border-b border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ArrowRightLeft size={13} />
                      Inspect Any Two Users
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={pickerUserA}
                        onChange={(e) => setPickerUserA(e.target.value)}
                        className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 outline-none"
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
                        className="px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 outline-none"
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
                      className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Inspect Their Chat</span>
                    </button>
                  </div>

                  {/* Filter Search */}
                  <div className="p-3 border-b border-slate-800">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        placeholder="Search conversation by name, @ID..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                      />
                    </div>
                  </div>

                  {/* Conversation List */}
                  <div className="flex-1 overflow-y-auto divide-y divide-slate-800">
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
                            <div className="flex items-center justify-between mb-1">
                              <div className="font-bold text-xs text-white truncate max-w-[170px] flex items-center gap-1">
                                <span>{thread.p1.name}</span>
                                <span className="text-slate-500 text-[10px]">↔</span>
                                <span>{thread.p2.name}</span>
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono">
                                {thread.lastMessageTime ? formatTime(thread.lastMessageTime) : ""}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span className="truncate max-w-[180px]">
                                {thread.lastMessageText}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-emerald-400">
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
                <div className="flex-1 flex flex-col bg-slate-950 overflow-hidden">
                  {activeThread ? (
                    <>
                      {/* Thread Top Bar */}
                      <div className="p-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-md shrink-0">
                        <div className="flex items-center gap-4">
                          {/* Participant 1 */}
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs text-white overflow-hidden shadow">
                              {activeThread.p1.avatar ? (
                                <img src={activeThread.p1.avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                activeThread.p1.name.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-white">{activeThread.p1.name}</div>
                              <div className="text-[10px] text-slate-400">@{activeThread.p1.id}</div>
                            </div>
                          </div>

                          <div className="p-1.5 rounded-full bg-slate-800 text-amber-400 font-bold text-xs">
                            ↔
                          </div>

                          {/* Participant 2 */}
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs text-white overflow-hidden shadow">
                              {activeThread.p2.avatar ? (
                                <img src={activeThread.p2.avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                activeThread.p2.name.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-white">{activeThread.p2.name}</div>
                              <div className="text-[10px] text-slate-400">@{activeThread.p2.id}</div>
                            </div>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={handleExportTranscript}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Export chat transcript"
                          >
                            <Download size={14} />
                            <span>Export Transcript</span>
                          </button>

                          <button
                            onClick={handleClearEntireChat}
                            className="px-2.5 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-400 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Erase all messages between these users"
                          >
                            <Trash2 size={14} />
                            <span>Clear Conversation</span>
                          </button>
                        </div>
                      </div>

                      {/* Chat Messages Log */}
                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        <div className="text-center py-1">
                          <span className="px-3 py-1 rounded-full text-[10px] bg-slate-900 text-slate-400 border border-slate-800 font-mono">
                            Conversation Key: {activeThread.key} · {activeThread.messages.length} Total Messages
                          </span>
                        </div>

                        {activeThread.messages.length === 0 ? (
                          <div className="py-20 text-center text-slate-500 text-xs">
                            No messages recorded yet between these two participants.
                          </div>
                        ) : (
                          activeThread.messages.map((m) => {
                            const isP1 = m.senderUid === activeThread.p1.uid;
                            return (
                              <div
                                key={m.id}
                                className={`flex items-start gap-2 max-w-2xl ${
                                  m.isAdminIntervention
                                    ? "mx-auto w-full max-w-xl"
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
                                  className={`p-3 rounded-2xl text-xs space-y-1.5 relative group shadow-md ${
                                    m.isAdminIntervention
                                      ? "bg-red-950/60 border border-red-500/50 text-red-200 w-full"
                                      : isP1
                                      ? "bg-emerald-950/70 border border-emerald-600/30 text-emerald-100"
                                      : "bg-slate-800 border border-slate-700 text-slate-200"
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-[10px] font-bold opacity-75 gap-3">
                                    <span className="flex items-center gap-1">
                                      {m.senderName}
                                      {m.isAdminIntervention && (
                                        <span className="px-1.5 py-0.2 rounded bg-red-600 text-white font-mono text-[9px]">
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
                                        className="max-h-48 object-cover cursor-pointer hover:scale-105 transition-transform"
                                        onClick={() => window.open(m.imageUrl, "_blank")}
                                      />
                                    </div>
                                  )}

                                  {m.audioUrl && (
                                    <div className="flex items-center gap-2 p-2 rounded-xl bg-black/40 border border-white/10 my-1">
                                      <audio controls src={m.audioUrl} className="h-8 w-60" />
                                    </div>
                                  )}

                                  {m.text && (
                                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                                      {m.text}
                                    </p>
                                  )}

                                  <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[10px] text-slate-400">
                                    <span>
                                      {m.read
                                        ? `Read ${m.readAt ? `at ${formatTime(m.readAt)}` : ""}`
                                        : "Delivered (Unread)"}
                                    </span>

                                    <button
                                      onClick={() => handleDeleteMessage(m.id)}
                                      className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-950/60 transition-colors cursor-pointer flex items-center gap-1 opacity-0 group-hover:opacity-100"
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
                        className="p-3 bg-slate-900 border-t border-slate-800 flex gap-2 items-center shrink-0"
                      >
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-red-950/80 border border-red-500/30 rounded-xl text-red-400 text-[11px] font-bold">
                          <Shield size={14} />
                          <span className="hidden sm:inline">Admin Notice:</span>
                        </div>
                        <input
                          type="text"
                          value={adminNoticeText}
                          onChange={(e) => setAdminNoticeText(e.target.value)}
                          placeholder="Inject official admin message into this conversation..."
                          className="flex-1 px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                        />
                        <button
                          type="submit"
                          disabled={isSendingNotice || !adminNoticeText.trim()}
                          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-red-600/30 cursor-pointer"
                        >
                          <Send size={14} />
                          <span>Send Notice</span>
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
                        Choose any conversation thread from the left or use the top matchmaker to pick any two users
                        and read their full chat transcript, delete messages, or issue official administrator notices.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 2: USER MANAGEMENT & BAN SYSTEM                      */}
            {/* ======================================================== */}
            {activeTab === "users" && (
              <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <Users size={20} className="text-red-400" />
                      Platform Users & Accounts ({filteredUsers.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      View all registered accounts, ban or suspend offenders with official reasons, and edit profiles.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-72">
                    <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      placeholder="Search users by name, email, Chat ID..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                {/* Users Table */}
                <div className="flex-1 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                        <th className="p-3">User</th>
                        <th className="p-3">Chat ID</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Registered</th>
                        <th className="p-3 text-right">Moderation Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredUsers.map((u) => {
                        const isOnline = presenceMap[u.uid]?.state === "online";

                        return (
                          <tr key={u.uid} className="hover:bg-slate-800/40 transition-colors">
                            {/* User Avatar & Name */}
                            <td className="p-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-700 flex items-center justify-center font-bold text-xs text-white shrink-0">
                                  {u.avatar ? (
                                    <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    (u.displayName || u.id || "??").slice(0, 2).toUpperCase()
                                  )}
                                </div>
                                <div className="truncate max-w-[150px]">
                                  <div className="font-bold text-white flex items-center gap-1.5">
                                    <span>{u.displayName || u.id}</span>
                                    {u.isBanned && (
                                      <span className="px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-800 text-[9px] font-mono">
                                        BANNED
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {u.isBanned ? `Reason: ${u.banReason || "Policy violation"}` : (u.bio || "No bio")}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Chat ID */}
                            <td className="p-3 font-mono text-emerald-400 font-semibold">
                              @{u.id}
                            </td>

                            {/* Email */}
                            <td className="p-3 text-slate-300 font-mono text-[11px]">
                              {u.email || "N/A"}
                            </td>

                            {/* Online / Offline Status */}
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

                            {/* Created At */}
                            <td className="p-3 text-slate-400 text-[11px] font-mono">
                              {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "Active"}
                            </td>

                            {/* Actions */}
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Edit Profile */}
                                <button
                                  onClick={() => handleOpenEditUser(u)}
                                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                                  title="Edit display name or bio"
                                >
                                  Edit
                                </button>

                                {/* Ban / Unban with Reason */}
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

                                {/* Delete Account */}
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
            {/* TAB 3: GLOBAL MESSAGE CONTENT AUDIT / SEARCH             */}
            {/* ======================================================== */}
            {activeTab === "search" && (
              <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Search size={20} className="text-red-400" />
                    Global Message Audit & Keyword Search
                  </h2>
                  <p className="text-xs text-slate-400">
                    Scan across ALL conversations in the entire database simultaneously for keywords, sensitive content, or terms.
                  </p>
                </div>

                <div className="relative">
                  <Search size={16} className="absolute left-4 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={globalSearchTerm}
                    onChange={(e) => setGlobalSearchTerm(e.target.value)}
                    placeholder="Search any phrase, phone number, link, or word across all user chats..."
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-sm text-white placeholder-slate-500 outline-none focus:border-red-500 shadow-xl"
                  />
                </div>

                <div className="flex-1 overflow-y-auto space-y-2">
                  {!globalSearchTerm.trim() ? (
                    <div className="py-20 text-center text-slate-500 text-xs">
                      Type a keyword above to search all chat messages in the database.
                    </div>
                  ) : globalSearchResults.length === 0 ? (
                    <div className="py-20 text-center text-slate-500 text-xs">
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
                          className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between gap-4 hover:border-slate-700 transition-colors"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-white">{res.message.senderName}</span>
                              <span className="text-slate-500">in chat between</span>
                              <span className="text-emerald-400 font-semibold">@{res.thread.p1.id}</span>
                              <span className="text-slate-500">↔</span>
                              <span className="text-blue-400 font-semibold">@{res.thread.p2.id}</span>
                              <span className="text-slate-500 text-[10px]">
                                • {new Date(res.message.ts).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-200 bg-slate-950 p-2.5 rounded-xl border border-slate-800 font-mono">
                              {res.message.text}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => {
                                setSelectedChatKey(res.threadKey);
                                setActiveTab("chats");
                              }}
                              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                            >
                              Jump to Chat
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm("Delete this message from the database?")) {
                                  await remove(ref(db, `chats/${res.threadKey}/${res.message.id}`));
                                }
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
              <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <ImageIcon size={20} className="text-red-400" />
                    Platform Media Vault ({allMediaVault.length} files)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Audit all shared photos and voice notes across conversations. Delete violating media files with one click.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {allMediaVault.length === 0 ? (
                    <div className="col-span-full py-20 text-center text-slate-500 text-xs">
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
                              onClick={() => window.open(item.url, "_blank")}
                            />
                          </div>
                        ) : (
                          <div className="h-32 bg-slate-950 flex flex-col items-center justify-center p-3 text-center space-y-2">
                            <Volume2 size={28} className="text-emerald-400" />
                            <audio controls src={item.url} className="w-full h-8" />
                          </div>
                        )}

                        <div className="p-2 text-[10px] text-slate-400 space-y-0.5">
                          <div className="font-bold text-white truncate">{item.sender}</div>
                          <div className="truncate">@{item.thread.p1.id} ↔ @{item.thread.p2.id}</div>
                          <div className="text-[9px] text-slate-500">{new Date(item.ts).toLocaleDateString()}</div>
                        </div>

                        <button
                          onClick={async () => {
                            if (confirm("Delete this media file from the chat?")) {
                              await remove(ref(db, `chats/${item.threadKey}/${item.message.id}`));
                            }
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow"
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
              <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Radio size={20} className="text-red-400" />
                    Status Stories Moderation ({allStatusesList.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Inspect 24-hour status stories posted by users and remove inappropriate media or text.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {allStatusesList.length === 0 ? (
                    <div className="col-span-full py-20 text-center text-slate-500 text-xs">
                      No active status stories currently on the platform.
                    </div>
                  ) : (
                    allStatusesList.map((st) => (
                      <div
                        key={st.statusId}
                        className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-lg"
                      >
                        <div className="p-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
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
                          <span className="text-[10px] text-slate-500 font-mono">{formatTime(st.ts)}</span>
                        </div>

                        <div
                          className="flex-1 min-h-[160px] p-4 flex items-center justify-center text-center relative"
                          style={{
                            background: st.bg || "#10b981",
                            color: "#ffffff",
                          }}
                        >
                          {st.image ? (
                            <img
                              src={st.image}
                              alt="status"
                              className="w-full h-40 object-cover rounded-xl"
                            />
                          ) : (
                            <p className="font-bold text-sm leading-relaxed whitespace-pre-wrap">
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
                            className="px-2.5 py-1 rounded-lg bg-red-950 hover:bg-red-900 text-red-400 border border-red-800 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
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
            {/* TAB 6: VOICE CALLS MONITOR                               */}
            {/* ======================================================== */}
            {activeTab === "calls" && (
              <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Phone size={20} className="text-red-400" />
                    Real-time Voice Calls Monitor ({activeCallsList.length})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Live supervision of WebRTC audio calls between platform users.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
                  {activeCallsList.length === 0 ? (
                    <div className="py-20 text-center text-slate-500 text-xs">
                      No active voice calls in the system.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800">
                      {activeCallsList.map((call) => (
                        <div key={call.id} className="p-4 flex items-center justify-between hover:bg-slate-800/40">
                          <div className="flex items-center gap-4">
                            <div className="p-3 rounded-xl bg-slate-800 text-emerald-400">
                              <Volume2 size={20} />
                            </div>

                            <div>
                              <div className="font-bold text-sm text-white flex items-center gap-2">
                                <span>{call.caller.name} (@{call.caller.id})</span>
                                <span className="text-slate-500">📞 calling</span>
                                <span>{call.receiver.name} (@{call.receiver.id})</span>
                              </div>
                              <div className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                                <span>Status: <strong className="text-emerald-400 uppercase">{call.status}</strong></span>
                                <span>•</span>
                                <span>Started: {new Date(call.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleTerminateCall(call.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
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
            {/* TAB 7: BROADCAST & MAINTENANCE CONTROL                   */}
            {/* ======================================================== */}
            {activeTab === "broadcast" && (
              <div className="flex-1 flex flex-col overflow-y-auto p-6 max-w-2xl mx-auto w-full space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <AlertTriangle size={20} className="text-amber-400" />
                    Platform Broadcast & Maintenance
                  </h2>
                  <p className="text-xs text-slate-400">
                    Send global messages or toggle site-wide maintenance banners.
                  </p>
                </div>

                {/* Maintenance Mode Controller */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-white flex items-center gap-2">
                        <Sliders size={16} className="text-amber-400" />
                        System Maintenance Banner
                      </h3>
                      <p className="text-xs text-slate-400">
                        Displays an active warning alert banner at the top of all user screens.
                      </p>
                    </div>

                    <button
                      onClick={handleToggleMaintenance}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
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

                {/* Global Announcement Form */}
                {broadcastSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle size={18} />
                    <span>{broadcastSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleSendBroadcast} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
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
                      className="w-full p-4 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-red-500 resize-none"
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
              </div>
            )}

            {/* ======================================================== */}
            {/* TAB 8: DATABASE BACKUP & JSON EXPORT                     */}
            {/* ======================================================== */}
            {activeTab === "database" && (
              <div className="flex-1 flex flex-col overflow-y-auto p-6 max-w-xl mx-auto w-full space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Database size={20} className="text-purple-400" />
                    Database Snapshot & Backup
                  </h2>
                  <p className="text-xs text-slate-400">
                    Download an offline JSON archival snapshot of the entire Firebase Realtime Database.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                  <div className="space-y-2 text-xs text-slate-300">
                    <div className="flex items-center justify-between py-1 border-b border-slate-800">
                      <span>Total Registered Users:</span>
                      <strong className="font-mono text-emerald-400">{totalUsersCount}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-800">
                      <span>Total Chat Threads:</span>
                      <strong className="font-mono text-blue-400">{totalChatChannels}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-800">
                      <span>Total Chat Messages:</span>
                      <strong className="font-mono text-purple-400">{totalMessagesCount}</strong>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-800">
                      <span>Active Status Stories:</span>
                      <strong className="font-mono text-amber-400">{allStatusesList.length}</strong>
                    </div>
                  </div>

                  <button
                    onClick={handleExportFullDatabaseJson}
                    className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer transition-colors"
                  >
                    <Download size={16} />
                    <span>Download Full Database Snapshot (.JSON)</span>
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ==================== BAN WITH REASON MODAL ==================== */}
      {banModalOpen && selectedUserForAction && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <AlertOctagon size={16} className="text-red-400" />
                {selectedUserForAction.isBanned ? "Unban Account" : "Ban Account"}
              </h3>
              <button onClick={() => setBanModalOpen(false)} className="text-slate-400 hover:text-white">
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
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBanToggle}
                className={`flex-1 py-2 rounded-xl text-white text-xs font-bold ${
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-sm text-white">
                Edit User @{selectedUserForAction.id}
              </h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-white">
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
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveUserEdit}
                className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  auth,
  db,
  ref,
  set,
  get,
  serverTimestamp,
  sanitizeId
} from "../firebase";
import { Moon, Sun, Lock, Mail, User as UserIcon, Shield, Eye, EyeOff, KeyRound, ArrowRight } from "lucide-react";

interface AuthScreenProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onOpenAdmin?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isDarkMode,
  onToggleTheme,
  onOpenAdmin,
}) => {
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [identifier, setIdentifier] = useState(""); // Email or Chat ID
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [chatId, setChatId] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = identifier.trim();
    if (!cleanInput || !password) {
      setErrorMsg("Please enter your Email or Chat ID and password.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      let targetEmail = cleanInput.toLowerCase();

      // If user typed a Chat ID instead of an email (does not contain '@')
      if (!cleanInput.includes("@")) {
        const targetId = sanitizeId(cleanInput);
        const idSnap = await get(ref(db, `ids/${targetId}`));
        let foundEmail = "";

        if (idSnap.exists()) {
          const uid = idSnap.val().uid;
          const uSnap = await get(ref(db, `users/${uid}`));
          if (uSnap.exists() && uSnap.val().email) {
            foundEmail = uSnap.val().email;
          }
        }

        // Fallback: search users table by id
        if (!foundEmail) {
          const usersSnap = await get(ref(db, "users"));
          const allUsers = usersSnap.val() || {};
          for (const [uid, u] of Object.entries(allUsers) as [string, any][]) {
            if (u && u.id && u.id.toUpperCase() === targetId && u.email) {
              foundEmail = u.email;
              // heal mapping
              set(ref(db, `ids/${targetId}`), { uid, createdAt: Date.now() }).catch(() => {});
              break;
            }
          }
        }

        if (foundEmail) {
          targetEmail = foundEmail.toLowerCase();
        } else {
          setErrorMsg(`Could not find an account with Chat ID "${targetId}". Please enter your full registered email.`);
          setIsLoading(false);
          return;
        }
      }

      await signInWithEmailAndPassword(auth, targetEmail, password);
      // Auth observer in App.tsx handles state synchronization
    } catch (err: any) {
      console.error("Login failure:", err);
      const code = err.code || "";
      if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
        setErrorMsg("Incorrect password or email. Please check your credentials.");
      } else if (code === "auth/user-not-found") {
        setErrorMsg("No account found with this email or Chat ID. Please click Sign Up.");
      } else if (code === "auth/invalid-email") {
        setErrorMsg("Invalid email format. Please enter a valid email address.");
      } else if (code === "auth/too-many-requests") {
        setErrorMsg("Too many attempts. Please wait a few seconds and try again.");
      } else {
        setErrorMsg(err.message ? err.message.replace("Firebase: ", "") : "Sign in failed.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = sanitizeId(chatId.trim());
    const cleanEmail = signupEmail.trim().toLowerCase();

    if (cleanId.length < 3) {
      setErrorMsg("Chat ID must be at least 3 characters (letters, numbers, underscores).");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      // Check if Chat ID already taken
      const idSnap = await get(ref(db, `ids/${cleanId}`));
      if (idSnap.exists()) {
        setErrorMsg(`Chat ID "${cleanId}" is already taken. Please choose another.`);
        setIsLoading(false);
        return;
      }

      // Check users table for duplicate ID as well
      const usersSnap = await get(ref(db, "users"));
      const allUsers = usersSnap.val() || {};
      for (const u of Object.values(allUsers) as any[]) {
        if (u && u.id && u.id.toUpperCase() === cleanId) {
          setErrorMsg(`Chat ID "${cleanId}" is already in use.`);
          setIsLoading(false);
          return;
        }
      }

      // Create user in Firebase Auth
      const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const uid = userCred.user.uid;

      // Save mapping and user record to RTDB
      await set(ref(db, `ids/${cleanId}`), { uid, createdAt: Date.now() });
      await set(ref(db, `users/${uid}`), {
        id: cleanId,
        email: cleanEmail,
        displayName: cleanId,
        bio: "Hey there! I am using TalkFussion.",
        avatar: null,
        createdAt: Date.now(),
      });

      setSuccessMsg("Account created successfully! Logging you in...");
    } catch (err: any) {
      console.error("Signup error:", err);
      const code = err.code || "";
      if (code === "auth/email-already-in-use") {
        setErrorMsg("This email is already registered. Please log in or reset your password.");
      } else if (code === "auth/invalid-email") {
        setErrorMsg("Invalid email format.");
      } else if (code === "auth/weak-password") {
        setErrorMsg("Password is too weak. Please use at least 6 characters.");
      } else {
        setErrorMsg(err.message ? err.message.replace("Firebase: ", "") : "Sign up failed.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = resetEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      setErrorMsg("Please enter a valid email address to receive reset instructions.");
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, clean);
      setSuccessMsg(`Password reset instructions sent to ${clean}. Please check your inbox.`);
      setIsResetOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message ? err.message.replace("Firebase: ", "") : "Failed to send reset email.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#d1d7db] dark:bg-[#0c1317] relative select-none">
      {/* Theme toggle in corner */}
      <button
        onClick={onToggleTheme}
        className="absolute top-6 right-6 p-3 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-md hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        title="Toggle Theme"
      >
        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="w-full max-w-sm bg-white dark:bg-[#111b21] rounded-2xl shadow-2xl p-7 border border-slate-200 dark:border-[#2a3942] space-y-5">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo_talkfussion.jpg"
            alt="TalkFussion Logo"
            className="w-18 h-18 rounded-2xl object-cover shadow-lg mb-2.5 ring-4 ring-emerald-500/20"
          />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            TalkFussion
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 uppercase tracking-widest font-semibold">
            Communicate & Connect
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 dark:bg-[#202c33] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              tab === "login"
                ? "bg-white dark:bg-[#111b21] text-emerald-600 dark:text-emerald-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signup");
              setErrorMsg("");
              setSuccessMsg("");
            }}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              tab === "signup"
                ? "bg-white dark:bg-[#111b21] text-emerald-600 dark:text-emerald-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-medium text-center">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-medium text-center">
            {successMsg}
          </div>
        )}

        {/* Login Form */}
        {tab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Email Address or Chat ID
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com or ROCK"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500 transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(identifier.includes("@") ? identifier : "");
                    setIsResetOpen(true);
                  }}
                  className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500 transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Signing in..." : "Secure Log In"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        ) : (
          /* Signup Form */
          <form onSubmit={handleSignup} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Unique Chat ID
              </label>
              <div className="relative">
                <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder="e.g. JOHN123"
                  maxLength={20}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500 uppercase transition-colors"
                  required
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Your unique handle for contacts to find you
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500 transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500 transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm shadow-md shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Creating account..." : "Create Account"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {/* Forgot Password Modal */}
        {isResetOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white dark:bg-[#111b21] rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-[#2a3942] space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <KeyRound size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Reset Password</h3>
                  <p className="text-xs text-slate-400">Receive a recovery link via email</p>
                </div>
              </div>

              <form onSubmit={handlePasswordReset} className="space-y-3">
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2a3942] bg-slate-50 dark:bg-[#202c33] text-slate-900 dark:text-slate-100 text-sm outline-none focus:border-emerald-500"
                  required
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsResetOpen(false)}
                    className="flex-1 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  >
                    Send Email
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-[#2a3942]">
          <span>TalkFussion Realtime Network</span>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-red-500 hover:text-red-400 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Shield size={12} />
              <span>Admin Portal</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

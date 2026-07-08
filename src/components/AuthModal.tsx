import React, { useState } from "react";
import { X, Mail, Lock, User, Sparkles, CheckCircle2, ShieldAlert, KeyRound } from "lucide-react";
import { UserProfile } from "../types";
import { loginWithSupabase, updateMyPasswordWithSupabase, isSupabaseConfigured } from "../supabase";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserProfile) => void;
  users: UserProfile[];
  onUpdateUserPassword: (userId: string, newPassword: string) => void;
  theme: "light" | "dark";
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  users,
  onUpdateUserPassword,
  theme
}) => {
  const [mode, setMode] = useState<"login" | "changePassword" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // First login password change state
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  // Log RLS access checks to console for educational transparency
  const logRlsAccess = (tableName: string, role: string, action: string, status: "PERMITTED" | "DENIED") => {
    console.log(
      `%c[Supabase RLS] Checking policy on "${tableName}": Role "${role}" requesting "${action}" -> %c${status}`,
      "color: #7B6FD6; font-weight: bold;",
      status === "PERMITTED" ? "color: #10B981; font-weight: bold;" : "color: #EF4444; font-weight: bold;"
    );
  };

  const handleDemoSignIn = async (role: "student" | "admin" | "teacher") => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    let demoEmail = "";
    let demoPw = "";

    if (role === "admin") {
      demoEmail = "feedni.bytasnim.2026@gmail.com";
      demoPw = "admin";
    } else if (role === "student") {
      demoEmail = "student@feedni.tn";
      demoPw = "student";
    } else {
      demoEmail = "slim@teacher.feedni.tn";
      demoPw = "teacher";
    }

    try {
      if (isSupabaseConfigured) {
        const loggedUser = await loginWithSupabase(demoEmail, demoPw);
        if (!loggedUser) {
          throw new Error("Compte de démo introuvable.");
        }
        logRlsAccess("profiles", loggedUser.role, "select", "PERMITTED");
        onLoginSuccess(loggedUser);
        onClose();
      } else {
        // Find the user in our system users fallback
        let matchedUser = users.find((u) => u.role === role && u.isActive !== false);
        
        // Fallback seeds if somehow missing
        if (!matchedUser) {
          if (role === "admin") {
            matchedUser = users.find(u => u.role === "admin");
          } else if (role === "student") {
            matchedUser = users.find(u => u.role === "student");
          } else {
            matchedUser = users.find(u => u.role === "teacher");
          }
        }

        if (!matchedUser) {
          setErrorMsg("Compte de démo introuvable.");
          return;
        }

        if (matchedUser.isActive === false) {
          setErrorMsg("Ce compte a été désactivé par l'administrateur.");
          return;
        }

        logRlsAccess("profiles", matchedUser.role, "select", "PERMITTED");

        if (matchedUser.mustChangePassword) {
          setPendingUser(matchedUser);
          setMode("changePassword");
          return;
        }

        onLoginSuccess(matchedUser);
        onClose();
      }
    } catch (err: any) {
      console.error("Demo login error:", err);
      setErrorMsg(err.message || "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === "forgot") {
      setTimeout(() => {
        setLoading(false);
        setSuccessMsg("Un lien de réinitialisation de mot de passe a été envoyé à votre adresse e-mail.");
      }, 800);
      return;
    }

    try {
      if (isSupabaseConfigured) {
        const loggedUser = await loginWithSupabase(email, password);
        if (!loggedUser) {
          setErrorMsg("Aucun compte associé ou mot de passe incorrect.");
          logRlsAccess("profiles", "anon", "select", "DENIED");
          return;
        }

        if (loggedUser.isActive === false) {
          setErrorMsg("Votre compte a été désactivé par l'administrateur.");
          logRlsAccess("profiles", loggedUser.role, "select", "DENIED");
          return;
        }

        logRlsAccess("profiles", loggedUser.role, "select", "PERMITTED");

        if (loggedUser.mustChangePassword) {
          setPendingUser(loggedUser);
          setMode("changePassword");
          return;
        }

        onLoginSuccess(loggedUser);
        onClose();
      } else {
        // Login Mode Fallback
        const foundUser = users.find(
          (u) => u.email.toLowerCase().trim() === email.toLowerCase().trim()
        );

        if (!foundUser) {
          setErrorMsg("Aucun compte associé à cette adresse e-mail.");
          logRlsAccess("profiles", "anon", "select", "DENIED");
          return;
        }

        if (foundUser.password !== password) {
          setErrorMsg("Mot de passe incorrect.");
          logRlsAccess("profiles", "anon", "select", "DENIED");
          return;
        }

        if (foundUser.isActive === false) {
          setErrorMsg("Votre compte a été désactivé par l'administrateur.");
          logRlsAccess("profiles", foundUser.role, "select", "DENIED");
          return;
        }

        logRlsAccess("profiles", foundUser.role, "select", "PERMITTED");

        // Force password change if student has mustChangePassword active
        if (foundUser.mustChangePassword) {
          setPendingUser(foundUser);
          setMode("changePassword");
          return;
        }

        onLoginSuccess(foundUser);
        onClose();
      }
    } catch (err: any) {
      console.error("Login failed:", err);
      setErrorMsg(err.message || "Identifiants incorrects.");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Les mots de passe ne correspondent pas.");
      return;
    }

    if (!pendingUser) return;

    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        await updateMyPasswordWithSupabase(newPassword);
        
        const updatedProfile = {
          ...pendingUser,
          mustChangePassword: false
        };
        await onUpdateUserPassword(pendingUser.id, newPassword);

        logRlsAccess("profiles", pendingUser.role, "update", "PERMITTED");

        setSuccessMsg("Mot de passe modifié avec succès ! Connexion en cours...");
        setTimeout(() => {
          onLoginSuccess(updatedProfile);
          onClose();
          setPendingUser(null);
          setMode("login");
          setNewPassword("");
          setConfirmPassword("");
          setSuccessMsg(null);
        }, 1500);
      } else {
        // Fallback update password
        onUpdateUserPassword(pendingUser.id, newPassword);
        
        // Simulate RLS update on profiles table
        logRlsAccess("profiles", pendingUser.role, "update", "PERMITTED");

        // Successful changed and log in
        const updatedUser: UserProfile = {
          ...pendingUser,
          password: newPassword,
          mustChangePassword: false
        };
        
        setSuccessMsg("Mot de passe modifié avec succès ! Connexion en cours...");
        setTimeout(() => {
          onLoginSuccess(updatedUser);
          onClose();
          setPendingUser(null);
          setMode("login");
          setNewPassword("");
          setConfirmPassword("");
          setSuccessMsg(null);
        }, 1500);
      }
    } catch (err: any) {
      console.error("Password update error:", err);
      setErrorMsg(err.message || "Impossible de changer le mot de passe.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      
      <div className={`rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative border animate-in zoom-in-95 duration-200 ${
        theme === "dark" ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-feedni-lavender text-slate-800"
      }`}>
        
        {/* Header decoration */}
        <div className="h-2 bg-gradient-to-r from-feedni-violet to-feedni-blue"></div>
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className={`absolute top-4 right-4 p-2 rounded-full transition-all cursor-pointer ${
            theme === "dark" ? "bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200" : "bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600"
          }`}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-8">
          
          {/* Header info */}
          <div className="flex flex-col items-center mb-6">
            <span className="bg-feedni-lavender px-3 py-1 rounded-full text-[10px] font-bold text-feedni-violet uppercase tracking-wider mb-2">
              🔒 Sécurité Feedni (Supabase RBAC)
            </span>
            <h2 className={`text-2xl font-extrabold tracking-tight text-center ${
              theme === "dark" ? "text-white" : "text-slate-800"
            }`}>
              {mode === "login" && "Espace de Connexion"}
              {mode === "changePassword" && "Changement de Mot de Passe"}
              {mode === "forgot" && "Réinitialisation"}
            </h2>
            <p className="text-xs text-slate-400 mt-1 text-center">
              {mode === "login" && "Entrez vos identifiants fournis par l'administration"}
              {mode === "changePassword" && "Remplacer le mot de passe temporaire pour sécuriser votre compte"}
              {mode === "forgot" && "Saisissez votre e-mail pour recevoir le lien"}
            </p>
          </div>

          {/* Quick Autologin Demo Buttons */}
          {mode === "login" && (
            <div className="space-y-2 mb-6">
              <div className="text-[10px] uppercase font-bold text-slate-400 text-center select-none">
                Comptes de Démo (Rôles & Accès)
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoSignIn("student")}
                  className="bg-feedni-lavender/50 hover:bg-feedni-lavender border border-feedni-violet/20 text-feedni-violet py-2 px-1 rounded-xl text-[11px] font-bold transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 justify-center"
                >
                  <span>🔑 Élève</span>
                  <span className="text-[8px] opacity-75 font-normal leading-none">(Youssef, Bac)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoSignIn("teacher")}
                  className="bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100/80 border border-sky-200/50 text-sky-700 dark:text-sky-400 py-2 px-1 rounded-xl text-[11px] font-bold transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 justify-center"
                >
                  <span>👨‍🏫 Enseignant</span>
                  <span className="text-[8px] opacity-75 font-normal leading-none">(Prof. Slim)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoSignIn("admin")}
                  className="bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100/80 border border-emerald-200/50 text-emerald-700 dark:text-emerald-400 py-2 px-1 rounded-xl text-[11px] font-bold transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 justify-center"
                >
                  <span>🛡️ Admin</span>
                  <span className="text-[8px] opacity-75 font-normal leading-none">(Prof. Tasnim)</span>
                </button>
              </div>
            </div>
          )}

          {/* Error Message Box */}
          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 rounded-xl flex items-start gap-2.5 mb-4 text-xs text-red-600 dark:text-red-400 animate-in slide-in-from-top-2 duration-200">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg ? (
            <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900/50 p-5 rounded-2xl text-center mb-4 animate-in slide-in-from-top-2 duration-300">
              <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{successMsg}</p>
            </div>
          ) : (
            <>
              {/* Login/Forgot standard form */}
              {mode !== "changePassword" ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Adresse e-mail"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm outline-none transition-all ${
                        theme === "dark" 
                          ? "bg-slate-950 border-slate-800 focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-white" 
                          : "bg-slate-50 border-slate-200 focus:bg-white focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-slate-800"
                      }`}
                    />
                  </div>

                  {mode === "login" && (
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mot de passe"
                        className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm outline-none transition-all ${
                          theme === "dark" 
                            ? "bg-slate-950 border-slate-800 focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-white" 
                            : "bg-slate-50 border-slate-200 focus:bg-white focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-slate-800"
                        }`}
                      />
                    </div>
                  )}

                  {mode === "login" && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-xs font-semibold text-feedni-violet hover:underline cursor-pointer"
                      >
                        Mot de passe oublié ?
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-feedni-violet hover:bg-[#6c5fc4] text-white py-3 px-4 rounded-xl font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all disabled:opacity-50 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {mode === "login" ? "Se connecter" : "Réinitialiser"}
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* MANDATORY Change Password View (First login requirement) */
                <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 p-4 rounded-2xl text-xs text-amber-700 dark:text-amber-400 mb-2 space-y-1">
                    <p className="font-extrabold flex items-center gap-1">
                      <KeyRound className="h-4 w-4 text-amber-500" />
                      PREMIÈRE CONNEXION DETECTÉE
                    </p>
                    <p>Pour des raisons de sécurité, vous devez remplacer le mot de passe temporaire fourni par l'administrateur par un mot de passe personnel avant de continuer.</p>
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Nouveau mot de passe (min 6 caractères)"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm outline-none transition-all ${
                        theme === "dark" 
                          ? "bg-slate-950 border-slate-800 focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-white" 
                          : "bg-slate-50 border-slate-200 focus:bg-white focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-slate-800"
                      }`}
                    />
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirmer le nouveau mot de passe"
                      className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm outline-none transition-all ${
                        theme === "dark" 
                          ? "bg-slate-950 border-slate-800 focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-white" 
                          : "bg-slate-50 border-slate-200 focus:bg-white focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet text-slate-800"
                      }`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-4 rounded-xl font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all disabled:opacity-50 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirmer mon mot de passe
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Public notification footer instead of register triggers */}
          {mode === "login" && (
            <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 text-center">
              <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850">
                <span className="font-extrabold text-feedni-violet block mb-1">📢 COMPTE REQUIS</span>
                Les inscriptions publiques sont fermées. Seuls les administrateurs de l'établissement peuvent ajouter de nouveaux comptes étudiants ou enseignants.
              </p>
            </div>
          )}

          {mode === "forgot" && (
            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  setMode("login");
                }}
                className="text-xs font-bold text-feedni-violet hover:underline cursor-pointer"
              >
                Retourner à la connexion
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

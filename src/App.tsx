import { useState, useEffect } from "react";
import { BookOpen, Award, FileText, ArrowRight, MessageSquare, Play, Sparkles, Moon, Sun, User, LogOut, CheckCircle2, ChevronRight, PhoneCall, Mail } from "lucide-react";
import { FeedniLogo } from "./components/FeedniLogo";
import { QRCodeSVG } from "./components/QRCodeSVG";
import { ProfChat } from "./components/ProfChat";
import { AuthModal } from "./components/AuthModal";
import { CourseCard } from "./components/CourseCard";
import { StudentDashboard } from "./components/StudentDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { CourseView } from "./components/CourseView";
import { Course, Announcement, SocialLinks, PlatformStats, UserProfile, UserProgress } from "./types";
import { initialCourses, initialAnnouncements, defaultSocialLinks, initialStats } from "./data";
import {
  getCourses,
  addCourse,
  deleteCourse,
  updateCourse,
  getAnnouncements,
  addAnnouncement,
  deleteAnnouncement,
  getSocialLinks,
  saveSocialLinks,
  getPlatformStats,
  savePlatformStats,
  getStudentProgress,
  saveStudentProgress,
  getUsersList,
  updateUserProfile,
  deleteUserProfile,
  isSupabaseConfigured,
  getAccessToken
} from "./supabase";

export default function App() {
  // Theme Management ("light" | "dark")
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("feedni-theme") as "light" | "dark") || "light";
  });

  // User Authentication Profile
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem("feedni-user");
    return saved ? JSON.parse(saved) : null;
  });

  // Dynamic Lists and configs
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [socialLinks, setSocialLinks] = useState<SocialLinks>(defaultSocialLinks);
  const [stats, setStats] = useState<PlatformStats>(initialStats);
  const [progress, setProgress] = useState<Record<string, UserProgress>>({});
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Load everything from Supabase/LocalStorage Bridge on mount
  useEffect(() => {
    async function loadAllData() {
      try {
        setLoadingData(true);
        const [loadedCourses, loadedAnnouncements, loadedLinks, loadedStats] = await Promise.all([
          getCourses(),
          getAnnouncements(),
          getSocialLinks(),
          getPlatformStats()
        ]);

        setCourses(loadedCourses);
        setAnnouncements(loadedAnnouncements);
        setSocialLinks(loadedLinks);
        setStats(loadedStats);

        const loadedUsers = await getUsersList();
        setUsers(loadedUsers);

        if (user) {
          const userProgress = await getStudentProgress(user.id);
          setProgress(userProgress);
        }
      } catch (err) {
        console.error("Failed to load initial data from Supabase/local bridge:", err);
      } finally {
        setLoadingData(false);
      }
    }
    loadAllData();
  }, [user?.id]);

  // Sync basic client prefs
  useEffect(() => {
    localStorage.setItem("feedni-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("feedni-user", JSON.stringify(user));
    } else {
      localStorage.removeItem("feedni-user");
    }
  }, [user]);

  // User Management Actions linked to server API / Supabase
  const handleUpdateUserPassword = async (userId: string, newPw: string) => {
    if (isSupabaseConfigured) {
      try {
        const token = await getAccessToken();
        await fetch("/api/admin/reset-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ userId, newPassword: newPw })
        });
      } catch (err) {
        console.error("Password reset error on Supabase:", err);
      }
    }

    setUsers((prevUsers) => {
      return prevUsers.map((u) => {
        if (u.id === userId) {
          return { ...u, password: newPw, mustChangePassword: false };
        }
        return u;
      });
    });

    if (user && user.id === userId) {
      setUser((prev) => (prev ? { ...prev, password: newPw, mustChangePassword: false } : null));
    }
  };

  const handleAddUser = async (newUser: UserProfile) => {
    if (isSupabaseConfigured) {
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/admin/create-user", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            email: newUser.email,
            password: newUser.password || "student123",
            fullName: newUser.fullName,
            role: newUser.role,
            level: newUser.level,
            assignedSubjects: newUser.assignedSubjects,
            assignedCourses: newUser.assignedCourses,
            subscription: newUser.subscription || "Free",
            avatar: newUser.avatar
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create auth user in Supabase");

        const freshUsers = await getUsersList();
        setUsers(freshUsers);
      } catch (err: any) {
        console.error("Supabase profile addition failed:", err);
        // Fallback local insert
        setUsers((prev) => [newUser, ...prev]);
      }
    } else {
      setUsers((prev) => [newUser, ...prev]);
    }
  };

  const handleUpdateUser = async (updatedUser: UserProfile) => {
    await updateUserProfile(updatedUser);
    const freshUsers = await getUsersList();
    setUsers(freshUsers);
    if (user && user.id === updatedUser.id) {
      setUser(updatedUser);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (isSupabaseConfigured) {
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/admin/delete-user", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ userId })
        });
        if (!res.ok) throw new Error("Delete request failed on backend");
        
        const freshUsers = await getUsersList();
        setUsers(freshUsers);
      } catch (err) {
        console.error("Delete user failed on Supabase:", err);
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      }
    } else {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  // Navigation and UI States
  const [currentView, setCurrentView] = useState<"home" | "library" | "course" | "student" | "admin" | "teacher">("home");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [pendingCourseAfterLogin, setPendingCourseAfterLogin] = useState<Course | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isGlobalChatOpen, setIsGlobalChatOpen] = useState(false);

  // Library Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priceFilter, setPriceFilter] = useState(""); // "all" | "free" | "premium"

  // Handle logout
  const handleSignOut = () => {
    setUser(null);
    setProgress({});
    setCurrentView("home");
  };

  // Student progress modifiers linked to Supabase
  const handleUpdateProgress = async (
    courseId: string,
    completedChapters: string[],
    quizPassed: boolean,
    quizScore?: number,
    watchedVideos?: string[],
    lastViewedLesson?: string
  ) => {
    if (!user) return;

    const currentProgress = progress[courseId] || {
      courseId,
      completedChapters: [],
      quizPassed: false,
      isFavorite: false,
      watchTimeSeconds: 0,
      watchedVideos: [],
      lastViewedLesson: ""
    };

    const chapterDiff = completedChapters.length - currentProgress.completedChapters.length;
    const additionalSeconds = chapterDiff > 0 ? chapterDiff * 15 * 60 : 0; // 15 minutes per chapter

    const updated: UserProgress = {
      ...currentProgress,
      completedChapters,
      quizPassed,
      quizScore,
      watchTimeSeconds: currentProgress.watchTimeSeconds + additionalSeconds,
      watchedVideos: watchedVideos !== undefined ? watchedVideos : (currentProgress.watchedVideos || []),
      lastViewedLesson: lastViewedLesson !== undefined ? lastViewedLesson : (currentProgress.lastViewedLesson || "")
    };

    setProgress((prev) => ({
      ...prev,
      [courseId]: updated
    }));

    await saveStudentProgress(user.id, courseId, updated);

    // Increment downloads stats on completed chapters
    if (chapterDiff > 0) {
      const nextStats = {
        ...stats,
        totalDownloads: stats.totalDownloads + 1
      };
      setStats(nextStats);
      await savePlatformStats(nextStats);
    }
  };

  const handleToggleFavorite = async (courseId: string) => {
    if (!user) return;

    const currentProgress = progress[courseId] || {
      courseId,
      completedChapters: [],
      quizPassed: false,
      isFavorite: false,
      watchTimeSeconds: 0
    };

    const updated: UserProgress = {
      ...currentProgress,
      isFavorite: !currentProgress.isFavorite
    };

    setProgress((prev) => ({
      ...prev,
      [courseId]: updated
    }));

    await saveStudentProgress(user.id, courseId, updated);
  };

  const handleUpdateCourse = async (updatedCourse: Course) => {
    await updateCourse(updatedCourse);
    const freshCourses = await getCourses();
    setCourses(freshCourses);
    if (selectedCourse && selectedCourse.id === updatedCourse.id) {
      setSelectedCourse(updatedCourse);
    }
  };

  const handleAddCourse = async (newCourse: Course) => {
    await addCourse(newCourse);
    const freshCourses = await getCourses();
    setCourses(freshCourses);
  };

  const handleDeleteCourse = async (courseId: string) => {
    await deleteCourse(courseId);
    const freshCourses = await getCourses();
    setCourses(freshCourses);
  };

  const handleAddAnnouncement = async (ann: Announcement) => {
    await addAnnouncement(ann);
    const fresh = await getAnnouncements();
    setAnnouncements(fresh);
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    await deleteAnnouncement(annId);
    const fresh = await getAnnouncements();
    setAnnouncements(fresh);
  };

  const handleSaveSettings = async (links: SocialLinks) => {
    await saveSocialLinks(links);
    setSocialLinks(links);
  };

  // Navigates directly from landing to pre-filtered subject inside Library
  const handleFilterSubjectFromHome = (subject: string) => {
    setSubjectFilter(subject);
    setSearchQuery("");
    setLevelFilter("");
    setCategoryFilter("");
    setPriceFilter("");
    setCurrentView("library");
  };

  // Core navigation selector helper
  const navigateTo = (view: typeof currentView) => {
    setCurrentView(view);
    setSelectedCourse(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Filter logic on Library View
  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = subjectFilter === "" || course.subject === subjectFilter;
    const matchesLevel = levelFilter === "" || course.level === levelFilter || course.level === "Tous Niveaux";
    const matchesCategory = categoryFilter === "" || course.category === categoryFilter;
    
    let matchesPrice = true;
    if (priceFilter === "free") matchesPrice = !course.isPremium;
    if (priceFilter === "premium") matchesPrice = course.isPremium;

    return matchesSearch && matchesSubject && matchesLevel && matchesCategory && matchesPrice;
  });

  const latestVideos = courses.filter((c) => c.category === "Vidéos").slice(0, 3);
  const latestPDFs = courses.filter((c) => ["PDF", "Exercices", "Corrigés", "Cours"].includes(c.category)).slice(0, 4);

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${theme === "dark" ? "bg-slate-950 text-slate-100" : "bg-slate-50/50 text-slate-800"}`}>
      
      {/* 1. Header Navigation Bar */}
      <nav className={`sticky top-0 z-40 backdrop-blur-md border-b transition-all ${theme === "dark" ? "bg-slate-950/80 border-slate-900" : "bg-white/80 border-slate-100"} shadow-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo container */}
          <div onClick={() => navigateTo("home")} className="cursor-pointer flex items-center">
            <FeedniLogo size="md" />
          </div>

          {/* Desktop Nav Actions */}
          <div className="hidden md:flex items-center gap-6 font-bold text-sm">
            <button
              onClick={() => navigateTo("home")}
              className={`hover:text-feedni-violet transition-colors cursor-pointer ${currentView === "home" ? "text-feedni-violet" : "text-slate-500"}`}
            >
              Accueil
            </button>
            <button
              onClick={() => navigateTo("library")}
              className={`hover:text-feedni-violet transition-colors cursor-pointer ${currentView === "library" ? "text-feedni-violet" : "text-slate-500"}`}
            >
              Bibliothèque
            </button>
            
            {user && user.role !== "teacher" && (
              <button
                onClick={() => navigateTo("student")}
                className={`hover:text-feedni-violet transition-colors cursor-pointer ${currentView === "student" ? "text-feedni-violet" : "text-slate-500"}`}
              >
                Mon Espace
              </button>
            )}

            {user?.role === "admin" && (
              <button
                onClick={() => navigateTo("admin")}
                className={`hover:text-feedni-violet transition-colors cursor-pointer ${currentView === "admin" ? "text-feedni-violet" : "text-slate-500"}`}
              >
                Administration 🛡️
              </button>
            )}

            {user?.role === "teacher" && (
              <button
                onClick={() => navigateTo("teacher")}
                className={`hover:text-feedni-violet transition-colors cursor-pointer ${currentView === "teacher" ? "text-feedni-violet" : "text-slate-500"}`}
              >
                Espace Enseignant 👨‍🏫
              </button>
            )}
          </div>

          {/* Right Action buttons */}
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer hover:scale-105 active:scale-95 ${theme === "dark" ? "bg-slate-900 border-slate-800 text-amber-400 hover:text-amber-300" : "bg-slate-50 border-slate-200 text-slate-500 hover:text-feedni-violet"}`}
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* AI Prof Float Switch */}
            <button
              onClick={() => setIsGlobalChatOpen(!isGlobalChatOpen)}
              className={`hidden sm:flex items-center gap-1.5 font-bold text-xs py-2 px-3 rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer ${isGlobalChatOpen ? "bg-feedni-violet text-white" : "bg-feedni-lavender text-feedni-violet border border-feedni-violet/10"}`}
            >
              <Sparkles className="h-4 w-4" /> Prof Virtuel
            </button>

            {/* Profile Dropdown or Auth Trigger */}
            {user ? (
              <div className="flex items-center gap-3 border-l border-slate-200 dark:border-slate-800 pl-3">
                <div 
                  onClick={() => navigateTo(user.role === "admin" ? "admin" : user.role === "teacher" ? "teacher" : "student")}
                  className="flex items-center gap-2 cursor-pointer group"
                >
                  <img
                    src={user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"}
                    alt={user.fullName}
                    className="h-8 w-8 rounded-full object-cover border-2 border-feedni-violet/30 group-hover:border-feedni-violet"
                  />
                  <div className="hidden lg:block text-left">
                    <span className="text-xs font-bold block leading-none text-slate-800 dark:text-slate-200">{user.fullName}</span>
                    <span className="text-[9px] text-slate-400 capitalize font-semibold leading-none">{user.role === "admin" ? "Administrateur" : user.role === "teacher" ? "Enseignant" : "Étudiant"}</span>
                  </div>
                </div>
                
                <button
                  onClick={handleSignOut}
                  title="Déconnexion"
                  className="p-2 text-slate-400 hover:text-red-500 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthOpen(true)}
                className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                Se connecter
              </button>
            )}
          </div>

        </div>
      </nav>

      {/* Announcements Broadcast bar */}
      {announcements.length > 0 && currentView === "home" && (
        <div className="bg-gradient-to-r from-feedni-violet to-feedni-blue text-white text-xs font-semibold py-2.5 px-4 text-center select-none relative shadow-inner overflow-hidden flex justify-center items-center gap-2">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.15),transparent)]"></div>
          <span className="bg-white/20 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">Alerte Feedni</span>
          <span className="truncate max-w-xl text-center select-text">{announcements[0].title} : {announcements[0].content}</span>
        </div>
      )}

      {/* 2. Main Workspace Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex-1">
        
        {/* VIEW 1: ACCUEIL (HOME) */}
        {currentView === "home" && (
          <div className="space-y-16 animate-in fade-in duration-300">
            
            {/* HERO SECTION */}
            <div className="flex flex-col lg:flex-row items-center justify-between gap-12 pt-4">
              <div className="space-y-6 max-w-2xl text-left">
                <span className="bg-feedni-lavender text-feedni-violet text-[11px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm border border-feedni-violet/10 select-none animate-pulse">
                  🎓 Plateforme Scolaire Haut de Gamme
                </span>
                
                <h1 className={`text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                  Bienvenue sur <span className="text-feedni-violet">Feedni</span>
                </h1>

                <p className="text-lg md:text-xl font-bold text-feedni-violet tracking-tight">
                  Apprends mieux. Progresse. Réussis.
                </p>

                <p className={`text-sm md:text-base leading-relaxed ${theme === "dark" ? "text-slate-300" : "text-slate-500"}`}>
                  La plateforme Feedni regroupe des vidéos, des séries, des cours, des exercices corrigés et un suivi personnalisé pour aider les étudiants tunisiens à réussir leurs études en toute simplicité.
                </p>

                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      if (!user) setIsAuthOpen(true);
                      else navigateTo("student");
                    }}
                    className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-sm py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    Commencer <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => navigateTo("library")}
                    className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-sm py-3 px-6 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    Explorer les cours
                  </button>
                </div>
              </div>

              {/* Logo Illustration block */}
              <div className="flex-shrink-0 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-feedni-violet/15 to-feedni-blue/15 rounded-full blur-3xl transform scale-110 animate-pulse" style={{ animationDuration: "5s" }}></div>
                <div className="relative bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl max-w-md select-none">
                  <FeedniLogo size="xl" />
                </div>
              </div>
            </div>

            {/* PILLARS BENTO SECTION: "Pourquoi Feedni ?" */}
            <div className="space-y-8 text-center">
              <div>
                <span className="text-xs font-bold text-feedni-violet uppercase tracking-wider">Vos piliers de réussite</span>
                <h2 className={`text-2xl md:text-3.5xl font-extrabold tracking-tight mt-2.5 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                  Pourquoi choisir la plateforme Feedni ?
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">📚</span>
                  <h4 className="font-bold text-sm mb-1.5">Cours en ligne</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Fiches théoriques, synthèses et résumés haut de gamme conformes au programme tunisien.</p>
                </div>

                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">📝</span>
                  <h4 className="font-bold text-sm mb-1.5">Exercices corrigés</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Séries d'exercices d'application et de perfectionnement avec corrections rédigées pas-à-pas.</p>
                </div>

                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">🎬</span>
                  <h4 className="font-bold text-sm mb-1.5">Vidéos interactives</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Explications vidéo claires et ludiques animées par nos enseignants qualifiés.</p>
                </div>

                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">🎯</span>
                  <h4 className="font-bold text-sm mb-1.5">Suivi personnalisé</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Indicateurs de progression en temps réel pour cibler vos forces et lacunes scolaires.</p>
                </div>

                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">🤖</span>
                  <h4 className="font-bold text-sm mb-1.5">Chat avec le professeur</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Notre professeur virtuel intelligent répond à toutes vos questions en darija et français, 24h/24.</p>
                </div>

                <div className={`p-6 rounded-3xl border text-left shadow-sm hover:shadow-md transition-all ${theme === "dark" ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-100"}`}>
                  <span className="text-2xl block mb-3">📈</span>
                  <h4 className="font-bold text-sm mb-1.5">Progression en temps réel</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">Progressez pas à pas dans les leçons et débloquez de superbes diplômes officiels à partager !</p>
                </div>

              </div>
            </div>

            {/* SUBJECTS DIRECTORY CARD SELECTOR */}
            <div className="space-y-8 text-center">
              <div>
                <span className="text-xs font-bold text-feedni-violet uppercase tracking-wider">Explorer par matière</span>
                <h2 className={`text-2xl md:text-3.5xl font-extrabold tracking-tight mt-2.5 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                  Matières scolaires disponibles
                </h2>
              </div>

              <div className="flex flex-wrap justify-center gap-3 max-w-4xl mx-auto">
                {[
                  { name: "Mathématiques", icon: "📐" },
                  { name: "Algorithmique", icon: "💻" },
                  { name: "Physique", icon: "⚡" },
                  { name: "STI", icon: "⚙️" },
                  { name: "Programmation", icon: "🔌" },
                  { name: "Français", icon: "📚" },
                  { name: "Anglais", icon: "🇬🇧" }
                ].map((subj) => (
                  <button
                    key={subj.name}
                    onClick={() => handleFilterSubjectFromHome(subj.name)}
                    className="flex items-center gap-2 bg-white dark:bg-slate-900 hover:bg-feedni-lavender hover:text-feedni-violet border border-slate-200/60 dark:border-slate-800 py-3.5 px-6 rounded-2xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                  >
                    <span>{subj.icon}</span>
                    <span>{subj.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* LATEST VIDEOS SECTION */}
            <div className="space-y-8">
              <div className="flex items-end justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-xs font-bold text-feedni-violet uppercase tracking-wider">Leçons interactives</span>
                  <h2 className={`text-2xl font-extrabold tracking-tight mt-2 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                    Dernières leçons vidéo publiées
                  </h2>
                </div>
                <button
                  onClick={() => {
                    setCategoryFilter("Vidéos");
                    navigateTo("library");
                  }}
                  className="text-xs font-bold text-feedni-violet hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Voir tout <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {latestVideos.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    progress={progress[course.id]}
                    onSelect={(c) => {
                      if (!user) {
                        setPendingCourseAfterLogin(c);
                        setIsAuthOpen(true);
                        return;
                      }
                      setSelectedCourse(c);
                      setCurrentView("course");
                    }}
                  />
                ))}
              </div>
            </div>

            {/* LATEST DOWNLOADABLE PDF/RESOURCES CARDS */}
            <div className="space-y-8">
              <div className="flex items-end justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-xs font-bold text-feedni-violet uppercase tracking-wider">Ressources pédagogiques</span>
                  <h2 className={`text-2xl font-extrabold tracking-tight mt-2 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                    Dernières fiches et séries d'exercices
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {latestPDFs.map((course) => (
                  <div
                    key={course.id}
                    className={`p-5 rounded-2xl border flex flex-col justify-between h-44 group ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"}`}
                  >
                    <div>
                      <div className="flex justify-between items-center text-[9px] font-bold text-slate-400">
                        <span className="bg-feedni-lavender text-feedni-violet px-2 py-0.5 rounded-full uppercase">
                          {course.category}
                        </span>
                        <span>{course.level}</span>
                      </div>
                      <h4 className={`text-xs font-extrabold mt-3 line-clamp-2 ${theme === "dark" ? "text-white" : "text-slate-800"} group-hover:text-feedni-violet transition-colors`}>
                        {course.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-1 block">Par {course.author}</p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-800 pt-3">
                      <span className="text-[10px] font-bold text-slate-400">{course.subject}</span>
                      <button
                        onClick={() => {
                          if (!user) {
                            setPendingCourseAfterLogin(course);
                            setIsAuthOpen(true);
                            return;
                          }
                          if (course.isPremium && user.role === "student" && user.subscription !== "Premium") {
                            setSelectedCourse(course);
                            setCurrentView("course");
                            return;
                          }
                          setStats((prev) => ({ ...prev, totalDownloads: prev.totalDownloads + 1 }));
                          window.location.href = `/api/download-document?title=${encodeURIComponent(course.title)}&course=${encodeURIComponent(course.subject)}&type=${course.category}`;
                        }}
                        className="bg-feedni-lavender text-feedni-violet font-bold text-[10px] py-1.5 px-3 rounded-lg flex items-center gap-1 hover:bg-feedni-violet hover:text-white transition-all cursor-pointer shadow-sm"
                      >
                        <FileText className="h-3 w-3" /> Télécharger
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* TESTIMONIALS SLIDER SECTION */}
            <div className="space-y-8 text-center bg-feedni-lavender/30 dark:bg-slate-900/50 p-8 rounded-3xl border border-feedni-violet/10">
              <div>
                <span className="text-xs font-bold text-feedni-violet uppercase tracking-wider">Avis de nos élèves</span>
                <h2 className={`text-2xl md:text-3.5xl font-extrabold tracking-tight mt-2.5 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                  Ce que disent les étudiants de Feedni
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                
                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-850 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-10 w-10 bg-feedni-lavender text-feedni-violet font-bold rounded-full flex items-center justify-center">
                      M
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">Marwa Ben Fraj</h4>
                      <span className="text-[10px] text-slate-400">Élève Bac Info, Tunis</span>
                    </div>
                  </div>
                  <div className="text-amber-500 text-xs">⭐⭐⭐⭐⭐</div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "Grâce au cours d'Arithmétique et à l'aide instantanée de Prof Feedni sur le chat, j'ai eu 18.5/20 au Bac de Mathématiques ! Les explications sont incroyables !"
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-850 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-10 w-10 bg-feedni-lavender text-feedni-violet font-bold rounded-full flex items-center justify-center">
                      Y
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">Yassine Gharbi</h4>
                      <span className="text-[10px] text-slate-400">Élève Bac Technique, Sfax</span>
                    </div>
                  </div>
                  <div className="text-amber-500 text-xs">⭐⭐⭐⭐⭐</div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "La modélisation du Grafcet n'a jamais été aussi simple ! Les séries corrigées à télécharger m'ont évité de payer des cours particuliers très coûteux."
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-850 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-10 w-10 bg-feedni-lavender text-feedni-violet font-bold rounded-full flex items-center justify-center">
                      S
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">Sarra Louati</h4>
                      <span className="text-[10px] text-slate-400">Élève Bac Sciences, Sousse</span>
                    </div>
                  </div>
                  <div className="text-amber-500 text-xs">⭐⭐⭐⭐⭐</div>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "L'interface moderne donne vraiment envie de travailler. Les quiz interactifs nous entraînent directement dans les conditions d'examen du baccalauréat."
                  </p>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* VIEW 2: LIBRARY (BIBLIOTHÈQUE) */}
        {currentView === "library" && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Header intro info */}
            <div>
              <span className="bg-feedni-lavender text-feedni-violet text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Bibliothèque de cours
              </span>
              <h2 className={`text-2xl md:text-3xl font-extrabold tracking-tight mt-2 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                Toutes nos ressources académiques
              </h2>
              <p className="text-xs text-slate-400 mt-1">Recherche instantanée par mots-clés, matières, niveaux et types de documents.</p>
            </div>

            {/* Smart search and filter controls bar */}
            <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"}`}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                
                {/* Search input field */}
                <div className="md:col-span-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un chapitre, un enseignant, un sujet..."
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:bg-white focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet outline-none rounded-xl text-slate-800 dark:text-slate-100 transition-all"
                  />
                </div>

                {/* Subject filter */}
                <div>
                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 outline-none rounded-xl text-slate-800 dark:text-slate-100"
                  >
                    <option value="">Toutes les matières</option>
                    <option value="Mathématiques">Mathématiques</option>
                    <option value="Algorithmique">Algorithmique</option>
                    <option value="Physique">Physique</option>
                    <option value="STI">STI</option>
                    <option value="Programmation">Programmation</option>
                    <option value="Français">Français</option>
                    <option value="Anglais">Anglais</option>
                  </select>
                </div>

                {/* Level Filter */}
                <div>
                  <select
                    value={levelFilter}
                    onChange={(e) => setLevelFilter(e.target.value)}
                    className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 outline-none rounded-xl text-slate-800 dark:text-slate-100"
                  >
                    <option value="">Tous les niveaux</option>
                    <option value="Bac Informatique">Bac Informatique</option>
                    <option value="Bac Sciences">Bac Sciences</option>
                    <option value="Bac Technique">Bac Technique</option>
                    <option value="Bac Mathématiques">Bac Mathématiques</option>
                    <option value="Tous Niveaux">Tous Niveaux</option>
                  </select>
                </div>

              </div>

              {/* Categorization Quick Pills tags */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-50 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase mr-2">Catégorie :</span>
                {[
                  { value: "", label: "Tout afficher" },
                  { value: "Vidéos", label: "🎬 Vidéos" },
                  { value: "Cours", label: "📘 Fiches de Cours" },
                  { value: "PDF", label: "📄 PDF Résumés" },
                  { value: "Exercices", label: "✏️ Exercices" },
                  { value: "Corrigés", label: "✔ Corrigés" },
                  { value: "Quiz", label: "📝 Quiz interactifs" }
                ].map((tag) => (
                  <button
                    key={tag.value}
                    onClick={() => setCategoryFilter(tag.value)}
                    className={`text-[10px] font-bold py-1.5 px-3 rounded-full transition-all cursor-pointer ${categoryFilter === tag.value ? "bg-feedni-violet text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-500"}`}
                  >
                    {tag.label}
                  </button>
                ))}

                {/* Pricing filter */}
                <div className="sm:ml-auto flex items-center gap-2 mt-2 sm:mt-0 border-l border-slate-100 dark:border-slate-800 pl-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Accès :</span>
                  <select
                    value={priceFilter}
                    onChange={(e) => setPriceFilter(e.target.value)}
                    className="p-1 bg-transparent border-0 text-[10px] font-bold text-slate-500 focus:ring-0 outline-none cursor-pointer"
                  >
                    <option value="">Tous</option>
                    <option value="free">Gratuit</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Courses grid view */}
            {filteredCourses.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl">
                <p className="text-sm font-semibold text-slate-400">Aucun cours ou document ne correspond à vos filtres de recherche.</p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSubjectFilter("");
                    setLevelFilter("");
                    setCategoryFilter("");
                    setPriceFilter("");
                  }}
                  className="mt-4 text-xs font-bold text-feedni-violet hover:underline cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filteredCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    progress={progress[course.id]}
                    onSelect={(c) => {
                      if (!user) {
                        setPendingCourseAfterLogin(c);
                        setIsAuthOpen(true);
                        return;
                      }
                      setSelectedCourse(c);
                      setCurrentView("course");
                    }}
                  />
                ))}
              </div>
            )}

          </div>
        )}

        {/* VIEW 3: COURSE PAGE VIEW */}
        {currentView === "course" && selectedCourse && (
          <CourseView
            course={selectedCourse}
            progress={progress[selectedCourse.id]}
            onBack={() => navigateTo("library")}
            onToggleFavorite={handleToggleFavorite}
            onUpdateProgress={handleUpdateProgress}
            userName={user?.fullName || "Visiteur Anonyme"}
            theme={theme}
            user={user}
            whatsappLink={socialLinks.whatsapp}
          />
        )}

        {/* VIEW 4: STUDENT DASHBOARD VIEW */}
        {currentView === "student" && user && (
          <StudentDashboard
            courses={courses}
            progress={progress}
            userFullName={user.fullName}
            onSelectCourse={(c) => {
              setSelectedCourse(c);
              setCurrentView("course");
            }}
            theme={theme}
            subscription={user.subscription || "Free"}
          />
        )}

        {/* VIEW 5: ADMINISTRATOR DASHBOARD VIEW */}
        {currentView === "admin" && user?.role === "admin" && (
          <AdminDashboard
            courses={courses}
            announcements={announcements}
            socialLinks={socialLinks}
            stats={stats}
            onAddCourse={handleAddCourse}
            onDeleteCourse={handleDeleteCourse}
            onUpdateCourse={handleUpdateCourse}
            onAddAnnouncement={handleAddAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onSaveSettings={handleSaveSettings}
            theme={theme}
            users={users}
            progress={progress}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            currentUser={user}
            viewMode="admin"
          />
        )}

        {/* VIEW 6: TEACHER DASHBOARD VIEW (scoped to their own courses only) */}
        {currentView === "teacher" && user?.role === "teacher" && (
          <AdminDashboard
            courses={courses}
            announcements={announcements}
            socialLinks={socialLinks}
            stats={stats}
            onAddCourse={handleAddCourse}
            onDeleteCourse={handleDeleteCourse}
            onUpdateCourse={handleUpdateCourse}
            onAddAnnouncement={handleAddAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onSaveSettings={handleSaveSettings}
            theme={theme}
            users={users}
            progress={progress}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            currentUser={user}
            viewMode="teacher"
          />
        )}

      </main>

      {/* 3. Footer Section */}
      <footer className={`border-t select-none transition-all ${theme === "dark" ? "bg-slate-950 border-slate-900" : "bg-slate-100/60 border-slate-200/50"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            
            {/* Left Brand Col */}
            <div className="space-y-6">
              <FeedniLogo size="md" />
              <p className="text-xs text-slate-400 leading-relaxed">
                Feedni est une plateforme éducative innovante qui aide les étudiants tunisiens à apprendre plus facilement grâce à des vidéos, des cours, des séries et des ressources pédagogiques structurées.
              </p>
              
              {/* Contact information */}
              <div className="space-y-2.5 text-xs text-slate-400">
                <a href="mailto:feedni.bytasnim.2026@gmail.com" className="flex items-center gap-2 hover:text-feedni-violet transition-colors">
                  <Mail className="h-4 w-4" /> feedni.bytasnim.2026@gmail.com
                </a>
                <a href={socialLinks.whatsapp} className="flex items-center gap-2 hover:text-feedni-violet transition-colors">
                  <PhoneCall className="h-4 w-4" /> +216 25 556 683
                </a>
              </div>

              {/* Editable Social media profiles links */}
              <div className="flex gap-3 pt-2">
                <a href={socialLinks.facebook} target="_blank" rel="noreferrer" className="p-2 bg-white dark:bg-slate-900 hover:bg-feedni-lavender border border-slate-200/50 dark:border-slate-800 text-slate-400 hover:text-feedni-violet rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a href={socialLinks.instagram} target="_blank" rel="noreferrer" className="p-2 bg-white dark:bg-slate-900 hover:bg-feedni-lavender border border-slate-200/50 dark:border-slate-800 text-slate-400 hover:text-feedni-violet rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                </a>
                <a href={socialLinks.whatsapp} target="_blank" rel="noreferrer" className="p-2 bg-white dark:bg-slate-900 hover:bg-feedni-lavender border border-slate-200/50 dark:border-slate-800 text-slate-400 hover:text-feedni-violet rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.513 2.262 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.665.988 3.3 1.481 5.361 1.483 5.485.003 9.947-4.461 9.95-9.95.002-2.66-1.033-5.159-2.908-7.037C17.172 1.77 14.68 .735 12.015.735 6.527.735 2.065 5.2 2.063 10.69c-.001 2.036.5 3.619 1.436 5.24l-.993 3.63 3.738-.98c1.55.918 3.1 1.4 5.37 1.4z" />
                  </svg>
                </a>
                <a href={socialLinks.tiktok} target="_blank" rel="noreferrer" className="p-2 bg-white dark:bg-slate-900 hover:bg-feedni-lavender border border-slate-200/50 dark:border-slate-800 text-slate-400 hover:text-feedni-violet rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm cursor-pointer">
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.94-1.74-.22-.22-.4-.47-.58-.73v7.24c.01 5.26-4.14 9.77-9.39 9.88-5.72.12-10.42-4.52-10.42-10.23C.1 9.07 4.23 4.7 9.4 4.54v4.04c-3.14.09-5.74 2.7-5.73 5.85.01 3.2 2.66 5.83 5.86 5.8 3.1-.03 5.61-2.58 5.62-5.69V.02z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Quick Navigation Directory Link panel */}
            <div className="space-y-4">
              <h4 className="font-extrabold text-sm tracking-tight text-slate-800 dark:text-slate-200">
                Menu de Navigation
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400 font-semibold">
                <li>
                  <button onClick={() => navigateTo("home")} className="hover:text-feedni-violet transition-colors cursor-pointer">
                    Accueil principale
                  </button>
                </li>
                <li>
                  <button onClick={() => navigateTo("library")} className="hover:text-feedni-violet transition-colors cursor-pointer">
                    Bibliothèque de cours
                  </button>
                </li>
                <li>
                  <button onClick={() => { if (!user) setIsAuthOpen(true); else navigateTo("student"); }} className="hover:text-feedni-violet transition-colors cursor-pointer">
                    Mon Espace Étudiant
                  </button>
                </li>
                <li>
                  <button onClick={() => setIsGlobalChatOpen(true)} className="hover:text-feedni-violet transition-colors cursor-pointer">
                    Discuter avec l'IA Prof
                  </button>
                </li>
              </ul>
            </div>

            {/* Right: QR Code and scanning guidelines section */}
            <div className="space-y-4 lg:justify-self-end">
              <div className="text-left space-y-1">
                <h4 className="font-extrabold text-sm tracking-tight text-slate-800 dark:text-slate-200">
                  Accès Téléphone
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs">
                  Scannez le QR Code pour accéder rapidement à Feedni depuis votre téléphone.
                </p>
              </div>
              <QRCodeSVG size={140} />
            </div>

          </div>

          {/* Intellectual / signature rights credits copyright */}
          <div className="mt-12 pt-8 border-t border-slate-200/50 dark:border-slate-900 text-center text-[10px] text-slate-400 font-semibold">
            <p>© 2026 Feedni Éducation Tunisie. Tous droits réservés.</p>
            <p className="mt-1 opacity-75">Slogan : Apprends mieux. Progresse. Réussis. • Conçu avec passion par Prof. Tasnim Abbes</p>
          </div>
        </div>
      </footer>

      {/* 4. Float Professor Chat widgets */}
      {isGlobalChatOpen && (
        <ProfChat
          isFloating
          onClose={() => setIsGlobalChatOpen(false)}
        />
      )}

      {/* 5. Authentication Modals Trigger */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(logged) => {
          setUser(logged);
          if (pendingCourseAfterLogin) {
            setSelectedCourse(pendingCourseAfterLogin);
            setCurrentView("course");
            setPendingCourseAfterLogin(null);
          } else {
            // Auto route depending on user role
            if (logged.role === "admin") navigateTo("admin");
            else if (logged.role === "teacher") navigateTo("teacher");
            else navigateTo("student");
          }
        }}
        users={users}
        onUpdateUserPassword={handleUpdateUserPassword}
        theme={theme}
      />

    </div>
  );
}

import React, { useState } from "react";
import { 
  Plus, 
  Trash, 
  Megaphone, 
  Settings, 
  Users, 
  Video, 
  BookOpen, 
  Download, 
  HelpCircle, 
  Save, 
  Sparkles, 
  CheckCircle2,
  UserPlus,
  Search,
  Lock,
  RefreshCw,
  Eye,
  Shield,
  Activity,
  Check,
  UserMinus,
  UserCheck,
  GraduationCap,
  Clock,
  X,
  Pencil,
  Upload,
  FileText,
  Image as ImageIcon,
  Film
} from "lucide-react";
import { Course, Announcement, SocialLinks, PlatformStats, UserProfile, UserProgress } from "../types";
import { uploadFile } from "../supabase";


interface AdminDashboardProps {
  courses: Course[];
  announcements: Announcement[];
  socialLinks: SocialLinks;
  stats: PlatformStats;
  onAddCourse: (newCourse: Course) => void;
  onDeleteCourse: (courseId: string) => void;
  onUpdateCourse: (updatedCourse: Course) => void;
  onAddAnnouncement: (newAnn: Announcement) => void;
  onDeleteAnnouncement: (annId: string) => void;
  onSaveSettings: (links: SocialLinks) => void;
  theme: "light" | "dark";
  
  // New User Management props
  users: UserProfile[];
  progress: Record<string, UserProgress>;
  onAddUser: (newUser: UserProfile) => void;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onDeleteUser: (userId: string) => void;

  // Scoping props: when viewMode is "teacher", the dashboard restricts itself to
  // courses owned by currentUser (courses.teacherId === currentUser.id), hides the
  // Users/Announcements/Settings tabs, and auto-assigns new courses to that teacher.
  currentUser?: UserProfile | null;
  viewMode?: "admin" | "teacher";
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  courses,
  announcements,
  socialLinks,
  stats,
  onAddCourse,
  onDeleteCourse,
  onUpdateCourse,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onSaveSettings,
  theme,
  
  // User Management
  users,
  progress,
  onAddUser,
  onUpdateUser,
  onDeleteUser,

  currentUser = null,
  viewMode = "admin"
}) => {
  const isTeacherMode = viewMode === "teacher";

  // Teachers only ever see/manage their own courses. Admins see everything.
  // (This is a UX convenience — the real enforcement lives in the Supabase RLS
  // trigger/policies, so even if this filter were somehow bypassed client-side,
  // the database would still reject writes to courses that aren't theirs.)
  const visibleCourses = isTeacherMode && currentUser
    ? courses.filter((c) => c.teacherId === currentUser.id)
    : courses;

  const [activeTab, setActiveTab] = useState<"courses" | "announcements" | "users" | "settings">("courses");

  // Form states for creating a new Course
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newSubject, setNewSubject] = useState("Mathématiques");
  const [newLevel, setNewLevel] = useState("Bac Informatique");
  const [newCategory, setNewCategory] = useState<Course["category"]>("Cours");
  const [newIsPremium, setNewIsPremium] = useState(false);
  const [newVideoUrl, setNewVideoUrl] = useState("https://www.youtube.com/embed/K84A74eR0K8");
  const [newAuthor, setNewAuthor] = useState(isTeacherMode && currentUser ? currentUser.fullName : "Prof. Tasnim Abbes");
  // Which teacher this course belongs to. In teacher mode this is always locked to
  // currentUser.id. In admin mode, admin can optionally assign a course to a teacher
  // via a dropdown (empty = unassigned/admin-managed course).
  const [newTeacherId, setNewTeacherId] = useState<string>(isTeacherMode && currentUser ? currentUser.id : "");
  
  // Chapter creators
  const [chaptersInput, setChaptersInput] = useState([
    { title: "Introduction générale", duration: "10:15" },
    { title: "Exercices d'application", duration: "15:40" }
  ]);

  // Quiz creators
  const [quizTitle, setQuizTitle] = useState("Quiz d'évaluation finale");
  const [quizQuestions, setQuizQuestions] = useState([
    {
      questionText: "Quelle est la définition d'un système automatique ?",
      options: ["Un ordinateur personnel", "Un ensemble d'éléments qui accomplissent des tâches sans intervention humaine directe", "Une calculatrice programmable"],
      correctOptionIndex: 1
    }
  ]);

  // Announcement creator
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");
  const [annCategory, setAnnCategory] = useState<Announcement["category"]>("Général");

  // Setting creators
  const [fbLink, setFbLink] = useState(socialLinks.facebook);
  const [instaLink, setInstaLink] = useState(socialLinks.instagram);
  const [whatsappLink, setWhatsappLink] = useState(socialLinks.whatsapp);
  const [tiktokLink, setTiktokLink] = useState(socialLinks.tiktok);

  // USER MANAGEMENT FORM STATES
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  // Create User sub-form state
  const [createRole, setCreateRole] = useState<"student" | "teacher" | "admin">("student");
  const [userFullName, setUserFullName] = useState("");
  const [studentLevel, setStudentLevel] = useState("Bac Informatique");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(["Mathématiques"]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [createSubscription, setCreateSubscription] = useState<"Free" | "Premium">("Free");
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  
  // Storage upload states
  const [pdfPath, setPdfPath] = useState("");
  const [exercisesPath, setExercisesPath] = useState("");
  const [answersPath, setAnswersPath] = useState("");
  const [thumbnailPath, setThumbnailPath] = useState("");
  const [videoPath, setVideoPath] = useState("");

  const [uploadProgress, setUploadProgress] = useState<Record<string, "idle" | "uploading" | "success" | "error">>({});

  const handleStorageUpload = async (
    bucket: "course-videos" | "course-pdfs" | "exercises" | "solutions" | "thumbnails",
    file: File,
    setPathState: (path: string) => void
  ) => {
    setUploadProgress(prev => ({ ...prev, [bucket]: "uploading" }));
    try {
      const path = await uploadFile(bucket, file);
      setPathState(path);
      setUploadProgress(prev => ({ ...prev, [bucket]: "success" }));
      showNotification(`📁 Fichier importé avec succès dans ${bucket} !`);
    } catch (err) {
      console.error(err);
      setUploadProgress(prev => ({ ...prev, [bucket]: "error" }));
      showNotification(`❌ Erreur d'importation dans ${bucket}.`);
    }
  };

  
  // Newly created credentials popup/success-card state
  const [createdCredentials, setCreatedCredentials] = useState<{
    id: string;
    fullName: string;
    email: string;
    role: string;
    tempPass: string;
  } | null>(null);

  // View Student Progress detail state
  const [selectedStudentProgress, setSelectedStudentProgress] = useState<UserProfile | null>(null);

  const [notif, setNotif] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotif(msg);
    setTimeout(() => setNotif(null), 3000);
  };

  const handleAddChapter = () => {
    setChaptersInput([...chaptersInput, { title: "", duration: "10:00" }]);
  };

  const handleRemoveChapter = (idx: number) => {
    setChaptersInput(chaptersInput.filter((_, i) => i !== idx));
  };

  const handleAddQuizQuestion = () => {
    setQuizQuestions([
      ...quizQuestions,
      {
        questionText: "",
        options: ["Option A", "Option B", "Option C"],
        correctOptionIndex: 0
      }
    ]);
  };

  const handleRemoveQuizQuestion = (idx: number) => {
    setQuizQuestions(quizQuestions.filter((_, i) => i !== idx));
  };

  const handleCreateCourseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const chapters = chaptersInput.map((ch, i) => ({
      id: (ch as any).id || `ch-${Math.random().toString().substring(3, 7)}`,
      title: ch.title || `Chapitre ${i + 1}`,
      duration: ch.duration
    }));

    const quiz = {
      id: editingCourse?.quiz?.id || `quiz-${Math.random().toString().substring(3, 7)}`,
      title: quizTitle,
      questions: quizQuestions.map((q, i) => ({
        id: (q as any).id || `q-${i}-${Math.random().toString().substring(3, 7)}`,
        questionText: q.questionText || `Question ${i + 1}`,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex
      }))
    };

    if (editingCourse) {
      // Defensive guard: a teacher should never be able to save changes onto a
      // course they don't own, even if this got triggered some other way.
      if (isTeacherMode && currentUser && editingCourse.teacherId !== currentUser.id) {
        showNotification("⛔ Vous ne pouvez modifier que vos propres cours.");
        setEditingCourse(null);
        return;
      }

      const updatedCourse: Course = {
        ...editingCourse,
        title: newTitle,
        description: newDesc,
        subject: newSubject,
        level: newLevel,
        category: newCategory,
        isPremium: newIsPremium,
        videoUrl: videoPath || newVideoUrl,
        pdfUrl: pdfPath || editingCourse.pdfUrl || `pdf-${Math.random().toString().substring(3, 7)}`,
        exercisesUrl: exercisesPath || editingCourse.exercisesUrl || `exercises-${Math.random().toString().substring(3, 7)}`,
        answersUrl: answersPath || editingCourse.answersUrl || `answers-${Math.random().toString().substring(3, 7)}`,
        thumbnailUrl: thumbnailPath || editingCourse.thumbnailUrl || "",
        chapters,
        quiz: quizQuestions.length > 0 ? quiz : undefined,
        author: newAuthor,
        teacherId: isTeacherMode && currentUser ? currentUser.id : (newTeacherId || undefined)
      };
      onUpdateCourse(updatedCourse);
      showNotification("🎉 Formation modifiée avec succès !");
      setEditingCourse(null);
    } else {
      const course: Course = {
        id: `course-${Math.random().toString().substring(3, 7)}`,
        title: newTitle,
        description: newDesc,
        subject: newSubject,
        level: newLevel,
        category: newCategory,
        isPremium: newIsPremium,
        videoUrl: videoPath || newVideoUrl,
        pdfUrl: pdfPath || `pdf-${Math.random().toString().substring(3, 7)}`,
        exercisesUrl: exercisesPath || `exercises-${Math.random().toString().substring(3, 7)}`,
        answersUrl: answersPath || `answers-${Math.random().toString().substring(3, 7)}`,
        thumbnailUrl: thumbnailPath || "",
        chapters,
        quiz: quizQuestions.length > 0 ? quiz : undefined,
        reviews: [],
        author: newAuthor,
        teacherId: isTeacherMode && currentUser ? currentUser.id : (newTeacherId || undefined)
      };
      onAddCourse(course);
      showNotification("🎉 Nouveau cours ajouté avec succès !");
    }
    
    // Reset forms
    setNewTitle("");
    setNewDesc("");
    setPdfPath("");
    setExercisesPath("");
    setAnswersPath("");
    setThumbnailPath("");
    setVideoPath("");
    setUploadProgress({});
    setChaptersInput([
      { title: "Introduction générale", duration: "10:15" },
      { title: "Exercices d'application", duration: "15:40" }
    ]);
    setQuizTitle("Quiz d'évaluation finale");
    setQuizQuestions([
      {
        questionText: "Quelle est la définition d'un système automatique ?",
        options: ["Un ensemble d'éléments qui accomplissent des tâches sans intervention humaine directe", "Une calculatrice programmable", "Un ordinateur personnel"],
        correctOptionIndex: 0
      }
    ]);
  };

  const startEditCourse = (course: Course) => {
    if (isTeacherMode && currentUser && course.teacherId !== currentUser.id) {
      showNotification("⛔ Vous ne pouvez modifier que vos propres cours.");
      return;
    }

    setEditingCourse(course);
    setNewTitle(course.title);
    setNewDesc(course.description);
    setNewSubject(course.subject);
    setNewLevel(course.level);
    setNewCategory(course.category);
    setNewIsPremium(course.isPremium);
    setNewVideoUrl(course.videoUrl || "");
    setNewAuthor(course.author);
    setNewTeacherId(course.teacherId || (isTeacherMode && currentUser ? currentUser.id : ""));
    
    setPdfPath(course.pdfUrl || "");
    setExercisesPath(course.exercisesUrl || "");
    setAnswersPath(course.answersUrl || "");
    setThumbnailPath(course.thumbnailUrl || "");
    setVideoPath(course.videoUrl || "");
    setUploadProgress({});
    
    setChaptersInput(course.chapters.map(ch => ({
      id: ch.id,
      title: ch.title,
      duration: ch.duration
    })));
    
    if (course.quiz) {
      setQuizTitle(course.quiz.title);
      setQuizQuestions(course.quiz.questions.map(q => ({
        id: q.id,
        questionText: q.questionText,
        options: [...q.options],
        correctOptionIndex: q.correctOptionIndex
      })));
    } else {
      setQuizTitle("Quiz d'évaluation finale");
      setQuizQuestions([]);
    }
    
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCreateAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim()) return;

    const newAnn: Announcement = {
      id: `ann-${Math.random().toString().substring(3, 7)}`,
      title: annTitle,
      content: annContent,
      date: new Date().toISOString().split("T")[0],
      category: annCategory
    };

    onAddAnnouncement(newAnn);
    showNotification("📢 Annonce publiée avec succès !");
    setAnnTitle("");
    setAnnContent("");
  };

  const handleSaveSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const links: SocialLinks = {
      facebook: fbLink,
      instagram: instaLink,
      whatsapp: whatsappLink,
      tiktok: tiktokLink
    };
    onSaveSettings(links);
    showNotification("⚙️ Paramètres de la plateforme mis à jour !");
  };

  // AUTOMATIC CREDENTIALS GENERATORS
  const generateTempPassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pass = "FD-";
    for (let i = 0; i < 5; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
  };

  const generateUserId = (role: "student" | "teacher" | "admin") => {
    const prefix = role === "student" ? "STD" : role === "teacher" ? "TCH" : "ADM";
    const num = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${num}`;
  };

  const generateEmail = (name: string, role: "student" | "teacher" | "admin") => {
    const sanitized = name.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove accents
      .replace(/[^a-z0-9\s]/g, "") // remove special chars
      .trim()
      .replace(/\s+/g, ".");
    
    const domain = role === "student" ? "student.feedni.tn" : role === "teacher" ? "teacher.feedni.tn" : "admin.feedni.tn";
    return `${sanitized || "user"}@${domain}`;
  };

  // USER MANAGEMENT ACTIONS
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFullName.trim()) return;

    const uId = generateUserId(createRole);
    const uEmail = generateEmail(userFullName, createRole);
    const tempPass = generateTempPassword();

    const newUser: UserProfile = {
      id: uId,
      fullName: userFullName.trim(),
      email: uEmail,
      password: tempPass,
      temporaryPassword: tempPass,
      mustChangePassword: true,
      role: createRole,
      isActive: true,
      joinedDate: new Date().toISOString().split("T")[0],
      avatar: createRole === "admin" 
        ? "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150"
        : createRole === "teacher"
        ? "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150"
        : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
      level: createRole === "student" ? studentLevel : undefined,
      assignedSubjects: createRole !== "admin" ? selectedSubjects : undefined,
      assignedCourses: createRole !== "admin" ? selectedCourses : undefined,
      subscription: createRole === "student" ? createSubscription : undefined
    };

    onAddUser(newUser);

    // Save newly created credentials to display to Admin
    setCreatedCredentials({
      id: uId,
      fullName: newUser.fullName,
      email: newUser.email,
      role: createRole,
      tempPass
    });

    showNotification(`👤 Compte ${createRole === "student" ? "étudiant" : createRole === "teacher" ? "enseignant" : "admin"} généré !`);
    
    // Reset Form
    setUserFullName("");
    setSelectedCourses([]);
  };

  const handleToggleUserActive = (userItem: UserProfile) => {
    const updated = {
      ...userItem,
      isActive: userItem.isActive === false ? true : false
    };
    onUpdateUser(updated);
    showNotification(`👤 Compte de ${userItem.fullName} ${updated.isActive ? "activé" : "désactivé"} !`);
  };

  const handleResetUserPassword = (userItem: UserProfile) => {
    const newTempPass = generateTempPassword();
    const updated = {
      ...userItem,
      password: newTempPass,
      temporaryPassword: newTempPass,
      mustChangePassword: true
    };
    onUpdateUser(updated);

    // Show temporary password card to copy
    setCreatedCredentials({
      id: userItem.id,
      fullName: userItem.fullName,
      email: userItem.email,
      role: userItem.role,
      tempPass: newTempPass
    });

    showNotification(`🔑 Mot de passe réinitialisé pour ${userItem.fullName} !`);
  };

  const handleDeleteUserClick = (userItem: UserProfile) => {
    if (userItem.id === "admin-tasnim" || userItem.id === "ADM-1001") {
      alert("Erreur : Impossible de supprimer le compte administrateur principal.");
      return;
    }

    if (window.confirm(`⚠️ Êtes-vous sûr de vouloir supprimer définitivement le compte de "${userItem.fullName}" (${userItem.id}) ? Toutes ses données de progression seront perdues.`)) {
      onDeleteUser(userItem.id);
      showNotification("🗑️ Compte utilisateur supprimé !");
    }
  };

  const toggleSubjectSelection = (subj: string) => {
    if (selectedSubjects.includes(subj)) {
      setSelectedSubjects(selectedSubjects.filter(s => s !== subj));
    } else {
      setSelectedSubjects([...selectedSubjects, subj]);
    }
  };

  const toggleCourseSelection = (courseId: string) => {
    if (selectedCourses.includes(courseId)) {
      setSelectedCourses(selectedCourses.filter(id => id !== courseId));
    } else {
      setSelectedCourses([...selectedCourses, courseId]);
    }
  };

  // Filtered users search list
  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      u.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.id.toLowerCase().includes(userSearch.toLowerCase());
    
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesStatus = 
      statusFilter === "all" 
        ? true 
        : statusFilter === "active" 
        ? u.isActive !== false 
        : u.isActive === false;

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Toast Alert */}
      {notif && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white py-3.5 px-6 rounded-2xl shadow-2xl z-50 flex items-center gap-2.5 animate-in slide-in-from-top-5 duration-300">
          <CheckCircle2 className="h-5 w-5 text-feedni-mint" />
          <span className="text-sm font-semibold">{notif}</span>
        </div>
      )}

      {/* Admin header */}
      <div className={`p-8 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6`}>
        <div>
          <span className="bg-feedni-lavender text-feedni-violet text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Superviseur Admin
          </span>
          <h2 className={`text-2xl md:text-3xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"} tracking-tight mt-2`}>
            Espace d'Administration
          </h2>
          <p className="text-sm text-slate-400">
            Gérez la bibliothèque de cours, diffusez des communiqués officiels, et administrez la sécurité des comptes de l'établissement.
          </p>
        </div>
      </div>

      {/* Platform Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        
        <div className={`p-5 rounded-2xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="p-3 bg-violet-100 dark:bg-violet-950/40 text-feedni-violet rounded-xl">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Élèves & Enseignants</span>
            <span className={`text-lg font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{users.length}</span>
          </div>
        </div>

        <div className={`p-5 rounded-2xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="p-3 bg-sky-100 dark:bg-sky-950/40 text-feedni-blue rounded-xl">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Cours en ligne</span>
            <span className={`text-lg font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{visibleCourses.length}</span>
          </div>
        </div>

        <div className={`p-5 rounded-2xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="p-3 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 rounded-xl">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Vidéos publiées</span>
            <span className={`text-lg font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{stats.totalVideos}</span>
          </div>
        </div>

        <div className={`p-5 rounded-2xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="p-3 bg-rose-100 dark:bg-rose-950/40 text-rose-500 rounded-xl">
            <Download className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Téléchargements</span>
            <span className={`text-lg font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{stats.totalDownloads}</span>
          </div>
        </div>

      </div>

      {/* Internal Navigation tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm">
        <button
          onClick={() => setActiveTab("courses")}
          className={`pb-3 font-bold transition-all border-b-2 cursor-pointer ${activeTab === "courses" ? "border-feedni-violet text-feedni-violet" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          📚 {isTeacherMode ? "Mes Cours" : "Cours & Vidéos"} ({visibleCourses.length})
        </button>
        {!isTeacherMode && (
          <button
            onClick={() => setActiveTab("users")}
            className={`pb-3 font-bold transition-all border-b-2 cursor-pointer ${activeTab === "users" ? "border-feedni-violet text-feedni-violet" : "border-transparent text-slate-400 hover:text-slate-600"}`}
          >
            👥 Gestion Utilisateurs ({users.length})
          </button>
        )}
        {!isTeacherMode && (
          <button
            onClick={() => setActiveTab("announcements")}
            className={`pb-3 font-bold transition-all border-b-2 cursor-pointer ${activeTab === "announcements" ? "border-feedni-violet text-feedni-violet" : "border-transparent text-slate-400 hover:text-slate-600"}`}
          >
            📢 Communiqués ({announcements.length})
          </button>
        )}
        {!isTeacherMode && (
          <button
            onClick={() => setActiveTab("settings")}
            className={`pb-3 font-bold transition-all border-b-2 cursor-pointer ${activeTab === "settings" ? "border-feedni-violet text-feedni-violet" : "border-transparent text-slate-400 hover:text-slate-600"}`}
          >
            ⚙️ Liens & Contacts
          </button>
        )}
      </div>


      {/* Tab Contents: 1. Courses Manager */}
      {activeTab === "courses" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* New Course Form */}
          <div className={`lg:col-span-2 p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
            <div className="flex items-center gap-2 mb-6">
              <Plus className="h-5 w-5 text-feedni-violet" />
              <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Créer une nouvelle formation</h3>
            </div>

            <form onSubmit={handleCreateCourseSubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Titre de la formation</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ex: Les intégrales et fonctions primitives"
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Auteur / Enseignant</label>
                  <input
                    type="text"
                    required
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    disabled={isTeacherMode}
                    placeholder="ex: Prof. Tasnim Abbes"
                    className={`w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100 ${isTeacherMode ? "opacity-60 cursor-not-allowed" : ""}`}
                  />
                  {!isTeacherMode && (
                    <div className="mt-2">
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Assigner à un compte enseignant (optionnel)</label>
                      <select
                        value={newTeacherId}
                        onChange={(e) => setNewTeacherId(e.target.value)}
                        className="w-full p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                      >
                        <option value="">— Non assigné (géré par l'admin) —</option>
                        {users.filter((u) => u.role === "teacher").map((t) => (
                          <option key={t.id} value={t.id}>{t.fullName}</option>
                        ))}
                      </select>
                      <span className="text-[9px] text-slate-400 block mt-1">
                        Si assigné, cet enseignant pourra modifier/supprimer ce cours depuis son propre tableau de bord.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Description complète</label>
                <textarea
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Expliquez en détail les objectifs pédagogiques..."
                  rows={3}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Matière</label>
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  >
                    <option value="Mathématiques">Mathématiques</option>
                    <option value="Algorithmique">Algorithmique</option>
                    <option value="Physique">Physique</option>
                    <option value="STI">STI</option>
                    <option value="Programmation">Programmation</option>
                    <option value="Français">Français</option>
                    <option value="Anglais">Anglais</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Niveau scolaire</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  >
                    <option value="Bac Informatique">Bac Informatique</option>
                    <option value="Bac Sciences">Bac Sciences</option>
                    <option value="Bac Technique">Bac Technique</option>
                    <option value="Bac Mathématiques">Bac Mathématiques</option>
                    <option value="Tous Niveaux">Tous Niveaux</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Type d'affichage initial</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as Course["category"])}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  >
                    <option value="Cours">Cours complet</option>
                    <option value="Vidéos">Vidéo phare</option>
                    <option value="PDF">Fiche résumé PDF</option>
                    <option value="Exercices">Série d'exercices</option>
                    <option value="Corrigés">Correction officielle</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">URL de la vidéo principale (Embed)</label>
                  <input
                    type="text"
                    required
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center mt-6">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIsPremium}
                      onChange={(e) => setNewIsPremium(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-feedni-violet focus:ring-feedni-violet cursor-pointer"
                    />
                    <span>Verrouiller cette formation en PREMIUM 🔐</span>
                  </label>
                </div>
              </div>

              {/* Media and File Uploads to Supabase Storage */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <span className="text-xs font-bold text-slate-500 uppercase block mb-1">📁 Médias & Ressources de la Formation (Supabase Storage)</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Thumbnail upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block mb-1 flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5 text-feedni-violet" /> Vignette de couverture (thumbnails)
                      </span>
                      <p className="text-[10px] text-slate-400 mb-3">Format JPEG ou PNG recommandé pour l'illustration.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <label className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                        <Upload className="h-3.5 w-3.5" /> Choisir une image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleStorageUpload("thumbnails", file, setThumbnailPath);
                          }}
                        />
                      </label>
                      
                      {uploadProgress["thumbnails"] === "uploading" && (
                        <span className="text-[10px] text-amber-500 font-semibold animate-pulse">Envoi en cours...</span>
                      )}
                      {uploadProgress["thumbnails"] === "success" && (
                        <span className="text-[10px] text-green-500 font-semibold">✔ Téléversé</span>
                      )}
                      {uploadProgress["thumbnails"] === "error" && (
                        <span className="text-[10px] text-red-500 font-semibold">❌ Échec</span>
                      )}
                    </div>
                    {thumbnailPath && (
                      <div className="mt-3 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400 truncate">
                        <span className="truncate max-w-[150px]">{thumbnailPath}</span>
                        <button type="button" onClick={() => setThumbnailPath("")} className="text-red-400 hover:text-red-600 font-bold ml-1">Effacer</button>
                      </div>
                    )}
                  </div>

                  {/* Course Video Upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block mb-1 flex items-center gap-1">
                        <Film className="h-3.5 w-3.5 text-feedni-violet" /> Vidéo principale du cours (course-videos)
                      </span>
                      <p className="text-[10px] text-slate-400 mb-3">Si téléversé, remplace l'URL de vidéo d'intégration ci-dessus.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <label className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                        <Upload className="h-3.5 w-3.5" /> Choisir une vidéo
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleStorageUpload("course-videos", file, setVideoPath);
                          }}
                        />
                      </label>
                      
                      {uploadProgress["course-videos"] === "uploading" && (
                        <span className="text-[10px] text-amber-500 font-semibold animate-pulse">Envoi en cours...</span>
                      )}
                      {uploadProgress["course-videos"] === "success" && (
                        <span className="text-[10px] text-green-500 font-semibold">✔ Téléversé</span>
                      )}
                      {uploadProgress["course-videos"] === "error" && (
                        <span className="text-[10px] text-red-500 font-semibold">❌ Échec</span>
                      )}
                    </div>
                    {videoPath && (
                      <div className="mt-3 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-400 truncate">
                        <span className="truncate max-w-[150px]">{videoPath}</span>
                        <button type="button" onClick={() => setVideoPath("")} className="text-red-400 hover:text-red-600 font-bold ml-1">Effacer</button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Lecture PDF Upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block mb-1 flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-feedni-violet" /> Support de cours PDF (course-pdfs)
                      </span>
                      <p className="text-[10px] text-slate-400 mb-3">La fiche résumé du cours téléchargeable.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <label className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                        <Upload className="h-3.5 w-3.5" /> PDF Cours
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleStorageUpload("course-pdfs", file, setPdfPath);
                          }}
                        />
                      </label>
                      
                      {uploadProgress["course-pdfs"] === "uploading" && (
                        <span className="text-[10px] text-amber-500 font-semibold animate-pulse">...</span>
                      )}
                      {uploadProgress["course-pdfs"] === "success" && (
                        <span className="text-[10px] text-green-500 font-semibold">✔</span>
                      )}
                      {uploadProgress["course-pdfs"] === "error" && (
                        <span className="text-[10px] text-red-500 font-semibold">❌</span>
                      )}
                    </div>
                    {pdfPath && (
                      <div className="mt-3 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[9px] font-mono text-slate-400 truncate">
                        <span className="truncate max-w-[90px]">{pdfPath}</span>
                        <button type="button" onClick={() => setPdfPath("")} className="text-red-400 hover:text-red-600 font-bold ml-1">X</button>
                      </div>
                    )}
                  </div>

                  {/* Exercises PDF Upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block mb-1 flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-feedni-violet" /> Série d'exercices PDF (exercises)
                      </span>
                      <p className="text-[10px] text-slate-400 mb-3">Les énoncés de la série d'exercices pratiques.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <label className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                        <Upload className="h-3.5 w-3.5" /> PDF Série
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleStorageUpload("exercises", file, setExercisesPath);
                          }}
                        />
                      </label>
                      
                      {uploadProgress["exercises"] === "uploading" && (
                        <span className="text-[10px] text-amber-500 font-semibold animate-pulse">...</span>
                      )}
                      {uploadProgress["exercises"] === "success" && (
                        <span className="text-[10px] text-green-500 font-semibold">✔</span>
                      )}
                      {uploadProgress["exercises"] === "error" && (
                        <span className="text-[10px] text-red-500 font-semibold">❌</span>
                      )}
                    </div>
                    {exercisesPath && (
                      <div className="mt-3 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[9px] font-mono text-slate-400 truncate">
                        <span className="truncate max-w-[90px]">{exercisesPath}</span>
                        <button type="button" onClick={() => setExercisesPath("")} className="text-red-400 hover:text-red-600 font-bold ml-1">X</button>
                      </div>
                    )}
                  </div>

                  {/* Solutions PDF Upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-500 block mb-1 flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-feedni-violet" /> Corrigé Détaillé PDF (solutions)
                      </span>
                      <p className="text-[10px] text-slate-400 mb-3">Le document de correction pas-à-pas.</p>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <label className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95">
                        <Upload className="h-3.5 w-3.5" /> PDF Corrigé
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleStorageUpload("solutions", file, setAnswersPath);
                          }}
                        />
                      </label>
                      
                      {uploadProgress["solutions"] === "uploading" && (
                        <span className="text-[10px] text-amber-500 font-semibold animate-pulse">...</span>
                      )}
                      {uploadProgress["solutions"] === "success" && (
                        <span className="text-[10px] text-green-500 font-semibold">✔</span>
                      )}
                      {uploadProgress["solutions"] === "error" && (
                        <span className="text-[10px] text-red-500 font-semibold">❌</span>
                      )}
                    </div>
                    {answersPath && (
                      <div className="mt-3 p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-[9px] font-mono text-slate-400 truncate">
                        <span className="truncate max-w-[90px]">{answersPath}</span>
                        <button type="button" onClick={() => setAnswersPath("")} className="text-red-400 hover:text-red-600 font-bold ml-1">X</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Add Chapters List inside Course creation */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-500 uppercase">Chapitres vidéo de la formation</span>
                  <button
                    type="button"
                    onClick={handleAddChapter}
                    className="text-xs font-bold text-feedni-violet flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Ajouter un chapitre
                  </button>
                </div>
                
                {chaptersInput.map((chap, idx) => (
                  <div key={idx} className="flex gap-2.5 items-center animate-in slide-in-from-top-1 duration-200">
                    <input
                      type="text"
                      required
                      placeholder={`ex: Chapitre ${idx + 1} - Titre`}
                      value={chap.title}
                      onChange={(e) => {
                        const next = [...chaptersInput];
                        next[idx].title = e.target.value;
                        setChaptersInput(next);
                      }}
                      className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Durée (ex: 12:45)"
                      value={chap.duration}
                      onChange={(e) => {
                        const next = [...chaptersInput];
                        next[idx].duration = e.target.value;
                        setChaptersInput(next);
                      }}
                      className="w-24 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100 text-center"
                    />
                    {chaptersInput.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChapter(idx)}
                        className="p-2.5 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-all cursor-pointer"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add interactive Quiz inside Course creation */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-slate-500 uppercase block">Quiz de validation</span>
                    <input
                      type="text"
                      value={quizTitle}
                      onChange={(e) => setQuizTitle(e.target.value)}
                      placeholder="Titre du questionnaire"
                      className="text-xs font-semibold bg-transparent border-b border-slate-200 outline-none text-slate-600 mt-1 pb-1 w-64"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddQuizQuestion}
                    className="text-xs font-bold text-feedni-violet flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Ajouter une question
                  </button>
                </div>

                {quizQuestions.map((q, qIdx) => (
                  <div key={qIdx} className="p-4 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800 rounded-2xl space-y-3 relative animate-in slide-in-from-top-2 duration-300">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-400">Question #{qIdx + 1}</span>
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuizQuestion(qIdx)}
                          className="p-1 text-red-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    
                    <input
                      type="text"
                      required
                      placeholder="Intitulé de la question (ex: Quelle est l'impédance d'une résistance ?)"
                      value={q.questionText}
                      onChange={(e) => {
                        const next = [...quizQuestions];
                        next[qIdx].questionText = e.target.value;
                        setQuizQuestions(next);
                      }}
                      className="w-full p-2.5 bg-white border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <input
                          key={oIdx}
                          type="text"
                          required
                          placeholder={`Option ${oIdx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...quizQuestions];
                            next[qIdx].options[oIdx] = e.target.value;
                            setQuizQuestions(next);
                          }}
                          className={`p-2.5 bg-white border rounded-xl text-xs outline-none text-slate-800 ${q.correctOptionIndex === oIdx ? "border-feedni-violet ring-1 ring-feedni-violet" : "border-slate-200 dark:border-slate-800"}`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold text-slate-400">Réponse correcte :</span>
                      <div className="flex gap-2">
                        {q.options.map((_, oIdx) => (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              const next = [...quizQuestions];
                              next[qIdx].correctOptionIndex = oIdx;
                              setQuizQuestions(next);
                            }}
                            className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${q.correctOptionIndex === oIdx ? "bg-feedni-violet border-feedni-violet text-white" : "bg-white border-slate-200 text-slate-500"}`}
                          >
                            Option {oIdx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                {editingCourse && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(null);
                      setNewTitle("");
                      setNewDesc("");
                      setPdfPath("");
                      setExercisesPath("");
                      setAnswersPath("");
                      setThumbnailPath("");
                      setVideoPath("");
                      setUploadProgress({});
                      setChaptersInput([
                        { title: "Introduction générale", duration: "10:15" },
                        { title: "Exercices d'application", duration: "15:40" }
                      ]);
                      setQuizQuestions([
                        {
                          questionText: "Quelle est la définition d'un système automatique ?",
                          options: ["Un ensemble d'éléments qui accomplissent des tâches sans intervention humaine directe", "Une calculatrice programmable", "Un ordinateur personnel"],
                          correctOptionIndex: 0
                        }
                      ]);
                    }}
                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs py-3 px-6 rounded-xl transition-all cursor-pointer"
                  >
                    Annuler l'édition
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-sm py-3 px-6 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <Sparkles className="h-4 w-4 animate-spin" style={{ animationDuration: "3s" }} /> 
                  {editingCourse ? "Enregistrer les modifications" : "Publier la formation"}
                </button>
              </div>

            </form>
          </div>

          {/* Delete / View Courses Grid */}
          <div className="space-y-4">
            <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Formations actives ({visibleCourses.length})</h3>
            
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {visibleCourses.map((course) => (
                <div
                  key={course.id}
                  className={`p-4 rounded-2xl border ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"} shadow-sm flex items-center justify-between gap-4 group`}
                >
                  <div className="min-w-0">
                    <span className="text-[9px] font-extrabold bg-feedni-lavender text-feedni-violet px-2 py-0.5 rounded-full uppercase">
                      {course.subject}
                    </span>
                    <h4 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-800"} truncate mt-1.5`}>
                      {course.title}
                    </h4>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Par {course.author}</span>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditCourse(course)}
                      className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-slate-200 rounded-xl transition-all hover:scale-105 cursor-pointer"
                      title="Modifier la formation"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Voulez-vous supprimer définitivement le cours "${course.title}" ?`)) {
                          onDeleteCourse(course.id);
                          showNotification("🗑️ Cours supprimé !");
                        }
                      }}
                      className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-all hover:scale-105 cursor-pointer"
                    >
                      <Trash className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* Tab Contents: 2. USER MANAGEMENT */}
      {activeTab === "users" && (
        <div className="space-y-8 animate-in fade-in duration-300">
          
          {/* POPUP Success Cards: Show generated credentials of created or reset accounts */}
          {createdCredentials && (
            <div className="bg-gradient-to-r from-feedni-violet/10 to-feedni-blue/10 border-2 border-feedni-violet/30 p-6 rounded-3xl animate-in zoom-in-95 duration-300 shadow-lg relative">
              <button 
                onClick={() => setCreatedCredentials(null)}
                className="absolute top-4 right-4 p-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              
              <div className="flex items-start gap-4">
                <div className="p-3 bg-feedni-lavender text-feedni-violet rounded-2xl shrink-0">
                  <Lock className="h-6 w-6" />
                </div>
                <div className="space-y-3 flex-1">
                  <div>
                    <span className="bg-feedni-violet text-white text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      Identifiants de Connexion Générés 🔑
                    </span>
                    <h4 className="text-base font-extrabold text-slate-800 dark:text-white mt-1">
                      {createdCredentials.fullName} ({createdCredentials.role.toUpperCase()})
                    </h4>
                    <p className="text-xs text-slate-400">
                      Veuillez copier et partager ces informations de connexion de manière sécurisée avec l'étudiant.
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-850 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-bold uppercase mb-0.5">Identifiant unique ID</span>
                      <code className="bg-slate-50 dark:bg-slate-900 px-2.5 py-1 rounded text-slate-700 dark:text-slate-300 font-mono text-xs block truncate select-all">
                        {createdCredentials.id}
                      </code>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-bold uppercase mb-0.5">Adresse E-mail</span>
                      <code className="bg-slate-50 dark:bg-slate-900 px-2.5 py-1 rounded text-slate-700 dark:text-slate-300 font-mono text-xs block truncate select-all">
                        {createdCredentials.email}
                      </code>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-bold uppercase mb-0.5">Mot de Passe Temporaire</span>
                      <code className="bg-feedni-lavender px-2.5 py-1 rounded text-feedni-violet font-mono text-xs font-bold block select-all">
                        {createdCredentials.tempPass}
                      </code>
                    </div>
                  </div>
                  
                  <p className="text-[10px] text-slate-400 italic">
                    ℹ️ L'étudiant sera automatiquement contraint de remplacer ce mot de passe temporaire dès sa toute première tentative de connexion.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Grid Layout: Left Create Form, Right Table/List */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            
            {/* 1. CREATE USER SIDEBAR FORM */}
            <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm self-start`}>
              <div className="flex items-center gap-2 mb-6">
                <UserPlus className="h-5 w-5 text-feedni-violet" />
                <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Générer un Compte</h3>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1.5">Rôle du compte</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { value: "student", label: "Élève 🎓" },
                      { value: "teacher", label: "Prof 👨‍🏫" },
                      { value: "admin", label: "Admin 🛡️" }
                    ].map((btn) => (
                      <button
                        key={btn.value}
                        type="button"
                        onClick={() => setCreateRole(btn.value as any)}
                        className={`py-2 px-1 text-center font-bold text-[10px] rounded-xl border transition-all cursor-pointer ${createRole === btn.value ? "bg-feedni-violet border-feedni-violet text-white" : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400"}`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1.5">Nom complet de l'utilisateur</label>
                  <input
                    type="text"
                    required
                    value={userFullName}
                    onChange={(e) => setUserFullName(e.target.value)}
                    placeholder="ex: Youssef Chahed"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100 focus:bg-white transition-all"
                  />
                </div>

                {createRole === "student" && (
                  <>
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1.5">Niveau de l'étudiant</label>
                      <select
                        value={studentLevel}
                        onChange={(e) => setStudentLevel(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                      >
                        <option value="Bac Informatique">Bac Informatique</option>
                        <option value="Bac Sciences">Bac Sciences</option>
                        <option value="Bac Technique">Bac Technique</option>
                        <option value="Bac Mathématiques">Bac Mathématiques</option>
                        <option value="Licence">Licence / Supérieur</option>
                        <option value="7ème année">7ème année</option>
                        <option value="9ème année">9ème année</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1.5">Type d'abonnement</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: "Free", label: "🆓 Free" },
                          { value: "Premium", label: "👑 Premium" }
                        ].map((sub) => (
                          <button
                            key={sub.value}
                            type="button"
                            onClick={() => setCreateSubscription(sub.value as any)}
                            className={`py-2 px-1 text-center font-bold text-xs rounded-xl border transition-all cursor-pointer ${createSubscription === sub.value ? "bg-feedni-violet border-feedni-violet text-white" : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400"}`}
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {createRole !== "admin" && (
                  <>
                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1.5">Matières affectées</label>
                      <div className="flex flex-wrap gap-1.5">
                        {["Mathématiques", "Algorithmique", "Physique", "STI", "Français", "Anglais"].map((subj) => {
                          const isSelected = selectedSubjects.includes(subj);
                          return (
                            <button
                              key={subj}
                              type="button"
                              onClick={() => toggleSubjectSelection(subj)}
                              className={`py-1 px-2 text-[10px] font-semibold rounded-lg border transition-all cursor-pointer ${isSelected ? "bg-slate-200 dark:bg-slate-800 text-feedni-violet border-feedni-violet" : "bg-transparent border-slate-200 dark:border-slate-800 text-slate-400"}`}
                            >
                              {subj}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-500 block mb-1.5">Formations assignées</label>
                      <div className="max-h-28 overflow-y-auto space-y-1 pr-1 text-[10px]">
                        {courses.map((c) => {
                          const isSelected = selectedCourses.includes(c.id);
                          return (
                            <label key={c.id} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleCourseSelection(c.id)}
                                className="h-3.5 w-3.5 rounded text-feedni-violet border-slate-300 focus:ring-0"
                              />
                              <span className="truncate">{c.title} ({c.level})</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full bg-feedni-violet hover:bg-[#6c5fc4] text-white py-2.5 px-4 rounded-xl font-bold text-xs tracking-wide shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5 pt-3"
                >
                  <UserPlus className="h-4 w-4" /> Générer les Accès Compte
                </button>
              </form>
            </div>

            {/* 2. SEARCH & LIST USERS */}
            <div className={`xl:col-span-2 p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm space-y-6`}>
              
              {/* Search & Filter Header */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                  Répertoire de l'Établissement ({filteredUsers.length})
                </h3>
                
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {/* Search box */}
                  <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                    <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Rechercher élève, id..."
                      className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100 focus:bg-white transition-all"
                    />
                  </div>
                  
                  {/* Role dropdown */}
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <option value="all">Tous Rôles</option>
                    <option value="student">Élèves</option>
                    <option value="teacher">Enseignants</option>
                    <option value="admin">Administrateurs</option>
                  </select>

                  {/* Status dropdown */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <option value="all">Tous Statuts</option>
                    <option value="active">Actifs</option>
                    <option value="inactive">Désactivés</option>
                  </select>
                </div>
              </div>

              {/* Users list grid / table */}
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-2">
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-400 font-semibold italic">
                    Aucun compte utilisateur ne correspond à vos critères de recherche.
                  </div>
                ) : (
                  filteredUsers.map((uItem) => {
                    const isActive = uItem.isActive !== false;
                    return (
                      <div
                        key={uItem.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          !isActive 
                            ? "bg-slate-50/50 dark:bg-slate-950/20 border-dashed border-slate-200 dark:border-slate-900 opacity-60" 
                            : theme === "dark" 
                            ? "bg-slate-900/40 border-slate-800" 
                            : "bg-white border-slate-100 shadow-sm"
                        } flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}
                      >
                        {/* Left metadata profile row */}
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={uItem.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"}
                            alt={uItem.fullName}
                            className="h-9 w-9 rounded-full object-cover shrink-0 border border-slate-200"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs truncate text-slate-800 dark:text-slate-100 block leading-tight">{uItem.fullName}</span>
                              <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-full uppercase shrink-0 ${
                                uItem.role === "admin" 
                                  ? "bg-emerald-100 text-emerald-700" 
                                  : uItem.role === "teacher" 
                                  ? "bg-sky-100 text-sky-700" 
                                  : "bg-violet-100 text-feedni-violet"
                              }`}>
                                {uItem.role}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block truncate font-mono mt-0.5 leading-none">{uItem.email} • ID: {uItem.id}</span>
                            
                            {/* Course/Level assignment subtitles */}
                            <div className="flex items-center gap-1.5 mt-1">
                              {uItem.level && (
                                <span className="text-[9px] font-extrabold text-slate-400 bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded-md leading-none">
                                  {uItem.level}
                                </span>
                              )}
                              {uItem.assignedSubjects && uItem.assignedSubjects.length > 0 && (
                                <span className="text-[9px] font-semibold text-slate-400 leading-none truncate max-w-xs">
                                  📚 {uItem.assignedSubjects.join(", ")}
                                </span>
                              )}
                            </div>

                            {uItem.role === "student" && (
                              <div className="mt-2 flex items-center gap-1.5 bg-slate-50/80 dark:bg-slate-950 p-1.5 px-2.5 rounded-xl border border-slate-100 dark:border-slate-850 w-fit">
                                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Abonnement :</span>
                                <select
                                  value={uItem.subscription || "Free"}
                                  onChange={(e) => {
                                    const nextUser = {
                                      ...uItem,
                                      subscription: e.target.value as "Free" | "Premium"
                                    };
                                    onUpdateUser(nextUser);
                                    showNotification(`🎓 Abonnement de ${uItem.fullName} mis à jour : ${e.target.value} !`);
                                  }}
                                  className="text-[10px] font-extrabold p-0.5 px-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer outline-none focus:border-feedni-violet"
                                >
                                  <option value="Free">🆓 Free</option>
                                  <option value="Premium">👑 Premium</option>
                                </select>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right operations columns */}
                        <div className="flex items-center gap-2 md:self-center shrink-0 w-full md:w-auto justify-end border-t md:border-t-0 pt-2.5 md:pt-0">
                          
                          {/* View progress specifically for students */}
                          {uItem.role === "student" && (
                            <button
                              type="button"
                              onClick={() => setSelectedStudentProgress(uItem)}
                              title="Suivi de Progression"
                              className="p-1.5 bg-feedni-lavender text-feedni-violet hover:bg-feedni-violet hover:text-white rounded-xl transition-all hover:scale-105 cursor-pointer text-[11px] font-bold flex items-center gap-1"
                            >
                              <Eye className="h-3.5 w-3.5" /> Progress
                            </button>
                          )}

                          {/* Reset temp password */}
                          <button
                            type="button"
                            onClick={() => handleResetUserPassword(uItem)}
                            title="Réinitialiser le Mot de passe"
                            className="p-1.5 text-slate-400 hover:text-feedni-violet hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>

                          {/* Toggle Active Switch */}
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(uItem)}
                            title={isActive ? "Désactiver le compte" : "Activer le compte"}
                            className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                              isActive 
                                ? "text-emerald-500 hover:text-amber-500 hover:bg-amber-50/50" 
                                : "text-amber-500 hover:text-emerald-500 hover:bg-emerald-50/50"
                            }`}
                          >
                            {isActive ? <UserCheck className="h-4 w-4" /> : <UserMinus className="h-4 w-4" />}
                          </button>

                          {/* Delete Account */}
                          <button
                            type="button"
                            onClick={() => handleDeleteUserClick(uItem)}
                            title="Supprimer définitivement"
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50/50 rounded-xl transition-all cursor-pointer"
                          >
                            <Trash className="h-4 w-4" />
                          </button>
                        </div>

                      </div>
                    );
                  })
                )}
              </div>

            </div>

          </div>

          {/* VIEW PROGRESS MODAL OVERLAY */}
          {selectedStudentProgress && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className={`p-6 rounded-3xl w-full max-w-lg shadow-2xl relative border animate-in zoom-in-95 duration-200 ${
                theme === "dark" ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-feedni-lavender text-slate-800"
              }`}>
                <button
                  onClick={() => setSelectedStudentProgress(null)}
                  className="absolute top-4 right-4 p-1.5 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="space-y-6">
                  
                  {/* Student Title header */}
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedStudentProgress.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150"}
                      alt={selectedStudentProgress.fullName}
                      className="h-12 w-12 rounded-full object-cover border border-feedni-violet/30"
                    />
                    <div>
                      <span className="text-[10px] bg-feedni-lavender text-feedni-violet px-2.5 py-0.5 rounded-full uppercase font-extrabold tracking-wider">
                        Tableau de Suivi Étudiant
                      </span>
                      <h3 className="text-lg font-extrabold text-slate-800 dark:text-white leading-tight mt-0.5">
                        {selectedStudentProgress.fullName}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        Niveau: {selectedStudentProgress.level || "Non spécifié"} • {selectedStudentProgress.email}
                      </p>
                    </div>
                  </div>

                  {/* Summary grid bento */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-850 text-center">
                      <Clock className="h-5 w-5 text-feedni-violet mx-auto mb-1" />
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">Watch Time</span>
                      <span className="text-base font-extrabold">
                        {(() => {
                          const userProgressList = (Object.values(progress) as UserProgress[]).filter(p => selectedStudentProgress.assignedCourses?.includes(p.courseId) || true);
                          const totalSec = userProgressList.reduce((acc, p) => acc + (p.watchTimeSeconds || 0), 0);
                          return `${Math.round(totalSec / 60)}m`;
                        })()}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-850 text-center">
                      <Video className="h-5 w-5 text-sky-500 mx-auto mb-1" />
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">Chapitres</span>
                      <span className="text-base font-extrabold">
                        {(() => {
                          const totalCompletedChapters = (Object.values(progress) as UserProgress[]).reduce((sum, p) => sum + (p.completedChapters?.length || 0), 0);
                          return `${totalCompletedChapters} vus`;
                        })()}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-850 text-center">
                      <GraduationCap className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">Quiz Réussis</span>
                      <span className="text-base font-extrabold">
                        {(() => {
                          const passedCount = (Object.values(progress) as UserProgress[]).filter(p => p.quizPassed).length;
                          return `${passedCount}`;
                        })()}
                      </span>
                    </div>
                  </div>

                  {/* Course list tracking rows */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-slate-400 block uppercase border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      Progression par Formation Assignée
                    </span>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {courses.map((c) => {
                        const studentProg = progress[c.id];
                        const completedCount = studentProg ? studentProg.completedChapters.length : 0;
                        const percent = c.chapters.length > 0 ? Math.round((completedCount / c.chapters.length) * 100) : 0;
                        const quizPassed = studentProg ? studentProg.quizPassed : false;
                        
                        return (
                          <div key={c.id} className="p-3 bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850 rounded-xl text-xs space-y-1.5">
                            <div className="flex justify-between items-center gap-2">
                              <span className="font-bold text-slate-700 dark:text-slate-300 truncate">{c.title}</span>
                              <span className="font-mono text-[10px] font-bold text-feedni-violet">{percent}%</span>
                            </div>
                            
                            {/* Custom progress bar */}
                            <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-feedni-violet" style={{ width: `${percent}%` }}></div>
                            </div>
                            
                            <div className="flex justify-between items-center text-[10px] text-slate-400 pt-0.5">
                              <span>{completedCount} sur {c.chapters.length} chapitres</span>
                              <span className={`font-bold uppercase text-[9px] ${quizPassed ? "text-emerald-500" : "text-slate-300"}`}>
                                {quizPassed ? `Quiz Validé (Score: ${studentProg.quizScore || "100"}%)` : "Quiz non validé"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* EDUCATIONAL ROW LEVEL SECURITY (RLS) MONITOR CONSOLE */}
          <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm space-y-4`}>
            <div className="flex items-center gap-2 text-feedni-violet border-b border-slate-100 dark:border-slate-800 pb-3">
              <Shield className="h-5 w-5" />
              <div>
                <h4 className="font-extrabold text-sm text-slate-800 dark:text-white leading-tight">
                  Console Supabase Row Level Security (RLS)
                </h4>
                <p className="text-[10px] text-slate-400">
                  Visualisez comment les règles de contrôle d'accès au niveau des lignes protègent dynamiquement la base de données de Feedni.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl space-y-1.5 border border-slate-100 dark:border-slate-850">
                <span className="font-bold text-feedni-violet block font-mono">1. Table "profiles"</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Contient les comptes élèves, enseignants et administrateurs.
                </p>
                <code className="bg-slate-100 dark:bg-slate-900 p-2 rounded text-[10px] text-slate-600 dark:text-slate-400 block font-mono space-y-1">
                  <div>- SELECT: authenticated()</div>
                  <div>{"- INSERT: auth.jwt() -> role = 'admin'"}</div>
                  <div>- UPDATE: auth.uid() = id</div>
                  <div>{"- DELETE: auth.jwt() -> role = 'admin'"}</div>
                </code>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl space-y-1.5 border border-slate-100 dark:border-slate-850">
                <span className="font-bold text-feedni-violet block font-mono">2. Table "courses"</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Contient les formations, exercices et PDF de la bibliothèque.
                </p>
                <code className="bg-slate-100 dark:bg-slate-900 p-2 rounded text-[10px] text-slate-600 dark:text-slate-400 block font-mono space-y-1">
                  <div>- SELECT: authenticated()</div>
                  <div>{"- INSERT: role IN ('admin', 'teacher')"}</div>
                  <div>{"- UPDATE: role IN ('admin', 'teacher')"}</div>
                  <div>{"- DELETE: auth.jwt() -> role = 'admin'"}</div>
                </code>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl space-y-1.5 border border-slate-100 dark:border-slate-850">
                <span className="font-bold text-feedni-violet block font-mono">3. Table "user_progress"</span>
                <p className="text-slate-400 text-[11px] leading-relaxed">
                  Enregistre l'historique d'étude et les certifications des élèves.
                </p>
                <code className="bg-slate-100 dark:bg-slate-900 p-2 rounded text-[10px] text-slate-600 dark:text-slate-400 block font-mono space-y-1">
                  <div>- SELECT: auth.uid() = student_id OR admin()</div>
                  <div>- INSERT: auth.uid() = student_id</div>
                  <div>- UPDATE: auth.uid() = student_id</div>
                  <div>{"- DELETE: auth.jwt() -> role = 'admin'"}</div>
                </code>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-[10px] p-3 rounded-xl border border-emerald-500/15">
              <Activity className="h-4 w-4 animate-pulse shrink-0" />
              <span>
                <strong>Statut RLS: ACTIF (Sécurisé)</strong> • Supabase Auth valide la signature JWT du jeton d'accès utilisateur à chaque requête client. Les visiteurs non identifiés ne peuvent lire que la page d'accueil d'après l'autorisation anon.
              </span>
            </div>
          </div>

        </div>
      )}

      {/* Tab Contents: 3. Announcements Manager */}
      {activeTab === "announcements" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Create Announcement Form */}
          <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm lg:col-span-2`}>
            <div className="flex items-center gap-2 mb-6">
              <Megaphone className="h-5 w-5 text-feedni-violet" />
              <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Publier un nouveau communiqué</h3>
            </div>

            <form onSubmit={handleCreateAnnouncementSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Titre du communiqué</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="ex: Sessions de Révision en Live pour le Bac 📅"
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100 focus:bg-white transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-2">Catégorie</label>
                  <select
                    value={annCategory}
                    onChange={(e) => setAnnCategory(e.target.value as Announcement["category"])}
                    className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100"
                  >
                    <option value="Général">Général</option>
                    <option value="Examen">Examen / Révisions</option>
                    <option value="Conseil">Conseil d'études</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Contenu du message</label>
                <textarea
                  required
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  placeholder="Écrivez votre message d'information destiné aux étudiants..."
                  rows={4}
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-sm outline-none text-slate-800 dark:text-slate-100 focus:bg-white transition-all"
                ></textarea>
              </div>

              <button
                type="submit"
                className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <Save className="h-4 w-4" /> Diffuser aux élèves
              </button>
            </form>
          </div>

          {/* Delete Announcements Grid */}
          <div className="space-y-4">
            <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Communiqués actifs</h3>
            
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className={`p-4 rounded-2xl border ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"} shadow-sm flex items-start justify-between gap-3`}
                >
                  <div>
                    <span className="text-[8px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full uppercase">
                      {ann.category}
                    </span>
                    <h4 className={`text-xs font-bold ${theme === "dark" ? "text-white" : "text-slate-800"} mt-2`}>
                      {ann.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 mt-1 line-clamp-2">{ann.content}</p>
                    <span className="text-[9px] text-slate-400 block mt-2 font-semibold">Le {ann.date}</span>
                  </div>

                  <button
                    onClick={() => {
                      onDeleteAnnouncement(ann.id);
                      showNotification("🗑️ Communiqué supprimé !");
                    }}
                    className="p-1.5 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-all cursor-pointer flex-shrink-0"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* Tab Contents: 4. Platform Settings Panel */}
      {activeTab === "settings" && (
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm max-w-2xl`}>
          <div className="flex items-center gap-2 mb-6">
            <Settings className="h-5 w-5 text-feedni-violet" />
            <h3 className={`font-bold text-lg ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Liens des Réseaux Sociaux & Contact</h3>
          </div>

          <form onSubmit={handleSaveSettingsSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Facebook</label>
                <input
                  type="text"
                  required
                  value={fbLink}
                  onChange={(e) => setFbLink(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">Instagram</label>
                <input
                  type="text"
                  required
                  value={instaLink}
                  onChange={(e) => setInstaLink(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">WhatsApp (wa.me/numéro)</label>
                <input
                  type="text"
                  required
                  value={whatsappLink}
                  onChange={(e) => setWhatsappLink(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 block mb-2">TikTok</label>
                <input
                  type="text"
                  required
                  value={tiktokLink}
                  onChange={(e) => setTiktokLink(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Save className="h-4 w-4" /> Enregistrer les paramètres
            </button>
          </form>
        </div>
      )}

    </div>
  );
};

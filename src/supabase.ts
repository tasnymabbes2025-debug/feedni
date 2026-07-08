import { createClient } from "@supabase/supabase-js";
import { Course, Announcement, SocialLinks, PlatformStats, UserProfile, UserProgress } from "./types";
import { initialCourses, initialAnnouncements, defaultSocialLinks, initialStats } from "./data";

// 1. SUPABASE CLIENT LAZY INITIALIZATION
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

if (!isSupabaseConfigured) {
  console.warn(
    "[Supabase] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing. Falling back to high-fidelity Local Storage / Mock Database mode."
  );
}

// 2. HELPER TO HANDLE MOCK STORAGE (FALLBACKS)
const getLocalStorage = <T>(key: string, defaultValue: T): T => {
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : defaultValue;
};

const setLocalStorage = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Seed initial users for fallback if they don't exist
const initialUsers: UserProfile[] = [
  {
    id: "ADM-1001",
    fullName: "Tasnim Abbes",
    email: "feedni.bytasnim.2026@gmail.com",
    password: "admin",
    role: "admin",
    isActive: true,
    joinedDate: "2026-06-01",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150"
  },
  {
    id: "STD-2002",
    fullName: "Youssef Chahed",
    email: "student@feedni.tn",
    password: "student",
    role: "student",
    isActive: true,
    joinedDate: "2026-07-01",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=150",
    level: "Bac Informatique",
    assignedSubjects: ["Mathématiques", "Algorithmique"],
    assignedCourses: ["course-1", "course-2"],
    mustChangePassword: false,
    subscription: "Free"
  },
  {
    id: "TCH-3003",
    fullName: "Prof. Slim",
    email: "slim@teacher.feedni.tn",
    password: "teacher",
    role: "teacher",
    isActive: true,
    joinedDate: "2026-06-15",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150",
    assignedSubjects: ["Physique", "STI"],
    assignedCourses: ["course-3"],
    mustChangePassword: false
  }
];

// Initialize mock localStorage if empty
if (!localStorage.getItem("feedni-courses")) setLocalStorage("feedni-courses", initialCourses);
if (!localStorage.getItem("feedni-announcements")) setLocalStorage("feedni-announcements", initialAnnouncements);
if (!localStorage.getItem("feedni-social-links")) setLocalStorage("feedni-social-links", defaultSocialLinks);
if (!localStorage.getItem("feedni-stats")) setLocalStorage("feedni-stats", initialStats);
if (!localStorage.getItem("feedni-users")) setLocalStorage("feedni-users", initialUsers);
if (!localStorage.getItem("feedni-progress")) setLocalStorage("feedni-progress", {});

// =====================================================================
//                       3. DATA BRIDGE API FUNCTIONS
// =====================================================================

// --- COURSES ---
export async function getCourses(): Promise<Course[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<Course[]>("feedni-courses", initialCourses);
  }

  try {
    // Fetch courses with their chapters and quizzes
    const { data: coursesData, error: coursesError } = await supabase
      .from("courses")
      .select(`
        *,
        chapters (*),
        quizzes (
          *,
          quiz_questions (*)
        )
      `)
      .order("created_at", { ascending: false });

    if (coursesError) throw coursesError;

    // Map database structures back to frontend models
    return (coursesData || []).map((c: any) => {
      // Chapters mapped
      const chaptersList = (c.chapters || [])
        .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((ch: any) => ({
          id: ch.id,
          title: ch.title,
          duration: ch.duration
        }));

      // Quizzes mapped
      let quizMapped = undefined;
      const firstQuiz = c.quizzes && c.quizzes[0];
      if (firstQuiz) {
        quizMapped = {
          id: firstQuiz.id,
          title: firstQuiz.title,
          questions: (firstQuiz.quiz_questions || []).map((q: any) => ({
            id: q.id,
            questionText: q.question_text,
            options: q.options,
            correctOptionIndex: q.correct_option_index
          }))
        };
      }

      return {
        id: c.id,
        title: c.title,
        description: c.description,
        subject: c.subject,
        level: c.level,
        category: c.category,
        isPremium: c.is_premium,
        videoUrl: c.video_url || "",
        pdfUrl: c.pdf_url || `pdf-${Math.random().toString().substring(3, 7)}`,
        exercisesUrl: c.exercises_url || `exercises-${Math.random().toString().substring(3, 7)}`,
        answersUrl: c.answers_url || `answers-${Math.random().toString().substring(3, 7)}`,
        thumbnailUrl: c.thumbnail_url || "",
        chapters: chaptersList,
        quiz: quizMapped,
        reviews: [], // Placeholder reviews
        author: c.author,
        teacherId: c.teacher_id || undefined
      };
    });
  } catch (err) {
    console.error("[Supabase] Failed to fetch courses:", err);
    return getLocalStorage<Course[]>("feedni-courses", initialCourses);
  }
}

export async function addCourse(course: Course): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", [course, ...saved]);
    return;
  }

  try {
    // 1. Insert course
    const { error: courseErr } = await supabase.from("courses").insert({
      id: course.id,
      title: course.title,
      description: course.description,
      subject: course.subject,
      level: course.level,
      category: course.category,
      is_premium: course.isPremium,
      video_url: course.videoUrl,
      pdf_url: course.pdfUrl,
      exercises_url: course.exercisesUrl,
      answers_url: course.answersUrl,
      thumbnail_url: course.thumbnailUrl,
      author: course.author,
      teacher_id: course.teacherId || null
    });
    if (courseErr) throw courseErr;

    // 2. Insert chapters
    if (course.chapters && course.chapters.length > 0) {
      const chaptersToInsert = course.chapters.map((ch, idx) => ({
        id: ch.id || `ch-${Math.random().toString().substring(3, 7)}`,
        course_id: course.id,
        title: ch.title,
        duration: ch.duration,
        sort_order: idx
      }));
      const { error: chErr } = await supabase.from("chapters").insert(chaptersToInsert);
      if (chErr) throw chErr;
    }

    // 3. Insert quiz & questions
    if (course.quiz) {
      const { error: quizErr } = await supabase.from("quizzes").insert({
        id: course.quiz.id,
        course_id: course.id,
        title: course.quiz.title
      });
      if (quizErr) throw quizErr;

      if (course.quiz.questions && course.quiz.questions.length > 0) {
        const questionsToInsert = course.quiz.questions.map((q) => ({
          id: q.id || `q-${Math.random().toString().substring(3, 7)}`,
          quiz_id: course.quiz!.id,
          question_text: q.questionText,
          options: q.options,
          correct_option_index: q.correctOptionIndex
        }));
        const { error: qErr } = await supabase.from("quiz_questions").insert(questionsToInsert);
        if (qErr) throw qErr;
      }
    }
  } catch (err) {
    console.error("[Supabase] Failed to add course:", err);
    // Sync locally too on failure
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", [course, ...saved]);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", saved.filter(c => c.id !== courseId));
    return;
  }

  try {
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to delete course:", err);
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", saved.filter(c => c.id !== courseId));
  }
}

export async function updateCourse(course: Course): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", saved.map(c => c.id === course.id ? course : c));
    return;
  }

  try {
    // 1. Update Course Base
    const { error: courseErr } = await supabase
      .from("courses")
      .update({
        title: course.title,
        description: course.description,
        subject: course.subject,
        level: course.level,
        category: course.category,
        is_premium: course.isPremium,
        video_url: course.videoUrl,
        pdf_url: course.pdfUrl,
        exercises_url: course.exercisesUrl,
        answers_url: course.answersUrl,
        thumbnail_url: course.thumbnailUrl,
        author: course.author,
        teacher_id: course.teacherId || null
      })
      .eq("id", course.id);
    if (courseErr) throw courseErr;

    // 2. Cascade delete existing chapters and replace them
    await supabase.from("chapters").delete().eq("course_id", course.id);
    if (course.chapters && course.chapters.length > 0) {
      const chaptersToInsert = course.chapters.map((ch, idx) => ({
        id: ch.id || `ch-${Math.random().toString().substring(3, 7)}`,
        course_id: course.id,
        title: ch.title,
        duration: ch.duration,
        sort_order: idx
      }));
      await supabase.from("chapters").insert(chaptersToInsert);
    }

    // 3. Cascade delete existing quiz & recreate
    await supabase.from("quizzes").delete().eq("course_id", course.id);
    if (course.quiz) {
      await supabase.from("quizzes").insert({
        id: course.quiz.id,
        course_id: course.id,
        title: course.quiz.title
      });

      if (course.quiz.questions && course.quiz.questions.length > 0) {
        const questionsToInsert = course.quiz.questions.map((q) => ({
          id: q.id || `q-${Math.random().toString().substring(3, 7)}`,
          quiz_id: course.quiz!.id,
          question_text: q.questionText,
          options: q.options,
          correct_option_index: q.correctOptionIndex
        }));
        await supabase.from("quiz_questions").insert(questionsToInsert);
      }
    }
  } catch (err) {
    console.error("[Supabase] Failed to update course:", err);
    const saved = getLocalStorage<Course[]>("feedni-courses", initialCourses);
    setLocalStorage("feedni-courses", saved.map(c => c.id === course.id ? course : c));
  }
}

// --- ANNOUNCEMENTS ---
export async function getAnnouncements(): Promise<Announcement[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
  }

  try {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data || []).map((a: any) => ({
      id: a.id,
      title: a.title,
      content: a.content,
      date: a.date,
      category: (a.type === "alert" ? "Examen" : a.type === "success" ? "Conseil" : "Général") as any
    }));
  } catch (err) {
    console.error("[Supabase] Failed to fetch announcements:", err);
    return getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
  }
}

export async function addAnnouncement(ann: Announcement): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
    setLocalStorage("feedni-announcements", [ann, ...saved]);
    return;
  }

  try {
    const dbType = ann.category === "Examen" ? "alert" : ann.category === "Conseil" ? "success" : "info";
    const { error } = await supabase.from("announcements").insert({
      id: ann.id,
      title: ann.title,
      content: ann.content,
      date: ann.date,
      type: dbType,
      is_active: true
    });
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to add announcement:", err);
    const saved = getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
    setLocalStorage("feedni-announcements", [ann, ...saved]);
  }
}

export async function deleteAnnouncement(annId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
    setLocalStorage("feedni-announcements", saved.filter(a => a.id !== annId));
    return;
  }

  try {
    const { error } = await supabase.from("announcements").delete().eq("id", annId);
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to delete announcement:", err);
    const saved = getLocalStorage<Announcement[]>("feedni-announcements", initialAnnouncements);
    setLocalStorage("feedni-announcements", saved.filter(a => a.id !== annId));
  }
}

// --- SOCIAL LINKS ---
export async function getSocialLinks(): Promise<SocialLinks> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<SocialLinks>("feedni-social-links", defaultSocialLinks);
  }

  try {
    const { data, error } = await supabase
      .from("social_links")
      .select("*")
      .eq("id", "global_config")
      .single();

    if (error && error.code !== "PGRST116") throw error; // Ignore Not Found errors
    if (!data) return defaultSocialLinks;

    return {
      facebook: data.facebook || "",
      whatsapp: data.whatsapp || "",
      instagram: data.instagram || "",
      tiktok: data.tiktok || ""
    };
  } catch (err) {
    console.error("[Supabase] Failed to fetch social links:", err);
    return getLocalStorage<SocialLinks>("feedni-social-links", defaultSocialLinks);
  }
}

export async function saveSocialLinks(links: SocialLinks): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    setLocalStorage("feedni-social-links", links);
    return;
  }

  try {
    const { error } = await supabase.from("social_links").upsert({
      id: "global_config",
      facebook: links.facebook,
      whatsapp: links.whatsapp,
      instagram: links.instagram,
      tiktok: links.tiktok
    });
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to save social links:", err);
    setLocalStorage("feedni-social-links", links);
  }
}

// --- PLATFORM STATS ---
export async function getPlatformStats(): Promise<PlatformStats> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<PlatformStats>("feedni-stats", initialStats);
  }

  try {
    const { data, error } = await supabase
      .from("platform_stats")
      .select("*")
      .eq("id", "global_stats")
      .single();

    if (error) throw error;
    return {
      totalCourses: data.total_courses,
      totalVideos: data.total_videos,
      totalStudents: data.total_students,
      totalDownloads: data.total_downloads
    };
  } catch (err) {
    console.error("[Supabase] Failed to fetch stats:", err);
    return getLocalStorage<PlatformStats>("feedni-stats", initialStats);
  }
}

export async function savePlatformStats(stats: PlatformStats): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    setLocalStorage("feedni-stats", stats);
    return;
  }

  try {
    await supabase.from("platform_stats").upsert({
      id: "global_stats",
      total_courses: stats.totalCourses,
      total_videos: stats.totalVideos,
      total_students: stats.totalStudents,
      total_downloads: stats.totalDownloads
    });
  } catch (err) {
    console.error("[Supabase] Failed to save stats:", err);
    setLocalStorage("feedni-stats", stats);
  }
}

// --- STUDENT PROGRESS ---
export async function getStudentProgress(userId: string): Promise<Record<string, UserProgress>> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<Record<string, UserProgress>>("feedni-progress", {});
  }

  try {
    const { data, error } = await supabase
      .from("student_progress")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;

    const progressMap: Record<string, UserProgress> = {};
    (data || []).forEach((row: any) => {
      progressMap[row.course_id] = {
        courseId: row.course_id,
        completedChapters: row.completed_chapters || [],
        quizPassed: row.quiz_passed,
        quizScore: row.quiz_score ?? undefined,
        isFavorite: row.is_favorite,
        watchTimeSeconds: row.watch_time_seconds,
        watchedVideos: row.watched_videos || [],
        lastViewedLesson: row.last_viewed_lesson || ""
      };
    });
    return progressMap;
  } catch (err) {
    console.error("[Supabase] Failed to fetch student progress:", err);
    return getLocalStorage<Record<string, UserProgress>>("feedni-progress", {});
  }
}

export async function saveStudentProgress(userId: string, courseId: string, progress: UserProgress): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<Record<string, UserProgress>>("feedni-progress", {});
    saved[courseId] = progress;
    setLocalStorage("feedni-progress", saved);
    return;
  }

  try {
    const { error } = await supabase.from("student_progress").upsert({
      user_id: userId,
      course_id: courseId,
      completed_chapters: progress.completedChapters,
      quiz_passed: progress.quizPassed,
      quiz_score: progress.quizScore,
      is_favorite: progress.isFavorite,
      watch_time_seconds: progress.watchTimeSeconds,
      watched_videos: progress.watchedVideos || [],
      last_viewed_lesson: progress.lastViewedLesson || "",
      updated_at: new Date().toISOString()
    }, {
      onConflict: "user_id,course_id"
    });
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to save student progress:", err);
    const saved = getLocalStorage<Record<string, UserProgress>>("feedni-progress", {});
    saved[courseId] = progress;
    setLocalStorage("feedni-progress", saved);
  }
}

// --- USERS / PROFILES ---
export async function getUsersList(): Promise<UserProfile[]> {
  if (!isSupabaseConfigured || !supabase) {
    return getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map((u: any) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      subscription: u.subscription,
      level: u.level || undefined,
      assignedSubjects: u.assigned_subjects || [],
      assignedCourses: u.assigned_courses || [],
      avatar: u.avatar || "",
      isActive: u.is_active,
      joinedDate: u.joined_date
    }));
  } catch (err) {
    console.error("[Supabase] Failed to fetch users list:", err);
    return getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
  }
}

export async function updateUserProfile(user: UserProfile): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
    setLocalStorage("feedni-users", saved.map(u => u.id === user.id ? user : u));
    return;
  }

  try {
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: user.fullName,
        role: user.role,
        subscription: user.subscription || "Free",
        level: user.level,
        assigned_subjects: user.assignedSubjects,
        assigned_courses: user.assignedCourses,
        avatar: user.avatar,
        is_active: user.isActive
      })
      .eq("id", user.id);

    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to update user profile:", err);
    const saved = getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
    setLocalStorage("feedni-users", saved.map(u => u.id === user.id ? user : u));
  }
}

export async function deleteUserProfile(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    const saved = getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
    setLocalStorage("feedni-users", saved.filter(u => u.id !== userId));
    return;
  }

  try {
    const { error } = await supabase.from("profiles").delete().eq("id", userId);
    if (error) throw error;
  } catch (err) {
    console.error("[Supabase] Failed to delete user profile:", err);
    const saved = getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
    setLocalStorage("feedni-users", saved.filter(u => u.id !== userId));
  }
}

// Sign-in / Auth interface wrapper
export async function loginWithSupabase(email: string, password: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured || !supabase) {
    // Falls back to local list
    const users = getLocalStorage<UserProfile[]>("feedni-users", initialUsers);
    const matched = users.find(u => u.email.toLowerCase().trim() === email.toLowerCase().trim());
    if (matched && (matched.password === password || matched.temporaryPassword === password)) {
      return matched;
    }
    return null;
  }

  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (authError) throw authError;
    if (!authData.user) return null;

    // Fetch the matched database profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    if (profileError) {
      console.warn("[Supabase] Signed in successfully, but profile record was not found. Creating a baseline student profile.");
      
      // Auto-insert a baseline profile
      const defaultName = authData.user.email?.split("@")[0] || "Étudiant";
      const newProfile = {
        id: authData.user.id,
        email: authData.user.email || email,
        full_name: defaultName,
        role: "student" as const,
        subscription: "Free" as const,
        level: "Bac Informatique",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
        is_active: true,
        joined_date: new Date().toISOString().split("T")[0]
      };
      
      await supabase.from("profiles").insert(newProfile);
      return {
        ...newProfile,
        joinedDate: newProfile.joined_date,
        isActive: newProfile.is_active,
        fullName: newProfile.full_name
      };
    }

    return {
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      role: profile.role,
      subscription: profile.subscription,
      level: profile.level || undefined,
      assignedSubjects: profile.assigned_subjects || [],
      assignedCourses: profile.assigned_courses || [],
      avatar: profile.avatar || "",
      isActive: profile.is_active,
      joinedDate: profile.joined_date
    };
  } catch (err) {
    console.error("[Supabase Auth] Login failed:", err);
    throw err;
  }
}

// Returns the current Supabase session's access token (JWT), or null if not logged in.
// Used to authenticate calls to the /api/admin/* backend routes.
export async function getAccessToken(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || null;
}

export async function updateMyPasswordWithSupabase(newPw: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.updateUser({ password: newPw });
  if (error) throw error;
}

// =====================================================================
//                   SUPABASE STORAGE HELPERS & SECURITY
// =====================================================================

export async function uploadFile(
  bucket: "course-videos" | "course-pdfs" | "exercises" | "solutions" | "thumbnails",
  file: File,
  customPath?: string
): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const path = customPath || `${Date.now()}-${randomStr}.${fileExt}`;

  if (!isSupabaseConfigured || !supabase) {
    console.log(`[Storage Mock] Uploading ${file.name} to bucket ${bucket} as path: ${path}`);
    // Support browser preview by creating an Object URL for current session.
    return URL.createObjectURL(file);
  }

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: true
      });

    if (error) throw error;

    if (bucket === "thumbnails") {
      const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
      return publicUrlData.publicUrl;
    }

    // Return the path within the private bucket
    return path;
  } catch (err) {
    console.error(`[Supabase Storage] Upload to ${bucket} failed:`, err);
    throw err;
  }
}

export async function getSecureFileUrl(
  bucket: "course-videos" | "course-pdfs" | "exercises" | "solutions" | "thumbnails",
  path: string,
  user: UserProfile | null,
  isCoursePremium: boolean
): Promise<string> {
  if (!path) return "";
  
  // If the path is already a full external URL, or a blob / object URL, just return it directly
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }

  // Security check: Only Premium users or Admins/Teachers can access Premium courses
  const hasAccess = !isCoursePremium ||
                    !user || // If not logged in, course view checks will block them anyway, but let's be safe
                    user.role === "admin" ||
                    user.role === "teacher" ||
                    user.subscription === "Premium";

  if (!hasAccess) {
    throw new Error("Accès refusé. Ce contenu haut de gamme est réservé exclusivement aux abonnés Premium.");
  }

  if (!isSupabaseConfigured || !supabase) {
    // If we have a mock string or fallback path, return a simulated path or service url
    return `/api/download-document?title=${encodeURIComponent(path)}&type=${bucket}`;
  }

  try {
    // For thumbnails (public bucket), we can get a public URL
    if (bucket === "thumbnails") {
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      return data.publicUrl;
    }

    // Otherwise, generate a 1-hour secure signed URL
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, 3600);

    if (error) throw error;
    return data.signedUrl;
  } catch (err) {
    console.error(`[Supabase Storage] Failed to get signed URL for ${path} in ${bucket}:`, err);
    // Fallback to local simulated document on failure
    return `/api/download-document?title=${encodeURIComponent(path)}&type=${bucket}`;
  }
}


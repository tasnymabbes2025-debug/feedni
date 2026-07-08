export interface Question {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
}

export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
}

export interface Chapter {
  id: string;
  title: string;
  duration: string;
  videoUrl?: string; // Standard embed url or simulated source
}

export interface Review {
  id: string;
  user: string;
  rating: number;
  content: string;
  date: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  level: string; // e.g., "7ème", "9ème", "Bac Info", "Bac Sciences", "Bac Maths"
  category: "Vidéos" | "Cours" | "PDF" | "Exercices" | "Corrigés" | "Examens" | "Quiz";
  isPremium: boolean;
  videoUrl?: string; // Main lesson video
  chapters: Chapter[];
  pdfUrl?: string; // Lecture notes
  exercisesUrl?: string; // Series pdf
  answersUrl?: string; // Answer sheet pdf
  thumbnailUrl?: string; // Custom uploaded thumbnail
  quiz?: Quiz;
  reviews: Review[];
  author: string;
  teacherId?: string; // profiles.id of the teacher who owns/can edit this course (null/undefined = admin-owned)
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: "Général" | "Examen" | "Conseil";
}

export interface SocialLinks {
  facebook: string;
  instagram: string;
  whatsapp: string;
  tiktok: string;
}

export interface PlatformStats {
  totalStudents: number;
  totalCourses: number;
  totalVideos: number;
  totalDownloads: number;
}

export interface UserProgress {
  courseId: string;
  completedChapters: string[]; // chapterIds
  quizPassed: boolean;
  quizScore?: number;
  isFavorite: boolean;
  watchTimeSeconds: number; // Simulated watch time
  watchedVideos?: string[]; // list of chapterIds/titles representing watched videos
  lastViewedLesson?: string; // chapterId/title representing the last viewed lesson
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: "student" | "admin" | "teacher";
  avatar?: string;
  joinedDate: string;
  password?: string;
  temporaryPassword?: string;
  mustChangePassword?: boolean;
  isActive?: boolean;
  level?: string;
  assignedSubjects?: string[];
  assignedCourses?: string[];
  subscription?: "Free" | "Premium";
}

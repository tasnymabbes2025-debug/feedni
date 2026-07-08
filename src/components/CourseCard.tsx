import React from "react";
import { BookOpen, Award, FileText, CheckCircle2, Lock } from "lucide-react";
import { Course, UserProgress } from "../types";

interface CourseCardProps {
  course: Course;
  progress?: UserProgress;
  onSelect: (course: Course) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, progress, onSelect }) => {
  // Color tag generator based on subject
  const getSubjectColor = (subject: string) => {
    switch (subject.toLowerCase()) {
      case "mathématiques":
        return "bg-violet-100 text-violet-700 border-violet-200";
      case "algorithmique":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "physique":
        return "bg-sky-100 text-sky-700 border-sky-200";
      case "sti":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "programmation":
        return "bg-indigo-100 text-indigo-700 border-indigo-200";
      case "français":
        return "bg-rose-100 text-rose-700 border-rose-200";
      case "anglais":
        return "bg-blue-100 text-blue-700 border-blue-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  // Calculate overall progress percentage
  const totalChapters = course.chapters.length || 1;
  const completedCount = progress?.completedChapters?.length || 0;
  const percentComplete = Math.round((completedCount / totalChapters) * 100);

  // Calculate average rating
  const avgRating = course.reviews.length > 0
    ? (course.reviews.reduce((sum, r) => sum + r.rating, 0) / course.reviews.length).toFixed(1)
    : "5.0";

  return (
    <div
      onClick={() => onSelect(course)}
      className="group bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-feedni-violet/30 transition-all duration-300 overflow-hidden flex flex-col h-full cursor-pointer hover:-translate-y-1"
    >
      {/* Decorative Card Top Banner */}
      <div className="h-32 bg-gradient-to-tr from-feedni-violet/5 to-feedni-blue/10 relative p-5 flex flex-col justify-between overflow-hidden">
        {course.thumbnailUrl && (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="absolute inset-0 w-full h-full object-cover z-0 opacity-80 group-hover:scale-105 transition-transform duration-300"
            referrerPolicy="no-referrer"
          />
        )}
        {/* Subtle background graphics */}
        <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-feedni-violet/10 blur-xl group-hover:scale-150 transition-all duration-500"></div>
        
        <div className="flex items-center justify-between z-10">
          <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border ${getSubjectColor(course.subject)}`}>
            {course.subject}
          </span>
          
          {course.isPremium ? (
            <span className="flex items-center gap-1 bg-amber-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
              <Lock className="h-3 w-3" /> Premium
            </span>
          ) : (
            <span className="bg-feedni-mint text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm">
              Free
            </span>
          )}
        </div>

        <div className="z-10">
          <span className="text-[10px] font-semibold text-slate-400 bg-white/80 backdrop-blur-sm py-1 px-2.5 rounded-lg border border-slate-100">
            {course.level}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-6 flex-1 flex flex-col">
        <h3 className="font-bold text-slate-800 text-lg group-hover:text-feedni-violet transition-colors line-clamp-1">
          {course.title}
        </h3>
        
        <p className="text-slate-400 text-xs mt-2 line-clamp-2 leading-relaxed flex-1">
          {course.description}
        </p>

        {/* Course Details (Chapters, PDFs, Quizzes) */}
        <div className="grid grid-cols-3 gap-2 py-4 border-y border-slate-50 mt-4 text-[10px] font-semibold text-slate-500">
          <div className="flex items-center gap-1.5 justify-center">
            <BookOpen className="h-3.5 w-3.5 text-feedni-violet" />
            <span>{course.chapters.length} Chap.</span>
          </div>
          <div className="flex items-center gap-1.5 justify-center">
            <FileText className="h-3.5 w-3.5 text-feedni-blue" />
            <span>PDF Incl.</span>
          </div>
          <div className="flex items-center gap-1.5 justify-center">
            <Award className="h-3.5 w-3.5 text-feedni-mint" />
            <span>{course.quiz ? "Quiz" : "Série"}</span>
          </div>
        </div>

        {/* Rating and Author */}
        <div className="flex items-center justify-between mt-4">
          <span className="text-[10px] text-slate-400 font-medium">
            Par <span className="font-bold text-slate-600">{course.author}</span>
          </span>
          <div className="flex items-center gap-1 text-amber-500 font-bold text-xs">
            <span>⭐</span>
            <span>{avgRating}</span>
            <span className="text-[9px] text-slate-300 font-normal">({course.reviews.length || 1})</span>
          </div>
        </div>

        {/* Progress Bar (if active) */}
        {progress && percentComplete > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-50">
            <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 mb-1">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-feedni-mint" />
                Progression
              </span>
              <span>{percentComplete}%</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-feedni-violet to-feedni-blue rounded-full transition-all duration-500"
                style={{ width: `${percentComplete}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

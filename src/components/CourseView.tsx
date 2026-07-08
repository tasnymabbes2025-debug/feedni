import React, { useState, useEffect } from "react";
import { ArrowLeft, BookOpen, Download, Heart, CheckCircle2, Star, Send, Play, Sparkles, Award, Lock, MessageCircle } from "lucide-react";
import { Course, UserProgress, Review, UserProfile } from "../types";
import { ProfChat } from "./ProfChat";
import { getSecureFileUrl } from "../supabase";

interface CourseViewProps {
  course: Course;
  progress?: UserProgress;
  onBack: () => void;
  onToggleFavorite: (courseId: string) => void;
  onUpdateProgress: (
    courseId: string,
    completedChapters: string[],
    quizPassed: boolean,
    quizScore?: number,
    watchedVideos?: string[],
    lastViewedLesson?: string
  ) => void;
  userName: string;
  theme: "light" | "dark";
  user?: UserProfile | null;
  whatsappLink?: string;
}

export const CourseView: React.FC<CourseViewProps> = ({
  course,
  progress,
  onBack,
  onToggleFavorite,
  onUpdateProgress,
  userName,
  theme,
  user,
  whatsappLink = "https://wa.me/21625556683"
}) => {
  const isFav = progress?.isFavorite || false;
  const completedChapters = progress?.completedChapters || [];
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [activeVideoUrl, setActiveVideoUrl] = useState(course.videoUrl || "https://www.youtube.com/embed/K84A74eR0K8");

  // Secure Storage URLs resolved dynamically
  const [securePdfUrl, setSecurePdfUrl] = useState("");
  const [secureExercisesUrl, setSecureExercisesUrl] = useState("");
  const [secureAnswersUrl, setSecureAnswersUrl] = useState("");
  const [secureVideoUrl, setSecureVideoUrl] = useState("");

  // Review states
  const [reviewsList, setReviewsList] = useState<Review[]>(course.reviews);
  const [newReviewContent, setNewReviewContent] = useState("");
  const [newRating, setNewRating] = useState(5);

  // Quiz interactive states
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const activeChapter = course.chapters[activeChapterIndex] || course.chapters[0];

  useEffect(() => {
    const resolveUrls = async () => {
      // Resolve PDF
      try {
        if (course.pdfUrl) {
          const url = await getSecureFileUrl("course-pdfs", course.pdfUrl, user || null, course.isPremium);
          setSecurePdfUrl(url);
        } else {
          setSecurePdfUrl("");
        }
      } catch (err) {
        console.error("Failed to resolve secure PDF:", err);
        setSecurePdfUrl("");
      }

      // Resolve Exercises
      try {
        if (course.exercisesUrl) {
          const url = await getSecureFileUrl("exercises", course.exercisesUrl, user || null, course.isPremium);
          setSecureExercisesUrl(url);
        } else {
          setSecureExercisesUrl("");
        }
      } catch (err) {
        console.error("Failed to resolve secure exercises:", err);
        setSecureExercisesUrl("");
      }

      // Resolve Answers
      try {
        if (course.answersUrl) {
          const url = await getSecureFileUrl("solutions", course.answersUrl, user || null, course.isPremium);
          setSecureAnswersUrl(url);
        } else {
          setSecureAnswersUrl("");
        }
      } catch (err) {
        console.error("Failed to resolve secure answers:", err);
        setSecureAnswersUrl("");
      }

      // Resolve main lesson video URL (could be uploaded to course-videos)
      try {
        if (course.videoUrl) {
          const isExternal = course.videoUrl.startsWith("http://") || course.videoUrl.startsWith("https://") || course.videoUrl.startsWith("blob:") || course.videoUrl.startsWith("data:");
          if (!isExternal) {
            const url = await getSecureFileUrl("course-videos", course.videoUrl, user || null, course.isPremium);
            setSecureVideoUrl(url);
            setActiveVideoUrl(url);
          } else {
            setSecureVideoUrl(course.videoUrl);
            setActiveVideoUrl(course.videoUrl);
          }
        } else {
          setSecureVideoUrl("https://www.youtube.com/embed/K84A74eR0K8");
          setActiveVideoUrl("https://www.youtube.com/embed/K84A74eR0K8");
        }
      } catch (err) {
        console.error("Failed to resolve secure video url:", err);
        setSecureVideoUrl("");
        setActiveVideoUrl("https://www.youtube.com/embed/K84A74eR0K8");
      }
    };

    resolveUrls();
  }, [course, user]);

  // Automatically track the first lesson as viewed when entering the course if nothing is recorded yet
  useEffect(() => {
    if (course && course.chapters && course.chapters.length > 0) {
      const firstChapter = course.chapters[0];
      const hasLastViewed = !!progress?.lastViewedLesson;

      if (!hasLastViewed) {
        const currentWatched = progress?.watchedVideos || [];
        const updatedWatched = currentWatched.includes(firstChapter.id)
          ? currentWatched
          : [...currentWatched, firstChapter.id];

        onUpdateProgress(
          course.id,
          completedChapters,
          progress?.quizPassed || false,
          progress?.quizScore,
          updatedWatched,
          firstChapter.title
        );
      }
    }
  }, [course?.id]);

  // Handles clicking on a chapter to play its corresponding video
  const handleChapterClick = (index: number) => {
    setActiveChapterIndex(index);
    // Dynamic simulated video URLs to give variety
    const videoPool = [
      secureVideoUrl || course.videoUrl || "https://www.youtube.com/embed/K84A74eR0K8",
      "https://www.youtube.com/embed/m_QnshLh3u4",
      "https://www.youtube.com/embed/SOfpZ5iPzW4",
      "https://www.youtube.com/embed/j_L3gqR7Fv8"
    ];
    setActiveVideoUrl(videoPool[index % videoPool.length]);

    const clickedChapter = course.chapters[index];
    if (clickedChapter) {
      const currentWatched = progress?.watchedVideos || [];
      const updatedWatched = currentWatched.includes(clickedChapter.id)
        ? currentWatched
        : [...currentWatched, clickedChapter.id];

      onUpdateProgress(
        course.id,
        completedChapters,
        progress?.quizPassed || false,
        progress?.quizScore,
        updatedWatched,
        clickedChapter.title
      );
    }
  };

  // Mark active chapter completed
  const handleToggleChapterComplete = (chapterId: string) => {
    let nextCompleted = [...completedChapters];
    if (nextCompleted.includes(chapterId)) {
      nextCompleted = nextCompleted.filter(id => id !== chapterId);
    } else {
      nextCompleted.push(chapterId);
    }
    onUpdateProgress(
      course.id,
      nextCompleted,
      progress?.quizPassed || false,
      progress?.quizScore,
      progress?.watchedVideos || [],
      progress?.lastViewedLesson || ""
    );
  };

  // Submit Review
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewContent.trim()) return;

    const review: Review = {
      id: `rev-${Math.random().toString().substring(2, 6)}`,
      user: userName,
      rating: newRating,
      content: newReviewContent,
      date: new Date().toISOString().split("T")[0]
    };

    setReviewsList([review, ...reviewsList]);
    setNewReviewContent("");
  };

  // Solve & Grade Quiz
  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!course.quiz) return;

    let correct = 0;
    course.quiz.questions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctOptionIndex) {
        correct++;
      }
    });

    setQuizScore(correct);
    setQuizSubmitted(true);

    const isPassed = correct === course.quiz.questions.length; // 100% correct to pass certificate
    onUpdateProgress(
      course.id,
      completedChapters,
      isPassed,
      correct,
      progress?.watchedVideos || [],
      progress?.lastViewedLesson || ""
    );
  };

  // Calculate Average rating
  const avgRating = reviewsList.length > 0
    ? (reviewsList.reduce((sum, r) => sum + r.rating, 0) / reviewsList.length).toFixed(1)
    : "5.0";

  const isLocked = course.isPremium && user?.role === "student" && user?.subscription !== "Premium";

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Back navigation and Favorite button */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className={`flex items-center gap-1 text-xs font-bold hover:underline transition-all cursor-pointer ${theme === "dark" ? "text-slate-300" : "text-slate-600"}`}
        >
          <ArrowLeft className="h-4 w-4" /> Retourner à la bibliothèque
        </button>

        {!isLocked && (
          <button
            onClick={() => onToggleFavorite(course.id)}
            className={`flex items-center gap-1.5 text-xs font-bold py-2 px-3 rounded-xl border transition-all cursor-pointer ${isFav ? "bg-red-50 dark:bg-red-950/20 text-red-500 border-red-200" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 hover:text-red-500"}`}
          >
            <Heart className={`h-4 w-4 ${isFav ? "fill-red-500" : ""}`} /> 
            {isFav ? "Favori !" : "Ajouter aux favoris"}
          </button>
        )}
      </div>

      {isLocked ? (
        <div className={`p-8 md:p-16 rounded-3xl border text-center flex flex-col items-center justify-center space-y-6 max-w-2xl mx-auto my-8 ${
          theme === "dark" 
            ? "bg-slate-950 border-slate-800 text-slate-100" 
            : "bg-white border-slate-100 shadow-xl text-slate-800"
        }`}>
          {/* Padlock visual */}
          <div className="relative flex items-center justify-center">
            <div className="absolute h-24 w-24 bg-amber-500/10 rounded-full animate-ping duration-1000"></div>
            <div className="h-20 w-20 bg-amber-500/20 border border-amber-500/30 text-amber-500 rounded-full flex items-center justify-center relative">
              <Lock className="h-10 w-10 stroke-[2.5]" />
            </div>
          </div>

          <div className="space-y-3">
            <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold tracking-widest uppercase py-1 px-3 rounded-full animate-pulse">
              Contenu Premium 👑
            </span>
            <h3 className={`text-xl md:text-2xl font-extrabold tracking-tight ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
              Accès Limité aux Membres
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-md mx-auto font-medium">
              Ce contenu haut de gamme est réservé exclusivement aux abonnés Premium. Veuillez contacter l'administrateur Feedni pour mettre à niveau votre compte et débloquer tout notre catalogue de cours et d'exercices corrigés.
            </p>
          </div>

          {/* Contact buttons */}
          <div className="pt-2 w-full max-w-xs">
            <a
              href={`${whatsappLink}?text=${encodeURIComponent("Bonjour ! Je souhaite passer mon compte Feedni en Premium s'il vous plaît.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-2xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <MessageCircle className="h-5 w-5 fill-white stroke-none" /> Contact via WhatsApp
            </a>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Course and video pane */}
          <div className="lg:col-span-2 space-y-6">

        {/* Course Intro */}
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-extrabold uppercase bg-feedni-lavender text-feedni-violet px-3 py-1 rounded-full">
              {course.subject}
            </span>
            <span className="text-xs text-slate-400 font-semibold">{course.level} • Enseignant: {course.author}</span>
          </div>
          <h2 className={`text-2xl md:text-3xl font-extrabold tracking-tight mt-2 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
            {course.title}
          </h2>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            {course.description}
          </p>
        </div>

        {/* Video Player Section */}
        <div className="bg-black rounded-3xl overflow-hidden aspect-video relative shadow-lg group">
          {activeVideoUrl.includes("youtube.com") || activeVideoUrl.includes("youtu.be") || activeVideoUrl.includes("vimeo") ? (
            <iframe
              src={activeVideoUrl}
              title={activeChapter?.title || "Leçon Feedni"}
              className="absolute inset-0 w-full h-full border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          ) : (
            <video
              src={activeVideoUrl}
              controls
              className="absolute inset-0 w-full h-full object-contain"
              poster={course.thumbnailUrl || undefined}
            />
          )}
        </div>

        {/* Current Lesson Indicator controls */}
        <div className={`p-4 rounded-2xl border ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"} shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
          <div>
            <span className="text-[10px] font-bold text-feedni-violet uppercase tracking-wider block">Leçon active</span>
            <h4 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
              {activeChapter?.title || "Chapitre"}
            </h4>
          </div>

          <button
            onClick={() => handleToggleChapterComplete(activeChapter.id)}
            className={`font-bold text-xs py-2.5 px-4 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${completedChapters.includes(activeChapter.id) ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : "bg-feedni-violet hover:bg-[#6c5fc4] text-white"}`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {completedChapters.includes(activeChapter.id) ? "Leçon complétée ✔" : "Marquer comme terminé"}
          </button>
        </div>

        {/* Safe download files / resources section */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-100"} shadow-sm`}>
          <h3 className={`font-bold text-base mb-4 ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Ressources d'études à télécharger</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a
              href={securePdfUrl || `/api/download-document?title=${encodeURIComponent(course.title)}&course=${encodeURIComponent(course.subject)}&type=Cours`}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 bg-slate-50 dark:bg-slate-950 hover:bg-feedni-lavender/30 border border-slate-200/50 dark:border-slate-800 rounded-2xl flex items-center gap-3 transition-all hover:scale-[1.02] cursor-pointer"
            >
              <div className="p-2 bg-violet-100 dark:bg-violet-950/40 text-feedni-violet rounded-lg">
                <Download className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className={`text-xs font-bold block ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>Fiche de Cours</span>
                <span className="text-[9px] text-slate-400 block font-semibold mt-0.5">Format PDF {securePdfUrl ? "Supabase" : "(Simulé)"}</span>
              </div>
            </a>

            <a
              href={secureExercisesUrl || `/api/download-document?title=${encodeURIComponent(course.title)}&course=${encodeURIComponent(course.subject)}&type=Série-Exercices`}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 bg-slate-50 dark:bg-slate-950 hover:bg-feedni-lavender/30 border border-slate-200/50 dark:border-slate-800 rounded-2xl flex items-center gap-3 transition-all hover:scale-[1.02] cursor-pointer"
            >
              <div className="p-2 bg-sky-100 dark:bg-sky-950/40 text-feedni-blue rounded-lg">
                <Download className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className={`text-xs font-bold block ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>Série d'Exercices</span>
                <span className="text-[9px] text-slate-400 block font-semibold mt-0.5">Format PDF {secureExercisesUrl ? "Supabase" : "(Simulé)"}</span>
              </div>
            </a>

            <a
              href={secureAnswersUrl || `/api/download-document?title=${encodeURIComponent(course.title)}&course=${encodeURIComponent(course.subject)}&type=Corrigé-Détaillé`}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 bg-slate-50 dark:bg-slate-950 hover:bg-feedni-lavender/30 border border-slate-200/50 dark:border-slate-800 rounded-2xl flex items-center gap-3 transition-all hover:scale-[1.02] cursor-pointer"
            >
              <div className="p-2 bg-emerald-100 dark:bg-emerald-950/40 text-feedni-mint rounded-lg">
                <Download className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className={`text-xs font-bold block ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>Corrigé de Série</span>
                <span className="text-[9px] text-slate-400 block font-semibold mt-0.5">Format PDF {secureAnswersUrl ? "Supabase" : "(Simulé)"}</span>
              </div>
            </a>
          </div>
        </div>

        {/* Interactive Quiz Display */}
        {course.quiz && (
          <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
            <div className="flex items-center gap-2.5 mb-5 border-b border-slate-50 dark:border-slate-800 pb-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-950/30 rounded-xl text-amber-500 font-extrabold text-lg">
                📝
              </div>
              <div>
                <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{course.quiz.title}</h3>
                <p className="text-xs text-slate-400">Répondez sans faute pour valider votre certificat d'excellence !</p>
              </div>
            </div>

            <form onSubmit={handleQuizSubmit} className="space-y-6">
              {course.quiz.questions.map((q, qIdx) => (
                <div key={q.id} className="space-y-3">
                  <h4 className={`text-sm font-bold ${theme === "dark" ? "text-slate-200" : "text-slate-700"}`}>
                    {qIdx + 1}. {q.questionText}
                  </h4>
                  
                  <div className="grid grid-cols-1 gap-2.5">
                    {q.options.map((option, oIdx) => {
                      const isSelected = quizAnswers[q.id] === oIdx;
                      const isCorrect = q.correctOptionIndex === oIdx;
                      
                      let optionBg = "bg-slate-50 hover:bg-slate-100/70 dark:bg-slate-950 dark:hover:bg-slate-900/50 border-slate-200/50 dark:border-slate-800";
                      if (isSelected) optionBg = "bg-feedni-lavender border-feedni-violet text-feedni-violet";
                      if (quizSubmitted) {
                        if (isCorrect) optionBg = "bg-green-50 border-green-500 text-green-700";
                        else if (isSelected) optionBg = "bg-red-50 border-red-500 text-red-700";
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })}
                          className={`p-3.5 rounded-2xl text-xs text-left font-semibold border transition-all cursor-pointer flex items-center justify-between ${optionBg}`}
                        >
                          <span>{option}</span>
                          {quizSubmitted && isCorrect && <span className="text-green-600 font-bold">✔</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {!quizSubmitted ? (
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={Object.keys(quizAnswers).length !== course.quiz.questions.length}
                    className="bg-feedni-violet hover:bg-[#6c5fc4] disabled:bg-slate-200 text-white font-bold text-xs py-2.5 px-5 rounded-xl shadow-md transition-all active:scale-95 disabled:scale-100 cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Soumettre mes réponses
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-in zoom-in-95 duration-300">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {quizScore === course.quiz.questions.length ? "👑" : "📚"}
                    </span>
                    <div>
                      <h4 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>
                        Résultat : {quizScore} / {course.quiz.questions.length} correct
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {quizScore === course.quiz.questions.length
                          ? "Félicitations ! Vous avez validé ce cours avec succès !"
                          : "Oups ! Vous devez obtenir un score parfait pour valider votre certificat. Réessayez !"}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQuizSubmitted(false);
                        setQuizAnswers({});
                        setQuizScore(null);
                      }}
                      className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-bold text-xs py-2 px-4 rounded-xl cursor-pointer"
                    >
                      Recommencer le quiz
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Comment Section */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Commentaires & Avis d'élèves</h3>
              <p className="text-xs text-slate-400">Donnez votre avis et partagez votre expérience de révision</p>
            </div>
            
            <div className="flex items-center gap-1 text-sm font-extrabold text-amber-500 bg-slate-50 dark:bg-slate-950 py-1.5 px-3 rounded-full border border-slate-100 dark:border-slate-800">
              <span>⭐</span>
              <span>{avgRating}</span>
              <span className="text-xs font-normal text-slate-300">({reviewsList.length})</span>
            </div>
          </div>

          {/* Form to submit review */}
          <form onSubmit={handleReviewSubmit} className="space-y-3 mb-6 bg-slate-50 dark:bg-slate-950/20 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Donner une note</span>
            <div className="flex gap-1 text-amber-500">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setNewRating(star)}
                  className="p-1 hover:scale-125 transition-transform text-lg cursor-pointer"
                >
                  {star <= newRating ? "★" : "☆"}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newReviewContent}
                onChange={(e) => setNewReviewContent(e.target.value)}
                placeholder="Rédigez un court commentaire sur ce cours..."
                className="flex-1 p-2.5 bg-white border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none focus:border-feedni-violet text-slate-800"
              />
              <button
                type="submit"
                className="bg-feedni-violet hover:bg-[#6c5fc4] text-white p-2.5 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Comments feed */}
          <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
            {reviewsList.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Aucun commentaire publié pour le moment. Soyez le premier !</p>
            ) : (
              reviewsList.map((rev) => (
                <div key={rev.id} className="border-b border-slate-50 dark:border-slate-800 pb-3.5 last:border-0 last:pb-0">
                  <div className="flex justify-between items-center">
                    <span className={`text-xs font-bold ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>{rev.user}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">{rev.date}</span>
                  </div>
                  <div className="flex gap-1.5 text-amber-500 text-xs mt-1">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <span key={i}>★</span>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-2 select-text">{rev.content}</p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Chapters list and Professor Chat widget column */}
      <div className="space-y-6">
        
        {/* Chapters list panel */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
          <div className="flex items-center gap-2 mb-4 border-b border-slate-50 dark:border-slate-800 pb-2">
            <BookOpen className="h-5 w-5 text-feedni-violet" />
            <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Programme d'étude</h3>
          </div>

          <div className="space-y-2">
            {course.chapters.map((chapter, idx) => {
              const isActive = idx === activeChapterIndex;
              const isDone = completedChapters.includes(chapter.id);
              
              let bgStyle = "hover:bg-slate-50 dark:hover:bg-slate-950/40 border-transparent";
              if (isActive) bgStyle = "bg-feedni-lavender border-feedni-violet/30 text-feedni-violet";

              return (
                <div
                  key={chapter.id}
                  onClick={() => handleChapterClick(idx)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 group ${bgStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 transition-transform group-hover:scale-105 ${isDone ? "bg-green-100 text-green-700" : isActive ? "bg-feedni-violet text-white" : "bg-slate-100 text-slate-500"}`}
                    >
                      {isDone ? "✔" : idx + 1}
                    </button>
                    <div className="min-w-0">
                      <span className={`text-xs font-bold block truncate ${isActive ? "text-feedni-violet" : theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                        {chapter.title}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Durée: {chapter.duration}</span>
                    </div>
                  </div>

                  <Play className={`h-3 w-3 flex-shrink-0 ${isActive ? "text-feedni-violet opacity-100" : "opacity-0 group-hover:opacity-60 text-slate-400"}`} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Integrated Course Specific Professor Chat Box */}
        <div>
          <ProfChat courseContext={course} />
        </div>

      </div>

    </div>
    )}
    </div>
  );
}


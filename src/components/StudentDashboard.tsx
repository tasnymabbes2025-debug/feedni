import React from "react";
import { Award, BookOpen, Clock, Heart, Play, Trophy, Sparkles, CheckCircle2 } from "lucide-react";
import { Course, UserProgress } from "../types";

interface StudentDashboardProps {
  courses: Course[];
  progress: Record<string, UserProgress>;
  userFullName: string;
  onSelectCourse: (course: Course) => void;
  theme: "light" | "dark";
  subscription?: "Free" | "Premium";
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  courses,
  progress,
  userFullName,
  onSelectCourse,
  theme,
  subscription = "Free"
}) => {
  // Extract lists of interest
  const progressList = Object.values(progress) as UserProgress[];
  const favoriteCourses = courses.filter(c => progress[c.id]?.isFavorite);
  
  // Calculate total stats
  const totalWatchTimeMin = Math.round(progressList.reduce((acc, p) => acc + (p.watchTimeSeconds || 0), 0) / 60);
  const totalVideosViewed = progressList.reduce((acc, p) => acc + (p.completedChapters?.length || 0), 0);
  const totalVideosWatched = progressList.reduce((acc, p) => acc + (p.watchedVideos?.length || p.completedChapters?.length || 0), 0);
  const passedQuizzes = progressList.filter(p => p.quizPassed).length;

  // Find last viewed lesson across all courses
  const lastViewedCourseProgress = progressList
    .filter(p => p.lastViewedLesson)
    .pop(); // Get latest viewed progress record

  const lastViewedCourse = lastViewedCourseProgress 
    ? courses.find(c => c.id === lastViewedCourseProgress.courseId)
    : null;
  
  // Completed courses (where 100% of chapters are finished and quiz is passed if exists)
  const completedCourses = courses.filter(course => {
    const p = progress[course.id];
    if (!p) return false;
    const allChaptersDone = p.completedChapters.length === course.chapters.length;
    const quizDone = course.quiz ? p.quizPassed : true;
    return allChaptersDone && quizDone;
  });

  // Calculate overall platform study percentage
  const totalChaptersOnPlatform = courses.reduce((sum, c) => sum + c.chapters.length, 0) || 1;
  const totalCompletedChapters = progressList.reduce((sum, p) => sum + p.completedChapters.length, 0);
  const overallPercent = Math.min(100, Math.round((totalCompletedChapters / totalChaptersOnPlatform) * 100));

  // Simulated study hours per day for the chart
  const weeklyStudyHours = [
    { day: "Lun", hours: 1.5 },
    { day: "Mar", hours: 2.2 },
    { day: "Mer", hours: 0.8 },
    { day: "Jeu", hours: 3.0 },
    { day: "Ven", hours: 1.2 },
    { day: "Sam", hours: 4.5 },
    { day: "Dim", hours: 2.5 }
  ];

  const maxHours = Math.max(...weeklyStudyHours.map(d => d.hours));

  // Handler to print a beautiful diploma certificate
  const handlePrintCertificate = (courseTitle: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Certificat de Réussite - ${courseTitle}</title>
          <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400&family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
          <style>
            body {
              font-family: 'Inter', sans-serif;
              background-color: #F8FAFC;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
            }
            .certificate-container {
              width: 842px;
              height: 595px;
              padding: 40px;
              box-sizing: border-box;
              background-color: #FFFFFF;
              border: 15px solid #7B6FD6;
              outline: 2px solid #EEEAFE;
              outline-offset: -10px;
              text-align: center;
              position: relative;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            }
            .logo-header {
              font-size: 28px;
              font-weight: 800;
              color: #7B6FD6;
              letter-spacing: -1px;
              margin-bottom: 20px;
            }
            .certificate-title {
              font-family: 'Playfair Display', serif;
              font-size: 42px;
              font-weight: 700;
              color: #1E293B;
              margin: 10px 0;
              letter-spacing: 1px;
            }
            .certificate-subtitle {
              font-size: 14px;
              text-transform: uppercase;
              letter-spacing: 3px;
              color: #64748B;
              font-weight: 600;
              margin-bottom: 30px;
            }
            .presented-to {
              font-size: 16px;
              color: #64748B;
              margin-bottom: 5px;
            }
            .student-name {
              font-family: 'Playfair Display', serif;
              font-size: 32px;
              font-weight: 700;
              color: #7B6FD6;
              border-bottom: 2px solid #EEEAFE;
              display: inline-block;
              padding-bottom: 5px;
              min-width: 300px;
              margin-bottom: 20px;
            }
            .course-description {
              font-size: 14px;
              color: #475569;
              max-width: 550px;
              margin: 0 auto 30px auto;
              line-height: 1.6;
            }
            .course-title {
              font-weight: 700;
              color: #1E293B;
            }
            .footer-signatures {
              display: flex;
              justify-content: space-between;
              padding: 0 60px;
              margin-top: 50px;
            }
            .signature-box {
              width: 180px;
              border-top: 1px solid #CBD5E1;
              padding-top: 8px;
              font-size: 12px;
              color: #64748B;
            }
            .signature-box .sig {
              font-family: 'Playfair Display', serif;
              font-style: italic;
              color: #7B6FD6;
              font-size: 16px;
              margin-bottom: 5px;
            }
          </style>
        </head>
        <body>
          <div class="certificate-container">
            <div class="logo-header">feed_ni</div>
            <div class="certificate-subtitle">Certificat de Réussite Académique</div>
            <div class="certificate-title">DIPLÔME D'EXCELLENCE</div>
            <p class="presented-to">Le présent certificat est décerné à</p>
            <div class="student-name">${userFullName}</div>
            <p class="course-description">
              En reconnaissance de sa persévérance et de sa réussite exceptionnelle lors du cours en ligne de haut niveau : <br>
              <span class="course-title">"${courseTitle}"</span><br>
              réalisé sur la plateforme éducative professionnelle <strong>Feedni Tunisie</strong>.
            </p>
            <div class="footer-signatures">
              <div class="signature-box">
                <div class="sig">Tasnim Abbes</div>
                <strong>Prof. Tasnim Abbes</strong><br>Directrice Feedni
              </div>
              <div class="signature-box">
                <div class="sig">Feedni Vérifié</div>
                <strong>ID: FD-${Math.floor(100000 + Math.random() * 900000)}</strong><br>Système de Validation
              </div>
            </div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Overview Intro Banner */}
      <div className={`p-8 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm relative overflow-hidden`}>
        <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-feedni-violet/10 to-transparent pointer-events-none rounded-r-3xl"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="bg-feedni-lavender text-feedni-violet text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Tableau de bord
              </span>
              <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm border ${
                subscription === "Premium" 
                  ? "bg-amber-500 border-amber-600 text-white" 
                  : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-750 text-slate-500 dark:text-slate-400"
              }`}>
                {subscription === "Premium" ? "👑 PREMIUM" : "🆓 FREE"}
              </span>
            </div>
            <h2 className={`text-2xl md:text-3xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"} tracking-tight`}>
              Marhba bik, {userFullName} ! 👋
            </h2>
            <p className="text-sm text-slate-400">
              Continuez à progresser chaque jour. "Apprends mieux. Progresse. Réussis."
            </p>
          </div>
          
          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <div className="h-12 w-12 rounded-full bg-feedni-lavender text-feedni-violet flex items-center justify-center font-bold text-lg border border-feedni-violet/20 shadow-sm">
              🏆
            </div>
            <div>
              <p className={`text-xs font-semibold ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>Progression globale</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-lg font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{overallPercent}%</span>
                <span className="text-xs text-feedni-violet">(Plateforme)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Resume Learning Section */}
      {lastViewedCourse && lastViewedCourseProgress && lastViewedCourseProgress.lastViewedLesson && (
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-feedni-violet`}>
          <div className="space-y-1">
            <span className="text-[10px] bg-feedni-lavender text-feedni-violet font-bold px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse">
              Dernière leçon consultée
            </span>
            <h4 className={`text-base font-bold ${theme === "dark" ? "text-white" : "text-slate-800"} pt-1`}>
              {lastViewedCourseProgress.lastViewedLesson}
            </h4>
            <p className="text-xs text-slate-400 font-semibold">
              Dans le cours : <span className="text-feedni-violet font-bold">{lastViewedCourse.title}</span> ({lastViewedCourse.subject})
            </p>
          </div>
          <button
            onClick={() => onSelectCourse(lastViewedCourse)}
            className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2.5 px-5 rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
          >
            <Play className="h-3.5 w-3.5 fill-white text-white" /> Continuer l'apprentissage
          </button>
        </div>
      )}

      {/* Stats Cards Section */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="bg-violet-100 dark:bg-violet-950/50 p-3 rounded-2xl text-feedni-violet">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Temps d'étude</span>
            <span className={`text-xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{totalWatchTimeMin} min</span>
          </div>
        </div>

        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="bg-emerald-100 dark:bg-emerald-950/50 p-3 rounded-2xl text-emerald-600">
            <Play className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Vidéos vues</span>
            <span className={`text-xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{totalVideosWatched} leçons</span>
          </div>
        </div>

        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="bg-amber-100 dark:bg-amber-950/50 p-3 rounded-2xl text-amber-500">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Quiz réussis</span>
            <span className={`text-xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{passedQuizzes} examens</span>
          </div>
        </div>

        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex items-center gap-4`}>
          <div className="bg-rose-100 dark:bg-rose-950/50 p-3 rounded-2xl text-rose-500">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold block">Certificats</span>
            <span className={`text-xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{completedCourses.length}</span>
          </div>
        </div>

      </div>

      {/* Analytics and Weekly Activity Bento Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Weekly Study Hours Graph (Interactive SVG) */}
        <div className={`lg:col-span-2 p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Activité d'étude hebdomadaire</h3>
              <p className="text-xs text-slate-400">Temps d'étude par jour en heures</p>
            </div>
            <span className="text-xs bg-slate-100 dark:bg-slate-950 text-slate-500 px-3 py-1 rounded-full font-semibold border border-slate-200/50 dark:border-slate-800">
              7 derniers jours
            </span>
          </div>

          {/* Bar Chart Container */}
          <div className="h-56 flex items-end justify-between px-4 pb-2 border-b border-slate-100 dark:border-slate-800">
            {weeklyStudyHours.map((data, idx) => {
              const barHeightPercent = Math.max(10, (data.hours / maxHours) * 80);
              return (
                <div key={idx} className="flex flex-col items-center flex-1 group">
                  {/* Tooltip */}
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[10px] px-2 py-0.5 rounded mb-1 absolute -translate-y-8 font-bold pointer-events-none">
                    {data.hours}h
                  </span>
                  {/* Bar shape */}
                  <div
                    style={{ height: `${barHeightPercent}%` }}
                    className="w-8 sm:w-10 bg-gradient-to-t from-feedni-violet to-feedni-blue hover:from-feedni-blue hover:to-feedni-violet rounded-t-lg transition-all duration-300 shadow-sm"
                  ></div>
                  <span className="text-xs text-slate-400 mt-2 font-semibold">{data.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Course completion statistics circular display */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm flex flex-col justify-between`}>
          <div>
            <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Statistiques d'apprentissage</h3>
            <p className="text-xs text-slate-400">Répartition de votre réussite scolaire</p>
          </div>

          <div className="my-6 flex justify-center">
            {/* SVG circular progress indicator */}
            <div className="relative h-32 w-32 flex items-center justify-center">
              <svg className="absolute inset-0 transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke={theme === "dark" ? "#1e293b" : "#f1f5f9"}
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#7B6FD6"
                  strokeWidth="10"
                  fill="none"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - (251.2 * overallPercent) / 100}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="text-center">
                <span className={`text-2xl font-extrabold ${theme === "dark" ? "text-white" : "text-slate-800"}`}>{overallPercent}%</span>
                <span className="text-[10px] text-slate-400 block font-semibold">Accompli</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between items-center text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-feedni-violet"></span>
                Cours commencés
              </span>
              <span className="font-bold">{progressList.length}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-feedni-mint"></span>
                Certificats obtenus
              </span>
              <span className="font-bold">{completedCourses.length}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Diplomas / Certificates of Excellence Section */}
      <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-rose-100 dark:bg-rose-950/40 text-rose-500 rounded-xl">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Mes Certificats d'Excellence</h3>
            <p className="text-xs text-slate-400">Téléchargez vos attestations officielles d'apprentissage de Feedni</p>
          </div>
        </div>

        {completedCourses.length === 0 ? (
          <div className="text-center py-10 bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <Award className="h-10 w-10 text-slate-300 mx-auto mb-2 animate-pulse" />
            <p className="text-sm font-semibold text-slate-400">Aucun certificat disponible pour le moment.</p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
              Terminez un cours à 100% et réussissez le quiz de validation pour décrocher votre diplôme officiel !
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedCourses.map((course) => (
              <div
                key={course.id}
                className="p-5 rounded-2xl bg-gradient-to-r from-slate-50 to-slate-100/50 dark:from-slate-950 dark:to-slate-900 border border-slate-200/50 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-3 bg-amber-100 dark:bg-amber-950/40 rounded-xl text-amber-500 font-extrabold text-xl shadow-sm">
                    🎓
                  </div>
                  <div>
                    <h4 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-800"} group-hover:text-feedni-violet transition-colors`}>
                      {course.title}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                      Par {course.author} • {course.subject}
                    </p>
                  </div>
                </div>
                
                <button
                  onClick={() => handlePrintCertificate(course.title)}
                  className="bg-feedni-violet hover:bg-[#6c5fc4] text-white font-bold text-xs py-2 px-4 rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap self-start sm:self-auto flex items-center gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Imprimer mon Diplôme
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Learning Progress Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Completed Chapters & Watched Videos Details */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
          <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"} mb-4 flex items-center gap-2`}>
            <CheckCircle2 className="h-5 w-5 text-feedni-violet" /> Chapitres & Vidéos validés
          </h3>
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {progressList.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">Aucun chapitre validé pour le moment.</p>
            ) : (
              progressList.map(p => {
                const course = courses.find(c => c.id === p.courseId);
                if (!course) return null;
                const completedCount = p.completedChapters?.length || 0;
                const watchedCount = p.watchedVideos?.length || completedCount;
                const totalChapters = course.chapters?.length || 0;
                
                return (
                  <div key={p.courseId} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="text-[9px] bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold px-2 py-0.5 rounded-full uppercase">
                          {course.subject}
                        </span>
                        <h4 className={`text-xs font-bold ${theme === "dark" ? "text-slate-200" : "text-slate-700"} mt-1 line-clamp-1`}>
                          {course.title}
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold text-feedni-violet">
                        {Math.round((completedCount / (totalChapters || 1)) * 100)}%
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-2">
                      <div 
                        style={{ width: `${(completedCount / (totalChapters || 1)) * 100}%` }}
                        className="h-full bg-feedni-violet rounded-full transition-all duration-500"
                      ></div>
                    </div>

                    {/* Meta info */}
                    <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                      <span>🎬 {watchedCount} vidéos vues</span>
                      <span>✅ {completedCount}/{totalChapters} chapitres complétés</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Quiz Scores Details */}
        <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
          <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"} mb-4 flex items-center gap-2`}>
            <Award className="h-5 w-5 text-amber-500" /> Résultats des Quiz & Évaluations
          </h3>
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {progressList.filter(p => p.quizScore !== undefined || p.quizPassed).length === 0 ? (
              <div className="text-center py-8">
                <p className="text-xs text-slate-400">Aucun quiz tenté pour le moment.</p>
                <p className="text-[10px] text-slate-400 mt-1">Évaluez vos compétences à la fin de chaque cours !</p>
              </div>
            ) : (
              progressList
                .filter(p => p.quizScore !== undefined || p.quizPassed)
                .map(p => {
                  const course = courses.find(c => c.id === p.courseId);
                  if (!course) return null;
                  const totalQuestions = course.quiz?.questions?.length || 5;
                  const score = p.quizScore !== undefined ? p.quizScore : (p.quizPassed ? totalQuestions : 0);
                  const scorePercent = Math.round((score / totalQuestions) * 100);

                  return (
                    <div key={p.courseId} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div>
                        <h4 className={`text-xs font-bold ${theme === "dark" ? "text-slate-200" : "text-slate-700"} line-clamp-1`}>
                          {course.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                          Score: <span className="font-bold text-slate-600 dark:text-slate-300">{score}/{totalQuestions}</span> ({scorePercent}%)
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-lg uppercase shadow-sm ${
                          p.quizPassed 
                            ? "bg-emerald-500 text-white" 
                            : "bg-amber-500 text-white"
                        }`}>
                          {p.quizPassed ? "Validé ✅" : "Échoué ❌"}
                        </span>
                        <span className="text-[9px] text-slate-400 font-medium">
                          {p.quizPassed ? "Excellent travail !" : "Révisez et réessayez"}
                        </span>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      </div>

      {/* Bookmarked / Favorite Courses Section */}
      <div className={`p-6 rounded-3xl ${theme === "dark" ? "bg-slate-900 border border-slate-800" : "bg-white border border-slate-100"} shadow-sm`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-violet-100 dark:bg-violet-950/40 text-feedni-violet rounded-xl">
            <Heart className="h-5 w-5 fill-feedni-violet" />
          </div>
          <div>
            <h3 className={`font-bold text-base ${theme === "dark" ? "text-white" : "text-slate-800"}`}>Mes Favoris</h3>
            <p className="text-xs text-slate-400">Accédez directement à vos cours favoris sauvegardés</p>
          </div>
        </div>

        {favoriteCourses.length === 0 ? (
          <div className="text-center py-10 bg-slate-50/50 dark:bg-slate-950/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <Heart className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-400">Votre bibliothèque de favoris est vide.</p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
              Ajoutez des cours à vos favoris depuis leurs pages de présentation pour les retrouver facilement ici !
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteCourses.map((course) => {
              const chaptersDone = progress[course.id]?.completedChapters?.length || 0;
              const totalChaps = course.chapters.length;
              return (
                <div
                  key={course.id}
                  onClick={() => onSelectCourse(course)}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-950 hover:bg-slate-50 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md cursor-pointer transition-all flex flex-col justify-between h-36 group"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="text-[9px] font-bold bg-feedni-lavender text-feedni-violet py-0.5 px-2 rounded-full uppercase">
                        {course.subject}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">{course.level}</span>
                    </div>
                    <h4 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-800"} group-hover:text-feedni-violet transition-colors mt-2 line-clamp-1`}>
                      {course.title}
                    </h4>
                  </div>

                  <div className="flex justify-between items-center border-t border-slate-50 dark:border-slate-800 pt-3">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Progression: {chaptersDone}/{totalChaps} Chap.
                    </span>
                    <span className="text-[10px] font-bold text-feedni-violet flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Continuer <Play className="h-2.5 w-2.5 fill-feedni-violet" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

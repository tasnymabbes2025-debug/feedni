import { Course, Announcement, SocialLinks, PlatformStats } from "./types";

export const initialCourses: Course[] = [
  {
    id: "math-bac-arithmetique",
    title: "Arithmétique & Congruences",
    description: "Un cours complet sur l'arithmétique dans Z, les congruences, le théorème de Bézout, de Gauss et le Petit Théorème de Fermat avec des applications pratiques pour le Bac Math et Bac Info.",
    subject: "Mathématiques",
    level: "Bac Informatique",
    category: "Cours",
    isPremium: false,
    author: "Prof. Tasnim Abbes",
    videoUrl: "https://www.youtube.com/embed/Xq8WfV0A8kY", // Standard instructional reference
    pdfUrl: "math-arithmetique-cours",
    exercisesUrl: "math-arithmetique-exercices",
    answersUrl: "math-arithmetique-corriges",
    chapters: [
      { id: "math-ch1", title: "Divisibilité & Division Euclidienne dans Z", duration: "12:15" },
      { id: "math-ch2", title: "Congruences dans Z & Propriétés", duration: "15:40" },
      { id: "math-ch3", title: "Théorème de Bézout & Algorithme d'Euclide étendu", duration: "22:10" },
      { id: "math-ch4", title: "Théorème de Gauss & Applications", duration: "18:30" }
    ],
    quiz: {
      id: "quiz-math-arith",
      title: "Quiz : Validation des concepts d'Arithmétique",
      questions: [
        {
          id: "q-math-1",
          questionText: "Quel est le reste de la division euclidienne de -17 par 5 ?",
          options: ["-2", "3", "2", "-3"],
          correctOptionIndex: 1
        },
        {
          id: "q-math-2",
          questionText: "Si a ≡ b [n] et c ≡ d [n], alors a + c ≡ b + d [n] ?",
          options: ["Faux", "Vrai, seulement si n est premier", "Toujours Vrai", "Vrai, seulement si a et c sont premiers entre eux"],
          correctOptionIndex: 2
        },
        {
          id: "q-math-3",
          questionText: "D'après le théorème de Bézout, deux entiers a et b sont premiers entre eux si et seulement s'il existe u et v dans Z tels que :",
          options: ["au - bv = 1", "au + bv = 0", "au + bv = gcd(a,b)", "au + bv = 1"],
          correctOptionIndex: 3
        }
      ]
    },
    reviews: [
      { id: "r1", user: "Ahmed Louati", rating: 5, content: "Explications magiques, l'arithmétique est devenue tellement claire !", date: "2026-06-15" },
      { id: "r2", user: "Fatma Ghorbel", rating: 4, content: "Très bon cours, les exercices de série sont d'un très haut niveau.", date: "2026-06-28" }
    ]
  },
  {
    id: "algo-recursivite",
    title: "La Récursivité & Algorithmes Avancés",
    description: "Apprenez à penser de manière récursive en Python et PHP. Ce cours détaille les mécanismes d'appels, la pile d'exécution, la récursivité simple, croisée, imbriquée, et les tris complexes.",
    subject: "Algorithmique",
    level: "Bac Informatique",
    category: "Vidéos",
    isPremium: true,
    author: "Prof. Tasnim Abbes",
    videoUrl: "https://www.youtube.com/embed/K84A74eR0K8",
    pdfUrl: "algo-recursivite-cours",
    exercisesUrl: "algo-recursivite-series",
    answersUrl: "algo-recursivite-corriges",
    chapters: [
      { id: "algo-ch1", title: "Principe de la Récursivité & Pile d'Exécution", duration: "10:50" },
      { id: "algo-ch2", title: "Récursivité Simple, Croisée et Multiple", duration: "14:20" },
      { id: "algo-ch3", title: "Tri par Fusion (Merge Sort) Récursif", duration: "19:45" },
      { id: "algo-ch4", title: "Analyse de la complexité temporelle et spatiale", duration: "11:15" }
    ],
    quiz: {
      id: "quiz-algo-recur",
      title: "Quiz : Les Mystères de la Récursivité",
      questions: [
        {
          id: "q-algo-1",
          questionText: "Que se passe-t-il si une fonction récursive ne possède pas de cas de base (condition d'arrêt) ?",
          options: [
            "Elle retourne immédiatement 0",
            "Elle provoque une erreur de dépassement de pile (Stack Overflow)",
            "Le compilateur l'ignore",
            "Elle se transforme en boucle 'while' infinie optimisée"
          ],
          correctOptionIndex: 1
        },
        {
          id: "q-algo-2",
          questionText: "Quelle est la complexité temporelle moyenne du tri par fusion ?",
          options: ["O(n^2)", "O(n)", "O(n log n)", "O(log n)"],
          correctOptionIndex: 2
        }
      ]
    },
    reviews: [
      { id: "r3", user: "Yassine Dridi", rating: 5, content: "Le meilleur cours d'algo en Tunisie ! La pile d'exécution est super bien illustrée.", date: "2026-07-02" }
    ]
  },
  {
    id: "physique-rlc-force",
    title: "Oscillations Électriques Forcées (RLC)",
    description: "Analyse approfondie du circuit RLC en régime sinusoïdal forcé. Étude de la résonance d'intensité, du déphasage, de l'impédance Z, de la puissance et du facteur de qualité Q.",
    subject: "Physique",
    level: "Bac Sciences",
    category: "Cours",
    isPremium: false,
    author: "Prof. Slim Hammami",
    videoUrl: "https://www.youtube.com/embed/SOfpZ5iPzW4",
    pdfUrl: "physique-rlc-cours",
    exercisesUrl: "physique-rlc-exercices",
    answersUrl: "physique-rlc-corriges",
    chapters: [
      { id: "phy-ch1", title: "Le Dipôle RLC en Régime Sinusoïdal Forcé", duration: "16:25" },
      { id: "phy-ch2", title: "Impédance Z & Construction de Fresnel", duration: "21:10" },
      { id: "phy-ch3", title: "Phénomène de Résonance d'Intensité", duration: "18:40" },
      { id: "phy-ch4", title: "Facteur de Qualité & Bande Passante", duration: "14:50" }
    ],
    quiz: {
      id: "quiz-phy-rlc",
      title: "Quiz : Maîtrise des Oscillations RLC",
      questions: [
        {
          id: "q-phy-1",
          questionText: "À la résonance d'intensité d'un circuit RLC, la tension et l'intensité sont :",
          options: ["En quadrature de phase", "En opposition de phase", "En phase", "Déphasées de π/3"],
          correctOptionIndex: 2
        },
        {
          id: "q-phy-2",
          questionText: "À la résonance, l'impédance totale Z du circuit est égale à :",
          options: ["R", "0", "Lω", "1/(Cω)"],
          correctOptionIndex: 0
        }
      ]
    },
    reviews: [
      { id: "r4", user: "Myriam Ben Ali", rating: 5, content: "Fresnel est enfin clair pour moi ! Merci beaucoup pour ce cours.", date: "2026-07-05" }
    ]
  },
  {
    id: "sti-grafcet-automatisme",
    title: "GRAFCET & Analyse Fonctionnelle",
    description: "Modélisation des automatismes industriels selon les normes GRAFCET. Matérialisez l'analyse fonctionnelle, les structures de base (sélections de séquences, séquences simultanées) et les équations d'activation.",
    subject: "STI",
    level: "Bac Technique",
    category: "Exercices",
    isPremium: true,
    author: "Prof. Tasnim Abbes",
    videoUrl: "https://www.youtube.com/embed/j_L3gqR7Fv8",
    pdfUrl: "sti-grafcet-cours",
    exercisesUrl: "sti-grafcet-exercices",
    answersUrl: "sti-grafcet-corriges",
    chapters: [
      { id: "sti-ch1", title: "Systèmes Automatisés & Chaîne d'Information/Énergie", duration: "11:30" },
      { id: "sti-ch2", title: "Règles d'évolution du GRAFCET", duration: "15:10" },
      { id: "sti-ch3", title: "Séquence unique vs Séquences multiples", duration: "19:20" },
      { id: "sti-ch4", title: "Sélection de séquences (Aiguillage) & Synchronisation", duration: "16:45" }
    ],
    quiz: {
      id: "quiz-sti-grafcet",
      title: "Quiz : Validation du GRAFCET",
      questions: [
        {
          id: "q-sti-1",
          questionText: "Quelle est la condition essentielle pour franchir une transition dans un GRAFCET ?",
          options: [
            "Toutes les étapes précédentes et suivantes doivent être actives",
            "Toutes les étapes immédiatement précédentes sont actives et la réceptivité associée est vraie",
            "Une impulsion manuelle de l'opérateur est requise",
            "La réceptivité est vraie, peu importe l'activation des étapes"
          ],
          correctOptionIndex: 1
        },
        {
          id: "q-sti-2",
          questionText: "Une double barre horizontale dans un Grafcet désigne :",
          options: [
            "Une séquence simultanée (Divergence et Convergence en ET)",
            "Une sélection de séquence (Divergence et Convergence en OU)",
            "Un arrêt d'urgence",
            "Une liaison sans fil entre étapes"
          ],
          correctOptionIndex: 0
        }
      ]
    },
    reviews: []
  },
  {
    id: "prog-web-php",
    title: "Développement Web Dynamique en PHP & JS",
    description: "Maîtrisez les compétences pratiques requises pour l'examen pratique de Programmation du Bac Informatique. Ingestion de bases de données, requêtes SQL (PDO), formulaires et validation côté client en JavaScript.",
    subject: "Programmation",
    level: "Bac Informatique",
    category: "Vidéos",
    isPremium: false,
    author: "Prof. Mohamed Ben Rejeb",
    videoUrl: "https://www.youtube.com/embed/m_QnshLh3u4",
    pdfUrl: "prog-web-cours",
    exercisesUrl: "prog-web-exercices",
    answersUrl: "prog-web-corriges",
    chapters: [
      { id: "prog-ch1", title: "Formulaires HTML & Validation de Données en JS", duration: "13:20" },
      { id: "prog-ch2", title: "Introduction à PHP & Structure Globale du Code", duration: "15:45" },
      { id: "prog-ch3", title: "Connexion PDO à MySQL & Requêtes SQL Clés", duration: "24:10" },
      { id: "prog-ch4", title: "Gestion de Sessions & Sécurisation Simple", duration: "12:50" }
    ],
    quiz: {
      id: "quiz-prog-web",
      title: "Quiz : Compétences Web du Bac",
      questions: [
        {
          id: "q-prog-1",
          questionText: "En PHP, quelle fonction ou superglobale est recommandée pour récupérer de manière sécurisée les données d'un formulaire envoyé avec la méthode 'POST' ?",
          options: ["$_GET", "$_POST", "$_REQUEST", "$_SERVER['POST']"],
          correctOptionIndex: 1
        },
        {
          id: "q-prog-2",
          questionText: "Comment vérifier en JavaScript qu'un champ texte n'est pas vide ?",
          options: ["champ.value === ''", "champ.text() === ''", "champ.content === ''", "champ.value.length === 0"],
          correctOptionIndex: 3
        }
      ]
    },
    reviews: [
      { id: "r5", user: "Sami Kallel", rating: 5, content: "Ce cours m'a sauvé pour l'examen pratique ! Tout est super bien expliqué, étape par étape.", date: "2026-06-30" }
    ]
  },
  {
    id: "français-essai-bac",
    title: "Méthodologie de l'Essai de Français",
    description: "Guide méthodologique haut de gamme pour réussir l'épreuve de production écrite au Baccalauréat. Structurez votre dissertation, enrichissez votre vocabulaire et utilisez des connecteurs logiques efficaces.",
    subject: "Français",
    level: "Tous Niveaux",
    category: "Cours",
    isPremium: false,
    author: "Prof. Leila Gara",
    videoUrl: "https://www.youtube.com/embed/Z_o6f_bshwM",
    pdfUrl: "fr-essai-cours",
    exercisesUrl: "fr-essai-sujets",
    answersUrl: "fr-essai-corriges",
    chapters: [
      { id: "fr-ch1", title: "Analyse du Sujet de Dissertation & Problématique", duration: "09:40" },
      { id: "fr-ch2", title: "Élaboration d'un Plan Dialectique (Thèse-Antithèse-Synthèse)", duration: "12:50" },
      { id: "fr-ch3", title: "Rédaction de l'Introduction et de la Conclusion", duration: "11:15" }
    ],
    reviews: []
  },
  {
    id: "english-tenses-secondary",
    title: "Mastering English Verb Tenses & Structures",
    description: "A comprehensive grammar booster designed specifically for Tunisian secondary school students. Cover Present Perfect, Past Perfect, Relative Clauses, and Conditional Structures.",
    subject: "Anglais",
    level: "Tous Niveaux",
    category: "Quiz",
    isPremium: false,
    author: "Prof. Emna Chaabouni",
    videoUrl: "https://www.youtube.com/embed/82878_h60n8",
    pdfUrl: "en-tenses-cours",
    exercisesUrl: "en-tenses-worksheets",
    answersUrl: "en-tenses-keys",
    chapters: [
      { id: "en-ch1", title: "Present Perfect Simple vs Present Perfect Continuous", duration: "08:15" },
      { id: "en-ch2", title: "Past Perfect & Narrative Sequences", duration: "10:30" },
      { id: "en-ch3", title: "Conditionals Type 1, 2 and 3 in Exam Contexts", duration: "14:20" }
    ],
    quiz: {
      id: "quiz-en-tenses",
      title: "Quiz: Verb Tenses Challenge",
      questions: [
        {
          id: "q-en-1",
          questionText: "If she _______ harder, she would have passed the exam last year.",
          options: ["studied", "had studied", "would study", "studies"],
          correctOptionIndex: 1
        },
        {
          id: "q-en-2",
          questionText: "By the time we arrived, the lecture _______ already _______ .",
          options: ["has / started", "was / starting", "had / started", "did / start"],
          correctOptionIndex: 2
        }
      ]
    },
    reviews: [
      { id: "r6", user: "Zied Jouini", rating: 4, content: "Great practice exercises! Helps a lot with the Bac exams.", date: "2026-06-25" }
    ]
  }
];

export const initialAnnouncements: Announcement[] = [
  {
    id: "ann-1",
    title: "🚀 Lancement officiel de Feedni 2026 !",
    content: "Bienvenue sur la toute nouvelle version premium de Feedni ! Accédez gratuitement à nos cours de révision d'Arithmétique et d'Oscillations RLC, et suivez votre progression en temps réel.",
    date: "2026-07-01",
    category: "Général"
  },
  {
    id: "ann-2",
    title: "📅 Sessions de Révision en Live pour le Bac",
    content: "Préparez vos questions pour les sessions interactives hebdomadaires de révision de l'examen pratique d'Algorithmique et Programmation Web. Le planning sera bientôt mis en ligne.",
    date: "2026-07-06",
    category: "Examen"
  }
];

export const defaultSocialLinks: SocialLinks = {
  facebook: "https://facebook.com/feedni.bytasnim",
  instagram: "https://instagram.com/feedni.bytasnim",
  whatsapp: "https://wa.me/21625556683",
  tiktok: "https://tiktok.com/@feedni.bytasnim"
};

export const initialStats: PlatformStats = {
  totalStudents: 1450,
  totalCourses: 7,
  totalVideos: 28,
  totalDownloads: 4890
};

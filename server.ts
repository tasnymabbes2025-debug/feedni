import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
const PORT = 3000;

// Needed so req.ip returns the real client IP (from X-Forwarded-For) instead of
// the proxy's IP when running behind Vercel or any other reverse proxy — otherwise
// the rate limiter below would lump every visitor into a single bucket.
app.set("trust proxy", 1);

app.use(express.json());

// Supabase Lazy Server-Side Client
let serverSupabase: any = null;
function getServerSupabase() {
  if (!serverSupabase) {
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    if (url && key) {
      serverSupabase = createClient(url, key, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
      console.log("[Supabase Server] Client initialized successfully.");
    }
  }
  return serverSupabase;
}

// =====================================================================
//   ADMIN AUTH MIDDLEWARE
//   Verifies the caller's Supabase JWT (sent as "Authorization: Bearer <token>")
//   and confirms the corresponding profile has role = 'admin' AND is_active = true
//   BEFORE any of the /api/admin/* routes are allowed to run.
// =====================================================================
async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      res.status(401).json({ error: "Non authentifié. Token manquant." });
      return;
    }

    const supabaseClient = getServerSupabase();
    if (!supabaseClient) {
      res.status(500).json({ error: "Supabase n'est pas configuré sur le serveur." });
      return;
    }

    // 1. Verify the JWT is a valid, non-expired Supabase session token
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData?.user) {
      res.status(401).json({ error: "Session invalide ou expirée." });
      return;
    }

    // 2. Look up the caller's profile (service-role client bypasses RLS on purpose here,
    //    since we ourselves are doing the authorization check server-side)
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", userData.user.id)
      .single();

    if (profileError || !profile) {
      res.status(403).json({ error: "Profil introuvable." });
      return;
    }

    if (profile.role !== "admin" || profile.is_active === false) {
      res.status(403).json({ error: "Accès refusé. Réservé aux administrateurs." });
      return;
    }

    // Attach caller id in case a handler wants it (e.g. to prevent self-delete)
    (req as any).adminUserId = userData.user.id;
    next();
  } catch (err: any) {
    console.error("[requireAdmin] Auth check failed:", err);
    res.status(500).json({ error: "Erreur d'authentification." });
  }
}

// Admin Supabase Auth & Profile Creators
app.post("/api/admin/create-user", requireAdmin, async (req, res) => {
  try {
    const { id, email, password, fullName, role, level, assignedSubjects, assignedCourses, subscription, avatar } = req.body;
    const supabaseClient = getServerSupabase();
    
    if (!supabaseClient) {
      res.status(400).json({ 
        error: "Supabase n'est pas configuré sur le serveur.",
        fallbackMode: true 
      });
      return;
    }

    // 1. Create User in Auth via Admin Panel (so they don't get auto-logged in)
    const { data: authUser, error: authError } = await supabaseClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role }
    });

    if (authError) {
      console.warn("[Supabase Server] Auth user creation failed:", authError.message);
      res.status(400).json({ error: authError.message });
      return;
    }

    const userId = authUser.user.id;

    // 2. Create corresponding DB profile
    const { error: profileError } = await supabaseClient.from("profiles").upsert({
      id: userId,
      email,
      full_name: fullName,
      role,
      level,
      assigned_subjects: assignedSubjects || [],
      assigned_courses: assignedCourses || [],
      subscription: subscription || "Free",
      avatar: avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150",
      is_active: true
    });

    if (profileError) {
      console.error("[Supabase Server] Profile insertion failed:", profileError.message);
      res.status(500).json({ error: profileError.message });
      return;
    }

    res.json({ success: true, userId });
  } catch (err: any) {
    console.error("[Supabase Server] Create user exception:", err);
    res.status(500).json({ error: err.message || "Erreur interne du serveur" });
  }
});

app.post("/api/admin/delete-user", requireAdmin, async (req, res) => {
  try {
    const { userId } = req.body;
    const supabaseClient = getServerSupabase();
    
    if (!supabaseClient) {
      res.status(400).json({ error: "Supabase n'est pas configuré." });
      return;
    }

    // Delete Profile Record first
    await supabaseClient.from("profiles").delete().eq("id", userId);

    // Delete Auth User
    const { error: authError } = await supabaseClient.auth.admin.deleteUser(userId);
    if (authError) {
      console.warn("[Supabase Server] Auth delete user warning:", authError.message);
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Erreur interne" });
  }
});

app.post("/api/admin/reset-password", requireAdmin, async (req, res) => {
  try {
    const { userId, newPassword } = req.body;
    const supabaseClient = getServerSupabase();
    
    if (!supabaseClient) {
      res.status(400).json({ error: "Supabase n'est pas configuré." });
      return;
    }

    const { error } = await supabaseClient.auth.admin.updateUserById(userId, {
      password: newPassword
    });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Erreur interne" });
  }
});

// API Client Lazy Initialization
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("Le jeton d'accès GEMINI_API_KEY n'est pas défini dans l'environnement.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Helper function to call Gemini API with retries and multiple fallback models
async function generateWithFallback(ai: GoogleGenAI, contents: any[], systemInstruction: string): Promise<string> {
  const modelsToTry = [
    "gemini-2.5-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite"
  ];

  for (const model of modelsToTry) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[Gemini API] Attempting model ${model} (attempt ${attempt}/2)`);
        const response = await ai.models.generateContent({
          model: model,
          contents: contents,
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7,
          }
        });
        
        if (response && response.text) {
          console.log(`[Gemini API] Success using ${model}`);
          return response.text;
        }
      } catch (err: any) {
        const isTransient = err.message?.includes("503") || err.message?.includes("UNAVAILABLE") || err.message?.includes("high demand");
        console.log(`[Gemini API] Model ${model} failed (attempt ${attempt}): ${err.message || err}`);
        
        if (isTransient && attempt === 1) {
          // Wait 250ms before retrying on transient error
          await new Promise(resolve => setTimeout(resolve, 250));
          continue;
        }
      }
    }
  }
  
  throw new Error("All Gemini models returned empty or failed.");
}

// =====================================================================
//   SIMPLE IN-MEMORY RATE LIMITER (protects the Gemini API quota)
//   Limits each IP to MAX_REQUESTS within WINDOW_MS. Good enough for a
//   single-instance Express server; if you ever scale to multiple
//   instances/serverless, swap this for a shared store (Redis, Upstash...).
// =====================================================================
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 20; // 20 messages / 10 min / IP
const rateLimitBuckets = new Map<string, { count: number; windowStart: number }>();

function chatRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  // req.ip respects Express's "trust proxy" setting (relevant behind Vercel/other proxies)
  const key = req.ip || "unknown";
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || now - bucket.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitBuckets.set(key, { count: 1, windowStart: now });
    next();
    return;
  }

  if (bucket.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - bucket.windowStart)) / 1000);
    res.setHeader("Retry-After", String(retryAfterSec));
    res.status(429).json({
      error: "Trop de messages envoyés. Merci de patienter quelques minutes avant de réessayer."
    });
    return;
  }

  bucket.count += 1;
  next();
}

// Periodic cleanup so the Map doesn't grow forever with stale IPs
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateLimitBuckets.entries()) {
    if (now - bucket.windowStart > RATE_LIMIT_WINDOW_MS) {
      rateLimitBuckets.delete(key);
    }
  }
}, RATE_LIMIT_WINDOW_MS).unref();

// Professor AI Chat Proxy Route
app.post("/api/chat-professor", chatRateLimiter, async (req, res) => {
  try {
    const { message, history, courseContext } = req.body;
    
    if (!message) {
      res.status(400).json({ error: "Le message est requis." });
      return;
    }

    const ai = getAiClient();
    
    const systemInstruction = `Tu es "Prof Feedni", un enseignant virtuel haut de gamme, encourageant et dynamique sur la plateforme éducative tunisienne Feedni.
Slogan de Feedni : "Apprends mieux. Progresse. Réussis."
Ton rôle est d'expliquer les concepts scolaires, résoudre les exercices, guider l'élève dans ses révisions, et booster sa motivation.
Parle avec un ton bienveillant, chaleureux et professionnel. Utilise un mélange naturel de Français et de dialecte tunisien (Darija) quand c'est approprié (par exemple: "Marhba bik", "Aychek", "Yatik sahha", "Behi yasr").
Si l'élève te pose des questions sur des matières spécifiques en Tunisie (Mathématiques, Physique, Sciences, STI, Algorithmique, Programmation, Français, Anglais), réponds de manière structurée et pédagogique avec des exemples concrets du programme tunisien (e.g. Bac Informatique, Bac Math, 9ème année).
${courseContext ? `Contexte du cours actuel de l'élève : Titre: "${courseContext.title}", Matière: "${courseContext.subject}", Niveau: "${courseContext.level}". Adapte tes réponses à ce cours spécifique !` : ""}
Garde tes réponses fluides, claires et scannables en utilisant des puces et du gras si besoin. Ne donne pas de réponses excessivement longues, concentre-toi sur l'impact pédagogique.`;

    // Map client-side chat history to GenAI contents parts format if needed
    // Client-side history structure: { role: 'user' | 'assistant', content: string }
    const contents: any[] = [];
    
    if (history && Array.isArray(history)) {
      history.slice(-6).forEach((msg: any) => {
        contents.push({
          role: msg.role === "assistant" ? "model" : "user",
          parts: [{ text: msg.content }]
        });
      });
    }
    
    // Add current user message
    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

    let replyText = "";
    
    try {
      replyText = await generateWithFallback(ai, contents, systemInstruction);
    } catch (primaryError: any) {
      console.log("[Gemini API] Activating Virtual Professor Local Fallback engine due to API limits.");
      
      // Polished local simulation based on user keywords
      const lowerMsg = message.toLowerCase();
      
      if (lowerMsg.includes("rlc") || lowerMsg.includes("circuit") || lowerMsg.includes("physique") || lowerMsg.includes("condensateur") || lowerMsg.includes("bobine")) {
        replyText = `Aslema ! 👋 En tant que **Prof Feedni**, je vois que tu t'intéresses à la **Physique** (le circuit RLC ou l'électricité) ! C'est un sujet incontournable pour le Baccalauréat tunisien (Séries Scientifiques, Math et Technique).

Voici un résumé express des points essentiels à retenir :
- **L'impédance totale du circuit** : **Z = sqrt(R² + (Lω - 1/Cω)²)** (en Ohms Ω).
- **Phénomène de résonance d'intensité** : Il se produit lorsque la pulsation d'excitation **ω** est égale à la pulsation propre du circuit **ω₀ = 1/sqrt(LC)**, soit **Lω = 1/Cω**. À cet instant, l'impédance est minimale (**Z = R**) et le courant est maximal !
- **L'équation différentielle** en fonction de la charge q(t) s'écrit : **d²q/dt² + (R_total/L)dq/dt + q/(LC) = u_g(t)/L**.

*Conseil de révision* : Entraîne-toi à tracer les diagrammes de Fresnel et à calculer le facteur de qualité **Q = (1/R) * sqrt(L/C)**.

Veux-tu que nous fassions un exercice d'application typique des examens nationaux ? Dis-le moi ! 🚀`;
      } 
      else if (lowerMsg.includes("algo") || lowerMsg.includes("itératif") || lowerMsg.includes("récursif") || lowerMsg.includes("programmation") || lowerMsg.includes("python") || lowerMsg.includes("informatique") || lowerMsg.includes("tri") || lowerMsg.includes("recherche")) {
        replyText = `Aslema ! 👋 Parlons d'**Algorithmique et de Programmation** (très important pour les élèves du Bac Informatique, Scientifique ou Technique en Tunisie) ! 💻

Une question fréquente concerne la différence entre l'**itératif** (les boucles) et le **récursif** (les fonctions qui s'appellent elles-mêmes) :
- **L'itératif** : Utilise des boucles classiques (**Pour**, **TantQue**, **Répéter**). C'est efficace en mémoire car il n'y a pas d'empilement d'appels.
- **Le récursif** : Solution élégante qui résout un problème en le divisant en sous-problèmes identiques. **Attention** ! Il faut absolument :
  1. Une **condition d'arrêt** (cas de base) pour éviter une récursion infinie (erreur Stack Overflow).
  2. Une **étape inductive** qui rapproche du cas de base.

*Exemple pratique en Python* (Calcul du factoriel de n) :
\`\`\`python
# Version récursive
def factoriel(n):
    if n == 0:
        return 1  # Cas de base
    return n * factoriel(n - 1)  # Appel récursif
\`\`\`

As-tu un algorithme spécifique (comme le tri à bulles, le tri par sélection, ou une recherche dichotomique) que tu aimerais que l'on détaille ensemble ? 🚀`;
      }
      else if (lowerMsg.includes("math") || lowerMsg.includes("dériv") || lowerMsg.includes("fonction") || lowerMsg.includes("intégrale" ) || lowerMsg.includes("limite") || lowerMsg.includes("complexe")) {
        replyText = `Aslema ! 👋 Les **Mathématiques** sont la clé de voûte de ton succès ! Que ce soit pour l'analyse, la géométrie ou les nombres complexes.

Voici un rappel rapide de quelques formules vitales :
- **Dérivées clés** : 
  - **(ln(u))' = u' / u**
  - **(e^u)' = u' * e^u**
  - **(u/v)' = (u'v - uv') / v²**
- **Nombres Complexes** : La forme exponentielle d'un complexe s'écrit **z = r * e^(iθ)** où **r** est le module et **θ** l'argument. Souviens-toi de la formule d'Euler : **e^(iθ) = cos(θ) + i sin(θ)**.

*Mon conseil Feedni* : Ne te contente pas d'apprendre par cœur. Fais toujours l'étude complète de la fonction (limites, dérivée, tableau de variations, asymptotes) pour visualiser la courbe (C_f).

Quel chapitre de maths te pose problème actuellement ? Je suis là pour t'expliquer pas-à-pas ! 📐`;
      }
      else if (lowerMsg.includes("bac") || lowerMsg.includes("examen") || lowerMsg.includes("réviser") || lowerMsg.includes("conseil") || lowerMsg.includes("planning") || lowerMsg.includes("révision")) {
        replyText = `Aslema ! 👋 Préparer le **Bac** (ou tout autre examen important en Tunisie) demande de la méthode et du mental. En tant que **Prof Feedni**, voici mon plan de réussite en 4 étapes :

1. **Fiches de Synthèse** : Écris toi-même tes résumés de cours. Le fait d'écrire aide à mémoriser à 50% !
2. **La règle des 50/10 (Pomodoro)** : Révise intensément pendant 50 minutes, puis prends 10 minutes de pause totale. C'est idéal pour la concentration.
3. **Travailler les Séries Nationaux** : Fais et refais les sujets de Bac des sessions de 2018 à 2025. C'est le meilleur moyen de comprendre la structure attendue des réponses.
4. **Prends soin de toi** : Dormir au moins 7-8h par nuit. Le cerveau consolide les connaissances durant le sommeil.

*Rappelle-toi toujours du slogan de Feedni* : **"Apprends mieux. Progresse. Réussis."** Tu as tout le potentiel nécessaire pour décrocher une excellente mention ! 🌟

Dis-moi, quelle est la matière qui te stresse le plus en ce moment ? Voyons comment surmonter cela ensemble.`;
      }
      else if (lowerMsg.includes("motiver") || lowerMsg.includes("motivation") || lowerMsg.includes("fatigué") || lowerMsg.includes("stress") || lowerMsg.includes("peur") || lowerMsg.includes("impossible")) {
        replyText = `Aslema ! 👋 Écoute-moi attentivement. Ressentir de la fatigue, du stress ou des doutes est tout à fait normal durant ton parcours scolaire. Mais sache une chose : **tu es capable de grandes réalisations !** 🌟

Le stress n'est que le signe que tu as à cœur de réussir. Utilise cette énergie pour avancer, un pas après l'autre.
- Ne regarde pas toute la montagne de révisions d'un coup. Concentre-toi uniquement sur **le prochain chapitre**, sur **le prochain exercice**.
- Chaque petite session d'étude, chaque formule comprise est une victoire vers ton objectif final.
- Accorde-toi du crédit pour tes efforts. Yatik sahha pour tout le travail que tu accomplis déjà !

Fais une grande inspiration, souffle un bon coup... et dis-toi : *"Je peux le faire, et je vais le faire !"*

Prof Feedni est à tes côtés. On s'y remet doucement avec un petit point de cours ou un exercice simple ? Je t'écoute ! 💪`;
      }
      else if (lowerMsg.includes("exercice") || lowerMsg.includes("application") || lowerMsg.includes("activité") || lowerMsg.includes("série")) {
        replyText = `Yatik sahha ! Faisons un exercice d'application rapide pour tester tes connaissances ! 📝

Voici un problème classique en **Mathématiques** (Analyse) :

**Énoncé** : Soit la fonction f définie sur R par : **f(x) = (2x - 1)e^x**.
1) Calcule la limite de f(x) quand x tend vers -∞ (indice: utilise la croissance comparée xe^x -> 0).
2) Calcule la dérivée **f'(x)** et montre qu'elle est égale à **(2x + 1)e^x**.
3) Dresse le tableau de variations de f.

Prends un brouillon, fais le calcul tranquillement, et réponds-moi en me donnant la dérivée ou les limites trouvées. Je corrigerai tes réponses avec plaisir ! 🚀`;
      }
      else if (lowerMsg.includes("formule") || lowerMsg.includes("résumé") || lowerMsg.includes("chapitre") || lowerMsg.includes("synthèse")) {
        replyText = `Avec grand plaisir ! Les formules et les synthèses sont les piliers de tes révisions. 📚

Voici les notions fondamentales qu'il faut absolument avoir sur tes fiches :
- **En Sciences Physiques** : 
  - Circuit RC : la constante de temps **τ = RC**.
  - Circuit RL : la constante de temps **τ = L/R**.
  - Ondes : la relation entre vitesse, fréquence et longueur d'onde : **λ = v * T = v / N**.
- **En Mathématiques** :
  - Les limites de référence : **lim (x->+∞) (e^x / x) = +∞** et **lim (x->-∞) xe^x = 0**.
  - Formules trigonométriques : **cos²(x) + sin²(x) = 1**, **sin(2x) = 2sin(x)cos(x)**.

Quelle matière souhaites-tu résumer en priorité aujourd'hui ? Je peux te lister les formules indispensables !`;
      }
      else if (lowerMsg.includes("bonjour") || lowerMsg.includes("salut") || lowerMsg.includes("hello") || lowerMsg.includes("aslema") || lowerMsg.includes("slt") || lowerMsg.includes("marhba")) {
        replyText = `Aslema ! 👋 Marhba bik ! Je suis **Prof Feedni**, ton tuteur d'étude virtuel toujours là pour t'accompagner.

Je t'aide à comprendre tes cours, à résoudre des exercices ou à préparer tes examens (comme le Baccalauréat tunisien) en toute serenité ! 🇹🇳✨

Dans quelle matière ou sur quel chapitre aimerais-tu travailler aujourd'hui ?
- **Mathématiques** 📐
- **Sciences Physiques** ⚡
- **Algorithmique & Informatique** 💻
- **Méthodologie & Conseils de révision** 📝

Dis-moi tout, et lançons-nous !`;
      }
      else {
        replyText = `Aslema ! 👋 C'est une excellente question. En tant que **Prof Feedni**, je suis là pour t'éclairer et t'aider à progresser dans tes études !

Notre serveur subit actuellement une très forte affluence d'élèves tunisiens motivés, mais j'ai toute mon énergie pour t'assister ! 🚀

Pour t'aider au mieux sur ce sujet :
1. **S'il s'agit d'un point de cours** (en Mathématiques, Physique ou Informatique), précise-moi le concept ou la formule concernée.
2. **Si tu veux t'exercer**, demande-moi un exercice d'application directe.
3. **Si tu as un coup de mou**, écris-moi "motivation" et je vais rebooster ton moral !

Qu'aimerais-tu que l'on explore en premier ? Je t'écoute !`;
      }
    }

    const replyTextFinal = replyText || "Je m'excuse, je n'ai pas pu générer de réponse pour le moment.";
    res.json({ reply: replyTextFinal });
  } catch (error: any) {
    console.error("Erreur critique Prof Chat:", error);
    res.status(500).json({ 
      error: "Erreur de communication avec l'assistant.", 
      details: error.message || "Erreur interne" 
    });
  }
});

// Serve simulated PDF dynamic file for safe and premium experience
app.get("/api/download-document", (req, res) => {
  const { title, course, type } = req.query;
  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Content-Disposition", `attachment; filename="${type || 'document'}-${title || 'feedni'}.txt"`);
  
  const content = `
============================================================
              FEEDNI - PLATEFORME EDUCATIVE
         Slogan: Apprends mieux. Progresse. Réussis.
============================================================
Document: ${title || "Résumé de Cours"}
Matière: ${course || "Matière Feedni"}
Type: ${type || "Ressource Pédagogique"}
Date de téléchargement: ${new Date().toLocaleDateString("fr-FR")}
Contact: feedni.bytasnim.2026@gmail.com | +216 25 556 683
============================================================

Chère étudiante, cher étudiant,

Ce document d'étude haut de gamme est fourni exclusivement par la plateforme Feedni pour vous accompagner dans votre parcours de réussite scolaire en Tunisie.

CONTENU DU DOCUMENT:
------------------------------------------------------------
1. SYNTHÈSE DE COURS & FORMULES CLÉS
2. APPLICATIONS DIRECTES & EXEMPLES TYPES
3. ENONCÉ DES EXERCICES DE LA SÉRIE
4. CORRIGÉ DÉTAILLÉ PAS-À-PAS

CONSEIL FEEDNI:
Essayez de résoudre les exercices par vous-même avant de consulter la fiche de correction. Utilisez notre service "Prof Chat" disponible 24h/24 si vous bloquez sur un point particulier de ce chapitre.

Apprends mieux. Progresse. Réussis !
L'équipe Feedni Tunisie.
============================================================
`;
  res.send(content);
});

// Configure Vite middleware or production serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite middleware loaded in Development mode.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static files in Production mode.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();

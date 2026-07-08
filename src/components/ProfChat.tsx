import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, Sparkles, X, User, BookOpen, AlertCircle, RefreshCw } from "lucide-react";
import { Course } from "../types";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ProfChatProps {
  courseContext?: Course;
  isFloating?: boolean;
  onClose?: () => void;
}

export const ProfChat: React.FC<ProfChatProps> = ({ courseContext, isFloating = false, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: courseContext
        ? `Aslema ! 👋 Je suis **Prof Feedni**, ton professeur virtuel. Je vois que tu étudies le cours **"${courseContext.title}"** en *${courseContext.subject} (${courseContext.level})*. \n\nUne question sur un chapitre, une formule de ce cours, ou besoin d'un exercice corrigé supplémentaire ? Pose-moi ta question ! 🎯`
        : `Aslema ! 👋 Je suis **Prof Feedni**, ton tuteur virtuel de réussite. \n\nQue ce soit pour les Mathématiques, la Physique, l'Algorithmique, la Programmation, ou les examens du Bac, je suis là pour t'expliquer simplement ! Quelle matière souhaites-tu travailler aujourd'hui ? 🚀`
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToSend = customText || input;
    if (!textToSend.trim() || loading) return;

    setError(null);
    setInput("");
    const userMsg: Message = { role: "user", content: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat-professor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: textToSend,
          history: messages.concat(userMsg),
          courseContext: courseContext ? {
            title: courseContext.title,
            subject: courseContext.subject,
            level: courseContext.level
          } : undefined
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Erreur de communication avec l'assistant.");
      }

      const data = await response.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Une erreur est survenue lors de la connexion au serveur.");
    } finally {
      setLoading(false);
    }
  };

  // Starter prompts
  const starters = courseContext
    ? [
        `Explique-moi le cas pratique de ce cours`,
        `Donne-moi un exercice d'application`,
        `Quelles sont les formules les plus importantes ?`
      ]
    : [
        `Donne-moi des conseils pour le Bac Informatique`,
        `Comment réviser le circuit RLC ?`,
        `Explique-moi la différence entre récursif et itératif`
      ];

  return (
    <div className={`flex flex-col bg-white rounded-2xl border border-feedni-lavender shadow-2xl overflow-hidden ${isFloating ? "fixed bottom-5 right-5 w-80 md:w-96 h-[500px] z-50 animate-in fade-in slide-in-from-bottom-5 duration-300" : "w-full h-[550px]"}`}>
      
      {/* Header */}
      <div className="bg-gradient-to-r from-[#7B6FD6] to-[#9A8FEB] text-white p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md relative animate-pulse">
            <Sparkles className="h-5 w-5 text-white" />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-feedni-mint rounded-full border border-white"></span>
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-tight">Prof Feedni</h3>
            <p className="text-xs text-feedni-lavender">Tuteur virtuel toujours actif</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {courseContext && (
            <span className="hidden sm:inline-block bg-white/10 px-2.5 py-1 rounded-full text-[10px] font-semibold text-white">
              {courseContext.subject}
            </span>
          )}
          {isFloating && onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
          >
            <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-between justify-content p-1.5 ${msg.role === "user" ? "bg-feedni-violet text-white" : "bg-feedni-lavender text-feedni-violet"}`}>
              {msg.role === "user" ? <User className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
            </div>
            
            <div className={`p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${msg.role === "user" ? "bg-feedni-violet text-white rounded-tr-none" : "bg-white text-slate-800 rounded-tl-none border border-slate-100"}`}>
              {/* Markdown simulation */}
              <div className="whitespace-pre-wrap select-text">
                {msg.content.split("\n\n").map((paragraph, pIdx) => {
                  // Basic rendering for bold and bullets
                  return (
                    <p key={pIdx} className="mb-2 last:mb-0">
                      {paragraph.split("**").map((text, tIdx) => {
                        if (tIdx % 2 === 1) {
                          return <strong key={tIdx} className={msg.role === "user" ? "text-white" : "text-feedni-violet"}>{text}</strong>;
                        }
                        return text;
                      })}
                    </p>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3 max-w-[85%] mr-auto">
            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-feedni-lavender text-feedni-violet flex items-center justify-center p-1.5 animate-spin">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="p-3.5 bg-white text-slate-500 rounded-2xl rounded-tl-none border border-slate-100 text-xs shadow-sm flex items-center gap-2">
              <div className="flex gap-1">
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
              </div>
              <span>Prof Feedni réfléchit à sa réponse...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Erreur de connexion</p>
              <p className="text-[10px] text-red-500 mt-0.5">{error}</p>
              <button 
                onClick={() => handleSend(undefined, messages[messages.length - 1].content)}
                className="mt-2 text-red-700 underline font-semibold flex items-center gap-1 hover:text-red-800 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" /> Réessayer
              </button>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Starters */}
      {messages.length < 4 && !loading && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-1.5 overflow-x-auto max-h-20">
          {starters.map((starter, sIdx) => (
            <button
              key={sIdx}
              onClick={() => handleSend(undefined, starter)}
              className="text-[10px] bg-white border border-slate-200 text-slate-600 py-1 px-2.5 rounded-full hover:border-feedni-violet hover:text-feedni-violet transition-all text-left whitespace-nowrap shadow-sm cursor-pointer"
            >
              {starter}
            </button>
          ))}
        </div>
      )}

      {/* Input box */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pose ta question en français ou tunisien..."
          disabled={loading}
          className="flex-1 text-sm bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-feedni-violet focus:ring-1 focus:ring-feedni-violet rounded-xl px-4 py-2.5 outline-none transition-all disabled:opacity-50 text-slate-800"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="bg-feedni-violet hover:bg-[#6c5fc4] disabled:bg-slate-200 text-white p-2.5 rounded-xl transition-all shadow-md active:scale-95 disabled:scale-100 cursor-pointer flex items-center justify-center"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};

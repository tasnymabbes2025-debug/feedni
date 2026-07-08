-- =====================================================================
--                   FEEDNI PLATFORM - SUPABASE SCHEMA Setup
--           Slogan: Apprends mieux. Progresse. Réussis.
-- =====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLES DEFINITIONS

-- PROFILES TABLE
-- Handles student, teacher, and administrator profiles.
-- Linked to Supabase auth.users.
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY, -- Supports text (for seed IDs like STD-2002) and UUIDs (from auth.users)
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
    subscription TEXT NOT NULL CHECK (subscription IN ('Free', 'Premium')) DEFAULT 'Free',
    level TEXT, -- Level (e.g. "Bac Informatique")
    assigned_subjects TEXT[] DEFAULT '{}', -- Array of subjects (e.g. ["Mathématiques", "Algorithmique"])
    assigned_courses TEXT[] DEFAULT '{}', -- Array of specific course IDs
    avatar TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_date TEXT NOT NULL DEFAULT (CURRENT_DATE::text),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- COURSES TABLE
CREATE TABLE IF NOT EXISTS public.courses (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    subject TEXT NOT NULL,
    level TEXT NOT NULL,
    category TEXT NOT NULL,
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    video_url TEXT,
    pdf_url TEXT,
    exercises_url TEXT,
    answers_url TEXT,
    thumbnail_url TEXT,
    author TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CHAPTERS TABLE
CREATE TABLE IF NOT EXISTS public.chapters (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    duration TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QUIZZES TABLE
CREATE TABLE IF NOT EXISTS public.quizzes (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- QUIZ QUESTIONS TABLE
CREATE TABLE IF NOT EXISTS public.quiz_questions (
    id TEXT PRIMARY KEY,
    quiz_id TEXT NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options TEXT[] NOT NULL,
    correct_option_index INT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- STUDENT PROGRESS TABLE
CREATE TABLE IF NOT EXISTS public.student_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT NOT NULL, -- Matches profiles(id)
    course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    completed_chapters TEXT[] DEFAULT '{}',
    quiz_passed BOOLEAN NOT NULL DEFAULT FALSE,
    quiz_score INT,
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    watch_time_seconds INT NOT NULL DEFAULT 0,
    watched_videos TEXT[] DEFAULT '{}',
    last_viewed_lesson TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, course_id)
);

-- ANNOUNCEMENTS TABLE
CREATE TABLE IF NOT EXISTS public.announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    date TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('info', 'alert', 'success')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SOCIAL LINKS / CONFIG TABLE
CREATE TABLE IF NOT EXISTS public.social_links (
    id TEXT PRIMARY KEY DEFAULT 'global_config',
    facebook TEXT DEFAULT '',
    whatsapp TEXT DEFAULT '',
    youtube TEXT DEFAULT '',
    instagram TEXT DEFAULT '',
    tiktok TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT ''
);

-- PLATFORM STATS TABLE
CREATE TABLE IF NOT EXISTS public.platform_stats (
    id TEXT PRIMARY KEY DEFAULT 'global_stats',
    total_courses INT DEFAULT 0,
    total_videos INT DEFAULT 0,
    total_students INT DEFAULT 0,
    total_downloads INT DEFAULT 0
);


-- =====================================================================
--                   3. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_stats ENABLE ROW LEVEL SECURITY;


-- HELPER FUNCTIONS FOR POLICIES (Bypass infinite recursion on profiles check)
CREATE OR REPLACE FUNCTION public.current_user_role(user_uid TEXT)
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = user_uid;
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.current_user_subscription(user_uid TEXT)
RETURNS TEXT AS $$
    SELECT subscription FROM public.profiles WHERE id = user_uid;
$$ LANGUAGE sql SECURITY DEFINER;


-- A. PROFILES POLICIES
CREATE POLICY select_profiles ON public.profiles
    FOR SELECT
    USING (
        id = auth.uid()::text OR
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );

CREATE POLICY insert_profiles ON public.profiles
    FOR INSERT
    WITH CHECK (
        public.current_user_role(auth.uid()::text) = 'admin' OR
        id = auth.uid()::text
    );

CREATE POLICY update_profiles ON public.profiles
    FOR UPDATE
    USING (
        id = auth.uid()::text OR
        public.current_user_role(auth.uid()::text) = 'admin'
    );

CREATE POLICY delete_profiles ON public.profiles
    FOR DELETE
    USING (
        public.current_user_role(auth.uid()::text) = 'admin'
    );


-- B. COURSES POLICIES
-- "Students must only access their authorized content."
-- "Premium restrictions must be enforced at database level."
CREATE POLICY select_courses ON public.courses
    FOR SELECT
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher') OR
        (
            public.current_user_role(auth.uid()::text) = 'student' AND (
                -- Match student's level
                level = (SELECT level FROM public.profiles WHERE id = auth.uid()::text) OR
                -- Match any of assigned subjects
                subject = ANY (SELECT unnest(assigned_subjects) FROM public.profiles WHERE id = auth.uid()::text) OR
                -- Match any of assigned course ids
                id = ANY (SELECT unnest(assigned_courses) FROM public.profiles WHERE id = auth.uid()::text)
            ) AND (
                -- Premium Enforcement: Free courses can be viewed. Premium courses require Premium subscription.
                is_premium = FALSE OR
                (is_premium = TRUE AND public.current_user_subscription(auth.uid()::text) = 'Premium')
            )
        )
    );

CREATE POLICY modify_courses ON public.courses
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );


-- C. CHAPTERS POLICIES
CREATE POLICY select_chapters ON public.chapters
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.courses WHERE courses.id = chapters.course_id
        )
    );

CREATE POLICY modify_chapters ON public.chapters
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );


-- D. QUIZZES POLICIES
CREATE POLICY select_quizzes ON public.quizzes
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.courses WHERE courses.id = quizzes.course_id
        )
    );

CREATE POLICY modify_quizzes ON public.quizzes
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );


-- E. QUIZ QUESTIONS POLICIES
CREATE POLICY select_quiz_questions ON public.quiz_questions
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.quizzes WHERE quizzes.id = quiz_questions.quiz_id
        )
    );

CREATE POLICY modify_quiz_questions ON public.quiz_questions
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );


-- F. STUDENT PROGRESS POLICIES
CREATE POLICY select_progress ON public.student_progress
    FOR SELECT
    USING (
        user_id = auth.uid()::text OR
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );

CREATE POLICY modify_progress ON public.student_progress
    FOR ALL
    USING (
        user_id = auth.uid()::text OR
        public.current_user_role(auth.uid()::text) = 'admin'
    );


-- G. ANNOUNCEMENTS POLICIES
CREATE POLICY select_announcements ON public.announcements
    FOR SELECT
    USING (TRUE);

CREATE POLICY modify_announcements ON public.announcements
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) = 'admin'
    );


-- H. SOCIAL LINKS POLICIES
CREATE POLICY select_social ON public.social_links
    FOR SELECT
    USING (TRUE);

CREATE POLICY modify_social ON public.social_links
    FOR ALL
    USING (
        public.current_user_role(auth.uid()::text) = 'admin'
    );


-- I. PLATFORM STATS POLICIES
CREATE POLICY select_stats ON public.platform_stats
    FOR SELECT
    USING (TRUE);

CREATE POLICY modify_stats ON public.platform_stats
    FOR ALL
    USING (TRUE); -- Allow students to increment stats (downloads, etc.)


-- =====================================================================
--                   4. SEED DATA FOR TESTING / BOOTSTRAP
-- =====================================================================

-- Insert social links config
INSERT INTO public.social_links (id, facebook, whatsapp, youtube, instagram, tiktok, phone, email)
VALUES ('global_config', 'https://facebook.com/feedni', 'https://wa.me/21625556683', 'https://youtube.com/c/feedni', 'https://instagram.com/feedni', '', '+216 25 556 683', 'feedni.bytasnim.2026@gmail.com')
ON CONFLICT (id) DO NOTHING;

-- Insert platform stats
INSERT INTO public.platform_stats (id, total_courses, total_videos, total_students, total_downloads)
VALUES ('global_stats', 3, 6, 128, 412)
ON CONFLICT (id) DO NOTHING;


-- =====================================================================
--                   5. SUPABASE STORAGE BUCKETS & POLICIES
-- =====================================================================

-- Ensure storage.buckets exists and insert the buckets
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('course-videos', 'course-videos', false),
  ('course-pdfs', 'course-pdfs', false),
  ('exercises', 'exercises', false),
  ('solutions', 'solutions', false),
  ('thumbnails', 'thumbnails', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects if it is not already
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing storage policies on storage.objects to avoid conflicts
DROP POLICY IF EXISTS "Secure storage select" ON storage.objects;
DROP POLICY IF EXISTS "Admins and teachers can insert/update/delete storage objects" ON storage.objects;

-- Select policy: Allow access to course files based on subscription and course premium status
CREATE POLICY "Secure storage select" ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        -- Admins and teachers can select any object
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
        -- Anyone can select thumbnails (public bucket)
        OR bucket_id = 'thumbnails'
        -- Premium students can select any object
        OR public.current_user_subscription(auth.uid()::text) = 'Premium'
        -- Or if the object corresponds to a free (non-premium) course
        OR EXISTS (
            SELECT 1 FROM public.courses 
            WHERE is_premium = false 
              AND (
                  pdf_url = name OR 
                  exercises_url = name OR 
                  answers_url = name OR 
                  video_url = name
              )
        )
    );

-- Write policy: Allow admins and teachers full control over storage objects
CREATE POLICY "Admins and teachers can insert/update/delete storage objects" ON storage.objects
    FOR ALL
    TO authenticated
    USING (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    )
    WITH CHECK (
        public.current_user_role(auth.uid()::text) IN ('admin', 'teacher')
    );


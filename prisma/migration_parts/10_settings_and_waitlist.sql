-- Persistensi pengaturan denda per hari & daftar tunggu (waitlist)

CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  fine_per_day BIGINT NOT NULL DEFAULT 2000 CHECK (fine_per_day >= 0),
  updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO public.app_settings (id, fine_per_day)
VALUES ('default', 2000)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.waitlist (
  id TEXT PRIMARY KEY,
  book_id TEXT NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE (book_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_waitlist_book_id ON public.waitlist (book_id);

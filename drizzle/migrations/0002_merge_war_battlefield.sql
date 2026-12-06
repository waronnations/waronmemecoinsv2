CREATE TABLE public.merge_war_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id bigint NOT NULL,
 week_start timestamptz NOT NULL,
 army_master text NOT NULL,
 army_symbol text NOT NULL,
 catalog jsonb NOT NULL,
 board_state jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 0,
 contribution integer NOT NULL DEFAULT 0,
 wins integer NOT NULL DEFAULT 0,
 free_packs integer NOT NULL DEFAULT 0,
 deserter boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id, week_start)
);
GRANT ALL ON public.merge_war_sessions TO service_role;
ALTER TABLE public.merge_war_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX merge_war_sessions_week_score_idx ON public.merge_war_sessions(week_start, contribution DESC);
CREATE TABLE public.merge_war_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 session_id uuid NOT NULL REFERENCES public.merge_war_sessions(id),
 army_master text NOT NULL,
 army_symbol text NOT NULL,
 action text NOT NULL,
 tier integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.merge_war_events TO service_role;
ALTER TABLE public.merge_war_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX merge_war_events_created_idx ON public.merge_war_events(created_at DESC);
CREATE INDEX merge_war_events_session_idx ON public.merge_war_events(session_id);
CREATE TABLE public.merge_war_chat (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id bigint NOT NULL,
 army_master text NOT NULL,
 message text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.merge_war_chat TO service_role;
ALTER TABLE public.merge_war_chat ENABLE ROW LEVEL SECURITY;
CREATE INDEX merge_war_chat_army_created_idx ON public.merge_war_chat(army_master, created_at DESC);
CREATE INDEX merge_war_chat_user_created_idx ON public.merge_war_chat(user_id, created_at DESC);
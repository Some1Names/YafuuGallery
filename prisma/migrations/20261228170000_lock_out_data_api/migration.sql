-- Supabase's Data API lets anyone holding the project's public "anon" key
-- reach every table in this schema, unless row level security (RLS) is on
-- or the API's roles have no rights there. The site never uses that API:
-- only the server connects, through Prisma, as the tables' owner, which RLS
-- doesn't bind. So RLS goes on everywhere with no policies: nobody else
-- gets a row.
ALTER TABLE "Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Arc" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Bookmark" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Chapter" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChapterBookmark" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Comment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommentLike" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommentReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Manga" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ReadingProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Translation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Verification" ENABLE ROW LEVEL SECURITY;
-- Prisma's own table: missing from the shadow database `migrate dev` uses.
ALTER TABLE IF EXISTS "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Second lock: take away the rights Supabase gives those roles on every
-- table, now and by default on tables later migrations create (which still
-- need their own ENABLE ROW LEVEL SECURITY). The roles only exist on
-- Supabase, so on any other Postgres this does nothing.
DO $$
DECLARE
  api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', api_role);
    EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', api_role);
    EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', api_role);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', api_role);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', api_role);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', api_role);
  END LOOP;
END
$$;

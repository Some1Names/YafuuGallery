-- CreateTable
CREATE TABLE "MdBookmark" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "md_manga_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MdBookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MdReadingProgress" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "md_manga_id" TEXT NOT NULL,
    "md_chapter_id" TEXT NOT NULL,
    "last_page_read" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MdReadingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MdBookmark_user_id_md_manga_id_key" ON "MdBookmark"("user_id", "md_manga_id");

-- CreateIndex
CREATE INDEX "MdReadingProgress_user_id_updated_at_idx" ON "MdReadingProgress"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "MdReadingProgress_user_id_md_chapter_id_key" ON "MdReadingProgress"("user_id", "md_chapter_id");

-- AddForeignKey
ALTER TABLE "MdBookmark" ADD CONSTRAINT "MdBookmark_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MdReadingProgress" ADD CONSTRAINT "MdReadingProgress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Supabase's Data API roles can read any public table without row level
-- security. The app connects as the tables' owner, which it doesn't bind.
ALTER TABLE "MdBookmark" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MdReadingProgress" ENABLE ROW LEVEL SECURITY;

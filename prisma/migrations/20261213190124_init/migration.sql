-- CreateTable
CREATE TABLE "app_users" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'conference_admin',
    "conference_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "episcopal_districts" (
    "district_id" SERIAL NOT NULL,
    "district_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "episcopal_districts_pkey" PRIMARY KEY ("district_id")
);

-- CreateTable
CREATE TABLE "conferences" (
    "conference_id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL DEFAULT 19,
    "conference_name" TEXT NOT NULL,
    "conference_president" TEXT,
    "conference_director" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conferences_pkey" PRIMARY KEY ("conference_id")
);

-- CreateTable
CREATE TABLE "areas" (
    "area_id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL DEFAULT 19,
    "conference_id" INTEGER,
    "area_name" TEXT,
    "area_president_name" TEXT,
    "area_director_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("area_id")
);

-- CreateTable
CREATE TABLE "churches" (
    "church_id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL DEFAULT 19,
    "conference_id" INTEGER,
    "area_id" INTEGER,
    "local_church_name" TEXT NOT NULL,
    "local_church_president_name" TEXT,
    "local_church_director_name" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "churches_pkey" PRIMARY KEY ("church_id")
);

-- CreateTable
CREATE TABLE "members" (
    "member_id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL DEFAULT 19,
    "conference_id" INTEGER,
    "area_id" INTEGER,
    "church_id" INTEGER,
    "member_no" TEXT,
    "name" TEXT NOT NULL,
    "surname_name" TEXT NOT NULL,
    "gender" TEXT,
    "dob" DATE,
    "current_status" TEXT NOT NULL DEFAULT 'Other',
    "occupational_status" TEXT,
    "component" TEXT,
    "joined_ypd" TEXT,
    "full_member_of_church" TEXT,
    "eligible_to_vote_conference" TEXT NOT NULL DEFAULT 'No',
    "eligible_to_vote_episcopal" TEXT NOT NULL DEFAULT 'No',
    "robbed" TEXT NOT NULL DEFAULT 'No',
    "year_robbed" INTEGER,
    "contact" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "members_pkey" PRIMARY KEY ("member_id")
);

-- CreateTable
CREATE TABLE "events" (
    "event_id" SERIAL NOT NULL,
    "episcopal_district_id" INTEGER DEFAULT 19,
    "conference_id" INTEGER,
    "event_name" TEXT NOT NULL,
    "event_date" DATE,
    "location" TEXT,
    "description" TEXT,
    "attendance_count" INTEGER NOT NULL DEFAULT 0,
    "event_booklet_path" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("event_id")
);

-- CreateTable
CREATE TABLE "event_attendance_breakdowns" (
    "breakdown_id" SERIAL NOT NULL,
    "event_id" INTEGER NOT NULL,
    "conference_id" INTEGER,
    "area_id" INTEGER,
    "church_id" INTEGER,
    "attendance_count" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_attendance_breakdowns_pkey" PRIMARY KEY ("breakdown_id")
);

-- CreateTable
CREATE TABLE "media_items" (
    "media_id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "media_type" TEXT NOT NULL,
    "category" TEXT,
    "tags" TEXT,
    "event_tag" TEXT,
    "person_tag" TEXT,
    "media_year" INTEGER,
    "description" TEXT,
    "file_path" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "media_items_pkey" PRIMARY KEY ("media_id")
);

-- CreateTable
CREATE TABLE "legacy_leaders" (
    "leader_id" SERIAL NOT NULL,
    "role_type" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "conference_name" TEXT,
    "start_year" INTEGER,
    "end_year" INTEGER,
    "descriptions" TEXT,
    "achievements" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legacy_leaders_pkey" PRIMARY KEY ("leader_id")
);

-- CreateTable
CREATE TABLE "milestones" (
    "milestone_id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "milestone_year" INTEGER NOT NULL,
    "descriptions" TEXT,
    "achievements" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "milestones_pkey" PRIMARY KEY ("milestone_id")
);

-- CreateTable
CREATE TABLE "story_pages" (
    "story_id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "story_year" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "cover_media_id" INTEGER,
    "content" TEXT,
    "media_ids_json" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "story_pages_pkey" PRIMARY KEY ("story_id")
);

-- CreateTable
CREATE TABLE "import_jobs" (
    "job_id" SERIAL NOT NULL,
    "job_type" TEXT NOT NULL,
    "source_file_name" TEXT,
    "conference_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'previewed',
    "valid_count" INTEGER NOT NULL DEFAULT 0,
    "invalid_count" INTEGER NOT NULL DEFAULT 0,
    "inserted_count" INTEGER NOT NULL DEFAULT 0,
    "skipped_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "import_jobs_pkey" PRIMARY KEY ("job_id")
);

-- CreateTable
CREATE TABLE "import_review_queue" (
    "queue_id" SERIAL NOT NULL,
    "job_id" INTEGER NOT NULL,
    "row_number" INTEGER NOT NULL,
    "issue_reason" TEXT NOT NULL,
    "row_json" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "import_review_queue_pkey" PRIMARY KEY ("queue_id")
);

-- CreateTable
CREATE TABLE "deleted_items" (
    "deleted_id" SERIAL NOT NULL,
    "entity_table" TEXT NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "source_path" TEXT,
    "data_json" TEXT NOT NULL,
    "deleted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "restored_at" TIMESTAMP(3),

    CONSTRAINT "deleted_items_pkey" PRIMARY KEY ("deleted_id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT,
    "username" TEXT,
    "role" TEXT,
    "ip_address" TEXT,
    "method" TEXT,
    "path" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "story_pages_slug_key" ON "story_pages"("slug");

-- AddForeignKey
ALTER TABLE "app_users" ADD CONSTRAINT "app_users_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conferences"("conference_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "areas" ADD CONSTRAINT "areas_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conferences"("conference_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "churches" ADD CONSTRAINT "churches_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conferences"("conference_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "churches" ADD CONSTRAINT "churches_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("area_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conferences"("conference_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("area_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_church_id_fkey" FOREIGN KEY ("church_id") REFERENCES "churches"("church_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conferences"("conference_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_attendance_breakdowns" ADD CONSTRAINT "event_attendance_breakdowns_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("event_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_attendance_breakdowns" ADD CONSTRAINT "event_attendance_breakdowns_church_id_fkey" FOREIGN KEY ("church_id") REFERENCES "churches"("church_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_review_queue" ADD CONSTRAINT "import_review_queue_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "import_jobs"("job_id") ON DELETE CASCADE ON UPDATE CASCADE;

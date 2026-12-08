import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_courses_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__courses_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__courses_v_published_locale" AS ENUM('en');
  CREATE TYPE "public"."enum_lessons_format" AS ENUM('reading', 'video');
  CREATE TYPE "public"."enum_lessons_release_rule" AS ENUM('immediately', 'after');
  CREATE TYPE "public"."enum_lessons_completion" AS ENUM('learner-marks-complete', 'after-video');
  CREATE TYPE "public"."enum_lessons_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__lessons_v_version_format" AS ENUM('reading', 'video');
  CREATE TYPE "public"."enum__lessons_v_version_release_rule" AS ENUM('immediately', 'after');
  CREATE TYPE "public"."enum__lessons_v_version_completion" AS ENUM('learner-marks-complete', 'after-video');
  CREATE TYPE "public"."enum__lessons_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__lessons_v_published_locale" AS ENUM('en');
  CREATE TYPE "public"."enum_quizzes_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__quizzes_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__quizzes_v_published_locale" AS ENUM('en');
  CREATE TYPE "public"."enum_assignments_revisions" AS ENUM('when-requested', 'never');
  CREATE TYPE "public"."enum_assignments_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__assignments_v_version_revisions" AS ENUM('when-requested', 'never');
  CREATE TYPE "public"."enum__assignments_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__assignments_v_published_locale" AS ENUM('en');
  CREATE TYPE "public"."enum_enrollments_status" AS ENUM('enrolled', 'invited');
  CREATE TYPE "public"."enum__enrollments_v_version_status" AS ENUM('enrolled', 'invited');
  CREATE TYPE "public"."enum_course_team_role" AS ENUM('instructor', 'editor', 'grader');
  CREATE TYPE "public"."enum__course_team_v_version_role" AS ENUM('instructor', 'editor', 'grader');
  CREATE TYPE "public"."enum_submissions_attempts_review_outcome" AS ENUM('revision-requested', 'graded');
  CREATE TYPE "public"."enum_submissions_status" AS ENUM('not-started', 'draft', 'submitted', 'revision-requested', 'resubmitted', 'graded');
  CREATE TYPE "public"."enum__submissions_v_version_attempts_review_outcome" AS ENUM('revision-requested', 'graded');
  CREATE TYPE "public"."enum__submissions_v_version_status" AS ENUM('not-started', 'draft', 'submitted', 'revision-requested', 'resubmitted', 'graded');
  CREATE TYPE "public"."enum_announcements_audience" AS ENUM('all-enrolled');
  CREATE TYPE "public"."enum_announcements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__announcements_v_version_audience" AS ENUM('all-enrolled');
  CREATE TYPE "public"."enum__announcements_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__announcements_v_published_locale" AS ENUM('en');
  CREATE TABLE "courses_outcomes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "courses_modules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar
  );
  
  CREATE TABLE "courses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"instructor_id" integer,
  	"summary" varchar,
  	"prerequisite" varchar,
  	"cover_id" integer,
  	"change_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_courses_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "courses_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"lessons_id" integer,
  	"quizzes_id" integer,
  	"assignments_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_courses_v_version_outcomes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_courses_v_version_modules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_courses_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_instructor_id" integer,
  	"version_summary" varchar,
  	"version_prerequisite" varchar,
  	"version_cover_id" integer,
  	"version_change_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__courses_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"published_locale" "enum__courses_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_courses_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"lessons_id" integer,
  	"quizzes_id" integer,
  	"assignments_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "lessons_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"body" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_video" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"poster_id" integer,
  	"duration_seconds" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_blocks_file" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"document_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "lessons_transcript" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "lessons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"course_id" integer,
  	"intro" varchar,
  	"format" "enum_lessons_format" DEFAULT 'reading',
  	"release_rule" "enum_lessons_release_rule" DEFAULT 'immediately',
  	"release_after_id" integer,
  	"completion" "enum_lessons_completion" DEFAULT 'learner-marks-complete',
  	"archived" boolean DEFAULT false,
  	"change_note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_lessons_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "lessons_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_lessons_v_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"body" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_lessons_v_blocks_video" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"poster_id" integer,
  	"duration_seconds" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_lessons_v_blocks_file" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"document_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_lessons_v_version_transcript" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_lessons_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_course_id" integer,
  	"version_intro" varchar,
  	"version_format" "enum__lessons_v_version_format" DEFAULT 'reading',
  	"version_release_rule" "enum__lessons_v_version_release_rule" DEFAULT 'immediately',
  	"version_release_after_id" integer,
  	"version_completion" "enum__lessons_v_version_completion" DEFAULT 'learner-marks-complete',
  	"version_archived" boolean DEFAULT false,
  	"version_change_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__lessons_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"published_locale" "enum__lessons_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_lessons_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "quizzes_questions_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"correct" boolean DEFAULT false
  );
  
  CREATE TABLE "quizzes_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"prompt" varchar,
  	"image_id" integer,
  	"explanation" varchar
  );
  
  CREATE TABLE "quizzes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"course_id" integer,
  	"attempts_allowed" numeric DEFAULT 2,
  	"pass_mark" numeric,
  	"show_explanations" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_quizzes_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "quizzes_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_quizzes_v_version_questions_choices" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"correct" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_quizzes_v_version_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"prompt" varchar,
  	"image_id" integer,
  	"explanation" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_quizzes_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_course_id" integer,
  	"version_attempts_allowed" numeric DEFAULT 2,
  	"version_pass_mark" numeric,
  	"version_show_explanations" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__quizzes_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"published_locale" "enum__quizzes_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_quizzes_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "assignments_rubric" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"points" numeric
  );
  
  CREATE TABLE "assignments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"course_id" integer,
  	"prompt" varchar,
  	"requirement" varchar,
  	"accepts" varchar,
  	"revisions" "enum_assignments_revisions" DEFAULT 'when-requested',
  	"due_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_assignments_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "assignments_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_assignments_v_version_rubric" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"points" numeric,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_assignments_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_course_id" integer,
  	"version_prompt" varchar,
  	"version_requirement" varchar,
  	"version_accepts" varchar,
  	"version_revisions" "enum__assignments_v_version_revisions" DEFAULT 'when-requested',
  	"version_due_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__assignments_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"published_locale" "enum__assignments_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_assignments_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pages" numeric,
  	"preview_id" integer,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"_stored" boolean,
  	"_transforms" jsonb,
  	"original_filename" varchar,
  	"original_url" varchar,
  	"original_mime_type" varchar,
  	"original_filesize" numeric,
  	"original_width" numeric,
  	"original_height" numeric,
  	"original_prefix" varchar,
  	"original__objectkey" varchar,
  	"original__stored" boolean,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_documents_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_pages" numeric,
  	"version_preview_id" integer,
  	"version_prefix" varchar DEFAULT '',
  	"version__objectkey" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_url" varchar,
  	"version_thumbnail_u_r_l" varchar,
  	"version_filename" varchar,
  	"version_mime_type" varchar,
  	"version_filesize" numeric,
  	"version_width" numeric,
  	"version_height" numeric,
  	"version__stored" boolean,
  	"version__transforms" jsonb,
  	"version_original_filename" varchar,
  	"version_original_url" varchar,
  	"version_original_mime_type" varchar,
  	"version_original_filesize" numeric,
  	"version_original_width" numeric,
  	"version_original_height" numeric,
  	"version_original_prefix" varchar,
  	"version_original__objectkey" varchar,
  	"version_original__stored" boolean,
  	"version_focal_x" numeric,
  	"version_focal_y" numeric,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_documents_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "enrollments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"course_id" integer NOT NULL,
  	"learner_id" integer,
  	"email" varchar,
  	"status" "enum_enrollments_status" DEFAULT 'enrolled' NOT NULL,
  	"current_position_seconds" numeric,
  	"completed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enrollments_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"lessons_id" integer,
  	"quizzes_id" integer,
  	"assignments_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "_enrollments_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_course_id" integer NOT NULL,
  	"version_learner_id" integer,
  	"version_email" varchar,
  	"version_status" "enum__enrollments_v_version_status" DEFAULT 'enrolled' NOT NULL,
  	"version_current_position_seconds" numeric,
  	"version_completed_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_enrollments_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"lessons_id" integer,
  	"quizzes_id" integer,
  	"assignments_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "course_team" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"course_id" integer NOT NULL,
  	"member_id" integer NOT NULL,
  	"role" "enum_course_team_role" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "course_team_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_course_team_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_course_id" integer NOT NULL,
  	"version_member_id" integer NOT NULL,
  	"version_role" "enum__course_team_v_version_role" NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_course_team_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "submissions_attempts_review_scores" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"criterion" varchar NOT NULL,
  	"score" numeric NOT NULL
  );
  
  CREATE TABLE "submissions_attempts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" numeric NOT NULL,
  	"file_id" integer NOT NULL,
  	"note" varchar,
  	"submitted_at" timestamp(3) with time zone NOT NULL,
  	"review_reviewer_id" integer,
  	"review_at" timestamp(3) with time zone,
  	"review_outcome" "enum_submissions_attempts_review_outcome",
  	"review_feedback" varchar
  );
  
  CREATE TABLE "submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"assignment_id" integer NOT NULL,
  	"learner_id" integer NOT NULL,
  	"status" "enum_submissions_status" DEFAULT 'not-started' NOT NULL,
  	"draft_file_id" integer,
  	"draft_note" varchar,
  	"draft_saved_at" timestamp(3) with time zone,
  	"extension_until" timestamp(3) with time zone,
  	"extension_reason" varchar,
  	"extension_granted_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "submissions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_submissions_v_version_attempts_review_scores" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"criterion" varchar NOT NULL,
  	"score" numeric NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_submissions_v_version_attempts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" numeric NOT NULL,
  	"file_id" integer NOT NULL,
  	"note" varchar,
  	"submitted_at" timestamp(3) with time zone NOT NULL,
  	"review_reviewer_id" integer,
  	"review_at" timestamp(3) with time zone,
  	"review_outcome" "enum__submissions_v_version_attempts_review_outcome",
  	"review_feedback" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_submissions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_assignment_id" integer NOT NULL,
  	"version_learner_id" integer NOT NULL,
  	"version_status" "enum__submissions_v_version_status" DEFAULT 'not-started' NOT NULL,
  	"version_draft_file_id" integer,
  	"version_draft_note" varchar,
  	"version_draft_saved_at" timestamp(3) with time zone,
  	"version_extension_until" timestamp(3) with time zone,
  	"version_extension_reason" varchar,
  	"version_extension_granted_by_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_submissions_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "submission_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"owner_id" integer,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"_stored" boolean,
  	"_transforms" jsonb,
  	"original_filename" varchar,
  	"original_url" varchar,
  	"original_mime_type" varchar,
  	"original_filesize" numeric,
  	"original_width" numeric,
  	"original_height" numeric,
  	"original_prefix" varchar,
  	"original__objectkey" varchar,
  	"original__stored" boolean,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "submission_files_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_submission_files_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_alt" varchar,
  	"version_owner_id" integer,
  	"version_prefix" varchar DEFAULT '',
  	"version__objectkey" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_url" varchar,
  	"version_thumbnail_u_r_l" varchar,
  	"version_filename" varchar,
  	"version_mime_type" varchar,
  	"version_filesize" numeric,
  	"version_width" numeric,
  	"version_height" numeric,
  	"version__stored" boolean,
  	"version__transforms" jsonb,
  	"version_original_filename" varchar,
  	"version_original_url" varchar,
  	"version_original_mime_type" varchar,
  	"version_original_filesize" numeric,
  	"version_original_width" numeric,
  	"version_original_height" numeric,
  	"version_original_prefix" varchar,
  	"version_original__objectkey" varchar,
  	"version_original__stored" boolean,
  	"version_focal_x" numeric,
  	"version_focal_y" numeric,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_submission_files_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "quiz_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"quiz_id" integer NOT NULL,
  	"learner_id" integer NOT NULL,
  	"number" numeric NOT NULL,
  	"answers" jsonb NOT NULL,
  	"submitted_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "quiz_attempts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_quiz_attempts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_quiz_id" integer NOT NULL,
  	"version_learner_id" integer NOT NULL,
  	"version_number" numeric NOT NULL,
  	"version_answers" jsonb NOT NULL,
  	"version_submitted_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_quiz_attempts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "announcements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"subject" varchar,
  	"course_id" integer,
  	"message" varchar,
  	"audience" "enum_announcements_audience" DEFAULT 'all-enrolled',
  	"linked_assignment_id" integer,
  	"posted_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_announcements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "announcements_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "_announcements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_subject" varchar,
  	"version_course_id" integer,
  	"version_message" varchar,
  	"version_audience" "enum__announcements_v_version_audience" DEFAULT 'all-enrolled',
  	"version_linked_assignment_id" integer,
  	"version_posted_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__announcements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"published_locale" "enum__announcements_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_announcements_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "courses_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lessons_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "quizzes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "assignments_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "documents_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "enrollments_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "course_team_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "submissions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "submission_files_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "quiz_attempts_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "announcements_id" integer;
  ALTER TABLE "courses_outcomes" ADD CONSTRAINT "courses_outcomes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_modules" ADD CONSTRAINT "courses_modules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses" ADD CONSTRAINT "courses_instructor_id_users_id_fk" FOREIGN KEY ("instructor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses" ADD CONSTRAINT "courses_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "courses_rels" ADD CONSTRAINT "courses_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_version_outcomes" ADD CONSTRAINT "_courses_v_version_outcomes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_courses_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_version_modules" ADD CONSTRAINT "_courses_v_version_modules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_courses_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v" ADD CONSTRAINT "_courses_v_parent_id_courses_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_courses_v" ADD CONSTRAINT "_courses_v_version_instructor_id_users_id_fk" FOREIGN KEY ("version_instructor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_courses_v" ADD CONSTRAINT "_courses_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_courses_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_courses_v_rels" ADD CONSTRAINT "_courses_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_text" ADD CONSTRAINT "lessons_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video" ADD CONSTRAINT "lessons_blocks_video_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_blocks_video" ADD CONSTRAINT "lessons_blocks_video_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_blocks_file" ADD CONSTRAINT "lessons_blocks_file_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_blocks_file" ADD CONSTRAINT "lessons_blocks_file_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_transcript" ADD CONSTRAINT "lessons_transcript_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons" ADD CONSTRAINT "lessons_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons" ADD CONSTRAINT "lessons_release_after_id_lessons_id_fk" FOREIGN KEY ("release_after_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lessons_rels" ADD CONSTRAINT "lessons_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "lessons_rels" ADD CONSTRAINT "lessons_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_text" ADD CONSTRAINT "_lessons_v_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_video" ADD CONSTRAINT "_lessons_v_blocks_video_poster_id_media_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_video" ADD CONSTRAINT "_lessons_v_blocks_video_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_file" ADD CONSTRAINT "_lessons_v_blocks_file_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v_blocks_file" ADD CONSTRAINT "_lessons_v_blocks_file_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_version_transcript" ADD CONSTRAINT "_lessons_v_version_transcript_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_parent_id_lessons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v" ADD CONSTRAINT "_lessons_v_version_release_after_id_lessons_id_fk" FOREIGN KEY ("version_release_after_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_lessons_v_rels" ADD CONSTRAINT "_lessons_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_lessons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_lessons_v_rels" ADD CONSTRAINT "_lessons_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quizzes_questions_choices" ADD CONSTRAINT "quizzes_questions_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quizzes_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quizzes_questions" ADD CONSTRAINT "quizzes_questions_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quizzes_questions" ADD CONSTRAINT "quizzes_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quizzes_rels" ADD CONSTRAINT "quizzes_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quizzes_rels" ADD CONSTRAINT "quizzes_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quizzes_v_version_questions_choices" ADD CONSTRAINT "_quizzes_v_version_questions_choices_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_quizzes_v_version_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quizzes_v_version_questions" ADD CONSTRAINT "_quizzes_v_version_questions_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quizzes_v_version_questions" ADD CONSTRAINT "_quizzes_v_version_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_quizzes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quizzes_v" ADD CONSTRAINT "_quizzes_v_parent_id_quizzes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quizzes_v" ADD CONSTRAINT "_quizzes_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quizzes_v_rels" ADD CONSTRAINT "_quizzes_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_quizzes_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quizzes_v_rels" ADD CONSTRAINT "_quizzes_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_rubric" ADD CONSTRAINT "assignments_rubric_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments" ADD CONSTRAINT "assignments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "assignments_rels" ADD CONSTRAINT "assignments_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_rels" ADD CONSTRAINT "assignments_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_version_rubric" ADD CONSTRAINT "_assignments_v_version_rubric_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v" ADD CONSTRAINT "_assignments_v_parent_id_assignments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_assignments_v" ADD CONSTRAINT "_assignments_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_assignments_v_rels" ADD CONSTRAINT "_assignments_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_rels" ADD CONSTRAINT "_assignments_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "documents" ADD CONSTRAINT "documents_preview_id_media_id_fk" FOREIGN KEY ("preview_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "documents_rels" ADD CONSTRAINT "documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "documents_rels" ADD CONSTRAINT "documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_documents_v" ADD CONSTRAINT "_documents_v_parent_id_documents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_documents_v" ADD CONSTRAINT "_documents_v_version_preview_id_media_id_fk" FOREIGN KEY ("version_preview_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_documents_v_rels" ADD CONSTRAINT "_documents_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_documents_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_documents_v_rels" ADD CONSTRAINT "_documents_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_learner_id_users_id_fk" FOREIGN KEY ("learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "enrollments_rels" ADD CONSTRAINT "enrollments_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enrollments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments_rels" ADD CONSTRAINT "enrollments_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments_rels" ADD CONSTRAINT "enrollments_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments_rels" ADD CONSTRAINT "enrollments_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enrollments_rels" ADD CONSTRAINT "enrollments_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_enrollments_v" ADD CONSTRAINT "_enrollments_v_parent_id_enrollments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."enrollments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_enrollments_v" ADD CONSTRAINT "_enrollments_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_enrollments_v" ADD CONSTRAINT "_enrollments_v_version_learner_id_users_id_fk" FOREIGN KEY ("version_learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_enrollments_v_rels" ADD CONSTRAINT "_enrollments_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_enrollments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_enrollments_v_rels" ADD CONSTRAINT "_enrollments_v_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_enrollments_v_rels" ADD CONSTRAINT "_enrollments_v_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_enrollments_v_rels" ADD CONSTRAINT "_enrollments_v_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_enrollments_v_rels" ADD CONSTRAINT "_enrollments_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "course_team" ADD CONSTRAINT "course_team_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "course_team" ADD CONSTRAINT "course_team_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "course_team_rels" ADD CONSTRAINT "course_team_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."course_team"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "course_team_rels" ADD CONSTRAINT "course_team_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_course_team_v" ADD CONSTRAINT "_course_team_v_parent_id_course_team_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."course_team"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_course_team_v" ADD CONSTRAINT "_course_team_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_course_team_v" ADD CONSTRAINT "_course_team_v_version_member_id_users_id_fk" FOREIGN KEY ("version_member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_course_team_v_rels" ADD CONSTRAINT "_course_team_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_course_team_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_course_team_v_rels" ADD CONSTRAINT "_course_team_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions_attempts_review_scores" ADD CONSTRAINT "submissions_attempts_review_scores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."submissions_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions_attempts" ADD CONSTRAINT "submissions_attempts_file_id_submission_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."submission_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions_attempts" ADD CONSTRAINT "submissions_attempts_review_reviewer_id_users_id_fk" FOREIGN KEY ("review_reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions_attempts" ADD CONSTRAINT "submissions_attempts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_learner_id_users_id_fk" FOREIGN KEY ("learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_draft_file_id_submission_files_id_fk" FOREIGN KEY ("draft_file_id") REFERENCES "public"."submission_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_extension_granted_by_id_users_id_fk" FOREIGN KEY ("extension_granted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions_rels" ADD CONSTRAINT "submissions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions_rels" ADD CONSTRAINT "submissions_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submissions_v_version_attempts_review_scores" ADD CONSTRAINT "_submissions_v_version_attempts_review_scores_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_submissions_v_version_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submissions_v_version_attempts" ADD CONSTRAINT "_submissions_v_version_attempts_file_id_submission_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."submission_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v_version_attempts" ADD CONSTRAINT "_submissions_v_version_attempts_review_reviewer_id_users_id_fk" FOREIGN KEY ("review_reviewer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v_version_attempts" ADD CONSTRAINT "_submissions_v_version_attempts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_submissions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submissions_v" ADD CONSTRAINT "_submissions_v_parent_id_submissions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submissions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v" ADD CONSTRAINT "_submissions_v_version_assignment_id_assignments_id_fk" FOREIGN KEY ("version_assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v" ADD CONSTRAINT "_submissions_v_version_learner_id_users_id_fk" FOREIGN KEY ("version_learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v" ADD CONSTRAINT "_submissions_v_version_draft_file_id_submission_files_id_fk" FOREIGN KEY ("version_draft_file_id") REFERENCES "public"."submission_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v" ADD CONSTRAINT "_submissions_v_version_extension_granted_by_id_users_id_fk" FOREIGN KEY ("version_extension_granted_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submissions_v_rels" ADD CONSTRAINT "_submissions_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_submissions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submissions_v_rels" ADD CONSTRAINT "_submissions_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submission_files" ADD CONSTRAINT "submission_files_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submission_files_rels" ADD CONSTRAINT "submission_files_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submission_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submission_files_rels" ADD CONSTRAINT "submission_files_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submission_files_v" ADD CONSTRAINT "_submission_files_v_parent_id_submission_files_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submission_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submission_files_v" ADD CONSTRAINT "_submission_files_v_version_owner_id_users_id_fk" FOREIGN KEY ("version_owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_submission_files_v_rels" ADD CONSTRAINT "_submission_files_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_submission_files_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_submission_files_v_rels" ADD CONSTRAINT "_submission_files_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_quiz_id_quizzes_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_learner_id_users_id_fk" FOREIGN KEY ("learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "quiz_attempts_rels" ADD CONSTRAINT "quiz_attempts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "quiz_attempts_rels" ADD CONSTRAINT "quiz_attempts_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quiz_attempts_v" ADD CONSTRAINT "_quiz_attempts_v_parent_id_quiz_attempts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quiz_attempts_v" ADD CONSTRAINT "_quiz_attempts_v_version_quiz_id_quizzes_id_fk" FOREIGN KEY ("version_quiz_id") REFERENCES "public"."quizzes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quiz_attempts_v" ADD CONSTRAINT "_quiz_attempts_v_version_learner_id_users_id_fk" FOREIGN KEY ("version_learner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_quiz_attempts_v_rels" ADD CONSTRAINT "_quiz_attempts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_quiz_attempts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_quiz_attempts_v_rels" ADD CONSTRAINT "_quiz_attempts_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements" ADD CONSTRAINT "announcements_linked_assignment_id_assignments_id_fk" FOREIGN KEY ("linked_assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "announcements_rels" ADD CONSTRAINT "announcements_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "announcements_rels" ADD CONSTRAINT "announcements_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_parent_id_announcements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_course_id_courses_id_fk" FOREIGN KEY ("version_course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v" ADD CONSTRAINT "_announcements_v_version_linked_assignment_id_assignments_id_fk" FOREIGN KEY ("version_linked_assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_announcements_v_rels" ADD CONSTRAINT "_announcements_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_rels" ADD CONSTRAINT "_announcements_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "courses_outcomes_order_idx" ON "courses_outcomes" USING btree ("_order");
  CREATE INDEX "courses_outcomes_parent_id_idx" ON "courses_outcomes" USING btree ("_parent_id");
  CREATE INDEX "courses_modules_order_idx" ON "courses_modules" USING btree ("_order");
  CREATE INDEX "courses_modules_parent_id_idx" ON "courses_modules" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "courses_slug_idx" ON "courses" USING btree ("slug");
  CREATE INDEX "courses_instructor_idx" ON "courses" USING btree ("instructor_id");
  CREATE INDEX "courses_cover_idx" ON "courses" USING btree ("cover_id");
  CREATE INDEX "courses_updated_at_idx" ON "courses" USING btree ("updated_at");
  CREATE INDEX "courses_created_at_idx" ON "courses" USING btree ("created_at");
  CREATE INDEX "courses__status_idx" ON "courses" USING btree ("_status");
  CREATE INDEX "courses_rels_order_idx" ON "courses_rels" USING btree ("order");
  CREATE INDEX "courses_rels_parent_idx" ON "courses_rels" USING btree ("parent_id");
  CREATE INDEX "courses_rels_path_idx" ON "courses_rels" USING btree ("path");
  CREATE INDEX "courses_rels_lessons_id_idx" ON "courses_rels" USING btree ("lessons_id");
  CREATE INDEX "courses_rels_quizzes_id_idx" ON "courses_rels" USING btree ("quizzes_id");
  CREATE INDEX "courses_rels_assignments_id_idx" ON "courses_rels" USING btree ("assignments_id");
  CREATE INDEX "courses_rels_users_id_idx" ON "courses_rels" USING btree ("users_id");
  CREATE INDEX "_courses_v_version_outcomes_order_idx" ON "_courses_v_version_outcomes" USING btree ("_order");
  CREATE INDEX "_courses_v_version_outcomes_parent_id_idx" ON "_courses_v_version_outcomes" USING btree ("_parent_id");
  CREATE INDEX "_courses_v_version_modules_order_idx" ON "_courses_v_version_modules" USING btree ("_order");
  CREATE INDEX "_courses_v_version_modules_parent_id_idx" ON "_courses_v_version_modules" USING btree ("_parent_id");
  CREATE INDEX "_courses_v_parent_idx" ON "_courses_v" USING btree ("parent_id");
  CREATE INDEX "_courses_v_version_version_slug_idx" ON "_courses_v" USING btree ("version_slug");
  CREATE INDEX "_courses_v_version_version_instructor_idx" ON "_courses_v" USING btree ("version_instructor_id");
  CREATE INDEX "_courses_v_version_version_cover_idx" ON "_courses_v" USING btree ("version_cover_id");
  CREATE INDEX "_courses_v_version_version_updated_at_idx" ON "_courses_v" USING btree ("version_updated_at");
  CREATE INDEX "_courses_v_version_version_created_at_idx" ON "_courses_v" USING btree ("version_created_at");
  CREATE INDEX "_courses_v_version_version__status_idx" ON "_courses_v" USING btree ("version__status");
  CREATE INDEX "_courses_v_created_at_idx" ON "_courses_v" USING btree ("created_at");
  CREATE INDEX "_courses_v_updated_at_idx" ON "_courses_v" USING btree ("updated_at");
  CREATE INDEX "_courses_v_published_locale_idx" ON "_courses_v" USING btree ("published_locale");
  CREATE INDEX "_courses_v_latest_idx" ON "_courses_v" USING btree ("latest");
  CREATE INDEX "_courses_v_rels_order_idx" ON "_courses_v_rels" USING btree ("order");
  CREATE INDEX "_courses_v_rels_parent_idx" ON "_courses_v_rels" USING btree ("parent_id");
  CREATE INDEX "_courses_v_rels_path_idx" ON "_courses_v_rels" USING btree ("path");
  CREATE INDEX "_courses_v_rels_lessons_id_idx" ON "_courses_v_rels" USING btree ("lessons_id");
  CREATE INDEX "_courses_v_rels_quizzes_id_idx" ON "_courses_v_rels" USING btree ("quizzes_id");
  CREATE INDEX "_courses_v_rels_assignments_id_idx" ON "_courses_v_rels" USING btree ("assignments_id");
  CREATE INDEX "_courses_v_rels_users_id_idx" ON "_courses_v_rels" USING btree ("users_id");
  CREATE INDEX "lessons_blocks_text_order_idx" ON "lessons_blocks_text" USING btree ("_order");
  CREATE INDEX "lessons_blocks_text_parent_id_idx" ON "lessons_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_text_path_idx" ON "lessons_blocks_text" USING btree ("_path");
  CREATE INDEX "lessons_blocks_video_order_idx" ON "lessons_blocks_video" USING btree ("_order");
  CREATE INDEX "lessons_blocks_video_parent_id_idx" ON "lessons_blocks_video" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_video_path_idx" ON "lessons_blocks_video" USING btree ("_path");
  CREATE INDEX "lessons_blocks_video_poster_idx" ON "lessons_blocks_video" USING btree ("poster_id");
  CREATE INDEX "lessons_blocks_file_order_idx" ON "lessons_blocks_file" USING btree ("_order");
  CREATE INDEX "lessons_blocks_file_parent_id_idx" ON "lessons_blocks_file" USING btree ("_parent_id");
  CREATE INDEX "lessons_blocks_file_path_idx" ON "lessons_blocks_file" USING btree ("_path");
  CREATE INDEX "lessons_blocks_file_document_idx" ON "lessons_blocks_file" USING btree ("document_id");
  CREATE INDEX "lessons_transcript_order_idx" ON "lessons_transcript" USING btree ("_order");
  CREATE INDEX "lessons_transcript_parent_id_idx" ON "lessons_transcript" USING btree ("_parent_id");
  CREATE INDEX "lessons_slug_idx" ON "lessons" USING btree ("slug");
  CREATE INDEX "lessons_course_idx" ON "lessons" USING btree ("course_id");
  CREATE INDEX "lessons_release_release_after_idx" ON "lessons" USING btree ("release_after_id");
  CREATE INDEX "lessons_updated_at_idx" ON "lessons" USING btree ("updated_at");
  CREATE INDEX "lessons_created_at_idx" ON "lessons" USING btree ("created_at");
  CREATE INDEX "lessons__status_idx" ON "lessons" USING btree ("_status");
  CREATE UNIQUE INDEX "course_slug_idx" ON "lessons" USING btree ("course_id","slug");
  CREATE INDEX "lessons_rels_order_idx" ON "lessons_rels" USING btree ("order");
  CREATE INDEX "lessons_rels_parent_idx" ON "lessons_rels" USING btree ("parent_id");
  CREATE INDEX "lessons_rels_path_idx" ON "lessons_rels" USING btree ("path");
  CREATE INDEX "lessons_rels_users_id_idx" ON "lessons_rels" USING btree ("users_id");
  CREATE INDEX "_lessons_v_blocks_text_order_idx" ON "_lessons_v_blocks_text" USING btree ("_order");
  CREATE INDEX "_lessons_v_blocks_text_parent_id_idx" ON "_lessons_v_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_text_path_idx" ON "_lessons_v_blocks_text" USING btree ("_path");
  CREATE INDEX "_lessons_v_blocks_video_order_idx" ON "_lessons_v_blocks_video" USING btree ("_order");
  CREATE INDEX "_lessons_v_blocks_video_parent_id_idx" ON "_lessons_v_blocks_video" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_video_path_idx" ON "_lessons_v_blocks_video" USING btree ("_path");
  CREATE INDEX "_lessons_v_blocks_video_poster_idx" ON "_lessons_v_blocks_video" USING btree ("poster_id");
  CREATE INDEX "_lessons_v_blocks_file_order_idx" ON "_lessons_v_blocks_file" USING btree ("_order");
  CREATE INDEX "_lessons_v_blocks_file_parent_id_idx" ON "_lessons_v_blocks_file" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_blocks_file_path_idx" ON "_lessons_v_blocks_file" USING btree ("_path");
  CREATE INDEX "_lessons_v_blocks_file_document_idx" ON "_lessons_v_blocks_file" USING btree ("document_id");
  CREATE INDEX "_lessons_v_version_transcript_order_idx" ON "_lessons_v_version_transcript" USING btree ("_order");
  CREATE INDEX "_lessons_v_version_transcript_parent_id_idx" ON "_lessons_v_version_transcript" USING btree ("_parent_id");
  CREATE INDEX "_lessons_v_parent_idx" ON "_lessons_v" USING btree ("parent_id");
  CREATE INDEX "_lessons_v_version_version_slug_idx" ON "_lessons_v" USING btree ("version_slug");
  CREATE INDEX "_lessons_v_version_version_course_idx" ON "_lessons_v" USING btree ("version_course_id");
  CREATE INDEX "_lessons_v_version_release_version_release_after_idx" ON "_lessons_v" USING btree ("version_release_after_id");
  CREATE INDEX "_lessons_v_version_version_updated_at_idx" ON "_lessons_v" USING btree ("version_updated_at");
  CREATE INDEX "_lessons_v_version_version_created_at_idx" ON "_lessons_v" USING btree ("version_created_at");
  CREATE INDEX "_lessons_v_version_version__status_idx" ON "_lessons_v" USING btree ("version__status");
  CREATE INDEX "_lessons_v_created_at_idx" ON "_lessons_v" USING btree ("created_at");
  CREATE INDEX "_lessons_v_updated_at_idx" ON "_lessons_v" USING btree ("updated_at");
  CREATE INDEX "_lessons_v_published_locale_idx" ON "_lessons_v" USING btree ("published_locale");
  CREATE INDEX "_lessons_v_latest_idx" ON "_lessons_v" USING btree ("latest");
  CREATE INDEX "version_course_version_slug_idx" ON "_lessons_v" USING btree ("version_course_id","version_slug");
  CREATE INDEX "_lessons_v_rels_order_idx" ON "_lessons_v_rels" USING btree ("order");
  CREATE INDEX "_lessons_v_rels_parent_idx" ON "_lessons_v_rels" USING btree ("parent_id");
  CREATE INDEX "_lessons_v_rels_path_idx" ON "_lessons_v_rels" USING btree ("path");
  CREATE INDEX "_lessons_v_rels_users_id_idx" ON "_lessons_v_rels" USING btree ("users_id");
  CREATE INDEX "quizzes_questions_choices_order_idx" ON "quizzes_questions_choices" USING btree ("_order");
  CREATE INDEX "quizzes_questions_choices_parent_id_idx" ON "quizzes_questions_choices" USING btree ("_parent_id");
  CREATE INDEX "quizzes_questions_order_idx" ON "quizzes_questions" USING btree ("_order");
  CREATE INDEX "quizzes_questions_parent_id_idx" ON "quizzes_questions" USING btree ("_parent_id");
  CREATE INDEX "quizzes_questions_image_idx" ON "quizzes_questions" USING btree ("image_id");
  CREATE INDEX "quizzes_slug_idx" ON "quizzes" USING btree ("slug");
  CREATE INDEX "quizzes_course_idx" ON "quizzes" USING btree ("course_id");
  CREATE INDEX "quizzes_updated_at_idx" ON "quizzes" USING btree ("updated_at");
  CREATE INDEX "quizzes_created_at_idx" ON "quizzes" USING btree ("created_at");
  CREATE INDEX "quizzes__status_idx" ON "quizzes" USING btree ("_status");
  CREATE UNIQUE INDEX "course_slug_1_idx" ON "quizzes" USING btree ("course_id","slug");
  CREATE INDEX "quizzes_rels_order_idx" ON "quizzes_rels" USING btree ("order");
  CREATE INDEX "quizzes_rels_parent_idx" ON "quizzes_rels" USING btree ("parent_id");
  CREATE INDEX "quizzes_rels_path_idx" ON "quizzes_rels" USING btree ("path");
  CREATE INDEX "quizzes_rels_users_id_idx" ON "quizzes_rels" USING btree ("users_id");
  CREATE INDEX "_quizzes_v_version_questions_choices_order_idx" ON "_quizzes_v_version_questions_choices" USING btree ("_order");
  CREATE INDEX "_quizzes_v_version_questions_choices_parent_id_idx" ON "_quizzes_v_version_questions_choices" USING btree ("_parent_id");
  CREATE INDEX "_quizzes_v_version_questions_order_idx" ON "_quizzes_v_version_questions" USING btree ("_order");
  CREATE INDEX "_quizzes_v_version_questions_parent_id_idx" ON "_quizzes_v_version_questions" USING btree ("_parent_id");
  CREATE INDEX "_quizzes_v_version_questions_image_idx" ON "_quizzes_v_version_questions" USING btree ("image_id");
  CREATE INDEX "_quizzes_v_parent_idx" ON "_quizzes_v" USING btree ("parent_id");
  CREATE INDEX "_quizzes_v_version_version_slug_idx" ON "_quizzes_v" USING btree ("version_slug");
  CREATE INDEX "_quizzes_v_version_version_course_idx" ON "_quizzes_v" USING btree ("version_course_id");
  CREATE INDEX "_quizzes_v_version_version_updated_at_idx" ON "_quizzes_v" USING btree ("version_updated_at");
  CREATE INDEX "_quizzes_v_version_version_created_at_idx" ON "_quizzes_v" USING btree ("version_created_at");
  CREATE INDEX "_quizzes_v_version_version__status_idx" ON "_quizzes_v" USING btree ("version__status");
  CREATE INDEX "_quizzes_v_created_at_idx" ON "_quizzes_v" USING btree ("created_at");
  CREATE INDEX "_quizzes_v_updated_at_idx" ON "_quizzes_v" USING btree ("updated_at");
  CREATE INDEX "_quizzes_v_published_locale_idx" ON "_quizzes_v" USING btree ("published_locale");
  CREATE INDEX "_quizzes_v_latest_idx" ON "_quizzes_v" USING btree ("latest");
  CREATE INDEX "version_course_version_slug_1_idx" ON "_quizzes_v" USING btree ("version_course_id","version_slug");
  CREATE INDEX "_quizzes_v_rels_order_idx" ON "_quizzes_v_rels" USING btree ("order");
  CREATE INDEX "_quizzes_v_rels_parent_idx" ON "_quizzes_v_rels" USING btree ("parent_id");
  CREATE INDEX "_quizzes_v_rels_path_idx" ON "_quizzes_v_rels" USING btree ("path");
  CREATE INDEX "_quizzes_v_rels_users_id_idx" ON "_quizzes_v_rels" USING btree ("users_id");
  CREATE INDEX "assignments_rubric_order_idx" ON "assignments_rubric" USING btree ("_order");
  CREATE INDEX "assignments_rubric_parent_id_idx" ON "assignments_rubric" USING btree ("_parent_id");
  CREATE INDEX "assignments_slug_idx" ON "assignments" USING btree ("slug");
  CREATE INDEX "assignments_course_idx" ON "assignments" USING btree ("course_id");
  CREATE INDEX "assignments_updated_at_idx" ON "assignments" USING btree ("updated_at");
  CREATE INDEX "assignments_created_at_idx" ON "assignments" USING btree ("created_at");
  CREATE INDEX "assignments__status_idx" ON "assignments" USING btree ("_status");
  CREATE UNIQUE INDEX "course_slug_2_idx" ON "assignments" USING btree ("course_id","slug");
  CREATE INDEX "assignments_rels_order_idx" ON "assignments_rels" USING btree ("order");
  CREATE INDEX "assignments_rels_parent_idx" ON "assignments_rels" USING btree ("parent_id");
  CREATE INDEX "assignments_rels_path_idx" ON "assignments_rels" USING btree ("path");
  CREATE INDEX "assignments_rels_users_id_idx" ON "assignments_rels" USING btree ("users_id");
  CREATE INDEX "_assignments_v_version_rubric_order_idx" ON "_assignments_v_version_rubric" USING btree ("_order");
  CREATE INDEX "_assignments_v_version_rubric_parent_id_idx" ON "_assignments_v_version_rubric" USING btree ("_parent_id");
  CREATE INDEX "_assignments_v_parent_idx" ON "_assignments_v" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_version_version_slug_idx" ON "_assignments_v" USING btree ("version_slug");
  CREATE INDEX "_assignments_v_version_version_course_idx" ON "_assignments_v" USING btree ("version_course_id");
  CREATE INDEX "_assignments_v_version_version_updated_at_idx" ON "_assignments_v" USING btree ("version_updated_at");
  CREATE INDEX "_assignments_v_version_version_created_at_idx" ON "_assignments_v" USING btree ("version_created_at");
  CREATE INDEX "_assignments_v_version_version__status_idx" ON "_assignments_v" USING btree ("version__status");
  CREATE INDEX "_assignments_v_created_at_idx" ON "_assignments_v" USING btree ("created_at");
  CREATE INDEX "_assignments_v_updated_at_idx" ON "_assignments_v" USING btree ("updated_at");
  CREATE INDEX "_assignments_v_published_locale_idx" ON "_assignments_v" USING btree ("published_locale");
  CREATE INDEX "_assignments_v_latest_idx" ON "_assignments_v" USING btree ("latest");
  CREATE INDEX "version_course_version_slug_2_idx" ON "_assignments_v" USING btree ("version_course_id","version_slug");
  CREATE INDEX "_assignments_v_rels_order_idx" ON "_assignments_v_rels" USING btree ("order");
  CREATE INDEX "_assignments_v_rels_parent_idx" ON "_assignments_v_rels" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_rels_path_idx" ON "_assignments_v_rels" USING btree ("path");
  CREATE INDEX "_assignments_v_rels_users_id_idx" ON "_assignments_v_rels" USING btree ("users_id");
  CREATE INDEX "documents_preview_idx" ON "documents" USING btree ("preview_id");
  CREATE INDEX "documents_updated_at_idx" ON "documents" USING btree ("updated_at");
  CREATE INDEX "documents_created_at_idx" ON "documents" USING btree ("created_at");
  CREATE UNIQUE INDEX "documents_filename_idx" ON "documents" USING btree ("filename");
  CREATE INDEX "documents_original_original_filename_idx" ON "documents" USING btree ("original_filename");
  CREATE INDEX "documents_rels_order_idx" ON "documents_rels" USING btree ("order");
  CREATE INDEX "documents_rels_parent_idx" ON "documents_rels" USING btree ("parent_id");
  CREATE INDEX "documents_rels_path_idx" ON "documents_rels" USING btree ("path");
  CREATE INDEX "documents_rels_users_id_idx" ON "documents_rels" USING btree ("users_id");
  CREATE INDEX "_documents_v_parent_idx" ON "_documents_v" USING btree ("parent_id");
  CREATE INDEX "_documents_v_version_version_preview_idx" ON "_documents_v" USING btree ("version_preview_id");
  CREATE INDEX "_documents_v_version_version_updated_at_idx" ON "_documents_v" USING btree ("version_updated_at");
  CREATE INDEX "_documents_v_version_version_created_at_idx" ON "_documents_v" USING btree ("version_created_at");
  CREATE INDEX "_documents_v_version_version_filename_idx" ON "_documents_v" USING btree ("version_filename");
  CREATE INDEX "_documents_v_version_original_version_original_filename_idx" ON "_documents_v" USING btree ("version_original_filename");
  CREATE INDEX "_documents_v_created_at_idx" ON "_documents_v" USING btree ("created_at");
  CREATE INDEX "_documents_v_updated_at_idx" ON "_documents_v" USING btree ("updated_at");
  CREATE INDEX "_documents_v_rels_order_idx" ON "_documents_v_rels" USING btree ("order");
  CREATE INDEX "_documents_v_rels_parent_idx" ON "_documents_v_rels" USING btree ("parent_id");
  CREATE INDEX "_documents_v_rels_path_idx" ON "_documents_v_rels" USING btree ("path");
  CREATE INDEX "_documents_v_rels_users_id_idx" ON "_documents_v_rels" USING btree ("users_id");
  CREATE INDEX "enrollments_course_idx" ON "enrollments" USING btree ("course_id");
  CREATE INDEX "enrollments_learner_idx" ON "enrollments" USING btree ("learner_id");
  CREATE INDEX "enrollments_updated_at_idx" ON "enrollments" USING btree ("updated_at");
  CREATE INDEX "enrollments_created_at_idx" ON "enrollments" USING btree ("created_at");
  CREATE UNIQUE INDEX "course_learner_idx" ON "enrollments" USING btree ("course_id","learner_id");
  CREATE INDEX "enrollments_rels_order_idx" ON "enrollments_rels" USING btree ("order");
  CREATE INDEX "enrollments_rels_parent_idx" ON "enrollments_rels" USING btree ("parent_id");
  CREATE INDEX "enrollments_rels_path_idx" ON "enrollments_rels" USING btree ("path");
  CREATE INDEX "enrollments_rels_lessons_id_idx" ON "enrollments_rels" USING btree ("lessons_id");
  CREATE INDEX "enrollments_rels_quizzes_id_idx" ON "enrollments_rels" USING btree ("quizzes_id");
  CREATE INDEX "enrollments_rels_assignments_id_idx" ON "enrollments_rels" USING btree ("assignments_id");
  CREATE INDEX "enrollments_rels_users_id_idx" ON "enrollments_rels" USING btree ("users_id");
  CREATE INDEX "_enrollments_v_parent_idx" ON "_enrollments_v" USING btree ("parent_id");
  CREATE INDEX "_enrollments_v_version_version_course_idx" ON "_enrollments_v" USING btree ("version_course_id");
  CREATE INDEX "_enrollments_v_version_version_learner_idx" ON "_enrollments_v" USING btree ("version_learner_id");
  CREATE INDEX "_enrollments_v_version_version_updated_at_idx" ON "_enrollments_v" USING btree ("version_updated_at");
  CREATE INDEX "_enrollments_v_version_version_created_at_idx" ON "_enrollments_v" USING btree ("version_created_at");
  CREATE INDEX "_enrollments_v_created_at_idx" ON "_enrollments_v" USING btree ("created_at");
  CREATE INDEX "_enrollments_v_updated_at_idx" ON "_enrollments_v" USING btree ("updated_at");
  CREATE INDEX "version_course_version_learner_idx" ON "_enrollments_v" USING btree ("version_course_id","version_learner_id");
  CREATE INDEX "_enrollments_v_rels_order_idx" ON "_enrollments_v_rels" USING btree ("order");
  CREATE INDEX "_enrollments_v_rels_parent_idx" ON "_enrollments_v_rels" USING btree ("parent_id");
  CREATE INDEX "_enrollments_v_rels_path_idx" ON "_enrollments_v_rels" USING btree ("path");
  CREATE INDEX "_enrollments_v_rels_lessons_id_idx" ON "_enrollments_v_rels" USING btree ("lessons_id");
  CREATE INDEX "_enrollments_v_rels_quizzes_id_idx" ON "_enrollments_v_rels" USING btree ("quizzes_id");
  CREATE INDEX "_enrollments_v_rels_assignments_id_idx" ON "_enrollments_v_rels" USING btree ("assignments_id");
  CREATE INDEX "_enrollments_v_rels_users_id_idx" ON "_enrollments_v_rels" USING btree ("users_id");
  CREATE INDEX "course_team_course_idx" ON "course_team" USING btree ("course_id");
  CREATE INDEX "course_team_member_idx" ON "course_team" USING btree ("member_id");
  CREATE INDEX "course_team_updated_at_idx" ON "course_team" USING btree ("updated_at");
  CREATE INDEX "course_team_created_at_idx" ON "course_team" USING btree ("created_at");
  CREATE UNIQUE INDEX "course_member_idx" ON "course_team" USING btree ("course_id","member_id");
  CREATE INDEX "course_team_rels_order_idx" ON "course_team_rels" USING btree ("order");
  CREATE INDEX "course_team_rels_parent_idx" ON "course_team_rels" USING btree ("parent_id");
  CREATE INDEX "course_team_rels_path_idx" ON "course_team_rels" USING btree ("path");
  CREATE INDEX "course_team_rels_users_id_idx" ON "course_team_rels" USING btree ("users_id");
  CREATE INDEX "_course_team_v_parent_idx" ON "_course_team_v" USING btree ("parent_id");
  CREATE INDEX "_course_team_v_version_version_course_idx" ON "_course_team_v" USING btree ("version_course_id");
  CREATE INDEX "_course_team_v_version_version_member_idx" ON "_course_team_v" USING btree ("version_member_id");
  CREATE INDEX "_course_team_v_version_version_updated_at_idx" ON "_course_team_v" USING btree ("version_updated_at");
  CREATE INDEX "_course_team_v_version_version_created_at_idx" ON "_course_team_v" USING btree ("version_created_at");
  CREATE INDEX "_course_team_v_created_at_idx" ON "_course_team_v" USING btree ("created_at");
  CREATE INDEX "_course_team_v_updated_at_idx" ON "_course_team_v" USING btree ("updated_at");
  CREATE INDEX "version_course_version_member_idx" ON "_course_team_v" USING btree ("version_course_id","version_member_id");
  CREATE INDEX "_course_team_v_rels_order_idx" ON "_course_team_v_rels" USING btree ("order");
  CREATE INDEX "_course_team_v_rels_parent_idx" ON "_course_team_v_rels" USING btree ("parent_id");
  CREATE INDEX "_course_team_v_rels_path_idx" ON "_course_team_v_rels" USING btree ("path");
  CREATE INDEX "_course_team_v_rels_users_id_idx" ON "_course_team_v_rels" USING btree ("users_id");
  CREATE INDEX "submissions_attempts_review_scores_order_idx" ON "submissions_attempts_review_scores" USING btree ("_order");
  CREATE INDEX "submissions_attempts_review_scores_parent_id_idx" ON "submissions_attempts_review_scores" USING btree ("_parent_id");
  CREATE INDEX "submissions_attempts_order_idx" ON "submissions_attempts" USING btree ("_order");
  CREATE INDEX "submissions_attempts_parent_id_idx" ON "submissions_attempts" USING btree ("_parent_id");
  CREATE INDEX "submissions_attempts_file_idx" ON "submissions_attempts" USING btree ("file_id");
  CREATE INDEX "submissions_attempts_review_review_reviewer_idx" ON "submissions_attempts" USING btree ("review_reviewer_id");
  CREATE INDEX "submissions_assignment_idx" ON "submissions" USING btree ("assignment_id");
  CREATE INDEX "submissions_learner_idx" ON "submissions" USING btree ("learner_id");
  CREATE INDEX "submissions_draft_draft_file_idx" ON "submissions" USING btree ("draft_file_id");
  CREATE INDEX "submissions_extension_extension_granted_by_idx" ON "submissions" USING btree ("extension_granted_by_id");
  CREATE INDEX "submissions_updated_at_idx" ON "submissions" USING btree ("updated_at");
  CREATE INDEX "submissions_created_at_idx" ON "submissions" USING btree ("created_at");
  CREATE UNIQUE INDEX "assignment_learner_idx" ON "submissions" USING btree ("assignment_id","learner_id");
  CREATE INDEX "submissions_rels_order_idx" ON "submissions_rels" USING btree ("order");
  CREATE INDEX "submissions_rels_parent_idx" ON "submissions_rels" USING btree ("parent_id");
  CREATE INDEX "submissions_rels_path_idx" ON "submissions_rels" USING btree ("path");
  CREATE INDEX "submissions_rels_users_id_idx" ON "submissions_rels" USING btree ("users_id");
  CREATE INDEX "_submissions_v_version_attempts_review_scores_order_idx" ON "_submissions_v_version_attempts_review_scores" USING btree ("_order");
  CREATE INDEX "_submissions_v_version_attempts_review_scores_parent_id_idx" ON "_submissions_v_version_attempts_review_scores" USING btree ("_parent_id");
  CREATE INDEX "_submissions_v_version_attempts_order_idx" ON "_submissions_v_version_attempts" USING btree ("_order");
  CREATE INDEX "_submissions_v_version_attempts_parent_id_idx" ON "_submissions_v_version_attempts" USING btree ("_parent_id");
  CREATE INDEX "_submissions_v_version_attempts_file_idx" ON "_submissions_v_version_attempts" USING btree ("file_id");
  CREATE INDEX "_submissions_v_version_attempts_review_review_reviewer_idx" ON "_submissions_v_version_attempts" USING btree ("review_reviewer_id");
  CREATE INDEX "_submissions_v_parent_idx" ON "_submissions_v" USING btree ("parent_id");
  CREATE INDEX "_submissions_v_version_version_assignment_idx" ON "_submissions_v" USING btree ("version_assignment_id");
  CREATE INDEX "_submissions_v_version_version_learner_idx" ON "_submissions_v" USING btree ("version_learner_id");
  CREATE INDEX "_submissions_v_version_draft_version_draft_file_idx" ON "_submissions_v" USING btree ("version_draft_file_id");
  CREATE INDEX "_submissions_v_version_extension_version_extension_grant_idx" ON "_submissions_v" USING btree ("version_extension_granted_by_id");
  CREATE INDEX "_submissions_v_version_version_updated_at_idx" ON "_submissions_v" USING btree ("version_updated_at");
  CREATE INDEX "_submissions_v_version_version_created_at_idx" ON "_submissions_v" USING btree ("version_created_at");
  CREATE INDEX "_submissions_v_created_at_idx" ON "_submissions_v" USING btree ("created_at");
  CREATE INDEX "_submissions_v_updated_at_idx" ON "_submissions_v" USING btree ("updated_at");
  CREATE INDEX "version_assignment_version_learner_idx" ON "_submissions_v" USING btree ("version_assignment_id","version_learner_id");
  CREATE INDEX "_submissions_v_rels_order_idx" ON "_submissions_v_rels" USING btree ("order");
  CREATE INDEX "_submissions_v_rels_parent_idx" ON "_submissions_v_rels" USING btree ("parent_id");
  CREATE INDEX "_submissions_v_rels_path_idx" ON "_submissions_v_rels" USING btree ("path");
  CREATE INDEX "_submissions_v_rels_users_id_idx" ON "_submissions_v_rels" USING btree ("users_id");
  CREATE INDEX "submission_files_owner_idx" ON "submission_files" USING btree ("owner_id");
  CREATE INDEX "submission_files_updated_at_idx" ON "submission_files" USING btree ("updated_at");
  CREATE INDEX "submission_files_created_at_idx" ON "submission_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "submission_files_filename_idx" ON "submission_files" USING btree ("filename");
  CREATE INDEX "submission_files_original_original_filename_idx" ON "submission_files" USING btree ("original_filename");
  CREATE INDEX "submission_files_rels_order_idx" ON "submission_files_rels" USING btree ("order");
  CREATE INDEX "submission_files_rels_parent_idx" ON "submission_files_rels" USING btree ("parent_id");
  CREATE INDEX "submission_files_rels_path_idx" ON "submission_files_rels" USING btree ("path");
  CREATE INDEX "submission_files_rels_users_id_idx" ON "submission_files_rels" USING btree ("users_id");
  CREATE INDEX "_submission_files_v_parent_idx" ON "_submission_files_v" USING btree ("parent_id");
  CREATE INDEX "_submission_files_v_version_version_owner_idx" ON "_submission_files_v" USING btree ("version_owner_id");
  CREATE INDEX "_submission_files_v_version_version_updated_at_idx" ON "_submission_files_v" USING btree ("version_updated_at");
  CREATE INDEX "_submission_files_v_version_version_created_at_idx" ON "_submission_files_v" USING btree ("version_created_at");
  CREATE INDEX "_submission_files_v_version_version_filename_idx" ON "_submission_files_v" USING btree ("version_filename");
  CREATE INDEX "_submission_files_v_version_original_version_original_fi_idx" ON "_submission_files_v" USING btree ("version_original_filename");
  CREATE INDEX "_submission_files_v_created_at_idx" ON "_submission_files_v" USING btree ("created_at");
  CREATE INDEX "_submission_files_v_updated_at_idx" ON "_submission_files_v" USING btree ("updated_at");
  CREATE INDEX "_submission_files_v_rels_order_idx" ON "_submission_files_v_rels" USING btree ("order");
  CREATE INDEX "_submission_files_v_rels_parent_idx" ON "_submission_files_v_rels" USING btree ("parent_id");
  CREATE INDEX "_submission_files_v_rels_path_idx" ON "_submission_files_v_rels" USING btree ("path");
  CREATE INDEX "_submission_files_v_rels_users_id_idx" ON "_submission_files_v_rels" USING btree ("users_id");
  CREATE INDEX "quiz_attempts_quiz_idx" ON "quiz_attempts" USING btree ("quiz_id");
  CREATE INDEX "quiz_attempts_learner_idx" ON "quiz_attempts" USING btree ("learner_id");
  CREATE INDEX "quiz_attempts_updated_at_idx" ON "quiz_attempts" USING btree ("updated_at");
  CREATE INDEX "quiz_attempts_created_at_idx" ON "quiz_attempts" USING btree ("created_at");
  CREATE UNIQUE INDEX "quiz_learner_number_idx" ON "quiz_attempts" USING btree ("quiz_id","learner_id","number");
  CREATE INDEX "quiz_attempts_rels_order_idx" ON "quiz_attempts_rels" USING btree ("order");
  CREATE INDEX "quiz_attempts_rels_parent_idx" ON "quiz_attempts_rels" USING btree ("parent_id");
  CREATE INDEX "quiz_attempts_rels_path_idx" ON "quiz_attempts_rels" USING btree ("path");
  CREATE INDEX "quiz_attempts_rels_users_id_idx" ON "quiz_attempts_rels" USING btree ("users_id");
  CREATE INDEX "_quiz_attempts_v_parent_idx" ON "_quiz_attempts_v" USING btree ("parent_id");
  CREATE INDEX "_quiz_attempts_v_version_version_quiz_idx" ON "_quiz_attempts_v" USING btree ("version_quiz_id");
  CREATE INDEX "_quiz_attempts_v_version_version_learner_idx" ON "_quiz_attempts_v" USING btree ("version_learner_id");
  CREATE INDEX "_quiz_attempts_v_version_version_updated_at_idx" ON "_quiz_attempts_v" USING btree ("version_updated_at");
  CREATE INDEX "_quiz_attempts_v_version_version_created_at_idx" ON "_quiz_attempts_v" USING btree ("version_created_at");
  CREATE INDEX "_quiz_attempts_v_created_at_idx" ON "_quiz_attempts_v" USING btree ("created_at");
  CREATE INDEX "_quiz_attempts_v_updated_at_idx" ON "_quiz_attempts_v" USING btree ("updated_at");
  CREATE INDEX "version_quiz_version_learner_version_number_idx" ON "_quiz_attempts_v" USING btree ("version_quiz_id","version_learner_id","version_number");
  CREATE INDEX "_quiz_attempts_v_rels_order_idx" ON "_quiz_attempts_v_rels" USING btree ("order");
  CREATE INDEX "_quiz_attempts_v_rels_parent_idx" ON "_quiz_attempts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_quiz_attempts_v_rels_path_idx" ON "_quiz_attempts_v_rels" USING btree ("path");
  CREATE INDEX "_quiz_attempts_v_rels_users_id_idx" ON "_quiz_attempts_v_rels" USING btree ("users_id");
  CREATE INDEX "announcements_course_idx" ON "announcements" USING btree ("course_id");
  CREATE INDEX "announcements_linked_assignment_idx" ON "announcements" USING btree ("linked_assignment_id");
  CREATE INDEX "announcements_updated_at_idx" ON "announcements" USING btree ("updated_at");
  CREATE INDEX "announcements_created_at_idx" ON "announcements" USING btree ("created_at");
  CREATE INDEX "announcements__status_idx" ON "announcements" USING btree ("_status");
  CREATE INDEX "announcements_rels_order_idx" ON "announcements_rels" USING btree ("order");
  CREATE INDEX "announcements_rels_parent_idx" ON "announcements_rels" USING btree ("parent_id");
  CREATE INDEX "announcements_rels_path_idx" ON "announcements_rels" USING btree ("path");
  CREATE INDEX "announcements_rels_users_id_idx" ON "announcements_rels" USING btree ("users_id");
  CREATE INDEX "_announcements_v_parent_idx" ON "_announcements_v" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_version_version_course_idx" ON "_announcements_v" USING btree ("version_course_id");
  CREATE INDEX "_announcements_v_version_version_linked_assignment_idx" ON "_announcements_v" USING btree ("version_linked_assignment_id");
  CREATE INDEX "_announcements_v_version_version_updated_at_idx" ON "_announcements_v" USING btree ("version_updated_at");
  CREATE INDEX "_announcements_v_version_version_created_at_idx" ON "_announcements_v" USING btree ("version_created_at");
  CREATE INDEX "_announcements_v_version_version__status_idx" ON "_announcements_v" USING btree ("version__status");
  CREATE INDEX "_announcements_v_created_at_idx" ON "_announcements_v" USING btree ("created_at");
  CREATE INDEX "_announcements_v_updated_at_idx" ON "_announcements_v" USING btree ("updated_at");
  CREATE INDEX "_announcements_v_published_locale_idx" ON "_announcements_v" USING btree ("published_locale");
  CREATE INDEX "_announcements_v_latest_idx" ON "_announcements_v" USING btree ("latest");
  CREATE INDEX "_announcements_v_rels_order_idx" ON "_announcements_v_rels" USING btree ("order");
  CREATE INDEX "_announcements_v_rels_parent_idx" ON "_announcements_v_rels" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_rels_path_idx" ON "_announcements_v_rels" USING btree ("path");
  CREATE INDEX "_announcements_v_rels_users_id_idx" ON "_announcements_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_courses_fk" FOREIGN KEY ("courses_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lessons_fk" FOREIGN KEY ("lessons_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quizzes_fk" FOREIGN KEY ("quizzes_id") REFERENCES "public"."quizzes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_documents_fk" FOREIGN KEY ("documents_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enrollments_fk" FOREIGN KEY ("enrollments_id") REFERENCES "public"."enrollments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_course_team_fk" FOREIGN KEY ("course_team_id") REFERENCES "public"."course_team"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submissions_fk" FOREIGN KEY ("submissions_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submission_files_fk" FOREIGN KEY ("submission_files_id") REFERENCES "public"."submission_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_quiz_attempts_fk" FOREIGN KEY ("quiz_attempts_id") REFERENCES "public"."quiz_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_announcements_fk" FOREIGN KEY ("announcements_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_courses_id_idx" ON "payload_locked_documents_rels" USING btree ("courses_id");
  CREATE INDEX "payload_locked_documents_rels_lessons_id_idx" ON "payload_locked_documents_rels" USING btree ("lessons_id");
  CREATE INDEX "payload_locked_documents_rels_quizzes_id_idx" ON "payload_locked_documents_rels" USING btree ("quizzes_id");
  CREATE INDEX "payload_locked_documents_rels_assignments_id_idx" ON "payload_locked_documents_rels" USING btree ("assignments_id");
  CREATE INDEX "payload_locked_documents_rels_documents_id_idx" ON "payload_locked_documents_rels" USING btree ("documents_id");
  CREATE INDEX "payload_locked_documents_rels_enrollments_id_idx" ON "payload_locked_documents_rels" USING btree ("enrollments_id");
  CREATE INDEX "payload_locked_documents_rels_course_team_id_idx" ON "payload_locked_documents_rels" USING btree ("course_team_id");
  CREATE INDEX "payload_locked_documents_rels_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("submissions_id");
  CREATE INDEX "payload_locked_documents_rels_submission_files_id_idx" ON "payload_locked_documents_rels" USING btree ("submission_files_id");
  CREATE INDEX "payload_locked_documents_rels_quiz_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("quiz_attempts_id");
  CREATE INDEX "payload_locked_documents_rels_announcements_id_idx" ON "payload_locked_documents_rels" USING btree ("announcements_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "courses_outcomes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "courses_modules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "courses" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "courses_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_courses_v_version_outcomes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_courses_v_version_modules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_courses_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_courses_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_video" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_blocks_file" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_transcript" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lessons_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v_blocks_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v_blocks_video" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v_blocks_file" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v_version_transcript" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_lessons_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quizzes_questions_choices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quizzes_questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quizzes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quizzes_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quizzes_v_version_questions_choices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quizzes_v_version_questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quizzes_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quizzes_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "assignments_rubric" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "assignments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "assignments_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_assignments_v_version_rubric" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_assignments_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_assignments_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "documents" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "documents_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_documents_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_documents_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "enrollments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "enrollments_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_enrollments_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_enrollments_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "course_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "course_team_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_course_team_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_course_team_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submissions_attempts_review_scores" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submissions_attempts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submissions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submissions_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submissions_v_version_attempts_review_scores" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submissions_v_version_attempts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submissions_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submissions_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submission_files" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "submission_files_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submission_files_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_submission_files_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz_attempts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "quiz_attempts_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quiz_attempts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_quiz_attempts_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "announcements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "announcements_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_announcements_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_announcements_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "courses_outcomes" CASCADE;
  DROP TABLE "courses_modules" CASCADE;
  DROP TABLE "courses" CASCADE;
  DROP TABLE "courses_rels" CASCADE;
  DROP TABLE "_courses_v_version_outcomes" CASCADE;
  DROP TABLE "_courses_v_version_modules" CASCADE;
  DROP TABLE "_courses_v" CASCADE;
  DROP TABLE "_courses_v_rels" CASCADE;
  DROP TABLE "lessons_blocks_text" CASCADE;
  DROP TABLE "lessons_blocks_video" CASCADE;
  DROP TABLE "lessons_blocks_file" CASCADE;
  DROP TABLE "lessons_transcript" CASCADE;
  DROP TABLE "lessons" CASCADE;
  DROP TABLE "lessons_rels" CASCADE;
  DROP TABLE "_lessons_v_blocks_text" CASCADE;
  DROP TABLE "_lessons_v_blocks_video" CASCADE;
  DROP TABLE "_lessons_v_blocks_file" CASCADE;
  DROP TABLE "_lessons_v_version_transcript" CASCADE;
  DROP TABLE "_lessons_v" CASCADE;
  DROP TABLE "_lessons_v_rels" CASCADE;
  DROP TABLE "quizzes_questions_choices" CASCADE;
  DROP TABLE "quizzes_questions" CASCADE;
  DROP TABLE "quizzes" CASCADE;
  DROP TABLE "quizzes_rels" CASCADE;
  DROP TABLE "_quizzes_v_version_questions_choices" CASCADE;
  DROP TABLE "_quizzes_v_version_questions" CASCADE;
  DROP TABLE "_quizzes_v" CASCADE;
  DROP TABLE "_quizzes_v_rels" CASCADE;
  DROP TABLE "assignments_rubric" CASCADE;
  DROP TABLE "assignments" CASCADE;
  DROP TABLE "assignments_rels" CASCADE;
  DROP TABLE "_assignments_v_version_rubric" CASCADE;
  DROP TABLE "_assignments_v" CASCADE;
  DROP TABLE "_assignments_v_rels" CASCADE;
  DROP TABLE "documents" CASCADE;
  DROP TABLE "documents_rels" CASCADE;
  DROP TABLE "_documents_v" CASCADE;
  DROP TABLE "_documents_v_rels" CASCADE;
  DROP TABLE "enrollments" CASCADE;
  DROP TABLE "enrollments_rels" CASCADE;
  DROP TABLE "_enrollments_v" CASCADE;
  DROP TABLE "_enrollments_v_rels" CASCADE;
  DROP TABLE "course_team" CASCADE;
  DROP TABLE "course_team_rels" CASCADE;
  DROP TABLE "_course_team_v" CASCADE;
  DROP TABLE "_course_team_v_rels" CASCADE;
  DROP TABLE "submissions_attempts_review_scores" CASCADE;
  DROP TABLE "submissions_attempts" CASCADE;
  DROP TABLE "submissions" CASCADE;
  DROP TABLE "submissions_rels" CASCADE;
  DROP TABLE "_submissions_v_version_attempts_review_scores" CASCADE;
  DROP TABLE "_submissions_v_version_attempts" CASCADE;
  DROP TABLE "_submissions_v" CASCADE;
  DROP TABLE "_submissions_v_rels" CASCADE;
  DROP TABLE "submission_files" CASCADE;
  DROP TABLE "submission_files_rels" CASCADE;
  DROP TABLE "_submission_files_v" CASCADE;
  DROP TABLE "_submission_files_v_rels" CASCADE;
  DROP TABLE "quiz_attempts" CASCADE;
  DROP TABLE "quiz_attempts_rels" CASCADE;
  DROP TABLE "_quiz_attempts_v" CASCADE;
  DROP TABLE "_quiz_attempts_v_rels" CASCADE;
  DROP TABLE "announcements" CASCADE;
  DROP TABLE "announcements_rels" CASCADE;
  DROP TABLE "_announcements_v" CASCADE;
  DROP TABLE "_announcements_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_courses_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lessons_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_quizzes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_assignments_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_documents_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_enrollments_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_course_team_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_submissions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_submission_files_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_quiz_attempts_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_announcements_fk";
  
  DROP INDEX "payload_locked_documents_rels_courses_id_idx";
  DROP INDEX "payload_locked_documents_rels_lessons_id_idx";
  DROP INDEX "payload_locked_documents_rels_quizzes_id_idx";
  DROP INDEX "payload_locked_documents_rels_assignments_id_idx";
  DROP INDEX "payload_locked_documents_rels_documents_id_idx";
  DROP INDEX "payload_locked_documents_rels_enrollments_id_idx";
  DROP INDEX "payload_locked_documents_rels_course_team_id_idx";
  DROP INDEX "payload_locked_documents_rels_submissions_id_idx";
  DROP INDEX "payload_locked_documents_rels_submission_files_id_idx";
  DROP INDEX "payload_locked_documents_rels_quiz_attempts_id_idx";
  DROP INDEX "payload_locked_documents_rels_announcements_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "courses_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lessons_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "quizzes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "assignments_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "documents_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "enrollments_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "course_team_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "submissions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "submission_files_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "quiz_attempts_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "announcements_id";
  DROP TYPE "public"."enum_courses_status";
  DROP TYPE "public"."enum__courses_v_version_status";
  DROP TYPE "public"."enum__courses_v_published_locale";
  DROP TYPE "public"."enum_lessons_format";
  DROP TYPE "public"."enum_lessons_release_rule";
  DROP TYPE "public"."enum_lessons_completion";
  DROP TYPE "public"."enum_lessons_status";
  DROP TYPE "public"."enum__lessons_v_version_format";
  DROP TYPE "public"."enum__lessons_v_version_release_rule";
  DROP TYPE "public"."enum__lessons_v_version_completion";
  DROP TYPE "public"."enum__lessons_v_version_status";
  DROP TYPE "public"."enum__lessons_v_published_locale";
  DROP TYPE "public"."enum_quizzes_status";
  DROP TYPE "public"."enum__quizzes_v_version_status";
  DROP TYPE "public"."enum__quizzes_v_published_locale";
  DROP TYPE "public"."enum_assignments_revisions";
  DROP TYPE "public"."enum_assignments_status";
  DROP TYPE "public"."enum__assignments_v_version_revisions";
  DROP TYPE "public"."enum__assignments_v_version_status";
  DROP TYPE "public"."enum__assignments_v_published_locale";
  DROP TYPE "public"."enum_enrollments_status";
  DROP TYPE "public"."enum__enrollments_v_version_status";
  DROP TYPE "public"."enum_course_team_role";
  DROP TYPE "public"."enum__course_team_v_version_role";
  DROP TYPE "public"."enum_submissions_attempts_review_outcome";
  DROP TYPE "public"."enum_submissions_status";
  DROP TYPE "public"."enum__submissions_v_version_attempts_review_outcome";
  DROP TYPE "public"."enum__submissions_v_version_status";
  DROP TYPE "public"."enum_announcements_audience";
  DROP TYPE "public"."enum_announcements_status";
  DROP TYPE "public"."enum__announcements_v_version_audience";
  DROP TYPE "public"."enum__announcements_v_version_status";
  DROP TYPE "public"."enum__announcements_v_published_locale";`)
}

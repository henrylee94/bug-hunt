import { type MigrationInterface, type QueryRunner } from 'typeorm';

export class InitialSchema1722595200000 implements MigrationInterface {
  name = 'InitialSchema1722595200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ─── users ─────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" VARCHAR(255) NOT NULL UNIQUE,
        "password_hash" VARCHAR(255) NOT NULL,
        "email_verified" BOOLEAN NOT NULL DEFAULT false,
        "role" VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
        "display_name" VARCHAR(50) NOT NULL,
        "bio" TEXT,
        "avatar_url" VARCHAR(512),
        "is_public" BOOLEAN NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ─── sessions ──────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "sessions" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL,
        "refresh_token_hash" VARCHAR(255) NOT NULL,
        "family_id" UUID NOT NULL,
        "device_label" VARCHAR(255) NOT NULL DEFAULT '',
        "user_agent_summary" VARCHAR(255) NOT NULL DEFAULT '',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "last_used_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "expires_at" TIMESTAMPTZ NOT NULL,
        "revoked_at" TIMESTAMPTZ,
        "revoked_reason" VARCHAR(50)
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_sessions_user_id" ON "sessions" ("user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_sessions_family_id" ON "sessions" ("family_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_sessions_refresh_token_hash" ON "sessions" ("refresh_token_hash")`);
    await queryRunner.query(`ALTER TABLE "sessions" ADD CONSTRAINT "FK_sessions_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE`);

    // ─── categories ────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "categories" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(100) NOT NULL UNIQUE,
        "slug" VARCHAR(100) NOT NULL UNIQUE,
        "description" TEXT,
        "display_order" INT NOT NULL DEFAULT 0,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ─── tags ──────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "tags" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(50) NOT NULL UNIQUE,
        "slug" VARCHAR(50) NOT NULL UNIQUE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ─── challenges ────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "challenges" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "slug" VARCHAR(200) NOT NULL UNIQUE,
        "title" VARCHAR(300) NOT NULL,
        "summary" TEXT NOT NULL DEFAULT '',
        "difficulty" VARCHAR(50) NOT NULL DEFAULT 'EASY',
        "state" VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
        "author_id" UUID NOT NULL,
        "reviewer_id" UUID,
        "current_revision_id" UUID,
        "category_id" UUID,
        "published_at" TIMESTAMPTZ,
        "scheduled_for" TIMESTAMPTZ,
        "archived_at" TIMESTAMPTZ,
        "revision_number" INT NOT NULL DEFAULT 1,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_challenges_slug" ON "challenges" ("slug")`);
    await queryRunner.query(`CREATE INDEX "IDX_challenges_state" ON "challenges" ("state")`);
    await queryRunner.query(`CREATE INDEX "IDX_challenges_scheduled_for" ON "challenges" ("scheduled_for")`);
    await queryRunner.query(`CREATE INDEX "IDX_challenges_published_at" ON "challenges" ("published_at")`);
    await queryRunner.query(`ALTER TABLE "challenges" ADD CONSTRAINT "FK_challenges_author" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "challenges" ADD CONSTRAINT "FK_challenges_reviewer" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "challenges" ADD CONSTRAINT "FK_challenges_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL`);

    // ─── challenge_revisions ───────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "challenge_revisions" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "challenge_id" UUID NOT NULL,
        "revision_number" INT NOT NULL,
        "problem_statement" TEXT NOT NULL,
        "explanation" VARCHAR(50) NOT NULL,
        "difficulty" VARCHAR(50) NOT NULL,
        "category_id" UUID,
        "metadata" JSONB,
        "author_id" UUID NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_challenge_revisions_challenge_id" ON "challenge_revisions" ("challenge_id")`);
    await queryRunner.query(`ALTER TABLE "challenge_revisions" ADD CONSTRAINT "FK_revisions_challenge" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE`);
    await queryRunner.query(`ALTER TABLE "challenge_revisions" ADD CONSTRAINT "FK_revisions_author" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "challenge_revisions" ADD CONSTRAINT "FK_revisions_category" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "challenges" ADD CONSTRAINT "FK_challenges_current_revision" FOREIGN KEY ("current_revision_id") REFERENCES "challenge_revisions"("id") ON DELETE SET NULL`);

    // ─── challenge_options ─────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "challenge_options" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "revision_id" UUID NOT NULL,
        "display_order" INT NOT NULL,
        "label" VARCHAR(10) NOT NULL,
        "code" TEXT NOT NULL,
        "explanation" TEXT NOT NULL,
        "is_correct" BOOLEAN NOT NULL DEFAULT false
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_challenge_options_revision_id" ON "challenge_options" ("revision_id")`);
    await queryRunner.query(`ALTER TABLE "challenge_options" ADD CONSTRAINT "FK_options_revision" FOREIGN KEY ("revision_id") REFERENCES "challenge_revisions"("id") ON DELETE CASCADE`);

    // ─── challenge_corrected_codes ─────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "challenge_corrected_codes" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "revision_id" UUID NOT NULL UNIQUE,
        "corrected_code" TEXT NOT NULL,
        "takeaway" TEXT NOT NULL DEFAULT ''
      )
    `);
    await queryRunner.query(`ALTER TABLE "challenge_corrected_codes" ADD CONSTRAINT "FK_corrected_codes_revision" FOREIGN KEY ("revision_id") REFERENCES "challenge_revisions"("id") ON DELETE CASCADE`);

    // ─── challenge_tags ────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "challenge_tags" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "challenge_id" UUID NOT NULL,
        "tag_id" UUID NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE("challenge_id", "tag_id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_challenge_tags_challenge_id" ON "challenge_tags" ("challenge_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_challenge_tags_tag_id" ON "challenge_tags" ("tag_id")`);
    await queryRunner.query(`ALTER TABLE "challenge_tags" ADD CONSTRAINT "FK_ct_challenge" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE`);
    await queryRunner.query(`ALTER TABLE "challenge_tags" ADD CONSTRAINT "FK_ct_tag" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE`);

    // ─── attempts ──────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "attempts" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID,
        "challenge_id" UUID NOT NULL,
        "selected_option_id" UUID NOT NULL,
        "is_correct" BOOLEAN NOT NULL DEFAULT false,
        "score" INT NOT NULL DEFAULT 0,
        "is_guest" BOOLEAN NOT NULL DEFAULT false,
        "guest_session_id" VARCHAR(255),
        "time_taken" INT NOT NULL DEFAULT 0,
        "scoring_breakdown" JSONB,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_attempts_user_challenge" ON "attempts" ("user_id", "challenge_id") WHERE "user_id" IS NOT NULL`);
    await queryRunner.query(`CREATE INDEX "IDX_attempts_challenge_created" ON "attempts" ("challenge_id", "created_at")`);
    await queryRunner.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_attempts_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL`);
    await queryRunner.query(`ALTER TABLE "attempts" ADD CONSTRAINT "FK_attempts_challenge" FOREIGN KEY ("challenge_id") REFERENCES "challenges"("id") ON DELETE CASCADE`);

    // ─── streaks ───────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "streaks" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL UNIQUE,
        "current_streak" INT NOT NULL DEFAULT 0,
        "longest_streak" INT NOT NULL DEFAULT 0,
        "last_attempt_date" DATE,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`ALTER TABLE "streaks" ADD CONSTRAINT "FK_streaks_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE`);

    // ─── leaderboard_entries ───────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "leaderboard_entries" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL,
        "period" VARCHAR(50) NOT NULL,
        "total_score" INT NOT NULL DEFAULT 0,
        "challenges_completed" INT NOT NULL DEFAULT 0,
        "correct_answers" INT NOT NULL DEFAULT 0,
        "rank" INT NOT NULL DEFAULT 0,
        "display_name" VARCHAR(50) NOT NULL,
        "avatar_url" VARCHAR(512),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE("user_id", "period")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_leaderboard_period_score" ON "leaderboard_entries" ("period", "total_score")`);
    await queryRunner.query(`ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "FK_leaderboard_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE`);

    // ─── notifications ─────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL,
        "type" VARCHAR(100) NOT NULL,
        "title" VARCHAR(300) NOT NULL,
        "body" TEXT NOT NULL,
        "read" BOOLEAN NOT NULL DEFAULT false,
        "read_at" TIMESTAMPTZ,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_notifications_user_read" ON "notifications" ("user_id", "read")`);
    await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_notifications_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE`);

    // ─── audit_logs ────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "actor_id" UUID,
        "action" VARCHAR(100) NOT NULL,
        "entity_type" VARCHAR(100) NOT NULL,
        "entity_id" UUID,
        "before" JSONB,
        "after" JSONB,
        "ip_address" VARCHAR(45),
        "user_agent" TEXT,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_audit_entity" ON "audit_logs" ("entity_type", "entity_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_actor_created" ON "audit_logs" ("actor_id", "created_at")`);
    await queryRunner.query(`ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_audit_actor" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL`);

    // ─── badges ────────────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "badges" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(50) NOT NULL UNIQUE,
        "display_name" VARCHAR(100) NOT NULL,
        "description" TEXT NOT NULL,
        "icon_url" VARCHAR(512),
        "criteria" TEXT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // ─── user_badges ───────────────────────────────────────────
    await queryRunner.query(`
      CREATE TABLE "user_badges" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL,
        "badge_id" UUID NOT NULL,
        "awarded_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE("user_id", "badge_id")
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_user_badges_user_id" ON "user_badges" ("user_id")`);
    await queryRunner.query(`ALTER TABLE "user_badges" ADD CONSTRAINT "FK_ub_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE`);
    await queryRunner.query(`ALTER TABLE "user_badges" ADD CONSTRAINT "FK_ub_badge" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "user_badges"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "badges"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "leaderboard_entries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "streaks"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "attempts"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "challenge_tags"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "challenge_corrected_codes"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "challenge_options"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "challenge_revisions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "challenges"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "tags"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "categories"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}

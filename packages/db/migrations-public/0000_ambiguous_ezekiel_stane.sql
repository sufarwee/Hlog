CREATE TABLE `bundle_meta` (
	`version` integer PRIMARY KEY NOT NULL,
	`built_at` integer NOT NULL,
	`counts` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text NOT NULL,
	`name_th` text NOT NULL,
	`sort` integer NOT NULL,
	`default_grade` text,
	`compiler_title_th` text,
	`compiler_title_en` text,
	`compiler_th` text,
	`compiler_en` text,
	`compiler_ar` text
);
--> statement-breakpoint
CREATE TABLE `explanations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hadith_id` integer NOT NULL,
	`lang` text NOT NULL,
	`text` text NOT NULL,
	`hints` text,
	`scholar` text NOT NULL,
	`work` text NOT NULL,
	`ref_page` text NOT NULL,
	`source_type` text NOT NULL,
	`source_id` text NOT NULL,
	`status` text NOT NULL,
	`bundle_version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `explanations_hadith_lang_idx` ON `explanations` (`hadith_id`,`lang`);--> statement-breakpoint
CREATE TABLE `graders` (
	`id` text PRIMARY KEY NOT NULL,
	`title_th` text,
	`title_en` text,
	`name_th` text NOT NULL,
	`name_en` text NOT NULL,
	`name_ar` text
);
--> statement-breakpoint
CREATE TABLE `hadith_grades` (
	`hadith_id` integer NOT NULL,
	`grader` text NOT NULL,
	`grade` text NOT NULL,
	`grade_norm` text NOT NULL,
	`source_id` text NOT NULL,
	PRIMARY KEY(`hadith_id`, `grader`),
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `hadith_links` (
	`hadith_id` integer NOT NULL,
	`source_ref` text NOT NULL,
	`matched_hadith_id` integer,
	`score` real NOT NULL,
	`method` text NOT NULL,
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `links_src_idx` ON `hadith_links` (`source_ref`);--> statement-breakpoint
CREATE TABLE `hadith_topics` (
	`hadith_id` integer NOT NULL,
	`topic_id` integer NOT NULL,
	`weight` real DEFAULT 1 NOT NULL,
	PRIMARY KEY(`hadith_id`, `topic_id`),
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `ht_topic_idx` ON `hadith_topics` (`topic_id`);--> statement-breakpoint
CREATE TABLE `hadith_vocab` (
	`hadith_id` integer NOT NULL,
	`vocab_id` integer NOT NULL,
	`pos_ar` integer,
	`pos_en` integer,
	PRIMARY KEY(`hadith_id`, `vocab_id`),
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vocab_id`) REFERENCES `vocab`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `hadiths` (
	`id` integer PRIMARY KEY NOT NULL,
	`collection` text NOT NULL,
	`hadith_no` text,
	`alt_no` text,
	`book_no` integer,
	`in_book_no` text,
	`ref_label` text NOT NULL,
	`text_ar` text NOT NULL,
	`text_ar_plain` text NOT NULL,
	`matn_ar` text,
	`grade` text,
	`source_id` text NOT NULL,
	`word_count` integer DEFAULT 0 NOT NULL,
	`is_short` integer DEFAULT false NOT NULL,
	`bundle_version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`collection`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hadiths_coll_no_uq` ON `hadiths` (`collection`,`hadith_no`);--> statement-breakpoint
CREATE INDEX `hadiths_short_idx` ON `hadiths` (`is_short`,`grade`);--> statement-breakpoint
CREATE TABLE `mood_picks` (
	`mood_id` integer NOT NULL,
	`intent` text NOT NULL,
	`intent_no` integer NOT NULL,
	`intent_label_th` text NOT NULL,
	`hadith_id` integer NOT NULL,
	`rank` integer NOT NULL,
	`score` real NOT NULL,
	`source` text NOT NULL,
	PRIMARY KEY(`mood_id`, `intent`, `hadith_id`),
	FOREIGN KEY (`mood_id`) REFERENCES `moods`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `mood_picks_rank_idx` ON `mood_picks` (`mood_id`,`intent`,`rank`);--> statement-breakpoint
CREATE TABLE `mood_topics` (
	`mood_id` integer NOT NULL,
	`topic_id` integer NOT NULL,
	`weight` real DEFAULT 1 NOT NULL,
	PRIMARY KEY(`mood_id`, `topic_id`),
	FOREIGN KEY (`mood_id`) REFERENCES `moods`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `moods` (
	`id` integer PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`emoji` text NOT NULL,
	`name_en` text NOT NULL,
	`name_th` text NOT NULL,
	`comfort_th` text,
	`comfort_en` text,
	`sort` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `moods_slug_unique` ON `moods` (`slug`);--> statement-breakpoint
CREATE TABLE `puzzles` (
	`id` integer PRIMARY KEY NOT NULL,
	`image_key` text NOT NULL,
	`grid` integer DEFAULT 3 NOT NULL,
	`title_en` text NOT NULL,
	`title_th` text NOT NULL,
	`hadith_id` integer,
	`topic_id` integer,
	`age_group` text DEFAULT 'kids' NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `sources` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`license` text NOT NULL,
	`attribution` text NOT NULL,
	`version` text,
	`approved_by` text,
	`fetched_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `topics` (
	`id` integer PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`parent_id` integer,
	`name_en` text NOT NULL,
	`name_th` text,
	`name_ar` text,
	`is_universal` integer DEFAULT false NOT NULL,
	`source_id` text NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `topics_slug_unique` ON `topics` (`slug`);--> statement-breakpoint
CREATE TABLE `translations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`hadith_id` integer NOT NULL,
	`lang` text NOT NULL,
	`title` text,
	`text` text NOT NULL,
	`source_type` text NOT NULL,
	`source_id` text NOT NULL,
	`source_ref` text,
	`attribution_text` text,
	`grade_text` text,
	`status` text NOT NULL,
	`disclaimer_level` text NOT NULL,
	`is_primary` integer DEFAULT true NOT NULL,
	`bundle_version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`hadith_id`) REFERENCES `hadiths`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `translations_hadith_lang_idx` ON `translations` (`hadith_id`,`lang`);--> statement-breakpoint
CREATE UNIQUE INDEX `translations_src_uq` ON `translations` (`source_ref`,`lang`);--> statement-breakpoint
CREATE TABLE `vocab` (
	`id` integer PRIMARY KEY NOT NULL,
	`word_ar` text NOT NULL,
	`word_en` text,
	`root_ar` text,
	`translit` text,
	`pos` text,
	`is_starter` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vocab_meanings` (
	`vocab_id` integer NOT NULL,
	`lang` text NOT NULL,
	`meaning` text NOT NULL,
	PRIMARY KEY(`vocab_id`, `lang`),
	FOREIGN KEY (`vocab_id`) REFERENCES `vocab`(`id`) ON UPDATE no action ON DELETE no action
);

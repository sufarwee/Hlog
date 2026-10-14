CREATE TABLE `book_sections` (
	`collection` text NOT NULL,
	`book_no` integer NOT NULL,
	`name_en` text NOT NULL,
	`total` integer NOT NULL,
	PRIMARY KEY(`collection`, `book_no`),
	FOREIGN KEY (`collection`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE no action
);

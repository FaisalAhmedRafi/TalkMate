-- Lessons the AI wrote once (sentence sets, word lessons, flashcard decks), shared by every learner with the same
-- languages and level. A new, empty table: no existing data is read or changed.

-- CreateTable
CREATE TABLE `SharedLesson` (
    `promptHash` CHAR(64) NOT NULL,
    `variant` INTEGER NOT NULL,
    `mode` VARCHAR(191) NOT NULL,
    `itemId` VARCHAR(191) NOT NULL,
    `language` VARCHAR(191) NOT NULL,
    `nativeLanguage` VARCHAR(191) NOT NULL,
    `level` VARCHAR(191) NOT NULL,
    `data` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SharedLesson_mode_itemId_idx`(`mode`, `itemId`),
    PRIMARY KEY (`promptHash`, `variant`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;


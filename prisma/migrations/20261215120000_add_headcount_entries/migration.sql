-- CreateTable
CREATE TABLE `HeadcountEntry` (
    `id` VARCHAR(191) NOT NULL,
    `category` ENUM('ADULT', 'YOUTH', 'CHILDREN', 'CAMPUS') NOT NULL,
    `date` VARCHAR(10) NOT NULL,
    `session` VARCHAR(128) NOT NULL,
    `message` VARCHAR(255) NOT NULL,
    `dayLabel` VARCHAR(16) NOT NULL,
    `messageNumber` VARCHAR(16) NOT NULL,
    `maleCount` INTEGER NOT NULL DEFAULT 0,
    `femaleCount` INTEGER NOT NULL DEFAULT 0,
    `altarCallMale` INTEGER NOT NULL DEFAULT 0,
    `altarCallFemale` INTEGER NOT NULL DEFAULT 0,
    `strikingTestimony` VARCHAR(50) NULL,
    `createdById` VARCHAR(64) NULL,
    `updatedById` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `HeadcountEntry_category_date_session_message_key`(`category`, `date`, `session`, `message`),
    INDEX `HeadcountEntry_category_date_idx`(`category`, `date`),
    INDEX `HeadcountEntry_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

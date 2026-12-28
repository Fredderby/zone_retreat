-- CreateTable
CREATE TABLE `BaptismEntry` (
    `id` VARCHAR(191) NOT NULL,
    `category` ENUM('ADULT', 'YOUTH', 'CHILDREN', 'CAMPUS') NOT NULL,
    `maleCount` INTEGER NOT NULL DEFAULT 0,
    `femaleCount` INTEGER NOT NULL DEFAULT 0,
    `createdById` VARCHAR(64) NULL,
    `updatedById` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BaptismEntry_category_key`(`category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

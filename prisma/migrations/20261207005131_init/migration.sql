-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'ADMIN', 'REGISTRATION_OFFICER', 'CATERING_OFFICER', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
    `active` BOOLEAN NOT NULL DEFAULT true,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_idx`(`role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PasswordResetToken` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(64) NOT NULL,
    `tokenHash` VARCHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdById` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `PasswordResetToken_tokenHash_key`(`tokenHash`),
    INDEX `PasswordResetToken_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LoginAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `identity` VARCHAR(191) NOT NULL,
    `ip` VARCHAR(64) NULL,
    `succeeded` BOOLEAN NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `LoginAttempt_identity_createdAt_idx`(`identity`, `createdAt`),
    INDEX `LoginAttempt_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Registration` (
    `id` VARCHAR(191) NOT NULL,
    `registrationCode` VARCHAR(32) NOT NULL,
    `submittedAtRaw` VARCHAR(64) NULL,
    `submittedAt` DATETIME(3) NULL,
    `email` VARCHAR(191) NULL,
    `fullNameRaw` VARCHAR(255) NOT NULL,
    `normalizedName` VARCHAR(191) NOT NULL,
    `genderRaw` VARCHAR(64) NULL,
    `gender` ENUM('MALE', 'FEMALE', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `ageGroupRaw` VARCHAR(64) NULL,
    `ageGroup` VARCHAR(64) NULL,
    `contactRaw` VARCHAR(64) NULL,
    `normalizedPhone` VARCHAR(32) NULL,
    `phoneHash` VARCHAR(64) NULL,
    `whatsappRaw` VARCHAR(64) NULL,
    `normalizedWhatsapp` VARCHAR(32) NULL,
    `residentialArea` VARCHAR(191) NULL,
    `localAssemblyRaw` VARCHAR(191) NULL,
    `normalizedLocalAssembly` VARCHAR(191) NULL,
    `districtRaw` VARCHAR(191) NULL,
    `normalizedDistrict` VARCHAR(191) NULL,
    `regionGroupRaw` VARCHAR(191) NULL,
    `normalizedRegionGroup` VARCHAR(191) NULL,
    `departmentUnit` VARCHAR(191) NULL,
    `churchStatusRaw` VARCHAR(128) NULL,
    `churchStatus` ENUM('PASTOR_MINISTER', 'CHURCH_WORKER', 'OTHER', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `intentionRaw` VARCHAR(64) NULL,
    `intention` ENUM('YES', 'NO', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `attendanceModeRaw` VARCHAR(64) NULL,
    `attendanceMode` ENUM('FULL', 'PARTIAL', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `partialAttendanceDays` TEXT NULL,
    `hasDependantsRaw` VARCHAR(64) NULL,
    `hasDependants` ENUM('NONE_REPORTED', 'REPORTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `dependantsCount` INTEGER NULL,
    `allergiesRaw` VARCHAR(128) NULL,
    `allergiesStatus` ENUM('NONE_REPORTED', 'REPORTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `allergensSpecified` TEXT NULL,
    `avoidancesRaw` VARCHAR(128) NULL,
    `avoidanceStatus` ENUM('NONE_REPORTED', 'REPORTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `avoidancesSpecified` TEXT NULL,
    `accommodationRaw` VARCHAR(128) NULL,
    `accommodationStatus` ENUM('NONE_REPORTED', 'REPORTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `accommodationDetails` TEXT NULL,
    `assistanceRaw` VARCHAR(128) NULL,
    `assistanceStatus` ENUM('NONE_REPORTED', 'REPORTED', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `assistanceDetails` TEXT NULL,
    `verificationStatus` ENUM('UNVERIFIED', 'VERIFIED') NOT NULL DEFAULT 'UNVERIFIED',
    `verifiedAt` DATETIME(3) NULL,
    `verifiedById` VARCHAR(64) NULL,
    `source` ENUM('IMPORT', 'MANUAL') NOT NULL DEFAULT 'IMPORT',
    `importBatchId` VARCHAR(191) NULL,
    `sourceRowIndex` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `createdById` VARCHAR(64) NULL,
    `updatedById` VARCHAR(64) NULL,

    UNIQUE INDEX `Registration_registrationCode_key`(`registrationCode`),
    INDEX `Registration_normalizedPhone_idx`(`normalizedPhone`),
    INDEX `Registration_phoneHash_idx`(`phoneHash`),
    INDEX `Registration_normalizedName_idx`(`normalizedName`),
    INDEX `Registration_normalizedRegionGroup_idx`(`normalizedRegionGroup`),
    INDEX `Registration_normalizedDistrict_idx`(`normalizedDistrict`),
    INDEX `Registration_normalizedLocalAssembly_idx`(`normalizedLocalAssembly`),
    INDEX `Registration_verificationStatus_idx`(`verificationStatus`),
    INDEX `Registration_gender_idx`(`gender`),
    INDEX `Registration_ageGroup_idx`(`ageGroup`),
    INDEX `Registration_churchStatus_idx`(`churchStatus`),
    INDEX `Registration_intention_idx`(`intention`),
    INDEX `Registration_createdAt_idx`(`createdAt`),
    UNIQUE INDEX `Registration_normalizedName_normalizedPhone_key`(`normalizedName`, `normalizedPhone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ImportBatch` (
    `id` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `fileHash` VARCHAR(64) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `originalPath` VARCHAR(512) NOT NULL,
    `uploadedById` VARCHAR(64) NOT NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `totalRows` INTEGER NOT NULL DEFAULT 0,
    `importedCount` INTEGER NOT NULL DEFAULT 0,
    `exactDuplicates` INTEGER NOT NULL DEFAULT 0,
    `possibleDuplicates` INTEGER NOT NULL DEFAULT 0,
    `invalidCount` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('PREVIEW', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'PREVIEW',
    `errorReportPath` VARCHAR(512) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ImportBatch_fileHash_key`(`fileHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ImportedRow` (
    `id` VARCHAR(191) NOT NULL,
    `batchId` VARCHAR(191) NOT NULL,
    `sourceRowIndex` INTEGER NOT NULL,
    `rawJson` TEXT NOT NULL,
    `outcome` ENUM('IMPORTED', 'EXACT_DUPLICATE', 'INVALID', 'HELD_FOR_REVIEW') NOT NULL,
    `errorsJson` TEXT NULL,
    `registrationId` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ImportedRow_batchId_sourceRowIndex_key`(`batchId`, `sourceRowIndex`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DuplicateReview` (
    `id` VARCHAR(191) NOT NULL,
    `batchId` VARCHAR(191) NOT NULL,
    `sourceRowIndex` INTEGER NOT NULL,
    `type` ENUM('SAME_CONTACT_DIFF_NAME', 'SAME_NAME_DIFF_CONTACT', 'MISSING_CONTACT') NOT NULL,
    `candidateJson` TEXT NOT NULL,
    `existingRegistrationId` VARCHAR(64) NULL,
    `status` ENUM('PENDING', 'KEPT_AS_IS', 'CORRECTED', 'DISMISSED') NOT NULL DEFAULT 'PENDING',
    `resolvedById` VARCHAR(64) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `resolutionNotes` TEXT NULL,
    `createdRegistrationId` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `DuplicateReview_status_idx`(`status`),
    INDEX `DuplicateReview_type_idx`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VerificationEvent` (
    `id` VARCHAR(191) NOT NULL,
    `registrationId` VARCHAR(191) NOT NULL,
    `fromStatus` ENUM('UNVERIFIED', 'VERIFIED') NOT NULL,
    `toStatus` ENUM('UNVERIFIED', 'VERIFIED') NOT NULL,
    `reason` TEXT NULL,
    `actorId` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `VerificationEvent_registrationId_createdAt_idx`(`registrationId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(64) NULL,
    `action` VARCHAR(128) NOT NULL,
    `entityType` VARCHAR(128) NOT NULL,
    `entityId` VARCHAR(64) NULL,
    `detailsJson` TEXT NULL,
    `ip` VARCHAR(64) NULL,
    `userAgent` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_action_createdAt_idx`(`action`, `createdAt`),
    INDEX `AuditLog_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `AuditLog_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BackupRecord` (
    `id` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(255) NOT NULL,
    `path` VARCHAR(512) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `status` ENUM('CREATING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'CREATING',
    `type` ENUM('MANUAL', 'AUTO', 'SAFETY') NOT NULL DEFAULT 'MANUAL',
    `checksumSha256` VARCHAR(64) NULL,
    `createdById` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `restoredAt` DATETIME(3) NULL,
    `notes` TEXT NULL,

    INDEX `BackupRecord_createdAt_idx`(`createdAt`),
    INDEX `BackupRecord_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AppSetting` (
    `key` VARCHAR(128) NOT NULL,
    `valueJson` TEXT NOT NULL,
    `updatedById` VARCHAR(64) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Registration` ADD CONSTRAINT `Registration_importBatchId_fkey` FOREIGN KEY (`importBatchId`) REFERENCES `ImportBatch`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ImportedRow` ADD CONSTRAINT `ImportedRow_batchId_fkey` FOREIGN KEY (`batchId`) REFERENCES `ImportBatch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DuplicateReview` ADD CONSTRAINT `DuplicateReview_batchId_fkey` FOREIGN KEY (`batchId`) REFERENCES `ImportBatch`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VerificationEvent` ADD CONSTRAINT `VerificationEvent_registrationId_fkey` FOREIGN KEY (`registrationId`) REFERENCES `Registration`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

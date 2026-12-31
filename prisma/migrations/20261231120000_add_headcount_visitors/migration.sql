-- AlterTable
ALTER TABLE `HeadcountEntry`
    ADD COLUMN `visitorMale` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `visitorFemale` INTEGER NOT NULL DEFAULT 0;

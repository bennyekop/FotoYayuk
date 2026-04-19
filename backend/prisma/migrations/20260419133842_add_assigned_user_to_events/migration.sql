-- AlterTable
ALTER TABLE `Event` ADD COLUMN `assignedUserId` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `Event_assignedUserId_idx` ON `Event`(`assignedUserId`);

-- AddForeignKey
ALTER TABLE `Event` ADD CONSTRAINT `Event_assignedUserId_fkey` FOREIGN KEY (`assignedUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

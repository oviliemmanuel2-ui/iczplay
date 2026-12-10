-- CreateTable
CREATE TABLE `MarketTemplateConfig` (
    `id` VARCHAR(191) NOT NULL,
    `marketType` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'MAIN',
    `sportSlugsJson` TEXT NOT NULL,
    `isEnabled` BOOLEAN NOT NULL DEFAULT true,
    `allowPreMatch` BOOLEAN NOT NULL DEFAULT true,
    `allowLive` BOOLEAN NOT NULL DEFAULT true,
    `allowBetBuilder` BOOLEAN NOT NULL DEFAULT false,
    `allowCashOut` BOOLEAN NOT NULL DEFAULT true,
    `displayOrder` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MarketTemplateConfig_marketType_key`(`marketType`),
    INDEX `MarketTemplateConfig_category_isEnabled_idx`(`category`, `isEnabled`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci ENGINE=InnoDB;

-- AlterTable
ALTER TABLE `Market`
    ADD COLUMN `category` VARCHAR(191) NOT NULL DEFAULT 'MAIN';

-- CreateIndex
CREATE INDEX `Market_eventId_category_status_idx` ON `Market`(`eventId`, `category`, `status`);

-- CreateIndex before DropIndex so InnoDB FK on BetSlipItem.betSlipId stays indexed
CREATE UNIQUE INDEX `BetSlipItem_betSlipId_marketId_key` ON `BetSlipItem`(`betSlipId`, `marketId`);

-- DropIndex
DROP INDEX `BetSlipItem_betSlipId_eventId_key` ON `BetSlipItem`;

-- AlterTable
ALTER TABLE `Bet`
    ADD COLUMN `cashOutKobo` BIGINT NULL,
    ADD COLUMN `cashedOutAt` DATETIME(3) NULL,
    ADD COLUMN `systemConfigJson` TEXT NULL;

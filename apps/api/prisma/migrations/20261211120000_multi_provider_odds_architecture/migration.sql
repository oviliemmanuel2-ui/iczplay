-- AlterTable SportsDataSource
ALTER TABLE `SportsDataSource`
  ADD COLUMN `priority` INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN `role` VARCHAR(191) NOT NULL DEFAULT 'SECONDARY',
  ADD COLUMN `supportsWebSocket` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `supportsLiveOdds` BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN `supportsPlayerProps` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `realMoneyLicensed` BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX `SportsDataSource_priority_isActive_idx` ON `SportsDataSource`(`priority`, `isActive`);

-- CreateTable ProviderEvent
CREATE TABLE `ProviderEvent` (
  `id` VARCHAR(191) NOT NULL,
  `providerCode` VARCHAR(64) NOT NULL,
  `providerEventId` VARCHAR(128) NOT NULL,
  `eventId` VARCHAR(191) NULL,
  `sportSlug` VARCHAR(64) NOT NULL,
  `leagueName` VARCHAR(191) NOT NULL,
  `homeTeamName` VARCHAR(191) NOT NULL,
  `awayTeamName` VARCHAR(191) NOT NULL,
  `startTime` DATETIME(3) NOT NULL,
  `mappingStatus` VARCHAR(191) NOT NULL DEFAULT 'MAPPED',
  `mappingError` TEXT NULL,
  `rawPayloadJson` LONGTEXT NULL,
  `lastSyncedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ProviderEvent_providerCode_providerEventId_key`(`providerCode`, `providerEventId`),
  INDEX `ProviderEvent_eventId_idx`(`eventId`),
  INDEX `ProviderEvent_providerCode_mappingStatus_idx`(`providerCode`, `mappingStatus`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable ProviderMarket
CREATE TABLE `ProviderMarket` (
  `id` VARCHAR(191) NOT NULL,
  `providerCode` VARCHAR(64) NOT NULL,
  `providerMarketId` VARCHAR(160) NOT NULL,
  `providerEventRef` VARCHAR(160) NOT NULL,
  `eventId` VARCHAR(191) NULL,
  `marketId` VARCHAR(191) NULL,
  `providerMarketKey` VARCHAR(96) NOT NULL,
  `providerMarketName` VARCHAR(191) NOT NULL,
  `category` VARCHAR(191) NOT NULL DEFAULT 'SPECIALS',
  `line` VARCHAR(191) NULL,
  `outcomesCount` INTEGER NOT NULL DEFAULT 0,
  `importedOutcomesCount` INTEGER NOT NULL DEFAULT 0,
  `missingOddsCount` INTEGER NOT NULL DEFAULT 0,
  `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
  `rawPayloadJson` LONGTEXT NULL,
  `lastSyncedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `ProviderMarket_providerCode_providerMarketId_key`(`providerCode`, `providerMarketId`),
  INDEX `ProviderMarket_eventId_status_idx`(`eventId`, `status`),
  INDEX `ProviderMarket_providerCode_status_idx`(`providerCode`, `status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable MarketAvailabilitySnapshot
CREATE TABLE `MarketAvailabilitySnapshot` (
  `id` VARCHAR(191) NOT NULL,
  `eventId` VARCHAR(191) NOT NULL,
  `providerCode` VARCHAR(64) NOT NULL,
  `availableMarketsCount` INTEGER NOT NULL DEFAULT 0,
  `importedMarketsCount` INTEGER NOT NULL DEFAULT 0,
  `availableOutcomesCount` INTEGER NOT NULL DEFAULT 0,
  `importedOutcomesCount` INTEGER NOT NULL DEFAULT 0,
  `missingOddsMarketsCount` INTEGER NOT NULL DEFAULT 0,
  `unsupportedMarketsCount` INTEGER NOT NULL DEFAULT 0,
  `suspendedMarketsCount` INTEGER NOT NULL DEFAULT 0,
  `capturedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `MarketAvailabilitySnapshot_eventId_capturedAt_idx`(`eventId`, `capturedAt`),
  INDEX `MarketAvailabilitySnapshot_providerCode_capturedAt_idx`(`providerCode`, `capturedAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

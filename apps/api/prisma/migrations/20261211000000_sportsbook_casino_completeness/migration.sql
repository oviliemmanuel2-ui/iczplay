-- AlterTable Market
ALTER TABLE `Market`
  ADD COLUMN `providerMarketId` VARCHAR(191) NULL,
  ADD COLUMN `providerCode` VARCHAR(191) NULL,
  ADD COLUMN `lastOddsUpdatedAt` DATETIME(3) NULL;

-- AlterTable Selection
ALTER TABLE `Selection`
  ADD COLUMN `previousOddsScaled` INTEGER NULL,
  ADD COLUMN `providerSelectionId` VARCHAR(191) NULL;

-- AlterTable Bet
ALTER TABLE `Bet`
  ADD COLUMN `partialCashOutKobo` BIGINT NOT NULL DEFAULT 0;

-- CreateTable Player
CREATE TABLE `Player` (
  `id` VARCHAR(191) NOT NULL,
  `externalRef` VARCHAR(191) NOT NULL,
  `sportSlug` VARCHAR(191) NOT NULL,
  `teamId` VARCHAR(191) NULL,
  `name` VARCHAR(191) NOT NULL,
  `position` VARCHAR(191) NULL,
  `country` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Player_externalRef_key`(`externalRef`),
  INDEX `Player_sportSlug_name_idx`(`sportSlug`, `name`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable ProviderMarketMapping
CREATE TABLE `ProviderMarketMapping` (
  `id` VARCHAR(191) NOT NULL,
  `providerCode` VARCHAR(64) NOT NULL,
  `providerMarketKey` VARCHAR(96) NOT NULL,
  `providerMarketName` VARCHAR(191) NOT NULL,
  `sportSlug` VARCHAR(64) NOT NULL,
  `iczMarketType` VARCHAR(191) NOT NULL,
  `category` VARCHAR(191) NOT NULL DEFAULT 'SPECIALS',
  `isAutoDiscovered` BOOLEAN NOT NULL DEFAULT true,
  `isEnabled` BOOLEAN NOT NULL DEFAULT true,
  `settlementRule` TEXT NULL,
  `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `ProviderMarketMapping_providerCode_providerMarketKey_sportSlug_key`(`providerCode`, `providerMarketKey`, `sportSlug`),
  INDEX `ProviderMarketMapping_providerCode_isEnabled_idx`(`providerCode`, `isEnabled`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CashOutTransaction
CREATE TABLE `CashOutTransaction` (
  `id` VARCHAR(191) NOT NULL,
  `reference` VARCHAR(191) NOT NULL,
  `betId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `type` VARCHAR(191) NOT NULL,
  `partialPercent` INTEGER NOT NULL DEFAULT 100,
  `settledStakeKobo` BIGINT NOT NULL,
  `cashOutAmountKobo` BIGINT NOT NULL,
  `liveOddsScaled` INTEGER NOT NULL,
  `ledgerTxId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `CashOutTransaction_reference_key`(`reference`),
  INDEX `CashOutTransaction_betId_createdAt_idx`(`betId`, `createdAt`),
  INDEX `CashOutTransaction_userId_createdAt_idx`(`userId`, `createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable PaymentMethodConfig
CREATE TABLE `PaymentMethodConfig` (
  `id` VARCHAR(191) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `providerCode` VARCHAR(191) NOT NULL,
  `allowedCountriesJson` TEXT NOT NULL,
  `blockedCountriesJson` TEXT NOT NULL,
  `currenciesJson` TEXT NOT NULL,
  `feeBps` INTEGER NOT NULL DEFAULT 0,
  `minAmountMinor` BIGINT NOT NULL DEFAULT 500,
  `maxAmountMinor` BIGINT NOT NULL DEFAULT 2000000,
  `requiresCryptoLicense` BOOLEAN NOT NULL DEFAULT false,
  `isDemoSupported` BOOLEAN NOT NULL DEFAULT true,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `PaymentMethodConfig_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CasinoProvider
CREATE TABLE `CasinoProvider` (
  `id` VARCHAR(191) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `adapterType` VARCHAR(191) NOT NULL,
  `apiBaseUrl` VARCHAR(512) NULL,
  `isLicensed` BOOLEAN NOT NULL DEFAULT false,
  `isActive` BOOLEAN NOT NULL DEFAULT false,
  `status` VARCHAR(191) NOT NULL DEFAULT 'PROVIDER_PENDING',
  `jurisdictionsJson` TEXT NOT NULL,
  `lastHealthCheckAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CasinoProvider_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CasinoGame
CREATE TABLE `CasinoGame` (
  `id` VARCHAR(191) NOT NULL,
  `providerId` VARCHAR(191) NOT NULL,
  `externalGameId` VARCHAR(128) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `category` VARCHAR(191) NOT NULL,
  `thumbnailUrl` VARCHAR(512) NULL,
  `rtpBps` INTEGER NULL,
  `volatility` VARCHAR(191) NULL,
  `isOriginal` BOOLEAN NOT NULL DEFAULT false,
  `isFeatured` BOOLEAN NOT NULL DEFAULT false,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `supportsDemo` BOOLEAN NOT NULL DEFAULT false,
  `minBetMinor` BIGINT NOT NULL DEFAULT 100,
  `maxBetMinor` BIGINT NOT NULL DEFAULT 1000000,
  `tagsJson` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `CasinoGame_slug_key`(`slug`),
  UNIQUE INDEX `CasinoGame_providerId_externalGameId_key`(`providerId`, `externalGameId`),
  INDEX `CasinoGame_category_isActive_idx`(`category`, `isActive`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CasinoSession
CREATE TABLE `CasinoSession` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `gameId` VARCHAR(191) NOT NULL,
  `providerId` VARCHAR(191) NOT NULL,
  `sessionToken` VARCHAR(191) NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
  `mode` VARCHAR(191) NOT NULL DEFAULT 'DEMO',
  `launchUrl` TEXT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'OPEN',
  `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `endedAt` DATETIME(3) NULL,

  UNIQUE INDEX `CasinoSession_sessionToken_key`(`sessionToken`),
  INDEX `CasinoSession_userId_startedAt_idx`(`userId`, `startedAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CasinoTransaction
CREATE TABLE `CasinoTransaction` (
  `id` VARCHAR(191) NOT NULL,
  `reference` VARCHAR(191) NOT NULL,
  `providerTxId` VARCHAR(191) NOT NULL,
  `sessionId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `gameId` VARCHAR(191) NOT NULL,
  `type` VARCHAR(191) NOT NULL,
  `amountKobo` BIGINT NOT NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'USD',
  `roundId` VARCHAR(191) NULL,
  `provablyFairSeedHash` VARCHAR(128) NULL,
  `ledgerTxId` VARCHAR(191) NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'POSTED',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `CasinoTransaction_reference_key`(`reference`),
  UNIQUE INDEX `CasinoTransaction_providerTxId_key`(`providerTxId`),
  INDEX `CasinoTransaction_userId_createdAt_idx`(`userId`, `createdAt`),
  INDEX `CasinoTransaction_sessionId_idx`(`sessionId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable CasinoFavorite
CREATE TABLE `CasinoFavorite` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `gameId` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `CasinoFavorite_userId_gameId_key`(`userId`, `gameId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CashOutTransaction` ADD CONSTRAINT `CashOutTransaction_betId_fkey` FOREIGN KEY (`betId`) REFERENCES `Bet`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CasinoGame` ADD CONSTRAINT `CasinoGame_providerId_fkey` FOREIGN KEY (`providerId`) REFERENCES `CasinoProvider`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CasinoSession` ADD CONSTRAINT `CasinoSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CasinoSession` ADD CONSTRAINT `CasinoSession_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `CasinoGame`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CasinoSession` ADD CONSTRAINT `CasinoSession_providerId_fkey` FOREIGN KEY (`providerId`) REFERENCES `CasinoProvider`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CasinoTransaction` ADD CONSTRAINT `CasinoTransaction_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `CasinoSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CasinoTransaction` ADD CONSTRAINT `CasinoTransaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CasinoTransaction` ADD CONSTRAINT `CasinoTransaction_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `CasinoGame`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `CasinoFavorite` ADD CONSTRAINT `CasinoFavorite_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `CasinoFavorite` ADD CONSTRAINT `CasinoFavorite_gameId_fkey` FOREIGN KEY (`gameId`) REFERENCES `CasinoGame`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

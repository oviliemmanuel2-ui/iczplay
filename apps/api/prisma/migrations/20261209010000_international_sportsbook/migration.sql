-- AlterTable
ALTER TABLE `UserProfile` ADD COLUMN `language` VARCHAR(191) NOT NULL DEFAULT 'en',
    ADD COLUMN `timezone` VARCHAR(191) NOT NULL DEFAULT 'UTC',
    MODIFY `country` VARCHAR(191) NOT NULL DEFAULT 'GB',
    MODIFY `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- AlterTable
ALTER TABLE `Sport` ADD COLUMN `externalKey` VARCHAR(191) NULL,
    ADD COLUMN `isEsports` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `Competition` ADD COLUMN `externalKey` VARCHAR(191) NULL,
    ADD COLUMN `region` VARCHAR(191) NOT NULL DEFAULT 'GLOBAL';

-- AlterTable
ALTER TABLE `Event` ADD COLUMN `isSimulated` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `lastSyncedAt` DATETIME(3) NULL,
    ADD COLUMN `providerCode` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Wallet` MODIFY `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- AlterTable
ALTER TABLE `LedgerAccount` MODIFY `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- AlterTable
ALTER TABLE `Deposit` MODIFY `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- AlterTable
ALTER TABLE `Withdrawal` MODIFY `currency` VARCHAR(191) NOT NULL DEFAULT 'USD';

-- CreateTable
CREATE TABLE `Country` (
    `id` VARCHAR(191) NOT NULL,
    `isoCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `region` VARCHAR(191) NOT NULL,
    `defaultCurrency` VARCHAR(191) NOT NULL,
    `defaultTimezone` VARCHAR(191) NOT NULL,
    `defaultLanguage` VARCHAR(191) NOT NULL DEFAULT 'en',
    `minAge` INTEGER NOT NULL DEFAULT 18,
    `bettingStatus` VARCHAR(191) NOT NULL DEFAULT 'DEMO_ONLY',
    `realMoneyAllowed` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `regulatoryNote` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Country_isoCode_key`(`isoCode`),
    INDEX `Country_region_isActive_idx`(`region`, `isActive`),
    INDEX `Country_bettingStatus_idx`(`bettingStatus`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Currency` (
    `code` VARCHAR(191) NOT NULL,
    `symbol` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `decimals` INTEGER NOT NULL DEFAULT 2,
    `locale` VARCHAR(191) NOT NULL DEFAULT 'en-US',
    `rateToUsdScaled6` BIGINT NOT NULL DEFAULT 1000000,
    `minStakeMinor` BIGINT NOT NULL DEFAULT 100,
    `maxStakeMinor` BIGINT NOT NULL DEFAULT 5000000,
    `maxPayoutMinor` BIGINT NOT NULL DEFAULT 50000000,
    `minDepositMinor` BIGINT NOT NULL DEFAULT 500,
    `maxWithdrawalMinor` BIGINT NOT NULL DEFAULT 2000000,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `rateUpdatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProviderHealthLog` (
    `id` VARCHAR(191) NOT NULL,
    `providerCode` VARCHAR(191) NOT NULL,
    `operation` VARCHAR(191) NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `httpStatus` INTEGER NULL,
    `latencyMs` INTEGER NULL,
    `eventsSynced` INTEGER NOT NULL DEFAULT 0,
    `oddsSynced` INTEGER NOT NULL DEFAULT 0,
    `errorMessage` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProviderHealthLog_providerCode_createdAt_idx`(`providerCode`, `createdAt`),
    INDEX `ProviderHealthLog_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Competition_region_idx` ON `Competition`(`region`);

-- CreateIndex
CREATE INDEX `Event_providerCode_status_idx` ON `Event`(`providerCode`, `status`);


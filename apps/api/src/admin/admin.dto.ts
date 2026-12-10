import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateCustomerStatusDto {
  @IsString()
  @IsIn(['ACTIVE', 'SUSPENDED', 'RESTRICTED', 'SELF_EXCLUDED', 'CLOSED'])
  status!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class ReviewKycDto {
  @IsString()
  @IsIn(['VERIFIED', 'REJECTED'])
  decision!: 'VERIFIED' | 'REJECTED';

  @IsString()
  @IsOptional()
  rejectionReason?: string;
}

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  sportId!: string;

  @IsString()
  @IsNotEmpty()
  competitionId!: string;

  @IsString()
  @IsNotEmpty()
  homeTeamName!: string;

  @IsString()
  @IsNotEmpty()
  awayTeamName!: string;

  @IsString()
  @IsNotEmpty()
  startTime!: string;

  @IsInt()
  @Min(101)
  @IsOptional()
  homeOddsScaled?: number;

  @IsInt()
  @Min(101)
  @IsOptional()
  drawOddsScaled?: number;

  @IsInt()
  @Min(101)
  @IsOptional()
  awayOddsScaled?: number;
}

export class UpdateEventDto {
  @IsString()
  @IsOptional()
  status?: string;

  @IsInt()
  @IsOptional()
  homeScore?: number;

  @IsInt()
  @IsOptional()
  awayScore?: number;

  @IsInt()
  @IsOptional()
  matchMinute?: number;

  @IsString()
  @IsOptional()
  period?: string;
}

export class SettleEventDto {
  @IsString()
  @IsIn(['FINISHED', 'CANCELLED', 'POSTPONED', 'ABANDONED'])
  status!: 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';

  @IsInt()
  @Min(0)
  homeScore!: number;

  @IsInt()
  @Min(0)
  awayScore!: number;

  @IsInt()
  @IsOptional()
  htHomeScore?: number;

  @IsInt()
  @IsOptional()
  htAwayScore?: number;

  @IsInt()
  @IsOptional()
  totalCorners?: number;

  @IsInt()
  @IsOptional()
  totalCards?: number;
}

export class UpdateMarketStatusDto {
  @IsString()
  @IsIn(['OPEN', 'SUSPENDED', 'CLOSED', 'SETTLED'])
  status!: string;
}

export class UpdateSelectionOddsDto {
  @IsInt()
  @Min(101)
  oddsScaled!: number;
}

export class AdjustSettlementDto {
  @IsString()
  @IsIn(['WON', 'LOST', 'VOID'])
  newOutcome!: 'WON' | 'LOST' | 'VOID';

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class RejectWithdrawalDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class ResolveRiskAlertDto {
  @IsString()
  @IsIn(['OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'])
  status!: string;

  @IsString()
  @IsNotEmpty()
  resolution!: string;
}

export class CreatePromotionDto {
  @IsString()
  @IsNotEmpty()
  code!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  type!: string;

  @IsNumber()
  @Min(100)
  bonusAmountKobo!: number;

  @IsNumber()
  @IsOptional()
  minDepositKobo?: number;

  @IsString()
  @IsNotEmpty()
  endsAt!: string;

  @IsString()
  @IsNotEmpty()
  terms!: string;
}

export class TogglePromotionDto {
  @IsBoolean()
  isActive!: boolean;
}

export class ReplyTicketDto {
  @IsString()
  @IsNotEmpty()
  body!: string;

  @IsString()
  @IsOptional()
  status?: string;
}

export class CreateEmployeeDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsNotEmpty()
  roleCode!: string;
}

export class UpdateSettingDto {
  @IsString()
  @IsNotEmpty()
  key!: string;

  @IsString()
  @IsNotEmpty()
  value!: string;
}

export class UpdateCountryDto {
  @IsString()
  @IsIn(['DEMO_ONLY', 'LICENSED', 'RESTRICTED', 'PENDING_LICENSE'])
  @IsOptional()
  bettingStatus?: string;

  @IsBoolean()
  @IsOptional()
  realMoneyAllowed?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsInt()
  @Min(18)
  @IsOptional()
  minAge?: number;

  @IsString()
  @IsOptional()
  defaultCurrency?: string;

  @IsString()
  @IsOptional()
  regulatoryNote?: string;
}

export class UpdateCurrencyDto {
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsNumber()
  @Min(1)
  @IsOptional()
  rateToUsdScaled6?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  minStakeMinor?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  maxStakeMinor?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  maxPayoutMinor?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  minDepositMinor?: number;

  @IsNumber()
  @Min(1)
  @IsOptional()
  maxWithdrawalMinor?: number;
}

export class TriggerProviderSyncDto {
  @IsString()
  @IsOptional()
  sportSlug?: string;
}

export class UpdateMarketConfigDto {
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsBoolean()
  @IsOptional()
  allowPreMatch?: boolean;

  @IsBoolean()
  @IsOptional()
  allowLive?: boolean;

  @IsBoolean()
  @IsOptional()
  allowBetBuilder?: boolean;

  @IsBoolean()
  @IsOptional()
  allowCashOut?: boolean;

  @IsString()
  @IsIn(['MAIN', 'HANDICAP', 'TOTALS', 'HALF_TIME', 'CORNERS', 'CARDS', 'PLAYERS', 'OUTRIGHTS', 'SPECIALS'])
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  label?: string;

  @IsInt()
  @IsOptional()
  displayOrder?: number;
}

export class UpdateProviderMappingDto {
  @IsString()
  @IsOptional()
  iczMarketType?: string;

  @IsString()
  @IsIn(['MAIN', 'HANDICAP', 'TOTALS', 'HALF_TIME', 'CORNERS', 'CARDS', 'PLAYERS', 'OUTRIGHTS', 'SPECIALS'])
  @IsOptional()
  category?: string;

  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  @IsString()
  @IsOptional()
  settlementRule?: string;
}

export class UpdateCasinoProviderDto {
  @IsBoolean()
  @IsOptional()
  isLicensed?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsIn(['CONNECTED', 'PROVIDER_PENDING', 'DISABLED'])
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  apiBaseUrl?: string;
}

export class SuspendEventMarketsDto {
  @IsString()
  @IsOptional()
  reason?: string;

  @IsString()
  @IsOptional()
  providerCode?: string;
}

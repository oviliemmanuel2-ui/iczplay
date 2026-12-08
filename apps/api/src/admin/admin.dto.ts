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

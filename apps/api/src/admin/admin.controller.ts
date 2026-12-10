import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ADMIN_PERMISSIONS } from '@iczplay/shared';
import {
  AdminJwtAuthGuard,
  JwtAdminPayload,
  PermissionsGuard,
  RequirePermissions,
} from '../common/guards/auth.guards';
import { AdminService } from './admin.service';
import { LedgerService } from '../ledger/ledger.service';
import { SettlementsService } from '../settlements/settlements.service';
import {
  AdjustSettlementDto,
  CreateEmployeeDto,
  CreateEventDto,
  CreatePromotionDto,
  RejectWithdrawalDto,
  ReplyTicketDto,
  ResolveRiskAlertDto,
  ReviewKycDto,
  SettleEventDto,
  SuspendEventMarketsDto,
  TogglePromotionDto,
  TriggerProviderSyncDto,
  UpdateCasinoProviderDto,
  UpdateCountryDto,
  UpdateCurrencyDto,
  UpdateCustomerStatusDto,
  UpdateEventDto,
  UpdateMarketConfigDto,
  UpdateMarketStatusDto,
  UpdateProviderMappingDto,
  UpdateSelectionOddsDto,
  UpdateSettingDto,
} from './admin.dto';

@ApiTags('Admin Operations')
@ApiBearerAuth()
@UseGuards(AdminJwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly ledgerService: LedgerService,
    private readonly settlementsService: SettlementsService,
  ) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.CUSTOMERS_READ)
  @Get('customers')
  listCustomers(@Query('search') search?: string, @Query('status') status?: string) {
    return this.adminService.listCustomers(search, status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.CUSTOMERS_READ)
  @Get('customers/:id')
  getCustomer(@Param('id') id: string) {
    return this.adminService.getCustomerDetail(id);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.CUSTOMERS_MANAGE)
  @Patch('customers/:id/status')
  updateCustomerStatus(
    @Param('id') id: string,
    @Body() body: UpdateCustomerStatusDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateCustomerStatus(id, body.status, body.reason, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.KYC_REVIEW)
  @Get('kyc')
  listKyc(@Query('status') status?: string) {
    return this.adminService.listKyc(status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.KYC_REVIEW)
  @Post('kyc/:id/review')
  reviewKyc(
    @Param('id') id: string,
    @Body() body: ReviewKycDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.reviewKyc(id, body.decision, body.rejectionReason, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Post('events')
  createEvent(
    @Body() body: CreateEventDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.createEvent(body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Patch('events/:id')
  updateEvent(
    @Param('id') id: string,
    @Body() body: UpdateEventDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateEvent(id, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Post('events/:id/settle')
  settleEvent(
    @Param('id') id: string,
    @Body() body: SettleEventDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.settleEvent(id, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Patch('markets/:id/status')
  updateMarketStatus(
    @Param('id') id: string,
    @Body() body: UpdateMarketStatusDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateMarketStatus(id, body.status, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Patch('selections/:id/odds')
  updateSelectionOdds(
    @Param('id') id: string,
    @Body() body: UpdateSelectionOddsDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateSelectionOdds(id, body.oddsScaled, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.BETS_READ)
  @Get('bets')
  listBets(@Query('status') status?: string) {
    return this.adminService.listBets(status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTLEMENTS_OVERRIDE)
  @Post('settlements/:betId/adjust')
  adjustSettlement(
    @Param('betId') betId: string,
    @Body() body: AdjustSettlementDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.settlementsService.adjustSettlement(
      betId,
      body.newOutcome,
      body.reason,
      req.admin.sub,
      req.admin.email,
      req.ip,
    );
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_READ)
  @Get('deposits')
  listDeposits() {
    return this.adminService.listDeposits();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_READ)
  @Get('withdrawals')
  listWithdrawals(@Query('status') status?: string) {
    return this.adminService.listWithdrawals(status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_APPROVE)
  @Post('withdrawals/:id/approve')
  approveWithdrawal(
    @Param('id') id: string,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.approveWithdrawal(id, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_APPROVE)
  @Post('withdrawals/:id/reject')
  rejectWithdrawal(
    @Param('id') id: string,
    @Body() body: RejectWithdrawalDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.rejectWithdrawal(id, body.reason || 'Rejected by finance team', req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_READ)
  @Get('ledger')
  getLedger() {
    return this.adminService.getLedgerTransactions();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_READ)
  @Get('finance/reconciliation')
  reconcile() {
    return this.ledgerService.reconcile();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.RISK_MANAGE)
  @Get('risk-alerts')
  listRiskAlerts(@Query('status') status?: string) {
    return this.adminService.listRiskAlerts(status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.RISK_MANAGE)
  @Patch('risk-alerts/:id')
  resolveRiskAlert(
    @Param('id') id: string,
    @Body() body: ResolveRiskAlertDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.resolveRiskAlert(id, body.status, body.resolution, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.PROMOTIONS_MANAGE)
  @Get('promotions')
  listPromotions() {
    return this.adminService.listAllPromotions();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.PROMOTIONS_MANAGE)
  @Post('promotions')
  createPromotion(
    @Body() body: CreatePromotionDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.createPromotion(body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.PROMOTIONS_MANAGE)
  @Patch('promotions/:id')
  togglePromotion(
    @Param('id') id: string,
    @Body() body: TogglePromotionDto,
    @Req() req: { admin: JwtAdminPayload },
  ) {
    return this.adminService.togglePromotion(id, body.isActive, req.admin);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SUPPORT_MANAGE)
  @Get('support/tickets')
  listSupportTickets(@Query('status') status?: string) {
    return this.adminService.listSupportTickets(status);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SUPPORT_MANAGE)
  @Post('support/tickets/:id/reply')
  replySupportTicket(
    @Param('id') id: string,
    @Body() body: ReplyTicketDto,
    @Req() req: { admin: JwtAdminPayload },
  ) {
    return this.adminService.replySupportTicket(id, body.body, body.status, req.admin);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.EMPLOYEES_MANAGE)
  @Get('roles')
  listRoles() {
    return this.adminService.listRoles();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.EMPLOYEES_MANAGE)
  @Get('employees')
  listEmployees() {
    return this.adminService.listEmployees();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.EMPLOYEES_MANAGE)
  @Post('employees')
  createEmployee(
    @Body() body: CreateEmployeeDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.createEmployee(body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.AUDIT_READ)
  @Get('audit-logs')
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Get('settings')
  getSettings() {
    return this.adminService.getSettings();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Patch('settings')
  updateSetting(
    @Body() body: UpdateSettingDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateSetting(body.key, body.value, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Get('countries')
  listCountries() {
    return this.adminService.listCountries();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Patch('countries/:isoCode')
  updateCountry(
    @Param('isoCode') isoCode: string,
    @Body() body: UpdateCountryDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateCountry(isoCode, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.FINANCE_READ)
  @Get('currencies')
  listCurrencies() {
    return this.adminService.listCurrencies();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Patch('currencies/:code')
  updateCurrency(
    @Param('code') code: string,
    @Body() body: UpdateCurrencyDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateCurrency(code, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('providers')
  getProvidersStatus() {
    return this.adminService.getProvidersStatus();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('providers/matrix')
  getProvidersMatrix() {
    return this.adminService.getProvidersMatrix();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('providers/health')
  checkProvidersHealth() {
    return this.adminService.checkProvidersHealth();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Post('providers/sync')
  triggerProviderSync(
    @Body() body: TriggerProviderSyncDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.triggerProviderSync(body.sportSlug, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('market-configs')
  listMarketConfigs() {
    return this.adminService.listMarketConfigs();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Patch('market-configs/:marketType')
  updateMarketConfig(
    @Param('marketType') marketType: string,
    @Body() body: UpdateMarketConfigDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateMarketConfig(marketType, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('markets/completeness')
  getMarketCompleteness(@Query('sport') sport?: string) {
    return this.adminService.getMarketCompleteness(sport);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('events/:id/market-diagnostics')
  getEventMarketDiagnostics(@Param('id') id: string) {
    return this.adminService.getEventMarketDiagnostics(id);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('events/:id/raw-provider-response')
  getEventRawProviderResponse(@Param('id') id: string) {
    return this.adminService.getRawProviderPayload(id);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Post('events/:id/suspend-markets')
  suspendEventMarkets(
    @Param('id') id: string,
    @Body() body: SuspendEventMarketsDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.suspendEventMarkets(id, body.reason, body.providerCode, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Post('events/:id/reopen-markets')
  reopenEventMarkets(
    @Param('id') id: string,
    @Body() body: SuspendEventMarketsDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.reopenEventMarkets(id, body.providerCode, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('market-mappings')
  listMarketMappings() {
    return this.adminService.listProviderMarketMappings();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Patch('market-mappings/:id')
  updateMarketMapping(
    @Param('id') id: string,
    @Body() body: UpdateProviderMappingDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateProviderMarketMapping(id, body, req.admin, req.ip);
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SPORTS_MANAGE)
  @Get('casino/overview')
  getCasinoOverview() {
    return this.adminService.getCasinoOverview();
  }

  @RequirePermissions(ADMIN_PERMISSIONS.SETTINGS_MANAGE)
  @Patch('casino/providers/:id')
  updateCasinoProvider(
    @Param('id') id: string,
    @Body() body: UpdateCasinoProviderDto,
    @Req() req: { admin: JwtAdminPayload; ip?: string },
  ) {
    return this.adminService.updateCasinoProvider(id, body, req.admin, req.ip);
  }
}

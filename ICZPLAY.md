# **ICZPLAY**

## **TECHNICAL IMPLEMENTATION & ARCHITECTURAL PLAN**

**Project:** ICZPLAY Sports Betting Platform  
**Business Model:** Independent Sportsbook Operator  
**Initial Market:** Nigeria  
**Platforms:** Web, Android and iOS  
**Architecture:** API-First, Modular and Scalable  
**Development Approach:** Proprietary Technology with Third-Party Integrations

---

# **1\. TECHNICAL OBJECTIVE**

The objective is to develop a complete technology infrastructure for ICZPLAY.

ICZPLAY must operate independently without depending on another betting company's white-label platform.

The company will own and control:

* Frontend applications.  
* Backend infrastructure.  
* Customer database.  
* Betting engine.  
* Wallet infrastructure.  
* Financial transaction ledger.  
* Sportsbook operations.  
* Betting settlement engine.  
* Administrative dashboard.  
* Customer management system.  
* Business analytics.

Third-party integrations should only provide specialized services such as sports data, payment processing, identity verification and communications.

The architecture must support future expansion into additional sports, gaming products and international markets.

# **2\. SYSTEM ARCHITECTURE**

ICZPLAY should use a modular architecture.

Rather than building everything into one large application, divide the system into independent functional modules that communicate through internal APIs and event-driven processes.

## **2.1 High-Level Architecture**

The system should follow this structure:

CUSTOMER INTERFACES

* ICZPLAY Website  
* ICZPLAY Android App  
* ICZPLAY iOS App  
* ICZPLAY Admin Dashboard

↓

APPLICATION GATEWAY

* API Gateway  
* Authentication  
* Authorization  
* Request Validation  
* Rate Limiting

↓

CORE APPLICATION MODULES

* User Management  
* KYC Management  
* Sports Data Management  
* Odds Management  
* Betting Engine  
* Betting Slip Management  
* Wallet Management  
* Payment Processing  
* Settlement Engine  
* Risk Management  
* Notifications  
* Reporting and Analytics

↓

DATA INFRASTRUCTURE

* PostgreSQL Database  
* Redis Cache  
* Event Queue  
* Object Storage  
* Audit Logs

↓

EXTERNAL INTEGRATIONS

* Sports Data Provider  
* Odds Provider  
* Payment Provider  
* Identity Verification Provider  
* SMS Provider  
* Email Provider  
* Push Notification Provider

All components must communicate through authenticated and monitored connections.

# **3\. RECOMMENDED TECHNOLOGY STACK**

Use the following technologies.

| Component | Technology |
| ----- | ----- |
| Website Frontend | Next.js |
| Frontend Language | TypeScript |
| UI Framework | React |
| Styling | Tailwind CSS |
| Mobile Applications | React Native |
| Backend Framework | NestJS |
| Backend Language | TypeScript |
| Database | PostgreSQL |
| Database ORM | Prisma |
| Cache | Redis |
| Real-Time Communication | WebSockets |
| Background Jobs | BullMQ |
| Event Messaging | RabbitMQ or managed equivalent |
| API Documentation | Swagger / OpenAPI |
| Authentication | Secure Sessions / JWT |
| File Storage | AWS S3 |
| Containerization | Docker |
| Cloud Infrastructure | AWS |
| Monitoring | Grafana and Prometheus |
| Error Monitoring | Sentry |
| CI/CD | GitHub Actions |

### **Architectural Recommendation**

Start with a modular monolith backend.

This means the backend runs as one deployable application but maintains clearly separated modules.

For example:

* Betting module.  
* Wallet module.  
* User module.  
* Sports module.  
* Settlement module.

This approach reduces initial infrastructure complexity while preserving the ability to separate high-traffic services later.

Do not introduce unnecessary microservices during the first development stage.

# **4\. FRONTEND ARCHITECTURE**

Develop the ICZPLAY website using Next.js and React.

The frontend must be responsive and optimized for desktop, tablets and mobile devices.

## **4.1 Website Structure**

Recommended project structure:

```
iczplay-web/
│
├── app/
│   ├── page.tsx
│   ├── sports/
│   ├── live/
│   ├── football/
│   ├── basketball/
│   ├── matches/
│   ├── account/
│   ├── wallet/
│   ├── my-bets/
│   ├── promotions/
│   ├── support/
│   └── admin/
│
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── sports/
│   ├── betting/
│   ├── wallet/
│   ├── account/
│   └── notifications/
│
├── services/
│   ├── api.ts
│   ├── auth.ts
│   ├── betting.ts
│   ├── wallet.ts
│   └── sports.ts
│
├── hooks/
├── contexts/
├── types/
├── utils/
└── public/
```

## **4.2 Main Navigation**

The website should contain:

1. Home  
2. Sports  
3. Live  
4. Football  
5. Basketball  
6. Upcoming Matches  
7. Promotions  
8. My Bets  
9. Wallet  
10. Account

The navigation should remain accessible on smaller screens.

## **4.3 Homepage Components**

The ICZPLAY homepage should include:

* Header and logo.  
* Login and registration.  
* Sports navigation.  
* Featured competitions.  
* Live matches.  
* Upcoming fixtures.  
* Popular matches.  
* Betting markets.  
* Betting slip.  
* Promotional banners.  
* Footer and legal information.

The interface must use real backend data rather than hardcoded betting information.

# **5\. BACKEND ARCHITECTURE**

The backend is the central operating system of ICZPLAY.

Use NestJS with TypeScript.

Recommended backend structure:

```
iczplay-backend/
│
├── src/
│
│   ├── auth/
│   ├── users/
│   ├── kyc/
│   ├── sports/
│   ├── competitions/
│   ├── events/
│   ├── markets/
│   ├── odds/
│   ├── betslip/
│   ├── betting/
│   ├── wallet/
│   ├── ledger/
│   ├── deposits/
│   ├── withdrawals/
│   ├── payments/
│   ├── settlements/
│   ├── risk/
│   ├── promotions/
│   ├── notifications/
│   ├── support/
│   ├── analytics/
│   ├── admin/
│   ├── audit/
│   └── common/
│
├── database/
├── migrations/
├── tests/
├── config/
└── Dockerfile
```

Every module must have clearly defined responsibilities.

For example:

The betting module must not directly modify wallet balances.

Instead, it should communicate with the wallet and ledger modules through controlled financial operations.

This separation is essential.

# **6\. DATABASE ARCHITECTURE**

Use PostgreSQL as the primary database.

The database should support financial accuracy, transaction consistency, historical records and high-volume betting operations.

## **6.1 Core Database Tables**

### **User Management**

```
users
user_profiles
user_verifications
user_sessions
user_devices
user_security_events
```

### **Sports Management**

```
sports
competitions
teams
events
markets
selections
odds_history
sports_data_sources
```

### **Betting Management**

```
bet_slips
bets
bet_selections
bet_status_history
settlements
settlement_adjustments
```

### **Wallet Management**

```
wallets
ledger_accounts
ledger_transactions
ledger_entries
deposits
withdrawals
payment_providers
payment_webhooks
```

### **Administrative Management**

```
admin_users
admin_roles
admin_permissions
audit_logs
system_settings
```

### **Additional Modules**

```
promotions
referrals
notifications
support_tickets
responsible_gambling_limits
self_exclusions
risk_alerts
```

## **6.2 Database Rules**

Implement:

* Foreign key relationships.  
* Unique transaction references.  
* Database indexes.  
* Atomic financial transactions.  
* Immutable financial ledger entries.  
* Database migrations.  
* Automated backups.  
* Data retention policies.

Use decimal or integer minor-unit representations for money. Never use floating-point arithmetic for financial calculations.

All wallet operations must be performed through controlled backend transactions.

# **7\. SPORTS DATA AND ODDS INTEGRATION**

ICZPLAY will need an external sports data provider.

Potential providers:

* Sportradar.  
* Genius Sports.  
* The Odds API.

The selected provider must support the intended sportsbook use case, commercial licensing and Nigerian market requirements.

## **7.1 Data Required**

The sports data integration should supply:

* Sports categories.  
* Competitions.  
* Teams.  
* Fixtures.  
* Match schedules.  
* Live scores.  
* Match statistics.  
* Betting markets.  
* Betting selections.  
* Odds.  
* Official results.

## **7.2 Data Integration Architecture**

The sports integration module should:

1. Connect to the authorized provider.  
2. Retrieve available sporting events.  
3. Normalize incoming data.  
4. Store event information.  
5. Update betting markets.  
6. Update odds.  
7. Publish changes to the frontend.  
8. Receive official results.  
9. Send verified results to the settlement engine.

Implement provider-specific adapters so ICZPLAY can change sports data providers without redesigning the betting engine.

## **7.3 Odds Management**

Every odds update should have:

* Event ID.  
* Market ID.  
* Selection ID.  
* Previous odds.  
* New odds.  
* Update timestamp.  
* Provider reference.  
* Market status.

The system must suspend affected markets when data becomes unreliable or outdated.

# **8\. BETTING ENGINE IMPLEMENTATION**

The betting engine must be developed internally.

It should control the complete betting lifecycle.

## **8.1 Betting Lifecycle**

```
CUSTOMER SELECTS MATCH
        |
        V
ADD TO BETTING SLIP
        |
        V
CUSTOMER ENTERS STAKE
        |
        V
BACKEND VALIDATES REQUEST
        |
        V
CHECK ACCOUNT ELIGIBILITY
        |
        V
CHECK AVAILABLE BALANCE
        |
        V
VALIDATE EVENT STATUS
        |
        V
VALIDATE MARKET STATUS
        |
        V
VALIDATE CURRENT ODDS
        |
        V
APPLY STAKE AND PAYOUT LIMITS
        |
        V
ACCEPT BET
        |
        V
RESERVE CUSTOMER FUNDS
        |
        V
GENERATE UNIQUE BET REFERENCE
        |
        V
CONFIRM BET TO CUSTOMER
```

## **8.2 Betting Validation**

Before accepting a bet, verify:

* Customer is authenticated.  
* Customer is eligible to bet.  
* Customer has completed required verification.  
* Account is not suspended or self-excluded.  
* Available balance is sufficient.  
* Event is open for betting.  
* Market is active.  
* Selection is valid.  
* Odds are current.  
* Stake is within permitted limits.  
* Potential payout is within authorized limits.

## **8.3 Bet Types**

Support:

* Single bets.  
* Multiple bets.  
* Accumulator bets.

System bets can be introduced later.

## **8.4 Betting Security**

Implement:

* Unique bet IDs.  
* Idempotency keys.  
* Atomic stake reservation.  
* Odds version validation.  
* Duplicate request protection.  
* Bet status history.  
* Immutable acceptance records.

The system must not accept a bet twice because of repeated clicks, network retries or application errors.

# **9\. ICZPLAY WALLET ARCHITECTURE**

The wallet is one of the most sensitive components of the entire platform.

Build it as a dedicated financial module.

## **9.1 Wallet Components**

Each customer should have:

* Main wallet.  
* Available balance.  
* Reserved betting balance.  
* Pending transaction records.  
* Financial history.

## **9.2 Double-Entry Ledger**

Use a double-entry accounting structure.

Each financial transaction must have balanced debit and credit entries.

For example:

When a customer deposits ₦10,000:

The system records the incoming payment against the appropriate customer wallet liability account.

When a customer places a ₦2,000 bet:

The system transfers the amount from available funds into the appropriate reserved or betting account.

When a customer wins:

The settlement engine calculates the amount payable and generates the corresponding accounting entries.

## **9.3 Financial Requirements**

* Every transaction has a unique reference.  
* Every transaction has a status.  
* Every transaction is auditable.  
* Every transaction is protected against duplicate processing.  
* Wallet balances are derived from or reconciled against ledger entries.  
* Failed transactions must be recoverable.  
* Reversals must create new accounting entries rather than deleting previous records.

# **10\. PAYMENT GATEWAY ARCHITECTURE**

Integrate approved payment providers.

Potential providers include Paystack and Flutterwave, subject to their current approval of the betting business.

## **Deposit Workflow**

```
CUSTOMER REQUESTS DEPOSIT
        |
        V
BACKEND CREATES PAYMENT REQUEST
        |
        V
PAYMENT PROVIDER PROCESSES PAYMENT
        |
        V
PROVIDER SENDS AUTHENTICATED WEBHOOK
        |
        V
BACKEND VALIDATES PAYMENT
        |
        V
CHECK TRANSACTION REFERENCE
        |
        V
VERIFY AMOUNT AND CURRENCY
        |
        V
CREDIT CUSTOMER LEDGER
        |
        V
UPDATE WALLET
        |
        V
SEND CONFIRMATION
```

## **Withdrawal Workflow**

```
CUSTOMER REQUESTS WITHDRAWAL
        |
        V
VERIFY CUSTOMER
        |
        V
CHECK AVAILABLE BALANCE
        |
        V
CHECK WITHDRAWAL LIMITS
        |
        V
APPLY FRAUD AND COMPLIANCE CHECKS
        |
        V
RESERVE WITHDRAWAL FUNDS
        |
        V
SUBMIT TO APPROVED PAYMENT PROVIDER
        |
        V
VERIFY PROVIDER RESPONSE
        |
        V
UPDATE TRANSACTION STATUS
        |
        V
FINALIZE OR REVERSE RESERVATION
        |
        V
NOTIFY CUSTOMER
```

Never mark a withdrawal as successful based only on a frontend response.

# **11\. AUTOMATIC SETTLEMENT ENGINE**

The settlement engine must be independent of the frontend.

It should receive verified sporting results and process accepted bets.

## **11.1 Settlement Process**

1. Receive sporting result.  
2. Validate provider and event references.  
3. Check event status.  
4. Identify affected betting markets.  
5. Determine winning selections.  
6. Calculate customer returns.  
7. Generate settlement records.  
8. Post financial ledger entries.  
9. Update bet status.  
10. Notify customers.

## **11.2 Settlement States**

Use controlled states:

```
PENDING
PROCESSING
WON
LOST
VOID
CANCELLED
SETTLED
REQUIRES_REVIEW
```

The exact state transitions should be formally defined.

## **11.3 Settlement Protection**

Implement:

* Duplicate settlement prevention.  
* Settlement reconciliation.  
* Result correction handling.  
* Market-specific settlement rules.  
* Audit trails.  
* Manual review workflows.

All manual corrections must require authorization and be recorded.

# **12\. REAL-TIME INFRASTRUCTURE**

ICZPLAY should use WebSockets for live updates.

Real-time updates should include:

* Live scores.  
* Odds changes.  
* Match status.  
* Market suspension.  
* Betting slip updates.  
* Wallet notifications.  
* Bet settlement notifications.

Use Redis for caching and distributing real-time events.

The frontend should automatically reconnect when network connectivity is interrupted.

Important: Real-time odds displayed to customers must be timestamped and validated again by the backend before a bet is accepted.

# **13\. ADMINISTRATIVE ARCHITECTURE**

Build ICZPLAY Admin as a separate administrative application.

It should communicate with the same backend through secured administrative APIs.

## **13.1 Admin Dashboard**

Display:

* Registered customers.  
* Active customers.  
* Total stakes.  
* Total payouts.  
* Deposits.  
* Withdrawals.  
* Gross gaming revenue.  
* Net gaming revenue.  
* Pending settlements.  
* Risk alerts.

## **13.2 Admin Modules**

```
ADMIN DASHBOARD
│
├── Customer Management
├── KYC Management
├── Sports Management
├── Competition Management
├── Events Management
├── Odds Monitoring
├── Market Management
├── Betting Management
├── Settlement Management
├── Wallet Management
├── Deposit Management
├── Withdrawal Management
├── Risk Management
├── Promotions
├── Referral Management
├── Customer Support
├── Reports and Analytics
├── Responsible Gambling
├── Employee Management
├── Permissions
├── Audit Logs
└── System Configuration
```

## **13.3 Role-Based Access Control**

Create administrative roles:

* Super Administrator.  
* Operations Manager.  
* Finance Manager.  
* Risk Manager.  
* Customer Support.  
* Compliance Officer.  
* Technical Administrator.

Each role should have clearly defined permissions.

Financial approval, account restrictions and settlement overrides must be controlled by appropriate permissions.

# **14\. MOBILE APPLICATION ARCHITECTURE**

Develop Android and iOS applications using React Native.

Both applications should connect to the same ICZPLAY backend.

Required features:

* Registration.  
* Login.  
* Customer dashboard.  
* Sports navigation.  
* Live betting.  
* Betting slip.  
* Wallet.  
* Deposits.  
* Withdrawals.  
* Betting history.  
* Notifications.  
* Customer support.  
* Account settings.

Use secure token storage and platform-specific security protections.

The mobile application must not contain its own independent betting or wallet logic.

All critical business operations must be processed by the backend.

# **15\. SECURITY ARCHITECTURE**

Security must be integrated into every layer.

Implement:

* HTTPS.  
* Secure password hashing.  
* Multi-factor authentication.  
* Role-based access control.  
* API rate limiting.  
* Input validation.  
* SQL injection prevention.  
* XSS protection.  
* CSRF protection where applicable.  
* Secure webhook verification.  
* Encryption of sensitive information.  
* Database backups.  
* Fraud monitoring.  
* Device and session monitoring.  
* Security event logging.

Conduct independent penetration testing before production launch.

Payment card information should be handled by appropriately certified payment providers rather than stored directly by ICZPLAY.

# **16\. RESPONSIBLE GAMBLING ARCHITECTURE**

Create a dedicated responsible-gambling service.

It must support:

* Age restrictions.  
* Deposit limits.  
* Stake limits.  
* Loss limits.  
* Time limits.  
* Self-exclusion.  
* Temporary account restrictions.  
* Permanent exclusion.  
* Account activity reports.

The backend must enforce these restrictions regardless of which device the customer uses.

# **17\. API ARCHITECTURE**

All applications should communicate with the backend through versioned APIs.

Example API structure:

```
/api/v1/auth
/api/v1/users
/api/v1/kyc
/api/v1/sports
/api/v1/competitions
/api/v1/events
/api/v1/markets
/api/v1/odds
/api/v1/betslip
/api/v1/bets
/api/v1/wallet
/api/v1/deposits
/api/v1/withdrawals
/api/v1/settlements
/api/v1/promotions
/api/v1/notifications
/api/v1/support
/api/v1/responsible-gambling
/api/v1/admin
```

Use Swagger/OpenAPI documentation.

All sensitive endpoints must require appropriate authentication and authorization.

# **18\. DEPLOYMENT ARCHITECTURE**

Recommended production infrastructure:

| Infrastructure | Purpose |
| ----- | ----- |
| AWS Application Load Balancer | Traffic distribution |
| AWS ECS or equivalent | Backend deployment |
| AWS RDS PostgreSQL | Managed database |
| AWS ElastiCache Redis | Caching |
| AWS S3 | File storage |
| CloudFront | Content delivery |
| AWS WAF | Web protection |
| CloudWatch | Infrastructure monitoring |
| GitHub Actions | Automated deployment |

For the initial development environment, Vercel can be used for the Next.js frontend.

The backend, financial services and database should be deployed separately with appropriate security controls.

## **Environment Separation**

Maintain three environments:

DEVELOPMENT

* Local development.  
* Test accounts.  
* Simulated data.

STAGING

* Integration testing.  
* Payment sandbox.  
* Sports API testing.  
* Financial testing.

PRODUCTION

* Approved live infrastructure.  
* Real customer accounts.  
* Authorized payment processing.  
* Production sports data.

Never use production customer information in development environments.

# **19\. MONITORING AND SYSTEM RELIABILITY**

ICZPLAY must have continuous system monitoring.

Monitor:

* API response times.  
* Database performance.  
* Failed transactions.  
* Payment webhooks.  
* Sports data availability.  
* Odds feed delays.  
* Betting acceptance failures.  
* Settlement errors.  
* Wallet discrepancies.  
* Application crashes.  
* Suspicious activity.

Implement automated alerts for critical failures.

Create documented backup and disaster recovery procedures.

Financial records must be reconciled regularly.

# **20\. DEVELOPMENT REPOSITORY STRUCTURE**

Use a monorepo to maintain the platform's shared codebase.

Recommended structure:

```
iczplay/
│
├── apps/
│   ├── web/
│   ├── admin/
│   ├── mobile/
│   └── api/
│
├── packages/
│   ├── shared-types/
│   ├── validation/
│   ├── api-client/
│   ├── ui-components/
│   └── configuration/
│
├── infrastructure/
│   ├── docker/
│   ├── aws/
│   ├── monitoring/
│   └── deployment/
│
├── documentation/
│   ├── architecture/
│   ├── api/
│   ├── database/
│   ├── security/
│   └── operations/
│
├── tests/
│   ├── integration/
│   ├── e2e/
│   └── performance/
│
└── README.md
```

This structure will make the project easier to maintain and expand.

# **21\. TESTING STRATEGY**

Every major system must undergo testing.

## **Unit Testing**

Test individual components:

* Odds calculations.  
* Potential winnings calculations.  
* Wallet operations.  
* Bet validation.  
* Settlement calculations.

## **Integration Testing**

Test interactions between:

* Betting engine and wallet.  
* Sports data and odds management.  
* Payment provider and wallet.  
* Settlement engine and ledger.  
* Backend and frontend.

## **End-to-End Testing**

Test complete customer journeys:

1. Register.  
2. Verify account.  
3. Log in.  
4. Browse matches.  
5. Select outcomes.  
6. Create betting slip.  
7. Place demo bet.  
8. Monitor bet.  
9. Receive settlement.  
10. View wallet update.

## **Financial Testing**

Test:

* Duplicate payments.  
* Failed payments.  
* Reversed payments.  
* Concurrent betting requests.  
* Duplicate settlements.  
* Incorrect withdrawal requests.  
* Ledger reconciliation.

No production deployment should occur until critical financial and security tests pass.

# **22\. DEVELOPMENT IMPLEMENTATION PHASES**

Develop ICZPLAY in the following order.

### **PHASE 1: FOUNDATION**

Build:

* Repository.  
* Website foundation.  
* Admin foundation.  
* Backend foundation.  
* Database.  
* Authentication.  
* User management.

### **PHASE 2: SPORTSBOOK**

Build:

* Sports categories.  
* Competitions.  
* Fixtures.  
* Sports data integration.  
* Odds management.  
* Betting markets.  
* Betting slip.

### **PHASE 3: BETTING ENGINE**

Build:

* Single betting.  
* Multiple betting.  
* Bet validation.  
* Stake management.  
* Bet records.  
* Bet history.  
* Demo settlement.

### **PHASE 4: WALLET**

Build:

* Customer wallets.  
* Double-entry ledger.  
* Demo deposits.  
* Demo withdrawals.  
* Transaction history.  
* Financial reconciliation.

### **PHASE 5: ADMINISTRATION**

Build:

* Admin dashboard.  
* User management.  
* Betting management.  
* Financial management.  
* Sports management.  
* Risk management.  
* Reports.

### **PHASE 6: ADVANCED SYSTEMS**

Build:

* Live betting.  
* Real-time odds.  
* Automatic settlement.  
* Notifications.  
* Customer support.  
* Responsible-gambling controls.

### **PHASE 7: MOBILE APPLICATIONS**

Build:

* Android.  
* iOS.  
* Push notifications.  
* Mobile wallet.  
* Mobile betting experience.

### **PHASE 8: PRODUCTION READINESS**

Complete:

* Security audits.  
* Performance testing.  
* Regulatory readiness.  
* Payment approval.  
* Infrastructure optimization.  
* Backup testing.  
* Disaster recovery testing.  
* Production deployment.

Real-money betting functionality must remain disabled until the appropriate gaming authorization and operational approvals are secured.

# **23\. PERFORMANCE AND SCALABILITY REQUIREMENTS**

ICZPLAY should be designed to accommodate:

* Growing customer registrations.  
* High concurrent traffic.  
* Large numbers of sporting events.  
* Frequent odds updates.  
* High-volume betting requests.  
* Concurrent financial transactions.  
* Live match activity.

Use caching for frequently accessed sporting information.

Use background workers for settlement, notifications and other asynchronous operations.

Keep financial processing transactional and strongly consistent.

Do not sacrifice wallet accuracy or bet acceptance integrity for speed.

# **24\. TECHNICAL ACCEPTANCE CRITERIA**

The development team must demonstrate that:

1. All frontend applications communicate with the actual backend.  
2. User registration works.  
3. Authentication works.  
4. KYC workflows work.  
5. Sports data integration works.  
6. Odds updates work.  
7. Betting slips work.  
8. Bet validation works.  
9. Demo bet placement works.  
10. Wallet accounting works.  
11. Deposit and withdrawal sandbox integrations work.  
12. Automatic demo settlement works.  
13. Admin operations work.  
14. Financial records are auditable.  
15. Responsible-gambling controls work.  
16. Security testing is completed.  
17. Mobile responsiveness works.  
18. Monitoring and backups work.

The platform must not use fake transactions, hardcoded betting results or frontend-only financial operations.

# **25\. FINAL ARCHITECTURAL DIRECTIVE**

ICZPLAY must be developed as an independent sportsbook technology platform.

The company must own its customer-facing applications, core backend, database, betting engine, financial ledger and administrative infrastructure.

External providers should supply specialized services through replaceable integrations.

The initial architecture should prioritize simplicity, financial integrity, security and maintainability while allowing future service separation as the business grows.

The system must be built in stages, with each module tested and documented before proceeding to the next stage.

**ICZPLAY — Built for the Game. Designed for the Future.**


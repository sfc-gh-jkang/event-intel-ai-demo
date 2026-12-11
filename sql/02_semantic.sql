USE WAREHOUSE EVENTINTEL_WH;
USE SCHEMA EVENTINTEL_DEMO.ANALYTICS;

CREATE OR REPLACE VIEW ACCOUNTS_V AS
SELECT ACCOUNT_ID, NAME AS ACCOUNT_NAME, SEGMENT, SIGNUP_DATE
FROM EVENTINTEL_DEMO.RAW.ACCOUNTS WHERE NOT IS_TEST;

CREATE OR REPLACE VIEW INVOICES_V AS
SELECT i.INVOICE_ID, i.ACCOUNT_ID, i.INVOICE_DATE,
  i.AMOUNT - i.DISCOUNT - i.REFUND AS NET_AMOUNT,
  IFF(MONTH(i.INVOICE_DATE) >= 2, YEAR(i.INVOICE_DATE), YEAR(i.INVOICE_DATE) - 1) AS FISCAL_YEAR,
  FLOOR(MOD(MONTH(i.INVOICE_DATE) - 2 + 12, 12) / 3) + 1 AS FISCAL_QUARTER,
  (i.INVOICE_DATE >= DATE '2025-12-10') AS IN_LAST_12_MONTHS
FROM EVENTINTEL_DEMO.RAW.INVOICES i JOIN ACCOUNTS_V a USING (ACCOUNT_ID)
WHERE i.STATUS = 'PAID';

CREATE OR REPLACE VIEW SALES_ACTIVITY_V AS
SELECT s.ACTIVITY_ID, s.ACCOUNT_ID, s.REP, s.ACTIVITY_TYPE, s.ACTIVITY_DATE,
  (s.ACTIVITY_DATE >= DATE '2026-09-11') AS IN_LAST_90_DAYS
FROM EVENTINTEL_DEMO.RAW.SALES_ACTIVITY s JOIN ACCOUNTS_V a USING (ACCOUNT_ID);

CREATE OR REPLACE VIEW SUPPORT_TICKETS_V AS
SELECT t.TICKET_ID, t.ACCOUNT_ID, t.OPENED_DATE, t.CATEGORY, t.STATUS
FROM EVENTINTEL_DEMO.RAW.SUPPORT_TICKETS t JOIN ACCOUNTS_V a USING (ACCOUNT_ID);

CREATE OR REPLACE VIEW EVENTS_V AS
SELECT EVENT_ID, NAME AS EVENT_NAME, DESCRIPTION, CATEGORY, CITY, COUNTRY, START_DATE, END_DATE, STATUS
FROM EVENTINTEL_DEMO.RAW.EVENTS;

CREATE OR REPLACE SEMANTIC VIEW REVENUE_SV
  TABLES (
    accounts AS EVENTINTEL_DEMO.ANALYTICS.ACCOUNTS_V PRIMARY KEY (ACCOUNT_ID)
      WITH SYNONYMS = ('customers','clients') COMMENT = 'Customer accounts of EventIntel. Test accounts are already excluded.',
    invoices AS EVENTINTEL_DEMO.ANALYTICS.INVOICES_V PRIMARY KEY (INVOICE_ID)
      WITH SYNONYMS = ('billing','revenue') COMMENT = 'Paid invoices only; void and test invoices are excluded. NET_AMOUNT is already after discounts and refunds.'
  )
  RELATIONSHIPS (invoices_to_accounts AS invoices (ACCOUNT_ID) REFERENCES accounts (ACCOUNT_ID))
  FACTS (invoices.net_amount_fact AS NET_AMOUNT COMMENT = 'Invoice amount after discount and refund, USD')
  DIMENSIONS (
    accounts.account_name AS ACCOUNT_NAME,
    accounts.segment AS SEGMENT WITH SYNONYMS = ('tier','customer segment') COMMENT = 'Enterprise, Mid-Market or SMB',
    invoices.invoice_date AS INVOICE_DATE,
    invoices.fiscal_year AS FISCAL_YEAR COMMENT = 'Fiscal year starts Feb 1. FY2026 = 2026-02-01 to 2027-01-31.',
    invoices.fiscal_quarter AS FISCAL_QUARTER COMMENT = 'Fiscal quarter 1-4 within the fiscal year; Q1 = Feb-Apr, Q3 = Aug-Oct.'
  )
  METRICS (
    invoices.net_revenue AS SUM(invoices.net_amount_fact) WITH SYNONYMS = ('revenue','sales','net sales') COMMENT = 'Official net revenue (Finance definition): paid invoices minus discounts and refunds, test accounts excluded.',
    invoices.finance_active_customers AS COUNT(DISTINCT CASE WHEN invoices.IN_LAST_12_MONTHS THEN invoices.ACCOUNT_ID END) WITH SYNONYMS = ('active customers','active accounts') COMMENT = 'Finance definition of active customer: at least one paid invoice in the last 12 months (as of 2026-12-10).',
    accounts.customer_count AS COUNT(DISTINCT accounts.ACCOUNT_ID) COMMENT = 'Number of real (non-test) customer accounts'
  )
  COMMENT = 'Revenue and billing for EventIntel customers. Finance definitions.';

CREATE OR REPLACE SEMANTIC VIEW SALES_SV
  TABLES (
    accounts AS EVENTINTEL_DEMO.ANALYTICS.ACCOUNTS_V PRIMARY KEY (ACCOUNT_ID) COMMENT = 'Customer accounts, test excluded',
    activity AS EVENTINTEL_DEMO.ANALYTICS.SALES_ACTIVITY_V PRIMARY KEY (ACTIVITY_ID) COMMENT = 'Sales touches (calls, emails, demos, meetings)',
    tickets AS EVENTINTEL_DEMO.ANALYTICS.SUPPORT_TICKETS_V PRIMARY KEY (TICKET_ID) COMMENT = 'Support tickets'
  )
  RELATIONSHIPS (
    activity_to_accounts AS activity (ACCOUNT_ID) REFERENCES accounts (ACCOUNT_ID),
    tickets_to_accounts AS tickets (ACCOUNT_ID) REFERENCES accounts (ACCOUNT_ID)
  )
  DIMENSIONS (
    accounts.segment AS SEGMENT,
    accounts.account_name AS ACCOUNT_NAME,
    activity.rep AS REP,
    activity.activity_type AS ACTIVITY_TYPE,
    activity.activity_date AS ACTIVITY_DATE,
    tickets.ticket_status AS STATUS COMMENT = 'open or closed',
    tickets.ticket_category AS CATEGORY
  )
  METRICS (
    activity.sales_active_customers AS COUNT(DISTINCT CASE WHEN activity.IN_LAST_90_DAYS THEN activity.ACCOUNT_ID END) WITH SYNONYMS = ('active customers','engaged customers') COMMENT = 'Sales definition of active customer: any sales activity in the last 90 days (as of 2026-12-10). Differs from the Finance definition.',
    activity.activity_count AS COUNT(activity.ACTIVITY_ID),
    tickets.ticket_count AS COUNT(tickets.TICKET_ID),
    tickets.open_ticket_count AS COUNT(CASE WHEN tickets.STATUS = 'open' THEN tickets.TICKET_ID END) COMMENT = 'Open support tickets'
  )
  COMMENT = 'Sales engagement and support. Sales definitions.';

-- COMPANIES holds several rows per real company (same name and domain, different COMPANY_ID).
-- One row per event and company, keyed by domain. Where duplicate records disagree on tier, the highest tier wins.
CREATE OR REPLACE VIEW EVENT_SPONSORS_V AS
SELECT s.EVENT_ID, c.DOMAIN AS COMPANY_DOMAIN, MAX(c.NAME) AS COMPANY_NAME,
  CASE MIN(CASE s.TIER WHEN 'Gold' THEN 1 WHEN 'Silver' THEN 2 ELSE 3 END) WHEN 1 THEN 'Gold' WHEN 2 THEN 'Silver' ELSE 'Bronze' END AS TIER
FROM EVENTINTEL_DEMO.RAW.EVENT_SPONSORS s JOIN EVENTINTEL_DEMO.RAW.COMPANIES c ON c.COMPANY_ID = s.COMPANY_ID
GROUP BY s.EVENT_ID, c.DOMAIN;

CREATE OR REPLACE SEMANTIC VIEW EVENTS_SV
  TABLES (
    events AS EVENTINTEL_DEMO.ANALYTICS.EVENTS_V PRIMARY KEY (EVENT_ID) WITH SYNONYMS = ('conferences','summits') COMMENT = 'Current events catalog. STATUS is UPCOMING or PAST.',
    sponsors AS EVENTINTEL_DEMO.ANALYTICS.EVENT_SPONSORS_V PRIMARY KEY (EVENT_ID, COMPANY_DOMAIN) WITH SYNONYMS = ('exhibitors','partners') COMMENT = 'One row per company sponsoring an event. A company is identified by its domain: the raw companies table repeats the same company under several ids.'
  )
  RELATIONSHIPS (
    sponsors_to_events AS sponsors (EVENT_ID) REFERENCES events (EVENT_ID)
  )
  DIMENSIONS (
    events.event_name AS EVENT_NAME,
    events.category AS CATEGORY WITH SYNONYMS = ('industry','topic area') COMMENT = 'Fintech, Healthcare, Cybersecurity, AI & Data, Marketing, Supply Chain, Climate, HR Tech',
    events.city AS CITY,
    events.country AS COUNTRY,
    events.start_date AS START_DATE,
    events.status AS STATUS COMMENT = 'UPCOMING or PAST',
    sponsors.company_name AS COMPANY_NAME WITH SYNONYMS = ('sponsor','sponsor name'),
    sponsors.company_domain AS COMPANY_DOMAIN COMMENT = 'Identifies the company. Count and rank sponsors by this, never by a company id.',
    sponsors.tier AS TIER WITH SYNONYMS = ('sponsorship level') COMMENT = 'Gold, Silver or Bronze. Where duplicate records disagree, the highest tier is used.'
  )
  METRICS (
    events.event_count AS COUNT(events.EVENT_ID) COMMENT = 'Number of events',
    sponsors.sponsoring_companies AS COUNT(DISTINCT sponsors.COMPANY_DOMAIN) WITH SYNONYMS = ('number of sponsors','sponsor count') COMMENT = 'Number of different companies, counted once however many events they sponsor',
    sponsors.sponsored_event_count AS COUNT(DISTINCT sponsors.EVENT_ID) WITH SYNONYMS = ('events sponsored') COMMENT = 'Number of different events'
  )
  COMMENT = 'Events catalog and sponsors for EventIntel. The deprecated EVENTS_LEGACY table is not used.';

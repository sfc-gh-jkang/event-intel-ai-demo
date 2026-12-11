/** SQL shown on screen. A test checks each line against sql/13_search_forecast.sql so the page cannot drift from what ran. */
export const SEARCH_SQL = `CREATE OR REPLACE CORTEX SEARCH SERVICE EVENTINTEL_EVENTS_SEARCH
  ON DESCRIPTION
  ATTRIBUTES CATEGORY, CITY, COUNTRY, STATUS, EVENT_NAME, START_DATE
  WAREHOUSE = EVENTINTEL_WH
  TARGET_LAG = '1 day'`;

export const FORECAST_SQL = `CREATE OR REPLACE SNOWFLAKE.ML.FORECAST REVENUE_BACKTEST_MODEL(
  INPUT_DATA => SYSTEM$REFERENCE('VIEW', 'EVENTINTEL_DEMO.ANALYTICS.REVENUE_TRAIN_V'), TIMESTAMP_COLNAME => 'MONTH', TARGET_COLNAME => 'NET_REVENUE');
CALL REVENUE_BACKTEST_MODEL!FORECAST(FORECASTING_PERIODS => 5, CONFIG_OBJECT => {'prediction_interval': 0.9});`;

export const FIND_PRESETS = [
  { q: 'Protecting a company from ransomware', note: 'No event uses these words.' },
  { q: 'How to hire and keep engineers', note: 'No event uses these words.' },
  { q: 'Machine learning for executives', note: 'The words appear, in the wrong events.' },
  { q: 'Reducing carbon emissions in manufacturing', note: 'Keywords do fine here.' },
];

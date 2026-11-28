export interface GoogleSheetsStatus {
  configured: boolean;
  spreadsheetIdConfigured: boolean;
  serviceAccountConfigured: boolean;
}

/**
 * Checks whether Google Sheets sync environment variables are configured.
 */
export function getGoogleSheetsStatus(): GoogleSheetsStatus {
  const spreadsheetIdConfigured = Boolean(
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim()
  );
  const serviceAccountConfigured = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim()
  );

  return {
    configured: spreadsheetIdConfigured && serviceAccountConfigured,
    spreadsheetIdConfigured,
    serviceAccountConfigured,
  };
}

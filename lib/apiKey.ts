// Helper to determine if an API key is genuinely configured
export function isApiKeyConfigured(apiKey: string | undefined): boolean {
  return Boolean(
    apiKey &&
    apiKey.trim() !== "" &&
    !apiKey.includes("your_") &&
    !apiKey.includes("placeholder") &&
    apiKey !== "undefined"
  );
}

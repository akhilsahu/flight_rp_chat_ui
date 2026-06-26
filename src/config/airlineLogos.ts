export const AIRLINE_LOGOS_BY_CODE: Record<string, string> = {
  '6E': '/images/airlines/indigo/logo.png',
  'AI': '/images/airlines/airindia/logo.png',
  'IX': '/images/airlines/airindiaexpress/logo.png',
  'QP': '/images/airlines/akasa/logo.png',
};

export function getAirlineLogoPath(airlineCodeOrName?: string | null): string | null {
  if (!airlineCodeOrName) return null;
  const code = airlineCodeOrName.trim().toUpperCase();
  return AIRLINE_LOGOS_BY_CODE[code] ?? null;
}


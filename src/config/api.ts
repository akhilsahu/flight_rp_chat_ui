export const API_CONFIG = {
  ROOT_URL: 'https://star-moderately-penguin.ngrok-free.app',
  ENDPOINTS: {
    AIRPORT_AUTOCOMPLETE: '/api/autocomplete/airport',
    FLIGHT_SEARCH_START: '/api/flight/start',
    FLIGHT_SEARCH_STREAM: '/api/flight/stream',
  },
  BOOKING_URLS: {
    IXIGO: 'https://www.ixigo.com/search/result/flight',
    MMT: 'https://www.makemytrip.com/flight/search',
  },
};

export const getAirportAutocompleteUrl = (query: string) => {
  return `${API_CONFIG.ROOT_URL}${API_CONFIG.ENDPOINTS.AIRPORT_AUTOCOMPLETE}?q=${encodeURIComponent(query)}`;
};

export const getFlightSearchStartUrl = (from: string, to: string, travelDate: string) => {
  const params = new URLSearchParams({
    from,
    to,
    travel_date: travelDate,
  });
  return `${API_CONFIG.ROOT_URL}${API_CONFIG.ENDPOINTS.FLIGHT_SEARCH_START}?${params.toString()}`;
};

export const getFlightSearchStreamUrl = (taskId: string) => {
  return `${API_CONFIG.ROOT_URL}${API_CONFIG.ENDPOINTS.FLIGHT_SEARCH_STREAM}/${taskId}`;
};

const formatDateForIxigo = (dateString: string): string => {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}${month}${year}`;
};

const formatDateForMMT = (dateString: string): string => {
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const getIxigoBookingUrl = (origin: string, destination: string, travelDate: string) => {
  const formattedDate = formatDateForIxigo(travelDate);
  return `${API_CONFIG.BOOKING_URLS.IXIGO}?from=${origin}&to=${destination}&date=${formattedDate}&adults=1&children=0&infants=0&class=e&source=Search+Form`;
};

export const getMMTBookingUrl = (origin: string, destination: string, travelDate: string) => {
  const formattedDate = formatDateForMMT(travelDate);
  return `${API_CONFIG.BOOKING_URLS.MMT}?itinerary=${origin}-${destination}-${formattedDate}&tripType=O&paxType=A-1_C-0_I-0&intl=false&cabinClass=E&lang=eng`;
};

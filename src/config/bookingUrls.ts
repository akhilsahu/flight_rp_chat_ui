export interface FlightBookingParams {
  from: string;
  to: string;
  departDate: string;
  cabinClass?: string;
  adults?: number;
  children?: number;
  infants?: number;
}

export const generateMMTBookingUrl = (params: FlightBookingParams): string => {
  const {
    from,
    to,
    departDate,
    cabinClass = 'E',
    adults = 1,
    children = 0,
    infants = 0,
  } = params;

  const extractIata = (value: string): string => {
    const match = value.match(/^([A-Z]{3})\s/);
    return match ? match[1] : value.substring(0, 3).toUpperCase();
  };

  const fromCode = extractIata(from);
  const toCode = extractIata(to);

  const formatDate = (date: string): string => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${year}${month}${day}`;
  };

  const formattedDate = formatDate(departDate);

  const flightData = {
    c: cabinClass,
    p: `A-${adults}_C-${children}_I-${infants}`,
    t: '',
    s: `${fromCode}-${toCode}-${formattedDate}`,
    ItineraryId: `${fromCode}-${toCode}-${departDate.split('-').reverse().join('/')}`,
    TripType: 'O',
    PaxType: `A-${adults}_C-${children}_I-${infants}`,
    Intl: false,
    CabinClass: cabinClass,
    Ccde: 'in',
    Pft: '',
    Pafs: '',
    ForwardFlowRequired: true,
    CmpId: '',
  };

  const base64String = btoa(JSON.stringify(flightData));

  const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const uuid = generateUUID();

  const baseUrl = 'https://www.makemytrip.com/flight/reviewDetails/';
  const queryParams = new URLSearchParams({
    itineraryId: '99bc97c6f25232001a95e2d40eb2e15733b86946',
    cur: 'INR',
    ccde: 'IN',
    cmp: 'SEM|D|DF|G|Brand|Brand-BrandExact_DT|B_M_Makemytrip_Search_Exact|RSA',
    crId: uuid,
    rKey: '',
    userCurrency: 'INR',
    xflt: `${base64String}==`,
  });

  return `${baseUrl}?${queryParams.toString()}`;
};

export const generateIxigoBookingUrl = (params: FlightBookingParams): string => {
  const { from, to, departDate } = params;

  const extractIata = (value: string): string => {
    const match = value.match(/^([A-Z]{3})\s/);
    return match ? match[1] : value.substring(0, 3).toUpperCase();
  };

  const fromCode = extractIata(from);
  const toCode = extractIata(to);

  const formatDate = (date: string): string => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formattedDate = formatDate(departDate);

  return `https://www.ixigo.com/search/result/flight?from=${fromCode}&to=${toCode}&date=${formattedDate}&returnDate=&adults=1&children=0&infants=0&class=e`;
};

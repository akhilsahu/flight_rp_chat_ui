import { X, Plane, Clock, MapPin } from 'lucide-react';
import { createPortal } from 'react-dom';
import { FlightData } from '../types/flight';
import { getSourceColor, getSourceDisplayName } from '../config/sourceColors';
import { generateMMTBookingUrl, generateIxigoBookingUrl } from '../config/bookingUrls';

interface FlightDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  flightNo: string;
  flightDetails: FlightData;
  sourcePrices: Array<{ source: string; price: string; rawPrice: number; offers: string | null }>;
  searchData?: {
    from: string;
    to: string;
    departDate: string;
  };
}

export default function FlightDetailsModal({
  isOpen,
  onClose,
  flightNo,
  flightDetails,
  sourcePrices,
  searchData,
}: FlightDetailsModalProps) {
  console.log("flights Details:",flightDetails)
  if (!isOpen) return null;

  const stops = flightDetails.Layover_City ? '1 Stop' : 'Non-stop';
  const duration = flightDetails.Duration || flightDetails.Layover_Duration || 'N/A';

  const getBookingUrl = (source: string): string | null => {
    if (!searchData) return null;

    const sourceLower = source.toLowerCase();
    const { from, to, departDate } = searchData;

    if (sourceLower === 'ixigo') {
      return generateIxigoBookingUrl({ from, to, departDate });
    } else if (sourceLower === 'mmt' || sourceLower === 'makemytrip') {
      return generateMMTBookingUrl({ from, to, departDate });
    } else if (sourceLower === 'cleartrip') {
      return 'cleartrip';
    }

    return null;
  };

  const handleBookingClick = async (source: string) => {
    const sourceLower = source.toLowerCase();

    if (sourceLower === 'cleartrip') {
      try {
        if (!flightDetails.navigation_details?.search_id || !flightDetails.navigation_details?.data_id || !flightDetails.navigation_details?.travel_option_id || !flightDetails.navigation_details?.fare_id) {
          console.error('Missing required ClearTrip parameters');
          return;
        }

        if (!searchData) {
          console.error('Search data is required');
          return;
        }

        const params = new URLSearchParams({
          search_id: flightDetails.navigation_details.search_id,
          data_id: flightDetails.navigation_details.data_id,
          travel_option_id: flightDetails.navigation_details.travel_option_id,
          fare_id: flightDetails.navigation_details.fare_id,
          price: String(flightDetails.Price),
          origin: searchData.from.split(' ')[0].toUpperCase(),
          destination: searchData.to.split(' ')[0].toUpperCase(),
          depart_date: searchData.departDate,
          cabin_type: 'ECONOMY',
        });

        const response = await fetch(`https://star-moderately-penguin.ngrok-free.app/api/flight/navigate/cleartrip?${params.toString()}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': '69420',
          },
        });

        const data = await response.json();
        console.log("data======",data)

        if (data.data.itineraryId) {
          const bookingUrl = `https://www.cleartrip.com/flights/itinerary/${data.data.itineraryId}/info`;
          window.open(bookingUrl, '_blank', 'noopener,noreferrer');
        } else {
          console.error('Failed to get itinerary ID from ClearTrip');
        }
      } catch (error) {
        console.error('Error handling ClearTrip booking:', error);
      }
    } else {
      const url = getBookingUrl(source);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const formatArrivalTime = (timeString: string) => {
    const match = timeString.match(/^(.*?)(\+1\s*Day)$/i);
    if (match) {
      return (
        <>
          {match[1].trim()}
          <sup className="text-xs text-red-600 ml-1">+1 Day</sup>
        </>
      );
    }
    return timeString;
  };

  return createPortal(
    <div className="fixed inset-x-0 top-0 bottom-24 z-[9999] flex items-center justify-center bg-black bg-opacity-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-slate-700 dark:to-slate-800 text-white p-3 rounded-t-2xl flex justify-between items-center z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
              <Plane className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">{flightDetails.Airline}</h2>
              <p className="text-xs text-blue-100">{flightNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full flex items-center justify-center transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-slate-700 dark:to-slate-600 rounded-lg p-3 border border-blue-200 dark:border-slate-600">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex-1">
                <p className="text-slate-600 dark:text-slate-400 font-semibold mb-0.5">Departure</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{flightDetails.Departure_Time}</p>
                <p className="text-slate-700 dark:text-slate-300 font-medium">{flightDetails.Departure_City}</p>
              </div>

              <div className="flex flex-col items-center px-2 min-w-[80px]">
                <p className="text-slate-600 dark:text-slate-400 font-semibold mb-1">{duration}</p>
                <div className="relative w-full">
                  <div className="h-px bg-slate-400 dark:bg-slate-500 w-full"></div>
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <Plane className="w-3 h-3 text-blue-600 dark:text-cyan-400 rotate-90" />
                  </div>
                </div>
                <p className="text-slate-700 dark:text-slate-300 font-semibold mt-1">{stops}</p>
                {flightDetails.Layover_City && (
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">via {flightDetails.Layover_City}</p>
                )}
              </div>

              <div className="flex-1 text-right">
                <p className="text-slate-600 dark:text-slate-400 font-semibold mb-0.5">Arrival</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{formatArrivalTime(flightDetails.Arrival_Time)}</p>
                <p className="text-slate-700 dark:text-slate-300 font-medium">{flightDetails.Arrival_City}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-3">Price Comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse table-fixed">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-500 to-cyan-500">
                    {sourcePrices.map(({ source }, idx) => {
                      const displayName = getSourceDisplayName(source);
                      const sourceLower = source.toLowerCase();

                      let logoPath = null;
                      if (sourceLower === 'ixigo') {
                        logoPath = '/images/ixigo.png';
                      } else if (sourceLower === 'mmt' || sourceLower === 'makemytrip') {
                        logoPath = '/images/mmt.png';
                      }

                      return (
                        <th
                          key={source}
                          className={`text-center text-white font-bold text-sm px-4 py-3 ${idx < sourcePrices.length - 1 ? 'border-r-2 border-white border-opacity-20' : ''}`}
                        >
                          <div className="flex flex-col items-center gap-2">
                            {logoPath ? (
                              <img
                                src={logoPath}
                                alt={displayName}
                                className="h-10 w-10 object-contain"
                              />
                            ) : (
                              <div className="h-10 w-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                                <span className="text-white font-bold text-lg">{displayName.charAt(0)}</span>
                              </div>
                            )}
                            {!logoPath && <span className="text-xs">{displayName}</span>}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-white dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                    {sourcePrices.map(({ source, price }, idx) => (
                      <td
                        key={`price-${source}`}
                        className={`px-4 py-4 text-center ${idx < sourcePrices.length - 1 ? 'border-r border-slate-200 dark:border-slate-600' : ''}`}
                      >
                        <span className="font-bold text-lg text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {price || 'N/A'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    {sourcePrices.map(({ source, offers }, idx) => (
                      <td
                        key={`offers-${source}`}
                        className={`px-4 py-3 text-center ${offers ? 'bg-gradient-to-br from-green-100 to-emerald-200 dark:from-green-900 dark:to-emerald-900' : 'bg-slate-50 dark:bg-slate-700'} ${idx < sourcePrices.length - 1 ? 'border-r border-slate-200 dark:border-slate-600' : ''}`}
                      >
                        {offers ? (
                          <span className="text-green-900 dark:text-green-200 text-xs font-bold leading-relaxed block">
                            {offers}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 text-xs font-medium">No offers</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-white dark:bg-slate-700">
                    {sourcePrices.map(({ source }, idx) => {
                      const hasBookingUrl = getBookingUrl(source) !== null;
                      const isCleartrip = source.toLowerCase() === 'cleartrip';
                      return (
                        <td
                          key={`book-${source}`}
                          className={`px-4 py-4 text-center ${idx < sourcePrices.length - 1 ? 'border-r border-slate-200 dark:border-slate-600' : ''}`}
                        >
                          {hasBookingUrl ? (
                            <button
                              onClick={() => handleBookingClick(source)}
                              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold text-sm px-6 py-2 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={isCleartrip && (!flightDetails.navigation_details?.search_id || !flightDetails.navigation_details?.data_id || !flightDetails.navigation_details?.travel_option_id || !flightDetails.navigation_details?.fare_id)}
                            >
                              Book Now
                            </button>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 text-xs font-medium">Not Available</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {(flightDetails.Baggage || flightDetails.Cabin_Baggage) && (
            <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-3 border border-slate-200 dark:border-slate-600">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">Baggage</h3>
              <div className="space-y-1 text-xs">
                {flightDetails.Baggage && (
                  <p className="text-slate-700 dark:text-slate-300"><span className="font-semibold">Check-in:</span> {flightDetails.Baggage}</p>
                )}
                {flightDetails.Cabin_Baggage && (
                  <p className="text-slate-700 dark:text-slate-300"><span className="font-semibold">Cabin:</span> {flightDetails.Cabin_Baggage}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

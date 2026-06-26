import { useState, useEffect, useRef, useMemo } from 'react';
import { Plane, Clock, ChevronDown } from 'lucide-react';
import { getAirlineLogoPath } from '../config/airlineLogos';
import FlightSearchCard, { SearchData } from './FlightSearchCard';
import { startFlightSearch, streamFlightResults } from '../utils/flightSearch';
import { ClubbedFlightData, FlightData } from '../types/flight';
import { getSourceColor, getSourceDisplayName } from '../config/sourceColors';
import FlightDetailsModal from './FlightDetailsModal';

interface SearchResultsProps {
  searchData: SearchData;
  chatVisible: boolean;
  onEditSearch: () => void;
  onSearch: (searchData: SearchData) => void;
}

type SortOption = 'cheapest' | 'earliest' | 'fastest';

interface FilterState {
  stops: {
    nonStop: boolean;
    oneStop: boolean;
  };
  priceRange: {
    min: number;
    max: number;
  };
  airlines: string[];
  departureTime: {
    earlyMorning: boolean;
    morning: boolean;
    afternoon: boolean;
    evening: boolean;
  };
}

export default function SearchResults({ searchData, chatVisible, onSearch }: SearchResultsProps) {
  const [selectedFlights, setSelectedFlights] = useState<string[]>([]);
  const [flights, setFlights] = useState<ClubbedFlightData>({});
  const [isLoading, setIsLoading] = useState(true);
  const [searchProgress, setSearchProgress] = useState<string>('Initializing search...');
  const [error, setError] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('cheapest');
  const [filters, setFilters] = useState<FilterState>({
    stops: { nonStop: false, oneStop: false },
    priceRange: { min: 0, max: 50000 },
    airlines: [],
    departureTime: { earlyMorning: false, morning: false, afternoon: false, evening: false },
  });
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [hasStaleData, setHasStaleData] = useState(false);
  const [modalData, setModalData] = useState<{
    flightNo: string;
    flightDetails: FlightData;
    sourcePrices: Array<{ source: string; price: string; rawPrice: number; offers: string | null }>;
  } | null>(null);
  const eventSourceRef = useRef<{ close: () => void } | null>(null);
  const isSearchingRef = useRef(false);
  const timerIntervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const extractIata = (value: string): string => {
    const match = value.match(/^([A-Z]{3})\s/);
    return match ? match[1] : value.substring(0, 3).toUpperCase();
  };

  const mergeFlightData = (prev: ClubbedFlightData, incoming: ClubbedFlightData): ClubbedFlightData => {
    const merged = { ...prev };

    Object.entries(incoming).forEach(([flightNo, sources]) => {
      if (merged[flightNo]) {
        merged[flightNo] = {
          ...merged[flightNo],
          ...sources
        };
      } else {
        merged[flightNo] = sources;
      }
    });

    return merged;
  };

  const startTimer = () => {
    startTimeRef.current = Date.now();
    setElapsedTime(0);

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    timerIntervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsedTime(elapsed);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const fromIata = extractIata(searchData.from);
    const toIata = extractIata(searchData.to);

    if (!fromIata || !toIata || !searchData.departDate) {
      setError('Invalid search parameters');
      setIsLoading(false);
      return;
    }

    if (isSearchingRef.current) {
      return;
    }

    const performSearch = async () => {
      try {
        isSearchingRef.current = true;
        setIsLoading(true);
        setError(null);
        setFlights({});
        setHasStaleData(false);
        startTimer();

        const response = await startFlightSearch(fromIata, toIata, searchData.departDate);

        if (response.stale_data && Object.keys(response.stale_data).length > 0) {
          setFlights(response.stale_data);
          setHasStaleData(true);
          setSearchProgress('Loading fresh results...');
        }

        eventSourceRef.current = streamFlightResults(
          response.task_id,
          (event) => {
            if (event.status) {
              setSearchProgress(event.status);
            }
            if (event.results) {
              setFlights((prev) => mergeFlightData(prev, event.results as ClubbedFlightData));
              setHasStaleData(false);
            }
            if (event.data) {
              setFlights((prev) => mergeFlightData(prev, event.data as ClubbedFlightData));
              setHasStaleData(false);
            }
            if (event.done) {
              stopTimer();
            }
          },
          () => {
            setIsLoading(false);
            setSearchProgress('Search complete');
            setHasStaleData(false);
            isSearchingRef.current = false;
            stopTimer();
          },
          (err) => {
            setError(err.message);
            setIsLoading(false);
            setHasStaleData(false);
            isSearchingRef.current = false;
            stopTimer();
          }
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed');
        setIsLoading(false);
        isSearchingRef.current = false;
        stopTimer();
      }
    };

    performSearch();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      stopTimer();
      isSearchingRef.current = false;
    };
  }, [searchData.from, searchData.to, searchData.departDate]);

  const toggleFlightSelection = (flightNo: string) => {
    setSelectedFlights((prev) => {
      if (prev.includes(flightNo)) {
        return prev.filter((id) => id !== flightNo);
      } else {
        return [...prev, flightNo];
      }
    });
  };

  const getSourcePrices = (sources: Record<string, FlightData[] | FlightData>): Array<{ source: string; price: string; rawPrice: number; offers: string | null }> => {
    const prices: Array<{ source: string; price: string; rawPrice: number; offers: string | null }> = [];

    Object.entries(sources).forEach(([source, flightData]) => {
      let flight: FlightData | null = null;

      if (Array.isArray(flightData) && flightData.length > 0) {
        flight = flightData[0];
      } else if (!Array.isArray(flightData) && flightData) {
        flight = flightData;
      }

      if (flight && flight.Price !== null && flight.Price !== undefined) {
        const priceStr = String(flight.Price);
        const rawPrice = parseFloat(priceStr.replace(/[^\d.]/g, ''));
        prices.push({
          source,
          price: priceStr,
          rawPrice,
          offers: flight.Offers || null
        });
      }
    });

    return prices.sort((a, b) => a.rawPrice - b.rawPrice);
  };

  const getFlightDetails = (sources: Record<string, FlightData[] | FlightData>): FlightData => {
    for (const value of Object.values(sources)) {
      if (Array.isArray(value) && value.length > 0) {
        return value[0];
      } else if (!Array.isArray(value) && value) {
        return value;
      }
    }
    return {} as FlightData;
  };

  const parseTimeToMinutes = (time: string): number => {
    const match = time.match(/(\d+):(\d+)/);
    if (match) {
      return parseInt(match[1]) * 60 + parseInt(match[2]);
    }
    return 0;
  };

  const parseDuration = (duration: string): number => {
    const hours = duration.match(/(\d+)\s*h/);
    const minutes = duration.match(/(\d+)\s*m/);
    return (hours ? parseInt(hours[1]) * 60 : 0) + (minutes ? parseInt(minutes[1]) : 0);
  };

  const getTimeCategory = (time: string): string => {
    const minutes = parseTimeToMinutes(time);
    const hours = Math.floor(minutes / 60);
    if (hours >= 0 && hours < 6) return 'earlyMorning';
    if (hours >= 6 && hours < 12) return 'morning';
    if (hours >= 12 && hours < 18) return 'afternoon';
    return 'evening';
  };

  const availableAirlines = useMemo(() => {
    const airlines = new Set<string>();
    Object.values(flights).forEach(sources => {
      const details = getFlightDetails(sources);
      if (details.Airline) airlines.add(details.Airline);
    });
    return Array.from(airlines);
  }, [flights]);

  const filteredAndSortedFlights = useMemo(() => {
    let flightList = Object.entries(flights).map(([flightNo, sources]) => {
      const details = getFlightDetails(sources);
      const prices = getSourcePrices(sources);
      const cheapestPrice = prices.length > 0 ? prices[0].rawPrice : Infinity;
      const stops = details.Layover_City ? 1 : 0;
      const departureMinutes = parseTimeToMinutes(details.Departure_Time || '00:00');
      const duration = parseDuration(details.Duration || details.Layover_Duration || '0h 0m');

      return {
        flightNo,
        sources,
        details,
        prices,
        cheapestPrice,
        stops,
        departureMinutes,
        duration,
      };
    });

    flightList = flightList.filter(flight => {
      if (filters.stops.nonStop && flight.stops !== 0) return false;
      if (filters.stops.oneStop && flight.stops !== 1) return false;
      if (filters.stops.nonStop || filters.stops.oneStop) {
        if (!filters.stops.nonStop && flight.stops === 0) return false;
        if (!filters.stops.oneStop && flight.stops === 1) return false;
      }

      if (flight.cheapestPrice < filters.priceRange.min || flight.cheapestPrice > filters.priceRange.max) {
        return false;
      }

      if (filters.airlines.length > 0 && !filters.airlines.includes(flight.details.Airline)) {
        return false;
      }

      const timeCategory = getTimeCategory(flight.details.Departure_Time || '00:00');
      const hasTimeFilter = Object.values(filters.departureTime).some(v => v);
      if (hasTimeFilter && !filters.departureTime[timeCategory as keyof typeof filters.departureTime]) {
        return false;
      }

      return true;
    });

    flightList.sort((a, b) => {
      if (sortBy === 'cheapest') {
        return a.cheapestPrice - b.cheapestPrice;
      } else if (sortBy === 'earliest') {
        return a.departureMinutes - b.departureMinutes;
      } else if (sortBy === 'fastest') {
        return a.duration - b.duration;
      }
      return 0;
    });

    return flightList;
  }, [flights, sortBy, filters]);

  const formatArrivalTime = (timeString: string) => {
    const match = timeString.match(/^(.*?)(\+1\s*Day)$/i);
    if (match) {
      return (
        <>
          {match[1].trim()}
          <sup className="text-[8px] text-red-600 ml-0.5 font-normal">{match[2]}</sup>
        </>
      );
    }
    return timeString;
  };

  return (
    <div
      className={`transition-all duration-500 ease-in-out ${
        chatVisible ? 'transform -translate-y-24 opacity-90' : ''
      }`}
    >
      <div className="bg-gradient-to-br from-orange-50 via-pink-50 to-rose-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 pt-20 pb-6 px-4">
        <div className="max-w-7xl mx-auto">
          <FlightSearchCard
            isCollapsed={false}
            onToggle={() => {}}
            onSearch={onSearch}
            initialData={searchData}
            compact={true}
          />

          <div className="flex gap-6">
            <div className="hidden lg:block w-64 space-y-3">
              <div className="bg-gradient-to-br from-white to-blue-50 dark:from-slate-800 dark:to-slate-700 rounded-xl shadow-lg p-3.5 border-2 border-blue-200 dark:border-slate-600">
                <h3 className="font-bold text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-cyan-400 dark:to-teal-400 bg-clip-text mb-3 text-sm">Filter by</h3>

                <div className="mb-3">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Stops</h4>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.stops.nonStop}
                      onChange={(e) => setFilters({ ...filters, stops: { ...filters.stops, nonStop: e.target.checked } })}
                    />
                    <span>Non-stop</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.stops.oneStop}
                      onChange={(e) => setFilters({ ...filters, stops: { ...filters.stops, oneStop: e.target.checked } })}
                    />
                    <span>1 Stop</span>
                  </label>
                </div>

                <div className="mb-3">
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Departure Time</h4>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.departureTime.earlyMorning}
                      onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, earlyMorning: e.target.checked } })}
                    />
                    <span>Early Morning (12 AM - 6 AM)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.departureTime.morning}
                      onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, morning: e.target.checked } })}
                    />
                    <span>Morning (6 AM - 12 PM)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.departureTime.afternoon}
                      onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, afternoon: e.target.checked } })}
                    />
                    <span>Afternoon (12 PM - 6 PM)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded cursor-pointer"
                      checked={filters.departureTime.evening}
                      onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, evening: e.target.checked } })}
                    />
                    <span>Evening (6 PM - 12 AM)</span>
                  </label>
                </div>

                {availableAirlines.length > 0 && (
                  <div className="mb-3">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Airlines</h4>
                    {availableAirlines.map((airline) => (
                      <label key={airline} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded cursor-pointer"
                          checked={filters.airlines.includes(airline)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFilters({ ...filters, airlines: [...filters.airlines, airline] });
                            } else {
                              setFilters({ ...filters, airlines: filters.airlines.filter(a => a !== airline) });
                            }
                          }}
                        />
                        <span>{airline}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Price Range</h4>
                  <input
                    type="range"
                    min="0"
                    max="50000"
                    step="500"
                    value={filters.priceRange.max}
                    onChange={(e) => setFilters({ ...filters, priceRange: { ...filters.priceRange, max: parseInt(e.target.value) } })}
                    className="w-full cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 font-medium mt-1">
                    <span>₹0</span>
                    <span>₹{filters.priceRange.max.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={() => setFilters({
                    stops: { nonStop: false, oneStop: false },
                    priceRange: { min: 0, max: 50000 },
                    airlines: [],
                    departureTime: { earlyMorning: false, morning: false, afternoon: false, evening: false },
                  })}
                  className="w-full mt-3 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-400 hover:to-pink-400 rounded-lg transition-all shadow-md hover:shadow-lg"
                >
                  Clear All Filters
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                    {isLoading ? searchProgress : `${filteredAndSortedFlights.length} Flights Found`}
                  </h2>
                  {hasStaleData && isLoading && (
                    <span className="text-xs font-bold text-orange-900 bg-gradient-to-r from-yellow-300 to-orange-300 px-2 py-1 rounded-lg border-2 border-orange-400 shadow-md animate-pulse">
                      Showing cached results
                    </span>
                  )}
                  {isLoading && (
                    <span className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {formatTime(elapsedTime)}
                    </span>
                  )}
                  <button
                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                    className="lg:hidden px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-600 transition-colors flex items-center gap-1"
                  >
                    Filters
                    <ChevronDown className={`w-3 h-3 transition-transform ${showMobileFilters ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setSortBy('cheapest')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      sortBy === 'cheapest'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg ring-2 ring-teal-300'
                        : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-2 border-slate-300 dark:border-slate-600 hover:bg-gradient-to-r hover:from-emerald-100 hover:to-teal-100 hover:border-teal-400'
                    }`}
                  >
                    Cheapest
                  </button>
                  <button
                    onClick={() => setSortBy('earliest')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      sortBy === 'earliest'
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg ring-2 ring-orange-300'
                        : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-2 border-slate-300 dark:border-slate-600 hover:bg-gradient-to-r hover:from-orange-100 hover:to-amber-100 hover:border-orange-400'
                    }`}
                  >
                    Earliest
                  </button>
                  <button
                    onClick={() => setSortBy('fastest')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                      sortBy === 'fastest'
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg ring-2 ring-cyan-300'
                        : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-2 border-slate-300 dark:border-slate-600 hover:bg-gradient-to-r hover:from-blue-100 hover:to-cyan-100 hover:border-cyan-400'
                    }`}
                  >
                    Fastest
                  </button>
                </div>
              </div>

              {showMobileFilters && (
                <div className="lg:hidden bg-gradient-to-br from-white to-blue-50 dark:from-slate-800 dark:to-slate-700 rounded-xl shadow-lg p-3.5 mb-3 border-2 border-blue-200 dark:border-slate-600">
                  <h3 className="font-bold text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-cyan-400 dark:to-teal-400 bg-clip-text mb-3 text-sm">Filter by</h3>

                  <div className="mb-3">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Stops</h4>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.stops.nonStop}
                        onChange={(e) => setFilters({ ...filters, stops: { ...filters.stops, nonStop: e.target.checked } })}
                      />
                      <span>Non-stop</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.stops.oneStop}
                        onChange={(e) => setFilters({ ...filters, stops: { ...filters.stops, oneStop: e.target.checked } })}
                      />
                      <span>1 Stop</span>
                    </label>
                  </div>

                  <div className="mb-3">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Departure Time</h4>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.departureTime.earlyMorning}
                        onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, earlyMorning: e.target.checked } })}
                      />
                      <span>Early Morning (12 AM - 6 AM)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.departureTime.morning}
                        onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, morning: e.target.checked } })}
                      />
                      <span>Morning (6 AM - 12 PM)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.departureTime.afternoon}
                        onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, afternoon: e.target.checked } })}
                      />
                      <span>Afternoon (12 PM - 6 PM)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        className="rounded cursor-pointer"
                        checked={filters.departureTime.evening}
                        onChange={(e) => setFilters({ ...filters, departureTime: { ...filters.departureTime, evening: e.target.checked } })}
                      />
                      <span>Evening (6 PM - 12 AM)</span>
                    </label>
                  </div>

                  {availableAirlines.length > 0 && (
                    <div className="mb-3">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Airlines</h4>
                      {availableAirlines.map((airline) => (
                        <label key={airline} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mb-1 cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded cursor-pointer"
                            checked={filters.airlines.includes(airline)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFilters({ ...filters, airlines: [...filters.airlines, airline] });
                              } else {
                                setFilters({ ...filters, airlines: filters.airlines.filter(a => a !== airline) });
                              }
                            }}
                          />
                          <span>{airline}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mb-1.5">Price Range</h4>
                    <input
                      type="range"
                      min="0"
                      max="50000"
                      step="500"
                      value={filters.priceRange.max}
                      onChange={(e) => setFilters({ ...filters, priceRange: { ...filters.priceRange, max: parseInt(e.target.value) } })}
                      className="w-full cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 font-medium mt-1">
                      <span>₹0</span>
                      <span>₹{filters.priceRange.max.toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setFilters({
                      stops: { nonStop: false, oneStop: false },
                      priceRange: { min: 0, max: 50000 },
                      airlines: [],
                      departureTime: { earlyMorning: false, morning: false, afternoon: false, evening: false },
                    })}
                    className="w-full mt-3 px-3 py-2 text-xs font-bold text-white bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-400 hover:to-pink-400 rounded-lg transition-all shadow-md hover:shadow-lg"
                  >
                    Clear All Filters
                  </button>
                </div>
              )}

              {isLoading && filteredAndSortedFlights.length === 0 && (
                <div className="bg-gradient-to-br from-blue-50 to-cyan-100 dark:from-slate-800 dark:to-slate-700 rounded-xl shadow-xl p-6 text-center border-2 border-blue-300 dark:border-cyan-600">
                  <Clock className="w-10 h-10 text-cyan-600 dark:text-cyan-400 animate-spin mx-auto mb-3" />
                  <p className="text-slate-900 dark:text-slate-100 font-bold text-lg">{searchProgress}</p>
                  <p className="text-cyan-700 dark:text-cyan-400 text-sm mt-1.5 font-semibold">Elapsed time: {formatTime(elapsedTime)}</p>
                </div>
              )}

              {error && (
                <div className="bg-gradient-to-br from-red-100 to-rose-200 dark:from-red-900 dark:to-rose-900 border-4 border-red-500 dark:border-red-600 rounded-xl p-4 text-center shadow-xl">
                  <p className="text-red-900 dark:text-red-100 font-bold text-lg">{error}</p>
                </div>
              )}

              {!isLoading && filteredAndSortedFlights.length === 0 && Object.keys(flights).length > 0 && (
                <div className="bg-gradient-to-br from-orange-50 to-amber-100 dark:from-slate-800 dark:to-slate-700 rounded-xl shadow-lg p-6 text-center border-2 border-orange-300 dark:border-orange-600">
                  <p className="text-slate-900 dark:text-slate-100 font-bold text-lg">No flights match your filters</p>
                  <p className="text-orange-700 dark:text-orange-400 text-sm mt-1.5 font-semibold">Try adjusting your filters to see more results</p>
                </div>
              )}

              {filteredAndSortedFlights.map(({ flightNo, sources, details: flightDetails, prices: sourcePrices }) => {
                if (!sources || typeof sources !== 'object') {
                  return null;
                }

                const isSelected = selectedFlights.includes(flightNo);

                if (!flightDetails || !flightDetails.Departure_Time) {
                  return null;
                }

                const stops = flightDetails.Layover_City ? '1 Stop' : 'Non-stop';
                const duration = flightDetails.Duration || flightDetails.Layover_Duration || 'N/A';

                const airlineColors = [
                  'from-blue-500 to-cyan-500',
                  'from-emerald-500 to-teal-500',
                  'from-orange-500 to-amber-500',
                  'from-pink-500 to-rose-500',
                  'from-red-500 to-orange-500',
                  'from-teal-500 to-blue-500',
                ];
                const colorIndex = flightNo.charCodeAt(0) % airlineColors.length;
                const gradient = airlineColors[colorIndex];
                const airlineLogoPath = getAirlineLogoPath(flightDetails.Airline);

                return (
                  <div
                    key={flightNo}
                    onClick={() => toggleFlightSelection(flightNo)}
                    className={`bg-gradient-to-br from-white to-blue-50 dark:from-slate-800 dark:to-slate-700 rounded-xl shadow-md hover:shadow-2xl transition-all duration-200 p-3 cursor-pointer border-2 overflow-hidden ${
                      isSelected ? 'border-cyan-500 bg-gradient-to-br from-cyan-50 to-blue-100 dark:from-cyan-900 dark:to-blue-900 ring-4 ring-cyan-200 dark:ring-cyan-600' : 'border-blue-200 dark:border-slate-600 hover:border-cyan-400 dark:hover:border-cyan-500'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full overflow-hidden bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                          {airlineLogoPath ? (
                            <img
                              src={airlineLogoPath}
                              alt={flightDetails.Airline}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Plane className="w-3.5 h-3.5 text-white" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{flightDetails.Airline}</p>
                          <p className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">{flightNo}</p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6">
                        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
                          <div className="flex-shrink-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{flightDetails.Departure_Time}</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">{flightDetails.Departure_City}</p>
                          </div>

                          <div className="flex-1 flex flex-col items-center min-w-[60px] max-w-[120px]">
                            <p className="text-[10px] text-slate-700 dark:text-slate-300 font-semibold mb-0.5 truncate w-full text-center">{duration}</p>
                            <div className="w-full h-px bg-slate-400 dark:bg-slate-500 relative">
                              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-slate-600 dark:bg-slate-400 rounded-full"></div>
                            </div>
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">{stops}</p>
                            {flightDetails.Layover_City && (
                              <p className="text-[9px] text-slate-500 dark:text-slate-500 mt-0.5">via {flightDetails.Layover_City}</p>
                            )}
                          </div>

                          <div className="flex-shrink-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{formatArrivalTime(flightDetails.Arrival_Time)}</p>
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium">{flightDetails.Arrival_City}</p>
                          </div>
                        </div>

                        <div className="flex gap-1.5 w-full sm:w-auto overflow-x-auto pb-1">
                          {sourcePrices.map(({ source, price, offers }, idx) => {
                            const priceGradient = getSourceColor(source, idx);
                            const displayName = getSourceDisplayName(source);
                            const sourceLower = source.toLowerCase();

                            let logoPath = null;
                            if (sourceLower === 'ixigo') {
                              logoPath = '/images/ixigo.png';
                            } else if (sourceLower === 'mmt' || sourceLower === 'makemytrip') {
                              logoPath = '/images/mmt.png';
                            }

                            return (
                              <button
                                key={source}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setModalData({
                                    flightNo,
                                    flightDetails,
                                    sourcePrices,
                                  });
                                }}
                                className={`rounded-lg border-2 border-transparent bg-gradient-to-br ${priceGradient} p-2 transition-all w-28 sm:w-32 flex-shrink-0 shadow-lg hover:shadow-xl hover:brightness-110 cursor-pointer`}
                              >
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                                      {!logoPath && (
                                        <p className="text-[10px] font-bold text-white uppercase truncate">
                                          {displayName}
                                        </p>
                                      )}
                                      <p className="text-sm font-bold text-white truncate">
                                        {price || 'N/A'}
                                      </p>
                                    </div>
                                    {logoPath && (
                                      <div className="h-8 w-8 flex items-center justify-center flex-shrink-0">
                                        <img
                                          src={logoPath}
                                          alt={displayName}
                                          className="h-full w-full object-contain"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  {offers && (
                                    <span className="text-[9px] font-bold text-green-900 bg-green-300 px-1.5 py-0.5 rounded truncate shadow-md">
                                      {offers}
                                    </span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {modalData && (
        <FlightDetailsModal
          isOpen={true}
          onClose={() => setModalData(null)}
          flightNo={modalData.flightNo}
          flightDetails={modalData.flightDetails}
          sourcePrices={modalData.sourcePrices}
          searchData={{
            from: searchData.from,
            to: searchData.to,
            departDate: searchData.departDate,
          }}
        />
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';
import { getAirportAutocompleteUrl } from '../config/api';
import { httpGet } from '../utils/http';

interface AirportData {
  iata: string;
  name: string;
  city_full_name: string;
  distance_meters?: number;
  iata_data: {
    IATA: string;
    name: string;
  };
}

interface AirportAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  excludeIata?: string;
}

export default function AirportAutocomplete({
  value,
  onChange,
  placeholder,
  label,
  excludeIata
}: AirportAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<Record<string, AirportData>>({});
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const justSelectedRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (justSelectedRef.current) {
        justSelectedRef.current = false;
        return;
      }

      if (!hasInteracted || value.length < 4) {
        setSuggestions({});
        return;
      }

      setIsLoading(true);
      try {
        const data = await httpGet(getAirportAutocompleteUrl(value));

        const formattedData: Record<string, AirportData> = {};
        Object.keys(data).forEach((iataCode) => {
          if (excludeIata && iataCode === excludeIata) {
            return;
          }
          const distanceMeters = data[iataCode].data.iata_data.distance_meters;
          formattedData[iataCode] = {
            iata: iataCode,
            name: data[iataCode].data.name,
            city_full_name: data[iataCode].city_full_name,
            distance_meters: distanceMeters ? parseInt(distanceMeters) : undefined,
            iata_data: data[iataCode].data.iata_data,
          };
        });

        setSuggestions(formattedData);
      } catch (error) {
        console.error('Error fetching airport suggestions:', error);
        setSuggestions({});
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [value, hasInteracted]);

  const handleSelect = (airport: AirportData) => {
    justSelectedRef.current = true;
    onChange(`${airport.iata} (${airport.iata_data.name})`);
    setShowDropdown(false);
    setSuggestions({});
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="p-[5%] h-full flex flex-col justify-between min-h-[80px]">
        <label className="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-1">{label}</label>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            justSelectedRef.current = false;
            setHasInteracted(true);
            onChange(e.target.value);
          }}
          onFocus={() => {
            setHasInteracted(true);
            setShowDropdown(true);
          }}
          className="text-base font-medium text-slate-900 dark:text-slate-100 bg-transparent outline-none w-full"
          placeholder={placeholder}
        />
      </div>

      {showDropdown && (
        <div className="absolute top-full left-0 bg-white dark:bg-slate-800 border-2 border-blue-400 dark:border-cyan-500 rounded-xl shadow-xl z-50 max-h-80 overflow-y-auto mt-2 min-w-[400px]">
          {value.length < 4 ? (
            <div className="p-3 text-center text-slate-500 dark:text-slate-400 text-xs">Enter at least 4 letters</div>
          ) : isLoading ? (
            <div className="p-3 text-center text-slate-500 dark:text-slate-400 text-xs">Loading...</div>
          ) : Object.keys(suggestions).length > 0 ? (
            <ul className="py-1">
              {Object.values(suggestions).map((airport) => (
                <li
                  key={airport.iata}
                  onClick={() => handleSelect(airport)}
                  className="px-3 py-2 hover:bg-blue-50 dark:hover:bg-slate-700 cursor-pointer transition-colors border-b border-slate-100 dark:border-slate-700 last:border-b-0"
                >
                  <div className="flex items-start gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-cyan-900 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-3 h-3 text-blue-600 dark:text-cyan-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{airport.iata}</span>
                        <span className="text-slate-600 dark:text-slate-300 truncate text-xs">{airport.iata_data.name}</span>
                      </div>
                      <div className="text-xs flex items-center gap-1.5">

                        {airport.distance_meters && (
                          <>
                            <span className="text-slate-300 dark:text-slate-600">.</span>
                            <span className="text-slate-400 dark:text-slate-500 flex-shrink-0">
                              {(airport.distance_meters / 1000).toFixed(1)} km away from
                            </span>
                          </>
                        )}

                           <span className="text-slate-500 dark:text-slate-400 truncate">{airport.city_full_name}</span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-3 text-center text-slate-500 dark:text-slate-400 text-xs">No airports found</div>
          )}
        </div>
      )}
    </div>
  );
}

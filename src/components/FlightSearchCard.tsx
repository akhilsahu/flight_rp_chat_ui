import { useState } from 'react';
import { ArrowRight, ArrowLeftRight } from 'lucide-react';
import AirportAutocomplete from './AirportAutocomplete';

interface FlightSearchCardProps {
  isCollapsed: boolean;
  onToggle: () => void;
  onSearch: (searchData: SearchData) => void;
  initialData?: SearchData;
  compact?: boolean;
}

export interface SearchData {
  tripType: 'one-way' | 'round-trip';
  from: string;
  to: string;
  departDate: string;
  returnDate?: string;
  travelers: number;
  cabinClass: string;
}

export default function FlightSearchCard({
  isCollapsed,
  onToggle,
  onSearch,
  initialData,
  compact = false,
}: FlightSearchCardProps) {
  const [searchData, setSearchData] = useState<SearchData>(
    initialData ? {
      tripType: 'round-trip',
      ...initialData,
    } : {
      tripType: 'round-trip',
      from: '',
      to: '',
      departDate: '',
      travelers: 1,
      cabinClass: 'Economy',
    }
  );

  const handleSearch = () => {
    onSearch(searchData);
  };

  const handleSwap = () => {
    setSearchData({
      ...searchData,
      from: searchData.to,
      to: searchData.from,
    });
  };

  const extractIata = (value: string): string => {
    const match = value.match(/^([A-Z]{3})\s/);
    return match ? match[1] : '';
  };

  if (isCollapsed) {
    return (
      <button
        onClick={onToggle}
        className="w-[95%] max-w-6xl mx-auto mb-[3%] p-[2%] bg-gradient-to-r from-white via-blue-50 to-cyan-50 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-transparent bg-clip-padding hover:border-cyan-400 dark:hover:border-cyan-500 active:scale-[0.98] animate-in slide-in-from-top-4 fade-in duration-500 ring-2 ring-cyan-200 dark:ring-slate-600"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-medium">
            <span>{searchData.from || 'From'}</span>
            <ArrowRight className="w-[1em] h-[1em] text-slate-600 dark:text-slate-400" />
            <span>{searchData.to || 'Everywhere'}</span>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
            <span>{searchData.travelers} Adult, {searchData.cabinClass}</span>
            {searchData.departDate && (
              <span>
                {new Date(searchData.departDate).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  if (compact) {
    return (
      <div className="bg-gradient-to-r from-white via-blue-50 to-cyan-50 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 rounded-xl shadow-lg p-3 mb-4 ring-2 ring-blue-200 dark:ring-slate-600">
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <div className="flex-1 min-w-0 border-2 border-blue-200 dark:border-slate-600 rounded-lg hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-md transition-all duration-200 focus-within:border-cyan-500 bg-white dark:bg-slate-700">
            <AirportAutocomplete
              value={searchData.from}
              onChange={(value) => setSearchData({ ...searchData, from: value })}
              placeholder="From"
              label="From"
              excludeIata={extractIata(searchData.to)}
            />
          </div>

          <button
            onClick={handleSwap}
            className="sm:w-10 border-2 border-transparent rounded-lg bg-gradient-to-br from-orange-400 to-pink-500 hover:from-orange-300 hover:to-pink-400 transition-all duration-200 py-2 sm:py-0 flex items-center justify-center group shadow-md hover:shadow-lg"
            aria-label="Swap locations"
          >
            <ArrowLeftRight className="w-4 h-4 text-white transition-transform duration-300 group-hover:rotate-180" />
          </button>

          <div className="flex-1 min-w-0 border-2 border-blue-200 dark:border-slate-600 rounded-lg hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-md transition-all duration-200 focus-within:border-cyan-500 bg-white dark:bg-slate-700">
            <AirportAutocomplete
              value={searchData.to}
              onChange={(value) => setSearchData({ ...searchData, to: value })}
              placeholder="To"
              label="To"
              excludeIata={extractIata(searchData.from)}
            />
          </div>

          <div className="w-full sm:w-36 border-2 border-blue-200 dark:border-slate-600 rounded-lg hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-md transition-all duration-200 focus-within:border-cyan-500 bg-white dark:bg-slate-700">
            <div className="p-3 h-full flex flex-col justify-between">
              <label className="text-xs font-bold text-cyan-600 dark:text-cyan-400 mb-1">Depart</label>
              <input
                type="date"
                value={searchData.departDate}
                onChange={(e) => setSearchData({ ...searchData, departDate: e.target.value })}
                className="text-sm font-medium text-slate-900 dark:text-slate-100 bg-transparent outline-none w-full"
              />
            </div>
          </div>

          <div className="w-full sm:w-48 border-2 border-blue-200 dark:border-slate-600 rounded-lg hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-md transition-all duration-200 focus-within:border-cyan-500 bg-white dark:bg-slate-700">
            <div className="p-3 h-full flex flex-col justify-between">
              <label className="text-xs font-bold text-cyan-600 dark:text-cyan-400 mb-1">Travelers</label>
              <select
                value={`${searchData.travelers}-${searchData.cabinClass}`}
                onChange={(e) => {
                  const [travelers, cabinClass] = e.target.value.split('-');
                  setSearchData({
                    ...searchData,
                    travelers: Number(travelers),
                    cabinClass,
                  });
                }}
                className="text-sm font-medium text-slate-900 dark:text-slate-100 bg-transparent outline-none w-full appearance-none cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  ['Economy', 'Premium Economy', 'Business', 'First Class'].map((cabin) => (
                    <option key={`${num}-${cabin}`} value={`${num}-${cabin}`}>
                      {num} {num === 1 ? 'Adult' : 'Adults'}, {cabin}
                    </option>
                  ))
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleSearch}
            className="w-full sm:w-auto px-6 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400 text-white font-bold py-3 rounded-lg transition-all duration-300 text-sm shadow-lg hover:shadow-xl active:scale-[0.98] ring-2 ring-teal-300"
          >
            Search
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[95%] max-w-6xl mx-auto mb-[3%] bg-gradient-to-br from-white via-blue-50 to-cyan-50 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 rounded-3xl shadow-2xl px-[2%] py-[2%] animate-in slide-in-from-top-4 fade-in duration-500 ring-4 ring-blue-200 dark:ring-slate-600">
      <div className="flex flex-col lg:flex-row items-stretch">
        <div className="w-full lg:w-[22%] border-2 border-blue-200 dark:border-slate-600 rounded-t-3xl lg:rounded-l-3xl lg:rounded-tr-none hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-lg transition-all duration-200 focus-within:border-cyan-500 focus-within:shadow-xl bg-white dark:bg-slate-700">
          <AirportAutocomplete
            value={searchData.from}
            onChange={(value) => setSearchData({ ...searchData, from: value })}
            placeholder="City or airport with "
            label="From"
            excludeIata={extractIata(searchData.to)}
          />
        </div>

        <button
          onClick={handleSwap}
          className="border-2 border-blue-200 dark:border-slate-600 border-t-0 lg:border-t-2 lg:border-l-0 lg:border-r-0 bg-gradient-to-br from-orange-400 to-pink-500 hover:from-orange-300 hover:to-pink-400 transition-all duration-200 py-3 lg:py-0 lg:px-[3%] flex items-center justify-center group shadow-lg hover:shadow-xl"
          aria-label="Swap locations"
        >
          <ArrowLeftRight className="w-[1.25em] h-[1.25em] text-white transition-transform duration-300 group-hover:rotate-180" />
        </button>

        <div className="w-full lg:w-[22%] border-2 border-blue-200 dark:border-slate-600 border-t-0 lg:border-t-2 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-lg transition-all duration-200 focus-within:border-cyan-500 focus-within:shadow-xl bg-white dark:bg-slate-700">
          <AirportAutocomplete
            value={searchData.to}
            onChange={(value) => setSearchData({ ...searchData, to: value })}
            placeholder="Everywhere"
            label="To"
            excludeIata={extractIata(searchData.from)}
          />
        </div>

        <div className="w-full lg:w-[22%] border-2 border-blue-200 dark:border-slate-600 border-t-0 lg:border-t-2 lg:border-l-0 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-lg transition-all duration-200 focus-within:border-cyan-500 focus-within:shadow-xl bg-white dark:bg-slate-700">
          <div className="p-[5%] h-full flex flex-col justify-between min-h-[80px]">
            <label className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 mb-1">Depart</label>
            <input
              type="date"
              value={searchData.departDate}
              onChange={(e) => setSearchData({ ...searchData, departDate: e.target.value })}
              className="text-base font-medium text-slate-900 dark:text-slate-100 bg-transparent outline-none w-full"
            />
          </div>
        </div>

        <div className="w-full lg:w-[22%] border-2 border-blue-200 dark:border-slate-600 border-t-0 lg:border-t-2 lg:border-l-0 rounded-b-3xl lg:rounded-r-none lg:rounded-bl-none hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-lg transition-all duration-200 focus-within:border-cyan-500 focus-within:shadow-xl bg-white dark:bg-slate-700">
          <div className="p-[5%] h-full flex flex-col justify-between min-h-[80px]">
            <label className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 mb-1">Travellers and cabin class</label>
            <select
              value={`${searchData.travelers}-${searchData.cabinClass}`}
              onChange={(e) => {
                const [travelers, cabinClass] = e.target.value.split('-');
                setSearchData({
                  ...searchData,
                  travelers: Number(travelers),
                  cabinClass,
                });
              }}
              className="text-base font-medium text-slate-900 dark:text-slate-100 bg-transparent outline-none w-full appearance-none cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6].map((num) => (
                ['Economy', 'Premium Economy', 'Business', 'First Class'].map((cabin) => (
                  <option key={`${num}-${cabin}`} value={`${num}-${cabin}`}>
                    {num} {num === 1 ? 'Adult' : 'Adults'}, {cabin}
                  </option>
                ))
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleSearch}
          className="w-full lg:w-[12%] bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:via-teal-400 hover:to-cyan-400 text-white font-bold py-[5%] lg:py-0 lg:rounded-r-3xl transition-all duration-300 text-lg shadow-xl hover:shadow-2xl active:scale-[0.98] mt-[3%] lg:mt-0 rounded-2xl lg:rounded-l-none ring-2 ring-teal-300"
        >
          Search
        </button>
      </div>
    </div>
  );
}

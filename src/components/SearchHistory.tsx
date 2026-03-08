import { Clock } from 'lucide-react';

interface SearchHistoryItem {
  id: string;
  search_number: number;
  from_location: string;
  to_location: string;
  depart_date: string;
  travelers: number;
  cabin_class: string;
}

interface SearchHistoryProps {
  searches: SearchHistoryItem[];
  currentSearchNumber: number | null;
  onSelectSearch: (search: SearchHistoryItem) => void;
}

export default function SearchHistory({ searches, currentSearchNumber, onSelectSearch }: SearchHistoryProps) {
  return (
    <div className="hidden sm:flex fixed right-0 top-[4rem] h-[calc(100vh-4rem)] w-16 bg-gradient-to-b from-orange-100 via-pink-100 to-rose-100 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 border-l-2 border-orange-300 dark:border-slate-600 shadow-xl z-30 flex-col items-center py-6 gap-3">
      <div className="text-orange-500 dark:text-orange-400 mb-2">
        <Clock className="w-5 h-5" />
      </div>

      <div className="flex flex-col gap-2 overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {searches.map((search, index) => {
          const isActive = search.search_number === currentSearchNumber;
          const gradients = [
            'from-blue-500 to-cyan-500',
            'from-emerald-500 to-teal-500',
            'from-orange-500 to-amber-500',
            'from-pink-500 to-rose-500',
            'from-red-500 to-orange-500',
            'from-teal-500 to-blue-500',
          ];
          const gradient = gradients[index % gradients.length];

          return (
            <button
              key={search.id}
              onClick={() => onSelectSearch(search)}
              className={`w-12 h-12 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                isActive
                  ? `bg-gradient-to-br ${gradient} text-white shadow-xl scale-110 ring-4 ring-white dark:ring-slate-700`
                  : `bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-gradient-to-br hover:${gradient} hover:text-white shadow-md hover:shadow-xl border-2 border-slate-200 dark:border-slate-600`
              }`}
              title={`${search.from_location} → ${search.to_location}`}
            >
              {search.search_number}
            </button>
          );
        })}
      </div>
    </div>
  );
}

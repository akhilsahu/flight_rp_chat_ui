import { X, Plane, Hotel, Bell, Map, Tag, Sparkles } from 'lucide-react';

interface AppDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const aiApps = [
  { icon: Plane, name: 'Flight Finder', color: 'text-blue-500' },
  { icon: Hotel, name: 'Hotel Deals', color: 'text-purple-500' },
  { icon: Bell, name: 'Price Alerts', color: 'text-amber-500' },
  { icon: Map, name: 'Trip Planner', color: 'text-green-500' },
  { icon: Tag, name: 'Offers & Coupons', color: 'text-rose-500' },
];

export default function AppDrawer({ isOpen, onClose }: AppDrawerProps) {
  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity duration-300"
        onClick={onClose}
      />

      <div className="fixed left-0 top-0 bottom-0 w-80 bg-white dark:bg-slate-800 shadow-2xl z-50 transform transition-transform duration-300 ease-out">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">AI Hub</h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              aria-label="Close drawer"
            >
              <X className="w-5 h-5 text-slate-600 dark:text-slate-400" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
              Your AI-powered travel toolbox
            </p>
            <div className="space-y-2">
              {aiApps.map((app) => (
                <button
                  key={app.name}
                  className="w-full flex items-center gap-4 p-4 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200 hover:shadow-md group"
                >
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-700 transition-transform">
                    <app.icon className={`w-6 h-6 ${app.color}`} />
                  </div>
                  <span className="text-slate-900 dark:text-slate-100 font-medium">{app.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

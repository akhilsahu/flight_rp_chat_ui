export interface SourceColorConfig {
  gradient: string;
  name: string;
}

export const SOURCE_COLORS: Record<string, SourceColorConfig> = {
  ixigo: {
    name: 'Ixigo',
    gradient: 'from-orange-400 via-orange-500 to-orange-600',
  },
  makemytrip: {
    name: 'MakeMyTrip',
    gradient: 'from-red-500 via-pink-500 to-rose-600',
  },
  mmt: {
    name: 'MMT',
    gradient: 'from-red-500 via-pink-500 to-rose-600',
  },
  goibibo: {
    name: 'Goibibo',
    gradient: 'from-blue-500 to-cyan-500',
  },
  easemytrip: {
    name: 'EaseMyTrip',
    gradient: 'from-emerald-500 to-teal-500',
  },
  yatra: {
    name: 'Yatra',
    gradient: 'from-purple-500 to-pink-500',
  },
  cleartrip: {
    name: 'Cleartrip',
    gradient: 'from-indigo-500 to-blue-500',
  },
};

const DEFAULT_GRADIENTS = [
  'from-blue-500 to-cyan-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-amber-500',
  'from-purple-500 to-pink-500',
];

export function getSourceColor(sourceName: string, fallbackIndex: number = 0): string {
  const normalizedSource = sourceName.toLowerCase().trim();

  if (SOURCE_COLORS[normalizedSource]) {
    return SOURCE_COLORS[normalizedSource].gradient;
  }

  return DEFAULT_GRADIENTS[fallbackIndex % DEFAULT_GRADIENTS.length];
}

export function getSourceDisplayName(sourceName: string): string {
  const normalizedSource = sourceName.toLowerCase().trim();

  if (SOURCE_COLORS[normalizedSource]) {
    return SOURCE_COLORS[normalizedSource].name;
  }

  return sourceName;
}

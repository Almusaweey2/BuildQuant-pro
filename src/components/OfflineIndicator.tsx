import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-amber-300 shadow-lg border border-slate-700">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Changes saved locally</span>
    </div>
  );
};

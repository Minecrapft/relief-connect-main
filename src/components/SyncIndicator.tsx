import { useState, useEffect } from 'react';
import { Cloud, CloudOff, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useOfflineQueue } from '@/hooks/useOfflineQueue';
import { toast } from 'sonner';

export function SyncIndicator() {
  const { pendingCount, isSyncing, syncPending } = useOfflineQueue();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSync = async () => {
    if (!isOnline) {
      toast.error('Cannot sync while offline');
      return;
    }
    await syncPending();
  };

  // Don't show if online and no pending items
  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg text-sm font-medium transition-colors ${
        !isOnline 
          ? 'bg-amber-100 text-amber-800 border border-amber-200' 
          : pendingCount > 0 
            ? 'bg-blue-100 text-blue-800 border border-blue-200'
            : 'bg-green-100 text-green-800 border border-green-200'
      }`}>
        {!isOnline ? (
          <>
            <CloudOff className="w-4 h-4" />
            <span>Offline</span>
          </>
        ) : pendingCount > 0 ? (
          <>
            <AlertCircle className="w-4 h-4" />
            <span>{pendingCount} pending</span>
          </>
        ) : (
          <>
            <Cloud className="w-4 h-4" />
            <span>Synced</span>
          </>
        )}
      </div>

      {isOnline && pendingCount > 0 && (
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-2 shadow-lg"
          onClick={handleSync}
          disabled={isSyncing}
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
        </Button>
      )}
    </div>
  );
}

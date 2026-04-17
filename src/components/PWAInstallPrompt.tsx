import { useState, useEffect } from 'react';
import { Download, X, WifiOff, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePWA } from '@/hooks/usePWA';

export function PWAInstallPrompt() {
  const { canInstall, isInstalled, isOffline, install } = usePWA();
  const [isVisible, setIsVisible] = useState(false);
  const [showOfflineIndicator, setShowOfflineIndicator] = useState(false);

  useEffect(() => {
    // Show install prompt after a short delay if installable
    if (canInstall && !isInstalled) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [canInstall, isInstalled]);

  useEffect(() => {
    // Show offline indicator briefly when going offline
    if (isOffline) {
      setShowOfflineIndicator(true);
    } else {
      const timer = setTimeout(() => setShowOfflineIndicator(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOffline]);

  const handleDismiss = () => {
    setIsVisible(false);
    // Store dismissal in localStorage to not show again for 7 days
    localStorage.setItem('pwaPromptDismissed', Date.now().toString());
  };

  const handleInstall = async () => {
    await install();
    setIsVisible(false);
  };

  // Check if recently dismissed
  useEffect(() => {
    const dismissed = localStorage.getItem('pwaPromptDismissed');
    if (dismissed) {
      const daysSince = (Date.now() - parseInt(dismissed)) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) {
        setIsVisible(false);
      }
    }
  }, []);

  if (!isVisible && !showOfflineIndicator) return null;

  return (
    <>
      {/* Install Prompt */}
      {isVisible && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 bg-card border rounded-lg shadow-lg p-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Download className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-sm">Install QRelief</p>
                <p className="text-xs text-muted-foreground">
                  Add to your home screen for offline access
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 -mr-2 -mt-2"
              onClick={handleDismiss}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex gap-2 mt-3">
            <Button variant="outline" size="sm" className="flex-1" onClick={handleDismiss}>
              Not now
            </Button>
            <Button size="sm" className="flex-1" onClick={handleInstall}>
              Install
            </Button>
          </div>
        </div>
      )}

      {/* Offline Indicator */}
      {showOfflineIndicator && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium transition-colors ${
          isOffline 
            ? 'bg-amber-100 text-amber-800 border border-amber-200' 
            : 'bg-green-100 text-green-800 border border-green-200'
        }`}>
          {isOffline ? (
            <>
              <WifiOff className="w-4 h-4" />
              <span>You're offline</span>
            </>
          ) : (
            <>
              <Wifi className="w-4 h-4" />
              <span>Back online</span>
            </>
          )}
        </div>
      )}
    </>
  );
}

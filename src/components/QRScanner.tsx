import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner, Html5QrcodeCameraScan } from "html5-qrcode";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, Zap } from "lucide-react";

interface QRScannerProps {
  onScan: (qrValue: string) => void;
  onError?: (error: string) => void;
}

const QRScanner = ({ onScan, onError }: QRScannerProps) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const [scanning, setScanning] = useState(true);
  const [torchOn, setTorchOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(true);

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "qr-scanner",
      {
        fps: 10,
        qrbox: { width: 280, height: 280 },
        aspectRatio: 1.0,
        useBarCodeDetectorIfAvailable: true,
        disableFlip: false,
      },
      false
    );

    scannerRef.current = scanner;

    const handleScanSuccess = (decodedText: string) => {
      setScanning(false);
      onScan(decodedText);
    };

    const handleScanError = (errorMessage: string) => {
      // Silently ignore scan errors (normal during scanning)
    };

    scanner.render(handleScanSuccess, handleScanError).catch((err: any) => {
      setHasCamera(false);
      const errorMsg = err?.message || "Unable to access camera";
      setError(errorMsg);
      onError?.(errorMsg);
    });

    return () => {
      if (scanner) {
        scanner.clear().catch(() => {});
      }
    };
  }, [onScan, onError]);

  useEffect(() => {
    if (!scanning && scannerRef.current) {
      scannerRef.current.clear().catch(() => {});
    }
  }, [scanning]);

  const handleToggleTorch = async () => {
    try {
      if (scannerRef.current) {
        // Note: torch support is limited on many devices
        // This is a placeholder for future enhancement
        setTorchOn(!torchOn);
      }
    } catch (err) {
      console.log("Torch not supported on this device");
    }
  };

  const handleRetry = () => {
    setError(null);
    setScanning(true);
    // Re-initialize scanner
    if (scannerRef.current) {
      const scanner = new Html5QrcodeScanner(
        "qr-scanner",
        {
          fps: 10,
          qrbox: { width: 280, height: 280 },
          aspectRatio: 1.0,
          useBarCodeDetectorIfAvailable: true,
        },
        false
      );
      scannerRef.current = scanner;
      scanner.render(() => {}, () => {}).catch(() => {});
    }
  };

  if (!hasCamera) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-4 space-y-3">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-destructive">Camera Not Available</p>
              <p className="text-sm text-muted-foreground mt-1">
                This device doesn't have a working camera. Use manual lookup instead.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-4 space-y-3">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-destructive">Camera Error</p>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
            </div>
          </div>
          <Button onClick={handleRetry} variant="outline" size="sm" className="w-full">
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Scanner Container */}
      <div className="rounded-xl overflow-hidden bg-black border-2 border-primary/30 relative">
        <div id="qr-scanner" style={{ width: "100%" }} />
        
        {!scanning && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-center text-white">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
              <p className="text-sm">Processing scan...</p>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleToggleTorch}
          className="flex-1 gap-2"
          disabled={!scanning}
        >
          <Zap className="h-4 w-4" />
          {torchOn ? "Torch Off" : "Torch On"}
        </Button>
      </div>

      {/* Instructions */}
      <div className="text-center text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
        <p>Hold your phone steady. Point at the QR code on the beneficiary's screen.</p>
      </div>
    </div>
  );
};

export default QRScanner;

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import QRScanner from "@/components/QRScanner";
import DistributionVerifyModal from "@/components/modals/DistributionVerifyModal";
import ItemPickerModal from "@/components/modals/ItemPickerModal";
import BeneficiaryLookup from "@/components/BeneficiaryLookup";
import { ScanLine, Search } from "lucide-react";

interface Beneficiary {
  id: string;
  user_id: string;
  full_name: string;
  government_id: string;
  contact_number: string;
  qr_token: string | null;
  status: "pending" | "approved" | "rejected";
}

const StaffScan = () => {
  const [activeTab, setActiveTab] = useState("scanner");
  
  // QR Scanner states
  const [scannedQRToken, setScannedQRToken] = useState<string | null>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  
  // Item picker states
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [itemPickerOpen, setItemPickerOpen] = useState(false);

  const handleQRScan = (qrValue: string) => {
    setScannedQRToken(qrValue);
    setVerifyModalOpen(true);
  };

  const handleVerifySuccess = (beneficiaryId: string, eventId: string) => {
    setSelectedBeneficiaryId(beneficiaryId);
    setSelectedEventId(eventId);
    setItemPickerOpen(true);
  };

  const handleBeneficiarySelect = (beneficiary: Beneficiary) => {
    setSelectedBeneficiaryId(beneficiary.id);
    // Need to show event selector for manual lookup
    // For now, open item picker and let them select event
    setItemPickerOpen(true);
  };

  const handleDistributionSuccess = () => {
    // Reset states
    setScannedQRToken(null);
    setSelectedBeneficiaryId(null);
    setSelectedEventId(null);
    setItemPickerOpen(false);
    setVerifyModalOpen(false);
  };

  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-bold">Distribution Scanner</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scanner" className="gap-2">
            <ScanLine className="h-4 w-4" />
            QR Scanner
          </TabsTrigger>
          <TabsTrigger value="lookup" className="gap-2">
            <Search className="h-4 w-4" />
            Manual Lookup
          </TabsTrigger>
        </TabsList>

        {/* QR Scanner Tab */}
        <TabsContent value="scanner" className="space-y-4 mt-4">
          <Card className="border-0 shadow-elegant">
            <CardContent className="p-4">
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Camera Scanner</p>
                  <p className="text-xs text-muted-foreground mb-4">
                    Use your phone camera to scan beneficiary QR codes.
                  </p>
                </div>
                <QRScanner
                  onScan={handleQRScan}
                  onError={(error) => console.error("Scanner error:", error)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Manual Lookup Tab */}
        <TabsContent value="lookup" className="space-y-4 mt-4">
          <Card className="border-0 shadow-elegant">
            <CardContent className="p-4">
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium mb-2">Manual Search</p>
                  <p className="text-xs text-muted-foreground mb-4">
                    If the QR code isn't working, search by name or government ID.
                  </p>
                </div>
                <BeneficiaryLookup onSelect={handleBeneficiarySelect} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Verification Modal (from QR scan) */}
      <DistributionVerifyModal
        qrToken={scannedQRToken || ""}
        open={verifyModalOpen}
        onOpenChange={setVerifyModalOpen}
        onProceed={handleVerifySuccess}
      />

      {/* Item Picker Modal */}
      {selectedBeneficiaryId && selectedEventId && (
        <ItemPickerModal
          beneficiaryId={selectedBeneficiaryId}
          eventId={selectedEventId}
          open={itemPickerOpen}
          onOpenChange={setItemPickerOpen}
          onSuccess={handleDistributionSuccess}
        />
      )}
    </div>
  );
};

export default StaffScan;

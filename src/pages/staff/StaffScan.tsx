import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import QRScanner from "@/components/QRScanner";
import DistributionVerifyModal from "@/components/modals/DistributionVerifyModal";
import ItemPickerModal from "@/components/modals/ItemPickerModal";
import BeneficiaryLookup from "@/components/BeneficiaryLookup";
import { ScanLine, Search, CalendarDays, MapPin, Loader2, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { Feedback } from "@/utils/feedback";

interface Beneficiary {
  id: string;
  user_id: string;
  full_name: string;
  government_id: string;
  contact_number: string;
  qr_token: string | null;
  status: "pending" | "approved" | "rejected";
}

interface Event {
  id: string;
  name: string;
  location: string;
  starts_at: string;
  ends_at: string;
  status: string;
}

const StaffScan = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("scanner");
  
  // QR Scanner states
  const [scannedQRToken, setScannedQRToken] = useState<string | null>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  
  // Item picker states
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [itemPickerOpen, setItemPickerOpen] = useState(false);

  // Manual lookup event selection states
  const [availableEvents, setAvailableEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [showEventSelector, setShowEventSelector] = useState(false);
  const [selectedBeneficiaryName, setSelectedBeneficiaryName] = useState<string>("");

  const handleQRScan = (qrValue: string) => {
    Feedback.tap(); // Haptic feedback on scan
    setScannedQRToken(qrValue);
    setVerifyModalOpen(true);
  };

  const handleVerifySuccess = (beneficiaryId: string, eventId: string) => {
    Feedback.success(); // Success haptics + sound
    setSelectedBeneficiaryId(beneficiaryId);
    setSelectedEventId(eventId);
    setVerifyModalOpen(false);
    setItemPickerOpen(true);
  };

  // Fetch assigned events for manual lookup flow
  useEffect(() => {
    if (!user) return;
    const fetchEvents = async () => {
      setEventsLoading(true);
      const { data: assigns } = await supabase
        .from("staff_assignments")
        .select("event_id")
        .eq("staff_id", user.id);
      const ids = (assigns ?? []).map((a) => a.event_id);
      if (ids.length === 0) {
        setAvailableEvents([]);
        setEventsLoading(false);
        return;
      }
      const { data } = await supabase
        .from("events")
        .select("id, name, location, starts_at, ends_at, status")
        .in("id", ids)
        .in("status", ["upcoming", "active"])
        .order("starts_at", { ascending: true });
      setAvailableEvents(data ?? []);
      setEventsLoading(false);
    };
    fetchEvents();
  }, [user]);

  const handleBeneficiarySelect = (beneficiary: Beneficiary) => {
    setSelectedBeneficiaryId(beneficiary.id);
    setSelectedBeneficiaryName(beneficiary.full_name);
    setShowEventSelector(true);
  };

  const handleEventSelect = (eventId: string) => {
    setSelectedEventId(eventId);
    setShowEventSelector(false);
    setItemPickerOpen(true);
  };

  const handleBackToLookup = () => {
    setShowEventSelector(false);
    setSelectedBeneficiaryId(null);
    setSelectedBeneficiaryName("");
    setSelectedEventId(null);
  };

  const handleDistributionSuccess = () => {
    // Reset states
    setScannedQRToken(null);
    setSelectedBeneficiaryId(null);
    setSelectedEventId(null);
    setItemPickerOpen(false);
    setVerifyModalOpen(false);
    setShowEventSelector(false);
    setSelectedBeneficiaryName("");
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
                {!showEventSelector ? (
                  // Step 1: Search for beneficiary
                  <>
                    <div>
                      <p className="text-sm font-medium mb-2">Manual Search</p>
                      <p className="text-xs text-muted-foreground mb-4">
                        If the QR code isn't working, search by name or government ID.
                      </p>
                    </div>
                    <BeneficiaryLookup onSelect={handleBeneficiarySelect} />
                  </>
                ) : (
                  // Step 2: Select event
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleBackToLookup}
                        className="h-8 w-8 p-0"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <div>
                        <p className="text-sm font-medium">Select Event</p>
                        <p className="text-xs text-muted-foreground">
                          For: {selectedBeneficiaryName}
                        </p>
                      </div>
                    </div>

                    {eventsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : availableEvents.length === 0 ? (
                      <div className="text-center py-6">
                        <CalendarDays className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">No assigned events</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          You need to be assigned to an active event.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {availableEvents.map((event) => (
                          <button
                            key={event.id}
                            onClick={() => handleEventSelect(event.id)}
                            className="w-full text-left p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-medium text-sm">{event.name}</p>
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <MapPin className="h-3 w-3" /> {event.location}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {format(new Date(event.starts_at), "MMM d, h:mm a")}
                                </p>
                              </div>
                              <Badge
                                variant={event.status === "active" ? "default" : "outline"}
                                className="text-[10px]"
                              >
                                {event.status}
                              </Badge>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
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

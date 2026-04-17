import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, AlertCircle, Zap } from "lucide-react";
import { toast } from "sonner";

interface Beneficiary {
  id: string;
  full_name: string;
  household_size: number;
  status: "pending" | "approved" | "rejected";
  contact_number: string;
}

interface DistributionVerifyModalProps {
  qrToken: string;
  activeEventId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProceed?: (beneficiaryId: string, eventId: string) => void;
}

const DistributionVerifyModal = ({
  qrToken,
  activeEventId,
  open,
  onOpenChange,
  onProceed,
}: DistributionVerifyModalProps) => {
  const [loading, setLoading] = useState(true);
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(activeEventId || null);

  useEffect(() => {
    if (!open || !qrToken) return;

    const verifyQR = async () => {
      setLoading(true);
      setError(null);
      setBeneficiary(null);
      setAlreadyClaimed(false);

      try {
        // Find beneficiary by qr_token
        const { data: benef, error: benefError } = await supabase
          .from("beneficiaries")
          .select("id, full_name, household_size, status, contact_number")
          .eq("qr_token", qrToken)
          .maybeSingle();

        if (benefError) throw benefError;
        if (!benef) {
          setError("QR code not found. Invalid or expired QR code.");
          setLoading(false);
          return;
        }

        setBeneficiary(benef);

        // Check if approved
        if (benef.status !== "approved") {
          setError(
            benef.status === "pending"
              ? "This beneficiary is still pending approval."
              : "This application has been rejected."
          );
          setLoading(false);
          return;
        }

        // Get active events
        const { data: activeEvents, error: eventsError } = await supabase
          .from("events")
          .select("id, name, status")
          .in("status", ["active", "upcoming"])
          .order("starts_at", { ascending: true });

        if (eventsError) throw eventsError;
        setEvents(activeEvents || []);

        // If activeEventId is provided, check for duplicate
        if (activeEventId) {
          const { data: existing } = await supabase
            .from("distributions")
            .select("id")
            .eq("beneficiary_id", benef.id)
            .eq("event_id", activeEventId)
            .maybeSingle();

          if (existing) {
            setAlreadyClaimed(true);
            setError(
              `${benef.full_name} has already claimed items from this event.`
            );
          }
        }
      } catch (err: any) {
        setError(err?.message || "Failed to verify QR code");
      } finally {
        setLoading(false);
      }
    };

    verifyQR();
  }, [open, qrToken, activeEventId]);

  const handleProceed = () => {
    if (selectedEventId && beneficiary && !alreadyClaimed) {
      onProceed?.(beneficiary.id, selectedEventId);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Verifying...
              </>
            ) : error ? (
              <>
                <AlertCircle className="h-5 w-5 text-destructive" />
                Cannot Proceed
              </>
            ) : (
              <>
                <CheckCircle className="h-5 w-5 text-success" />
                Beneficiary Verified
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Scanning QR code...</p>
          </div>
        ) : error ? (
          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-4">
              <p className="text-sm text-destructive font-medium">{error}</p>
            </div>
          </div>
        ) : beneficiary ? (
          <div className="space-y-4 py-4">
            {/* Beneficiary Summary */}
            <div className="rounded-lg bg-muted/50 p-4 space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Name</p>
                <p className="font-semibold text-lg">{beneficiary.full_name}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Status</p>
                  <Badge className="bg-success/15 text-success border-0 gap-1 mt-1">
                    <CheckCircle className="h-3 w-3" />
                    Approved
                  </Badge>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Household</p>
                  <p className="font-semibold">{beneficiary.household_size} people</p>
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Contact</p>
                <p className="font-mono text-sm">{beneficiary.contact_number}</p>
              </div>
            </div>

            {/* Event Selection */}
            {!alreadyClaimed && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Event *</label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {events.length === 0 ? (
                    <p className="text-xs text-muted-foreground p-2 text-center">No active events</p>
                  ) : (
                    events.map((event) => (
                      <button
                        key={event.id}
                        onClick={() => setSelectedEventId(event.id)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                          selectedEventId === event.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <p className="font-medium text-sm">{event.name}</p>
                        <Badge variant="outline" className="text-xs mt-1">
                          {event.status}
                        </Badge>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Success State */}
            {!alreadyClaimed && (
              <div className="rounded-lg bg-success/5 border border-success/20 p-3">
                <div className="flex gap-2">
                  <Zap className="h-4 w-4 text-success shrink-0 mt-0.5" />
                  <p className="text-sm text-success font-medium">Ready to distribute items</p>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {!error && beneficiary && !alreadyClaimed && (
            <Button onClick={handleProceed} disabled={!selectedEventId} className="gap-2">
              Proceed to Items
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default DistributionVerifyModal;

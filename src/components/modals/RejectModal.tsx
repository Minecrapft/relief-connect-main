import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";

interface Beneficiary {
  id: string;
  user_id: string;
  full_name: string;
  contact_number: string;
  household_size: number;
  address: string;
  government_id: string;
  status: "pending" | "approved" | "rejected";
  qr_token: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
}

interface RejectModalProps {
  beneficiary: Beneficiary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const RejectModal = ({ beneficiary, open, onOpenChange, onSuccess }: RejectModalProps) => {
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");

  const handleReject = async () => {
    if (!reason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("beneficiaries")
        .update({
          status: "rejected",
          rejection_reason: reason.trim(),
        })
        .eq("id", beneficiary.id);

      if (error) throw error;

      toast.success(`✗ ${beneficiary.full_name} rejected.`);
      setReason("");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error("Failed to reject: " + (error?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) setReason("");
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            Reject Application
          </DialogTitle>
          <DialogDescription>
            The beneficiary will be notified and won't be able to claim items until reapproved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Beneficiary Summary */}
          <div className="rounded-lg bg-muted/50 p-4 space-y-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Name</p>
              <p className="font-semibold">{beneficiary.full_name}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Gov ID</p>
                <p className="font-mono text-sm">{beneficiary.government_id}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Contact</p>
                <p className="font-mono text-sm">{beneficiary.contact_number}</p>
              </div>
            </div>
          </div>

          {/* Rejection Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for rejection *</Label>
            <Textarea
              id="reason"
              placeholder="E.g., Unable to verify government ID, Duplicate application, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-24 resize-none"
            />
            <p className="text-xs text-muted-foreground">This will be shown to the beneficiary.</p>
          </div>

          {/* Warning */}
          <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-3">
            <p className="text-sm text-destructive font-medium">
              This action can be reversed, but the beneficiary will see the rejection reason.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleReject}
            disabled={loading || !reason.trim()}
            className="gap-2"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Reject Application
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RejectModal;

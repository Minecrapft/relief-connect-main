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
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle } from "lucide-react";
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

interface ApproveModalProps {
  beneficiary: Beneficiary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const ApproveModal = ({ beneficiary, open, onOpenChange, onSuccess }: ApproveModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    setLoading(true);
    try {
      // Get current user (admin) for approved_by
      const { data: sessionData } = await supabase.auth.getSession();
      const adminId = sessionData?.session?.user?.id;

      const { error } = await supabase
        .from("beneficiaries")
        .update({
          status: "approved",
          approved_by: adminId,
          approved_at: new Date().toISOString(),
        })
        .eq("id", beneficiary.id);

      if (error) throw error;

      toast.success(`✓ ${beneficiary.full_name} approved! QR code generated.`);
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast.error("Failed to approve: " + (error?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-success" />
            Approve Beneficiary
          </DialogTitle>
          <DialogDescription>
            Approving will generate a QR code and enable {beneficiary.full_name} to claim items at events.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Beneficiary Summary */}
          <div className="rounded-lg bg-muted/50 p-4 space-y-3">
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Household</p>
                <p className="text-sm">{beneficiary.household_size} people</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">QR Token</p>
                <Badge variant="outline" className="text-xs font-mono mt-1">
                  Generated
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Address</p>
              <p className="text-sm text-foreground">{beneficiary.address}</p>
            </div>
          </div>

          {/* Confirmation */}
          <div className="rounded-lg bg-success/5 border border-success/20 p-3">
            <p className="text-sm text-success font-medium">
              This action cannot be undone. The beneficiary will receive their unique QR code.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleApprove} disabled={loading} className="gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Approve & Generate QR
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ApproveModal;

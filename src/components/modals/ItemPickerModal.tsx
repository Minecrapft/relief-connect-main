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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Check } from "lucide-react";
import { toast } from "sonner";

interface EventItem {
  id: string;
  item_id: string;
  allocation_per_beneficiary: number;
  inventory_items: {
    id: string;
    name: string;
    unit: string;
    stock: number;
  };
}

interface ItemPickerModalProps {
  beneficiaryId: string;
  eventId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface SelectedItem {
  item_id: string;
  name: string;
  unit: string;
  allocation: number;
  quantity: number;
  selected: boolean;
}

const ItemPickerModal = ({
  beneficiaryId,
  eventId,
  open,
  onOpenChange,
  onSuccess,
}: ItemPickerModalProps) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [eventItems, setEventItems] = useState<SelectedItem[]>([]);
  const [notes, setNotes] = useState("");
  const [eventName, setEventName] = useState("");

  useEffect(() => {
    if (!open || !eventId) return;

    const loadEventItems = async () => {
      setLoading(true);
      try {
        // Get event info
        const { data: event } = await supabase
          .from("events")
          .select("name")
          .eq("id", eventId)
          .maybeSingle();

        if (event) setEventName(event.name);

        // Get event items with inventory details
        const { data: items, error } = await supabase
          .from("event_items")
          .select(
            `
            id,
            item_id,
            allocation_per_beneficiary,
            inventory_items (
              id,
              name,
              unit,
              stock
            )
          `
          )
          .eq("event_id", eventId);

        if (error) throw error;

        const processed = (items || []).map((ei: EventItem) => ({
          item_id: ei.item_id,
          name: ei.inventory_items.name,
          unit: ei.inventory_items.unit,
          allocation: ei.allocation_per_beneficiary,
          quantity: ei.allocation_per_beneficiary,
          selected: true,
          stock: ei.inventory_items.stock,
        }));

        setEventItems(processed);
      } catch (err: any) {
        toast.error("Failed to load event items: " + (err?.message || "Unknown error"));
      } finally {
        setLoading(false);
      }
    };

    loadEventItems();
  }, [open, eventId]);

  const handleQuantityChange = (itemId: string, newQty: number) => {
    setEventItems((prev) =>
      prev.map((item) =>
        item.item_id === itemId ? { ...item, quantity: Math.max(0, newQty) } : item
      )
    );
  };

  const handleToggleItem = (itemId: string) => {
    setEventItems((prev) =>
      prev.map((item) =>
        item.item_id === itemId ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleSubmit = async () => {
    const selectedItems = eventItems.filter((i) => i.selected && i.quantity > 0);

    if (selectedItems.length === 0) {
      toast.error("Select at least one item to distribute");
      return;
    }

    setSubmitting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const staffId = sessionData?.session?.user?.id;

      // Create distribution record
      const { error: distError } = await supabase.from("distributions").insert({
        event_id: eventId,
        beneficiary_id: beneficiaryId,
        staff_id: staffId,
        items: selectedItems.map((item) => ({
          item_id: item.item_id,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
        })),
        notes: notes || null,
      });

      if (distError) throw distError;

      toast.success("Distribution logged successfully!");
      setNotes("");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error("Failed to log distribution: " + (err?.message || "Unknown error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Check className="h-5 w-5 text-success" />
            Select Items to Distribute
          </DialogTitle>
          <DialogDescription>
            {eventName && `Event: ${eventName}`}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Loading items...</p>
          </div>
        ) : eventItems.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">No items allocated for this event.</p>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            {/* Item Selection */}
            <div className="space-y-2">
              {eventItems.map((item) => (
                <div
                  key={item.item_id}
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    checked={item.selected}
                    onCheckedChange={() => handleToggleItem(item.item_id)}
                    disabled={submitting}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Allocation: {item.allocation} {item.unit} | Stock: {item.stock}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        handleQuantityChange(item.item_id, item.quantity - 1)
                      }
                      disabled={!item.selected || item.quantity === 0 || submitting}
                    >
                      −
                    </Button>
                    <Input
                      type="number"
                      min={0}
                      value={item.quantity}
                      onChange={(e) =>
                        handleQuantityChange(item.item_id, parseInt(e.target.value) || 0)
                      }
                      disabled={!item.selected || submitting}
                      className="h-7 w-12 text-center text-sm p-1"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() =>
                        handleQuantityChange(item.item_id, item.quantity + 1)
                      }
                      disabled={!item.selected || submitting}
                    >
                      +
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Running Total */}
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                Selected Items
              </p>
              <div className="flex flex-wrap gap-1.5">
                {eventItems
                  .filter((i) => i.selected && i.quantity > 0)
                  .map((item) => (
                    <span
                      key={item.item_id}
                      className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded-md"
                    >
                      {item.quantity} {item.unit} {item.name}
                    </span>
                  ))}
                {eventItems.filter((i) => i.selected && i.quantity > 0).length === 0 && (
                  <p className="text-xs text-muted-foreground">None selected</p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Staff Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="E.g., Beneficiary has mobility issues, requested extra..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-16 resize-none"
                disabled={submitting}
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              submitting ||
              loading ||
              eventItems.filter((i) => i.selected && i.quantity > 0).length === 0
            }
            className="gap-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Log Distribution
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ItemPickerModal;

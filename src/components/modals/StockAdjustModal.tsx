import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
}

interface StockAdjustModalProps {
  open: boolean;
  onClose: () => void;
  item: InventoryItem;
}

type AdjustmentType = 'in' | 'out';

const reasons: Record<string, string[]> = {
  in: [
    'Restock',
    'Donation',
    'Return from event',
    'Correction/Adjustment',
    'Other',
  ],
  out: [
    'Distribution to beneficiaries',
    'Damage/Spoilage',
    'Theft/Loss',
    'Expiration',
    'Correction/Adjustment',
    'Other',
  ],
};

export function StockAdjustModal({ open, onClose, item }: StockAdjustModalProps) {
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('in');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      toast({
        title: 'Error',
        description: 'Please select a reason for this adjustment',
        variant: 'destructive',
      });
      return;
    }

    if (quantity < 1) {
      toast({
        title: 'Error',
        description: 'Quantity must be at least 1',
        variant: 'destructive',
      });
      return;
    }

    if (adjustmentType === 'out' && quantity > item.stock) {
      toast({
        title: 'Error',
        description: `Cannot remove ${quantity} units. Only ${item.stock} available.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);

      const newStock =
        adjustmentType === 'in' ? item.stock + quantity : item.stock - quantity;

      // Update stock
      const { error: updateError } = await supabase
        .from('inventory_items')
        .update({ stock: newStock })
        .eq('id', item.id);

      if (updateError) throw updateError;

      // Log movement
      const { error: movementError } = await supabase
        .from('inventory_movements')
        .insert([
          {
            item_id: item.id,
            quantity: adjustmentType === 'in' ? quantity : -quantity,
            reason: reason,
            notes: notes || null,
            movement_type: adjustmentType,
          },
        ]);

      if (movementError) throw movementError;

      toast({
        title: 'Success',
        description: `Stock ${adjustmentType === 'in' ? 'increased' : 'decreased'} by ${quantity} ${item.unit}`,
      });

      handleReset();
      onClose();
    } catch (error) {
      console.error('Error adjusting stock:', error);
      toast({
        title: 'Error',
        description: 'Failed to adjust stock',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setAdjustmentType('in');
    setQuantity(1);
    setReason('');
    setNotes('');
  };

  const handleTypeChange = (type: string) => {
    setAdjustmentType(type as AdjustmentType);
    setReason('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust Stock: {item.name}</DialogTitle>
          <DialogDescription>
            Current stock: <span className="font-semibold text-foreground">{item.stock} {item.unit}</span>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* In/Out Tabs */}
          <Tabs value={adjustmentType} onValueChange={handleTypeChange}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="in" className="text-green-700">
                ↑ Stock In
              </TabsTrigger>
              <TabsTrigger value="out" className="text-red-700">
                ↓ Stock Out
              </TabsTrigger>
            </TabsList>

            <TabsContent value={adjustmentType} className="space-y-4 mt-4">
              <div>
                <Label htmlFor="qty">
                  Quantity ({item.unit})
                </Label>
                <Input
                  id="qty"
                  type="number"
                  min="1"
                  max={adjustmentType === 'out' ? item.stock : undefined}
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                />
              </div>

              <div>
                <Label htmlFor="reason">Reason *</Label>
                <Select value={reason} onValueChange={setReason}>
                  <SelectTrigger id="reason">
                    <SelectValue placeholder="Select a reason..." />
                  </SelectTrigger>
                  <SelectContent>
                    {reasons[adjustmentType].map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional details about this adjustment..."
                  rows={2}
                />
              </div>

              {/* Summary */}
              <div className={`p-3 rounded-lg text-sm ${
                adjustmentType === 'in'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              }`}>
                <div className="font-semibold mb-1">
                  {adjustmentType === 'in' ? 'Stock In' : 'Stock Out'}
                </div>
                <div className="text-xs text-gray-600">
                  New stock: <span className="font-bold">{adjustmentType === 'in' 
                    ? item.stock + quantity 
                    : item.stock - quantity
                  } {item.unit}</span>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Confirm Adjustment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

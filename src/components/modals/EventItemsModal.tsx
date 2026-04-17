import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Plus, X } from 'lucide-react';

interface Event {
  id: string;
  name: string;
}

interface InventoryItem {
  id: string;
  name: string;
  unit: string;
}

interface EventItem {
  id: string;
  event_id: string;
  item_id: string;
  allocation_per_beneficiary: number;
  inventory_items: {
    name: string;
    unit: string;
  };
}

interface ItemAllocation {
  itemId: string;
  itemName: string;
  unit: string;
  qtyPerBeneficiary: number;
}

interface EventItemsModalProps {
  open: boolean;
  onClose: () => void;
  event: Event;
}

export function EventItemsModal({ open, onClose, event }: EventItemsModalProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [allocations, setAllocations] = useState<EventItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadItems();
      loadAllocations();
    }
  }, [open, event.id]);

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('id, name, unit')
        .order('name');

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading items:', error);
      toast({
        title: 'Error',
        description: 'Failed to load inventory items',
        variant: 'destructive',
      });
    }
  };

  const loadAllocations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('event_items')
        .select(`
          id,
          event_id,
          item_id,
          allocation_per_beneficiary,
          inventory_items!inner(name, unit)
        `)
        .eq('event_id', event.id);

      if (error) throw error;
      setAllocations(data || []);
    } catch (error) {
      console.error('Error loading allocations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAllocation = async () => {
    if (!selectedItem || quantity < 1) {
      toast({
        title: 'Error',
        description: 'Please select an item and set a quantity',
        variant: 'destructive',
      });
      return;
    }

    // Check if already allocated
    if (allocations.some((a) => a.item_id === selectedItem.id)) {
      toast({
        title: 'Error',
        description: 'This item is already allocated to this event',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase
        .from('event_items')
        .insert([
          {
            event_id: event.id,
            item_id: selectedItem.id,
            allocation_per_beneficiary: quantity,
          },
        ]);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `${selectedItem.name} allocated to event`,
      });

      setSelectedItem(null);
      setQuantity(1);
      loadAllocations();
    } catch (error) {
      console.error('Error adding allocation:', error);
      toast({
        title: 'Error',
        description: 'Failed to allocate item',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAllocation = async (allocationId: string) => {
    try {
      const { error } = await supabase
        .from('event_items')
        .delete()
        .eq('id', allocationId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Item allocation removed',
      });

      loadAllocations();
    } catch (error) {
      console.error('Error removing allocation:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove allocation',
        variant: 'destructive',
      });
    }
  };

  const handleUpdateAllocation = async (allocationId: string, newQty: number) => {
    if (newQty < 1) {
      handleRemoveAllocation(allocationId);
      return;
    }

    try {
      const { error } = await supabase
        .from('event_items')
        .update({ allocation_per_beneficiary: newQty })
        .eq('id', allocationId);

      if (error) throw error;

      loadAllocations();
    } catch (error) {
      console.error('Error updating allocation:', error);
      toast({
        title: 'Error',
        description: 'Failed to update allocation',
        variant: 'destructive',
      });
    }
  };

  const unallocatedItems = items.filter(
    (item) => !allocations.some((a) => a.item_id === item.id)
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Allocate Items to "{event.name}"</DialogTitle>
          <DialogDescription>
            Set how many of each item each beneficiary can claim at this event
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Add new allocation */}
          <div className="border rounded-lg p-4 bg-gray-50">
            <h3 className="font-semibold mb-3">Add Item Allocation</h3>
            <div className="space-y-3">
              <div>
                <Label htmlFor="item-select">Select Item</Label>
                <select
                  id="item-select"
                  value={selectedItem?.id || ''}
                  onChange={(e) => {
                    const item = unallocatedItems.find((i) => i.id === e.target.value);
                    setSelectedItem(item || null);
                  }}
                  className="w-full border rounded px-2 py-2"
                >
                  <option value="">Choose an item...</option>
                  {unallocatedItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="qty-input">
                  Quantity per Beneficiary ({selectedItem?.unit || 'unit'})
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="qty-input"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleAddAllocation}
                    disabled={!selectedItem || saving}
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Current allocations */}
          <div>
            <h3 className="font-semibold mb-3">
              Allocated Items ({allocations.length})
            </h3>
            {loading ? (
              <div className="text-sm text-gray-500">Loading...</div>
            ) : allocations.length === 0 ? (
              <div className="text-sm text-gray-500 py-4">No items allocated yet</div>
            ) : (
              <div className="space-y-2">
                {allocations.map((alloc) => (
                  <div key={alloc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded">
                    <div className="flex-1">
                      <p className="font-medium">{alloc.inventory_items.name}</p>
                      <p className="text-sm text-gray-600">
                        {alloc.allocation_per_beneficiary} {alloc.inventory_items.unit} per beneficiary
                      </p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <Input
                        type="number"
                        min="1"
                        value={alloc.allocation_per_beneficiary}
                        onChange={(e) =>
                          handleUpdateAllocation(alloc.id, parseInt(e.target.value) || 1)
                        }
                        className="w-16"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveAllocation(alloc.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

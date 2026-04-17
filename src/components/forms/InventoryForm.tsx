import { useState, useEffect } from 'react';
import { z } from 'zod';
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
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  description: string | null;
  stock: number;
  low_stock_threshold: number;
  created_at: string;
}

const itemSchema = z.object({
  name: z.string().min(1, 'Item name is required'),
  unit: z.string().min(1, 'Unit is required (e.g., kg, pcs, boxes)'),
  description: z.string().optional(),
  low_stock_threshold: z.coerce.number().min(0, 'Low stock threshold must be 0 or greater'),
  stock: z.coerce.number().min(0, 'Stock must be 0 or greater'),
});

type ItemFormData = z.infer<typeof itemSchema>;

interface InventoryFormProps {
  open: boolean;
  onClose: () => void;
  item?: InventoryItem | null;
}

export function InventoryForm({ open, onClose, item }: InventoryFormProps) {
  const [formData, setFormData] = useState<ItemFormData>({
    name: '',
    unit: '',
    description: '',
    low_stock_threshold: 10,
    stock: 0,
  });
  const [errors, setErrors] = useState<Partial<ItemFormData>>({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        unit: item.unit,
        description: item.description || '',
        low_stock_threshold: item.low_stock_threshold,
        stock: item.stock,
      });
    } else {
      setFormData({
        name: '',
        unit: '',
        description: '',
        low_stock_threshold: 10,
        stock: 0,
      });
    }
    setErrors({});
  }, [item, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validated = itemSchema.parse(formData);
      setSaving(true);

      if (item) {
        // Update existing item
        const { error } = await supabase
          .from('inventory_items')
          .update({
            name: validated.name,
            unit: validated.unit,
            description: validated.description || null,
            low_stock_threshold: validated.low_stock_threshold,
            stock: validated.stock,
          })
          .eq('id', item.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Item "${validated.name}" updated`,
        });
      } else {
        // Create new item
        const { error } = await supabase
          .from('inventory_items')
          .insert([
            {
              name: validated.name,
              unit: validated.unit,
              description: validated.description || null,
              low_stock_threshold: validated.low_stock_threshold,
              stock: validated.stock,
            },
          ]);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Item "${validated.name}" created`,
        });
      }

      onClose();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Partial<ItemFormData> = {};
        error.errors.forEach((err) => {
          const path = err.path[0] as keyof ItemFormData;
          fieldErrors[path] = err.message as any;
        });
        setErrors(fieldErrors);
      } else {
        console.error('Error saving item:', error);
        toast({
          title: 'Error',
          description: 'Failed to save item',
          variant: 'destructive',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Item' : 'Add Inventory Item'}</DialogTitle>
          <DialogDescription>
            {item
              ? 'Update item details'
              : 'Add a new item to your inventory'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Item Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Rice, Medicine Kit, Blankets"
            />
            {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <Label htmlFor="unit">Unit of Measurement</Label>
            <Input
              id="unit"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="e.g., kg, pcs, boxes, liters"
            />
            {errors.unit && <p className="text-sm text-red-600 mt-1">{errors.unit}</p>}
          </div>

          <div>
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Additional details about this item..."
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stock">Current Stock</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
              />
              {errors.stock && <p className="text-sm text-red-600 mt-1">{errors.stock}</p>}
            </div>

            <div>
              <Label htmlFor="threshold">Low Stock Alert (&le;)</Label>
              <Input
                id="threshold"
                type="number"
                min="0"
                value={formData.low_stock_threshold}
                onChange={(e) =>
                  setFormData({ ...formData, low_stock_threshold: parseInt(e.target.value) || 0 })
                }
              />
              {errors.low_stock_threshold && (
                <p className="text-sm text-red-600 mt-1">{errors.low_stock_threshold}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : item ? 'Update Item' : 'Add Item'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

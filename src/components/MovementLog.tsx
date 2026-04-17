import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { ArrowUp, ArrowDown } from 'lucide-react';

interface Movement {
  id: string;
  item_id: string;
  quantity: number;
  reason: string;
  notes: string | null;
  movement_type: 'in' | 'out';
  created_at: string;
  inventory_items: {
    name: string;
    unit: string;
  };
}

interface MovementLogProps {
  itemId?: string; // If provided, only show movements for this item
}

export function MovementLog({ itemId }: MovementLogProps) {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'in' | 'out'>('all');

  useEffect(() => {
    loadMovements();
  }, [itemId]);

  const loadMovements = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('inventory_movements')
        .select(`
          id,
          item_id,
          quantity,
          reason,
          notes,
          movement_type,
          created_at,
          inventory_items!inner(name, unit)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (itemId) {
        query = query.eq('item_id', itemId);
      }

      const { data, error } = await query;

      if (error) throw error;
      setMovements(data || []);
    } catch (error) {
      console.error('Error loading movements:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMovements = movements.filter((movement) => {
    const matchesType = filterType === 'all' || movement.movement_type === filterType;
    const matchesSearch =
      movement.inventory_items.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      movement.reason.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Stock Movement Log</CardTitle>
        <CardDescription>Audit trail of all inventory adjustments</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <label className="text-sm font-medium">Search</label>
            <Input
              placeholder="Item name or reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Type</label>
            <Select value={filterType} onValueChange={(v) => setFilterType(v as any)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="in">Stock In</SelectItem>
                <SelectItem value="out">Stock Out</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading movements...</div>
        ) : filteredMovements.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm || filterType !== 'all'
              ? 'No movements match your filters'
              : 'No stock movements yet'}
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredMovements.map((movement) => (
              <div
                key={movement.id}
                className="flex items-start gap-3 p-3 rounded-lg border hover:bg-gray-50 transition"
              >
                {/* Icon */}
                <div className={`flex-shrink-0 mt-1 ${
                  movement.movement_type === 'in'
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}>
                  {movement.movement_type === 'in' ? (
                    <ArrowUp className="w-4 h-4" />
                  ) : (
                    <ArrowDown className="w-4 h-4" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">
                      {movement.inventory_items.name}
                    </span>
                    <Badge variant={movement.movement_type === 'in' ? 'default' : 'destructive'}>
                      {movement.movement_type === 'in' ? '+' : '−'}{movement.quantity} {movement.inventory_items.unit}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700">{movement.reason}</p>
                  {movement.notes && (
                    <p className="text-xs text-gray-600 mt-1 italic">
                      "{movement.notes}"
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    {format(new Date(movement.created_at), 'MMM d, yyyy h:mm a')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Event {
  id: string;
  name: string;
  location: string;
  starts_at: string;
  ends_at: string;
  description: string | null;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  created_at: string;
}

const eventSchema = z.object({
  name: z.string().min(1, 'Event name is required'),
  location: z.string().min(1, 'Location is required'),
  starts_at: z.string().min(1, 'Start date is required'),
  ends_at: z.string().min(1, 'End date is required'),
  description: z.string().optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'cancelled']),
});

type EventFormData = z.infer<typeof eventSchema>;

interface EventFormProps {
  open: boolean;
  onClose: () => void;
  event?: Event | null;
}

export function EventForm({ open, onClose, event }: EventFormProps) {
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    location: '',
    starts_at: '',
    ends_at: '',
    description: '',
    status: 'upcoming',
  });
  const [errors, setErrors] = useState<Partial<EventFormData>>({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (event) {
      setFormData({
        name: event.name,
        location: event.location,
        starts_at: formatDatetimeLocal(event.starts_at),
        ends_at: formatDatetimeLocal(event.ends_at),
        description: event.description || '',
        status: event.status,
      });
    } else {
      setFormData({
        name: '',
        location: '',
        starts_at: '',
        ends_at: '',
        description: '',
        status: 'upcoming',
      });
    }
    setErrors({});
  }, [event, open]);

  const formatDatetimeLocal = (dateString: string): string => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const validated = eventSchema.parse(formData);
      setSaving(true);

      if (event) {
        // Update existing event
        const { error } = await supabase
          .from('events')
          .update({
            name: validated.name,
            location: validated.location,
            starts_at: validated.starts_at,
            ends_at: validated.ends_at,
            description: validated.description || null,
            status: validated.status,
          })
          .eq('id', event.id);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Event "${validated.name}" updated`,
        });
      } else {
        // Create new event
        const { error } = await supabase
          .from('events')
          .insert([
            {
              name: validated.name,
              location: validated.location,
              starts_at: validated.starts_at,
              ends_at: validated.ends_at,
              description: validated.description || null,
              status: validated.status,
            },
          ]);

        if (error) throw error;

        toast({
          title: 'Success',
          description: `Event "${validated.name}" created`,
        });
      }

      onClose();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Partial<EventFormData> = {};
        error.errors.forEach((err) => {
          const path = err.path[0] as keyof EventFormData;
          fieldErrors[path] = err.message as any;
        });
        setErrors(fieldErrors);
      } else {
        console.error('Error saving event:', error);
        toast({
          title: 'Error',
          description: 'Failed to save event',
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
          <DialogTitle>{event ? 'Edit Event' : 'Create Event'}</DialogTitle>
          <DialogDescription>
            {event ? 'Update event details' : 'Create a new relief distribution event'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Event Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., May Relief Distribution"
            />
            {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g., Community Center, Main St"
            />
            {errors.location && <p className="text-sm text-red-600 mt-1">{errors.location}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="starts_at">Start Date & Time</Label>
              <Input
                id="starts_at"
                type="datetime-local"
                value={formData.starts_at}
                onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
              />
              {errors.starts_at && <p className="text-sm text-red-600 mt-1">{errors.starts_at}</p>}
            </div>

            <div>
              <Label htmlFor="ends_at">End Date & Time</Label>
              <Input
                id="ends_at"
                type="datetime-local"
                value={formData.ends_at}
                onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
              />
              {errors.ends_at && <p className="text-sm text-red-600 mt-1">{errors.ends_at}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Event details, special notes..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as any })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

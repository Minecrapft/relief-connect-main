import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Calendar, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Event {
  id: string;
  name: string;
  starts_at: string;
  status: string;
}

interface StaffBulkAssignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffId: string;
  staffName: string;
  onSuccess: () => void;
}

export default function StaffBulkAssignModal({
  open,
  onOpenChange,
  staffId,
  staffName,
  onSuccess,
}: StaffBulkAssignModalProps) {
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      loadEvents();
    }
  }, [open]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get all events
      const { data: eventsData, error: eventsError } = await supabase
        .from('events')
        .select('id, name, starts_at, status')
        .in('status', ['upcoming', 'active', 'completed'])
        .order('starts_at', { ascending: true });

      if (eventsError) throw eventsError;

      // Get current assignments for this staff
      const { data: assignmentsData, error: assignError } = await supabase
        .from('staff_assignments')
        .select('event_id')
        .eq('staff_id', staffId);

      if (assignError) throw assignError;

      const currentAssignments = new Set(
        assignmentsData?.map((a: any) => a.event_id) || []
      );

      setEvents(eventsData || []);
      setSelectedEvents(currentAssignments);
    } catch (err) {
      console.error('Error loading events:', err);
      setError('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEvent = (eventId: string) => {
    const newSelected = new Set(selectedEvents);
    if (newSelected.has(eventId)) {
      newSelected.delete(eventId);
    } else {
      newSelected.add(eventId);
    }
    setSelectedEvents(newSelected);
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Get current assignments
      const { data: currentAssignments, error: fetchError } = await supabase
        .from('staff_assignments')
        .select('event_id')
        .eq('staff_id', staffId);

      if (fetchError) throw fetchError;

      const currentEventIds = new Set(
        currentAssignments?.map((a: any) => a.event_id) || []
      );

      // Find assignments to delete and add
      const toDelete = Array.from(currentEventIds).filter(
        (id) => !selectedEvents.has(id)
      );
      const toAdd = Array.from(selectedEvents).filter(
        (id) => !currentEventIds.has(id)
      );

      // Delete removed assignments
      if (toDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('staff_assignments')
          .delete()
          .eq('staff_id', staffId)
          .in('event_id', toDelete);

        if (deleteError) throw deleteError;
      }

      // Add new assignments
      if (toAdd.length > 0) {
        const { error: insertError } = await supabase
          .from('staff_assignments')
          .insert(
            toAdd.map((eventId) => ({
              staff_id: staffId,
              event_id: eventId,
            }))
          );

        if (insertError) throw insertError;
      }

      toast({
        title: 'Assignments updated',
        description: `${staffName} has been assigned to ${selectedEvents.size} event${selectedEvents.size !== 1 ? 's' : ''}.`,
      });

      onOpenChange(false);
      onSuccess();
    } catch (err) {
      console.error('Error saving assignments:', err);
      toast({
        title: 'Error',
        description: 'Failed to update assignments. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Assign Events to {staffName}</DialogTitle>
          <DialogDescription>
            Select which relief events this staff member should be assigned to
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : events.length > 0 ? (
          <>
            {/* Events List */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    id={`event-${event.id}`}
                    checked={selectedEvents.has(event.id)}
                    onCheckedChange={() => handleToggleEvent(event.id)}
                    disabled={saving}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <Label
                      htmlFor={`event-${event.id}`}
                      className="font-medium text-foreground cursor-pointer flex items-center gap-2"
                    >
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {event.name}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(event.starts_at).toLocaleDateString()} •{' '}
                      <span className="capitalize">{event.status}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="bg-muted/50 rounded-lg p-3 text-sm">
              <p className="font-medium text-foreground">
                {selectedEvents.size} event{selectedEvents.size !== 1 ? 's' : ''} selected
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end pt-4">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-secondary hover:bg-secondary/90"
              >
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Update Assignments
              </Button>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No events available to assign</p>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="mt-4"
            >
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

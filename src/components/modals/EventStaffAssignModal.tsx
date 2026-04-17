import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Loader2 } from 'lucide-react';

interface Event {
  id: string;
  name: string;
}

interface StaffMember {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  is_active: boolean;
}

interface StaffAssignment {
  staff_id: string;
  event_id: string;
}

interface EventStaffAssignModalProps {
  open: boolean;
  onClose: () => void;
  event: Event;
}

export function EventStaffAssignModal({ open, onClose, event }: EventStaffAssignModalProps) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [assignments, setAssignments] = useState<StaffAssignment[]>([]);
  const [selectedStaffIds, setSelectedStaffIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadStaff();
      loadAssignments();
    }
  }, [open, event.id]);

  const loadStaff = async () => {
    try {
      const { data, error } = await supabase
        .from('staff')
        .select('id, user_id, email, full_name, is_active')
        .eq('is_active', true)
        .order('full_name');

      if (error) throw error;
      setStaff(data || []);
    } catch (error) {
      console.error('Error loading staff:', error);
      toast({
        title: 'Error',
        description: 'Failed to load staff members',
        variant: 'destructive',
      });
    }
  };

  const loadAssignments = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('staff_assignments')
        .select('staff_id, event_id')
        .eq('event_id', event.id);

      if (error) throw error;

      const assignmentMap = new Set(data?.map((a) => a.staff_id) || []);
      setAssignments(data || []);
      setSelectedStaffIds(assignmentMap);
    } catch (error) {
      console.error('Error loading assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStaff = (staffId: string) => {
    const newSelected = new Set(selectedStaffIds);
    if (newSelected.has(staffId)) {
      newSelected.delete(staffId);
    } else {
      newSelected.add(staffId);
    }
    setSelectedStaffIds(newSelected);
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Get currently assigned staff IDs
      const currentAssignedIds = new Set(assignments.map((a) => a.staff_id));

      // Find staff to remove (were assigned but not in selected anymore)
      const toRemove = Array.from(currentAssignedIds).filter(
        (id) => !selectedStaffIds.has(id)
      );

      // Find staff to add (selected but not yet assigned)
      const toAdd = Array.from(selectedStaffIds).filter(
        (id) => !currentAssignedIds.has(id)
      );

      // Remove assignments
      if (toRemove.length > 0) {
        const { error } = await supabase
          .from('staff_assignments')
          .delete()
          .eq('event_id', event.id)
          .in('staff_id', toRemove);

        if (error) throw error;
      }

      // Add new assignments
      if (toAdd.length > 0) {
        const { error } = await supabase
          .from('staff_assignments')
          .insert(
            toAdd.map((staffId) => ({
              staff_id: staffId,
              event_id: event.id,
            }))
          );

        if (error) throw error;
      }

      toast({
        title: 'Success',
        description: `Staff assignments updated`,
      });

      onClose();
    } catch (error) {
      console.error('Error saving assignments:', error);
      toast({
        title: 'Error',
        description: 'Failed to update staff assignments',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Staff to "{event.name}"</DialogTitle>
          <DialogDescription>
            Select which staff members will work this event
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 max-h-96 overflow-y-auto py-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
            </div>
          ) : staff.length === 0 ? (
            <div className="text-sm text-gray-500 py-4 text-center">
              No active staff members found
            </div>
          ) : (
            staff.map((staffMember) => (
              <div
                key={staffMember.id}
                className="flex items-center gap-3 p-3 rounded border hover:bg-gray-50"
              >
                <Checkbox
                  checked={selectedStaffIds.has(staffMember.id)}
                  onCheckedChange={() => handleToggleStaff(staffMember.id)}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{staffMember.full_name}</p>
                  <p className="text-xs text-gray-600">{staffMember.email}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="text-sm text-gray-600">
          {selectedStaffIds.size} staff member{selectedStaffIds.size !== 1 ? 's' : ''} selected
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Assignments'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

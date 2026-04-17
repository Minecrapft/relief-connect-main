import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Users,
  Mail,
  Calendar,
  Trash2,
  Plus,
  Search,
  AlertCircle,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import StaffInviteForm from '@/components/forms/StaffInviteForm';
import StaffBulkAssignModal from '@/components/modals/StaffBulkAssignModal';

interface Staff {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  last_assignment: string | null;
  _count?: {
    staff_assignments: number;
  };
}

interface StaffWithAssignments {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  assigned_event_count: number;
}

export function AdminStaff() {
  const { toast } = useToast();
  const [staff, setStaff] = useState<StaffWithAssignments[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get all users with staff role
      const { data: staffData, error: staffError } = await supabase
        .from('user_roles')
        .select(
          `
          user_id,
          users(id, email),
          staff_assignments(id)
        `
        )
        .eq('role', 'staff');

      if (staffError) throw staffError;

      // Get user profiles for names
      const userIds = staffData?.map((s: any) => s.user_id) || [];
      if (userIds.length === 0) {
        setStaff([]);
        setLoading(false);
        return;
      }

      const { data: profilesData, error: profileError } = await supabase
        .from('user_profiles')
        .select('user_id, full_name, is_active, created_at')
        .in('user_id', userIds);

      if (profileError) throw profileError;

      // Combine data
      const combinedStaff: StaffWithAssignments[] = (staffData || []).map((s: any) => {
        const profile = profilesData?.find((p: any) => p.user_id === s.user_id);
        return {
          id: s.user_id,
          email: s.users?.email || '',
          full_name: profile?.full_name || 'Unknown',
          is_active: profile?.is_active !== false,
          created_at: profile?.created_at || new Date().toISOString(),
          assigned_event_count: s.staff_assignments?.length || 0,
        };
      });

      setStaff(combinedStaff);
    } catch (err) {
      console.error('Error loading staff:', err);
      setError('Failed to load staff. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (staffId: string) => {
    if (!confirm('Deactivate this staff member? They will no longer be able to access the system.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_active: false })
        .eq('user_id', staffId);

      if (error) throw error;

      toast({
        title: 'Staff deactivated',
        description: 'They can be reactivated later if needed.',
      });

      // Reload staff
      loadStaff();
    } catch (err) {
      console.error('Error deactivating staff:', err);
      toast({
        title: 'Error',
        description: 'Failed to deactivate staff member.',
        variant: 'destructive',
      });
    }
  };

  const handleReactivate = async (staffId: string) => {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_active: true })
        .eq('user_id', staffId);

      if (error) throw error;

      toast({
        title: 'Staff reactivated',
        description: 'They can now access the system again.',
      });

      loadStaff();
    } catch (err) {
      console.error('Error reactivating staff:', err);
      toast({
        title: 'Error',
        description: 'Failed to reactivate staff member.',
        variant: 'destructive',
      });
    }
  };

  const handleInviteSuccess = () => {
    setInviteModalOpen(false);
    loadStaff();
  };

  const handleBulkAssignSuccess = () => {
    setBulkAssignOpen(false);
    loadStaff();
  };

  const filteredStaff = staff.filter(
    (s) =>
      s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeStaff = staff.filter((s) => s.is_active).length;
  const totalAssignments = staff.reduce((sum, s) => sum + s.assigned_event_count, 0);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-2xl font-semibold">Loading staff...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold text-foreground">Staff Management</h1>
        <p className="text-lg text-muted-foreground">Invite, manage, and assign staff to relief events</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Total Staff
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{staff.length}</div>
            <p className="text-xs text-muted-foreground mt-1">{activeStaff} active</p>
          </CardContent>
        </Card>

        <Card className="border-secondary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4 text-secondary" />
              Event Assignments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-secondary">{totalAssignments}</div>
            <p className="text-xs text-muted-foreground mt-1">across all staff</p>
          </CardContent>
        </Card>

        <Card className="border-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent" />
              Invite New
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => setInviteModalOpen(true)}
              className="w-full bg-accent hover:bg-accent/90 mt-2"
              size="sm"
            >
              <Plus className="h-4 w-4 mr-1" />
              Send Invite
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Staff List */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Staff Members</CardTitle>
              <CardDescription>Click a staff member to manage assignments</CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredStaff.length > 0 ? (
            <div className="space-y-3">
              {filteredStaff.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-foreground">{s.full_name}</p>
                          {!s.is_active && <Badge variant="secondary">Inactive</Badge>}
                          {s.is_active && <Badge className="bg-green-600">Active</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground">{s.email}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {s.assigned_event_count} event{s.assigned_event_count !== 1 ? 's' : ''}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Joined {new Date(s.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 w-full sm:w-auto sm:flex-col lg:flex-row">
                    {s.is_active ? (
                      <>
                        <Button
                          onClick={() => {
                            setSelectedStaff(s.id);
                            setBulkAssignOpen(true);
                          }}
                          variant="outline"
                          size="sm"
                          className="flex-1 sm:flex-none"
                        >
                          Assign Events
                        </Button>
                        <Button
                          onClick={() => handleDeactivate(s.id)}
                          variant="outline"
                          size="sm"
                          className="flex-1 sm:flex-none text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Deactivate
                        </Button>
                      </>
                    ) : (
                      <Button
                        onClick={() => handleReactivate(s.id)}
                        variant="outline"
                        size="sm"
                        className="flex-1 sm:flex-none text-green-600 hover:text-green-600"
                      >
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Reactivate
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">
                {searchTerm ? 'No staff members match your search' : 'No staff members yet'}
              </p>
              <Button
                onClick={() => setInviteModalOpen(true)}
                className="mt-4 bg-accent hover:bg-accent/90"
              >
                Invite First Staff Member
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <StaffInviteForm open={inviteModalOpen} onOpenChange={setInviteModalOpen} onSuccess={handleInviteSuccess} />

      {selectedStaff && (
        <StaffBulkAssignModal
          open={bulkAssignOpen}
          onOpenChange={setBulkAssignOpen}
          staffId={selectedStaff}
          staffName={staff.find((s) => s.id === selectedStaff)?.full_name || 'Staff Member'}
          onSuccess={handleBulkAssignSuccess}
        />
      )}
    </div>
  );
}

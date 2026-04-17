import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Users,
  Clock,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Package,
  CheckCircle,
  Plus,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface KPIData {
  approvedBeneficiaries: number;
  pendingApprovals: number;
  activeEvents: number;
  lowStockItems: number;
  recentDistributions: number;
}

interface ActivityEvent {
  id: string;
  type: 'approval' | 'distribution' | 'event_created' | 'stock_adjustment';
  title: string;
  description: string;
  timestamp: string;
  icon: React.ReactNode;
  color: string;
}

export default function AdminHome() {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState<KPIData>({
    approvedBeneficiaries: 0,
    pendingApprovals: 0,
    activeEvents: 0,
    lowStockItems: 0,
    recentDistributions: 0,
  });
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const now = new Date().toISOString();

      // Load KPIs in parallel
      const [
        approvedData,
        pendingData,
        activeEventsData,
        lowStockData,
        distributionsData,
        recentApprovals,
        recentDistributions,
        recentEvents,
        recentStockAdj,
      ] = await Promise.all([
        // Approved beneficiaries count
        supabase.from('beneficiaries').select('id', { count: 'exact', head: true }).eq('status', 'approved'),

        // Pending approvals count
        supabase.from('beneficiaries').select('id', { count: 'exact', head: true }).eq('status', 'pending'),

        // Active events count
        supabase
          .from('events')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active'),

        // Low stock items count
        supabase
          .from('inventory_items')
          .select('id, stock, low_stock_threshold')
          .then((res) => {
            const lowStockCount = (res.data || []).filter(
              (item: any) => item.stock <= item.low_stock_threshold
            ).length;
            return { ...res, count: lowStockCount };
          }),

        // Recent distributions (this week)
        supabase
          .from('distributions')
          .select('id', { count: 'exact', head: true })
          .gt('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),

        // Recent approvals for activity feed
        supabase
          .from('beneficiaries')
          .select('id, full_name, approved_at, status')
          .eq('status', 'approved')
          .not('approved_at', 'is', null)
          .order('approved_at', { ascending: false })
          .limit(3),

        // Recent distributions for activity feed
        supabase
          .from('distributions')
          .select('id, created_at, beneficiaries(full_name)')
          .order('created_at', { ascending: false })
          .limit(3),

        // Recent events for activity feed
        supabase
          .from('events')
          .select('id, name, created_at, status')
          .order('created_at', { ascending: false })
          .limit(3),

        // Recent stock adjustments for activity feed
        supabase
          .from('inventory_movements')
          .select('id, quantity, created_at, reason, inventory_items(name)')
          .order('created_at', { ascending: false })
          .limit(2),
      ]);

      // Set KPI counts
      setKpis({
        approvedBeneficiaries: approvedData.count || 0,
        pendingApprovals: pendingData.count || 0,
        activeEvents: activeEventsData.count || 0,
        lowStockItems: (lowStockData as any).count || 0,
        recentDistributions: distributionsData.count || 0,
      });

      // Build activity feed
      const activityEvents: ActivityEvent[] = [];

      // Add recent approvals
      if (recentApprovals.data) {
        recentApprovals.data.forEach((approval: any) => {
          activityEvents.push({
            id: `approval-${approval.id}`,
            type: 'approval',
            title: 'Beneficiary Approved',
            description: `${approval.full_name} was approved for relief assistance`,
            timestamp: approval.approved_at,
            icon: <CheckCircle className="h-5 w-5 text-green-600" />,
            color: 'bg-green-50 border-green-200',
          });
        });
      }

      // Add recent distributions
      if (recentDistributions.data) {
        recentDistributions.data.forEach((dist: any) => {
          activityEvents.push({
            id: `dist-${dist.id}`,
            type: 'distribution',
            title: 'Distribution Logged',
            description: `Relief distributed to ${(dist.beneficiaries as any)?.full_name || 'beneficiary'}`,
            timestamp: dist.created_at,
            icon: <Package className="h-5 w-5 text-blue-600" />,
            color: 'bg-blue-50 border-blue-200',
          });
        });
      }

      // Add recent events
      if (recentEvents.data) {
        recentEvents.data.forEach((event: any) => {
          activityEvents.push({
            id: `event-${event.id}`,
            type: 'event_created',
            title: 'Event Created',
            description: `"${event.name}" scheduled for relief distribution`,
            timestamp: event.created_at,
            icon: <Calendar className="h-5 w-5 text-purple-600" />,
            color: 'bg-purple-50 border-purple-200',
          });
        });
      }

      // Add recent stock adjustments
      if (recentStockAdj.data) {
        recentStockAdj.data.forEach((adj: any) => {
          const isIncoming = adj.quantity > 0;
          activityEvents.push({
            id: `stock-${adj.id}`,
            type: 'stock_adjustment',
            title: isIncoming ? 'Stock Received' : 'Stock Removed',
            description: `${Math.abs(adj.quantity)} units of ${(adj.inventory_items as any)?.name || 'item'} - ${adj.reason}`,
            timestamp: adj.created_at,
            icon: isIncoming ? (
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-orange-600" />
            ),
            color: isIncoming ? 'bg-emerald-50 border-emerald-200' : 'bg-orange-50 border-orange-200',
          });
        });
      }

      // Sort by timestamp and limit to 10
      const sortedActivity = activityEvents
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 10);

      setActivity(sortedActivity);
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-4xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-lg text-muted-foreground">System overview and quick actions for relief operations</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        {/* Approved Beneficiaries */}
        <Card className="border-primary/20 hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Approved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{kpis.approvedBeneficiaries}</div>
            <p className="text-xs text-muted-foreground mt-1">beneficiaries verified</p>
          </CardContent>
        </Card>

        {/* Pending Approvals */}
        <Card
          className={`border-accent/20 hover:shadow-lg transition-shadow cursor-pointer ${
            kpis.pendingApprovals > 0 ? 'bg-accent/5' : ''
          }`}
          onClick={() => navigate('/admin/beneficiaries?tab=pending')}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              <div className="text-3xl font-bold text-accent">{kpis.pendingApprovals}</div>
              {kpis.pendingApprovals > 0 && <Badge className="bg-accent text-white mb-1">Action</Badge>}
            </div>
            <p className="text-xs text-muted-foreground mt-1">awaiting review</p>
          </CardContent>
        </Card>

        {/* Active Events */}
        <Card className="border-secondary/20 hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4 text-secondary" />
              Active
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-secondary">{kpis.activeEvents}</div>
            <p className="text-xs text-muted-foreground mt-1">events in progress</p>
          </CardContent>
        </Card>

        {/* Low Stock Items */}
        <Card className={`border-destructive/20 hover:shadow-lg transition-shadow ${kpis.lowStockItems > 0 ? 'bg-destructive/5' : ''}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Low Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">{kpis.lowStockItems}</div>
            <p className="text-xs text-muted-foreground mt-1">items need attention</p>
          </CardContent>
        </Card>

        {/* Recent Distributions */}
        <Card className="border-green-200/50 hover:shadow-lg transition-shadow">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              Distributed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{kpis.recentDistributions}</div>
            <p className="text-xs text-muted-foreground mt-1">this week</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Activity Feed */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <Card className="lg:col-span-1 border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
            <CardDescription>Common admin tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {kpis.pendingApprovals > 0 && (
              <Button
                onClick={() => navigate('/admin/beneficiaries')}
                className="w-full bg-accent hover:bg-accent/90 justify-between"
              >
                <span>Review Approvals ({kpis.pendingApprovals})</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            <Button
              onClick={() => navigate('/admin/events')}
              variant="outline"
              className="w-full justify-between"
            >
              <span>Manage Events</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => navigate('/admin/inventory')}
              variant="outline"
              className="w-full justify-between"
            >
              <span>Check Inventory</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => navigate('/admin/reports')}
              variant="outline"
              className="w-full justify-between"
            >
              <span>View Reports & Analytics</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => navigate('/admin/beneficiaries')}
              variant="outline"
              className="w-full justify-between"
            >
              <span>Approve Beneficiaries</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <div className="border-t pt-3">
              <Button onClick={() => navigate('/admin/events')} className="w-full gap-2" size="sm">
                <Plus className="h-4 w-4" />
                Create New Event
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Activity Feed */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Recent Activity</CardTitle>
            <CardDescription>Latest operations in the system</CardDescription>
          </CardHeader>
          <CardContent>
            {activity.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {activity.map((event) => (
                  <div
                    key={event.id}
                    className={`flex gap-4 p-3 rounded-lg border transition-colors ${event.color}`}
                  >
                    <div className="mt-0.5">{event.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground">{event.title}</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground text-sm">No recent activity</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* System Status */}
      <Card className="border-green-200/50 bg-green-50/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Database</p>
              <p className="font-semibold text-green-600">Connected</p>
            </div>
            <div>
              <p className="text-muted-foreground">Auth System</p>
              <p className="font-semibold text-green-600">Active</p>
            </div>
            <div>
              <p className="text-muted-foreground">QR Scanning</p>
              <p className="font-semibold text-green-600">Enabled</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

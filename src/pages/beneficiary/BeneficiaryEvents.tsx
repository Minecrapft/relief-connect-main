import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Calendar, MapPin, Clock } from 'lucide-react';
import UpcomingEventsCard from '@/components/UpcomingEventsCard';

interface EventWithAllocations {
  id: string;
  name: string;
  location: string;
  description: string;
  starts_at: string;
  ends_at: string;
  status: string;
  event_items: Array<{
    id: string;
    quantity_per_beneficiary: number;
    inventory_items: {
      id: string;
      name: string;
      unit: string;
    };
  }>;
}

export default function BeneficiaryEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventWithAllocations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('upcoming');

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get current time
      const now = new Date().toISOString();

      // Query events that are upcoming or active with allocations
      const { data, error: fetchError } = await supabase
        .from('events')
        .select(
          `
          id,
          name,
          location,
          description,
          starts_at,
          ends_at,
          status,
          event_items (
            id,
            quantity_per_beneficiary,
            inventory_items (
              id,
              name,
              unit
            )
          )
        `
        )
        .in('status', ['upcoming', 'active'])
        .order('starts_at', { ascending: true });

      if (fetchError) throw fetchError;
      setEvents(data || []);
    } catch (err) {
      console.error('Error loading events:', err);
      setError('Failed to load events. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const upcomingEvents = events.filter((e) => new Date(e.starts_at) > new Date());
  const activeEvents = events.filter((e) => {
    const now = new Date();
    return new Date(e.starts_at) <= now && new Date(e.ends_at) >= now;
  });

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-2xl font-semibold">Loading events...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 p-4">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="mb-2 text-4xl font-bold text-foreground">Relief Events</h1>
          <p className="text-lg text-muted-foreground">
            Find upcoming relief distribution events where you can claim assistance
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Events Tabs */}
        {events.length > 0 ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upcoming">
                Upcoming ({upcomingEvents.length})
              </TabsTrigger>
              <TabsTrigger value="active">
                Active Now ({activeEvents.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4 pt-6">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <UpcomingEventsCard key={event.id} event={event} />
                ))
              ) : (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Calendar className="mb-3 h-12 w-12 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">No upcoming events scheduled yet</p>
                    <p className="text-sm text-muted-foreground">Check back soon!</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="active" className="space-y-4 pt-6">
              {activeEvents.length > 0 ? (
                activeEvents.map((event) => (
                  <UpcomingEventsCard key={event.id} event={event} isActive />
                ))
              ) : (
                <Card className="border-dashed">
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <MapPin className="mb-3 h-12 w-12 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">No active events at this time</p>
                    <p className="text-sm text-muted-foreground">Check upcoming events above</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Calendar className="mb-4 h-16 w-16 text-muted-foreground opacity-30" />
              <h3 className="mb-2 text-lg font-semibold text-foreground">No events available</h3>
              <p className="text-muted-foreground">Relief events will be displayed here once scheduled by administrators</p>
            </CardContent>
          </Card>
        )}

        {/* Info Card */}
        <Card className="mt-8 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">ℹ️ How Relief Events Work</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              • <strong>Upcoming Events</strong>: Relief events scheduled for future dates
            </p>
            <p>
              • <strong>Items Available</strong>: Shows what relief items you can claim at each event
            </p>
            <p>
              • <strong>Location & Time</strong>: Event details help you plan to attend
            </p>
            <p>
              • Visit the event at the scheduled time to collect your assistance
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

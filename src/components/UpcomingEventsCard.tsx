import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, Package, Bell, BellOff } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';

interface Event {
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

interface UpcomingEventsCardProps {
  event: Event;
  isActive?: boolean;
}

export default function UpcomingEventsCard({ event, isActive = false }: UpcomingEventsCardProps) {
  const [countdown, setCountdown] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
  } | null>(null);
  const [reminderSet, setReminderSet] = useState(false);
  const [notificationsSupported, setNotificationsSupported] = useState(false);

  useEffect(() => {
    setNotificationsSupported('Notification' in window);
    // Check if reminder was already set for this event
    const reminders = JSON.parse(localStorage.getItem('eventReminders') || '[]');
    setReminderSet(reminders.includes(event.id));
  }, [event.id]);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const eventStart = new Date(event.starts_at);
      const diff = eventStart.getTime() - now.getTime();

      if (diff <= 0) {
        setCountdown('Event has started or ended');
        setTimeRemaining(null);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      setTimeRemaining({ days, hours, minutes });
      setCountdown(`${days}d ${hours}h ${minutes}m remaining`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [event.starts_at]);

  const eventDate = new Date(event.starts_at);
  const eventEndDate = new Date(event.ends_at);
  const formattedDate = format(eventDate, 'MMM d, yyyy');
  const formattedStartTime = format(eventDate, 'h:mm a');
  const formattedEndTime = format(eventEndDate, 'h:mm a');

  const hasAllocations = event.event_items && event.event_items.length > 0;

  const handleSetReminder = async () => {
    if (!notificationsSupported) {
      toast.error('Browser notifications are not supported');
      return;
    }
    
    if (Notification.permission === 'denied') {
      toast.error('Notification permission was denied. Please enable it in browser settings.');
      return;
    }
    
    if (Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast.error('Notification permission required to set reminders');
        return;
      }
    }
    
    // Save reminder to localStorage
    const reminders = JSON.parse(localStorage.getItem('eventReminders') || '[]');
    if (!reminders.includes(event.id)) {
      reminders.push(event.id);
      localStorage.setItem('eventReminders', JSON.stringify(reminders));
    }
    setReminderSet(true);
    toast.success(`Reminder set for ${event.name}`);
    
    // Schedule notification for 1 hour before event
    const eventTime = new Date(event.starts_at).getTime();
    const notifyTime = eventTime - (60 * 60 * 1000); // 1 hour before
    const now = Date.now();
    
    if (notifyTime > now) {
      const timeoutId = setTimeout(() => {
        new Notification('QRelief Event Reminder', {
          body: `${event.name} starts in 1 hour at ${event.location}`,
          icon: '/favicon.ico',
          tag: event.id,
        });
      }, notifyTime - now);
      
      // Store timeout ID to allow cancellation
      const timeoutIds = JSON.parse(localStorage.getItem('eventReminderTimeouts') || '{}');
      timeoutIds[event.id] = timeoutId;
      localStorage.setItem('eventReminderTimeouts', JSON.stringify(timeoutIds));
    }
  };

  const handleCancelReminder = () => {
    const reminders = JSON.parse(localStorage.getItem('eventReminders') || '[]');
    const updated = reminders.filter((id: string) => id !== event.id);
    localStorage.setItem('eventReminders', JSON.stringify(updated));
    
    // Clear scheduled notification
    const timeoutIds = JSON.parse(localStorage.getItem('eventReminderTimeouts') || '{}');
    if (timeoutIds[event.id]) {
      clearTimeout(timeoutIds[event.id]);
      delete timeoutIds[event.id];
      localStorage.setItem('eventReminderTimeouts', JSON.stringify(timeoutIds));
    }
    
    setReminderSet(false);
    toast.success('Reminder cancelled');
  };

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-lg ${isActive ? 'border-secondary bg-secondary/5' : 'border-primary/20'}`}>
      <CardHeader className={`pb-3 ${isActive ? 'bg-gradient-to-r from-secondary/10 to-secondary/5' : 'bg-gradient-to-r from-primary/10 to-primary/5'}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-2xl font-bold text-foreground">{event.name}</CardTitle>
            <CardDescription className="mt-1 flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {event.location}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {isActive && <Badge className="bg-secondary text-white">Active Now</Badge>}
            <Badge variant="outline" className="capitalize">
              {event.status}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-6">
        {/* Countdown Timer */}
        {!isActive && countdown && (
          <div className={`rounded-lg p-4 ${timeRemaining && timeRemaining.days === 0 ? 'bg-accent/10 text-accent' : 'bg-primary/10 text-primary'}`}>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              <div>
                <p className="text-sm font-semibold">Event starts in:</p>
                <p className="text-lg font-bold">{countdown}</p>
              </div>
            </div>
          </div>
        )}

        {/* Event Date & Time */}
        <div className="grid grid-cols-2 gap-4 rounded-lg bg-muted/50 p-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Date</p>
            <p className="text-sm font-medium text-foreground">{formattedDate}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Time</p>
            <p className="text-sm font-medium text-foreground">
              {formattedStartTime} - {formattedEndTime}
            </p>
          </div>
        </div>

        {/* Description */}
        {event.description && (
          <div>
            <p className="text-sm text-muted-foreground">{event.description}</p>
          </div>
        )}

        {/* Items Available */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            <h4 className="font-semibold text-foreground">Items Available for You</h4>
          </div>

          {hasAllocations ? (
            <div className="space-y-2">
              {event.event_items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-background p-3"
                >
                  <div>
                    <p className="font-medium text-foreground">{item.inventory_items.name}</p>
                    <p className="text-xs text-muted-foreground">{item.inventory_items.unit}</p>
                  </div>
                  <Badge className="bg-primary text-white">
                    {item.quantity_per_beneficiary} {item.inventory_items.unit}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-muted-foreground/50 p-4 text-center">
              <p className="text-sm text-muted-foreground">No items allocated to this event yet</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-4">
          {isActive ? (
            <Button className="w-full bg-secondary hover:bg-secondary/90">
              <MapPin className="mr-2 h-4 w-4" />
              Event Location
            </Button>
          ) : (
            <>
              <Button variant="outline" className="flex-1">
                <Calendar className="mr-2 h-4 w-4" />
                Add to Calendar
              </Button>
              {notificationsSupported && (
                reminderSet ? (
                  <Button 
                    variant="secondary" 
                    className="flex-1" 
                    onClick={handleCancelReminder}
                  >
                    <BellOff className="mr-2 h-4 w-4" />
                    Cancel Reminder
                  </Button>
                ) : (
                  <Button 
                    variant="outline" 
                    className="flex-1" 
                    onClick={handleSetReminder}
                  >
                    <Bell className="mr-2 h-4 w-4" />
                    Remind Me
                  </Button>
                )
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

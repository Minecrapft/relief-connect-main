import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Download, RefreshCw, BarChart3, Package, Users, Calendar } from "lucide-react";
import { format, subDays, startOfDay, endOfDay, parseISO } from "date-fns";
import { toast } from "sonner";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export default function AdminReports() {
  const [loading, setLoading] = useState(true);
  const [distributionsData, setDistributionsData] = useState<any[]>([]);
  const [inventoryData, setInventoryData] = useState<any[]>([]);
  const [staffData, setStaffData] = useState<any[]>([]);
  const [eventsData, setEventsData] = useState<any[]>([]);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      // 1. Fetch distributions for trend chart (last 30 days)
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
      const { data: dists } = await supabase
        .from("distributions")
        .select("created_at")
        .gte("created_at", thirtyDaysAgo)
        .order("created_at", { ascending: true });

      // Group distributions by day
      const groupedDists: Record<string, number> = {};
      if (dists) {
        dists.forEach((d) => {
          const date = format(parseISO(d.created_at), "MMM dd");
          groupedDists[date] = (groupedDists[date] || 0) + 1;
        });
      }
      const trendData = Object.keys(groupedDists).map((date) => ({
        date,
        count: groupedDists[date],
      }));
      setDistributionsData(trendData);

      // 2. Fetch inventory data (Current Stock)
      const { data: inventory } = await supabase
        .from("inventory_items")
        .select("name, stock, low_stock_threshold")
        .order("stock", { ascending: false });
      
      if (inventory) setInventoryData(inventory);

      // 3. Fetch staff performance
      const { data: staffDists } = await supabase
        .from("distributions")
        .select("staff_id, created_at");

      // We need to fetch staff profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "staff");

      if (staffDists && profiles) {
        const staffMap: Record<string, any> = {};
        profiles.forEach((p) => {
          staffMap[p.id] = { name: p.full_name || "Unknown", count: 0 };
        });
        
        staffDists.forEach((d) => {
          if (d.staff_id && staffMap[d.staff_id]) {
            staffMap[d.staff_id].count += 1;
          }
        });
        
        // Convert to array
        const sfData = Object.values(staffMap).sort((a, b) => b.count - a.count);
        setStaffData(sfData);
      }

      // 4. Fetch events breakdown (Events and Beneficiaries Served count)
      const { data: events } = await supabase
        .from("events")
        .select("id, name, status, starts_at");
        
      const { data: eventDists } = await supabase
        .from("distributions")
        .select("event_id");

      if (events && eventDists) {
        const eventMap: Record<string, number> = {};
        eventDists.forEach((d) => {
          if (d.event_id) {
            eventMap[d.event_id] = (eventMap[d.event_id] || 0) + 1;
          }
        });
        
        const evData = events.map(e => ({
          name: e.name,
          status: e.status,
          date: e.starts_at ? format(parseISO(e.starts_at), "MMM dd") : "Unknown",
          served: eventMap[e.id] || 0
        })).sort((a, b) => b.served - a.served).slice(0, 10);
        
        setEventsData(evData);
      }

    } catch (error) {
      console.error("Error fetching report data:", error);
      toast.error("Failed to load report data");
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
      toast.error("No data to export");
      return;
    }
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(obj => 
      Object.values(obj).map(v => typeof v === 'string' ? `"${v.replace(/"/g, '""')}"` : v).join(",")
    ).join("\n");
    
    const csvContext = `${headers}\n${rows}`;
    const blob = new Blob([csvContext], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${format(new Date(), "yyyyMMdd")}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Download started");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-muted-foreground mt-1">
            System-wide statistics, historical data, and performance metrics.
          </p>
        </div>
        <Button onClick={fetchReportData} variant="outline" size="sm" className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full sm:w-auto grid-cols-4 bg-muted/50">
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="h-4 w-4 hidden sm:block" />
            <span className="truncate">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="events" className="gap-2">
            <Calendar className="h-4 w-4 hidden sm:block" />
            <span className="truncate">Events</span>
          </TabsTrigger>
          <TabsTrigger value="inventory" className="gap-2">
            <Package className="h-4 w-4 hidden sm:block" />
            <span className="truncate">Inventory</span>
          </TabsTrigger>
          <TabsTrigger value="staff" className="gap-2">
            <Users className="h-4 w-4 hidden sm:block" />
            <span className="truncate">Staff</span>
          </TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle>Distribution Trends</CardTitle>
                <CardDescription>Number of distributions logged over the last 30 days</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(distributionsData, "distribution_trends")}>
                <Download className="h-4 w-4 mr-2" /> Export
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">Loading chart data...</div>
              ) : distributionsData.length > 0 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={distributionsData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{fontSize: 12}} tickMargin={10} minTickGap={20} />
                      <YAxis tick={{fontSize: 12}} />
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                        itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                      />
                      <Area type="monotone" dataKey="count" name="Distributions" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorCount)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">No data available for the selected period</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* EVENTS TAB */}
        <TabsContent value="events" className="space-y-6 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle>Top Events</CardTitle>
                <CardDescription>Events with the most beneficiaries served</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(eventsData, "events_report")}>
                <Download className="h-4 w-4 mr-2" /> Export
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">Loading chart data...</div>
              ) : eventsData.length > 0 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={eventsData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" tick={{fontSize: 12}} width={120} />
                      <RechartsTooltip 
                        cursor={{fill: 'hsl(var(--muted)/0.4)'}}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Legend />
                      <Bar dataKey="served" name="Beneficiaries Served" fill="hsl(var(--secondary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">No event data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* INVENTORY TAB */}
        <TabsContent value="inventory" className="space-y-6 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle>Current Inventory Levels</CardTitle>
                <CardDescription>Stock overview across all items</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(inventoryData, "inventory_levels")}>
                <Download className="h-4 w-4 mr-2" /> Export
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">Loading chart data...</div>
              ) : inventoryData.length > 0 ? (
                <div className="h-[400px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryData.slice(0, 15)} margin={{ top: 20, right: 30, left: 0, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                      <XAxis dataKey="name" tick={{fontSize: 11}} interval={0} angle={-45} textAnchor="end" />
                      <YAxis />
                      <RechartsTooltip 
                        cursor={{fill: 'hsl(var(--muted)/0.4)'}}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Legend verticalAlign="top" height={36}/>
                      <Bar dataKey="stock" name="Current Stock" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="low_stock_threshold" name="Low Threshold" fill="hsl(var(--destructive)/0.5)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">No inventory data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* STAFF TAB */}
        <TabsContent value="staff" className="space-y-6 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle>Staff Performance</CardTitle>
                <CardDescription>Distributions logged per staff member</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadCSV(staffData, "staff_performance")}>
                <Download className="h-4 w-4 mr-2" /> Export
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">Loading chart data...</div>
              ) : staffData.length > 0 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={staffData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--muted-foreground)/0.2)" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" tick={{fontSize: 12}} width={100} />
                      <RechartsTooltip 
                        cursor={{fill: 'hsl(var(--muted)/0.4)'}}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Legend />
                      <Bar dataKey="count" name="Distributions" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">No staff performance data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

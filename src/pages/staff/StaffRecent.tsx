import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, History, CheckCircle } from "lucide-react";
import { format } from "date-fns";

interface Distribution {
  id: string;
  created_at: string;
  items: Array<{ name: string; quantity: number; unit: string }>;
  beneficiaries: { full_name: string } | null;
  events: { name: string } | null;
  notes: string | null;
}

const StaffRecent = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState<Distribution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("distributions")
        .select("id, created_at, items, notes, beneficiaries(full_name), events(name)")
        .eq("staff_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      setRows((data as Distribution[]) ?? []);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-2">
      <h1 className="text-2xl font-bold">Recent Distributions</h1>
      {rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <History className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No distributions logged yet.</p>
          </CardContent>
        </Card>
      ) : (
        rows.map((r) => (
          <Card key={r.id} className="overflow-hidden hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle className="h-4 w-4 text-success" />
                    <p className="font-semibold text-sm">{r.beneficiaries?.full_name}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.events?.name}</p>
                </div>
                <p className="text-xs text-muted-foreground shrink-0 text-right">
                  {format(new Date(r.created_at), "MMM d, h:mm a")}
                </p>
              </div>

              {/* Items distributed */}
              <div className="flex flex-wrap gap-1.5 mb-2">
                {r.items && r.items.length > 0 ? (
                  r.items.map((item, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="text-xs font-mono bg-muted/50"
                    >
                      {item.quantity} {item.unit} {item.name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">No items recorded</span>
                )}
              </div>

              {/* Notes */}
              {r.notes && (
                <p className="text-xs text-muted-foreground italic bg-muted/30 rounded px-2 py-1">
                  "{r.notes}"
                </p>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default StaffRecent;

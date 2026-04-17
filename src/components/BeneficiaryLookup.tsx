import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search } from "lucide-react";

interface Beneficiary {
  id: string;
  user_id: string;
  full_name: string;
  government_id: string;
  contact_number: string;
  qr_token: string | null;
  status: "pending" | "approved" | "rejected";
}

interface BeneficiaryLookupProps {
  onSelect?: (beneficiary: Beneficiary) => void;
}

const BeneficiaryLookup = ({ onSelect }: BeneficiaryLookupProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;

    setLoading(true);
    setHasSearched(true);

    try {
      // Search by name OR government_id OR contact_number
      const { data, error } = await supabase
        .from("beneficiaries")
        .select("*")
        .or(
          `full_name.ilike.%${searchTerm}%,government_id.ilike.%${searchTerm}%,contact_number.ilike.%${searchTerm}%`
        )
        .eq("status", "approved"); // Only show approved beneficiaries

      if (error) throw error;
      setResults((data as Beneficiary[]) || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <label className="text-sm font-medium">Search by Name or Gov ID</label>
        <div className="flex gap-2">
          <Input
            placeholder="E.g., John Doe or ID: 12345"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={loading}
          />
          <Button onClick={handleSearch} disabled={loading} className="gap-2">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Search
          </Button>
        </div>
      </div>

      {/* Results */}
      {hasSearched && (
        <div className="space-y-2">
          {results.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center">
                <p className="text-sm text-muted-foreground">No approved beneficiaries found.</p>
              </CardContent>
            </Card>
          ) : (
            results.map((benef) => (
              <Card
                key={benef.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => onSelect?.(benef)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{benef.full_name}</p>
                      <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-muted-foreground">
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Gov ID</p>
                          <p className="font-mono text-foreground">{benef.government_id}</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Contact</p>
                          <p className="font-mono text-foreground">{benef.contact_number}</p>
                        </div>
                      </div>
                    </div>
                    <Badge className="bg-success/15 text-success border-0 shrink-0">Approved</Badge>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default BeneficiaryLookup;

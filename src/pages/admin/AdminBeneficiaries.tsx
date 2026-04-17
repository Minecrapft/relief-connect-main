import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, CheckCircle, XCircle, Clock, Flag, Edit3, UserX, UserCheck } from "lucide-react";
import { toast } from "sonner";
import ApproveModal from "@/components/modals/ApproveModal";
import RejectModal from "@/components/modals/RejectModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface Beneficiary {
  id: string;
  user_id: string;
  full_name: string;
  contact_number: string;
  household_size: number;
  address: string;
  government_id: string;
  status: "pending" | "approved" | "rejected";
  qr_token: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
}

type FilterTab = "all" | "pending" | "approved" | "rejected";

const AdminBeneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const isFlagged = (b: Beneficiary) => b.notes?.startsWith("[FLAGGED]") ?? false;
  const getNotesDisplay = (b: Beneficiary) => {
    if (!b.notes) return "";
    return b.notes.replace(/^\[FLAGGED\]\s*/, "");
  };

  const loadBeneficiaries = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("beneficiaries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load beneficiaries: " + error.message);
    } else {
      setBeneficiaries((data as Beneficiary[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadBeneficiaries();
  }, []);

  // Filter beneficiaries based on tab and search
  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchesTab = activeTab === "all" || b.status === activeTab;
    const matchesSearch =
      b.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.government_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.contact_number.includes(searchTerm);
    return matchesTab && matchesSearch;
  });

  const handleApprove = (beneficiary: Beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setApproveModalOpen(true);
  };

  const handleReject = (beneficiary: Beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setRejectModalOpen(true);
  };

  const handleApproveSuccess = async () => {
    setApproveModalOpen(false);
    setSelectedBeneficiary(null);
    await loadBeneficiaries();
  };

  const handleRejectSuccess = async () => {
    setRejectModalOpen(false);
    setSelectedBeneficiary(null);
    await loadBeneficiaries();
  };

  const handleEditNotes = (beneficiary: Beneficiary) => {
    setSelectedBeneficiary(beneficiary);
    setNotesValue(getNotesDisplay(beneficiary));
    setNotesModalOpen(true);
  };

  const handleSaveNotes = async () => {
    if (!selectedBeneficiary) return;
    setSavingNotes(true);
    const flagged = isFlagged(selectedBeneficiary);
    const newNotes = flagged ? `[FLAGGED] ${notesValue}` : notesValue;
    const { error } = await supabase
      .from("beneficiaries")
      .update({ notes: newNotes || null })
      .eq("id", selectedBeneficiary.id);
    if (error) {
      toast.error("Failed to save notes: " + error.message);
    } else {
      toast.success("Notes updated");
      setNotesModalOpen(false);
      await loadBeneficiaries();
    }
    setSavingNotes(false);
  };

  const handleToggleFlag = async (beneficiary: Beneficiary) => {
    const flagged = isFlagged(beneficiary);
    let newNotes: string | null;
    if (flagged) {
      // Unflag: remove [FLAGGED] prefix
      newNotes = getNotesDisplay(beneficiary) || null;
    } else {
      // Flag: add [FLAGGED] prefix
      const currentNotes = beneficiary.notes || "";
      newNotes = `[FLAGGED] ${currentNotes}`;
    }
    const { error } = await supabase
      .from("beneficiaries")
      .update({ notes: newNotes })
      .eq("id", beneficiary.id);
    if (error) {
      toast.error(`Failed to ${flagged ? "unflag" : "flag"}: ` + error.message);
    } else {
      toast.success(flagged ? "Beneficiary unflagged" : "Beneficiary flagged");
      await loadBeneficiaries();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const stats = {
    all: beneficiaries.length,
    pending: beneficiaries.filter((b) => b.status === "pending").length,
    approved: beneficiaries.filter((b) => b.status === "approved").length,
    rejected: beneficiaries.filter((b) => b.status === "rejected").length,
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Beneficiaries</h1>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name, ID, or contact..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FilterTab)}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all" className="gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">{stats.all}</span>
            All
          </TabsTrigger>
          <TabsTrigger value="pending" className="gap-1.5">
            <span className="text-xs font-semibold text-warning">{stats.pending}</span>
            Pending
          </TabsTrigger>
          <TabsTrigger value="approved" className="gap-1.5">
            <span className="text-xs font-semibold text-success">{stats.approved}</span>
            Approved
          </TabsTrigger>
          <TabsTrigger value="rejected" className="gap-1.5">
            <span className="text-xs font-semibold text-destructive">{stats.rejected}</span>
            Rejected
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-3 mt-4">
          {filteredBeneficiaries.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  {searchTerm ? "No beneficiaries match your search." : "No beneficiaries found."}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredBeneficiaries.map((b) => (
              <Card key={b.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-semibold truncate">{b.full_name}</p>
                        <StatusBadge status={b.status} />
                        {isFlagged(b) && (
                          <Badge className="bg-destructive/15 text-destructive border-0 gap-1">
                            <Flag className="h-3 w-3" />
                            Flagged
                          </Badge>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Gov ID</p>
                          <p className="font-mono text-foreground">{b.government_id}</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Contact</p>
                          <p className="font-mono text-foreground">{b.contact_number}</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Household</p>
                          <p className="text-foreground">{b.household_size} people</p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wide">Address</p>
                          <p className="line-clamp-1 text-foreground">{b.address}</p>
                        </div>
                      </div>
                      {getNotesDisplay(b) && (
                        <div className="mt-2 p-2 bg-muted rounded text-xs">
                          <p className="text-muted-foreground">
                            <strong>Notes:</strong> {getNotesDisplay(b)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {b.status === "pending" && (
                      <div className="flex gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => handleApprove(b)}
                          className="gap-1"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleReject(b)}
                          className="gap-1"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    )}
                    {b.status === "approved" && (
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-1">
                          <Badge className="bg-success/15 text-success border-0">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Approved
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {b.approved_at ? new Date(b.approved_at).toLocaleDateString() : "—"}
                        </p>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant={isFlagged(b) ? "default" : "outline"}
                            onClick={() => handleToggleFlag(b)}
                            className={`h-7 px-2 text-xs gap-1 ${isFlagged(b) ? "bg-destructive hover:bg-destructive/90" : ""}`}
                          >
                            <Flag className="h-3 w-3" />
                            {isFlagged(b) ? "Unflag" : "Flag"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditNotes(b)}
                            className="h-7 px-2 text-xs gap-1"
                          >
                            <Edit3 className="h-3 w-3" />
                            Notes
                          </Button>
                        </div>
                      </div>
                    )}
                    {b.status === "rejected" && (
                      <div className="flex flex-col items-end gap-1 max-w-xs">
                        <Badge variant="destructive">Rejected</Badge>
                        {b.rejection_reason && (
                          <p className="text-xs text-muted-foreground text-right line-clamp-2">
                            {b.rejection_reason}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      {selectedBeneficiary && (
        <>
          <ApproveModal
            beneficiary={selectedBeneficiary}
            open={approveModalOpen}
            onOpenChange={setApproveModalOpen}
            onSuccess={handleApproveSuccess}
          />
          <RejectModal
            beneficiary={selectedBeneficiary}
            open={rejectModalOpen}
            onOpenChange={setRejectModalOpen}
            onSuccess={handleRejectSuccess}
          />
        </>
      )}

      {/* Edit Notes Modal */}
      <Dialog open={notesModalOpen} onOpenChange={setNotesModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Notes</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Beneficiary: <strong>{selectedBeneficiary?.full_name}</strong>
              </p>
              <Textarea
                placeholder="Add internal notes about this beneficiary..."
                value={notesValue}
                onChange={(e) => setNotesValue(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNotesModalOpen(false)}
              disabled={savingNotes}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveNotes} disabled={savingNotes}>
              {savingNotes ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Notes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const StatusBadge = ({ status }: { status: "pending" | "approved" | "rejected" }) => {
  if (status === "pending")
    return (
      <Badge className="bg-warning/15 text-warning border-0 gap-1">
        <Clock className="h-3 w-3" />
        Pending
      </Badge>
    );
  if (status === "approved")
    return (
      <Badge className="bg-success/15 text-success border-0 gap-1">
        <CheckCircle className="h-3 w-3" />
        Approved
      </Badge>
    );
  return (
    <Badge className="bg-destructive/15 text-destructive border-0 gap-1">
      <XCircle className="h-3 w-3" />
      Rejected
    </Badge>
  );
};

export default AdminBeneficiaries;

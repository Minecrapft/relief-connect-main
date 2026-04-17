import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { QRCodeSVG } from "qrcode.react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, Clock, XCircle, Calendar, FileCheck, Users, HelpCircle, RefreshCw, Mail } from "lucide-react";

interface Beneficiary {
  id: string;
  full_name: string;
  status: "pending" | "approved" | "rejected";
  qr_token: string | null;
  household_size: number;
  rejection_reason: string | null;
}

const BeneficiaryHome = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [b, setB] = useState<Beneficiary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("beneficiaries")
        .select("id, full_name, status, qr_token, household_size, rejection_reason")
        .eq("user_id", user.id)
        .maybeSingle();
      setB(data as Beneficiary | null);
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

  if (!b) {
    return (
      <Card className="mt-6">
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">No beneficiary record found. Please contact an administrator.</p>
        </CardContent>
      </Card>
    );
  }

  if (b.status === "pending") {
    return (
      <div className="space-y-4 pt-4">
        {/* Main Status Card */}
        <Card className="border-warning/30 bg-gradient-to-br from-warning/5 to-amber-50/30">
          <CardContent className="py-8 text-center space-y-4">
            {/* Animated pulse icon */}
            <div className="mx-auto h-16 w-16 rounded-full bg-warning/20 flex items-center justify-center relative">
              <div className="absolute inset-0 rounded-full bg-warning/20 animate-ping" />
              <Clock className="h-8 w-8 text-warning relative z-10" />
            </div>

            <div>
              <h2 className="text-2xl font-bold">Application Under Review</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Hi {b.full_name}, we're verifying your information
              </p>
            </div>

            <Badge className="bg-warning/20 text-warning border-warning/30 px-4 py-1">
              <Clock className="w-3 h-3 mr-1" />
              Pending Approval
            </Badge>
          </CardContent>
        </Card>

        {/* Progress Steps */}
        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary" />
              What happens next?
            </h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                    ✓
                  </div>
                  <div className="w-0.5 h-10 bg-primary/30 my-1" />
                </div>
                <div className="pt-1">
                  <p className="font-medium text-sm">Application Submitted</p>
                  <p className="text-xs text-muted-foreground">Your details have been received</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-warning/20 text-warning flex items-center justify-center">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="w-0.5 h-10 bg-muted my-1" />
                </div>
                <div className="pt-1">
                  <p className="font-medium text-sm">Under Review</p>
                  <p className="text-xs text-muted-foreground">An admin is verifying your eligibility</p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                </div>
                <div className="pt-1">
                  <p className="font-medium text-sm text-muted-foreground">Get Your QR Code</p>
                  <p className="text-xs text-muted-foreground">Access relief events once approved</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Time Estimate */}
        <Card className="bg-muted/30 border-0">
          <CardContent className="p-4 flex items-start gap-3">
            <Users className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Typical wait time: 24-48 hours</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                During peak disaster response periods, approval may take longer. We appreciate your patience.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Check Status
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => window.open('mailto:support@qrelief.org', '_blank')}
          >
            <Mail className="h-4 w-4 mr-2" />
            Contact Support
          </Button>
        </div>

        {/* Help */}
        <div className="text-center py-2">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
            <HelpCircle className="h-3 w-3" />
            Need help? Contact your local relief coordinator
          </p>
        </div>
      </div>
    );
  }

  if (b.status === "rejected") {
    return (
      <Card className="mt-4">
        <CardContent className="py-8 text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-full bg-destructive/15 text-destructive flex items-center justify-center">
            <XCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-semibold">Application rejected</h2>
          {b.rejection_reason && (
            <p className="text-sm text-muted-foreground">{b.rejection_reason}</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 pt-2">
      <div>
        <h1 className="text-3xl font-bold">My QR Code</h1>
        <p className="text-sm text-muted-foreground mt-1">Show this at distribution events to claim relief assistance.</p>
      </div>

      <Card className="overflow-hidden border-0 shadow-elegant">
        <div className="gradient-primary px-5 py-4 text-primary-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-sm font-medium">Verified Beneficiary</span>
          </div>
          <p className="text-lg font-semibold mt-1">{b.full_name}</p>
          <p className="text-xs opacity-90">Household of {b.household_size}</p>
        </div>
        <CardContent className="bg-card flex flex-col items-center py-8">
          {b.qr_token ? (
            <div className="bg-white p-4 rounded-2xl shadow-md">
              <QRCodeSVG value={b.qr_token} size={240} level="H" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">QR code unavailable</p>
          )}
          <p className="text-[11px] text-muted-foreground mt-4 font-mono break-all text-center max-w-xs">
            {b.qr_token}
          </p>
        </CardContent>
      </Card>

      <p className="text-xs text-center text-muted-foreground">
        This QR works offline. Keep your phone brightness up at distribution events.
      </p>

      {/* Events CTA */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardContent className="space-y-3 pt-6">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-secondary p-2">
              <Calendar className="h-5 w-5 text-secondary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Upcoming Relief Events</h3>
              <p className="text-sm text-muted-foreground mt-1">
                See available assistance items and event details
              </p>
            </div>
          </div>
          <Button onClick={() => navigate('/beneficiary/events')} className="w-full bg-secondary hover:bg-secondary/90">
            Browse Events
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default BeneficiaryHome;

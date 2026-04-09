import { Settings, User, Mic2, CreditCard, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "react-router-dom";

export default function SettingsPage() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { plan, subscription, isLoading, openPortal } = useSubscription();

  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground flex items-center gap-3">
          <Settings className="h-7 w-7 text-accent" /> Settings
        </h1>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="ministry">Ministry</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4 space-y-4">
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-16 w-16 rounded-full bg-accent/10 flex items-center justify-center">
                <User className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{profile?.display_name || "Minister"}</h3>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Full Name</label>
                <Input defaultValue={profile?.display_name || ""} />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
                <Input defaultValue={user?.email || ""} disabled />
              </div>
            </div>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">Save Changes</Button>
          </div>
        </TabsContent>

        <TabsContent value="ministry" className="mt-4 space-y-4">
          <div className="glass-card p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Ministry Role</label>
              <Select defaultValue={profile?.role || "general_user"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general_user">General User</SelectItem>
                  <SelectItem value="minister">Minister / Preacher</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Preferred Preaching Tone</label>
              <Select defaultValue={profile?.preaching_style || "passionate"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="passionate">Passionate</SelectItem>
                  <SelectItem value="teaching">Teaching</SelectItem>
                  <SelectItem value="prophetic">Prophetic</SelectItem>
                  <SelectItem value="conversational">Conversational</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">Save Preferences</Button>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <div className="glass-card p-6 text-center space-y-4">
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin text-accent mx-auto" />
            ) : (
              <>
                <CreditCard className="h-8 w-8 text-accent mx-auto" />
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {planLabel} Plan
                </h3>

                {subscription.subscribed && subscription.subscriptionEnd ? (
                  <p className="text-muted-foreground text-sm">
                    Renews on {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", {
                      month: "long", day: "numeric", year: "numeric"
                    })}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Free tier — upgrade to unlock more features
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  {subscription.subscribed ? (
                    <Button variant="outline" className="gap-2" onClick={openPortal}>
                      Manage Subscription <ExternalLink className="h-3 w-3" />
                    </Button>
                  ) : (
                    <Link to="/pricing">
                      <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">
                        View Plans
                      </Button>
                    </Link>
                  )}
                </div>
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

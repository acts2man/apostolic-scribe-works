import { useState, useRef } from "react";
import { Settings, Camera, CreditCard, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BackButton } from "@/components/shared/BackButton";

export default function SettingsPage() {
  const { user } = useAuth();
  const { profile, uploadAvatar, updateProfile } = useProfile();
  const { plan, subscription, isLoading, openPortal } = useSubscription();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");

  const planLabel = plan === "minister_plus" ? "Minister+" : plan === "pro" ? "Pro" : "Free";
  const displayName = profile?.display_name || "Minister";
  const avatarUrl = profile?.avatar_url;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      e.target.value = "";
      return;
    }

    setUploading(true);

    try {
      await uploadAvatar(file);
    } catch {
      toast.error("Failed to update profile image");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) return;
    try {
      await updateProfile.mutateAsync({ display_name: name.trim() });
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    }
  };

  // Preaching style (cognitive structure). Falls back to the stored value until
  // the user changes it. NULL = not yet chosen.
  const [styleSel, setStyleSel] = useState<string | undefined>(undefined);
  const currentStyle = styleSel ?? profile?.preaching_style ?? undefined;
  const [savingStyle, setSavingStyle] = useState(false);
  const handleSaveStyle = async () => {
    setSavingStyle(true);
    try {
      await updateProfile.mutateAsync({ preaching_style: currentStyle ?? null });
      toast.success("Preaching style saved");
    } catch {
      toast.error("Could not save preaching style");
    } finally {
      setSavingStyle(false);
    }
  };

  return (
    <div className="mos-settings max-w-4xl mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="mos-page-heading"><div><p className="mos-eyebrow">Make it yours</p>
      <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-3">
        <Settings className="h-6 w-6 text-accent" /> Settings
      </h1>
      </div></div>

      <Tabs defaultValue="profile">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="ministry">Ministry</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6 space-y-6">
          <div className="bg-card border border-border/40 rounded-2xl p-8 space-y-6">
            {/* Avatar upload */}
            <div className="flex items-center gap-6">
              <div className="relative group">
                <div className="h-24 w-24 rounded-full overflow-hidden bg-accent/10 flex items-center justify-center border-2 border-accent/20">
                  {uploading ? (
                    <Loader2 className="h-8 w-8 animate-spin text-accent" />
                  ) : avatarUrl ? (
                    <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-3xl font-bold text-accent">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-foreground/0 group-hover:bg-foreground/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
                >
                  <Camera className="h-5 w-5 text-white" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">{displayName}</h3>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="text-xs text-accent hover:underline underline-offset-4 mt-1"
                >
                  Change photo
                </button>
              </div>
            </div>

            {/* Name + email fields */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Full Name</label>
                <Input
                  defaultValue={profile?.display_name || ""}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
                <Input defaultValue={user?.email || ""} disabled className="opacity-60" />
              </div>
            </div>
            <Button
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              onClick={handleSaveProfile}
              disabled={updateProfile.isPending}
            >
              {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Changes
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="ministry" className="mt-6 space-y-6">
          <div className="bg-card border border-border/40 rounded-2xl p-8 space-y-5">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Ministry Role</label>
              <Select defaultValue={profile?.role || "general_user"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general_user">General User</SelectItem>
                  <SelectItem value="minister">Minister / Preacher</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Preaching Style</label>
              <Select value={currentStyle} onValueChange={setStyleSel}>
                <SelectTrigger><SelectValue placeholder="Choose a style" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="revelatory">Revelatory — one governing truth, deep</SelectItem>
                  <SelectItem value="topical">Topical — a few clear points</SelectItem>
                  <SelectItem value="narrative">Story-Driven — a Bible story carries it</SelectItem>
                  <SelectItem value="teaching">Teaching — walk the passage line by line</SelectItem>
                  <SelectItem value="prophetic">Prophetic — direct, urgent declaration</SelectItem>
                  <SelectItem value="evangelistic">Evangelistic — build to the altar call</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1.5">
                How your messages are built. You can also pick a different style for any single message.
              </p>
            </div>
            <Button onClick={handleSaveStyle} disabled={savingStyle} className="bg-accent text-accent-foreground hover:bg-accent/90">
              {savingStyle ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Preferences"}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="mt-6">
          <div className="bg-card border border-border/40 rounded-2xl p-8 text-center space-y-4">
            {isLoading ? (
              <Loader2 className="h-8 w-8 animate-spin text-accent mx-auto" />
            ) : (
              <>
                <CreditCard className="h-8 w-8 text-accent mx-auto" />
                <h3 className="text-lg font-semibold text-foreground">{planLabel} Plan</h3>
                {subscription.subscribed && subscription.subscriptionEnd ? (
                  <p className="text-muted-foreground text-sm">
                    Renews on {new Date(subscription.subscriptionEnd).toLocaleDateString("en-US", {
                      month: "long", day: "numeric", year: "numeric"
                    })}
                  </p>
                ) : (
                  <p className="text-muted-foreground text-sm">Free tier — upgrade to unlock more features</p>
                )}
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  {subscription.subscribed ? (
                    <Button variant="outline" className="gap-2" onClick={openPortal}>
                      Manage Subscription <ExternalLink className="h-3 w-3" />
                    </Button>
                  ) : (
                    <Link to="/pricing">
                      <Button className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2">View Plans</Button>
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

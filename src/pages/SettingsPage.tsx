import { Settings, User, Mic2, Bell, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPage() {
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
                <h3 className="font-semibold text-foreground">Minister Name</h3>
                <p className="text-sm text-muted-foreground">minister@church.org</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Full Name</label>
                <Input defaultValue="Minister Name" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1 block">Email</label>
                <Input defaultValue="minister@church.org" />
              </div>
            </div>
            <Button className="bg-accent text-accent-foreground hover:bg-accent/90">Save Changes</Button>
          </div>
        </TabsContent>

        <TabsContent value="ministry" className="mt-4 space-y-4">
          <div className="glass-card p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Ministry Role</label>
              <Select defaultValue="pastor">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pastor">Pastor</SelectItem>
                  <SelectItem value="evangelist">Evangelist</SelectItem>
                  <SelectItem value="teacher">Teacher</SelectItem>
                  <SelectItem value="youth-leader">Youth Leader</SelectItem>
                  <SelectItem value="reader">Bible Reader</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Preferred Preaching Tone</label>
              <Select defaultValue="passionate">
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
          <div className="glass-card p-6 text-center">
            <CreditCard className="h-8 w-8 text-accent mx-auto mb-3" />
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">Minister Plan</h3>
            <p className="text-muted-foreground text-sm mb-4">$12/month · Next billing: May 8, 2026</p>
            <Button variant="outline">Manage Subscription</Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

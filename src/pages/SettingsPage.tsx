import { useAccess } from "@/hooks/useAccess";
import { planLabel as planLabelOf } from "@/data/plans";
import { useState, useRef } from "react";
import { Camera, ExternalLink, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useTours } from "@/hooks/useTours";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { TitleField, cleanTitle } from "@/components/profile/TitleField";
import { displayError } from "@/lib/edgeFunctionError";
import { BackPill } from "@/components/resources/BackPill";
import "@/styles/app/settings.css";

const TABS = [["profile", "Profile"], ["ministry", "Ministry"]] as const;
type Tab = (typeof TABS)[number][0];

/** Up to two initials, for the photo's place when there is no photo. */
const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default function SettingsPage() {
  const { user } = useAuth();
  const { profile, uploadAvatar, updateProfile, error: profileError } = useProfile();
  const tours = useTours();
  const { plan, subscription, isLoading } = useSubscription();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("profile");
  // The Ministry tab is how messages are built: Minister only.
  const { preach: canPreach } = useAccess();

  const planLabel = planLabelOf(plan);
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
    const fullName = (name ?? profile?.display_name ?? "").trim();
    if (!fullName) { toast.error("Please enter your full name."); return; }
    // Saving over a profile that was never read would clear the title it holds.
    if (profileError && !profile) { toast.error("Your profile could not be loaded. Please refresh and try again."); return; }
    try {
      await updateProfile.mutateAsync({
        display_name: fullName,
        ministerial_title: cleanTitle(title === undefined ? profile?.ministerial_title : title),
      });
      setName(null); setTitle(undefined);
      toast.success("Profile updated");
    } catch (e) {
      toast.error(displayError(e, "Could not update the profile."));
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
    <div className="mx mx-main">
      <div className="mx-ecol mx-enter mos-pages-set">
        <div>
          <BackPill />
          <p className="mx-eyebrow">Make it yours</p>
          <h1 className="mx-v">Settings</h1>
          <div className="mx-etabs" role="group" aria-label="Settings">
            {TABS.filter(([k]) => k !== "ministry" || canPreach).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>
            ))}
          </div>
        </div>

        <div>
          {tab === "profile" && (
            <div className="mx-stcard">
              {/* Photo */}
              <div className="mx-sthead">
                <button type="button" className="mx-stav" onClick={() => fileRef.current?.click()} aria-label="Change photo">
                  {uploading ? <Loader2 className="mos-pages-spin" /> : avatarUrl ? <img src={avatarUrl} alt="" /> : initialsOf(displayName)}
                  {!uploading && <span className="mos-pages-cam" aria-hidden="true"><Camera /></span>}
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
                <div>
                  <h3>{displayName}</h3>
                  <small>{user?.email}</small>
                  <button type="button" className="mx-link" onClick={() => fileRef.current?.click()}>Change photo</button>
                </div>
              </div>

              {/* Name + email */}
              <div className="mx-kform">
                <div className="mx-g2">
                  <div className="mx-kf">
                    <label htmlFor="st-name">Full Name</label>
                    <input className="mx-field" id="st-name" value={name ?? profile?.display_name ?? ""} onChange={(e) => setName(e.target.value)} placeholder="First and last name" autoComplete="name" />
                  </div>
                  <div className="mx-kf">
                    <label htmlFor="st-title">Ministerial title</label>
                    <TitleField id="st-title" value={title === undefined ? profile?.ministerial_title ?? null : title} onChange={setTitle} selectClassName="mx-field" inputClassName="mx-field mt-2" />
                  </div>
                  <div className="mx-kf">
                    <label htmlFor="st-email">Email</label>
                    <input className="mx-field" id="st-email" defaultValue={user?.email || ""} disabled />
                  </div>
                </div>
                <div>
                  <button type="button" className="mx-btn" onClick={handleSaveProfile} disabled={updateProfile.isPending}>
                    {updateProfile.isPending ? <Loader2 className="mos-pages-spin" /> : null}
                    Save changes
                  </button>
                </div>
                <div className="mx-kf">
                  <label>Guided tours</label>
                  <p className="mx-hint">Each section shows a short tour the first time you open it. Want to see them again?</p>
                  <div>
                    <button type="button" className="mx-btn mx-ghost" onClick={async () => { await tours.reset(); toast.success("The tours will show again as you open each section."); }}>
                      Show the guided tours again
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "ministry" && canPreach && (
            <div className="mx-stcard">
              <div className="mx-kform" style={{ marginTop: 0 }}>
                <div className="mx-kf">
                  <label htmlFor="st-role">Ministry Role</label>
                  <select className="mx-field" id="st-role" defaultValue={profile?.role || "general_user"}>
                    <option value="general_user">General User</option>
                    <option value="minister">Minister / Preacher</option>
                  </select>
                </div>
                <div className="mx-kf">
                  <label htmlFor="st-style">Preaching Style</label>
                  <select className="mx-field" id="st-style" value={currentStyle ?? ""} onChange={(e) => setStyleSel(e.target.value)}>
                    {/* Shown until a style is chosen; it cannot be picked again, so a saved style is never cleared from here. */}
                    <option value="" disabled hidden>Choose a style</option>
                    <option value="revelatory">Revelatory — one governing truth, deep</option>
                    <option value="topical">Topical — a few clear points</option>
                    <option value="narrative">Story-Driven — a Bible story carries it</option>
                    <option value="teaching">Teaching — walk the passage line by line</option>
                    <option value="prophetic">Prophetic — direct, urgent declaration</option>
                    <option value="evangelistic">Evangelistic — build to the altar call</option>
                  </select>
                  <p className="mx-hint">How your messages are built. You can also pick a different style for any single message.</p>
                </div>
                <div>
                  <button type="button" className="mx-btn" onClick={handleSaveStyle} disabled={savingStyle}>
                    {savingStyle ? <Loader2 className="mos-pages-spin" /> : null}
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

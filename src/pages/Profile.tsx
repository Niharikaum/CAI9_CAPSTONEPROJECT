import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { ArrowLeft, Loader2 } from "lucide-react";

interface ProfileData {
  username: string | null;
  bio: string | null;
  mobile_number: string | null;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData>({
    username: null,
    bio: null,
    mobile_number: null,
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        if (!user) return;
        const { data, error } = await supabase
          .from("profiles")
          .select("username, bio, mobile_number")
          .eq("id", user.id)
          .single();

        if (error) {
          console.error("Profile load error:", error);
          setError("Failed to load profile");
          return;
        }

        if (data) {
          setProfile(data);
        }
      } catch (err) {
        console.error("Error:", err);
        setError("An error occurred while loading profile");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (!user) return;

      const { error } = await supabase
        .from("profiles")
        .update({
          username: profile.username,
          bio: profile.bio,
          mobile_number: profile.mobile_number,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) {
        throw error;
      }

      setSuccess("Profile updated successfully!");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save profile";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 relative overflow-hidden">
      {/* Railway station image background */}
      <img src="/images/railway-hero.jpg" alt="Railway Station" className="absolute inset-0 w-full h-full object-cover opacity-50 -z-10" />
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>

        <Card className="p-6 md:p-8">
          <h1 className="text-3xl font-bold mb-2">Profile</h1>
          <p className="text-muted-foreground mb-6">
            {user?.email}
          </p>

          {error && (
            <Alert variant="destructive" className="mb-4">
              {error}
            </Alert>
          )}

          {success && (
            <Alert className="mb-4 bg-green-50 text-green-900 border-green-200">
              {success}
            </Alert>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Choose a username"
                value={profile.username || ""}
                onChange={(e) =>
                  setProfile({ ...profile, username: e.target.value || null })
                }
              />
              <p className="text-xs text-muted-foreground">
                How you'll be identified in the app
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <Input
                id="mobile"
                type="tel"
                placeholder="Enter your mobile number"
                value={profile.mobile_number || ""}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    mobile_number: e.target.value || null,
                  })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <textarea
                id="bio"
                placeholder="Tell us about yourself"
                value={profile.bio || ""}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value || null })
                }
                className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                Maximum 500 characters
              </p>
            </div>

            <div className="flex gap-4">
              <Button
                type="submit"
                disabled={saving}
                className="flex-1"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Profile"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/")}
              >
                Cancel
              </Button>
            </div>
          </form>

          <div className="mt-8 pt-8 border-t space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Account Information
            </p>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>Email: <span className="text-foreground">{user?.email}</span></p>
              <p>User ID: <span className="text-foreground font-mono text-xs">{user?.id}</span></p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

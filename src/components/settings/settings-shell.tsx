'use client';

import { Bell, Camera, CheckCircle2, Lock, Shield, User } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useProfileSettings, useUpdateProfileSettings } from '@/hooks/use-settings';
import { ApiClientError, fetchAvatarUploadSignature } from '@/lib/api-client';
import { authClient } from '@/lib/auth-client';
import type { PlayingRole } from '@/lib/validators/settings';

const PLAYING_ROLE_LABELS: Record<PlayingRole, string> = {
  batsman: 'Batsman',
  bowler: 'Bowler',
  all_rounder: 'All-Rounder',
  wicketkeeper: 'Wicketkeeper',
};

const BATTING_STYLES = ['Right-hand bat', 'Left-hand bat'] as const;
const BOWLING_STYLES = [
  'Right-arm fast',
  'Right-arm medium',
  'Right-arm off-spin',
  'Right-arm leg-spin',
  'Left-arm fast',
  'Left-arm medium',
  'Left-arm orthodox',
  'Left-arm wrist-spin',
] as const;

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

function getInitials(name: string | undefined): string {
  if (!name) return 'CI';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function SettingsShell() {
  const { data: profile, isLoading, error } = useProfileSettings();
  const updateMutation = useUpdateProfileSettings();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [playingRole, setPlayingRole] = useState<string>('none');
  const [battingStyle, setBattingStyle] = useState<string>('none');
  const [bowlingStyle, setBowlingStyle] = useState<string>('none');
  const [emailNotifications, setEmailNotifications] = useState(true);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingSection, setSavingSection] = useState<
    'avatar' | 'general' | 'cricket' | 'notifications' | null
  >(null);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [securityFeedback, setSecurityFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!profile) return;
    const parsed = splitFullName(profile.name);
    setFirstName(parsed.firstName);
    setLastName(parsed.lastName);
    setImage(profile.image);
    setPlayingRole(profile.playingRole ?? 'none');
    setBattingStyle(profile.battingStyle ?? 'none');
    setBowlingStyle(profile.bowlingStyle ?? 'none');
    setEmailNotifications(profile.emailNotificationsEnabled);
  }, [profile]);

  useEffect(() => {
    if (!profileFeedback) return;
    const timer = window.setTimeout(() => {
      setProfileFeedback(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [profileFeedback]);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFeedback(null);
    setUploadingAvatar(true);

    try {
      const sig = await fetchAvatarUploadSignature();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        },
      );

      if (!uploadRes.ok) {
        throw new Error('Failed to upload image to Cloudinary');
      }

      const uploaded: { secure_url?: string } = await uploadRes.json();
      if (!uploaded.secure_url) {
        throw new Error('Cloudinary did not return an image URL');
      }

      await updateMutation.mutateAsync({ image: uploaded.secure_url });
      setImage(uploaded.secure_url);
      setProfileFeedback({ type: 'success', message: 'Profile picture updated.' });
    } catch (err) {
      const msg =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Could not upload profile picture';
      setProfileFeedback({ type: 'error', message: msg });
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const combinedName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingSection('general');
    try {
      await updateMutation.mutateAsync({ name: combinedName });
      setProfileFeedback({ type: 'success', message: 'General profile saved.' });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update profile',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const handleSaveCricketProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingSection('cricket');
    try {
      await updateMutation.mutateAsync({
        playingRole: playingRole === 'none' ? null : (playingRole as PlayingRole),
        battingStyle: battingStyle === 'none' ? null : battingStyle,
        bowlingStyle: bowlingStyle === 'none' ? null : bowlingStyle,
      });
      setProfileFeedback({
        type: 'success',
        message: 'Cricket profile updated across all your teams.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update cricket profile',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const handleToggleNotifications = async (checked: boolean) => {
    setEmailNotifications(checked);
    setProfileFeedback(null);
    setSavingSection('notifications');
    try {
      await updateMutation.mutateAsync({ emailNotificationsEnabled: checked });
      setProfileFeedback({
        type: 'success',
        message: checked ? 'Email notifications enabled.' : 'Email notifications muted.',
      });
    } catch (err) {
      setEmailNotifications(!checked);
      setProfileFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update notification setting',
      });
    } finally {
      setSavingSection(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityFeedback(null);

    if (newPassword.length < 8) {
      setSecurityFeedback({
        type: 'error',
        message: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityFeedback({
        type: 'error',
        message: 'New passwords do not match.',
      });
      return;
    }

    setChangingPassword(true);
    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });
      if (res.error) {
        setSecurityFeedback({
          type: 'error',
          message: res.error.message ?? 'Could not change password.',
        });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSecurityFeedback({ type: 'success', message: 'Password updated successfully.' });
    } catch (err) {
      setSecurityFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not change password.',
      });
    } finally {
      setChangingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Unable to load settings</CardTitle>
            <CardDescription>
              {error instanceof Error ? error.message : 'Please sign in again.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Account Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your personal profile, global cricket role, notification preferences, and security.
        </p>
      </div>

      {profileFeedback && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${
            profileFeedback.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
              : 'border-destructive/40 bg-destructive/10 text-destructive'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{profileFeedback.message}</span>
        </div>
      )}

      {/* 1. General */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">General</CardTitle>
          </div>
          <CardDescription>
            Your name and profile picture visible across your teams.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="h-16 w-16 border border-border">
              {image ? <AvatarImage src={image} alt={combinedName || profile.name} /> : null}
              <AvatarFallback className="bg-primary/10 font-heading text-lg font-bold text-primary">
                {getInitials(combinedName || profile.name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="mr-1.5 h-3.5 w-3.5" />
                  {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
                </Button>
                {image && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={savingSection === 'avatar'}
                    onClick={async () => {
                      setSavingSection('avatar');
                      try {
                        await updateMutation.mutateAsync({ image: null });
                        setImage(null);
                        setProfileFeedback({
                          type: 'success',
                          message: 'Profile picture removed.',
                        });
                      } finally {
                        setSavingSection(null);
                      }
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                PNG, JPG, or WebP. Stored via Cloudinary.
              </p>
            </div>
          </div>

          <Separator />

          <form onSubmit={handleSaveGeneral} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-first-name">First Name</Label>
                <Input
                  id="settings-first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  minLength={1}
                  maxLength={40}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-last-name">Last Name</Label>
                <Input
                  id="settings-last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={40}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-email">Email Address</Label>
              <Input id="settings-email" value={profile.email} disabled className="bg-muted/50" />
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={savingSection === 'general' || combinedName.length < 2}
              >
                {savingSection === 'general' ? 'Saving...' : 'Save General'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Cricket Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Cricket Profile</CardTitle>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px] uppercase">
              Global across teams
            </Badge>
          </div>
          <CardDescription>
            Your playing role and styles sync automatically to every team roster and live scorer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveCricketProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="playing-role">Playing Role</Label>
                <Select
                  value={playingRole}
                  onValueChange={(value) => setPlayingRole(value ?? 'none')}
                >
                  <SelectTrigger id="playing-role">
                    <SelectValue>
                      {(val: string) =>
                        val && val !== 'none'
                          ? PLAYING_ROLE_LABELS[val as PlayingRole]
                          : 'Not specified'
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not specified</SelectItem>
                    <SelectItem value="batsman">Batsman</SelectItem>
                    <SelectItem value="bowler">Bowler</SelectItem>
                    <SelectItem value="all_rounder">All-Rounder</SelectItem>
                    <SelectItem value="wicketkeeper">Wicketkeeper</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="batting-style">Batting Style</Label>
                <Select
                  value={battingStyle}
                  onValueChange={(value) => setBattingStyle(value ?? 'none')}
                >
                  <SelectTrigger id="batting-style">
                    <SelectValue>
                      {(val: string) => (val && val !== 'none' ? val : 'Not specified')}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not specified</SelectItem>
                    {BATTING_STYLES.map((style) => (
                      <SelectItem key={style} value={style}>
                        {style}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bowling-style">Bowling Style</Label>
                <Select
                  value={bowlingStyle}
                  onValueChange={(value) => setBowlingStyle(value ?? 'none')}
                >
                  <SelectTrigger id="bowling-style">
                    <SelectValue>
                      {(val: string) => (val && val !== 'none' ? val : 'Not specified')}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not specified</SelectItem>
                    {BOWLING_STYLES.map((style) => (
                      <SelectItem key={style} value={style}>
                        {style}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingSection === 'cricket'}>
                {savingSection === 'cricket' ? 'Saving...' : 'Save Cricket Profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 3. Notifications */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Notifications</CardTitle>
          </div>
          <CardDescription>
            Control how you receive team announcements from coaches.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background p-4">
            <div className="space-y-0.5">
              <Label htmlFor="email-notifications-toggle" className="text-sm font-medium">
                Coach Email Announcements
              </Label>
              <p className="text-xs text-muted-foreground">
                Receive one-way team emails sent by your Coach directly in your inbox.
              </p>
            </div>
            <Switch
              id="email-notifications-toggle"
              checked={emailNotifications}
              disabled={savingSection === 'notifications'}
              onCheckedChange={handleToggleNotifications}
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. Security */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Security</CardTitle>
          </div>
          <CardDescription>Update your account password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {securityFeedback && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  securityFeedback.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
                    : 'border-destructive/40 bg-destructive/10 text-destructive'
                }`}
              >
                {securityFeedback.message}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="outline" disabled={changingPassword}>
                {changingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

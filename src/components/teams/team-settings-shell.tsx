'use client';

import { Camera, CheckCircle2, MapPin, Plus, Shield, Trash2, X } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useLogoSignatureMutation, useTeamsQuery, useUpdateTeamMutation } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';

function getInitials(name: string | undefined): string {
  if (!name) return 'CI';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function TeamSettingsShell({ teamId }: { teamId: string }) {
  const { data: teams, isLoading, error } = useTeamsQuery();
  const team = teams?.find((t) => t.teamId === teamId) ?? null;

  const updateTeamMutation = useUpdateTeamMutation(teamId);
  const logoSignatureMutation = useLogoSignatureMutation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [venues, setVenues] = useState<string[]>([]);
  const [venueInput, setVenueInput] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [savingVenues, setSavingVenues] = useState(false);
  const [removingLogo, setRemovingLogo] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!team) return;
    setName(team.name);
    setLogoUrl(team.logoUrl);
    setVenues(team.venues ?? []);
  }, [team]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => {
      setFeedback(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingLogo(true);

    try {
      const sig = await logoSignatureMutation.mutateAsync({ teamId });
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
        throw new Error('Failed to upload logo to Cloudinary');
      }

      const uploaded: { secure_url?: string } = await uploadRes.json();
      if (!uploaded.secure_url) {
        throw new Error('Cloudinary did not return an image URL');
      }

      await updateTeamMutation.mutateAsync({ logoUrl: uploaded.secure_url });
      setLogoUrl(uploaded.secure_url);
      setFeedback({ type: 'success', message: 'Team logo updated.' });
    } catch (err) {
      const msg =
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Could not upload team logo';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    setFeedback(null);
    setRemovingLogo(true);
    try {
      await updateTeamMutation.mutateAsync({ logoUrl: null });
      setLogoUrl(null);
      setFeedback({ type: 'success', message: 'Team logo removed.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to remove team logo',
      });
    } finally {
      setRemovingLogo(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingName(true);
    try {
      const trimmed = name.trim();
      await updateTeamMutation.mutateAsync({ name: trimmed });
      setFeedback({ type: 'success', message: 'Team name updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update team name',
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleAddVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = venueInput.trim();
    if (trimmed.length < 2) return;
    if (venues.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setFeedback({ type: 'error', message: 'This venue is already in your team list.' });
      return;
    }

    setFeedback(null);
    setSavingVenues(true);
    const nextVenues = [...venues, trimmed];
    try {
      await updateTeamMutation.mutateAsync({ venues: nextVenues });
      setVenues(nextVenues);
      setVenueInput('');
      setFeedback({ type: 'success', message: `Added venue "${trimmed}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to add venue',
      });
    } finally {
      setSavingVenues(false);
    }
  };

  const handleRemoveVenue = async (venueToRemove: string) => {
    setFeedback(null);
    setSavingVenues(true);
    const nextVenues = venues.filter((v) => v !== venueToRemove);
    try {
      await updateTeamMutation.mutateAsync({ venues: nextVenues });
      setVenues(nextVenues);
      setFeedback({ type: 'success', message: `Removed venue "${venueToRemove}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to remove venue',
      });
    } finally {
      setSavingVenues(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="pt-6 text-sm text-destructive">
            {error instanceof Error ? error.message : 'Team not found or access denied.'}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (team.role !== 'coach') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
            Team Workspace
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
            Team Settings
          </h1>
        </div>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6 text-sm text-muted-foreground">
            <Shield className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Only team coaches can edit team settings. Your current role is{' '}
              <Badge variant="secondary" className="ml-1 uppercase">
                {team.role}
              </Badge>
              .
            </span>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
            Team Workspace
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
            Team Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Update your team name and club crest across rosters, matches, and scoreboards.
          </p>
        </div>
        <Badge variant="outline" className="font-mono text-xs uppercase">
          {team.slug}
        </Badge>
      </div>

      {feedback ? (
        <div
          className={
            feedback.type === 'success'
              ? 'flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700'
              : 'rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive'
          }
        >
          {feedback.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-4 w-4 text-primary" />
            Team Identity
          </CardTitle>
          <CardDescription>
            Changes take effect immediately for all coaches, scorers, and players on this team.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar className="h-16 w-16 border border-border">
              <AvatarImage src={logoUrl ?? undefined} alt={team.name} />
              <AvatarFallback className="bg-primary/10 font-heading text-base font-bold text-primary">
                {getInitials(name || team.name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingLogo || removingLogo}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="mr-1.5 h-3.5 w-3.5" />
                  {uploadingLogo ? 'Uploading...' : logoUrl ? 'Change logo' : 'Upload logo'}
                </Button>
                {logoUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={uploadingLogo || removingLogo}
                    onClick={handleRemoveLogo}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    {removingLogo ? 'Removing...' : 'Remove'}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">PNG, JPG, or WebP square crest.</p>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="team-name">Team Name</Label>
                <Input
                  id="team-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Mumbai Strikers"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team-slug">Team Slug</Label>
                <Input id="team-slug" value={team.slug} disabled className="bg-muted" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={savingName || name.trim().length < 2}>
                {savingName ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MapPin className="h-4 w-4 text-primary" />
            Team Venues
          </CardTitle>
          <CardDescription>
            Save your club grounds and turf names so coaches can select them when creating a match.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAddVenue} className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="team-venue-input"
              value={venueInput}
              onChange={(e) => setVenueInput(e.target.value)}
              minLength={2}
              maxLength={80}
              placeholder="e.g., Azad Maidan Ground 2"
              className="flex-1"
            />
            <Button
              type="submit"
              disabled={savingVenues || venueInput.trim().length < 2}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>{savingVenues ? 'Saving...' : 'Add Venue'}</span>
            </Button>
          </form>

          {venues.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {venues.map((venue) => (
                <div
                  key={venue}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  <MapPin className="h-3 w-3 text-primary" />
                  <span>{venue}</span>
                  <button
                    type="button"
                    disabled={savingVenues}
                    onClick={() => handleRemoveVenue(venue)}
                    aria-label={`Remove ${venue}`}
                    className="ml-1 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
              No custom venues saved yet. Add a ground above to make it available in match setup.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

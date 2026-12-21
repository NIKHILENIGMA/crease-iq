'use client';

import { type ChangeEvent, type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCreateTeamMutation, useLogoSignatureMutation } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';

export function TeamForm({ onCreated }: { onCreated?: () => void }) {
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTeam = useCreateTeamMutation();
  const logoSignature = useLogoSignatureMutation();

  async function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const sig = await logoSignature.mutateAsync({});
      const formData = new FormData();
      formData.append('file', file);
      formData.append('api_key', sig.apiKey);
      formData.append('timestamp', String(sig.timestamp));
      formData.append('signature', sig.signature);
      formData.append('folder', sig.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        },
      );

      if (!uploadResponse.ok) {
        throw new Error('Logo upload failed');
      }

      const payload = (await uploadResponse.json()) as { secure_url?: string };
      if (payload.secure_url) {
        setLogoUrl(payload.secure_url);
      }
    } catch {
      setError('Could not upload team logo. You can still create the team without a logo.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await createTeam.mutateAsync({ name, logoUrl });
      setName('');
      setLogoUrl(undefined);
      onCreated?.();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to create team');
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="text-lg font-semibold">Create a new team</h2>

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="team-name" className="text-sm font-medium">
          Team name
        </label>
        <input
          id="team-name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="Mumbai Strikers"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="team-logo" className="text-sm font-medium">
          Team logo (optional)
        </label>
        <input
          id="team-logo"
          type="file"
          accept="image/*"
          onChange={handleLogoChange}
          disabled={uploading}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-medium"
        />
        {uploading ? <p className="text-xs text-muted-foreground">Uploading logo...</p> : null}
        {logoUrl ? <p className="text-xs text-emerald-600">Logo uploaded and attached.</p> : null}
      </div>

      <Button
        type="submit"
        className="w-full sm:w-auto"
        disabled={createTeam.isPending || uploading}
      >
        {createTeam.isPending ? 'Creating team...' : 'Create team'}
      </Button>
    </form>
  );
}

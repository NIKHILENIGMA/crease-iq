'use client';

import { Calendar, Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCreateTeamEvent,
  useDeleteTeamEvent,
  useTeamEvents,
  useUpdateTeamEvent,
} from '@/hooks/use-events';
import { ApiClientError } from '@/lib/api-client';
import type { TeamEventDto } from '@/lib/validators/events';

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatEventTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function EventsBoard({ teamId }: { teamId: string }) {
  const { data, isLoading, isError, error, refetch } = useTeamEvents(teamId);
  const createEvent = useCreateTeamEvent(teamId);
  const updateEvent = useUpdateTeamEvent(teamId);
  const deleteEvent = useDeleteTeamEvent(teamId);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TeamEventDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamEventDto | null>(null);

  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('');
  const [eventAtLocal, setEventAtLocal] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const isCoach = data?.role === 'coach';

  const { upcomingEvents, pastEvents } = useMemo(() => {
    const nowMs = Date.now();
    const list = data?.events ?? [];
    const upcoming: TeamEventDto[] = [];
    const past: TeamEventDto[] = [];

    for (const ev of list) {
      if (new Date(ev.eventAt).getTime() >= nowMs) {
        upcoming.push(ev);
      } else {
        past.push(ev);
      }
    }

    past.reverse();
    return { upcomingEvents: upcoming, pastEvents: past };
  }, [data?.events]);

  const openCreateDialog = () => {
    setEditingEvent(null);
    setTitle('');
    setVenue('');
    setEventAtLocal('');
    setActionError(null);
    setFormOpen(true);
  };

  const openEditDialog = (ev: TeamEventDto) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setVenue(ev.venue);
    setEventAtLocal(toLocalDateTimeInput(ev.eventAt));
    setActionError(null);
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);

    const parsedDate = new Date(eventAtLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setActionError('Please enter a valid date and time.');
      return;
    }

    const payload = {
      title: title.trim(),
      venue: venue.trim(),
      eventAt: parsedDate.toISOString(),
    };

    try {
      if (editingEvent) {
        await updateEvent.mutateAsync({ eventId: editingEvent.id, input: payload });
      } else {
        await createEvent.mutateAsync(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Failed to save event',
      );
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Card className="border-destructive/40 p-6">
          <p className="font-heading text-base font-semibold text-destructive">
            Failed to load team events
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : 'Please try again.'}
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const renderEventCard = (ev: TeamEventDto, isPast: boolean) => (
    <Card key={ev.id} className={isPast ? 'opacity-75' : 'border-l-4 border-l-primary'}>
      <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <Badge
              variant={isPast ? 'secondary' : 'outline'}
              className="font-mono text-[10px] uppercase"
            >
              {isPast ? 'Past' : 'Upcoming'}
            </Badge>
          </div>
          <h3 className="font-heading text-base font-bold tracking-tight text-foreground">
            {ev.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-primary" />
              {ev.venue}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {formatEventDate(ev.eventAt)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Clock className="h-3.5 w-3.5" />
              {formatEventTime(ev.eventAt)}
            </span>
          </div>
        </div>

        {isCoach ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label={`Edit ${ev.title}`}
              onClick={() => openEditDialog(ev)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              aria-label={`Delete ${ev.title}`}
              onClick={() => setDeleteTarget(ev)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Team Events
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Match-day schedules, turf bookings, and ground locations posted by your Coach.
          </p>
        </div>

        {isCoach ? (
          <Button onClick={openCreateDialog} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Create Event</span>
          </Button>
        ) : null}
      </div>

      {actionError && !formOpen ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {upcomingEvents.length === 0 && pastEvents.length === 0 ? (
        <Card className="border-dashed p-10 text-center">
          <p className="font-heading text-base font-semibold">No team events scheduled yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isCoach
              ? 'Post an upcoming match or turf session so your squad knows where to report.'
              : 'Events posted by your Coach will appear here.'}
          </p>
          {isCoach ? (
            <Button onClick={openCreateDialog} className="mt-4 gap-1.5">
              <Plus className="h-4 w-4" />
              <span>Create First Event</span>
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="space-y-6">
          {upcomingEvents.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Upcoming ({upcomingEvents.length})
              </h2>
              <div className="space-y-3">
                {upcomingEvents.map((ev) => renderEventCard(ev, false))}
              </div>
            </section>
          ) : null}

          {pastEvents.length > 0 ? (
            <section className="space-y-3">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Past ({pastEvents.length})
              </h2>
              <div className="space-y-3">{pastEvents.map((ev) => renderEventCard(ev, true))}</div>
            </section>
          ) : null}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingEvent ? 'Edit Event' : 'Create Team Event'}</DialogTitle>
            <DialogDescription>
              All squad members will be able to view this event on the team schedule.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitForm} className="space-y-4">
            {actionError ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {actionError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="event-title">Event Title</Label>
              <Input
                id="event-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sunday Morning Match vs Strikers"
                minLength={2}
                maxLength={120}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-venue">Venue</Label>
              <Input
                id="event-venue"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g., Andheri Sports Complex Turf"
                minLength={2}
                maxLength={160}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-at">Date & Time</Label>
              <Input
                id="event-at"
                type="datetime-local"
                value={eventAtLocal}
                onChange={(e) => setEventAtLocal(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createEvent.isPending || updateEvent.isPending}>
                {createEvent.isPending || updateEvent.isPending
                  ? 'Saving...'
                  : editingEvent
                    ? 'Save Changes'
                    : 'Create Event'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.title}?</DialogTitle>
            <DialogDescription>
              This permanently removes the event from your team schedule board.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteEvent.isPending}
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await deleteEvent.mutateAsync(deleteTarget.id);
                  setDeleteTarget(null);
                } catch (err) {
                  setActionError(
                    err instanceof ApiClientError || err instanceof Error
                      ? err.message
                      : 'Failed to delete event',
                  );
                  setDeleteTarget(null);
                }
              }}
            >
              {deleteEvent.isPending ? 'Deleting...' : 'Delete Event'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

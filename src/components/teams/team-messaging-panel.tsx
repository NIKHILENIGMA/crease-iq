'use client';

import { CheckCircle2, History, Mail, Send, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSendTeamEmail, useTeamEmailLogs } from '@/hooks/use-team-emails';
import { ApiClientError } from '@/lib/api-client';
import type { TeamMemberDto } from '@/lib/validators/teams';

interface TeamMessagingPanelProps {
  teamId: string;
  members: TeamMemberDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedRecipient?: { userId: string; name: string } | null;
  onClearPreselected?: () => void;
}

export function TeamMessagingPanel({
  teamId,
  members,
  open,
  onOpenChange,
  preselectedRecipient,
  onClearPreselected,
}: TeamMessagingPanelProps) {
  const { data: logsData, isLoading: logsLoading } = useTeamEmailLogs(teamId, open);
  const sendMutation = useSendTeamEmail(teamId);

  const subjectRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'message' | 'history'>('message');
  const [recipientMode, setRecipientMode] = useState<'all' | 'custom'>('all');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [sendResult, setSendResult] = useState<{
    sentCount: number;
    skippedOptOutCount: number;
  } | null>(null);

  useEffect(() => {
    if (!preselectedRecipient) return;
    setActiveTab('message');
    setRecipientMode('custom');
    setSelectedUserIds([preselectedRecipient.userId]);
    setSendResult(null);
    setFormError(null);
    const timer = setTimeout(() => {
      subjectRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, [preselectedRecipient]);

  const filteredMembers = useMemo(() => {
    const query = pickerSearch.trim().toLowerCase();
    if (!query) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(query) || m.email.toLowerCase().includes(query),
    );
  }, [members, pickerSearch]);

  const selectedLabel = useMemo(() => {
    if (recipientMode === 'all') {
      return `All Team Members (${members.length})`;
    }
    if (selectedUserIds.length === 0) {
      return 'No recipients selected';
    }
    if (selectedUserIds.length === 1) {
      const match = members.find((m) => m.userId === selectedUserIds[0]);
      return match ? match.name : '1 player selected';
    }
    return `${selectedUserIds.length} players selected`;
  }, [recipientMode, members, selectedUserIds]);

  function toggleRecipient(userId: string) {
    setRecipientMode('custom');
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSendResult(null);

    if (recipientMode === 'custom' && selectedUserIds.length === 0) {
      setFormError('Select at least one recipient or switch to All Team Members.');
      return;
    }

    try {
      const result = await sendMutation.mutateAsync({
        subject: subject.trim(),
        body: body.trim(),
        recipientUserIds: recipientMode === 'all' ? 'all' : selectedUserIds,
      });
      setSendResult({
        sentCount: result.sentCount,
        skippedOptOutCount: result.skippedOptOutCount,
      });
      setSubject('');
      setBody('');
      onClearPreselected?.();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError || err instanceof Error
          ? err.message
          : 'Failed to send team email.',
      );
    }
  }

  const logs = logsData?.logs ?? [];

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg"
        >
          <SheetHeader className="border-b border-border px-5 py-4">
            <div className="flex items-center gap-2 pr-8">
              <Mail className="h-4 w-4 text-primary" />
              <SheetTitle className="font-heading text-base font-semibold">
                Team Announcements
              </SheetTitle>
              <Badge variant="secondary" className="font-mono text-[10px]">
                No-Reply
              </Badge>
            </div>
            <SheetDescription>
              Send one-way email announcements to your squad or review sent history.
            </SheetDescription>
          </SheetHeader>

          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as 'message' | 'history')}
            className="flex flex-1 flex-col"
          >
            <div className="border-b border-border px-5 py-3">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="message" className="gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Team Message
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-1.5">
                  <History className="h-3.5 w-3.5" />
                  History ({logs.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="message" className="mt-0 flex-1 p-5">
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                  >
                    {formError}
                  </div>
                ) : null}

                {sendResult ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Sent to {sendResult.sentCount} player{sendResult.sentCount === 1 ? '' : 's'}
                      {sendResult.skippedOptOutCount > 0
                        ? ` (${sendResult.skippedOptOutCount} opted out)`
                        : ''}
                      .
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-foreground">To:</span>
                    <span className="text-muted-foreground">{selectedLabel}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {recipientMode === 'custom' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setRecipientMode('all');
                          setSelectedUserIds([]);
                          onClearPreselected?.();
                        }}
                      >
                        All Players
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPickerOpen(true)}
                    >
                      Pick Recipients
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="team-email-subject">Subject</Label>
                  <Input
                    ref={subjectRef}
                    id="team-email-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Match Reporting Time — Saturday 7:30 AM"
                    minLength={2}
                    maxLength={160}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="team-email-body">Message</Label>
                  <textarea
                    id="team-email-body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write your announcement or match-day instructions..."
                    rows={6}
                    minLength={2}
                    maxLength={5000}
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Players who opted out in Settings are skipped automatically.
                  </p>
                  <Button type="submit" disabled={sendMutation.isPending || members.length === 0}>
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    {sendMutation.isPending ? 'Sending...' : 'Send Email'}
                  </Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="history" className="mt-0 flex-1">
              {logsLoading ? (
                <div className="space-y-3 p-5">
                  <Skeleton className="h-16 rounded-lg" />
                  <Skeleton className="h-16 rounded-lg" />
                </div>
              ) : logs.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  No team emails sent yet.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {logs.map((log) => (
                    <div key={log.id} className="space-y-1 px-5 py-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-1 text-sm font-semibold text-foreground">
                          {log.subject}
                        </p>
                        <Badge
                          variant={log.status === 'sent' ? 'secondary' : 'outline'}
                          className="shrink-0 font-mono text-[10px] capitalize"
                        >
                          {log.status}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">{log.body}</p>
                      <div className="flex items-center justify-between pt-1 font-mono text-[11px] text-muted-foreground">
                        <span>
                          {log.recipientCount} recipient{log.recipientCount === 1 ? '' : 's'}
                        </span>
                        <span>
                          {new Date(log.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Email Recipients</DialogTitle>
            <DialogDescription>
              Broadcast to the entire squad or pick individual players.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={recipientMode === 'all' ? 'default' : 'outline'}
                onClick={() => {
                  setRecipientMode('all');
                  setSelectedUserIds([]);
                  onClearPreselected?.();
                }}
              >
                All Players ({members.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={recipientMode === 'custom' ? 'default' : 'outline'}
                onClick={() => setRecipientMode('custom')}
              >
                Pick Specific ({selectedUserIds.length})
              </Button>
            </div>

            <Input
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Filter members by name or email..."
            />

            <div className="max-h-60 divide-y divide-border overflow-y-auto rounded-md border border-border">
              {filteredMembers.map((member) => {
                const checked = recipientMode === 'all' || selectedUserIds.includes(member.userId);
                const checkboxId = `recipient-${member.userId}`;
                return (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onCheckedChange={() => {
                          if (recipientMode === 'all') {
                            setRecipientMode('custom');
                            setSelectedUserIds(
                              members.map((m) => m.userId).filter((id) => id !== member.userId),
                            );
                          } else {
                            toggleRecipient(member.userId);
                          }
                        }}
                      />
                      <label htmlFor={checkboxId} className="min-w-0 flex-1 cursor-pointer">
                        <p className="truncate text-sm font-medium text-foreground">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                      </label>
                    </div>
                    <Badge variant="outline" className="shrink-0 font-mono text-[10px] capitalize">
                      {member.role}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" onClick={() => setPickerOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

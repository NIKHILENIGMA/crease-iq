import { EventsBoard } from '@/components/events/events-board';

export default async function TeamEventsPage(props: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await props.params;
  return <EventsBoard teamId={teamId} />;
}

import { SportsbookView } from '@/components/SportsbookView';

export default function MatchesPage() {
  return (
    <SportsbookView
      title="Upcoming Fixtures"
      subtitle="Today, tomorrow, and upcoming scheduled sporting events"
      initialTimeframe="upcoming"
    />
  );
}

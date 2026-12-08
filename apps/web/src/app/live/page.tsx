import { SportsbookView } from '@/components/SportsbookView';

export default function LivePage() {
  return (
    <SportsbookView
      title="Live In-Play Betting"
      subtitle="Real-time match scores, live clocks, and dynamic odds updates"
      initialTimeframe="live"
    />
  );
}

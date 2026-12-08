import { SportsbookView } from '@/components/SportsbookView';

export default function HomePage() {
  return (
    <SportsbookView
      title="Featured & Live Sportsbook"
      subtitle="Live matches, today's top fixtures, and multi-market odds"
      showHeroBanner
    />
  );
}

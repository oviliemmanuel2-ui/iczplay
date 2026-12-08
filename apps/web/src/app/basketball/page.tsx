import { SportsbookView } from '@/components/SportsbookView';

export default function BasketballPage() {
  return (
    <SportsbookView
      title="Basketball Sportsbook"
      subtitle="NBA & EuroLeague Moneyline, Spreads, and Total Points"
      initialSport="basketball"
    />
  );
}

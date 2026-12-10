export interface EventOutcomeInput {
  status: string; // FINISHED | CANCELLED | POSTPONED | ABANDONED
  homeScore: number;
  awayScore: number;
  htHomeScore?: number | null;
  htAwayScore?: number | null;
  totalCorners?: number | null;
  totalCards?: number | null;
}

export type SelectionOutcome = 'WON' | 'LOST' | 'VOID';

export function evaluateSelectionOutcome(
  marketType: string,
  marketLine: string | null | undefined,
  selectionCode: string,
  event: EventOutcomeInput,
): SelectionOutcome {
  if (
    event.status === 'CANCELLED' ||
    event.status === 'POSTPONED' ||
    event.status === 'ABANDONED'
  ) {
    return 'VOID';
  }

  const h = event.homeScore;
  const a = event.awayScore;
  const total = h + a;

  switch (marketType) {
    case '1X2': {
      if (selectionCode === 'HOME') return h > a ? 'WON' : 'LOST';
      if (selectionCode === 'DRAW') return h === a ? 'WON' : 'LOST';
      if (selectionCode === 'AWAY') return a > h ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'MONEYLINE': {
      if (h === a) return 'VOID';
      if (selectionCode === 'HOME') return h > a ? 'WON' : 'LOST';
      if (selectionCode === 'AWAY') return a > h ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'OVER_UNDER': {
      const line = parseFloat(marketLine || '2.5');
      if (Number.isNaN(line)) return 'VOID';
      if (total === line) return 'VOID';
      if (selectionCode === 'OVER' || selectionCode.startsWith('OVER_')) {
        return total > line ? 'WON' : 'LOST';
      }
      if (selectionCode === 'UNDER' || selectionCode.startsWith('UNDER_')) {
        return total < line ? 'WON' : 'LOST';
      }
      return 'VOID';
    }

    case 'TEAM_TOTALS': {
      const line = parseFloat(marketLine || '1.5');
      if (Number.isNaN(line)) return 'VOID';
      const upper = selectionCode.toUpperCase();
      const targetScore = upper.includes('AWAY') ? a : h;
      if (targetScore === line) return 'VOID';
      if (upper.includes('OVER')) return targetScore > line ? 'WON' : 'LOST';
      if (upper.includes('UNDER')) return targetScore < line ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'BTTS': {
      const bothScored = h > 0 && a > 0;
      if (selectionCode === 'YES') return bothScored ? 'WON' : 'LOST';
      if (selectionCode === 'NO') return !bothScored ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'DOUBLE_CHANCE': {
      if (selectionCode === '1X') return h >= a ? 'WON' : 'LOST';
      if (selectionCode === '12') return h !== a ? 'WON' : 'LOST';
      if (selectionCode === 'X2') return a >= h ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'DRAW_NO_BET': {
      if (h === a) return 'VOID';
      if (selectionCode === 'HOME') return h > a ? 'WON' : 'LOST';
      if (selectionCode === 'AWAY') return a > h ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'HALF_TIME_RESULT':
    case 'HT_RESULT': {
      const htH = event.htHomeScore ?? 0;
      const htA = event.htAwayScore ?? 0;
      if (selectionCode === 'HOME') return htH > htA ? 'WON' : 'LOST';
      if (selectionCode === 'DRAW') return htH === htA ? 'WON' : 'LOST';
      if (selectionCode === 'AWAY') return htA > htH ? 'WON' : 'LOST';
      return 'VOID';
    }

    case 'HT_FT': {
      if (event.htHomeScore === null || event.htHomeScore === undefined) return 'VOID';
      const htH = event.htHomeScore;
      const htA = event.htAwayScore ?? 0;
      const htRes = htH > htA ? 'HOME' : htH === htA ? 'DRAW' : 'AWAY';
      const ftRes = h > a ? 'HOME' : h === a ? 'DRAW' : 'AWAY';
      const expectedCode = `${htRes}_${ftRes}`;
      return selectionCode.toUpperCase() === expectedCode ? 'WON' : 'LOST';
    }

    case 'CORRECT_SCORE': {
      const scoreStr = `${h}-${a}`;
      return selectionCode === scoreStr ? 'WON' : 'LOST';
    }

    case 'ASIAN_HANDICAP':
    case 'HANDICAP':
    case 'POINT_SPREAD':
    case 'RUN_LINE':
    case 'PUCK_LINE': {
      const line = parseFloat(marketLine || '-1.5');
      if (Number.isNaN(line)) return 'VOID';
      if (selectionCode.startsWith('HOME')) {
        const diff = h + line - a;
        if (diff === 0) return 'VOID';
        return diff > 0 ? 'WON' : 'LOST';
      }
      if (selectionCode.startsWith('AWAY')) {
        const awayLine = -line;
        const diff = a + awayLine - h;
        if (diff === 0) return 'VOID';
        return diff > 0 ? 'WON' : 'LOST';
      }
      return 'VOID';
    }

    case 'TOTAL_CORNERS': {
      if (event.totalCorners === null || event.totalCorners === undefined) return 'VOID';
      const line = parseFloat(marketLine || '9.5');
      if (event.totalCorners === line) return 'VOID';
      if (selectionCode === 'OVER' || selectionCode.startsWith('OVER_')) {
        return event.totalCorners > line ? 'WON' : 'LOST';
      }
      if (selectionCode === 'UNDER' || selectionCode.startsWith('UNDER_')) {
        return event.totalCorners < line ? 'WON' : 'LOST';
      }
      return 'VOID';
    }

    case 'TOTAL_CARDS': {
      if (event.totalCards === null || event.totalCards === undefined) return 'VOID';
      const line = parseFloat(marketLine || '3.5');
      if (event.totalCards === line) return 'VOID';
      if (selectionCode === 'OVER' || selectionCode.startsWith('OVER_')) {
        return event.totalCards > line ? 'WON' : 'LOST';
      }
      if (selectionCode === 'UNDER' || selectionCode.startsWith('UNDER_')) {
        return event.totalCards < line ? 'WON' : 'LOST';
      }
      return 'VOID';
    }

    default:
      return 'VOID';
  }
}

import type { PlayerAccount } from '@chess-prep/engine';
import type { OpeningStyle } from '@/content/openings';
import { loadReport } from '@/lib/load-report';
import { guideMarks } from '@/lib/opening-recommend';
import { GuideGroups } from './guide-groups';

/** Разборы дебютов с пометками, сколько вы их играли. */
export async function PersonalOpenings({
  accounts,
  style,
  href,
}: {
  accounts: PlayerAccount[];
  style: OpeningStyle | null;
  href: (path: string) => string;
}) {
  const { report } = await loadReport(accounts, 'self');
  return <GuideGroups style={style} href={href} marks={guideMarks(report)} />;
}

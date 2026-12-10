import type { MoveNode } from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { moveLabel, percent } from '@/lib/format';
import { figurine } from '@/lib/figurine';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { EvidenceLinks } from './evidence-links';
import { ResultBar } from './result-bar';

/** Сколько уровней дерева раскрыто сразу. */
const OPEN_DEPTH = 2;

function MoveRow({ node, parentGames }: { node: MoveNode; parentGames: number }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
      <span className={cn('min-w-20 font-mono text-sm', node.byPlayer && 'font-semibold')}>
        {figurine(moveLabel(node.ply, node.san))}
      </span>
      <span className="w-24 text-xs tabular-nums text-muted">
        {percent(node.stats.games / parentGames)} · {node.stats.games}
      </span>
      <ResultBar stats={node.stats} />
      <EvidenceLinks examples={node.stats.examples} />
    </span>
  );
}

function MoveBranch({
  nodes,
  parentGames,
  depth,
}: {
  nodes: MoveNode[];
  parentGames: number;
  depth: number;
}) {
  return (
    <ul className={cn(depth > 0 && 'ml-4 border-l border-stone-200 pl-3')}>
      {nodes.map((node) => (
        <li key={node.san}>
          {node.children.length === 0 ? (
            <MoveRow node={node} parentGames={parentGames} />
          ) : (
            <details open={depth < OPEN_DEPTH} className="group">
              <summary className="cursor-pointer list-none marker:hidden [&::-webkit-details-marker]:hidden">
                <MoveRow node={node} parentGames={parentGames} />
              </summary>
              <MoveBranch nodes={node.children} parentGames={node.stats.games} depth={depth + 1} />
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

interface Props {
  tree: MoveNode[];
  games: number;
  perspective: Perspective;
}

export function MoveTreeCard({ tree, games, perspective }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Дерево ходов</CardTitle>
        <CardDescription>
          {PERSPECTIVE_TEXT[perspective].treeHint} Показаны продолжения, встретившиеся минимум в
          двух партиях.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {tree.length === 0 ? (
          <p className="text-sm text-muted">Повторяющихся линий пока нет.</p>
        ) : (
          <MoveBranch nodes={tree} parentGames={games} depth={0} />
        )}
      </CardContent>
    </Card>
  );
}

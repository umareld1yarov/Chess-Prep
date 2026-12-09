import { percent } from '@/lib/format';
import { punishAdvice } from '@/lib/punish-text';
import { NoData, Panel } from '@/components/me/panel';

/**
 * «Наказывает ли он ошибки»: серьёзные ошибки его соперников и сколько из них он наказал
 * следующим ходом (ответ не потерял подаренное). Говорит, стоит ли рисковать против него.
 */
export function PunishPanel({
  gifts,
}: {
  gifts: { total: number; punished: number; games: number };
}) {
  const advice = punishAdvice(gifts);
  return (
    <Panel icon="target" title="Наказывает ли он ошибки">
      {advice === null ? (
        <NoData>Мало разобранных партий с ошибками его соперников — выводов пока нет.</NoData>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-stone-50 px-3 py-2">
              <div className="text-xs text-muted">Наказал сразу</div>
              <div className="text-2xl font-semibold">{percent(gifts.punished / gifts.total)}</div>
            </div>
            <div className="rounded-lg bg-stone-50 px-3 py-2">
              <div className="text-xs text-muted">Пропустил</div>
              <div className="text-2xl font-semibold">{gifts.total - gifts.punished}</div>
            </div>
          </div>
          <p className="text-sm text-stone-700">{advice}</p>
        </>
      )}
      <p className="text-xs text-muted">
        Ошибки и зевки его соперников: {gifts.punished} из {gifts.total} он наказал следующим ходом.
        Из {gifts.games} разобранных партий.
      </p>
    </Panel>
  );
}

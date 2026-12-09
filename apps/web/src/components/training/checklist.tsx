/** Памятка Хейсмана: три вопроса перед каждым ходом — с вопросом-заголовком под режим. */
export function Checklist({ title }: { title: string }) {
  return (
    <div className="grid gap-1.5 rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm">
      <p className="font-medium">{title}</p>
      <ol className="grid list-decimal gap-0.5 pl-5 text-stone-700">
        <li>Есть ли у соперника шах?</li>
        <li>Может ли он что-то взять?</li>
        <li>Что он угрожает сделать?</li>
      </ol>
    </div>
  );
}

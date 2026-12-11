/**
 * A school-form signature: the name in bold capitals over the line, the
 * position under it (e.g. "BEHNJO S. MARTIN" / "Principal I").
 */
export function Signatory({
  name,
  title,
  className = "",
}: {
  name: string;
  title: string;
  className?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      <div className="min-h-[1.25em] border-b border-slate-600 pt-5 font-bold uppercase">
        {name}
      </div>
      <p>{title}</p>
    </div>
  );
}

export default function SectionTitle({
  step,
  title,
  emoji,
  subtitle,
}: {
  step: string;
  title: string;
  emoji?: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-8 text-center sm:mb-10">
      <div className="mb-3 inline-block rounded-full bg-amber-300/15 px-3.5 py-1 text-xs font-black uppercase tracking-[0.25em] text-amber-200">
        {step}
      </div>
      <h2 className="title-glow font-display text-4xl leading-tight sm:text-5xl">
        <span className="text-gold inline-block">{title}</span>
        {emoji && <span className="ml-2 inline-block">{emoji}</span>}
      </h2>
      {subtitle && <p className="mx-auto mt-3 max-w-2xl text-base text-sky-100/75 sm:text-lg">{subtitle}</p>}
    </div>
  );
}

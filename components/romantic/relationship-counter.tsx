import { HeartMark } from "@/components/romantic/heart-mark";
import {
  RelationshipDateEditor,
  RelationshipDatePrompt,
} from "@/components/romantic/relationship-date-form";
import { calculateTimeTogether, formatMetDateEs } from "@/lib/dates";

export function RelationshipCounter({ metDate }: { metDate: string | null }) {
  if (!metDate) return <RelationshipDatePrompt />;

  const { years, months, days } = calculateTimeTogether(metDate);
  const stats = [
    { value: years, label: years === 1 ? "Año" : "Años" },
    { value: months, label: months === 1 ? "Mes" : "Meses" },
    { value: days, label: days === 1 ? "Día" : "Días" },
  ];

  const allZero = years === 0 && months === 0 && days === 0;

  return (
    <section
      aria-label="Tiempo que llevan juntos"
      className="romantic-card animate-rise-in w-full max-w-2xl rounded-[2rem] border border-primary/15 p-6 text-center shadow-lg shadow-primary/5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-primary/75 uppercase">
        <HeartMark className="size-4 animate-heartbeat" />
        <span>Juntos desde el {formatMetDateEs(metDate)}</span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className="animate-rise-in rounded-2xl bg-primary/5 px-2 py-4 ring-1 ring-primary/10 sm:py-5"
            style={{ animationDelay: `${0.15 + index * 0.1}s` }}
          >
            <span className="block font-display text-4xl leading-none font-semibold text-primary sm:text-5xl">
              {stat.value}
            </span>
            <span className="mt-2 block text-[10px] font-medium tracking-[0.18em] text-muted-foreground uppercase sm:text-[11px]">
              {stat.label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {allZero
          ? "¡Hoy empieza nuestra historia!"
          : "Y todos los días que nos quedan por vivir."}
      </p>

      <div className="mt-3 flex justify-center">
        <RelationshipDateEditor initialDate={metDate} />
      </div>
    </section>
  );
}

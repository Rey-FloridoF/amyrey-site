import { HeartMark } from "@/components/romantic/heart-mark";

export function LoadingCard({ label = "Cargando nuestro espacio..." }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="romantic-card flex flex-col items-center gap-4 rounded-[2rem] px-10 py-12 shadow-xl">
        <MotionPulse />
        <p className="font-display text-xl text-primary">{label}</p>
      </div>
    </div>
  );
}

function MotionPulse() {
  return (
    <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20">
      <HeartMark className="size-8 animate-heartbeat" />
    </span>
  );
}

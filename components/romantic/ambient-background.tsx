const ORBS = [
  { className: "top-[-12%] left-[-8%] h-80 w-80 bg-rose-300/35 dark:bg-rose-800/25" },
  { className: "top-[18%] right-[-10%] h-96 w-96 bg-fuchsia-200/35 dark:bg-fuchsia-900/25" },
  { className: "bottom-[-15%] left-[28%] h-96 w-96 bg-pink-200/40 dark:bg-pink-900/25" },
];

const HEARTS = [
  { left: "7%", size: 16, delay: "0s", duration: "19s" },
  { left: "16%", size: 10, delay: "4s", duration: "24s" },
  { left: "27%", size: 20, delay: "9s", duration: "21s" },
  { left: "38%", size: 12, delay: "2s", duration: "26s" },
  { left: "49%", size: 15, delay: "13s", duration: "22s" },
  { left: "60%", size: 11, delay: "6s", duration: "25s" },
  { left: "71%", size: 18, delay: "11s", duration: "20s" },
  { left: "82%", size: 12, delay: "1s", duration: "23s" },
  { left: "92%", size: 16, delay: "8s", duration: "27s" },
];

const SPARKLES = [
  { top: "14%", left: "22%", delay: "0s" },
  { top: "26%", left: "78%", delay: "1.2s" },
  { top: "62%", left: "12%", delay: "2.1s" },
  { top: "74%", left: "86%", delay: "0.7s" },
  { top: "44%", left: "92%", delay: "2.8s" },
];

function HeartIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {ORBS.map((orb, index) => (
        <div
          key={index}
          className={`animate-orb absolute rounded-full blur-3xl ${orb.className}`}
          style={{ animationDelay: `${index * -5}s` }}
        />
      ))}

      {SPARKLES.map((sparkle, index) => (
        <span
          key={index}
          className="animate-twinkle absolute h-1.5 w-1.5 rounded-full bg-primary/45"
          style={{
            top: sparkle.top,
            left: sparkle.left,
            animationDelay: sparkle.delay,
          }}
        />
      ))}

      {HEARTS.map((heart, index) => (
        <div
          key={index}
          className="animate-float-heart absolute bottom-[-8%] text-primary/30 dark:text-primary/25"
          style={{
            left: heart.left,
            animationDelay: heart.delay,
            animationDuration: heart.duration,
          }}
        >
          <HeartIcon size={heart.size} />
        </div>
      ))}
    </div>
  );
}

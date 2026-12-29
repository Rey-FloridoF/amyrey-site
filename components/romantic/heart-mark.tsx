export function HeartMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="amyrey-heart-gradient" x1="0" y1="0" x2="24" y2="24">
          <stop offset="0%" stopColor="oklch(0.6 0.21 355)" />
          <stop offset="100%" stopColor="oklch(0.73 0.14 20)" />
        </linearGradient>
      </defs>
      <path
        fill="url(#amyrey-heart-gradient)"
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      />
    </svg>
  );
}

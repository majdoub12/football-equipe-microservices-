interface ClubCrestProps {
  code: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ClubCrest({ code, color, size = 'md' }: ClubCrestProps) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-[10px]'
      : size === 'lg'
        ? 'w-14 h-14 text-sm'
        : 'w-10 h-10 text-xs';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center font-display font-bold tracking-tight text-white select-none ${dims}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 44" className="w-full h-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.12)]">
        <path
          d="M20 2L37 8V22C37 32.5 29.5 39.2 20 42C10.5 39.2 3 32.5 3 22V8L20 2Z"
          fill={color}
        />
        <path
          d="M20 5.5L33.5 10.3V21.8C33.5 30.2 27.6 35.8 20 38.2C12.4 35.8 6.5 30.2 6.5 21.8V10.3L20 5.5Z"
          fill="none"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.2"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center pb-0.5 font-mono font-semibold tracking-tighter">
        {code.slice(0, 3)}
      </span>
    </div>
  );
}

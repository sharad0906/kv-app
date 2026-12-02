/** Whistle-Up mark (D-75): whistle + upward arrow, from brand tokens. */
export function Logo({ size = 32, bare = false }: { size?: number; bare?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Whistle-Up">
      <defs><linearGradient id="wu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1747D1" /><stop offset="1" stopColor="#0B1F3A" /></linearGradient></defs>
      {bare ? null : <rect width="64" height="64" rx="16" fill="url(#wu)" />}
      <path d="M8.5 36.5 L35 32 V48 L8.5 44.5 Z" fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="38" cy="40" r="13.5" fill="#fff" /><circle cx="38" cy="41" r="4.5" fill="#0B1F3A" /><rect x="20" y="35.5" width="8" height="3.6" rx="1.4" fill="#0B1F3A" />
      <path d="M42 25 L54 13" stroke="#FF7A1A" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M45 12.5 H54.5 V22" fill="none" stroke="#FF7A1A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M33 25 L37.5 20.5" stroke="#FFB070" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

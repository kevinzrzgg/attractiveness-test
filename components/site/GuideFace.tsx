// The measure guide: the tool's own world — a face carrying the centre line,
// thirds and landmark dots the scorer draws on the visitor's photo. It marks
// the upload panel ("your photo lands here, these lines get drawn on it")
// instead of leaving a blank canvas inside the dashed border.
export default function GuideFace() {
  return (
    <svg className="at-guide" viewBox="0 0 120 150" fill="none" aria-hidden="true">
      <ellipse cx="60" cy="64" rx="32" ry="40" stroke="var(--raspberry-quiet)" strokeWidth="2" />
      <path d="M48 106v8c0 3 2 5 5 5h14c3 0 5-2 5-5v-8" stroke="var(--raspberry-quiet)" strokeWidth="2" />
      <path d="M20 148c6-16 24-22 40-22s34 6 40 22" stroke="var(--raspberry-quiet)" strokeWidth="2" />
      <line x1="60" y1="12" x2="60" y2="146" stroke="var(--raspberry)" strokeWidth="1.6" strokeDasharray="5 5" />
      <line x1="33" y1="46" x2="87" y2="46" stroke="var(--raspberry-quiet)" strokeWidth="1.4" strokeDasharray="3 4" />
      <line x1="33" y1="72" x2="87" y2="72" stroke="var(--raspberry-quiet)" strokeWidth="1.4" strokeDasharray="3 4" />
      <line x1="33" y1="94" x2="87" y2="94" stroke="var(--raspberry-quiet)" strokeWidth="1.4" strokeDasharray="3 4" />
      <circle cx="47" cy="46" r="2.2" fill="var(--raspberry)" />
      <circle cx="73" cy="46" r="2.2" fill="var(--raspberry)" />
      <circle cx="60" cy="74" r="2.2" fill="var(--raspberry)" />
      <circle cx="50" cy="94" r="2" fill="var(--raspberry)" />
      <circle cx="70" cy="94" r="2" fill="var(--raspberry)" />
    </svg>
  );
}

// Marke für das Fundstück des Tages (server/fundstueck.js): kleiner vierzackiger Stern in Dunkelgold.
export default function FundstueckStern({ className = 'fundstueck-stern' }) {
  return (
    <svg className={className} width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 0 L7.3 4.7 L12 6 L7.3 7.3 L6 12 L4.7 7.3 L0 6 L4.7 4.7 Z" fill="currentColor" />
    </svg>
  )
}

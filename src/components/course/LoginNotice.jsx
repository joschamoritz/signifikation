// Anmelde-Hinweis einer Kursstation: Üben ist frei, braucht aber ein Konto, weil
// der Fortschritt dort gespeichert wird.
export default function LoginNotice({ onNavigateToKonto }) {
  return (
    <div className="course-unlock">
      <p className="course-head-category">Kurs</p>
      <h2 className="course-head-title">Zum Üben anmelden</h2>
      <p className="course-head-goal">
        Die Übungen sind kostenlos — melde dich an, damit dein Fortschritt
        gespeichert wird.
      </p>
      {onNavigateToKonto && (
        <button type="button" className="test-cta" onClick={onNavigateToKonto}>
          Zum Konto <span className="test-cta-arrow" aria-hidden="true">›</span>
        </button>
      )}
    </div>
  )
}

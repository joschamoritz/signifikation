// „Tagesbilanz“ aus der Weiter-Leiste: Die Startseite öffnet den
// Tagesabschluss (DayComplete) sonst nur einmal am Tag von selbst. Die Leiste
// meldet hier den Wunsch an, die Startseite holt ihn beim Einhängen ab.
// Bewusst nur im Speicher: Nach einem Neuladen soll nichts aufspringen.
let angefragt = false

export function tagesabschlussAnfragen() {
  angefragt = true
}

export function tagesabschlussAbholen() {
  const war = angefragt
  angefragt = false
  return war
}

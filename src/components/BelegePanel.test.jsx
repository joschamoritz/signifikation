// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import BelegePanel from './BelegePanel'

const satz = (text) => text.split(' ').map((w) => ({ w, ws: true, hl: false }))

describe('BelegePanel', () => {
  afterEach(cleanup)

  it('zeigt das Fundstück mit Autor, Werk und Jahr über den übrigen Belegen', () => {
    render(
      <BelegePanel
        lemma="schreien"
        collocate="Esel"
        loading={false}
        data={[
          { tokens: satz('Die Esel werden schreien'), quelle: "Büchner: Danton's Tod. 1835 · DTA", fundstueck: { autor: 'Büchner', werk: "Danton's Tod", jahr: 1835 } },
          { tokens: satz('Ein Esel schreit'), quelle: 'Leipzig (deu_news) 1995' },
        ]}
      />
    )
    const items = document.querySelectorAll('.beleg-item')
    expect(items[0].classList.contains('beleg-item--fundstueck')).toBe(true)
    expect(items[0].querySelector('.beleg-fundstueck-kopf').textContent).toBe("Fundstück · Büchner, Danton's Tod, 1835")
    expect(items[1].querySelector('.beleg-fundstueck-kopf')).toBeNull()
    expect(screen.getByText("Danton's Tod").tagName).toBe('CITE')
  })

  it('Fundstück ohne Jahr', () => {
    render(<BelegePanel lemma="a" collocate="b" loading={false} data={[{ tokens: satz('x y'), quelle: 'q', fundstueck: { autor: 'Alberti', werk: 'Im Suff', jahr: null } }]} />)
    expect(document.querySelector('.beleg-fundstueck-kopf').textContent).toBe('Fundstück · Alberti, Im Suff')
  })
})

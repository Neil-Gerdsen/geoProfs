import { describe, it, expect } from 'vitest'
import { CalendarDate } from '@internationalized/date'
import { valideerVerlof } from '../app/utils/verlofValidatie'

const vandaag = new CalendarDate(2026, 1, 1)
const gisteren = vandaag.subtract({ days: 1 })

const geldig = {
    start: vandaag.add({ days: 10 }),
    eind: vandaag.add({ days: 25 }),
    reden: 'Vakantie',
    vandaag
}

describe('valideerVerlof', () => {
    it('geeft geen fouten bij geldige invoer', () => {
        expect(valideerVerlof(geldig)).toEqual([])
    })

    it('geeft fouten als alles leeg is', () => {
        const errors = valideerVerlof({ ...geldig, start: null, eind: null, reden: '  ' })
        expect(errors.map(e => e.name)).toEqual(['start_datum', 'eind_datum', 'reden'])
    })

    it('weigert een einddatum voor de startdatum', () => {
        const errors = valideerVerlof({ ...geldig, eind: geldig.start.subtract({ days: 1 }) })
        expect(errors).toEqual([
            { name: 'eind_datum', message: 'De einddatum kan niet voor de startdatum liggen' }
        ])
    })

    it('weigert een startdatum in het verleden', () => {
        const errors = valideerVerlof({ ...geldig, start: gisteren })
        expect(errors).toEqual([
            { name: 'start_datum', message: 'De startdatum kan niet in het verleden liggen' }
        ])
    })

    it('accepteert start en eind op dezelfde dag', () => {
        const dag = geldig.start
        expect(valideerVerlof({ ...geldig, start: dag, eind: dag })).toEqual([])
    })

    it('accepteert een startdatum van vandaag', () => {
        expect(valideerVerlof({ ...geldig, start: vandaag })).toEqual([])
    })
})
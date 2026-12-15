import type { CalendarDate } from '@internationalized/date'

export function valideerVerlof(input: {
    start: CalendarDate | null
    eind: CalendarDate | null
    reden: string
    vandaag: CalendarDate
}) {
    const { start, eind, reden, vandaag } = input
    const errors: { name: string, message: string }[] = []

    if (!start) errors.push({ name: 'start_datum', message: 'Kies een startdatum' })
    if (!eind) errors.push({ name: 'eind_datum', message: 'Kies een einddatum' })
    if (start && eind && eind.compare(start) < 0) {
        errors.push({ name: 'eind_datum', message: 'De einddatum kan niet voor de startdatum liggen' })
    }
    if (start && start.compare(vandaag) < 0) {
        errors.push({ name: 'start_datum', message: 'De startdatum kan niet in het verleden liggen' })
    }
    if (!reden.trim()) errors.push({ name: 'reden', message: 'Geef een reden op' })

    return errors
}
import { describe, it, expect } from 'vitest'
import { getInitials } from '../app/utils/initials'

describe('getInitials', () => {
  it('pakt eerste letter van voor- en achternaam', () => {
    expect(getInitials('John Doe')).toBe('JD')
  })

  it('gebruikt eerste en laatste woord bij tussenvoegsels', () => {
    expect(getInitials('Jan van der Berg')).toBe('JB')
  })

  it('werkt met één naam', () => {
    expect(getInitials('bryan')).toBe('B')
  })

  it('negeert extra spaties', () => {
    expect(getInitials('  anna   smit ')).toBe('AS')
  })

  it('geeft ? bij lege naam', () => {
    expect(getInitials('')).toBe('?')
  })
})

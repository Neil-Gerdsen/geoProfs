/// <reference types="node" />

import 'dotenv/config'
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { chromium, type Browser, type Page } from 'playwright-core'
import { createClient } from '@supabase/supabase-js'

const BASE_URL = 'http://localhost:3000'

// Accounts
const manager = { email: 'manager@manager.com', wachtwoord: 'manager' }
const medewerkerTeam1 = 'medewerker@medewerker.com'
const medewerkerTeam2 = 'medewerker2@medewerker.com'

// Supabase adminclient
const admin = createClient(
    process.env.SUPABASE_URL!,
    process.env.NUXT_SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
)

let browser: Browser

// Gebruikers-ID ophalen
async function userId(email: string) {
    const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 })
    if (error) throw error

    const gebruiker = data.users.find(user => user.email === email)
    if (!gebruiker) throw new Error(`Account niet gevonden: ${email}`)

    return gebruiker.id
}

// Ziekmeldingen verwijderen
async function verwijderZiekmeldingen() {
    const id1 = await userId(medewerkerTeam1)
    const id2 = await userId(medewerkerTeam2)

    const { error } = await admin
        .from('ziekmeldingen')
        .delete()
        .in('user_id', [id1, id2])

    if (error) throw error
}

// Ziekmelding aanmaken
async function maakZiekmelding(email: string, dagenTerug = 0, hersteld = false) {
    const id = await userId(email)
    const datum = new Date()
    datum.setDate(datum.getDate() - dagenTerug)

    const { error } = await admin.from('ziekmeldingen').insert({
        user_id: id,
        ziek_vanaf: datum.toISOString(),
        hersteld_op: hersteld ? new Date().toISOString() : null
    })

    if (error) throw error
}

// Ziekmeldingen voor test 1 aanmaken
async function maakZiekmeldingen() {
    await verwijderZiekmeldingen()
    await maakZiekmelding(medewerkerTeam1)
    await maakZiekmelding(medewerkerTeam2)
}

// Testgegevens voor filters aanmaken
async function maakFilterTestData() {
    await verwijderZiekmeldingen()
    await maakZiekmelding(medewerkerTeam1, 1, true)
    await maakZiekmelding(medewerkerTeam1)
}

// Goedgekeurd verlof verwijderen
async function verwijderVerlof(email: string) {
    const id = await userId(email)

    const { error } = await admin
        .from('verlofaanvragen')
        .delete()
        .eq('user_id', id)
        .eq('status', 'goedgekeurd')

    if (error) throw error
}

// Goedgekeurd verlof aanmaken
async function maakVerlof(email: string, wachtwoord: string) {
    const gebruiker = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY!,
        { auth: { persistSession: false } }
    )

    const { error: loginError } = await gebruiker.auth.signInWithPassword({
        email,
        password: wachtwoord
    })
    if (loginError) throw loginError

    const vandaag = new Date().toLocaleDateString('sv-SE', {
        timeZone: 'Europe/Amsterdam'
    })

    const { data, error } = await gebruiker
        .from('verlofaanvragen')
        .insert({
            start_datum: vandaag,
            eind_datum: vandaag,
            reden: 'E2E testverlof'
        })
        .select('id')
        .single()

    if (error) throw error

    const { error: updateError } = await admin
        .from('verlofaanvragen')
        .update({ status: 'goedgekeurd' })
        .eq('id', data.id)

    if (updateError) throw updateError
}

// Inloggen als een account
async function inloggen(email: string, wachtwoord: string): Promise<Page> {
    const page = await browser.newPage()

    // wacht tot de pagina klaar is met laden
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' })

    const emailVeld = page.locator('#email')
    const wachtwoordVeld = page.locator('#password')

    // vul in en controleer of het is blijven staan, anders opnieuw proberen
    await vi.waitFor(async () => {
        await emailVeld.fill(email)
        await wachtwoordVeld.fill(wachtwoord)

        const emailOk = (await emailVeld.inputValue()) === email
        const wachtwoordOk = (await wachtwoordVeld.inputValue()) === wachtwoord

        if (!emailOk || !wachtwoordOk) {
            throw new Error('Velden zijn gewist, opnieuw proberen')
        }
    }, { timeout: 15_000, interval: 500 })

    await page.getByRole('button', { name: 'Inloggen' }).click()

    return page
}

// Meldingenpagina openen als manager
async function openMeldingen(): Promise<Page> {
    const page = await inloggen(manager.email, manager.wachtwoord)
    await page.goto(`${BASE_URL}/notificaties`)
    await page.getByRole('heading', { name: 'Meldingen' }).waitFor()

    return page
}

// Medewerker ziekmelden via de website
async function ziekMelden(page: Page) {
    await page.goto(`${BASE_URL}/ziekmelden`)
    await page.getByRole('button', { name: 'Ziekmelden' }).click()
    await page.getByRole('button', { name: 'Ja', exact: true }).click()
    await page.getByText('Je staat als ziek gemeld').waitFor()
}

// Browser starten en sluiten
beforeAll(async () => {
    browser = await chromium.launch({
        headless: false,
        channel: 'chrome',
        slowMo: 500
    })
})

afterAll(async () => {
    await browser.close()
})

// Testcases
describe('Meldingen', () => {

    it('Meldingen 1: manager ziet ziekmeldingen van eigen team', async () => {
        await maakZiekmeldingen()
        const page = await openMeldingen()

        expect(await page.getByText(medewerkerTeam1, { exact: true }).count()).toBe(1)
        expect(await page.getByText(medewerkerTeam2, { exact: true }).count()).toBe(0)

        await page.close()
    })

    it('Meldingen 2: er zijn geen ziekmeldingen van het team', async () => {
        await verwijderZiekmeldingen()
        const page = await openMeldingen()

        expect(await page.getByText('Geen ziekmeldingen van je team.').count()).toBe(1)

        await page.close()
    })

    it('Meldingen 3: ziekmelden op een gewone dag geeft een normale melding', async () => {
        await verwijderZiekmeldingen()
        await verwijderVerlof(medewerkerTeam1)

        const medewerkerPage = await inloggen(medewerkerTeam1, 'medewerker')
        await ziekMelden(medewerkerPage)
        await medewerkerPage.close()

        const page = await openMeldingen()

        expect(await page.getByText(medewerkerTeam1, { exact: true }).count()).toBe(1)
        expect(await page.getByText('! Ziek op verlofdag(en)').count()).toBe(0)

        await page.close()
    })

    it('Meldingen 4: ziekmelden op een verlofdag geeft een speciale melding', async () => {
        await verwijderZiekmeldingen()
        await verwijderVerlof(medewerkerTeam1)
        await maakVerlof(medewerkerTeam1, 'medewerker')

        const medewerkerPage = await inloggen(medewerkerTeam1, 'medewerker')
        await ziekMelden(medewerkerPage)
        await medewerkerPage.close()

        const page = await openMeldingen()

        expect(await page.getByText(medewerkerTeam1, { exact: true }).count()).toBe(1)
        expect(await page.getByText('! Ziek op verlofdag(en)', { exact: true }).count()).toBe(1)

        await page.close()
    })

    it('Meldingen 5: manager kan meldingen filteren op alleen vandaag', async () => {
        await maakFilterTestData()
        const page = await openMeldingen()

        expect(await page.getByText(medewerkerTeam1, { exact: true }).count()).toBe(1)

        await page.close()
    })

    it('Meldingen 6: manager kan meldingen filteren op alle dagen', async () => {
        await maakFilterTestData()
        const page = await openMeldingen()

        await page.getByRole('button', { name: 'Vandaag' }).click()

        expect(await page.getByRole('button', { name: 'Alle dagen' }).count()).toBe(1)

        const meldingen = page.locator('.grid').filter({ hasText: 'Ziek gemeld op' })
        expect(await meldingen.count()).toBe(2)

        await page.close()
    })

    it('Meldingen 7: ziekmeldingen van een ander team zijn niet zichtbaar', async () => {
        await verwijderZiekmeldingen()
        await maakZiekmelding(medewerkerTeam2)

        const page = await openMeldingen()

        expect(await page.getByText(medewerkerTeam2, { exact: true }).count()).toBe(0)
        expect(await page.getByText('Geen ziekmeldingen van je team.').count()).toBe(1)

        await page.close()
    })

})
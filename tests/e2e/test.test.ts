import 'dotenv/config'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { chromium, type Browser } from 'playwright-core'
import { createClient } from '@supabase/supabase-js'

const BASE_URL = 'http://localhost:3000'

const manager = {
    email: 'manager@manager.com',
    wachtwoord: 'manager'
}
const medewerkerTeam1 = 'medewerker@medewerker.com'
const medewerkerTeam2 = 'medewerker2@medewerker.com'

// Supabase adminclient
const SUPABASE_URL = process.env.SUPABASE_URL!
const admin = createClient(
    SUPABASE_URL,
    process.env.TEST_SECRET_KEY!,
    { auth: { persistSession: false } }
)

let browser: Browser

// Gebruikers-ID ophalen
async function userId(email: string) {
    const { data, error } = await admin.auth.admin.listUsers({
        perPage: 200
    })

    if (error) throw error

    const gebruiker = data.users.find(user => user.email === email)

    if (!gebruiker) {
        throw new Error(`Account niet gevonden: ${email}`)
    }

    return gebruiker.id
}

// Testgegevens aanmaken
async function maakZiekmeldingen() {
    const idTeam1 = await userId(medewerkerTeam1)
    const idTeam2 = await userId(medewerkerTeam2)

    // Oude testmeldingen verwijderen
    const { error: deleteError } = await admin
        .from('ziekmeldingen')
        .delete()
        .in('user_id', [idTeam1, idTeam2])

    if (deleteError) throw deleteError

    // Nieuwe ziekmeldingen aanmaken
    const { error: insertError } = await admin
        .from('ziekmeldingen')
        .insert([
            {
                user_id: idTeam1,
                ziek_vanaf: new Date().toISOString(),
                hersteld_op: null
            },
            {
                user_id: idTeam2,
                ziek_vanaf: new Date().toISOString(),
                hersteld_op: null
            }
        ])

    if (insertError) throw insertError
}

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

describe('Meldingen', () => {

    it('Meldingen 1: manager ziet ziekmeldingen van eigen team', async () => {

        // Testgegevens klaarzetten
        await maakZiekmeldingen()

        // Inloggen als manager
        const page = await browser.newPage()

        await page.goto(`${BASE_URL}/login`)

        const email = page.locator('#email')
        await email.waitFor({ state: 'visible' })
        await email.click()
        await email.fill(manager.email)

        await page.locator('#password').fill(manager.wachtwoord)

        await page.getByRole('button', { name: 'Inloggen' }).click()

        // Meldingenpagina openen
        await page.goto(`${BASE_URL}/notificaties`)

        await page.getByRole('heading', { name: 'Meldingen' }).waitFor()

        // Medewerker van team 1 moet zichtbaar zijn
        const meldingTeam1 = page.getByText(medewerkerTeam1, {
            exact: true
        })

        await meldingTeam1.waitFor()

        expect(await meldingTeam1.count()).toBe(1)

        // Medewerker van team 2 mag niet zichtbaar zijn
        const meldingTeam2 = page.getByText(medewerkerTeam2, {
            exact: true
        })

        expect(await meldingTeam2.count()).toBe(0)

        await page.close()
    })

})
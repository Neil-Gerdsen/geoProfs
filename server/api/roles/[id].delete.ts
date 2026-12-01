import { defineEventHandler, createError, getRouterParam } from 'h3'
import { serverSupabaseServiceRole } from '#supabase/server'

export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id')

    if (!id) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Role ID ontbreekt'
        })
    }

    const supabase = serverSupabaseServiceRole(event)

    try {
        const { data, error } = await supabase
            .from('roles')
            .delete()
            .eq('id', id)
            .select()

        if (error) {
            throw error
        }
        if (!data || data.length === 0) {
            throw createError({
                statusCode: 404,
                statusMessage: 'Role niet gevonden'
            })
        }
        return {
            success: true,
            message: 'Gebruiker verwijderd'
        }

    } catch (err) {
        console.error('ERROR:', err)

        throw createError({
            statusCode: 500,
            statusMessage: 'Gebruiker verwijderen mislukt'
        })
    }
})
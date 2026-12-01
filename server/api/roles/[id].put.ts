import { createError, defineEventHandler, readBody } from 'h3'
import { serverSupabaseClient } from '#supabase/server'
import { ALL_PERMISSIONS, type PermissionAction } from '~~/types/permissions'

const allowedPermissions = new Set<string>(ALL_PERMISSIONS)

function isPermissionAction(value: unknown): value is PermissionAction {
    return typeof value === 'string' && allowedPermissions.has(value)
}

export default defineEventHandler(async (event) => {

    const roleId = Number(getRouterParam(event, 'id', { decode: true }));
  if (isNaN(roleId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid role id' });
  }
    const body = await readBody<{ name?: string; permissions?: PermissionAction[] }>(event)

    if (
        typeof body?.name !== 'string' ||
        !body.name.trim() ||
        !Array.isArray(body.permissions) ||
        !body.permissions.every(isPermissionAction)
    ) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Een rolnaam en geldige rechten zijn verplicht'
        })
    }

const client = await serverSupabaseClient(event)
const { data, error } = await client
    .from('roles')
    .update({
        name: body.name.trim(),
        permissions: body.permissions
    } as never)
    .eq('id', roleId)
    .select('id, name, permissions')
    .single()

    if (error) {
        console.error('Rol aanmaken mislukt:', error)
        throw createError({ statusCode: 500, statusMessage: 'Rol aanmaken mislukt' })
    }

    return data
})

import { serverSupabaseServiceRole } from '#supabase/server';
import { defineEventHandler, createError } from 'h3';

export default defineEventHandler(async (event) => {
    const supabase = serverSupabaseServiceRole(event);

    const { data, error } = await supabase
        .from('user_link')
        .select('*');

    if (error) {
        throw createError({ statusCode: 500, statusMessage: error.message });
    }

    return data;
});
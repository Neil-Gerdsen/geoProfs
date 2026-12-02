<script setup lang="ts">
import { CalendarDate, today, getLocalTimeZone } from '@internationalized/date'

definePageMeta({ layout: 'sidebar' })

const toast = useToast()

const start = shallowRef<CalendarDate | null>(null)
const eind = shallowRef<CalendarDate | null>(null)

watch(start, (nieuw) => {
  if (nieuw && eind.value && eind.value.compare(nieuw) < 0) {
    eind.value = null
  }
})

const state = reactive({
  reden: '',
  beschrijving: ''
})

const vandaag = today(getLocalTimeZone())

const validate = (s: typeof state) =>
  valideerVerlof({ start: start.value, eind: eind.value, reden: s.reden, vandaag })

async function opslaan() {
  if (!start.value || !eind.value) return

  try {
    await $fetch('/api/verlof/aanvraag', {
      method: 'POST',
      body: {
        start_datum: start.value.toString(),
        eind_datum: eind.value.toString(),
        reden: state.reden,
        beschrijving: state.beschrijving
      }
    })
  } catch (error: any) {
    toast.add({ title: 'opslaan mislukt', description: error?.data?.statusMessage ?? 'Er ging iets mis', color: 'error' })
    return
  }

  toast.add({ title: 'Verlof aangevraagd', color: 'success' })
  start.value = null
  eind.value = null
  state.reden = ''
  state.beschrijving = ''
}
</script>

<template>
  <div class="space-y-6">
    <header>
      <h1 class="text-2xl font-bold">Verlof aanvragen</h1>
      <p class="text-xs text-neutral-500 mt-0.5">Kies de periode en geef een reden op</p>
    </header>

    <UForm :state="state" :validate="validate" class="space-y-6" @submit="opslaan">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <UFormField label="Verlof vanaf:" name="start_datum" required
          :ui="{ label: 'text-xs font-semibold text-black' }">
          <UCard class="bg-black text-white rounded-2xl border-none">
            <div class="flex justify-center">
              <UCalendar v-model="start" :min-value="vandaag" color="success" />
            </div>
          </UCard>
        </UFormField>

        <UFormField label="Verlof tot:" name="eind_datum" required :ui="{ label: 'text-xs font-semibold text-black' }">
          <UCard class="bg-black text-white rounded-2xl border-none">
            <div class="flex justify-center">
              <UCalendar v-model="eind" :min-value="start ?? vandaag" color="success" />
            </div>
          </UCard>
        </UFormField>
      </div>

      <UFormField label="Reden:" name="reden" required :ui="{ label: 'text-xs font-semibold text-black' }">
        <UInput v-model="state.reden" :maxlength="100" class="w-full" placeholder="reden voor verlof"
          :ui="{ base: 'bg-black !text-white rounded-2xl border-none placeholder:text-neutral-500' }" />
      </UFormField>

      <UFormField label="Beschrijving (optioneel):" name="beschrijving"
        :ui="{ label: 'text-xs font-semibold text-black' }">
        <UTextarea v-model="state.beschrijving" :rows="6" :maxlength="2000" class="w-full"
          placeholder="Wil je meer uitleg geven? Vul het hier aan"
          :ui="{ base: 'bg-black !text-white rounded-2xl border-none placeholder:text-neutral-500' }" />
      </UFormField>

      <div class="flex justify-end">
        <UButton type="submit" color="success" size="xl" class="rounded-2xl px-10">
          Opslaan
        </UButton>
      </div>
    </UForm>
  </div>
</template>
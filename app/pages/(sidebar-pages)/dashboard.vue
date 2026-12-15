<script setup lang="ts">
definePageMeta({ layout: 'sidebar' })

const { userName } = await useCurrentUser()

// 1. Data ophalen via de API
const { data: verlof } = await useFetch('/api/verlof/saldo')
const { data: aanvragen } = await useFetch('/api/verlof/aanvraag', { default: () => [] })
const { data: aanwezigheid } = await useFetch('/api/aanwezigheid', { default: () => ({ status: 'aanwezig', ziek: false }) })
const { data: ziekte } = await useFetch('/api/ziekmelden/dagen', { default: () => ({ dagen: 0 }) })
const ziekDagen = computed(() => ziekte.value.dagen)

// 3 eerstvolgende aanvragen die nog niet afgelopen zijn (lokale datum, YYYY-MM-DD)
const vandaag = new Date().toLocaleDateString('sv-SE')
const aankomend = computed(() =>
  [...aanvragen.value]
    .filter(a => a.eind_datum >= vandaag)
    .sort((a, b) => a.start_datum.localeCompare(b.start_datum))
    .slice(0, 3))

// Aantal aanvragen dat nog in behandeling is
const lopend = computed(() => aanvragen.value.filter(a => a.status === 'aangevraagd').length)

// 2. Gegevens verwerken
// Verlof data uit verlof_dagen
const totalBudgetDays = 32 // Standaard jaartotaal

const formatDays = (days: number | null) => days != null ? `${Number(days.toFixed(2))} dagen` : '?'
const statusTekst: Record<string, string> = {
  aanwezig: 'Aanwezig',
  vrij: 'Vrij',
  ziek: 'Ziek'
}

const remainingDays = computed(() => {
  const dagen = verlof.value?.verlof_dagen
  return dagen != null ? Number(dagen) : null
})

// Opgenomen dagen = budget - resterend
const usedDays = computed(() => {
  if (remainingDays.value != null) {
    return Math.max(0, totalBudgetDays - remainingDays.value)
  }
  return 0
})

// Kleur van de verlofbalk op basis van het resterende percentage
const remainingColor = computed(() => {
  const percentage = ((remainingDays.value ?? 0) / totalBudgetDays) * 100
  if (percentage > 66) return 'success'
  if (percentage >= 33) return 'warning'
  return 'error'
})

// Stat cards bovenin
const stats = computed(() => [
  { value: formatDays(remainingDays.value), label: 'Verlof resterend' },
  { value: formatDays(remainingDays.value != null ? usedDays.value : null), label: 'Verlof opgenomen' },
  { value: statusTekst[aanwezigheid.value.status] ?? '?', label: 'Aanwezigheid' },
  { value: String(lopend.value), label: 'Aanvragen in behandeling' }
])

const formatDatum = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

const formatMoment = (d: string) =>
  new Date(d).toLocaleString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
</script>

<template>
  <div class="space-y-6">
    <header>
      <h1 class="text-2xl font-bold">Hallo {{ userName.split(' ')[0] }}!</h1>
      <p class="text-xs text-neutral-500 mt-0.5">Hier is je actuele verlof-overzicht</p>
    </header>

    <!-- Stat Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <UCard v-for="stat in stats" :key="stat.label" class="bg-black text-white rounded-2xl border-none"
        :ui="{ body: 'p-6 sm:p-8' }">
        <p class="text-2xl font-semibold">{{ stat.value }}</p>
        <p class="text-xs text-neutral-400 mt-1">{{ stat.label }}</p>
      </UCard>
    </div>

    <!-- Bottom Panels -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Verlofsaldo Card (rekt mee tot de hoogte van de aanvragen-kolom) -->
      <section class="flex flex-col gap-3 min-w-0">
        <!-- Onzichtbare kopregel met dezelfde hoogte als 'Aankomende aanvragen', zodat de kaarten gelijk beginnen -->
        <div class="hidden lg:flex justify-between items-center invisible" aria-hidden="true">
          <h2 class="text-sm font-semibold">&nbsp;</h2>
          <UButton label="&nbsp;" variant="link" color="neutral" size="xs" tabindex="-1" />
        </div>

        <UCard class="bg-black text-white rounded-2xl border-none flex-1 flex flex-col"
          :ui="{ header: 'px-6 py-3 sm:px-6', body: 'px-6 py-4 sm:px-6 sm:py-4 flex-1 grid grid-rows-2' }">
          <template #header>
            <div class="flex justify-between items-center">
              <span class="text-sm font-semibold">Verlofsaldo overzicht</span>
              <span class="text-xs text-neutral-400">{{ formatDays(totalBudgetDays) }} budget</span>
            </div>
          </template>

          <!-- Gewoon verlof -->
          <div class="flex flex-col justify-center gap-2 pb-3">
            <div class="flex justify-between text-xs">
              <span>Gewoon verlof</span>
              <span class="text-neutral-400">
                {{ remainingDays != null ? Number(remainingDays.toFixed(2)) : '?' }} / {{ totalBudgetDays }} dagen
              </span>
            </div>
            <UProgress :model-value="remainingDays ?? 0" :max="totalBudgetDays" :color="remainingColor" size="md" />
            <p class="text-[11px] text-neutral-400">
              {{ formatDays(remainingDays) }} beschikbaar
            </p>
          </div>

          <!-- Ziekmeldingen -->
          <div class="flex flex-col justify-center gap-2 pt-3 border-t border-neutral-900">
            <div class="flex justify-between text-xs">
              <span>Ziekmeldingen</span>
              <span class="text-neutral-400">{{ formatDays(ziekDagen) }}</span>
            </div>
            <p class="text-[11px] text-neutral-400">
              Dit jaar ziekgemeld
            </p>
          </div>
        </UCard>
      </section>

      <!-- Aankomende aanvragen (zelfde layout als Mijn aanvragen) -->
      <section class="space-y-3 min-w-0">
        <div class="flex justify-between items-center">
          <h2 class="text-sm font-semibold">Aankomende aanvragen</h2>
          <UButton label="Bekijk alles" to="/mijn-aanvragen" variant="link" color="neutral" size="xs"
            class="text-neutral-500" />
        </div>

        <div class="space-y-3">

          <UCard v-for="aanvraag in aankomend" :key="aanvraag.id" class="bg-black text-white rounded-2xl border-none"
            :ui="{ body: 'px-6 py-4 sm:px-6 sm:py-4' }">
            <div class="grid grid-cols-[2fr_1.5fr_1fr_2fr] gap-4 items-center text-xs">
              <span>
                {{ formatDatum(aanvraag.start_datum) }} t/m {{ formatDatum(aanvraag.eind_datum) }}
              </span>
              <span class="truncate" :title="aanvraag.reden">{{ aanvraag.reden }}</span>
              <span>{{ aanvraag.status }}</span>
              <span>{{ formatMoment(aanvraag.aangevraagd_op) }}</span>
            </div>
          </UCard>

          <UCard v-if="!aankomend.length" class="bg-black text-white rounded-2xl border-none">
            <p class="py-6 text-center text-xs text-neutral-500">
              Geen aankomende verlofaanvragen.
            </p>
          </UCard>
        </div>
      </section>
    </div>
  </div>
</template>
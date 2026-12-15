<script setup lang="ts">
definePageMeta({ layout: 'sidebar' })

// haalt de meldinge op via de API
const { data: meldingen, error } = await useFetch('/api/meldingen', { default: () => [] })

// false toont alleen vandaag, true alle
const toonAlles = ref(false)

//zet het moment om naar een nederlandse datum
const naarDatum = (d: string | Date) =>
  new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

const vandaag = naarDatum(new Date())

const gefilterd = computed(() =>
  toonAlles.value ? meldingen.value : meldingen.value.filter(m => naarDatum(m.ziek_vanaf) === vandaag)
)

// formatteer de datum van de melding
const formatMoment = (d: string) => new Date(d).toLocaleString('nl-NL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})

</script>

<template>
  <div class="space-y-6">
    <header class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">Meldingen</h1>
        <p class="text-xs text-neutral-500 mt-0.5">Ziekmeldingen van je team</p>
      </div>

      <!-- Wisselt tussen vandaag en alle dagen -->
      <UButton :label="toonAlles ? 'Alle dagen' : 'Vandaag'" icon="i-lucide-arrow-left-right" trailing color="neutral"
        size="lg" class="bg-black text-white hover:bg-neutral-800 rounded-2xl px-6 py-3 text-xs"
        @click="toonAlles = !toonAlles" />
    </header>

    <!-- Foutmelding, bijvoorbeeld als je geen manager bent -->
    <p v-if="error" class="text-sm text-red-500">
      {{ error.data?.statusMessage ?? 'Meldingen ophalen mislukt' }}
    </p>

    <div v-else class="space-y-3">
      <!-- Eén kaart per ziekmelding -->
      <UCard v-for="melding in gefilterd" :key="melding.id" class="bg-black text-white rounded-2xl border-none"
        :ui="{ body: 'px-6 py-4 sm:px-6 sm:py-4' }">
        <div class="grid grid-cols-[2fr_2fr_2fr_1fr] gap-4 items-center text-xs">
          <span class="font-semibold">{{ melding.naam }}</span>
          <span>Ziek gemeld op {{ formatMoment(melding.ziek_vanaf) }}</span>

          <!-- Betergemeld op, of "Nog ziek" zolang er geen herstel is -->
          <span v-if="melding.hersteld_op">Beter gemeld op {{ formatMoment(melding.hersteld_op) }}</span>
          <span v-else class="text-neutral-400">Nog ziek</span>

          <!-- Speciale melding: alleen als de medewerker die dag verlof had -->
          <span class="text-right">
            <UBadge v-if="melding.op_verlof" color="warning" variant="subtle" icon="i-lucide-triangle-alert">
              ! Ziek op verlofdag(en)
            </UBadge>
          </span>
        </div>
      </UCard>

      <!-- Lege lijst -->
      <UCard v-if="!gefilterd.length" class="bg-black text-white rounded-2xl border-none">
        <p class="py-6 text-center text-xs text-neutral-500">
          Geen ziekmeldingen van je team.
        </p>
      </UCard>
    </div>
  </div>
</template>
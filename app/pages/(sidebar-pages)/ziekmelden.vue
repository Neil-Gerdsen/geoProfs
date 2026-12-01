<script setup lang="ts">
definePageMeta({ layout: 'sidebar' })

const toast = useToast()

const { data: status, refresh } = await useFetch('/api/ziekmelden', {
  default: () => ({ ziek: false, sinds: null as string | null })
})

const open = ref(false)
const bezig = ref(false)

async function bevestig() {
  const wasZiek = status.value.ziek
  bezig.value = true

  try {
    await $fetch('/api/ziekmelden', { method: wasZiek ? 'PATCH' : 'POST' })
  } catch (error: any) {
    toast.add({
      title: wasZiek ? 'Betermelden mislukt' : 'Ziekmelden mislukt',
      description: error?.data?.statusMessage ?? 'Er ging iets mis',
      color: 'error'
    })
    bezig.value = false
    return
  }

  bezig.value = false
  open.value = false
  toast.add({ title: wasZiek ? 'Je bent beter gemeld' : 'Je bent ziek gemeld', color: 'success' })
  await refresh()
}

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
      <h1 class="text-2xl font-bold">Ziekmelden</h1>
      <p class="text-xs text-neutral-500 mt-0.5">Meld jezelf ziek of beter</p>
    </header>

    <UCard class="bg-black text-white rounded-2xl border-none">
      <div class="flex items-center justify-between gap-4">
        <div>
          <p class="text-sm font-semibold">
            {{ status.ziek ? 'Je staat als ziek gemeld' : 'Je staat als aanwezig' }}
          </p>
          <p v-if="status.ziek && status.sinds" class="text-xs text-neutral-400 mt-1">
            Sinds {{ formatMoment(status.sinds) }}
          </p>
        </div>

        <UButton :label="status.ziek ? 'Betermelden' : 'Ziekmelden'" :color="status.ziek ? 'success' : 'error'"
          size="lg" class="rounded-2xl px-8" @click="open = true" />
      </div>
    </UCard>

    <UModal v-model:open="open" :title="status.ziek ? 'Betermelden' : 'Ziekmelden'"
      :description="status.ziek ? 'Weet je zeker dat je jezelf beter wilt melden?' : 'Weet je zeker dat je jezelf ziek wilt melden?'">
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton label="Nee" color="neutral" variant="outline" @click="open = false" />
          <UButton label="Ja" :color="status.ziek ? 'success' : 'error'" :loading="bezig" @click="bevestig" />
        </div>
      </template>
    </UModal>
  </div>
</template>
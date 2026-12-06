<script setup lang="ts">
import { THREAT_FAQ } from '../utils/faq'

const { t } = useI18n()
</script>

<template>
  <section class="mb-10 flex max-w-3xl flex-col gap-3" aria-labelledby="threat-faq">
    <h2 id="threat-faq" class="text-headline-small text-on-surface">
      {{ t('threats.faq.title') }}
    </h2>
    <details
      v-for="(item, index) in THREAT_FAQ"
      :id="`threat-faq-${index + 1}`"
      :key="item.questionKey"
      class="rounded-medium bg-surface-container-low px-4 py-3"
    >
      <summary class="cursor-pointer text-title-medium text-on-surface">
        {{ t(item.questionKey) }}
      </summary>
      <p class="mt-2 text-body-large text-on-surface-variant">
        {{ t(item.answerKey) }}
      </p>
    </details>
  </section>
</template>

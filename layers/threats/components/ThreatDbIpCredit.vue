<script setup lang="ts">
// Credit required by DB-IP Lite (CC BY 4.0) for the country and AS data shown.
const { t } = useI18n()
</script>

<template>
  <p class="text-body-small text-on-surface-variant">
    {{ t('threats.credit.lead') }}
    <a
      href="https://db-ip.com/"
      target="_blank"
      rel="noopener noreferrer"
      class="text-primary underline underline-offset-2"
    >{{ t('threats.credit.provider') }}</a>.
    {{ t('threats.credit.license') }}
  </p>
</template>

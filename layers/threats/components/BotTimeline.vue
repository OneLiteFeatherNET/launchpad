<script setup lang="ts">
import type { BotSession, BotStage, ClientUuidKind, EventKind } from '../types'
import { kindLabel, shortenUuid } from '../utils/clientIdentity'
import BotText from './BotText.vue'

/**
 * The sessions of one bot, newest first. Each session lists its events in the
 * order they happened. Command, text and payload kind are bot text; the version
 * text comes labelled from the page. The session header shows the username the
 * session logged in with and its client UUID, shortened, with the kind label.
 */
defineProps<{
  /** `version` is the protocol version as text: a label from the page, or the raw bot text. */
  sessions: Array<BotSession & { version: string | null }>
  locale: string
  stageLabels: Record<BotStage, string>
  eventLabels: Record<EventKind, string>
  labels: {
    command: string
    text: string
    payloadKind: string
    version: string
    noSessions: string
    noEvents: string
    startedAt: string
    none: string
    username: string
    emptyName: string
    clientUuid: string
    kinds: Record<ClientUuidKind, string>
  }
}>()

const timeOptions = {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
} as const

const when = (value: string, locale: string) => formatInstant(value, locale, timeOptions)
</script>

<template>
  <p v-if="sessions.length === 0" class="text-body-medium text-on-surface-variant">
    {{ labels.noSessions }}
  </p>
  <ol v-else class="flex flex-col gap-4">
    <li
      v-for="session in sessions"
      :key="session.sessionId"
      class="flex flex-col gap-2 rounded-large bg-surface-container-low p-4"
    >
      <p class="flex flex-wrap gap-x-3 text-label-large text-on-surface-variant">
        <time :datetime="session.startedAt">
          {{ labels.startedAt }} {{ when(session.startedAt, locale) }}
        </time>
        <span>{{ session.stage ? stageLabels[session.stage] : labels.none }}</span>
        <span v-if="session.version !== null">
          {{ labels.version }}: <BotText :text="session.version" />
        </span>
      </p>
      <p
        v-if="session.username !== null || session.clientUuid !== null"
        class="flex flex-wrap items-baseline gap-x-3 text-body-medium"
      >
        <span v-if="session.username !== null" class="min-w-0">
          {{ labels.username }}:
          <BotText :text="session.username" :empty-label="labels.emptyName" />
        </span>
        <span v-if="session.clientUuid !== null" class="flex flex-wrap items-baseline gap-x-2">
          <span class="text-on-surface-variant">{{ labels.clientUuid }}:</span>
          <span class="font-mono text-on-surface">{{ shortenUuid(session.clientUuid) }}</span>
          <span
            v-if="kindLabel(session.clientUuidKind, labels.kinds) !== null"
            class="text-on-surface-variant"
          >({{ kindLabel(session.clientUuidKind, labels.kinds) }})</span>
        </span>
      </p>
      <p
        v-if="session.events.length === 0"
        class="text-body-medium text-on-surface-variant"
      >
        {{ labels.noEvents }}
      </p>
      <ol v-else class="flex flex-col gap-2 border-l border-outline-variant pl-4">
        <li
          v-for="(event, index) in session.events"
          :key="index"
          class="flex min-w-0 flex-col gap-1 text-body-medium"
        >
          <p class="flex flex-wrap items-baseline gap-x-3">
            <time
              :datetime="event.t"
              class="tabular-nums text-label-large text-on-surface-variant"
            >{{ when(event.t, locale) }}</time>
            <span class="font-medium text-on-surface">{{ eventLabels[event.event] }}</span>
          </p>
          <p v-if="event.command !== null" class="min-w-0 text-on-surface-variant">
            {{ labels.command }}: <BotText :text="event.command" />
          </p>
          <p v-if="event.text !== null" class="min-w-0 text-on-surface">
            {{ labels.text }}: <BotText :text="event.text" />
          </p>
          <p v-if="event.payloadKind !== null" class="min-w-0 text-on-surface-variant">
            {{ labels.payloadKind }}: <BotText :text="event.payloadKind" />
          </p>
        </li>
      </ol>
    </li>
  </ol>
</template>

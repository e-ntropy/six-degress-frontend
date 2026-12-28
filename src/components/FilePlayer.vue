<template>
  <dialog ref="modal" aria-labelledby="player-heading" @cancel.prevent="emit('close')">
    <header>
      <h2 id="player-heading">{{ item.fileName }}</h2>
      <button type="button" aria-label="关闭播放器" @click="emit('close')">×</button>
    </header>
    <div class="screen">
      <video ref="video" v-show="!error" controls playsinline preload="metadata"
        controlslist="nodownload" @error="onError" @loadedmetadata="restore" />
      <p v-if="error" role="alert">
        {{ error }}
        <button class="primary" @click="retry">重新播放</button>
      </p>
      <span v-else-if="busy" role="status">正在加载视频…</span>
    </div>
  </dialog>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { playTicket } from '@/api/fileMedia'
import { fileError } from '@/utils/files'
import { refreshDelay } from '@/utils/media'

const props = defineProps({ item: { type: Object, required: true } })
const emit = defineEmits(['close'])
const modal = ref(null)
const video = ref(null)
const busy = ref(false)
const error = ref('')
const controller = new AbortController()
let timer
let recovered = false
let position = 0
let resume = true
let rate = 1

async function load(reset = false) {
  if (busy.value || controller.signal.aborted) return
  clearTimeout(timer)
  busy.value = true
  error.value = ''
  try {
    const { url, expiresAt } = await playTicket(props.item.fileId, controller.signal)
    if (controller.signal.aborted) return
    const player = video.value
    if (!reset && player.currentSrc && !player.error) {
      position = player.currentTime
      resume = !player.paused
      rate = player.playbackRate
    }
    player.src = url
    const delay = refreshDelay(expiresAt)
    if (delay !== null) timer = setTimeout(load, delay)
  } catch (e) {
    if (!controller.signal.aborted) {
      video.value.pause()
      error.value = fileError(e)
    }
  } finally {
    busy.value = false
  }
}

function restore() {
  const player = video.value
  player.playbackRate = rate
  if (position > 0) player.currentTime = position
  if (resume) player.play().catch(() => {}) // Native controls remain available if autoplay is blocked.
}

function onError() {
  clearTimeout(timer)
  if (controller.signal.aborted) return
  // The media element hides HTTP status. Request a fresh ticket once to surface a revoked grant.
  if (!recovered) {
    recovered = true
    position = video.value.currentTime
    resume = true
    load()
  } else {
    error.value = '视频加载失败，请检查网络或确认浏览器支持该视频编码。'
  }
}

function retry() {
  recovered = false
  position = 0
  resume = true
  load(true)
}

onMounted(() => {
  modal.value.showModal()
  load()
})

onBeforeUnmount(() => {
  controller.abort()
  clearTimeout(timer)
  video.value.pause()
  video.value.removeAttribute('src')
  video.value.load()
  modal.value.close()
})
</script>

<style scoped>
dialog { width: min(860px, 94vw); padding: 0; border: 0; border-radius: 16px; color: #17294c; }
dialog::backdrop { background: #0a1730aa; }
header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 18px; }
h2 { margin: 0; font-size: 17px; overflow-wrap: anywhere; }
header button { background: transparent; border: 0; color: #526486; font-size: 26px; }
.screen { display: grid; place-items: center; background: #091021; color: white; min-height: 150px; }
video { display: block; width: 100%; aspect-ratio: 16/9; max-height: 72vh; background: black; }
span { position: absolute; }
p { padding: 16px; text-align: center; }
p button { display: block; margin: 16px auto 0; }
</style>

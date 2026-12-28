<template>
  <dialog ref="dialog" aria-labelledby="dialog-title" @cancel.prevent="cancel">
    <form @submit.prevent="emit('submit', $event)">
      <h2 id="dialog-title">{{ title }}</h2>
      <slot />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <footer>
        <button type="button" class="secondary" :disabled="busy" @click="cancel">取消</button>
        <button type="submit" class="primary" :disabled="busy">{{ busy ? '提交中…' : action }}</button>
      </footer>
    </form>
  </dialog>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ title: String, action: String, error: String, busy: Boolean })
const emit = defineEmits(['cancel', 'submit'])
const dialog = ref(null)
function cancel() {
  if (!props.busy) emit('cancel')
}
onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>

<style scoped>
dialog {
  color: inherit;
  width: min(420px, 92vw);
  max-height: 90dvh;
  border: 0;
  padding: 28px;
  border-radius: 20px;
  box-shadow: 0 20px 64px #12245b30;
}
dialog::backdrop { background: #101d3a65; }
h2 { margin: 0 0 22px; font-size: 21px; }
footer { display: flex; justify-content: flex-end; gap: 12px; margin-top: 26px; }
</style>

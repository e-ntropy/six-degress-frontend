<template>
  <dialog ref="modal" aria-labelledby="file-heading" @cancel.prevent="close">
    <form @submit.prevent="submit">
      <header>
        <h2 id="file-heading">{{ title }}</h2>
        <button type="button" class="close" aria-label="关闭" :disabled="busy" @click="close">×</button>
      </header>
      <p v-if="deleting" class="confirm">确定删除「{{ item.fileName }}」吗？此操作无法撤销。</p>
      <template v-else>
        <label v-if="uploading" class="drop" @dragover.prevent @drop.prevent="choose($event.dataTransfer.files)">
          <input type="file" name="file" :disabled="busy" @change="choose($event.target.files)" />
          <strong>{{ file ? file.name : '点击选择或拖入文件' }}</strong>
          <small>{{ file ? fileSize(file.size) + ' · 点击重新选择' : '单个文件，最大 200 MB' }}</small>
        </label>
        <span v-if="errors.file" class="field-error">{{ errors.file }}</span>
        <label>文件名
          <input v-model="fields.fileName" name="fileName" maxlength="255" required :disabled="busy" />
          <span v-if="errors.fileName" class="field-error">{{ errors.fileName }}</span>
        </label>
        <label>描述
          <textarea v-model="fields.description" name="description" placeholder="可选，最多 512 个字符"
            maxlength="512" rows="3" :disabled="busy" />
          <span v-if="errors.description" class="field-error">{{ errors.description }}</span>
        </label>
        <div class="pair">
          <label>可见范围
            <select v-model="fields.permission" name="permission" :disabled="busy">
              <option v-for="(label, value) in permissions" :key="label" :value="value">{{ label }}</option>
            </select>
            <span v-if="errors.permission" class="field-error">{{ errors.permission }}</span>
          </label>
          <label>价格
            <input v-model.trim="fields.filePrice" inputmode="decimal" name="filePrice" required :disabled="busy" />
            <span v-if="errors.filePrice" class="field-error">{{ errors.filePrice }}</span>
          </label>
        </div>
        <div v-if="busy && uploading" role="status">
          <progress :value="progress" max="100" />
          {{ progress === 100 ? '传输完成，正在校验…' : '正在传输 ' + progress + '%' }}
        </div>
      </template>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <footer>
        <button type="button" class="secondary" :disabled="busy" @click="close">取消</button>
        <button class="primary" :class="{ danger: deleting }" :disabled="busy" type="submit">
          {{ busy ? '处理中…' : deleting ? '确认删除' : uploading ? '开始上传' : '保存' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>

<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { deleteFile, editFileInfo, uploadFile } from '@/api/files'
import { useAuthStore } from '@/stores/auth'
import { toFieldErrors, focusFirstError } from '@/utils/errors'
import { permissions, fileSize, fileError, validateUpload, metadataErrors } from '@/utils/files'

const props = defineProps({ mode: { type: String, required: true }, item: Object })
const emit = defineEmits(['close', 'done'])
const auth = useAuthStore()
const modal = ref(null)
const uploading = props.mode === 'upload'
const deleting = props.mode === 'delete'
const title = uploading ? '上传文件' : deleting ? '删除文件' : '编辑文件信息'
const fields = reactive({
  fileName: props.item?.fileName || '',
  description: props.item?.description ?? '',
  permission: props.item?.permission ?? 2,
  filePrice: String(props.item?.filePrice ?? '0.00')
})
const file = ref(null)
const busy = ref(false)
const progress = ref(0)
const errors = ref({})
const error = ref('')

onMounted(() => modal.value.showModal())
onBeforeUnmount(() => modal.value.close())
function close() {
  if (!busy.value) emit('close')
}

function choose(files) {
  if (busy.value || !files.length) return
  error.value = ''
  file.value = files.length === 1 ? files[0] : null
  errors.value = { file: file.value ? validateUpload(file.value) : '请一次只选择一个文件' }
  fields.fileName = file.value?.name || ''
}

async function submit({ currentTarget }) {
  if (busy.value) return
  error.value = ''
  errors.value = deleting ? {} : metadataErrors(fields)
  if (uploading && validateUpload(file.value)) errors.value.file = validateUpload(file.value)
  if (Object.keys(errors.value).length) return focusFirstError(currentTarget, errors.value)
  busy.value = true
  progress.value = 0
  const data = { ...fields, fileName: fields.fileName.trim() }
  try {
    if (uploading) {
      await uploadFile(file.value, auth.user.id, data, event => {
        if (event.total) progress.value = Math.floor(event.loaded / event.total * 100)
      })
    } else if (deleting) {
      await deleteFile(props.item.fileId)
    } else {
      await editFileInfo(props.item.fileId, data)
    }
    emit('done', props.mode)
  } catch (e) {
    errors.value = toFieldErrors(e.data)
    error.value = fileError(e)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
dialog { color: inherit; width: min(480px, 94vw); max-height: 92dvh; padding: 26px; border: 0; border-radius: 18px; }
dialog::backdrop { background: #101d3a65; }
header, footer { display: flex; align-items: center; gap: 12px; }
header { justify-content: space-between; }
footer { justify-content: flex-end; margin-top: 24px; }
h2 { margin: 0; font-size: 21px; }
.close { color: #667085; font-size: 24px; border: 0; background: transparent; }
.drop { position: relative; text-align: center; border: 1px dashed #96abdf; border-radius: 12px; background: #f6f8ff; padding: 22px 12px; color: #315acb; overflow-wrap: anywhere; }
.drop input { position: absolute; inset: 0; margin: 0; height: 100%; opacity: 0; cursor: pointer; }
.drop:focus-within { outline: 2px solid #7398fe; }
small { display: block; font-weight: 400; color: #61708b; margin-top: 6px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.pair label { min-width: 0; }
progress { width: 100%; margin: 16px 0 6px; }
.confirm { line-height: 1.7; overflow-wrap: anywhere; }
.danger, .danger:hover { background: #bd3131; }
</style>

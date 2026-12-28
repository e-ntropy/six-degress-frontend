<template>
  <main class="files-page">
    <header>
      <RouterLink to="/profile">‹ 个人中心</RouterLink>
      <span>Six Degrees</span>
    </header>

    <section class="library" aria-labelledby="files-heading">
      <div class="heading">
        <h1 id="files-heading">文件中心</h1>
        <button class="primary" @click="open('upload')">上传文件</button>
      </div>
      <nav aria-label="文件范围">
        <button v-for="opt in scopes" :key="opt.name" :aria-pressed="mine === opt.mine"
          @click="switchScope(opt.mine)">{{ opt.name }}</button>
      </nav>
      <form @submit.prevent="search">
        <div class="bar">
          <input v-model.trim="query.keyword" aria-label="搜索关键词" type="search"
            placeholder="搜索文件名或描述" maxlength="100" />
          <button type="button" class="secondary" :aria-expanded="expanded" @click="expanded = !expanded">
            筛选{{ activeFilters ? ' · ' + activeFilters : '' }}
          </button>
          <button class="primary" type="submit">搜索</button>
        </div>
        <div v-if="expanded" class="filters">
          <label>可见范围
            <select v-model="query.permission" name="permission">
              <option value="">全部</option>
              <option v-for="(label, i) in permissions" :key="label" :value="i">{{ label }}</option>
            </select>
          </label>
          <label v-if="mine">上传状态
            <select v-model="query.fileStatus" name="fileStatus">
              <option value="">全部</option>
              <option v-for="(label, i) in statuses" :key="label" :value="i">{{ label }}</option>
            </select>
          </label>
          <label v-else>所有者 ID
            <input v-model.trim="query.ownerId" name="ownerId" inputmode="numeric" placeholder="全部" />
          </label>
          <label>最低价格<input v-model.trim="query.minPrice" name="minPrice" inputmode="decimal" placeholder="不限" /></label>
          <label>最高价格<input v-model.trim="query.maxPrice" name="maxPrice" inputmode="decimal" placeholder="不限" /></label>
          <button type="button" class="text-button" @click="reset">重置</button>
        </div>
      </form>
      <p v-if="notice" role="status" class="notice">{{ notice }}</p>
      <p v-if="error" role="alert" class="error">
        {{ error }}
        <button v-if="failed" class="text-button" @click="load()">重试</button>
      </p>
      <p v-if="loading" role="status" class="empty">正在加载文件…</p>
      <div v-else-if="!failed && !rows.length" class="empty">
        <strong>{{ filtered ? '没有匹配的文件' : mine ? '还没有上传文件' : '暂无可见文件' }}</strong>
        <button v-if="filtered" class="text-button" @click="reset">清空搜索条件</button>
        <p v-else>{{ mine ? '点击「上传文件」添加第一个文件。' : '公开文件和你有权查看的已完成文件会显示在这里。' }}</p>
      </div>
      <ul v-else-if="!failed" aria-label="文件列表">
        <li v-for="row in rows" :key="row.fileId">
          <svg viewBox="0 0 40 44" aria-hidden="true">
            <path d="M7 2h16l11 11v26a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill="#e8efff"/>
            <path d="M23 2v9a2 2 0 0 0 2 2h9M11 23h15M11 29h10" fill="none" stroke="#5475cf" stroke-width="2"/>
          </svg>
          <div class="details">
            <h2>{{ row.fileName }}</h2>
            <p v-if="row.description" class="description">{{ row.description }}</p>
            <div class="meta">
              <span>{{ fileSize(row.fileSize) }}</span>
              <span>{{ row.ownerId === auth.user.id ? '我' : '用户 ' + row.ownerId }}</span>
              <time :datetime="row.createTime">{{ new Date(row.createTime).toLocaleString('zh-CN', { hour12: false }) }}</time>
            </div>
          </div>
          <div class="attrs">
            <span>{{ permissions[row.permission] }}</span>
            <strong>{{ priceLabel(row.filePrice) }}</strong>
          </div>
          <span class="state" :class="'state-' + row.fileStatus">{{ statuses[row.fileStatus] }}</span>
          <div class="row-actions">
            <template v-if="row.fileStatus === 1">
              <button v-if="row.playable" class="text-button" @click="open('play', row)">播放</button>
              <button class="text-button" :disabled="downloading.has(row.fileId)" @click="download(row)">
                {{ downloading.has(row.fileId) ? '准备中' : '下载' }}
              </button>
            </template>
            <template v-if="row.ownerId === auth.user.id">
              <button class="text-button" :disabled="row.fileStatus !== 1" @click="open('edit', row)">编辑</button>
              <button class="text-button delete" @click="open('delete', row)">删除</button>
            </template>
          </div>
          <p v-if="downloadError?.id === row.fileId" role="alert" class="error download-error">
            {{ downloadError.message }}
          </p>
        </li>
      </ul>
      <footer>
        <button class="text-button" :disabled="loading" @click="load()">刷新</button>
        <button class="secondary" :disabled="loading || page === 1" @click="load(page - 1)">上一页</button>
        <span>第 {{ page }} 页</span>
        <button class="secondary" :disabled="loading || !next || failed" @click="load(page + 1)">下一页</button>
      </footer>
    </section>
    <FilePlayer v-if="dialog?.mode === 'play'" :item="dialog.item" @close="dialog = null" />
    <FileDialog v-else-if="dialog" :mode="dialog.mode" :item="dialog.item" @close="dialog = null" @done="done" />
  </main>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { searchFiles } from '@/api/files'
import { downloadFile } from '@/api/fileMedia'
import FilePlayer from '@/components/FilePlayer.vue'
import FileDialog from '@/components/FileDialog.vue'
import { permissions, statuses, fileSize, fileError, validPrice, priceLabel, priceCents } from '@/utils/files'

const scopes = [{ name: '可见文件', mine: false }, { name: '我的文件', mine: true }]
const auth = useAuthStore()
const mine = ref(false)
const expanded = ref(false)
const dialog = ref(null)
const loading = ref(false)
const failed = ref(false)
const notice = ref('')
const error = ref('')
const rows = ref([])
const page = ref(1)
const next = ref(false)
const pageSize = 10
const blank = () => ({ keyword: '', permission: '', ownerId: '', fileStatus: '', minPrice: '', maxPrice: '' })
const query = ref(blank())
const applied = ref({})
const activeFilters = computed(() => Object.keys(applied.value).filter(key => key !== 'keyword').length)
const filtered = computed(() => !!applied.value.keyword || activeFilters.value > 0)
let polling
let request

const downloadError = ref(null)
const downloading = ref(new Set())
const downloads = new AbortController()

async function download(row) {
  if (downloading.value.has(row.fileId)) return
  notice.value = ''
  error.value = ''
  downloadError.value = null
  downloading.value.add(row.fileId)
  try {
    await downloadFile(row.fileId, downloads.signal)
  } catch (e) {
    if (!downloads.signal.aborted) downloadError.value = { id: row.fileId, message: fileError(e) }
  } finally {
    downloading.value.delete(row.fileId)
  }
}

function open(mode, item) {
  error.value = ''
  notice.value = ''
  downloadError.value = null
  dialog.value = { mode, item }
}

function done(mode) {
  dialog.value = null
  if (mode === 'upload') {
    mine.value = true
    reset()
    notice.value = '已收到文件，请在列表中查看上传状态。'
  } else {
    notice.value = mode === 'edit' ? '文件信息已保存' : '文件已删除'
    load()
  }
}

function switchScope(value) {
  if (mine.value === value) return
  mine.value = value
  reset()
}

function reset() {
  query.value = blank()
  search()
}

function search() {
  notice.value = ''
  const filters = Object.fromEntries(Object.entries(query.value).filter(([, v]) => v !== ''))
  const { ownerId, minPrice, maxPrice } = filters
  if (ownerId && (!/^[1-9]\d*$/.test(ownerId) || !Number.isSafeInteger(Number(ownerId)))) {
    error.value = '所有者 ID 必须为正整数'
    return
  }
  if ([minPrice, maxPrice].some(v => v !== undefined && !validPrice(v))) {
    error.value = '价格必须为非负数，最多 16 位整数和 2 位小数'
    return
  }
  if (minPrice && maxPrice && priceCents(minPrice) > priceCents(maxPrice)) {
    error.value = '最高价格不能低于最低价格'
    return
  }
  applied.value = filters
  load(1)
}

async function load(target = page.value, silent = false) {
  clearTimeout(polling)
  request?.abort()
  const controller = new AbortController()
  request = controller
  if (!silent) {
    loading.value = true
    downloadError.value = null
  }
  error.value = ''
  failed.value = false
  try {
    const filters = { ...applied.value, pageNum: target, pageSize }
    if (mine.value) filters.ownerId = auth.user.id
    const { data } = await searchFiles(filters, controller.signal)
    if (controller.signal.aborted) return
    if (target > 1 && !data.length) {
      if (target > page.value) {
        next.value = false
        notice.value = '已经是最后一页'
        return
      }
      return load(target - 1)
    }
    page.value = target
    rows.value = data
    next.value = data.length === pageSize
    if (data.some(row => row.fileStatus === 0)) {
      polling = setTimeout(() => load(page.value, true), 2000)
    }
  } catch (e) {
    if (controller.signal.aborted) return
    error.value = fileError(e)
    failed.value = true
    page.value = target
  } finally {
    if (controller === request) loading.value = false
  }
}

onMounted(() => load())
onBeforeUnmount(() => {
  downloads.abort()
  clearTimeout(polling)
  request?.abort()
})
</script>

<style scoped>
.files-page { width: min(1024px, 94%); margin: 0 auto; padding: 36px 0; }
header, .heading, nav, .bar, .meta, .row-actions, footer { display: flex; align-items: center; gap: 12px; }
header, .heading { justify-content: space-between; }
header { margin: 0 4px 20px; font-weight: 600; }
header span { color: #526486; }
header a { color: #3156bd; text-decoration: none; }
.library { padding: 30px; border-radius: 20px; background: #fff; box-shadow: 0 14px 48px #1f396812; }
h1 { margin: 0; font-size: 25px; }
nav { border-bottom: 1px solid #e6ebf4; gap: 26px; margin: 10px 0 20px; }
nav button { background: none; padding: 14px 0; border: 0; border-bottom: 3px solid transparent; color: #60708c; font-weight: 600; }
nav [aria-pressed=true] { color: #3156bd; border-color: #365fdc; }
.bar { margin-bottom: 18px; }
.bar input { flex: 1; }
input, select { background: #fff; width: 100%; min-width: 0; height: 40px; border: 1px solid #d2d9e9; border-radius: 9px; font: inherit; padding-inline: 10px; color: #25365b; }
.filters { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)) auto; align-items: end; gap: 12px; margin-bottom: 20px; }
label, .meta, .attrs, footer { font-size: 14px; color: #596983; }
label input, label select { margin-top: 6px; }
.empty { text-align: center; padding: 70px 10px; color: #667085; }
.empty strong { display: block; color: #334460; margin-bottom: 10px; }
ul { padding: 0; margin: 0; list-style: none; }
li { display: grid; grid-template-columns: 40px minmax(0,1fr) 108px 76px 196px; align-items: center; gap: 20px; padding: 20px 0; border-top: 1px solid #e9edf5; }
.details { overflow-wrap: anywhere; }
h2 { font-size: 17px; margin: 0; }
.description { white-space: pre-wrap; margin: 6px 0 0; color: #475670; font-size: 14px; }
.meta { margin-top: 7px; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; }
.attrs { overflow-wrap: anywhere; }
.attrs strong { display: block; font-weight: 500; margin-top: 4px; color: #233656; }
.state { justify-self: start; border-radius: 8px; padding: 5px 9px; font-size: 13px; }
.state-0 { background: #eff3ff; color: #294caa; }
.state-1 { background: #e9f8f3; color: #176750; }
.state-2 { background: #fff1ef; color: #b52626; }
.row-actions { justify-content: flex-end; flex-wrap: wrap; gap: 8px 14px; }
.download-error { grid-column: 1 / -1; margin: 0; text-align: right; }
.delete { color: #b72c2c; }
footer { border-top: 1px solid #e9edf5; padding-top: 18px; justify-content: flex-end; }
footer .text-button { margin-right: auto; }
@media (max-width: 860px) {
  .files-page { padding-top: 20px; }
  .library { padding: 18px 14px; }
  .filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  li { grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; }
  li svg { display: none; }
  .details { grid-column: 1 / -1; }
  .attrs { grid-column: 1 / 3; }
  .attrs strong { display: inline; margin-left: 10px; }
  .row-actions { grid-column: 1 / -1; justify-content: flex-start; }
  .download-error { text-align: left; }
  .bar, footer { gap: 6px; }
  .bar button, footer button { padding-inline: 8px; font-size: 14px; }
}
</style>

<template>
  <main class="profile-page">
    <header>
      <h1>个人中心</h1>
      <RouterLink class="files-link" to="/files">文件中心</RouterLink>
      <button class="text-button" :disabled="uploading" @click="logout">退出登录</button>
    </header>

    <section v-if="loading" class="state" role="status">正在加载个人资料…</section>
    <section v-else-if="loadError" class="state">
      <p class="error" role="alert">{{ loadError }}</p>
      <button class="secondary" @click="load">重试</button>
    </section>
    <section v-else-if="profile" class="card">
      <div class="cover" aria-hidden="true">
        <svg viewBox="0 0 760 130" preserveAspectRatio="none">
          <path v-for="n in 26" :key="n"
            :d="'M-5 ' + (160 - 3*n) + ' C225 ' + (-50 + 6*n) + ' 430 ' + (280 - 4*n) + ' 770 ' + (-110 + 8*n)" />
        </svg>
        <strong>Six Degrees</strong>
      </div>
      <div class="content">
        <div class="actions">
          <button class="avatar" aria-label="选择新头像" :disabled="uploading" @click="picker.click()">
            <img v-if="avatar && !imageFailed" :src="avatar" alt="个人头像" @error="imageFailed = true" />
            <span v-else>{{ initial }}</span>
          </button>
          <input ref="picker" hidden type="file" :accept="IMAGE_TYPES.join(',')" @change="chooseImage" />
          <button class="text-button" :disabled="uploading" @click="picker.click()">
            {{ uploading ? '上传中…' : '更换头像' }}
          </button>
          <button class="primary" :disabled="uploading" @click="openDialog('edit')">编辑资料</button>
        </div>
        <div class="identity">
          <h2>{{ profile.userName }}</h2>
          <span>{{ gender }}</span>
        </div>
        <p class="signature">{{ profile.userSignature || '暂未设置个性签名' }}</p>
        <p v-if="notice" class="notice" role="status">{{ notice }}</p>
        <div v-if="uploadError" class="error" role="alert">
          {{ uploadError }}
          <button v-if="pendingFile" class="text-button" :disabled="uploading" @click="upload">重试上传</button>
        </div>
        <dl>
          <div><dt>登录账号</dt><dd>{{ auth.user.userId }}</dd></div>
          <div><dt>资产</dt><dd>{{ Number(profile.money).toFixed(2) }}</dd></div>
          <div><dt>资料 ID</dt><dd>{{ profile.id }}</dd></div>
          <div><dt>关联用户 ID</dt><dd>{{ profile.userId }}</dd></div>
          <div><dt>创建时间</dt><dd>{{ localTime(profile.createTime) }}</dd></div>
          <div><dt>更新时间</dt><dd>{{ localTime(profile.updateTime) }}</dd></div>
        </dl>
        <footer>
          <strong>账号安全</strong>
          <button class="secondary" :disabled="uploading" @click="openDialog('password')">修改密码</button>
        </footer>
      </div>
      <EditUserInfoDialog v-if="dialog === 'edit'" @cancel="dialog = ''" @saved="saved" />
      <ChangePasswordDialog v-if="dialog === 'password'" @cancel="dialog = ''" />
    </section>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import EditUserInfoDialog from '@/components/EditUserInfoDialog.vue'
import ChangePasswordDialog from '@/components/ChangePasswordDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { USER_GENDER_OPTIONS } from '@/types/userInfo'
import { IMAGE_TYPES, resolveFileUrl, validateImage } from '@/utils/file'
import { resolveErrorMessage } from '@/utils/errors'

const auth = useAuthStore()
const { profile } = storeToRefs(auth)
const router = useRouter()
const loading = ref(true)
const loadError = ref('')
const dialog = ref('')
const notice = ref('')
const picker = ref(null)
const uploading = ref(false)
const uploadError = ref('')
const pendingFile = ref(null)
const imageFailed = ref(false)
const avatar = computed(() => resolveFileUrl(profile.value.userProfile))
const initial = computed(() => Array.from(profile.value.userName || auth.user.userId)[0]?.toUpperCase())
const gender = computed(() => USER_GENDER_OPTIONS.find(item => item.value === profile.value.userGender)?.label)
const localTime = value => value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—'

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    await auth.loadProfile()
  } catch (e) {
    loadError.value = resolveErrorMessage(e, '加载资料失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
onMounted(load)

function openDialog(name) {
  notice.value = ''
  dialog.value = name
}

function saved() {
  dialog.value = ''
  notice.value = '资料已保存'
}

function chooseImage(event) {
  const image = event.target.files[0]
  event.target.value = ''
  if (!image || uploading.value) return
  notice.value = ''
  uploadError.value = validateImage(image)
  pendingFile.value = uploadError.value ? null : image
  if (pendingFile.value) upload()
}

async function upload() {
  if (!pendingFile.value || uploading.value) return
  uploading.value = true
  uploadError.value = ''
  notice.value = ''
  try {
    await auth.uploadProfile(pendingFile.value)
    pendingFile.value = null
    imageFailed.value = false
    notice.value = '头像已更新'
  } catch (e) {
    uploadError.value = resolveErrorMessage(e, '上传失败，请重试')
  } finally {
    uploading.value = false
  }
}

function logout() {
  auth.logout()
  router.replace({ name: 'login' })
}
</script>

<style scoped>
.profile-page { width: min(760px, 92%); margin: 0 auto; padding: 5vh 0; }
header, .actions, .identity, footer { display: flex; align-items: center; gap: 14px; }
header, footer { justify-content: space-between; }
header { margin-bottom: 20px; }
.files-link { margin-left: auto; color: #3156bd; font-size: 15px; font-weight: 600; text-decoration: none; }
.files-link:hover { text-decoration: underline; }
h1, h2 { margin: 0; font-size: 24px; overflow-wrap: anywhere; }
.card, .state {
  overflow: hidden;
  background: white;
  border-radius: 22px;
  box-shadow: 0 16px 56px #1f396814;
}
.state { padding: 64px 24px; text-align: center; }
.cover {
  position: relative;
  height: 130px;
  background: linear-gradient(110deg, #2349bd, #5178ef 65%, #7a9bff);
}
.cover svg { width: 100%; height: 100%; fill: none; stroke: #ffffff45; }
.cover strong { position: absolute; top: 22px; right: 32px; color: white; font-size: 19px; }
.content { padding: 0 36px 24px; }
.actions { position: relative; margin-top: -46px; align-items: flex-end; }
.actions .primary { margin-left: auto; }
.avatar {
  width: 104px;
  aspect-ratio: 1;
  flex-shrink: 0;
  border: 5px solid white;
  border-radius: 50%;
  background: #e5edff;
  color: #3256c1;
  font-size: 36px;
  font-weight: bold;
  padding: 0;
  overflow: hidden;
}
.avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.identity { margin-top: 18px; gap: 10px; }
.identity span { flex-shrink: 0; font-size: 13px; color: #415894; background: #eff3ff; border-radius: 8px; padding: 4px 8px; }
.signature { color: #5e6b83; margin: 8px 0 22px; white-space: pre-wrap; overflow-wrap: anywhere; }
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
  margin: 0;
  padding: 24px 0;
  border-block: 1px solid #e7ebf3;
}
dt { color: #667085; font-size: 14px; }
dd { margin: 6px 0 0; overflow-wrap: anywhere; font-weight: 500; font-variant-numeric: tabular-nums; }
footer { padding-top: 20px; }
.error { margin-bottom: 14px; }
@media (max-width: 520px) {
  .content { padding: 0 16px 18px; }
  .cover { height: 98px; }
  .avatar { width: 76px; font-size: 28px; }
  .actions { margin-top: -28px; gap: 8px; }
  .actions button:not(.avatar) { font-size: 14px; padding-inline: 6px; }
  dl { font-size: 14px; gap: 18px 10px; }
  .cover strong { right: 18px; }
}
</style>

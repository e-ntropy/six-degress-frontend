<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <h1>Six Degrees 登录</h1>
      <p class="subtitle">使用用户 ID 和密码登录</p>

      <p v-if="notice" class="notice" role="status">{{ notice }}</p>

      <label>
        用户 ID
        <input
          v-model.trim="form.userId"
          name="userId"
          autocomplete="username"
          maxlength="32"
          required
        />
        <span v-if="fieldErrors.userId" class="field-error">{{ fieldErrors.userId }}</span>
      </label>

      <label>
        密码
        <input
          v-model="form.password"
          name="password"
          type="password"
          autocomplete="current-password"
          maxlength="72"
          required
        />
        <span v-if="fieldErrors.password" class="field-error">{{ fieldErrors.password }}</span>
      </label>

      <button type="submit" :disabled="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>

      <p v-if="error" class="error" role="alert">{{ error }}</p>

      <p class="switch">
        还没有账号？
        <RouterLink :to="{ name: 'register' }">立即注册</RouterLink>
      </p>
    </form>
  </main>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { focusFirstError, resolveErrorMessage, toFieldErrors } from '@/utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({
  userId: typeof route.query.userId === 'string' ? route.query.userId : '',
  password: ''
})
const loading = ref(false)
const error = ref('')
const fieldErrors = ref({})
const notice = ref(
  route.query.registered === '1'
    ? '注册成功，请登录'
    : route.query.passwordChanged === '1'
      ? '登录密码已修改，请使用新密码登录'
      : ''
)

function resolveRedirect() {
  const rawRedirect = route.query.redirect
  if (typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')) {
    return rawRedirect
  }
  return '/profile'
}

async function submit({ currentTarget }) {
  if (loading.value) return
  error.value = ''
  fieldErrors.value = {}
  notice.value = ''
  if (!form.userId || !form.password.trim()) {
    if (!form.userId) fieldErrors.value.userId = '请输入用户 ID'
    if (!form.password.trim()) fieldErrors.value.password = '请输入密码'
    return focusFirstError(currentTarget, fieldErrors.value)
  }
  loading.value = true

  try {
    await auth.login({
      userId: form.userId,
      password: form.password
    })

    await router.replace(resolveRedirect())
  } catch (e) {
    fieldErrors.value = toFieldErrors(e?.data)
    error.value = e.status === 401 ? '用户 ID 或密码错误' : resolveErrorMessage(e, '登录失败，请稍后重试')
    focusFirstError(currentTarget, fieldErrors.value)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <h1>Six Degrees 注册</h1>
      <p class="subtitle">创建你的个人账号</p>
      <label>
        用户 ID
        <input v-model.trim="userId" name="userId" autocomplete="username" maxlength="32" required />
        <span v-if="errors.userId" class="field-error">{{ errors.userId }}</span>
      </label>
      <PasswordFields v-model:password="password" v-model:confirm-password="confirmPassword" :errors="errors" />
      <button type="submit" :disabled="busy">{{ busy ? '注册中…' : '注册' }}</button>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p class="switch">已有账号？ <RouterLink to="/login">去登录</RouterLink></p>
    </form>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { registerRequest } from '@/api/auth'
import PasswordFields from '@/components/PasswordFields.vue'
import { focusFirstError, resolveErrorMessage, toFieldErrors } from '@/utils/errors'
import { passwordErrors } from '@/utils/password'

const router = useRouter()
const userId = ref('')
const password = ref('')
const confirmPassword = ref('')
const busy = ref(false)
const error = ref('')
const errors = ref({})

async function submit({ currentTarget }) {
  if (busy.value) return
  error.value = ''
  errors.value = passwordErrors(password.value, confirmPassword.value)
  if (!userId.value || userId.value.length > 32) errors.value.userId = '请输入 1–32 个字符的用户 ID'
  if (Object.keys(errors.value).length) return focusFirstError(currentTarget, errors.value)

  busy.value = true
  try {
    const { data } = await registerRequest({ userId: userId.value, password: password.value })
    await router.replace({ name: 'login', query: { registered: '1', userId: data.userId } })
  } catch (e) {
    errors.value = toFieldErrors(e.data)
    if (e.status === 409) errors.value.userId = resolveErrorMessage(e)
    else error.value = resolveErrorMessage(e, '注册失败，请稍后重试')
    focusFirstError(currentTarget, errors.value)
  } finally {
    busy.value = false
  }
}
</script>

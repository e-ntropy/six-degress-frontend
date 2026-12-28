<template>
  <AccountDialog title="修改密码" action="确认修改" :busy="busy" :error="error"
    @cancel="emit('cancel')" @submit="save">
    <p class="subtitle">修改后需要使用新密码重新登录。</p>
    <PasswordFields v-model:password="password" v-model:confirm-password="confirmPassword"
      :errors="errors" changing />
  </AccountDialog>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountDialog from './AccountDialog.vue'
import PasswordFields from './PasswordFields.vue'
import { changeLoginPassword } from '@/api/userInfo'
import { useAuthStore } from '@/stores/auth'
import { passwordErrors } from '@/utils/password'
import { focusFirstError, resolveErrorMessage, toFieldErrors } from '@/utils/errors'

defineEmits(['cancel'])
const auth = useAuthStore()
const router = useRouter()
const password = ref('')
const confirmPassword = ref('')
const busy = ref(false)
const error = ref('')
const errors = ref({})

async function save({ currentTarget }) {
  if (busy.value) return
  error.value = ''
  errors.value = passwordErrors(password.value, confirmPassword.value)
  if (Object.keys(errors.value).length) return focusFirstError(currentTarget, errors.value)
  busy.value = true
  try {
    const userId = auth.user.userId
    await changeLoginPassword({ userId, password: password.value })
    auth.logout()
    await router.replace({ name: 'login', query: { passwordChanged: '1', userId } })
  } catch (e) {
    errors.value = toFieldErrors(e.data)
    error.value = resolveErrorMessage(e, '密码修改失败，请稍后重试')
    focusFirstError(currentTarget, errors.value)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AccountDialog title="编辑资料" action="保存" :busy="busy" :error="error"
    @cancel="emit('cancel')" @submit="save">
    <label>
      用户名
      <input v-model="form.userName" required maxlength="32" name="userName" autofocus />
      <span v-if="errors.userName" class="field-error">{{ errors.userName }}</span>
    </label>
    <label>
      性别
      <select v-model="form.userGender" name="userGender" required>
        <option v-for="option in USER_GENDER_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <span v-if="errors.userGender" class="field-error">{{ errors.userGender }}</span>
    </label>
    <label>
      个性签名
      <textarea v-model="form.userSignature" name="userSignature" rows="3" maxlength="128" />
      <span v-if="errors.userSignature" class="field-error">{{ errors.userSignature }}</span>
    </label>
  </AccountDialog>
</template>

<script setup>
import { reactive, ref } from 'vue'
import AccountDialog from './AccountDialog.vue'
import { useAuthStore } from '@/stores/auth'
import { USER_GENDER_OPTIONS } from '@/types/userInfo'
import { focusFirstError, resolveErrorMessage, toFieldErrors } from '@/utils/errors'

const emit = defineEmits(['cancel', 'saved'])
const auth = useAuthStore()
const { userName, userGender, userSignature } = auth.profile
const form = reactive({ userName, userGender, userSignature: userSignature ?? '' })
const busy = ref(false)
const errors = ref({})
const error = ref('')

async function save({ currentTarget }) {
  if (busy.value) return
  error.value = ''
  errors.value = {}
  const name = form.userName.trim()
  if (!name || name.length > 32) errors.value.userName = '请输入 1–32 个字符的用户名'
  if (!USER_GENDER_OPTIONS.some(item => item.value === form.userGender)) errors.value.userGender = '请选择性别'
  if (form.userSignature.length > 128) errors.value.userSignature = '签名不能超过 128 个字符'
  if (Object.keys(errors.value).length) return focusFirstError(currentTarget, errors.value)
  busy.value = true
  try {
    await auth.saveUserInfo({ ...form, userName: name })
    emit('saved')
  } catch (e) {
    errors.value = toFieldErrors(e.data)
    error.value = resolveErrorMessage(e, '保存失败，请稍后重试')
    focusFirstError(currentTarget, errors.value)
  } finally {
    busy.value = false
  }
}
</script>

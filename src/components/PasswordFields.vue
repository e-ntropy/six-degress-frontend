<template>
  <label>
    {{ changing ? '新密码' : '密码' }}
    <input v-model="password" type="password" name="password" autocomplete="new-password"
      placeholder="8–72 个字符，最多 72 字节" required maxlength="72" />
    <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
  </label>
  <label>
    {{ changing ? '确认新密码' : '确认密码' }}
    <input v-model="confirmPassword" type="password" name="confirmPassword" autocomplete="new-password"
      placeholder="再次输入密码" required maxlength="72" />
    <span v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</span>
  </label>
</template>

<script setup>
defineProps({ changing: Boolean, errors: { type: Object, required: true } })
const password = defineModel('password', { required: true })
const confirmPassword = defineModel('confirmPassword', { required: true })
</script>

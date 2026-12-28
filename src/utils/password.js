export function passwordErrors(password, confirmPassword) {
  const errors = {}
  if (!password.trim()) errors.password = '请输入密码'
  else if (password.length < 8 || password.length > 72) errors.password = '密码长度需为 8–72 个字符'
  else if (new TextEncoder().encode(password).length > 72) errors.password = '密码 UTF-8 编码后不能超过 72 字节'
  if (password !== confirmPassword) errors.confirmPassword = '两次输入的密码不一致'
  return errors
}

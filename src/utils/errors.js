export function resolveErrorMessage(error, fallback) {
  const status = error?.status || error?.code
  if (status === 403) return '只能操作本人数据，请检查当前登录账号'
  if (status === 409) return '用户 ID 已存在，请更换后重试'
  if (status === 401) return error.message || '请重新登录'
  if (!status || status === 502 || status === 504) return '无法连接服务器，请稍后重试'
  if (status >= 500) return fallback
  return error.message || fallback
}

export function toFieldErrors(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(Object.entries(data).filter(([, value]) => typeof value === 'string'))
}

export function focusFirstError(form, errors) {
  const field = Array.from(form.elements).find(input => errors[input.name])
  field?.focus()
}

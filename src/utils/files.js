export const permissions = ['所有人可见', '仅好友可见', '仅自己可见']
export const statuses = ['上传中', '上传完成', '上传失败']
export const maxBytes = 200 * 1024 * 1024

export function validateUpload(file) {
  if (!file) return '请选择文件'
  if (!file.size) return '不能上传空文件'
  if (file.size > maxBytes) return '文件大小不能超过 200 MB'
  return ''
}

export function validPrice(value) {
  return /^\d{1,16}(\.\d{1,2})?$/.test(String(value))
}

// Keep the original DECIMAL(18,2) token when the browser exposes JSON source text.
export function parseFileResponse(raw) {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw, (key, value, context) =>
      key === 'filePrice' && typeof value === 'number' && context?.source ? context.source : value
    )
  } catch {
    return raw
  }
}

export function priceCents(value) {
  const [whole, fraction = ''] = String(value).split('.')
  return BigInt(whole + fraction.padEnd(2, '0'))
}

export function priceLabel(value) {
  const cents = priceCents(value)
  return cents === 0n ? '免费' : '¥ ' + (cents / 100n) + '.' + String(cents % 100n).padStart(2, '0')
}

export function metadataErrors(fields) {
  const errors = {}
  const name = fields.fileName.trim()
  if (!name || name.length > 255 || /[/\\\p{Cc}]/u.test(fields.fileName)) {
    errors.fileName = '请输入 1–255 个字符，不含斜杠、反斜杠或控制字符'
  }
  if (fields.description.length > 512) errors.description = '描述最多 512 个字符'
  if (![0, 1, 2].includes(fields.permission)) errors.permission = '请选择可见范围'
  if (!validPrice(fields.filePrice)) errors.filePrice = '请输入非负价格，最多 16 位整数和 2 位小数'
  return errors
}

export function fileSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

export function fileError(error) {
  if (error?.status === 401) return '登录已过期，请重新登录'
  if (!error?.status) return '无法连接服务器，请重试'
  if (error.status >= 500) return '文件服务暂时不可用，请稍后重试'
  return error.message || '文件操作失败，请重试'
}

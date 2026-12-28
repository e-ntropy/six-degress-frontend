export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

export function validateImage(file) {
  if (!file || !file.size) return '请选择非空图片文件'
  if (!IMAGE_TYPES.includes(file.type)) return '仅支持 JPEG、PNG、GIF、WEBP 格式的图片'
  if (file.size > 5 * 1024 * 1024) return '图片不能超过 5MB'
  return ''
}

export function resolveFileUrl(url, base = import.meta.env?.VITE_FILE_BASE_URL || '') {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  return base.replace(/\/+$/, '') + '/' + url.replace(/^\/+/, '')
}

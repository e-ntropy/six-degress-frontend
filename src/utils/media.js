// Native requests use the same API base as login and ticket requests.
export function mediaUrl(base, path, mode, fileId) {
  const prefix = `/api/file/${mode}/${fileId}?ticket=`
  if (typeof path !== 'string' || !path.startsWith(prefix) || !/^[\w.-]+$/.test(path.slice(prefix.length))) {
    throw new Error('Invalid media URL')
  }
  return base.replace(/\/+$/, '') + path.slice(4)
}

export function refreshDelay(expiresAt, now = Date.now()) {
  const remaining = Date.parse(expiresAt) - now
  if (!Number.isFinite(remaining) || remaining < 1000) return null
  return Math.min(2147483647, remaining - Math.min(30000, remaining * 0.1))
}

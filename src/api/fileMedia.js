import { authHttp } from './http'
import { mediaUrl } from '@/utils/media'

export async function playTicket(fileId, signal) {
  const { data } = await authHttp.post('/file/playTicket', { fileId }, { signal })
  return {
    url: mediaUrl(authHttp.defaults.baseURL, data.playUrl, 'play', fileId),
    expiresAt: data.expiresAt
  }
}

export async function downloadFile(fileId, signal) {
  const { data } = await authHttp.post('/file/downloadTicket', { fileId }, { signal })
  if (signal.aborted) return
  const link = document.createElement('a')
  link.href = mediaUrl(authHttp.defaults.baseURL, data.downloadUrl, 'download', fileId)
  link.download = ''
  link.referrerPolicy = 'no-referrer'
  document.body.append(link)
  link.click()
  link.remove()
}

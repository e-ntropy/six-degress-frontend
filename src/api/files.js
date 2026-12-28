import { authHttp } from './http'
import { parseFileResponse } from '@/utils/files'

export function uploadFile(file, userId, metadata, onUploadProgress) {
  const body = new FormData()
  body.append('file', file)
  body.append('userId', String(userId))
  for (const [key, value] of Object.entries(metadata)) body.append(key, String(value))
  return authHttp.post('/file/uploadFile', body, { timeout: 0, onUploadProgress })
}

export function searchFiles(filters, signal) {
  return authHttp.post('/file/searchFile', filters, { signal, transformResponse: parseFileResponse })
}

export function editFileInfo(fileId, metadata) {
  return authHttp.post('/file/editFileInfo', { fileId, ...metadata })
}

export function deleteFile(fileId) {
  return authHttp.delete('/file/deleteFile', { data: { fileId } })
}

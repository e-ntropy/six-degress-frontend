import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { loadEnv } from 'vite'

const env = loadEnv('development', process.cwd(), 'DEV_')
const port = Number(env.DEV_PORT || 5173)
const base = 'http://127.0.0.1:' + port
const target = new URL(env.DEV_PROXY_TARGET || 'http://127.0.0.1:8080')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)) {
  throw new Error('联调会写入测试账号和文件，请仅使用本地开发后端。')
}

let token
async function api(path, body, method = 'POST') {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const response = await fetch(base + '/api/' + path, {
    method, headers, body, signal: AbortSignal.timeout(15000), redirect: 'error'
  })
  assert.equal(response.status, 200, path + ' HTTP ' + response.status)
  const result = await response.json()
  assert.equal(result.code, 200, path)
  return result.data
}

async function check() {
  const id = randomUUID()
  const account = { userId: 'smoke_' + id.slice(0, 12), password: randomUUID() }
  await api('auth/register', account)
  const login = await api('auth/login', account)
  token = login.token
  const user = await api('auth/me', undefined, 'GET')
  assert.equal(user.id, login.user.id)
  await api('user-info/getUserInfo?userId=' + user.id, undefined, 'GET')
  console.log('通过注册、登录和个人中心检查')

  const input = new FormData()
  const name = 'smoke-' + id + '.txt'
  input.set('userId', String(user.id))
  input.set('file', new Blob([id]), name)
  input.set('fileName', name)
  input.set('permission', '2')
  input.set('filePrice', '0')
  const { fileId } = await api('file/uploadFile', input)
  try {
    for (let i = 0; i < 60; i++) {
      const rows = await api('file/searchFile', { ownerId: user.id, keyword: name })
      const file = rows.find(row => row.fileId === fileId)
      if (file?.fileStatus === 1) break
      if (file?.fileStatus === 2 || i === 59) throw new Error('文件收尾失败或超时')
      await sleep(250)
    }
    const { downloadUrl } = await api('file/downloadTicket', { fileId })
    assert.ok(downloadUrl.startsWith('/api/file/download/' + fileId + '?ticket='))
    const response = await fetch(base + downloadUrl, {
      headers: { Range: 'bytes=0-7' }, signal: AbortSignal.timeout(10000), redirect: 'error'
    })
    assert.equal(response.status, 206)
    assert.equal(await response.text(), id.slice(0, 8))
    console.log('通过私有文件上传、检索、票据和分段下载检查')
  } finally {
    await api('file/deleteFile', { fileId }, 'DELETE')
    console.log('已删除本次测试文件，保留测试账号、个人资料和删除快照。')
  }
}

check().catch(error => {
  console.error('联调失败，请检查 Vite、后端和数据库。', error.message)
  process.exitCode = 1
})

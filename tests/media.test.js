import test from 'node:test'
import assert from 'node:assert/strict'
import { mediaUrl, refreshDelay } from '../src/utils/media.js'

test('播放和下载沿用 API 基址，拒绝跨文件、跨用途或外部地址', () => {
  const path = '/api/file/play/9?ticket=a.b-c.d_e'
  assert.equal(mediaUrl('/api', path, 'play', 9), path)
  assert.equal(mediaUrl('https://api.example.com/v1/', path, 'play', 9),
    'https://api.example.com/v1/file/play/9?ticket=a.b-c.d_e')
  assert.throws(() => mediaUrl('/api', path, 'download', 9))
  assert.throws(() => mediaUrl('/api', path, 'play', 10))
  assert.throws(() => mediaUrl('/api', 'https://example.com' + path, 'play', 9))
})

test('长视频提前续期，异常过期时间不会触发循环请求', () => {
  assert.equal(refreshDelay(new Date(1800000).toISOString(), 0), 1770000)
  assert.equal(refreshDelay(new Date(10000).toISOString(), 0), 9000)
  assert.equal(refreshDelay('bad', 0), null)
  assert.equal(refreshDelay(new Date(0).toISOString(), 1), null)
})

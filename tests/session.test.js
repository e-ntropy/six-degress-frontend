import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, TOKEN_KEY } from '../src/utils/session.js'

function setup() {
  const values = new Map([[TOKEN_KEY, 'first']])
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  }
  return { storage, tab: createSession(storage) }
}

test('另一个标签换号后，旧页面不借用新账号的凭据，旧请求也不能清掉它', () => {
  const { storage, tab } = setup()
  const other = createSession(storage)
  other.save('second')
  assert.ok(tab.changed())
  assert.equal(tab.token, 'first')
  assert.equal(tab.clearIfCurrent('first'), false)
  assert.equal(storage.getItem(TOKEN_KEY), 'second')
  assert.equal(other.changed(), false)
  assert.ok(other.clearIfCurrent('second'))
  assert.equal(storage.getItem(TOKEN_KEY), null)
  assert.ok(tab.changed())
})

test('同页重新登录后，延迟到达的 401 不能删除新会话', () => {
  const { storage, tab } = setup()
  tab.save('second')
  assert.equal(tab.clearIfCurrent('first'), false)
  assert.equal(storage.getItem(TOKEN_KEY), 'second')
  assert.ok(tab.clearIfCurrent('second'))
  assert.equal(tab.clearIfCurrent('second'), false)
  assert.equal(tab.changed(), false)
})

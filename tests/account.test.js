import test from 'node:test'
import assert from 'node:assert/strict'
import { passwordErrors } from '../src/utils/password.js'
import { validateImage, resolveFileUrl } from '../src/utils/file.js'
import { resolveErrorMessage, toFieldErrors } from '../src/utils/errors.js'

test('密码字符数和 UTF-8 字节数分别校验', () => {
  for (const value of ['', '        ', 'a'.repeat(7), 'a'.repeat(73), '字'.repeat(25)]) {
    assert.ok(passwordErrors(value, value).password)
  }
  for (const value of ['a'.repeat(8), 'a'.repeat(72), '字'.repeat(24)]) {
    assert.deepEqual(passwordErrors(value, value), {})
  }
  assert.ok(passwordErrors('a'.repeat(8), '').confirmPassword)
})

test('头像只接受 4 种 MIME，大小上限包含 5 MB', () => {
  const size = 5 * 1024 * 1024
  for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif']) {
    assert.equal(validateImage({ type, size }), '')
  }
  assert.ok(validateImage({ type: 'text/plain', size: 1 }))
  assert.ok(validateImage({ type: 'image/png', size: size + 1 }))
  assert.ok(validateImage({ type: 'image/png', size: 0 }))
  assert.ok(validateImage(null))
})

test('头像支持相对路径和自定义文件服务地址', () => {
  assert.equal(resolveFileUrl(null), '')
  assert.equal(resolveFileUrl('/uploads/1.png'), '/uploads/1.png')
  assert.equal(resolveFileUrl('uploads/1.png', 'https://assets.example/'), 'https://assets.example/uploads/1.png')
  assert.equal(resolveFileUrl('https://assets.example/a.jpg'), 'https://assets.example/a.jpg')
})

test('保留字段错误，拒绝直接展示非表单对象及服务器堆栈', () => {
  assert.deepEqual(toFieldErrors({ userName: '不能为空', extra: {} }), { userName: '不能为空' })
  assert.deepEqual(toFieldErrors(null), {})
  assert.match(resolveErrorMessage({ status: 403 }), /本人/)
  assert.match(resolveErrorMessage({ status: 409 }), /已存在/)
  assert.equal(resolveErrorMessage({ status: 500, message: 'stack' }, '操作失败'), '操作失败')
})

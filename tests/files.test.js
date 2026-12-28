import test from 'node:test'
import assert from 'node:assert/strict'
import { maxBytes, validateUpload, validPrice, metadataErrors, fileError, priceLabel, priceCents, parseFileResponse } from '../src/utils/files.js'

test('上传校验包含恰好 200 MB，拒绝空文件和超限 1 字节', () => {
  assert.equal(maxBytes, 209715200)
  for (const size of [1, maxBytes]) assert.equal(validateUpload({ size }), '')
  for (const size of [0, maxBytes + 1]) assert.ok(validateUpload({ size }))
  assert.ok(validateUpload(null))
})

test('文件名、描述、权限和价格边界', () => {
  const fields = { fileName: '文档 100%_.txt', description: 'a'.repeat(512), permission: 0, filePrice: '0' }
  assert.deepEqual(metadataErrors(fields), {})
  for (const fileName of ['  ', 'a/b', 'a\\b', 'a\nb', 'a'.repeat(256)]) {
    assert.ok(metadataErrors({ ...fields, fileName }).fileName)
  }
  assert.ok(metadataErrors({ ...fields, description: 'a'.repeat(513) }).description)
  assert.ok(metadataErrors({ ...fields, permission: 3 }).permission)
  for (const p of ['0', '0.01', '9999999999999999.99']) assert.ok(validPrice(p))
  for (const p of ['-1', '1.234', '', '1e3', '10000000000000000']) assert.equal(validPrice(p), false)
})

test('文件业务冲突不会显示账号重复提示', () => {
  const message = '文件内容已存在，无需重复上传'
  assert.equal(fileError({ status: 409, message }), message)
})

test('价格显示和区间比较保留分位，避免大额重编辑时舍入', () => {
  assert.equal(priceLabel('0.00'), '免费')
  assert.equal(priceLabel(1.2), '¥ 1.20')
  assert.equal(priceLabel('9999999999999999.99'), '¥ 9999999999999999.99')
  assert.ok(priceCents('9999999999999999.99') > priceCents('9999999999999999.98'))
  const result = parseFileResponse('{"filePrice":12.50,"fileId":3}')
  assert.equal(priceLabel(result.filePrice), '¥ 12.50')
  assert.equal(result.fileId, 3)
})

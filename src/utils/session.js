export const TOKEN_KEY = 'six-degrees-token-v2'
const LEGACY_TOKEN_KEY = 'six-degrees-token'

// A tab must not send a different account's token while its old views are mounted.
export function createSession(storage) {
  storage.removeItem(LEGACY_TOKEN_KEY)
  const read = () => storage.getItem(TOKEN_KEY) || ''
  let token = read()
  return {
    get token() { return token },
    changed: () => token !== read(),
    save(value) {
      storage.setItem(TOKEN_KEY, value)
      token = value
    },
    clearIfCurrent(expected) {
      if (!expected || token !== expected || read() !== expected) return false
      storage.removeItem(TOKEN_KEY)
      token = ''
      return true
    }
  }
}

import { authHttp } from './http'

/** @param {number} userId 登录表数字主键 */
export function getUserInfo(userId) {
  return authHttp.get('/user-info/getUserInfo', { params: { userId } })
}

/** @param {import('../types/userInfo').UserInfoRequest} data */
export function editUserInfo({ userName, userGender, userSignature }) {
  return authHttp.post('/user-info/editUserInfo', { userName, userGender, userSignature })
}

export function editUserProfile({ image, userId }) {
  const form = new FormData()
  form.append('image', image)
  form.append('userId', String(userId))
  return authHttp.post('/user-info/editUserProfile', form)
}

/** @param {{userId: string, password: string}} data 登录账号与新密码 */
export function changeLoginPassword(data) {
  return authHttp.post('/user-info/changeLoginPassword', data)
}

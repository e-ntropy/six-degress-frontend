/**
 * @typedef {0 | 1 | 2} UserGender
 * @typedef {{id: number, userId: string, deleted: number, createTime: string, updateTime: string}} UserLoginDto
 * @typedef {{userName: string, userGender: UserGender, userSignature: string | null}} UserInfoRequest
 * @typedef {UserInfoRequest & {
 *   id: number, userId: number, userProfile: string | null, money: number,
 *   createTime: string, updateTime: string
 * }} UserInfoResponse
 */
export const USER_GENDER_OPTIONS = [
  { value: 0, label: '男性' },
  { value: 1, label: '女性' },
  { value: 2, label: '神秘性别' }
]

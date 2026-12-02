/** 微信登录适配层：wx.login 拿 code */
export function wechatLoginCode(): Promise<string> {
  return new Promise((resolve, reject) => {
    uni.login({
      provider: 'weixin',
      success: (res) => {
        if (res.code) {
          resolve(res.code)
        } else {
          reject(new Error('获取微信登录凭证失败'))
        }
      },
      fail: (err) => reject(err),
    })
  })
}

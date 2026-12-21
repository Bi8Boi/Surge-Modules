// 市场魔方助手：弹窗/公众号引导常闭
// 改写 /api/v1/user/dismiss 响应，把关闭状态拉满
$done({
  body: JSON.stringify({
    gzh: { dismissed: true, until: 4102444800, remain_seconds: 99999999 },
    popup: { dismissed_version: 999 }
  })
});

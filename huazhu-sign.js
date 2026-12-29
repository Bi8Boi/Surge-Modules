// 华住会签到 (Loon) — 2026-12-29
// 接口变更: sign_in 必须带 deviceToken (页面向 turing 风控接口现生成),
// 只带 Cookie 服务器回 signResult:false + 全 null。
// 抓取: sign_header 抓 Cookie, sign_in 抓 deviceToken; 定时签到两者一起带。
// deviceToken 时效未知, 失效时明确通知重抓, 不再误报「今日已签到」。

const KEY_COOKIE = "huazhu_cookie";
const KEY_TOKEN = "huazhu_device_token";
const KEY_TOKEN_TIME = "huazhu_device_token_time";

function notify(sub, body) {
  $notification.post("华住会", sub, body);
}

function headerValue(headers, name) {
  if (!headers) return undefined;
  const lower = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === lower) return headers[k];
  }
  return undefined;
}

if (typeof $request !== "undefined" && $request && $request.url) {
  const url = $request.url;
  if (/\/game\/sign_header/.test(url)) {
    const cookie = headerValue($request.headers, "Cookie");
    if (cookie) {
      $persistentStore.write(cookie, KEY_COOKIE);
      console.log("[huazhu] Cookie 已保存");
    }
  } else if (/\/game\/sign_in(\?|$)/.test(url)) {
    const m = url.match(/[?&]deviceToken=([^&]+)/);
    if (m) {
      let token = m[1];
      try { token = decodeURIComponent(token); } catch (e) {}
      const old = $persistentStore.read(KEY_TOKEN);
      $persistentStore.write(token, KEY_TOKEN);
      $persistentStore.write(String(Date.now()), KEY_TOKEN_TIME);
      const cookie = headerValue($request.headers, "Cookie");
      if (cookie) $persistentStore.write(cookie, KEY_COOKIE);
      console.log("[huazhu] deviceToken 已保存" + (old === token ? " (与上次相同)" : " (已更新)"));
      notify("", "deviceToken 已抓取 🎉 明天定时签到验证");
    }
  }
  $done({});
} else {
  const cookie = $persistentStore.read(KEY_COOKIE);
  const token = $persistentStore.read(KEY_TOKEN);
  const tokenTime = parseInt($persistentStore.read(KEY_TOKEN_TIME) || "0", 10);
  if (!cookie) {
    notify("❌ 未抓取 Cookie", "打开华住会 App 签到页手动签一次");
    $done();
  } else if (!token) {
    notify("❌ 未抓取 deviceToken", "打开华住会 App 手动点一次签到抓取");
    $done();
  } else {
    const ageH = tokenTime ? ((Date.now() - tokenTime) / 3600000).toFixed(1) : "?";
    const url = "https://appgw.huazhu.com/game/sign_in?date=" +
      parseInt(Date.now() / 1000, 10) +
      "&deviceToken=" + encodeURIComponent(token);
    $httpClient.get({
      url: url,
      timeout: 20000,
      headers: {
        "Connection": "keep-alive",
        "Accept-Encoding": "gzip, deflate, br",
        "Client-Platform": "APP-IOS",
        "Origin": "https://cdn.huazhu.com",
        "User-Agent": "HUAZHU/ios/iPhone/27.3.1/9.44.0/RNWEBVIEW",
        "Cookie": cookie,
        "Host": "appgw.huazhu.com",
        "Referer": "https://cdn.huazhu.com/",
        "Accept-Language": "zh-CN,zh-Hans;q=0.9",
        "Accept": "application/json, text/plain, */*"
      }
    }, (error, response, data) => {
      if (error) {
        notify("❌ 请求失败", String(error));
        $done();
        return;
      }
      let body = null;
      try { body = JSON.parse(data); } catch (e) {}
      const content = body && body.content;
      console.log("[huazhu] tokenAgeH=" + ageH + " resp=" + data);
      if (!content) {
        notify("❌ 返回异常", "HTTP " + (response && response.status) + " " + String(data).slice(0, 120));
      } else if (content.signResult === true) {
        let award = "";
        if (content.awardMap && Array.isArray(content.awardMap.award)) {
          award = content.awardMap.award.map(a => a.awardName).join("、");
        }
        notify("签到成功 🎉", "获得 " + content.point + " 积分" +
          (award ? "、" + award : "") +
          "，今年累计 " + content.yearSignInCount + " 次");
      } else if (body.code === 5004 || body.businessCode === "5004") {
        notify("今日已签到 🎉", "deviceToken 有效 (已存 " + ageH + " 小时)");
      } else if (body.code === 9000 || body.businessCode === "9000") {
        notify("❌ 风控要极验验证", "去华住会 App 手动签一次过验证");
      } else if (body.code === 9002 || body.businessCode === "9002") {
        notify("❌ 设备指纹被拦", "去华住会 App 手动签一次重新抓 deviceToken");
      } else if (content.point == null && content.yearSignInCount == null) {
        notify("❌ 签到失败 code=" + body.code, String(body.message || "未知") + " (token 已存 " + ageH + " 小时)");
      } else {
        notify("今日已签到 🎉", "今年累计 " + content.yearSignInCount + " 次");
      }
      $done();
    });
  }
}

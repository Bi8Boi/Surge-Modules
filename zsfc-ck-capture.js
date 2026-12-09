/**
 * 掌上飞车 Cookie 抓取（Loon 专用）
 *
 * 来源：chavyleung/scripts zsfc.js，剔除签到/购物/寻宝等全部执行逻辑，仅保留抓取。
 * 用法：在 Loon 中启用本插件后，打开掌上飞车 App，
 *   进入签到页（每日福利），等上方账号信息加载出来即可；
 *   抓到的值存在 Loon 本地（zsfc_ck_*），拼好的串存在 zsfc_cookie_zhifei，
 *   拼齐后会收到一条通知，内容就是拼好的 COOKIE_ZHANGFEI，可直接复制去用。
 * 若签到页一次没抓全，再进一次掌飞商城补抓（商城为备用抓取点）。
 * 打开一次掌飞精灵页也可补抓 uin、uniqueRoleId、appOpenid；签到页请求本身也带这三项。
 *
 * 拼接格式：
 * roleId=...;userId=...;accessToken=...;appid=1105330667;openid=...;areaId=...;token=...;uin=...;uniqueRoleId=...;appOpenid=...;enable_signin=true;enable_treasure=true;
 */

const PART_KEYS = ['roleId', 'userId', 'accessToken', 'openid', 'areaId', 'token'];
const ELF_KEYS = ['uin', 'uniqueRoleId', 'appOpenid'];
const COOKIE_KEY = 'zsfc_cookie_zhifei';
const APPID = '1105330667';

// 按分隔符边界匹配，避免 accessToken 被误读成 token；兼容 URL（&）与 Cookie（;）
function matchParam(input, key) {
  if (!input) return '';
  const m = input.match(new RegExp(`(?:^|[?;&]\\s*)${key}=([^&;]+)`));
  return m ? m[1] : '';
}

// 按顺序从多个来源取第一个非空值
function pick(sources, key) {
  for (const s of sources) {
    const v = matchParam(s, key);
    if (v) return v;
  }
  return '';
}

function saveParts(parts) {
  Object.entries(parts).forEach(([k, v]) => {
    if (v) $persistentStore.write(v, `zsfc_ck_${k}`);
  });
}

function readParts() {
  const out = {};
  PART_KEYS.concat(ELF_KEYS).forEach((k) => {
    out[k] = $persistentStore.read(`zsfc_ck_${k}`) || '';
  });
  return out;
}

function buildCookie(p) {
  if (PART_KEYS.some((k) => !p[k])) return '';
  let assembled = `roleId=${p.roleId};userId=${p.userId};accessToken=${p.accessToken};appid=${APPID};openid=${p.openid};areaId=${p.areaId};token=${p.token};`;
  if (ELF_KEYS.every((k) => p[k])) {
    assembled += `uin=${p.uin};uniqueRoleId=${p.uniqueRoleId};appOpenid=${p.appOpenid};`;
  }
  assembled += 'enable_signin=true;enable_treasure=true;';
  return assembled;
}

// 解码失败返回空串，不抛错
function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch (e) {
    return '';
  }
}

(function main() {
  try {
  const url = ($request.url || '').replace(/^"|"$/g, '');
  const cookie = $request.headers.cookie || $request.headers.Cookie || '';
  const tokenParams = safeDecode(matchParam(cookie, 'tokenParams'));

  if (url.includes('mwegame.qq.com/fe/speed/elf') || url.includes('bang.qq.com/app/speed/mall/gameentry')) {
    // 掌飞精灵页/商城入口：URL 里带 uin、uniqueRoleId、appOpenid。
    // 注意这里的 roleId 是 QQ 号，不能覆盖签到 Cookie 里的 roleId。
    saveParts({
      uin: pick([url, cookie], 'uin') || pick([url, cookie], 'toUin'),
      uniqueRoleId: matchParam(url, 'uniqueRoleId'),
      appOpenid: pick([url, cookie], 'appOpenid') || pick([url, cookie], 'appOpenId'),
    });
  } else if (url.includes('speed.qq.com/cp')) {
    // 签到页主请求：URL 里同时带基础参数和 uin、uniqueRoleId、appOpenid
    saveParts({
      roleId: pick([url, tokenParams], 'roleId'),
      userId: matchParam(url, 'userId'),
      accessToken: pick([url, cookie], 'accessToken'),
      openid: pick([url, cookie], 'openid') || pick([url, cookie], 'openId'),
      areaId: pick([url, tokenParams], 'areaId'),
      token: matchParam(url, 'token'),
      uin: pick([url, tokenParams, cookie], 'uin') || pick([url, tokenParams, cookie], 'toUin'),
      uniqueRoleId: pick([url, tokenParams], 'uniqueRoleId'),
      appOpenid: pick([url, tokenParams, cookie], 'appOpenid') || pick([url, tokenParams, cookie], 'appOpenId'),
    });
  } else if (url.includes('amesvr')) {
    // 签到活动请求：cookie 里拿 accessToken、openId；tokenParams（URL 解码后）里拿 roleId、areaId
    saveParts({
      accessToken: matchParam(cookie, 'accessToken'),
      openid: matchParam(cookie, 'openId'),
      roleId: matchParam(tokenParams, 'roleId'),
      areaId: matchParam(tokenParams, 'areaId'),
      uin: pick([url, tokenParams, cookie], 'uin') || pick([url, tokenParams, cookie], 'toUin'),
      uniqueRoleId: pick([url, tokenParams], 'uniqueRoleId'),
      appOpenid: pick([url, tokenParams, cookie], 'appOpenid') || pick([url, tokenParams, cookie], 'appOpenId'),
    });
  } else {
    // 商城页请求（备用）：URL 里拿 token、userId、roleId、accessToken、areaId；cookie 里拿 openid
    saveParts({
      token: matchParam(url, 'token'),
      userId: matchParam(url, 'userId'),
      roleId: matchParam(url, 'roleId'),
      accessToken: matchParam(url, 'accessToken'),
      areaId: matchParam(url, 'areaId'),
      openid: matchParam(cookie, 'openid'),
      uin: pick([url, cookie], 'uin') || pick([url, cookie], 'toUin'),
      uniqueRoleId: matchParam(url, 'uniqueRoleId'),
      appOpenid: pick([url, cookie], 'appOpenid') || pick([url, cookie], 'appOpenId'),
    });
  }

  const parts = readParts();
  const assembled = buildCookie(parts);

  if (assembled) {
    console.log(`Cookie 已拼接：${assembled}`);
    if ($persistentStore.read(COOKIE_KEY) !== assembled) {
      $persistentStore.write(assembled, COOKIE_KEY);
      $notification.post('🏎️ 掌上飞车', '✅ Cookie 已抓取完成', assembled);
    }
  } else {
    const missing = PART_KEYS.filter((k) => !parts[k]);
    console.log(`掌上飞车 Cookie 未齐，缺：${missing.join('、')}`);
    $notification.post(
      '🏎️ 掌上飞车',
      '⏳ Cookie 还没抓全',
      `缺：${missing.join('、')}，再打开签到页或掌飞商城走一遍`
    );
  }
  } catch (e) {
    console.log(`掌上飞车抓取出错：${(e && e.message) || e}`);
  } finally {
    // 无论如何都要放行请求，否则页面会被拖住打不开
    $done();
  }
})();

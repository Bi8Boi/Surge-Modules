/**
 * 掌上飞车 Cookie 抓取（Loon 专用）
 *
 * 来源：chavyleung/scripts zsfc.js，剔除签到/购物/寻宝等全部执行逻辑，仅保留抓取。
 * 用法：在 Loon 中启用本插件后，打开掌上飞车 App，
 *   1. 点咨询栏的签到（每日福利）
 *   2. 点游戏栏，进入掌飞商城
 * 两步都走一遍后，会收到一条通知，内容就是拼好的 COOKIE_ZHANGFEI，可直接复制去用。
 * 抓到的值存在 Loon 本地（zsfc_ck_*），拼好的串存在 zsfc_cookie_zhifei。
 *
 * 拼接格式：
 * roleId=...;userId=...;accessToken=...;appid=1105330667;openid=...;areaId=...;token=...;enable_signin=true;enable_treasure=true;
 */

const PART_KEYS = ['roleId', 'userId', 'accessToken', 'openid', 'areaId', 'token'];
const COOKIE_KEY = 'zsfc_cookie_zhifei';
const APPID = '1105330667';

function matchParam(input, key) {
  if (!input) return '';
  const sep = input.includes('&') ? '&' : ';';
  const m = input.match(new RegExp(`${key}=([^${sep}]+)`));
  return m ? m[1] : '';
}

function saveParts(parts) {
  Object.entries(parts).forEach(([k, v]) => {
    if (v) $persistentStore.write(v, `zsfc_ck_${k}`);
  });
}

function readParts() {
  const out = {};
  PART_KEYS.forEach((k) => {
    out[k] = $persistentStore.read(`zsfc_ck_${k}`) || '';
  });
  return out;
}

function buildCookie(p) {
  if (PART_KEYS.some((k) => !p[k])) return '';
  return `roleId=${p.roleId};userId=${p.userId};accessToken=${p.accessToken};appid=${APPID};openid=${p.openid};areaId=${p.areaId};token=${p.token};enable_signin=true;enable_treasure=true;`;
}

(function main() {
  const url = ($request.url || '').replace(/^"|"$/g, '');
  const cookie = $request.headers.cookie || $request.headers.Cookie || '';

  if (url.includes('amesvr')) {
    // 签到页请求：cookie 里拿 accessToken、openId；tokenParams（URL 解码后）里拿 roleId、areaId
    const tokenParams = decodeURIComponent(matchParam(cookie, 'tokenParams'));
    saveParts({
      accessToken: matchParam(cookie, 'accessToken'),
      openid: matchParam(cookie, 'openId'),
      roleId: matchParam(tokenParams, 'roleId'),
      areaId: matchParam(tokenParams, 'areaId'),
    });
  } else {
    // 商城页请求：URL 里拿 token、userId、roleId、accessToken、areaId；cookie 里拿 openid
    saveParts({
      token: matchParam(url, 'token'),
      userId: matchParam(url, 'userId'),
      roleId: matchParam(url, 'roleId'),
      accessToken: matchParam(url, 'accessToken'),
      areaId: matchParam(url, 'areaId'),
      openid: matchParam(cookie, 'openid'),
    });
  }

  const parts = readParts();
  const assembled = buildCookie(parts);

  if (assembled) {
    if ($persistentStore.read(COOKIE_KEY) === assembled) {
      console.log('掌上飞车 Cookie 无变化');
    } else {
      $persistentStore.write(assembled, COOKIE_KEY);
      console.log(`掌上飞车 Cookie 已拼接：${assembled}`);
      $notification.post('🏎️ 掌上飞车', '✅ Cookie 已抓取完成', assembled);
    }
  } else {
    const missing = PART_KEYS.filter((k) => !parts[k]);
    console.log(`掌上飞车 Cookie 未齐，缺：${missing.join('、')}`);
    $notification.post(
      '🏎️ 掌上飞车',
      '⏳ Cookie 还没抓全',
      `缺：${missing.join('、')}，再打开${url.includes('amesvr') ? '掌飞商城' : '签到页（每日福利）'}走一遍`
    );
  }
  $done();
})();

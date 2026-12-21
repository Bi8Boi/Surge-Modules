// 同花顺社区广告清理：/lgt/hotmodules/auth/api/recommend/v1/aggregate
// 广告在 data.ads.items，清空后返回，其他字段（wencai 等热模块）原样保留。
// 响应体可能是明文 JSON，也可能是 base64 编码的 JSON，两种都处理、按原格式返回。
// 纯 JS 实现 base64 + UTF-8 编解码，不依赖 atob/btoa/TextEncoder。
var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var B64MAP = {};
for (var i = 0; i < B64.length; i++) B64MAP[B64[i]] = i;

function b64ToBytes(s) {
  s = s.replace(/[^A-Za-z0-9+/=]/g, "");
  var bytes = [];
  for (var i = 0; i < s.length; i += 4) {
    var a = B64MAP[s[i]], b = B64MAP[s[i + 1]];
    var c = s[i + 2] === "=" ? 0 : B64MAP[s[i + 2]];
    var d = s[i + 3] === "=" ? 0 : B64MAP[s[i + 3]];
    bytes.push((a << 2) | (b >> 4));
    if (s[i + 2] !== "=") bytes.push(((b & 15) << 4) | (c >> 2));
    if (s[i + 3] !== "=") bytes.push(((c & 3) << 6) | d);
  }
  return bytes;
}
function bytesToB64(bytes) {
  var out = "";
  for (var i = 0; i < bytes.length; i += 3) {
    var a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : "=";
    out += i + 2 < bytes.length ? B64[c & 63] : "=";
  }
  return out;
}
function utf8Decode(bytes) {
  var s = "", i = 0;
  while (i < bytes.length) {
    var b = bytes[i];
    if (b < 0x80) { s += String.fromCharCode(b); i++; }
    else if (b < 0xe0) { s += String.fromCharCode(((b & 31) << 6) | (bytes[i + 1] & 63)); i += 2; }
    else if (b < 0xf0) { s += String.fromCharCode(((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63)); i += 3; }
    else {
      var cp = ((b & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63);
      cp -= 0x10000;
      s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023));
      i += 4;
    }
  }
  return s;
}
function utf8Encode(s) {
  var bytes = [];
  for (var i = 0; i < s.length; i++) {
    var cp = s.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length) {
      cp = 0x10000 + ((cp - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
    }
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return bytes;
}

function clearAds(obj) {
  if (obj && obj.data && obj.data.ads && Array.isArray(obj.data.ads.items)) {
    obj.data.ads.items = [];
    return true;
  }
  return false;
}

var body = $response.body;
try {
  var obj = null;
  var isB64 = false;
  try {
    obj = JSON.parse(body);
  } catch (e1) {
    obj = JSON.parse(utf8Decode(b64ToBytes(body)));
    isB64 = true;
  }
  if (clearAds(obj)) {
    var text = JSON.stringify(obj);
    body = isB64 ? bytesToB64(utf8Encode(text)) : text;
  }
} catch (e) {
  // 解析失败就原样放行，不阻塞社区加载
}
$done({ body: body });

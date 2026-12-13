// 同花顺社区广告清理：/lgt/hotmodules/auth/api/recommend/v1/aggregate
// 响应体是 base64 编码的 JSON，广告在 data.ads.items，清空后重新编码返回。
// 问财模块 data.wencai 保留不动。
function b64decodeUtf8(b64) {
  var bin = atob(b64.replace(/\s/g, ""));
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}
function b64encodeUtf8(str) {
  var bytes = new TextEncoder().encode(str);
  var bin = "";
  var chunk = 0x8000;
  for (var i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

var body = $response.body;
try {
  var obj = JSON.parse(b64decodeUtf8(body));
  if (obj && obj.data && obj.data.ads && Array.isArray(obj.data.ads.items)) {
    obj.data.ads.items = [];
    body = b64encodeUtf8(JSON.stringify(obj));
  }
} catch (e) {
  // 解析失败就原样放行，不阻塞社区加载
}
$done({ body: body });

// 酷安首页 indexV8 去广告（替代 kelee 插件的 jq 规则，jq 处理该响应卡 61 秒）
(function () {
  try {
    var obj = JSON.parse($response.body);
    if (obj && Array.isArray(obj.data) && obj.data.length > 0) {
      var blockIds = [8639, 29349, 33006, 32557];
      obj.data = obj.data.filter(function (item) {
        if (!item || typeof item !== "object") return true;
        if (item.entityTemplate === "sponsorCard") return false;
        if (blockIds.indexOf(item.entityId) !== -1) return false;
        if (/值得买|红包/.test(item.title || "")) return false;
        return true;
      });
      $done({ body: JSON.stringify(obj) });
      return;
    }
  } catch (e) {}
  $done({});
})();

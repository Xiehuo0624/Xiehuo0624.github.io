/* ===== NOT YET PAGE =====
 *
 * 本页没有 `<页面>-i18n.js`：正文按语言直接写死在 not-yet/index.html 与
 * not-yet/zh/index.html 两份 HTML 里（与生成页同一做法，爬虫与无 JS 读者都拿得到全文），
 * 所以 init() 只传空对象 —— 引擎会并入公共字符串（返回 / 语言切换），
 * 并把语言按钮接上。地址由路径写死（/not-yet/ 与 /not-yet/zh/），
 * 切换语言按 <link rel="alternate" hreflang> 整页跳到另一份，与 About / Changelog 一致。
 *
 * renderBackNav() 在此之前执行：返回栏已烤在 HTML 里（.back），
 * 这一步只把 href 与文案按当前语言同步一次（见 js/nav.js 的 App.syncBackNav）。 */

if (typeof App !== 'undefined') {
  App.renderBackNav();
  App.I18n.init({});
}

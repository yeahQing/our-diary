<script>
import { syncStart, syncPause } from './js/sync.js'
import { auth, refreshPair } from './js/auth.js'
import { onPaired } from './js/sync.js'

export default {
  onLaunch() {},
  /* 回到前台：立刻拉一次云端，然后恢复 30 秒轮询；退后台就停掉轮询。
     登录了但还没配对的（邀请码被对方用了），顺带核对一次配对状态。 */
  onShow() {
    syncStart()
    if (auth.on && !auth.paired) refreshPair().then(function (d) { if (d) onPaired() })
  },
  onHide() { syncPause() },
}
</script>

<style>
/* 全局样式，按顺序引入：主题变量 → Lucian 元素样式（原样）→ 页面样式和适配 */
@import './css/theme.css';
@import './css/el-041.css';
@import './css/el-078.css';
@import './css/el-333.css';
@import './css/el-350.css';
@import './css/el-235.css';
@import './css/el-271.css';
@import './css/el-061.css';
@import './css/el-435.css';
@import './css/el-440.css';
@import './css/el-431.css';
@import './css/el-219.css';
@import './css/el-355.css';
@import './css/el-042.css';
@import './css/el-380.css';
@import './css/app.css';

/* 页面撑满整个屏幕，App 上是从状态栏底下开始的 */
page,
uni-page,
uni-page-wrapper,
uni-page-body {
  display: block;
  height: 100%;
}
</style>

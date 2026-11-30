<script setup lang="ts">
import { onLaunch, onShow, onHide } from "@dcloudio/uni-app";
onLaunch(() => {
  console.log("App Launch");
});
onShow(() => {
  console.log("App Show");
});
onHide(() => {
  console.log("App Hide");
});
</script>
<style>
page, view, text, image, button, input, textarea, scroll-view, picker, switch {
  box-sizing: border-box;
}
view, text, input, textarea {
  word-break: break-word;
  overflow-wrap: break-word;
}
.page { width: 100%; min-height: 100vh; background: #FAF7F0; }
.container { width: 100%; padding: 32rpx; box-sizing: border-box; }
</style>

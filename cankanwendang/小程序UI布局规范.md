# 小程序 UI 布局规范

> 用法：把本文件放在项目根目录。每次让 CodeBuddy（或任何 AI）写界面代码前，先说一句：
> **「先读 小程序UI布局规范.md，再写代码」**
> 发现新的布局 bug 时，把原因补进对应条款，规范越长它越不容易再犯。

---

## 零、先读懂一件事：rpx 是什么

小程序的宽度单位 `rpx` 有一个特殊规则：

> **不管什么手机，屏幕宽度永远等于 750rpx。**

- iPhone SE（小屏）：屏幕宽 = 750rpx
- iPhone 17 Pro Max（大屏）：屏幕宽 **还是** 750rpx

所以 **750rpx 就是"满屏"**。写 `750rpx` 再加任何边距，一定溢出。
设计稿通常按 750 宽出图，所以 **设计稿上量到多少 px，代码里就写多少 rpx**，不用换算。

AI 常犯的错：把 750 当成 750 像素，然后又在旁边加 `margin-left: 60rpx`，一加就超出屏幕。

---

## 一、八条强制规范（违反任一条都算 bug）

### 1. 宽度单位只用 `%` 和 `rpx`，禁止 `px`

唯一例外：边框 `1px`、字号可以用 `px`。

```
❌ width: 350px;
✅ width: 100%;
✅ width: 690rpx;
```

### 2. 所有带 padding 的容器必须加 `box-sizing: border-box`

**这是治本的一条，九成的"超出屏幕"都是它。**

不加它时：`width: 100%` + `padding: 30rpx` = 屏宽 + 60rpx → 溢出。
加了它：padding 被算进宽度里，永远不溢出。

```css
page {
  width: 100%;
  box-sizing: border-box;
}
.container {
  width: 100%;
  padding: 0 32rpx;
  box-sizing: border-box;
}
```

建议直接写在全局 `app.wxss` 里，一劳永逸：

```css
view, text, image, button, input, textarea, scroll-view {
  box-sizing: border-box;
}
```

### 3. 禁止横向滚动

- 不许出现 `white-space: nowrap` + 固定宽度子元素的组合
- 一排多个卡片用 `flex-wrap: wrap`，不要用 `nowrap`
- 需要横向滑动的卡片组，必须包在 `<scroll-view scroll-x>` 里，不能靠页面自己溢出去

### 4. 水平居中只用一种写法

```css
display: flex;
justify-content: center;
align-items: center;
```

不要用 `margin: 0 auto` 去凑，更不要用固定 `margin-left` 去推。

### 5. 禁止写死宽度去凑居中

```
❌ width: 690rpx; margin-left: 30rpx;
✅ width: 100%; padding: 0 30rpx; box-sizing: border-box;
```

```
❌ width: 700rpx;
✅ width: 100%; max-width: 690rpx;
```

### 6. 长文字必须能断行

```css
.text {
  word-break: break-word;
  overflow-wrap: break-word;
}
```

- 不许用固定 `height` 装动态文字，用 `min-height`
- 用户输入的习惯名可能很长（"每天睡前放下手机读 10 页书"），必须能在任意位置断行
- 单行截断才用 `text-overflow: ellipsis`，且必须同时写 `overflow: hidden; white-space: nowrap;`

### 7. 尺寸只用固定几档，不自由发挥

| 类别 | 只允许的值 |
|---|---|
| 间距 | `8rpx` `16rpx` `24rpx` `32rpx` `48rpx` `64rpx` |
| 圆角 | `8rpx` `16rpx` `24rpx` `999rpx`(胶囊) |
| 正文字号 | `28rpx` |
| 标题字号 | `34rpx` |
| 辅助文字 | `24rpx` |
| 大数字 | `56rpx` `72rpx` |

需要别的尺寸时，先从表里选最接近的。

### 8. 每写完一个页面，自己先检查一遍再交付

逐条自查：
- [ ] 有没有固定宽度超过 `690rpx` 的元素？
- [ ] 有没有用 `px` 的地方（非边框/字号）？
- [ ] 有没有漏 `box-sizing: border-box` 的容器？
- [ ] 有没有 `nowrap` + 固定宽度？
- [ ] 动态文字能不能断行？
- [ ] 在 375px 宽的屏幕上会不会溢出？

有问题先改，改完再给我。

---

## 二、怎么描述需求（说法对照表）

AI 没法执行"好看点""居中""别太大"这类词。换成它能对上号的说法：

| 别这么说 | 改成这么说 |
|---|---|
| 居中显示 | 水平居中，左右各留 32rpx，内容区宽度自适应 |
| 别太大 | 宽度占满父容器减去两侧 32rpx 内边距 |
| 找个合适的大小 | 宽度 `100%`，最大不超过 690rpx |
| 自适应一点 | flex 布局，子元素 `flex: 1`，不写死宽度 |
| 超出屏幕了 | 任何情况下不许出现横向滚动条 |
| 好看点 | 按规范第 7 条的间距档位，卡片圆角 16rpx |
| 跟上面那个一样 | 复用 `.card` 类，不要重新写样式 |

---

## 三、三个万能骨架（照抄，别改结构）

### 页面容器（每个页面都要）

```html
<view class="page">
  <view class="container">
    <!-- 内容 -->
  </view>
</view>
```

```css
.page {
  width: 100%;
  min-height: 100vh;
  background: #F7F7F7;
}
.container {
  width: 100%;
  padding: 32rpx;
  box-sizing: border-box;
}
```

### 卡片

```css
.card {
  width: 100%;
  padding: 32rpx;
  box-sizing: border-box;
  background: #FFFFFF;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
```

### 一排平均分布（不写死宽度）

```html
<view class="row">
  <view class="item">A</view>
  <view class="item">B</view>
  <view class="item">C</view>
</view>
```

```css
.row {
  display: flex;
  gap: 16rpx;
  width: 100%;
}
.item {
  flex: 1;          /* 关键：平分剩余空间 */
  min-width: 0;     /* 关键：允许收缩，否则长文字会撑爆 */
}
```

> `min-width: 0` 是个隐藏关键点。flex 子元素默认不肯缩得比内容窄，
> 里面一有长文字就会把整排顶出屏幕。

---

## 四、调试方法

**用 iPhone SE 当标准答案。**

微信开发者工具 → 模拟器顶部机型 → 选 **iPhone SE**。

- SE 上不溢出 → 其他机型都不会溢出
- Pro Max 上看着对 → 到小屏基本必炸

**三条快速定位溢出的办法：**

1. 给可疑元素加临时红框：`border: 1px solid red;`，一眼看出谁出界
2. 在 `app.wxss` 里临时加 `page { overflow-x: hidden; }` —— 如果这样就好了，说明确实是横向溢出，再逐个排查
3. 看是不是图片：`<image>` 默认有宽度，加 `width: 100%;` 和 `mode="widthFix"`

---

## 五、什么时候别跟 AI 死磕

**同一个样式问题调了三轮还不对，就自己手写。**

布局代码通常就十几行，你看得见效果，比反复用语言描述给 AI 快得多。
AI 擅长的是逻辑、数据处理、接口对接；**像素级对齐不是它的强项**，这是工具特性，不是你描述得不好。

分工建议：
- 让 AI 写：页面结构、数据绑定、事件处理、列表渲染
- 自己写：间距微调、对齐、字号、颜色、动画曲线

---

## 六、踩坑记录

> 遇到新问题就往这里加一行，格式：**现象 → 原因 → 规矩**

| 现象 | 原因 | 补进哪条 |
|---|---|---|
| 卡片比屏幕宽 | 缺 `box-sizing: border-box` | 第 2 条 |
| 一排卡片挤出屏幕 | `nowrap` + 写死宽度 | 第 3 条 |
| 长习惯名把布局撑爆 | 没加 `word-break` / 缺 `min-width: 0` | 第 6 条 / 骨架三 |
| 内容没居中，偏左 | 用了 `margin-left` 手推 | 第 4、5 条 |
| 小屏正常大屏拉伸难看 | 写死 rpx 没用 `max-width` | 第 5 条 |

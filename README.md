# 星光圣诞树

一个可在手机和电脑浏览器打开的互动圣诞祝福网页。礼盒开启后，光束划过夜空、粒子绽放并汇聚成旋转的圣诞树；树顶有粒子爱心，树上有灯带与小装饰。

## 功能

- 三种入场方式、重新播放，以及可选择的树体颜色。
- 鼠标拖动或触屏旋转；可选摄像头手势：张开手掌散开，握拳聚合。
- 可编辑收件人称呼和圣诞祝福；称呼保存在当前浏览器，不会自动随链接分享。
- 手机、平板和电脑的响应式布局。

## 使用

可直接双击 `圣诞树-单文件.html` 查看。单文件已包含网页、字体、Three.js 和动画代码；手势识别需要联网下载模型和组件、摄像头权限，并通过 HTTPS 或 localhost 等安全上下文运行。不同手机和网络环境可能影响加载及流畅度。

也可以在项目目录启动本地预览：

```powershell
python -m http.server 4190 --bind 127.0.0.1
```

电脑浏览器打开 `http://127.0.0.1:4190/`；这是电脑本机地址，不可直接发给其他人。

## 项目文件

- `index.html`：页面结构与控制项。
- `style.css`：视觉样式与响应式布局。
- `app.js`：3D 场景、动画、交互和手势识别。
- `assets/vendor/`：本地 Three.js；`assets/fonts/`：Great Vibes 字体及许可证。
- `build-single-html.mjs`：使用 Node.js 和 esbuild 生成单文件版。
- `圣诞树-单文件.html`：已打包的独立网页。
- [项目过程与设计说明](docs/项目过程.md)。

修改源码后，在项目目录运行 `node build-single-html.mjs` 可重新生成单文件版；构建时需要 Node.js、npm 及可获取 esbuild 的网络环境。要发布网站，可上传入口为 `index.html` 的静态文件目录，或将单文件版复制并命名为 `index.html` 后上传。

## 技术和来源

使用 HTML、CSS、JavaScript、Three.js、WebGL/GLSL 和 MediaPipe Hand Landmarker。项目参考并改写自 [ZekangLi-Zico/Christmas-Tree](https://github.com/ZekangLi-Zico/Christmas-Tree)，视觉方向也参考项目创作过程中提供的视频。Great Vibes 字体使用 SIL Open Font License，许可证随字体附带；Three.js 许可证声明保留在其文件头部。

## 目前的限制

手势识别依赖摄像头权限及外部网络资源；运行效果取决于设备性能。单文件版和源码修改后需要重新打包才能同步。网页本身不会把称呼变成专属分享链接。

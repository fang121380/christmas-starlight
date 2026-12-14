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

## 正式访问与自动更新

正式地址：[星光圣诞树](https://gicp.fun/s/e0xjda/)。这是认领过的原地址；GitHub 发布只会更新它，不会创建新的分享链接。

- 主分支改动触发 GitHub Actions，固定 esbuild 版本生成三个静态文件；浏览器测试树、音乐开关和更新后，脚本校验线上字节，异常时还原上一版。
- 页面只在自己的路径下检查版本，不注册 Service Worker。新版会提示「圣诞树有新版」，点「更新」后应用。从原来不带版本提示的单文件切到新版，需要先刷新一次。
- 新版只靠鼠标或触摸也能操作；只有点「开启手势」才请求摄像头。手势组件需联网，拒绝权限不影响普通交互。音乐仍受浏览器自动播放设置影响。
- 收件人称呼保存在当前浏览器，不会随链接分享。

本地运行 node online/build.mjs 后，以 node online/publish.mjs --verify-only 检查构建。生产在本仓库 Actions 设置中使用变量 HSK_TREE_RESOURCE_ID、HSK_TREE_PUBLIC_URL，以及文件托管专用 Secret HSK_FILE_KEY；不要提交密钥。发布器验证上一版归属，只更新这棵树，拒绝覆盖奶鹕逃亡资源。

尚未配置专用密钥时，GitHub Actions 仍会构建和测试，并在日志摘要里说明已跳过发布。配置后可在 Actions 手动运行 Publish Christmas Starlight，也会随主分支的正常推送自动发布。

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

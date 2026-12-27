# 积木小岛 · SunnyBlocks

游戏打开就是画板。用手指或触控笔自由画，选一张图跟着小爱同学学画，或切换到积木小岛搭建筑。普通话识别和 156 条女声讲解都在本机运行。

![画板首页](docs/painting.png)

## 5.3.3 千问体验版

[下载 5.3.3 安卓安装包](https://github.com/songb7/SunnyBlocks/releases/download/v5.3.3/SunnyBlocks-5.3.3-bailian-test.apk) · [家长配置指南](docs/Bailian-test.md) · [版本说明与校验文件](https://github.com/songb7/SunnyBlocks/releases/tag/v5.3.3)

可覆盖安装 5.3 系列测试版，也可与 5.2.1 正式版并存。两款应用的本地作品各自独立。5.3.3 新增千问 AI 平台北京地址支持，保留百炼 DashScope 地址。

默认离线。家长可在「小爱同学 → 家长设置」填写自己的 API Key，选择在本机加密保存。开启千问后，先单独喊“小爱同学”，等“我在”后再提问。语音识别、对话和朗读可能产生费用。

## 5.2.1 离线正式版与通用玩法

[下载 5.2.1 安卓安装包](https://github.com/songb7/SunnyBlocks/releases/download/v5.2.1/SunnyBlocks-5.2.1.apk) · [正式版说明和校验文件](https://github.com/songb7/SunnyBlocks/releases/tag/v5.2.1)

5.2.1 修复了旧版安装包中 156 条录音的路径错误。已在一台运行鸿蒙 2.0 的华为平板上确认小爱同学可以正常发声。

支持 Android 8.0 及以上，使用系统 WebView。安装包沿用本项目的开发调试签名。请直接覆盖更新，卸载会丢失本地作品。

- 点「自由画」或直接在空白处落笔。可以翻页、擦除、撤销和重做。
- 点「图册」，选「画一画」或「搭积木」。点图案就会自动画或搭。先选「跟着学」，小爱会分步示范。
- 点「积木」进入 21 × 21 的小岛，拖动积木放置或搬移。拖空地平移地图，双指缩放。
- 开启唤醒后喊“小爱同学”，听到“我在”后可说“教我画城堡”“教我搭灯塔”或“考考我”。上课时可以说“下一步”“再说一遍”“等一下”和“继续”。

## [创作图册 · 保存完整图文名单](docs/SunnyBlocks-Catalog.png)

| 玩法 | 可选内容 |
| --- | --- |
| 能画也能搭的 9 种建筑 | 城堡、小屋、灯塔、学校、高楼、风车、双子塔、别墅、宝塔 |
| 另外 16 种图画 | 太阳、彩虹、小花、小兔、小猫、小狗、火箭、蝴蝶、大树、小鱼、汽车、爱心、苹果、雪人、星星、白云 |

[试听中文讲解](docs/lesson-preview.wav) · [分步跟画](docs/drawing-class.png) · [积木教学](docs/blocks-class.png)

## 能执行指令却听不到声音

1. 点画板顶部的「小爱同学」，再点「试听声音」或「开启并试听」。试听不需要麦克风。
2. 查看媒体音量。若为零，请按设备音量加键。部分设备播放时还会显示扬声器、蓝牙设备或耳机，可据此检查声音去向。
3. 仍然无声时，点「改用备用播放」。游戏会立即试听并记住选择，也可点「换回直接播放」。直接播放报错或超时会自动尝试备用播放。

## 隐私与限制

麦克风可选。开启语音唤醒后，游戏在前台持续监听，切到后台停止。本机不保存录音。画作、积木作品和进度保存在本机。点小爱同学可以关闭麦克风或声音。

5.2.1 不申请联网权限。5.3.3 申请联网权限，家长开启千问后，每次单独唤醒并应答后最多发送 8 秒语音到所选服务。对话使用识别文字、当前课程和最近最多 3 轮文字，聊天回复可发送给语音合成服务。切到后台即关闭联网会话。建议设置锁屏密码并由家长陪同。请勿在 GitHub 提交密钥或儿童录音。

## 从源码构建

在 Windows 上安装 JDK 17 和 Python 3.11，确保 `javac.exe` 和 `python` 在 PATH 中。在仓库根目录运行以下命令。

```powershell
python setup.py
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

首次准备会从 Google、Maven Central 和 Vosk 下载 Android SDK 35、构建工具、语音库及中文模型，校验 SHA-256 后放进 `.build`。请先确认适用的 SDK 和第三方许可。之后可离线构建。输出为根目录下的 `SunnyBlocks.apk`。

如需构建千问测试版，运行 `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build.ps1 -Bailian`，输出为 `SunnyBlocks-5.3.3-bailian-test.apk`。

构建脚本在本机生成调试签名，私钥不随源码发布。自行构建的包通常无法覆盖安装 Releases 中的包。要保留作品，请勿为测试另一签名而直接卸载原应用。

## 测试

安装 Node.js 和 Microsoft Edge 后，在仓库根目录执行以下命令。

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
node tests/test5.cjs
node tests/sound.cjs
node tests/compat.cjs
node tests/gallery.cjs
```

测试会通过 Edge 加载本地游戏，实际播放讲解，使用合成普通话语料的识别结果验证唤醒、对话、绘画与积木课程。原生桥接采用模拟回调。真机麦克风、扬声器回声及儿童发音需另行验证。

构建后使用 JDK 17 从 APK 按完整路径读取所有录音，并与 Java Sound 解码结果比对。

```powershell
$jdk = Split-Path (Get-Command javac.exe).Source
& "$jdk\javac.exe" -encoding UTF-8 -d .build\test-pcm PcmClip.java tests\PcmClipTest.java
& "$jdk\java.exe" -cp .build\test-pcm fun.sunnyblocks.island.PcmClipTest SunnyBlocks.apk
```

## 项目文件

| 文件 | 用途 |
| --- | --- |
| `MainActivity.java`、`VoiceInput.java`、`PcmClip.java` | 安卓入口、麦克风权限、本地语音识别与播放 |
| `assets/index.html`、`map.js`、`blueprints.js` | 积木地图、搭建交互和图纸 |
| `assets/studio.js`、`pictures.js` | 画板与分步图案 |
| `assets/wake.js`、`assistant.js`、`teacher.js` | 语音指令、自动搭建及教学 |
| `assets/voice/`、`assets/lines.js` | 中文合成语音与索引 |

第三方组件说明见 [NOTICE](assets/NOTICE.txt) 和 [Apache 2.0 许可文本](assets/Apache-2.0.txt)。

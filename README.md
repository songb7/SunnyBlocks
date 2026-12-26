# 积木小岛 · SunnyBlocks 5.2.1

游戏打开就是画板。用手指或触控笔自由画，选一张图跟着小爱同学学画，或切换到积木小岛搭建筑。普通话识别和 156 条女声讲解都在本机运行。

![画板首页](docs/painting.png)

## 安装与玩法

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

麦克风可选。开启语音唤醒后，游戏在前台持续监听，切到后台停止。游戏不申请联网权限，不保存录音。画作、积木作品和进度保存在本机。点小爱同学可以关闭麦克风或声音。

小爱同学是游戏内的离线助手，使用预设的指令、课程和问答。当前支持普通话，口音、环境噪声和扬声器回声可能影响识别。

## 从源码构建

在 Windows 上安装 JDK 17 和 Python 3.11，确保 `javac.exe` 和 `python` 在 PATH 中。在仓库根目录运行以下命令。

```powershell
python setup.py
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

首次准备会从 Google、Maven Central 和 Vosk 下载 Android SDK 35、构建工具、语音库及中文模型，校验 SHA-256 后放进 `.build`。请先确认适用的 SDK 和第三方许可。之后可离线构建。输出为根目录下的 `SunnyBlocks.apk`。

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

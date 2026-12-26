# 积木小岛 · SunnyBlocks 5.1

在安卓手机和平板上自由搭积木、画画，也可以让小爱同学边示范边讲。5.1 版为小爱同学换上了更柔和的女声，重新生成了 156 条合成语音，并按讲解时长调整了绘画演示节奏。语音识别和中文讲解都在设备上运行。

![平板分步跟画](docs/drawing-class.png)

## 安装与玩法

从本仓库的 [Releases](https://github.com/songb7/SunnyBlocks/releases/tag/v5.1) 下载 `SunnyBlocks-5.1.apk`。支持 Android 8.0 及以上，使用系统 WebView。此 APK 使用开发调试签名，与本项目 4.0 和 5.0 安装包签名一致。请保留设备上的旧版本直接更新，卸载会丢失本地作品。

- 在 21 × 21 的小岛上，拖动积木放置或搬移。拖空地平移地图，双指缩放。
- 点「画板」用手指或触控笔画画。可以翻页、擦除、撤销和重做。
- 点「小爱同学」选择直接示范，或选「跟着学」再选图案。提供 25 节绘画课和 9 套积木教学。
- 开启唤醒后喊“小爱同学”，听到“我在”后可说“教我画城堡”“教我搭灯塔”或“考考我”。上课时可以说“下一步”“再说一遍”“等一下”和“继续”。

[试听中文讲解](docs/lesson-preview.wav) · [查看积木教学画面](docs/blocks-class.png)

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
```

测试会通过 Edge 加载本地游戏，实际播放讲解，使用合成普通话语料的识别结果验证唤醒、对话、绘画与积木课程。原生桥接采用模拟回调。真机麦克风、扬声器回声及儿童发音需另行验证。

## 项目文件

| 文件 | 用途 |
| --- | --- |
| `MainActivity.java`、`VoiceInput.java` | 安卓入口、麦克风权限、本地语音识别与播放 |
| `assets/index.html`、`map.js`、`blueprints.js` | 积木地图、搭建交互和图纸 |
| `assets/studio.js`、`pictures.js` | 画板与分步图案 |
| `assets/wake.js`、`assistant.js`、`teacher.js` | 语音指令、自动搭建及教学 |
| `assets/voice/`、`assets/lines.js` | 中文合成语音与索引 |

第三方组件说明见 [NOTICE](assets/NOTICE.txt) 和 [Apache 2.0 许可文本](assets/Apache-2.0.txt)。

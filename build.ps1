param([switch]$Bailian)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$jdk = Split-Path (Get-Command javac.exe).Source
$t = '.build\android-15'
$sdk = '.build\sdk\android-35\android.jar'
$manifest = 'AndroidManifest.xml'
$output = 'SunnyBlocks.apk'
if ($Bailian) {
    $manifest = 'BailianManifest.xml'
    $output = 'SunnyBlocks-5.3.3-bailian-test.apk'
}
function Invoke-BuildStep($program) {
    & $program @args
    if ($LASTEXITCODE) { throw "$program failed" }
}
New-Item -ItemType Directory -Force .build\classes | Out-Null
Invoke-BuildStep "$t\aapt2.exe" compile --dir res -o .build\res.zip
Invoke-BuildStep "$t\aapt2.exe" link -I $sdk --manifest $manifest -o .build\game.apk .build\res.zip
$deps = @('.build\vosk\classes.jar','.build\jna\classes.jar')
Invoke-BuildStep "$jdk\javac.exe" --release 8 -encoding UTF-8 -classpath "$sdk;$($deps -join ';')" -d .build\classes MainActivity.java VoiceInput.java PcmClip.java CloudTalk.java SpeechWindow.java QwenClient.java ParentSettings.java
$files = (Get-ChildItem .build\classes -Recurse -Filter *.class).FullName
Invoke-BuildStep "$jdk\java.exe" -cp "$t\lib\d8.jar" com.android.tools.r8.D8 --lib $sdk --min-api 26 --output .build @files @deps
foreach ($abi in 'arm64-v8a','armeabi-v7a','x86_64','x86'){
    $lib = ".build\pack\lib\$abi"
    New-Item -ItemType Directory -Force $lib | Out-Null
    Copy-Item ".build\vosk\jni\$abi\libvosk.so", ".build\jna\jni\$abi\libjnidispatch.so" $lib
}
New-Item -ItemType Directory -Force .build\pack\assets | Out-Null
Copy-Item .build\model.zip .build\pack\assets
Invoke-BuildStep "$jdk\jar.exe" uf .build\game.apk -C .build classes.dex -C .build\pack lib
# jar writes nested asset paths with Android's "/" separator even on Windows.
Invoke-BuildStep "$jdk\jar.exe" uf0 .build\game.apk -C . assets -C .build\pack assets/model.zip
Invoke-BuildStep "$t\zipalign.exe" -f 4 .build\game.apk .build\aligned.apk
$key = '.build\debug.keystore'
if (!(Test-Path $key)) {
    Invoke-BuildStep "$jdk\keytool.exe" -genkeypair -keystore $key -alias androiddebugkey -storepass android -keypass android -keyalg RSA -validity 10000 -dname CN=AndroidDebug
}
Invoke-BuildStep "$jdk\java.exe" -jar "$t\lib\apksigner.jar" sign --ks $key --ks-pass pass:android --out $output .build\aligned.apk
Invoke-BuildStep "$jdk\java.exe" -jar "$t\lib\apksigner.jar" verify --verbose $output
$entries = Invoke-BuildStep "$jdk\jar.exe" tf $output
foreach ($clip in Get-ChildItem -LiteralPath assets\voice -Filter *.wav -File) {
    if ($entries -cnotcontains "assets/voice/$($clip.Name)") { throw "Missing APK voice asset: $($clip.Name)" }
}
Invoke-BuildStep "$t\aapt.exe" dump badging $output

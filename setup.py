"""Prepare the Windows Android toolchain and offline Mandarin model for build.ps1."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile
import shutil

root = Path(__file__).resolve().parent / ".build"
root.mkdir(exist_ok=True)


def fetch(name, url, expected, destination=None):
    path = root / name
    if not path.is_file() or sha256(path.read_bytes()).hexdigest() != expected:
        print("Downloading", name, flush=True)
        temp = path.with_suffix(path.suffix + ".partial")
        with urlopen(url, timeout=120) as response, temp.open("wb") as output:
            shutil.copyfileobj(response, output)
        if sha256(temp.read_bytes()).hexdigest() != expected:
            raise ValueError(f"SHA-256 mismatch: {name}")
        temp.replace(path)
    if destination is not None:
        with ZipFile(path) as archive:
            archive.extractall(root / destination)
    print("Verified", name)


fetch("tools.zip", "https://dl.google.com/android/repository/build-tools_r35_windows.zip",
      "5753c679a1b90bcf6fbc9945a2ce39dfb9e74f1df0831a1e1866ae5b594326f0", ".")
fetch("platform.zip", "https://dl.google.com/android/repository/platform-35_r02.zip",
      "0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0", "sdk")
fetch("vosk.aar", "https://repo.maven.apache.org/maven2/com/alphacephei/vosk-android/0.3.75/vosk-android-0.3.75.aar",
      "ab2f8b91ac8051561aa325546b35fed9a68b36b8121bac5c6fb927525c4adfad", "vosk")
fetch("android-jna.aar", "https://repo.maven.apache.org/maven2/net/java/dev/jna/jna/5.18.1/jna-5.18.1.aar",
      "7f053e3ec99e14dd71259c82c1c8a02738d64a13c31226b2acc170f3060951e0", "jna")
fetch("model.zip", "https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip",
      "3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba")

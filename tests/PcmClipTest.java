package fun.sunnyblocks.island;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.zip.ZipFile;
import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import java.io.BufferedInputStream;

public class PcmClipTest {
    public static void main(String[] args) throws Exception {
        int frames=0;
        try(ZipFile apk=new ZipFile(args[0])) {
            for(int i=0;i<156;i++) {
                String path="assets/voice/"+i+".wav";
                if(apk.getEntry(path)==null)throw new AssertionError("Missing exact path: "+path);
                byte[] samples;
                try(InputStream file=apk.getInputStream(apk.getEntry(path))) {
                    samples=PcmClip.read(file);
                    if(file.read()!=-1)throw new AssertionError(path);
                }
                try(AudioInputStream ref=AudioSystem.getAudioInputStream(
                    new BufferedInputStream(apk.getInputStream(apk.getEntry(path))))) {
                    AudioFormat format=ref.getFormat();
                    if(format.getChannels()!=1||format.getSampleRate()!=PcmClip.RATE||
                       format.getSampleSizeInBits()!=16||format.isBigEndian()||
                       !AudioFormat.Encoding.PCM_SIGNED.equals(format.getEncoding())||
                       !Arrays.equals(samples,ref.readAllBytes()))throw new AssertionError(path);
                }
                int peak=0;
                for(int n=0;n<samples.length;n+=2)
                    peak=Math.max(peak,Math.abs((samples[n]&255)|(samples[n+1]<<8)));
                if(peak<1000)throw new AssertionError("Silent "+path);
                frames+=samples.length/2;
            }
        }
        try {
            PcmClip.read(new ByteArrayInputStream(new byte[44]));
            throw new AssertionError("Invalid header accepted");
        } catch(IOException expected) {}
        System.out.println("All 156 APK clips match Java Sound PCM, non-silent samples: "+frames);
    }
}

package fun.sunnyblocks.island;

import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

final class PcmClip {
    static final int RATE = 16000;

    // All bundled clips are canonical PCM WAV, mono, signed 16-bit little-endian.
    static byte[] read(InputStream input) throws IOException {
        DataInputStream in=new DataInputStream(input);
        byte[] header=new byte[44];
        in.readFully(header);
        ByteBuffer h=ByteBuffer.wrap(header).order(ByteOrder.LITTLE_ENDIAN);
        int size=h.getInt(40);
        if(h.getInt(0)!=0x46464952 || h.getInt(8)!=0x45564157 || h.getInt(12)!=0x20746d66 ||
           h.getInt(16)!=16 || h.getShort(20)!=1 || h.getShort(22)!=1 || h.getInt(24)!=RATE ||
           h.getShort(34)!=16 || h.getInt(36)!=0x61746164 || size<=0 || size>RATE*2*15 || size%2!=0)
            throw new IOException("Unexpected voice clip format");
        byte[] samples=new byte[size];
        in.readFully(samples);
        return samples;
    }
}

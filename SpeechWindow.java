package fun.sunnyblocks.island;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;

// Each window starts after the local acknowledgement. No rolling pre-wake audio.
final class SpeechWindow {
    static final int RATE=16000;
    private final short[] samples=new short[8*RATE];
    private int used,first=-1,last,voiced;
    private boolean finished;

    boolean add(short[] block,int count){
        if(finished)return false;
        int n=Math.min(count,samples.length-used);
        System.arraycopy(block,0,samples,used,n);
        long energy=0;
        for(int i=0;i<n;i++)energy+=(long)block[i]*block[i];
        if(energy>180L*180*n){
            if(first<0)first=used;
            last=used+n;
            voiced+=n;
        }
        used+=n;
        finished=used==samples.length || (first<0 ? used>=4*RATE : used-last>=RATE*9/10);
        return finished;
    }

    byte[] wav(){
        if(voiced<RATE/5)return null;
        int start=Math.max(0,first-RATE/5),end=Math.min(used,last+RATE/5);
        int bytes=(end-start)*2;
        ByteBuffer out=ByteBuffer.allocate(44+bytes).order(ByteOrder.LITTLE_ENDIAN);
        out.putInt(0x46464952).putInt(bytes+36).putInt(0x45564157).putInt(0x20746d66);
        out.putInt(16).putShort((short)1).putShort((short)1).putInt(RATE).putInt(2*RATE);
        out.putShort((short)2).putShort((short)16).putInt(0x61746164).putInt(bytes);
        out.asShortBuffer().put(samples,start,end-start);
        return out.array();
    }

    void clear(){Arrays.fill(samples,(short)0);}
}

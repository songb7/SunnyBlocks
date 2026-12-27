package fun.sunnyblocks.island;
import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.os.SystemClock;
import android.util.Base64;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView game;
    private VoiceInput voice;
    private CloudTalk cloud;
    private final ExecutorService playback=Executors.newSingleThreadExecutor();
    private volatile int generation;
    private boolean foreground;
    private int pending = -1;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        game = new WebView(this);
        if(getPackageName().equals("fun.sunnyblocks.island.bailian")){
            cloud=new CloudTalk(this,game);
            game.addJavascriptInterface(cloud,"IslandCloud");
        }
        voice = new VoiceInput(this,game,cloud);
        setContentView(game);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        game.addJavascriptInterface(new Object(){
            @JavascriptInterface public void listen(int token){
                runOnUiThread(() -> {
                    if(isDestroyed() || pending>=0) return;
                    if(!foreground){voice.event(token,"cancel","");return;}
                    if(hasMic()) voice.start(token);
                    else {
                        pending=token;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},1);
                    }
                });
            }
            @JavascriptInterface public void cancel(){
                runOnUiThread(() -> {pending=-1;voice.cancel();});
            }
            @JavascriptInterface public void speak(int id,int sequence){
                runOnUiThread(() -> {
                    if(!foreground||isDestroyed())return;
                    int ticket=++generation;
                    playback.execute(() -> playLine(id,sequence,ticket));
                });
            }
            @JavascriptInterface public void quiet(){
                runOnUiThread(() -> generation++);
            }
            @JavascriptInterface public String pcmData(int id){
                try{return Base64.encodeToString(readClip(id),Base64.NO_WRAP);}
                catch(IOException e){return "";}
            }
            @JavascriptInterface public int mediaVolume(){
                AudioManager manager=getSystemService(AudioManager.class);
                if(manager==null)return -1;
                int max=manager.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                if(max<=0)return -1;
                return Math.round(100f*manager.getStreamVolume(AudioManager.STREAM_MUSIC)/max);
            }
        },"IslandVoice");
        game.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
        });
        game.loadUrl("file:///android_asset/index.html");
    }
    private byte[] readClip(int id) throws IOException {
        if(id==-1&&cloud!=null)return cloud.audio();
        try(InputStream file=getAssets().open("voice/"+id+".wav")){
            return PcmClip.read(file);
        }
    }
    private void notifyGame(int ticket,String script){
        runOnUiThread(() -> {
            if(ticket==generation&&foreground&&!isDestroyed())game.evaluateJavascript(script,null);
        });
    }
    private void playLine(int id,int sequence,int ticket){
        if(ticket!=generation)return;
        AudioTrack track=null;
        String error="录音读取失败";
        try{
            byte[] pcm=readClip(id);
            int rate=id==-1?24000:PcmClip.RATE;
            if(ticket!=generation)return;
            error="音轨初始化失败";
            track=new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(new AudioFormat.Builder()
                    .setSampleRate(rate)
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setTransferMode(AudioTrack.MODE_STATIC)
                .setBufferSizeInBytes(pcm.length).build();
            error="音轨写入失败";
            if(track.write(pcm,0,pcm.length)!=pcm.length)throw new IOException();
            if(ticket!=generation)return;
            error="音轨启动失败";
            track.play();
            int frames=pcm.length/2;
            long deadline=SystemClock.elapsedRealtime()+1000+frames*1000L/rate;
            error="音轨播放超时";
            boolean routed=false;
            while(ticket==generation){
                int position=track.getPlaybackHeadPosition();
                if(position>=frames)break;
                if(SystemClock.elapsedRealtime()>deadline)throw new IOException();
                if(position>=rate/10&&!routed){
                    routed=true;
                    try{reportOutput(track.getRoutedDevice(),sequence,ticket);}
                    catch(SecurityException ignored){/* Routing is optional for playback. */}
                }
                SystemClock.sleep(20);
            }
        }catch(IOException|RuntimeException e){
            notifyGame(ticket,"spoken("+sequence+",false,'"+error+"')");
            return;
        }finally{
            if(track!=null)track.release();
        }
        if(ticket==generation)
            notifyGame(ticket,"spoken("+sequence+",true)");
    }
    private void reportOutput(AudioDeviceInfo output,int sequence,int ticket){
        if(output==null)return;
        String label;
        switch(output.getType()){
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER: label="扬声器";break;
            case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
            case AudioDeviceInfo.TYPE_BLE_HEADSET:
            case AudioDeviceInfo.TYPE_BLE_SPEAKER: label="蓝牙设备";break;
            case AudioDeviceInfo.TYPE_WIRED_HEADSET:
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
            case AudioDeviceInfo.TYPE_USB_HEADSET: label="耳机";break;
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE: label="听筒";break;
            default: label="其他音频设备";
        }
        notifyGame(ticket,"audioOutput("+sequence+",'"+label+"')");
    }
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
    @Override public void onBackPressed(){
        game.evaluateJavascript("typeof goBack==='function' && goBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }
    private boolean hasMic(){
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;
    }
    private void continueListening(){
        if(pending<0 || !foreground) return;
        int token=pending;
        pending=-1;
        voice.start(token);
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code!=1 || pending<0)return;
        if(hasMic())continueListening();
        else {
            voice.event(pending,"denied","");
            pending=-1;
        }
    }
    @Override protected void onActivityResult(int code,int result,android.content.Intent data){
        super.onActivityResult(code,result,data);
        if(code==CloudTalk.UNLOCK&&cloud!=null)cloud.unlocked(result==RESULT_OK);
    }
    protected void onPause(){
        foreground=false;
        if(cloud!=null)cloud.pause();
        generation++;
        voice.cancel();
        game.onPause();
        super.onPause();
    }
    protected void onResume(){
        super.onResume();
        foreground=true;
        game.onResume();
        if(hasMic())continueListening();
        game.evaluateJavascript("if(typeof resumeVoice==='function')resumeVoice()",null);
    }
    protected void onDestroy(){
        generation++;
        playback.shutdownNow();
        if(cloud!=null)cloud.close();
        voice.close();
        game.destroy();
        super.onDestroy();
    }
}

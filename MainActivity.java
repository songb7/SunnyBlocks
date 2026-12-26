package fun.sunnyblocks.island;
import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.MediaPlayer;
import java.io.IOException;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;

public class MainActivity extends Activity {
    private WebView game;
    private VoiceInput voice;
    private MediaPlayer player;
    private boolean foreground;
    private int pending = -1;
    public void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        game = new WebView(this);
        voice = new VoiceInput(this,game);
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
                runOnUiThread(() -> playLine(id,sequence));
            }
            @JavascriptInterface public void quiet(){
                runOnUiThread(() -> stopLine());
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
    private void stopLine(){
        if(player!=null){
            player.release();
            player=null;
        }
    }
    private void endLine(MediaPlayer source,int sequence,boolean played){
        if(source!=player)return;
        stopLine();
        if(foreground&&!isDestroyed())
            game.evaluateJavascript("spoken("+sequence+","+played+")",null);
    }
    private void playLine(int id,int sequence){
        if(!foreground||isDestroyed())return;
        stopLine();
        try(AssetFileDescriptor fd=getAssets().openFd("voice/"+id+".wav")){
            player=new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            player.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());
            player.setOnCompletionListener(p -> endLine(p,sequence,true));
            player.setOnErrorListener((p,what,extra) -> {endLine(p,sequence,false);return true;});
            player.setOnPreparedListener(p -> {
                if(p!=player||!foreground)return;
                try{p.start();}
                catch(IllegalStateException e){endLine(p,sequence,false);return;}
                game.postDelayed(() -> reportOutput(p,sequence),150);
            });
            player.prepareAsync();
        }catch(IOException|RuntimeException error){
            endLine(player,sequence,false);
        }
    }
    private void reportOutput(MediaPlayer source,int sequence){
        if(source!=player||!foreground||isDestroyed()||android.os.Build.VERSION.SDK_INT<28)return;
        AudioDeviceInfo output=source.getRoutedDevice();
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
        game.evaluateJavascript("audioOutput("+sequence+",'"+label+"')",null);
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
    protected void onPause(){
        foreground=false;
        stopLine();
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
        voice.close();
        game.destroy();
        super.onDestroy();
    }
}

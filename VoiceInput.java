package fun.sunnyblocks.island;

import android.app.Activity;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.webkit.WebView;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;
import java.io.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

final class VoiceInput {
    private static final int RATE = 16000;
    private final Activity owner;
    private final WebView game;
    private final CloudTalk cloud;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile int current = -1;
    private Model model;
    private String grammar;

    VoiceInput(Activity owner, WebView game,CloudTalk cloud) {
        this.owner=owner;
        this.game=game;
        this.cloud=cloud;
    }

    void event(int token, String type, String text) {
        if (!owner.isDestroyed()) game.evaluateJavascript(
            "voiceEvent("+token+","+JSONObject.quote(type)+","+JSONObject.quote(text)+")",null);
    }

    private void publish(int token, String type, String text) {
        owner.runOnUiThread(() -> {
            if (current!=token) return;
            if(cloud!=null){
                if(type.equals("result"))cloud.localResult(text);
                else if(!type.equals("ready"))cloud.disable();
            }
            if (!type.equals("ready") && !type.equals("result")) current=-1;
            event(token,type,text);
        });
    }

    void cancel() {
        if(cloud!=null)cloud.cancelTurn();
        int token=current;
        current=-1;
        if(token>=0) event(token,"cancel","");
    }

    void start(int token) {
        cancel();
        current=token;
        worker.execute(() -> {
            try {
                if(model==null) prepare();
                if(current!=token)return;
                try (Recognizer recognizer=new Recognizer(model,RATE,grammar)) {
                    recognize(token,recognizer);
                }
            } catch(SecurityException denied) {
                publish(token,"denied","");
            } catch(Exception | LinkageError failure) {
                publish(token,"error","");
            }
        });
    }

    private void prepare() throws IOException {
        File parent=owner.getNoBackupFilesDir();
        File dir=new File(parent,"vosk-model-small-cn-0.22");
        File ready=new File(dir,".complete");
        if(!ready.exists()){
            String root=dir.getCanonicalPath()+File.separator;
            try(ZipInputStream zip=new ZipInputStream(owner.getAssets().open("model.zip"))){
                byte[] buf=new byte[65536];
                for(ZipEntry entry;(entry=zip.getNextEntry())!=null;){
                    if(entry.isDirectory())continue;
                    File file=new File(parent,entry.getName());
                    if(!file.getCanonicalPath().startsWith(root))throw new IOException("Bad model path");
                    File folder=file.getParentFile();
                    if(!folder.isDirectory()&&!folder.mkdirs())throw new IOException("Cannot create model folder");
                    try(FileOutputStream out=new FileOutputStream(file)){
                        for(int n;(n=zip.read(buf))!=-1;)out.write(buf,0,n);
                    }
                }
            }
            if(!ready.createNewFile())throw new IOException("Cannot finish model");
        }
        try(BufferedReader r=new BufferedReader(new InputStreamReader(owner.getAssets().open("commands.json"),"UTF-8"))){
            grammar=r.readLine();
        }
        model=new Model(dir.getAbsolutePath());
    }

    private void recognize(int token, Recognizer recognizer) throws Exception {
        int channel=AudioFormat.CHANNEL_IN_MONO,format=AudioFormat.ENCODING_PCM_16BIT;
        int size=AudioRecord.getMinBufferSize(RATE,channel,format);
        if(size<=0)throw new IOException("Audio format unavailable");
        AudioRecord mic=new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,RATE,channel,format,Math.max(size*2,16000));
        try{
            if(current!=token)return;
            mic.startRecording();
            if(mic.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IOException("No microphone");
            publish(token,"ready","");
            short[] samples=new short[1600];
            boolean capturing=false;
            while(current==token){
                // A read already in progress when the acknowledgement ends stays local.
                SpeechWindow window=cloud==null?null:cloud.recording();
                int count=mic.read(samples,0,samples.length);
                if(count<0)throw new IOException("Microphone unavailable");
                if(window!=null){
                    if(count>0)cloud.consume(window,samples,count);
                    capturing=true;
                    continue;
                }
                if(capturing){recognizer.reset();capturing=false;}
                if(count>0&&recognizer.acceptWaveForm(samples,count)){
                    String text=new JSONObject(recognizer.getResult()).optString("text");
                    if(!text.isEmpty())publish(token,"result",text);
                }
            }
        }finally{
            mic.release();
        }
    }

    void close(){
        current=-1;
        worker.execute(() -> {if(model!=null)model.close();});
        worker.shutdown();
    }
}

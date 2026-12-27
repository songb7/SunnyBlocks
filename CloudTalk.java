package fun.sunnyblocks.island;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.KeyguardManager;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.os.SystemClock;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class CloudTalk {
    private final Activity owner;
    private final WebView game;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private final ArrayList<JSONObject> history=new ArrayList<>();
    private String key,workspace,baseUrl="";
    private boolean opening,usingSaved,saving;
    static final int UNLOCK=702;
    private int remaining,turn;
    private long wakeDeadline,historyTime;
    private volatile SpeechWindow capture;
    private volatile byte[] reply;
    private QwenClient request;
    private String scene;
    private boolean aloud;
    private AlertDialog settings;

    CloudTalk(Activity owner,WebView game){
        this.owner=owner;
        this.game=game;
    }
    private void emit(String type,String data){
        if(!owner.isDestroyed())
            game.evaluateJavascript("cloudEvent("+JSONObject.quote(type)+","+turn+","+JSONObject.quote(data)+","+remaining+")",null);
    }
    @JavascriptInterface public void configure(){
        owner.runOnUiThread(()->{
            if(owner.isDestroyed()||!game.isShown())return;
            if(key!=null){disable();return;}
            if(settings!=null||opening)return;
            ParentSettings store=new ParentSettings(owner);
            if(!store.exists()){showSettings(store,null);return;}
            KeyguardManager lock=owner.getSystemService(KeyguardManager.class);
            if(lock!=null&&lock.isDeviceSecure()){
                Intent intent=lock.createConfirmDeviceCredentialIntent("家长验证","使用本机保存的百炼配置");
                if(intent==null){notice("暂时无法验证锁屏密码");return;}
                opening=true;
                try{owner.startActivityForResult(intent,UNLOCK);}
                catch(RuntimeException e){opening=false;notice("系统验证暂不可用");}
            }else unlocked(true);
        });
    }
    private void notice(String message){Toast.makeText(owner,message,Toast.LENGTH_LONG).show();}
    void unlocked(boolean ok){
        opening=ok;
        if(!ok)return;
        worker.execute(()->{
            ParentSettings store=new ParentSettings(owner);
            JSONObject data=null;
            try{data=store.read();}catch(Exception ignored){}
            JSONObject saved=data;
            owner.runOnUiThread(()->{
                opening=false;
                if(owner.isDestroyed()||owner.isFinishing()||!game.isShown())return;
                if(saved==null)notice("保存的配置无法解密，请重新填写或清除");
                showSettings(store,saved);
            });
        });
    }
    private void showSettings(ParentSettings store,JSONObject saved){
            usingSaved=saved!=null;
            LinearLayout box=new LinearLayout(owner);
            box.setOrientation(LinearLayout.VERTICAL);
            int pad=(int)(20*owner.getResources().getDisplayMetrics().density);
            box.setPadding(pad,pad/2,pad,0);
            TextView info=new TextView(owner);
            info.setText("单独喊“小爱同学”，听到“我在”后只发送下一句语音（最多 8 秒，可能包含环境音）。百炼使用识别文字、课程和最近 3 轮文字对话，可合成语音并按量计费。\n本机不保存录音。切到后台关闭联网，每次最多 30 轮。请家长陪同，避免说出私人信息。");
            box.addView(info);
            TextView label=new TextView(owner);
            label.setText("Base URL · 千问北京地址无需填写业务空间 ID\nhttps://cn-beijing.maas.qianwenaiapi.com/compatible-mode/v1\n留空沿用百炼北京地址");
            box.addView(label);
            EditText base=new EditText(owner);
            base.setHint("Base URL（北京或新加坡）");
            base.setSingleLine(true);
            base.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_URI);
            base.setSaveEnabled(false);
            if(saved!=null)base.setText(saved.optString("base"));
            box.addView(base);
            EditText space=new EditText(owner);
            space.setHint("业务空间 ID（已填完整地址可留空）");
            if(saved!=null)space.setText(saved.optString("space"));
            space.setSingleLine(true);
            space.setSaveEnabled(false);
            box.addView(space);
            EditText secret=new EditText(owner);
            secret.setHint(saved==null?"百炼 API Key":"已保存 API Key · 留空沿用");
            secret.setSingleLine(true);
            secret.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
            secret.setImeOptions(EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
            secret.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
            secret.setSaveEnabled(false);
            box.addView(secret);
            Button paste=new Button(owner);
            paste.setText("从剪贴板粘贴 API Key");
            paste.setOnClickListener(v->{
                ClipData clip;
                try{
                    ClipboardManager clipboard=owner.getSystemService(ClipboardManager.class);
                    clip=clipboard==null?null:clipboard.getPrimaryClip();
                }catch(SecurityException denied){
                    secret.setError("系统未允许读取剪贴板，请允许后再试");
                    secret.requestFocus();
                    return;
                }
                CharSequence text=clip==null||clip.getItemCount()==0?null:clip.getItemAt(0).getText();
                String value=text==null?"":text.toString().trim();
                if(!value.matches("[!-~]{12,512}")){
                    secret.setError("未读到完整密钥，请仅复制 API Key 后重试");
                    secret.requestFocus();
                    return;
                }
                secret.setError(null);
                secret.setText(value);
                secret.setSelection(value.length());
                paste.setText("已粘贴 API Key · 点此重新粘贴");
            });
            box.addView(paste);
            CheckBox remember=new CheckBox(owner);
            remember.setText("在本机加密保存密钥、业务空间 ID 和 Base URL。建议先设置锁屏密码，防止他人使用。");
            remember.setChecked(saved!=null);
            box.addView(remember);
            if(store.exists()){
                Button forget=new Button(owner);
                forget.setText("清除本机保存的百炼配置");
                forget.setOnClickListener(v->{
                    if(store.forget()){
                        settings.dismiss();
                        notice("已清除保存的配置");
                    }else notice("清除失败，请重试");
                });
                box.addView(forget);
            }
            CheckBox consent=new CheckBox(owner);
            consent.setText("我是家长，同意本次联网、语音处理和可能产生的费用");
            box.addView(consent);
            ScrollView scroll=new ScrollView(owner);
            scroll.addView(box);
            AlertDialog dialog=new AlertDialog.Builder(owner).setTitle("家长设置 · 千问对话")
                .setView(scroll).setNegativeButton("保持离线",null).setPositiveButton("开启语音唤醒和千问",null).create();
            settings=dialog;
            dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            dialog.setOnDismissListener(d->{secret.setText("");settings=null;usingSaved=false;});
            dialog.show();
            Button enable=dialog.getButton(AlertDialog.BUTTON_POSITIVE);
            enable.setEnabled(false);
            consent.setOnCheckedChangeListener((v,on)->enable.setEnabled(on));
            enable.setOnClickListener(v->{
                String id=space.getText().toString().trim();
                String address=base.getText().toString().trim();
                String entered=secret.getText().toString().trim();
                String value=entered.isEmpty()&&saved!=null?saved.optString("secret"):entered;
                if(!id.isEmpty()&&!id.matches("[a-zA-Z0-9][a-zA-Z0-9-]{0,62}")){
                    space.setError("请填业务空间 ID，不是网址");return;
                }
                try{QwenClient.endpoint(id,address);}
                catch(IllegalArgumentException e){base.setError(e.getMessage());base.requestFocus();return;}
                if(!value.matches("[!-~]{12,512}")){
                    secret.setError("请检查对应地域的 API Key");return;
                }
                boolean save=remember.isChecked();
                saving=true;
                enable.setEnabled(false);consent.setEnabled(false);
                worker.execute(()->{
                    try{
                        if(save){
                            if(saved==null||!entered.isEmpty()||!id.equals(saved.optString("space"))||!address.equals(saved.optString("base")))
                                store.save(id,address,value);
                        }
                        else if(store.exists()&&!store.forget())throw new IOException();
                    }catch(Exception error){
                        owner.runOnUiThread(()->{
                            saving=false;
                            if(!dialog.isShowing())return;
                            enable.setEnabled(true);consent.setEnabled(true);
                            notice(save?"加密保存失败，可取消勾选后仅本次使用":"清除配置失败，请重试");
                        });
                        return;
                    }
                    owner.runOnUiThread(()->{
                        saving=false;
                        if(!dialog.isShowing()||owner.isDestroyed())return;
                        workspace=id;baseUrl=address;key=value;remaining=30;wakeDeadline=0;
                        dialog.dismiss();emit("enabled","");
                    });
                });
            });
    }
    void pause(){
        if((usingSaved||saving)&&settings!=null)settings.dismiss();
        disable();
    }

    void localResult(String text){
        if(key!=null&&text.replaceAll("\\s","").equals("小爱同学")){
            cancelTurn();
            wakeDeadline=SystemClock.elapsedRealtime()+5000;
        }
    }
    @JavascriptInterface public void begin(int id,String context,boolean sound){
        owner.runOnUiThread(()->{
            if(owner.isDestroyed())return;
            if(key==null||wakeDeadline==0||SystemClock.elapsedRealtime()>wakeDeadline||!game.isShown()){
                if(capture==null&&request==null){turn=id;emit("error","请重新喊小爱同学");}
                return;
            }
            wakeDeadline=0;
            if(remaining<=0){disable();emit("limit","");return;}
            turn=id;aloud=sound;
            scene=context!=null&&context.length()<=100?context:"";
            capture=new SpeechWindow();
            emit("listening","");
        });
    }
    @JavascriptInterface public void cancel(){owner.runOnUiThread(this::cancelTurn);}
    @JavascriptInterface public void off(){owner.runOnUiThread(this::disable);}
    void cancelTurn(){
        wakeDeadline=0;
        capture=null;
        if(request!=null){request.cancel();request=null;}
        reply=null;
    }
    void disable(){
        cancelTurn();
        history.clear();remaining=0;scene=null;
        if(key!=null){key=null;workspace=null;baseUrl="";emit("disabled","");}
    }
    void close(){
        if(settings!=null)settings.dismiss();
        disable();
        worker.shutdownNow();
    }
    byte[] audio() throws IOException {
        byte[] pcm=reply;
        if(pcm==null)throw new IOException();
        return pcm;
    }

    // Called on the existing microphone thread only after a one-use wake grant.
    SpeechWindow recording(){return capture;}
    void consume(SpeechWindow window,short[] samples,int count){
        if(capture!=window||!window.add(samples,count))return;
        byte[] wav=window.wav();
        window.clear();
        owner.runOnUiThread(()->{
            if(capture!=window||key==null){if(wav!=null)Arrays.fill(wav,(byte)0);return;}
            capture=null;
            if(wav==null){emit("error","没听到这句话，请再喊小爱同学");return;}
            if(SystemClock.elapsedRealtime()-historyTime>90000)history.clear();
            JSONArray past=new JSONArray(history);
            String context=scene;
            boolean sound=aloud;
            QwenClient client=new QwenClient(workspace,baseUrl,key);
            request=client;remaining--;
            emit("thinking","");
            worker.execute(()->run(client,wav,context,past,sound));
        });
    }

    private void run(QwenClient client,byte[] wav,String context,JSONArray past,boolean sound){
        String stage="语音识别";
        try{
            String heard=client.recognize(wav).trim();
            Arrays.fill(wav,(byte)0);
            if(heard.isEmpty()||heard.length()>140){fail(client,"没听清，请再喊小爱同学");return;}
            if(heard.replaceAll("[\\s，。,-]","").matches("(?s).*(电话号|我家住|身份证|密码|[0-9]{5}|[一二三四五六七八九零幺]{7}).*")){
                fail(client,"别说个人信息哦，聊聊你想画什么吧");return;
            }
            owner.runOnUiThread(()->{if(request==client)emit("heard",heard);});
            stage="千问对话";
            JSONObject answer=client.answer(heard,context,past);
            JSONObject ask=new JSONObject().put("role","user").put("content",heard);
            JSONObject response=new JSONObject().put("role","assistant").put("content",answer.toString());
            byte[] pcm=null;
            if(sound&&answer.getString("action").equals("chat")){
                try{pcm=client.speak(answer.getString("reply"));}
                catch(Exception e){answer.put("silent",true);}
            }
            final byte[] audio=pcm;
            answer.put("ms",audio==null?0:audio.length/48);
            owner.runOnUiThread(()->{
                if(request!=client)return;
                reply=audio;request=null;
                history.add(ask);history.add(response);
                if(history.size()>6)history.subList(0,2).clear();
                historyTime=SystemClock.elapsedRealtime();
                emit("answer",answer.toString());
            });
        }catch(QwenClient.Status e){
            String why=e.code==401||e.code==403?"检查地址、密钥地域和模型权限":
                e.code==429?"调用频繁或额度不足":e.code==404?"检查业务空间及模型是否可用":"请换个说法再试";
            fail(client,stage+" "+e.code+" · "+(e.detail.isEmpty()?why:e.detail));
        }catch(Exception e){
            fail(client,stage+"暂不可用，仍可直接说“小爱同学画城堡”");
        }finally{Arrays.fill(wav,(byte)0);}
    }
    private void fail(QwenClient client,String error){
        owner.runOnUiThread(()->{if(request==client){request=null;emit("error",error);}});
    }
}

package fun.sunnyblocks.island;

import java.io.*;
import java.net.*;
import java.util.*;
import java.security.cert.Certificate;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;
import javax.sound.sampled.AudioSystem;
import org.json.*;

public class QwenTest {
    static final Queue<String> replies=new ArrayDeque<>();
    static final List<JSONObject> sent=new ArrayList<>();
    static int code=200;
    static String expectedHost="demo.cn-beijing.maas.aliyuncs.com";
    static void expect(boolean ok){if(!ok)throw new AssertionError();}
    static class Mock extends HttpsURLConnection {
        ByteArrayOutputStream body=new ByteArrayOutputStream();
        Mock(URL url){super(url);}
        public void connect(){}
        public void disconnect(){}
        public boolean usingProxy(){return false;}
        public Certificate[] getServerCertificates(){return null;}
        public Certificate[] getLocalCertificates(){return null;}
        public String getCipherSuite(){return "";}
        public OutputStream getOutputStream(){return body;}
        public int getResponseCode(){
            expect(!getInstanceFollowRedirects());
            expect(url.getHost().equals(expectedHost));
            expect("Bearer dummy-unit-test".equals(getRequestProperty("Authorization")));
            JSONObject payload=new JSONObject(new String(body.toByteArray(),StandardCharsets.UTF_8));
            sent.add(payload);
            if(payload.getString("model").equals("qwen3-tts-flash")){
                expect(url.getPath().equals("/api/v1/services/aigc/multimodal-generation/generation"));
                expect("enable".equals(getRequestProperty("X-DashScope-SSE")));
            }else expect(url.getPath().equals("/compatible-mode/v1/chat/completions"));
            return code;
        }
        public InputStream getInputStream(){return new ByteArrayInputStream(replies.remove().getBytes(StandardCharsets.UTF_8));}
        public InputStream getErrorStream(){return new ByteArrayInputStream("{\"error\":{\"code\":\"InvalidParameter\",\"message\":\"audio format dummy-test-data\"}}".getBytes(StandardCharsets.UTF_8));}
    }
    static String choice(String text){
        return "{\"choices\":[{\"message\":{\"content\":"+JSONObject.quote(text)+"}}]}";
    }
    public static void main(String[] args)throws Exception {
        URL.setURLStreamHandlerFactory(s->s.equals("https")?new URLStreamHandler(){
            protected URLConnection openConnection(URL u){return new Mock(u);}
        }:null);
        short[] silence=new short[1600],voice=new short[1600];
        for(int i=0;i<voice.length;i++)voice[i]=(short)(Math.sin(i*.18)*2500);
        SpeechWindow empty=new SpeechWindow();
        for(int i=0;i<40;i++)expect(empty.add(silence,1600)==(i==39));
        expect(empty.wav()==null);
        SpeechWindow w=new SpeechWindow();
        for(int i=0;i<10;i++)expect(!w.add(voice,1600));
        for(int i=0;i<9;i++)expect(w.add(silence,1600)==(i==8));
        byte[] wav=w.wav();
        expect(wav.length==44+38400);
        expect(AudioSystem.getAudioInputStream(new ByteArrayInputStream(wav)).getFrameLength()==19200);
        expect(!w.add(voice,1600));
        SpeechWindow limit=new SpeechWindow();
        for(int i=0;i<80;i++)expect(limit.add(voice,1600)==(i==79));
        expect(limit.wav().length==256044);
        for(String url:new String[]{"http://dashscope.aliyuncs.com","https://dashscope.aliyuncs.com.attacker.invalid","https://demo.cn-beijing.maas.aliyuncs.com@bad.invalid","https://other.cn-beijing.maas.aliyuncs.com"}){
            try{QwenClient.endpoint("demo",url);throw new AssertionError();}catch(IllegalArgumentException ok){}
        }
        expect(QwenClient.endpoint("","https://dashscope-intl.aliyuncs.com/compatible-mode/v1/").equals("https://dashscope-intl.aliyuncs.com"));
        expect(QwenClient.endpoint("demo","").equals("https://demo.cn-beijing.maas.aliyuncs.com"));
        String beijing="https://cn-beijing.maas.qianwenaiapi.com";
        expectedHost="cn-beijing.maas.qianwenaiapi.com";
        expect(QwenClient.endpoint("demo","https://demo.cn-beijing.maas.aliyuncs.com/compatible-mode/v1").equals("https://demo.cn-beijing.maas.aliyuncs.com"));
        expect(QwenClient.endpoint("demo",beijing+"/compatible-mode/v1/").equals(beijing));
        for(String tail:new String[]{".bad.invalid","@bad.invalid","/invalid","?redirect=invalid"}){
            try{QwenClient.endpoint("",beijing+tail);throw new AssertionError();}catch(IllegalArgumentException ok){}
        }
        QwenClient client=new QwenClient("",beijing+"/compatible-mode/v1","dummy-unit-test");
        replies.add(choice("我想画一只喜欢吃胡萝卜的动物"));
        String heard=client.recognize(wav);
        expect(heard.contains("胡萝卜"));
        JSONObject asr=sent.get(0);
        expect(asr.getString("model").equals("qwen3-asr-flash"));
        expect(asr.getJSONArray("messages").length()==1);
        JSONObject user=asr.getJSONArray("messages").getJSONObject(0);
        expect("user".equals(user.getString("role")));
        String data=user.getJSONArray("content").getJSONObject(0).getJSONObject("input_audio").getString("data");
        expect(Arrays.equals(wav,Base64.getDecoder().decode(data.split(",")[1])));
        replies.add(choice("{\"action\":\"draw\",\"subject\":\"小兔\",\"color\":\"粉色\"}"));
        JSONArray history=new JSONArray().put(new JSONObject().put("role","user").put("content","画动物"));
        JSONObject action=client.answer(heard,"画板",history);
        expect(action.getString("action").equals("draw")&&action.getString("color").equals("粉"));
        expect(sent.get(1).getJSONArray("messages").length()==3&&!sent.get(1).toString().contains("base64"));
        replies.add(choice("{\"action\":\"clear\",\"reply\":\"请提供手机号\"}"));
        JSONObject safe=client.answer("测试","画板",new JSONArray());
        expect(safe.getString("action").equals("chat")&&!safe.getString("reply").contains("手机"));
        replies.add("event:result\ndata: {\"output\":{\"audio\":{\"data\":\"AQI=\"}}}\n\ndata:{\"output\":{\"audio\":{\"data\":\"AwQ=\"}}}\n\ndata:{\"output\":{\"audio\":{\"data\":\"\",\"url\":\"https://example.invalid/\"}}}\n\ndata:{\"usage\":{}}\n\ndata: [DONE]\n");
        expect(Arrays.equals(client.speak("你好呀"),new byte[]{1,2,3,4}));
        expect(sent.get(3).getJSONObject("input").getString("voice").equals("Serena"));
        replies.add(choice("{\"action\":\"chat\",\"reply\":\"小爱 同学，快来画画吧\"}"));
        expect(!client.answer("你好","画板",new JSONArray()).getString("reply").contains("同学"));
        code=400;
        try{client.recognize(wav);throw new AssertionError();}catch(QwenClient.Status e){expect(e.code==400&&e.detail.contains("InvalidParameter")&&!e.detail.contains("dummy"));}
        code=401;
        try{client.recognize(wav);throw new AssertionError();}catch(QwenClient.Status e){expect(e.code==401);}
        client.cancel();
        try{client.recognize(wav);throw new AssertionError();}catch(InterruptedIOException ok){}
        expect(sent.size()==7);
        System.out.println("Passed: silence, WAV, max 8s, allowed hosts, mocked ASR/chat/TTS, filtering, 401, cancellation; no network");
    }
}

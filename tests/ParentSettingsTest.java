package fun.sunnyblocks.island;

import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import org.json.JSONObject;

public class ParentSettingsTest {
    public static void main(String[] args)throws Exception{
        SecretKey key=KeyGenerator.getInstance("AES").generateKey();
        JSONObject sample=new JSONObject().put("space","sample-space").put("secret","dummy-test-value")
            .put("base","https://dashscope.aliyuncs.com/compatible-mode/v1");
        String encoded=ParentSettings.seal(key,sample);
        if(encoded.contains("dummy-test-value")||encoded.contains("sample-space")||encoded.contains("aliyuncs"))
            throw new AssertionError();
        JSONObject read=ParentSettings.open(key,encoded);
        for(String field:new String[]{"secret","space","base"})
            if(!sample.getString(field).equals(read.getString(field)))throw new AssertionError(field);
        System.out.println("Encrypted three-field round trip passed on test data");
    }
}

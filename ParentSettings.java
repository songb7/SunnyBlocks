package fun.sunnyblocks.island;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

final class ParentSettings {
    private static final String ALIAS="sunny.bailian.settings";
    private final SharedPreferences prefs;

    ParentSettings(Context context){
        prefs=context.getSharedPreferences("parent_settings",Context.MODE_PRIVATE);
    }
    boolean exists(){return prefs.contains("sealed");}
    boolean forget(){return prefs.edit().clear().commit();}

    private SecretKey key(boolean create)throws Exception{
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if(store.containsAlias(ALIAS))return (SecretKey)store.getKey(ALIAS,null);
        if(!create)throw new java.security.KeyStoreException();
        KeyGenerator gen=KeyGenerator.getInstance("AES","AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).build());
        return gen.generateKey();
    }
    static String seal(SecretKey key,JSONObject settings)throws Exception{
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,key);
        byte[] bytes=settings.toString().getBytes(StandardCharsets.UTF_8);
        try{
            return Base64.getEncoder().encodeToString(cipher.getIV())+"."+Base64.getEncoder().encodeToString(cipher.doFinal(bytes));
        }finally{Arrays.fill(bytes,(byte)0);}
    }
    static JSONObject open(SecretKey key,String blob)throws Exception{
        int split=blob.indexOf('.');
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,Base64.getDecoder().decode(blob.substring(0,split))));
        byte[] bytes=cipher.doFinal(Base64.getDecoder().decode(blob.substring(split+1)));
        try{return new JSONObject(new String(bytes,StandardCharsets.UTF_8));}
        finally{Arrays.fill(bytes,(byte)0);}
    }
    JSONObject read()throws Exception{return open(key(false),prefs.getString("sealed",""));}
    void save(String space,String base,String secret)throws Exception{
        JSONObject data=new JSONObject().put("space",space).put("base",base).put("secret",secret);
        String blob=seal(key(true),data);
        if(!prefs.edit().putString("sealed",blob).commit())throw new java.io.IOException();
    }
}

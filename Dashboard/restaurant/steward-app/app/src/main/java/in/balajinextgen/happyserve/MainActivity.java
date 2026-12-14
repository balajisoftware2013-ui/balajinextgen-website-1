package in.balajinextgen.happyserve;

import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.view.View;
import android.widget.*;
import android.content.Intent;
import android.graphics.Color;

public class MainActivity extends Activity {
 private static final String HOME="https://www.balajinextgen.in/Dashboard/restaurant/steward-app/steward-mobile.html";
 private WebView web;
 private LinearLayout root, error;
 private ProgressBar progress;
 private ValueCallback<Uri[]> upload;
 private boolean trusted(Uri u) { return "https".equals(u.getScheme()) && ("www.balajinextgen.in".equalsIgnoreCase(u.getHost()) || "balajinextgen.in".equalsIgnoreCase(u.getHost())) && (u.getPort()==-1 || u.getPort()==443); }
 @Override public void onCreate(Bundle state) {
  super.onCreate(state);
  getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  root=new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(Color.WHITE);
  root.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  setContentView(root);
  progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal); root.addView(progress,new LinearLayout.LayoutParams(-1,8));
  error=new LinearLayout(this);error.setOrientation(LinearLayout.VERTICAL);error.setPadding(32,32,32,32);error.setVisibility(View.GONE);root.addView(error);
  TextView msg=new TextView(this);msg.setText("HappyServe could not load. Check internet and try again.");error.addView(msg);
  Button retry=new Button(this);retry.setText("Retry");error.addView(retry);retry.setOnClickListener(v->{error.setVisibility(View.GONE);if(web!=null)web.loadUrl(HOME);else recreate();});
  try {web=new WebView(this);} catch(RuntimeException e){msg.setText("Android System WebView is unavailable. Enable or update it in device settings, then retry.");error.setVisibility(View.VISIBLE);progress.setVisibility(View.GONE);return;}
  root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER);s.setSupportMultipleWindows(false);
  CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(!r.isForMainFrame())return false; if(trusted(r.getUrl()))return false;Toast.makeText(MainActivity.this,"External link blocked",Toast.LENGTH_SHORT).show();return true;}
   @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){if(r.isForMainFrame())error.setVisibility(View.VISIBLE);}
   @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse e){if(r.isForMainFrame())error.setVisibility(View.VISIBLE);}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onProgressChanged(WebView v,int p){progress.setProgress(p);progress.setVisibility(p==100?View.GONE:View.VISIBLE);}
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){if(upload!=null)upload.onReceiveValue(null);upload=cb;try{startActivityForResult(p.createIntent(),42);return true;}catch(Exception e){upload=null;cb.onReceiveValue(null);return true;}}
  });
  if(state==null || web.restoreState(state)==null)web.loadUrl(HOME);
 }
 @Override protected void onActivityResult(int r,int c,Intent d){super.onActivityResult(r,c,d);if(r==42&&upload!=null){upload.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(c,d));upload=null;}}
 @Override protected void onSaveInstanceState(Bundle b){if(web!=null)web.saveState(b);super.onSaveInstanceState(b);}
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
 @Override protected void onDestroy(){if(upload!=null){upload.onReceiveValue(null);upload=null;}if(web!=null){web.destroy();web=null;}super.onDestroy();}
}

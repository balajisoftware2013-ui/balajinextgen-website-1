package in.balajinextgen.education;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onBackPressed() {
  getBridge().getWebView().evaluateJavascript("window.eduAppBack ? window.eduAppBack() : false", result -> { if (!"true".equals(result)) super.onBackPressed(); });
 }
}

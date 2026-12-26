// Port of GoServe ops/android/customer/app/src/main/java/in/goserve/customer/NoticeActionReceiver.kt (build/locked-design).
// A button on an alert (OK, Ready, I am coming ...): the server does it with the receipt that came in the message.
// A tap that failed says so and opens the app.
package expo.modules.goservestaffalert

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.widget.Toast

class NoticeActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val tag = intent.getStringExtra("tag")
    val pending = goAsync()
    Server.call(
      context,
      "notice_act_v1",
      Server.actBody(intent.getStringExtra("send"), intent.getStringExtra("receipt"), intent.getStringExtra("do"))
    ) { code ->
      if (code in 200..299) StaffAlert.answered(context, tag)
      else Handler(Looper.getMainLooper()).post {
        Toast.makeText(context, "Could not send it. Open the app.", Toast.LENGTH_LONG).show()
        RingService.stop(context, tag)
        try {
          context.packageManager.getLaunchIntentForPackage(context.packageName)
            ?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ?.let { context.startActivity(it) }
        } catch (e: Exception) {
          /* the card stays */
        }
      }
      pending.finish()
    }
  }
}

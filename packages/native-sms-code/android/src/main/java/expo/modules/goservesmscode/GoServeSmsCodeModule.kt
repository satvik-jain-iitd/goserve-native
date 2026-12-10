// The sign-in code from the SMS without typing (build guide section 3): Google's SMS User Consent API. When the code step opens,
// the app listens; when an SMS with a code arrives (within 5 minutes), Google's own sheet asks the user to allow this one
// message, and the app gets its text. No SMS permission, nothing read without the user's tap. The app then fills the boxes.
package expo.modules.goservesmscode

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat
import androidx.core.os.BundleCompat
import com.google.android.gms.auth.api.phone.SmsRetriever
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Status
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GoServeSmsCodeModule : Module() {
  private var waiting: Promise? = null
  private var receiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("GoServeSmsCode")

    /** Listen for one SMS. Its text once the user allows it; null on a refusal, after 5 minutes, or on stop. */
    AsyncFunction("listen") { promise: Promise ->
      finish(null)   // an older wait ends empty
      val context = appContext.reactContext
      if (context == null) { promise.resolve(null); return@AsyncFunction }
      waiting = promise
      val heard = object : BroadcastReceiver() {
        override fun onReceive(c: Context, intent: Intent) {
          if (intent.action != SmsRetriever.SMS_RETRIEVED_ACTION) return
          val extras = intent.extras
          val status = extras?.let { BundleCompat.getParcelable(it, SmsRetriever.EXTRA_STATUS, Status::class.java) }
          if (extras == null || status?.statusCode != CommonStatusCodes.SUCCESS) { finish(null); return }   // the 5 minutes ran out
          val ask = BundleCompat.getParcelable(extras, SmsRetriever.EXTRA_CONSENT_INTENT, Intent::class.java)
          val activity = appContext.currentActivity
          if (ask == null || activity == null) { finish(null); return }
          try { activity.startActivityForResult(ask, ASK) } catch (e: Exception) { finish(null) }
        }
      }
      receiver = heard
      try {
        ContextCompat.registerReceiver(context, heard, IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION), SmsRetriever.SEND_PERMISSION, null, ContextCompat.RECEIVER_EXPORTED)
        SmsRetriever.getClient(context).startSmsUserConsent(null).addOnFailureListener { finish(null) }
      } catch (e: Exception) {
        finish(null)
      }
    }

    Function("stop") {
      finish(null)
      null
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != ASK) return@OnActivityResult
      finish(if (payload.resultCode == Activity.RESULT_OK) payload.data?.getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE) else null)
    }

    OnDestroy { finish(null) }
  }

  private fun finish(text: String?) {
    receiver?.let { r -> try { appContext.reactContext?.unregisterReceiver(r) } catch (e: Exception) { /* gone */ } }
    receiver = null
    val p = waiting
    waiting = null
    p?.resolve(text)
  }

  private companion object {
    const val ASK = 7302
  }
}

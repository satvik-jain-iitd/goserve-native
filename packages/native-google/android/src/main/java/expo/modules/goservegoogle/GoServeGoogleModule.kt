// Sign in with Google through Android's own account sheet. Port of web's LauncherActivity.signInWithGoogle and PendingAsk
// (ops/android/customer, W6, ADR-029) at 62d2cf4: an ID token for the web client (the audience the auth server checks),
// a new nonce every ask, one ask at a time (a second tap while the sheet is open hears the same answer).
package expo.modules.goservegoogle

import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import android.app.Activity
import android.content.Intent
import android.provider.Settings
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class GoServeGoogleModule : Module() {
  private val waiting = mutableListOf<Promise>()
  // N-16b: no Google account on the phone: Android's own "add a Google account" opens; on the way back the sheet is asked once more.
  private var afterAdd: (() -> Unit)? = null
  private val addAccount = 0x6753   // this module's request code for the add-account screen

  private fun finish(answer: String) {
    val now = synchronized(waiting) { val l = waiting.toList(); waiting.clear(); l }
    now.forEach { it.resolve(answer) }
  }

  override fun definition() = ModuleDefinition {
    Name("GoServeGoogle")

    AsyncFunction("signIn") { webClientId: String, promise: Promise ->
      val first = synchronized(waiting) { waiting.add(promise); waiting.size == 1 }
      if (!first) return@AsyncFunction
      val activity = appContext.currentActivity
      if (activity == null || webClientId.isBlank()) { finish("failed"); return@AsyncFunction }
      ask(activity, webClientId, again = false)
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != addAccount) return@OnActivityResult
      val next = afterAdd
      afterAdd = null
      next?.invoke()
    }
  }

  /** One ask of the sheet. again: the ask after the add-account screen; a second "no account" is the answer. */
  private fun ask(activity: Activity, webClientId: String, again: Boolean) {
    val raw = GoogleAnswer.nonce()
    val option = GetSignInWithGoogleOption.Builder(webClientId).setNonce(GoogleAnswer.sha256Hex(raw)).build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    CoroutineScope(Dispatchers.Main).launch {
      val answer = try {
        val c = CredentialManager.create(activity).getCredential(activity, request).credential
        if (c is CustomCredential && c.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) GoogleAnswer.answer({ GoogleIdTokenCredential.createFrom(c.data).idToken }, raw) else "failed"
      } catch (e: NoCredentialException) {
        if (!again && openAddAccount(activity, webClientId)) return@launch
        GoogleAnswer.cause(e)
      } catch (e: GetCredentialException) {
        GoogleAnswer.cause(e)
      } catch (e: Exception) {
        "failed"
      }
      finish(answer)
    }
  }

  /** Android's add-account screen for Google accounts. False when the phone has none (then the answer stays "noaccount"). */
  private fun openAddAccount(activity: Activity, webClientId: String): Boolean = try {
    afterAdd = { appContext.currentActivity?.let { ask(it, webClientId, again = true) } ?: finish("noaccount") }
    activity.startActivityForResult(Intent(Settings.ACTION_ADD_ACCOUNT).putExtra(Settings.EXTRA_ACCOUNT_TYPES, arrayOf("com.google")), addAccount)
    true
  } catch (e: Exception) {
    afterAdd = null
    false
  }
}

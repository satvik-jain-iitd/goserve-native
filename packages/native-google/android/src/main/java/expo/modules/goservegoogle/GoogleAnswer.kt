// Port of web's GoogleAnswer.java (ops/android/customer, epic 1986, W6, ADR-029) at 62d2cf4: the rules of the Google
// sign-in answer. The app hears "token nonce" on success, or one cause word, so it can say what is true and the way out
// (rule 20): cancelled (the sheet was closed), noaccount (no Google account on this phone), noservices (no Google Play
// services), failed (anything else).
package expo.modules.goservegoogle

import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.GetCredentialUnsupportedException
import androidx.credentials.exceptions.NoCredentialException
import java.security.MessageDigest
import java.security.SecureRandom

object GoogleAnswer {
  fun cause(e: GetCredentialException): String = when (e) {
    is GetCredentialCancellationException -> "cancelled"
    is NoCredentialException -> "noaccount"
    is GetCredentialProviderConfigurationException, is GetCredentialUnsupportedException -> "noservices"
    else -> "failed"
  }

  /** A credential that cannot be read answers "failed"; it never closes the app. */
  fun answer(token: () -> String, rawNonce: String): String = try { token() + " " + rawNonce } catch (e: Exception) { "failed" }

  /** A new raw nonce for every ask: 32 random bytes as hex. Google signs its SHA-256; the app gives the raw one to the auth server. */
  fun nonce(): String { val b = ByteArray(32); SecureRandom().nextBytes(b); return b.joinToString("") { "%02x".format(it) } }

  fun sha256Hex(raw: String): String = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
}

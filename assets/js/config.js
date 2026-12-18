/* CivicPulse AI — site configuration.

   ⚠ The Gemini key below is shipped to every visitor's browser (it is also
   copied into CivicPulse-Next.html by build.mjs). Anyone who opens the page
   can read it. That is fine for a hackathon demo, but before a public launch:
     1. restrict the key in Google Cloud Console (HTTP referrer = your domain,
        API = Generative Language API only), and
     2. move Gemini calls behind a small server so the key never leaves it.
   To change the key, edit it here only — the chat assistant and the triage
   engine both read it from this file. A key typed into AI Settings overrides it. */
(function () {
  window.CP = window.CP || {};
  CP.CONFIG = {
    geminiKey: 'AQ.Ab8RN6Kv_udcybjxjaYRRHPGky8sh1fwW3SlZZ0p6GfCGmVe1g',
    /* Bump this when the key above changes so browsers that saved an older
       key in AI Settings switch to the new one once. */
    geminiKeyVersion: 2
  };
})();

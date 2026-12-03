/* Funnel → Supabase edge functions (no supabase-js needed; plain fetch).
 * submit-quiz: save the lead/quiz. complete-order: fake-paid provisioning (no real Stripe).
 */
window.API = (function () {
  const URL = "https://pixtozeghxwiidpnloih.supabase.co";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpeHRvemVnaHh3aWlkcG5sb2loIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI3MzgzNzgsImV4cCI6MjA5ODMxNDM3OH0.hJzlERAwXkbK8wV7R-NTcfa1YQ-TTk8R9nCM0Qdtblg";
  async function call(fn, body) {
    try {
      const r = await fetch(URL + "/functions/v1/" + fn, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": KEY, "Authorization": "Bearer " + KEY },
        body: JSON.stringify(body),
      });
      return await r.json();
    } catch (e) { return { error: String(e) }; }
  }
  function readCookie(name) {
    try {
      const parts = (document.cookie || "").split(";");
      for (const raw of parts) {
        const eq = raw.indexOf("=");
        if (eq <= 0) continue;
        if (raw.slice(0, eq).trim() === name) return decodeURIComponent(raw.slice(eq + 1).trim());
      }
    } catch (_) {}
    return "";
  }
  return {
    submitQuiz: (session) => call("submit-quiz", { session }),
    createSubscription: (p) => {
      const emAttr = readCookie("em_attr");
      const payload = emAttr && !p.email_attr ? { ...p, email_attr: emAttr } : p;
      return call("create-subscription", payload);
    }, // { plan_id, quiz_session_id }
    chargeUpsell: (p) => call("charge-upsell", p),             // { subscriptionId, checkoutToken, upsell_id }
    loginLink: (p) => call("login-link", p),                   // { subscriptionId, checkoutToken }
  };
})();

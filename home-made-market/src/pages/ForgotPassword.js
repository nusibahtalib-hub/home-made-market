import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api";
import PageShell from "../components/PageShell";
import { inputStyle, btnStyle, cardStyle } from "../components/formStyles";

const T = {
  title: ["Forgot your password?", "نسيت كلمة المرور؟"],
  sub: [
    "Enter the email you used for your shop and we will send you a link to choose a new password.",
    "أدخل البريد الذي سجّلت به متجرك وسنرسل لك رابطاً لاختيار كلمة مرور جديدة.",
  ],
  email: ["Email", "البريد الإلكتروني"],
  submit: ["Send reset link", "أرسل رابط إعادة التعيين"],
  busy: ["Sending…", "جارٍ الإرسال…"],
  sent: [
    "If this email is registered, a reset link is on its way. The link works for 1 hour.",
    "إذا كان هذا البريد مسجّلاً، فقد أُرسل إليه رابط إعادة التعيين. الرابط صالح لمدة ساعة.",
  ],
  failed: ["Something went wrong. Please try again.", "حدث خطأ. حاول مرة أخرى."],
  back: ["Back to login", "العودة إلى تسجيل الدخول"],
};

export default function ForgotPassword() {
  const ar = useSelector((s) => s.ui.lang === "ar");
  const t = (pair) => pair[ar ? 1 : 0];
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | failed

  const submit = (e) => {
    e.preventDefault();
    setStatus("sending");
    api
      .post("/sellers/forgot-password", { email: email.trim() })
      .then(() => setStatus("sent"))
      .catch(() => setStatus("failed"));
  };

  return (
    <PageShell title={t(T.title)}>
      <div style={{ ...cardStyle, maxWidth: 420, margin: "0 auto" }}>
        <h1 style={{ fontSize: 32, marginBottom: 6 }}>{t(T.title)}</h1>

        {status === "sent" ? (
          <p role="status" style={{ color: "#0B4F3C", fontWeight: 700 }}>
            {t(T.sent)}
          </p>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>{t(T.sub)}</p>
            <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
              <label>
                {t(T.email)}
                <input
                  required
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                />
              </label>
              {status === "failed" && (
                <p role="alert" style={{ color: "#B3202A", margin: 0 }}>
                  {t(T.failed)}
                </p>
              )}
              <button type="submit" disabled={status === "sending"} style={btnStyle}>
                {status === "sending" ? t(T.busy) : t(T.submit)}
              </button>
            </form>
          </>
        )}
        <p style={{ marginBottom: 0 }}>
          <Link to="/seller/login">← {t(T.back)}</Link>
        </p>
      </div>
    </PageShell>
  );
}

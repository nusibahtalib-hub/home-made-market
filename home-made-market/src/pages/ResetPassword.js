import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api";
import PageShell from "../components/PageShell";
import { inputStyle, btnStyle, cardStyle } from "../components/formStyles";

const T = {
  title: ["Choose a new password", "اختر كلمة مرور جديدة"],
  password: ["New password", "كلمة المرور الجديدة"],
  confirm: ["Confirm password", "تأكيد كلمة المرور"],
  hint: ["At least 8 characters", "8 أحرف على الأقل"],
  submit: ["Save new password", "احفظ كلمة المرور"],
  busy: ["Saving…", "جارٍ الحفظ…"],
  mismatch: ["The two passwords do not match.", "كلمتا المرور غير متطابقتين."],
  weak: ["The password must be at least 8 characters.", "يجب أن تكون كلمة المرور 8 أحرف على الأقل."],
  invalid: [
    "This reset link is invalid or has expired. Please request a new one.",
    "رابط إعادة التعيين غير صالح أو منتهي. اطلب رابطاً جديداً.",
  ],
  failed: ["Something went wrong. Please try again.", "حدث خطأ. حاول مرة أخرى."],
  done: ["Your password was changed. You can log in now.", "تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن."],
  login: ["Go to login", "الذهاب إلى تسجيل الدخول"],
  again: ["Request a new link", "اطلب رابطاً جديداً"],
};

export default function ResetPassword() {
  const { token } = useParams();
  const ar = useSelector((s) => s.ui.lang === "ar");
  const t = (pair) => pair[ar ? 1 : 0];
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [status, setStatus] = useState("idle"); // idle | saving | done | mismatch | weak | invalid | failed

  const submit = (e) => {
    e.preventDefault();
    if (form.password.length < 8) return setStatus("weak");
    if (form.password !== form.confirm) return setStatus("mismatch");
    setStatus("saving");
    api
      .post("/sellers/reset-password", { token, password: form.password })
      .then(() => setStatus("done"))
      .catch((err) => {
        const code = err.response?.data?.code;
        setStatus(code === "invalid_token" ? "invalid" : code === "weak_password" ? "weak" : "failed");
      });
  };

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <PageShell title={t(T.title)}>
      <div style={{ ...cardStyle, maxWidth: 420, margin: "0 auto" }}>
        <h1 style={{ fontSize: 32, marginBottom: 6 }}>{t(T.title)}</h1>

        {status === "done" ? (
          <>
            <p role="status" style={{ color: "#0B4F3C", fontWeight: 700 }}>
              {t(T.done)}
            </p>
            <Link className="btn" to="/seller/login">
              {t(T.login)}
            </Link>
          </>
        ) : (
          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            <label>
              {t(T.password)}
              <input
                required
                type="password"
                dir="ltr"
                autoComplete="new-password"
                placeholder={t(T.hint)}
                value={form.password}
                onChange={setField("password")}
                style={inputStyle}
              />
            </label>
            <label>
              {t(T.confirm)}
              <input
                required
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={form.confirm}
                onChange={setField("confirm")}
                style={inputStyle}
              />
            </label>
            {["mismatch", "weak", "invalid", "failed"].includes(status) && (
              <p role="alert" style={{ color: "#B3202A", margin: 0 }}>
                {t(T[status])}{" "}
                {status === "invalid" && <Link to="/seller/forgot-password">{t(T.again)}</Link>}
              </p>
            )}
            <button type="submit" disabled={status === "saving"} style={btnStyle}>
              {status === "saving" ? t(T.busy) : t(T.submit)}
            </button>
          </form>
        )}
      </div>
    </PageShell>
  );
}

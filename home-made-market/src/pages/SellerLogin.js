import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginSeller } from "../store/authSlice";
import PageShell from "../components/PageShell";
import { inputStyle, btnStyle, cardStyle } from "../components/formStyles";

const T = {
  title: ["Seller login", "تسجيل دخول البائع"],
  sub: ["Log in to manage your shop and products.", "سجّل دخولك لإدارة متجرك ومنتجاتك."],
  email: ["Email", "البريد الإلكتروني"],
  password: ["Password", "كلمة المرور"],
  submit: ["Log in", "دخول"],
  busy: ["Logging in…", "جارٍ الدخول…"],
  wrong: ["Wrong email or password.", "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  failed: ["Something went wrong. Please try again.", "حدث خطأ. حاول مرة أخرى."],
  forgot: ["Forgot your password?", "نسيت كلمة المرور؟"],
  noShop: ["Do not have a shop yet?", "ليس لديك متجر بعد؟"],
  open: ["Open your shop", "افتح متجرك"],
};

export default function SellerLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const ar = useSelector((s) => s.ui.lang === "ar");
  const { token, loading, error } = useSelector((s) => s.auth);
  const t = (pair) => pair[ar ? 1 : 0];
  const [form, setForm] = useState({ email: "", password: "" });

  if (token) return <Navigate to="/seller/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginSeller(form));
    if (loginSeller.fulfilled.match(res)) {
      navigate(location.state?.from?.pathname || "/seller/dashboard", { replace: true });
    }
  };

  return (
    <PageShell title={t(T.title)}>
      <div style={{ ...cardStyle, maxWidth: 420, margin: "0 auto" }}>
        <h1 style={{ fontSize: 34, marginBottom: 6 }}>{t(T.title)}</h1>
        <p style={{ marginTop: 0 }}>{t(T.sub)}</p>
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <label>
            {t(T.email)}
            <input
              required
              type="email"
              dir="ltr"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              style={inputStyle}
            />
          </label>
          <label>
            {t(T.password)}
            <input
              required
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              style={inputStyle}
            />
          </label>
          {error && (
            <p role="alert" style={{ color: "#B3202A", margin: 0 }}>
              {t(error === "wrong" ? T.wrong : T.failed)}
            </p>
          )}
          <button type="submit" disabled={loading} style={btnStyle}>
            {loading ? t(T.busy) : t(T.submit)}
          </button>
        </form>
        <p>
          <Link to="/seller/forgot-password">{t(T.forgot)}</Link>
        </p>
        <p style={{ marginBottom: 0 }}>
          {t(T.noShop)} <Link to="/#sell">{t(T.open)}</Link>
        </p>
      </div>
    </PageShell>
  );
}

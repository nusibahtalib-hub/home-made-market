import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "../api";
import { logout, updateBusiness } from "../store/authSlice";
import PageShell from "../components/PageShell";
import { CATS } from "../categories";
import { inputStyle, btnStyle, ghostBtn, cardStyle } from "../components/formStyles";

const T = {
  title: ["Shop details", "بيانات المتجر"],
  back: ["Back to my shop", "العودة إلى متجري"],
  name: ["Business name", "اسم المشروع"],
  category: ["Category", "الفئة"],
  whatsapp: ["WhatsApp number", "رقم واتساب"],
  whatsappHint: ["Example: 96891234567", "مثال: 96891234567"],
  useLoc: ["Use my current location", "استخدم موقعي الحالي"],
  locSet: ["Location saved", "تم حفظ الموقع"],
  locClear: ["Remove location", "إزالة الموقع"],
  locHint: ["Optional. Lets nearby customers find you.", "اختياري. يساعد العملاء القريبين على إيجادك."],
  locFail: ["Could not get your location.", "تعذّر تحديد موقعك."],
  save: ["Save changes", "حفظ التغييرات"],
  saving: ["Saving…", "جارٍ الحفظ…"],
  saved: ["Saved.", "تم الحفظ."],
  error: ["Could not save. Check the details and try again.", "تعذّر الحفظ. تحقق من البيانات وحاول مرة أخرى."],
  loading: ["Loading…", "جارٍ التحميل…"],
};

export default function EditProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const ar = useSelector((s) => s.ui.lang === "ar");
  const business = useSelector((s) => s.auth.business);
  const t = (pair) => pair[ar ? 1 : 0];
  const id = business?._id;

  const [form, setForm] = useState({ name: "", category: CATS[0][0], whatsapp: "", latitude: "", longitude: "" });
  const [status, setStatus] = useState("loading"); // loading | idle | saving | saved | error
  const [locError, setLocError] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/businesses/${id}`)
      .then((r) => {
        const b = r.data;
        setForm({
          name: b.name || "",
          category: b.category || CATS[0][0],
          whatsapp: b.whatsapp || "",
          latitude: b.latitude ?? "",
          longitude: b.longitude ?? "",
        });
        setStatus("idle");
      })
      .catch(() => setStatus("error"));
  }, [id]);

  const setField = (key) => (e) => {
    setStatus("idle");
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const useMyLocation = () => {
    setLocError(false);
    if (!navigator.geolocation) return setLocError(true);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setForm((f) => ({
          ...f,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        })),
      () => setLocError(true),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const hasLocation = form.latitude !== "" && form.latitude !== null;

  const save = (e) => {
    e.preventDefault();
    setStatus("saving");
    const payload = {
      name: form.name.trim(),
      category: form.category,
      whatsapp: String(form.whatsapp).replace(/\D/g, ""),
      latitude: hasLocation ? Number(form.latitude) : null,
      longitude: hasLocation ? Number(form.longitude) : null,
    };
    api
      .put(`/businesses/${id}`, payload)
      .then((r) => {
        dispatch(updateBusiness({ name: r.data.name, category: r.data.category }));
        setStatus("saved");
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          dispatch(logout());
          navigate("/seller/login");
        } else setStatus("error");
      });
  };

  return (
    <PageShell title={t(T.title)}>
      <p>
        <Link to="/seller/dashboard">← {t(T.back)}</Link>
      </p>
      <h1 style={{ fontSize: "clamp(30px,5vw,52px)" }}>{t(T.title)}</h1>

      {status === "loading" ? (
        <p role="status">{t(T.loading)}</p>
      ) : (
        <form onSubmit={save} style={{ ...cardStyle, display: "grid", gap: 16, maxWidth: 520 }}>
          <label>
            {t(T.name)}
            <input required maxLength={80} value={form.name} onChange={setField("name")} style={inputStyle} />
          </label>

          <label>
            {t(T.category)}
            <select value={form.category} onChange={setField("category")} style={inputStyle}>
              {CATS.map((c) => (
                <option key={c[0]} value={c[0]}>
                  {ar ? c[1] : c[0]}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t(T.whatsapp)}
            <input
              required
              type="tel"
              inputMode="numeric"
              dir="ltr"
              placeholder={t(T.whatsappHint)}
              value={form.whatsapp}
              onChange={setField("whatsapp")}
              style={inputStyle}
            />
          </label>

          <div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" onClick={useMyLocation} style={ghostBtn}>
                {hasLocation ? `✓ ${t(T.locSet)}` : t(T.useLoc)}
              </button>
              {hasLocation && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, latitude: "", longitude: "" }))}
                  style={ghostBtn}
                >
                  {t(T.locClear)}
                </button>
              )}
            </div>
            <small style={{ display: "block", marginTop: 4 }}>{t(T.locHint)}</small>
            {locError && (
              <small role="alert" style={{ color: "#B3202A" }}>
                {t(T.locFail)}
              </small>
            )}
          </div>

          {status === "saved" && (
            <p role="status" style={{ color: "#0B4F3C", fontWeight: 700, margin: 0 }}>
              {t(T.saved)}
            </p>
          )}
          {status === "error" && (
            <p role="alert" style={{ color: "#B3202A", margin: 0 }}>
              {t(T.error)}
            </p>
          )}

          <div>
            <button type="submit" disabled={status === "saving"} style={btnStyle}>
              {status === "saving" ? t(T.saving) : t(T.save)}
            </button>
          </div>
        </form>
      )}
    </PageShell>
  );
}

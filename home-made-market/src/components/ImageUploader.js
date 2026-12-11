import { useState } from "react";
import { useSelector } from "react-redux";
import api, { imgSrc } from "../api";
import { ghostBtn } from "./formStyles";

const T = {
  choose: ["Choose image", "اختر صورة"],
  change: ["Change image", "تغيير الصورة"],
  remove: ["Remove image", "حذف الصورة"],
  uploading: ["Uploading…", "جارٍ الرفع…"],
  hint: ["JPG, PNG or WebP, up to 2 MB.", "JPG أو PNG أو WebP، حتى 2 ميغابايت."],
  badType: ["Please choose a JPG, PNG or WebP image.", "اختر صورة بصيغة JPG أو PNG أو WebP."],
  tooBig: ["The image must be smaller than 2 MB.", "يجب أن يكون حجم الصورة أقل من 2 ميغابايت."],
  failed: ["Upload failed. Please try again.", "فشل الرفع. حاول مرة أخرى."],
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

/* value = saved path like "/uploads/abc.png" (or ""), onChange(newPath) */
export default function ImageUploader({ value, onChange, label, alt, height = 140 }) {
  const ar = useSelector((s) => s.ui.lang === "ar");
  const t = (pair) => pair[ar ? 1 : 0];
  const [status, setStatus] = useState("idle"); // idle | uploading | badType | tooBig | failed

  const pick = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!ALLOWED.includes(file.type)) return setStatus("badType");
    if (file.size > MAX_BYTES) return setStatus("tooBig");

    setStatus("uploading");
    const body = new FormData();
    body.append("image", file);
    try {
      const { data } = await api.post("/uploads", body);
      onChange(data.url);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div>
      <b>{label}</b>
      {value && (
        <img
          src={imgSrc(value)}
          alt={alt || ""}
          style={{ display: "block", width: "100%", maxWidth: 320, height, objectFit: "cover", borderRadius: 10, margin: "8px 0" }}
        />
      )}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
        <label style={{ ...ghostBtn, position: "relative", overflow: "hidden", display: "inline-block" }}>
          {status === "uploading" ? t(T.uploading) : value ? t(T.change) : t(T.choose)}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={label}
            onChange={pick}
            disabled={status === "uploading"}
            style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
          />
        </label>
        {value && (
          <button type="button" onClick={() => onChange("")} style={ghostBtn}>
            {t(T.remove)}
          </button>
        )}
      </div>
      <small style={{ display: "block", marginTop: 4 }}>{t(T.hint)}</small>
      {["badType", "tooBig", "failed"].includes(status) && (
        <small role="alert" style={{ color: "#B3202A" }}>
          {t(T[status])}
        </small>
      )}
    </div>
  );
}

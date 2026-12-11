import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "../api";
import { logout } from "../store/authSlice";
import PageShell from "../components/PageShell";
import ImageUploader from "../components/ImageUploader";
import { inputStyle, btnStyle, ghostBtn, cardStyle } from "../components/formStyles";

const T = {
  title: ["My shop", "متجري"],
  hello: ["Welcome", "أهلاً"],
  view: ["View my public page", "عرض صفحة متجري"],
  details: ["Edit shop details", "تعديل بيانات المتجر"],
  logout: ["Log out", "تسجيل الخروج"],
  desc: ["Shop description", "وصف المتجر"],
  descHint: ["Tell customers what you make.", "عرّف العملاء بما تصنعه."],
  shopPhoto: ["Shop photo", "صورة المتجر"],
  productPhoto: ["Product photo", "صورة المنتج"],
  products: ["Products", "المنتجات"],
  pName: ["Product name", "اسم المنتج"],
  pPrice: ["Price (OMR)", "السعر (ر.ع)"],
  pDesc: ["Short description", "وصف مختصر"],
  add: ["Add product", "إضافة منتج"],
  remove: ["Remove", "حذف"],
  save: ["Save changes", "حفظ التغييرات"],
  saving: ["Saving…", "جارٍ الحفظ…"],
  saved: ["Saved.", "تم الحفظ."],
  error: ["Could not save. Check the details and try again.", "تعذّر الحفظ. تحقق من البيانات وحاول مرة أخرى."],
  loading: ["Loading…", "جارٍ التحميل…"],
};

export default function SellerDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const ar = useSelector((s) => s.ui.lang === "ar");
  const business = useSelector((s) => s.auth.business);
  const t = (pair) => pair[ar ? 1 : 0];
  const id = business?._id;

  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | idle | saving | saved | error

  useEffect(() => {
    if (!id) return;
    api
      .get(`/businesses/${id}`)
      .then((r) => {
        setDescription(r.data.description || "");
        setImage(r.data.image || "");
        setProducts(
          (r.data.products || []).map(({ name, price, description, image }) => ({
            name,
            price: price ?? "",
            description: description || "",
            image: image || "",
          }))
        );
        setStatus("idle");
      })
      .catch(() => setStatus("error"));
  }, [id]);

  const setProduct = (i, key) => (e) =>
    setProducts((list) => list.map((p, j) => (j === i ? { ...p, [key]: e.target.value } : p)));

  const addProduct = () => setProducts((l) => [...l, { name: "", price: "", description: "", image: "" }]);
  const removeProduct = (i) => setProducts((l) => l.filter((_, j) => j !== i));

  const save = (e) => {
    e.preventDefault();
    setStatus("saving");
    const cleaned = products
      .filter((p) => p.name.trim())
      .map((p) => ({
        name: p.name.trim(),
        price: p.price === "" ? undefined : Number(p.price),
        description: p.description.trim(),
        image: p.image || "",
      }));
    api
      .put(`/businesses/${id}`, { description, image, products: cleaned })
      .then(() => setStatus("saved"))
      .catch((err) => {
        if (err.response?.status === 401) {
          dispatch(logout());
          navigate("/seller/login");
        } else setStatus("error");
      });
  };

  const doLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  return (
    <PageShell title={t(T.title)}>
      <h1 style={{ fontSize: "clamp(30px,5vw,52px)" }}>
        {t(T.hello)}, {business?.name}
      </h1>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link className="btn" to={`/store/${id}`}>
          {t(T.view)}
        </Link>
        <Link className="btn" to="/seller/profile" style={{ background: "#fff" }}>
          {t(T.details)}
        </Link>
        <button type="button" onClick={doLogout} style={ghostBtn}>
          {t(T.logout)}
        </button>
      </p>

      {status === "loading" ? (
        <p role="status">{t(T.loading)}</p>
      ) : (
        <form onSubmit={save} style={{ display: "grid", gap: 20, maxWidth: 720 }}>
          <ImageUploader
            label={t(T.shopPhoto)}
            alt={business?.name}
            height={180}
            value={image}
            onChange={(url) => {
              setStatus("idle");
              setImage(url);
            }}
          />

          <label>
            <b>{t(T.desc)}</b>
            <textarea
              rows={4}
              maxLength={600}
              placeholder={t(T.descHint)}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={inputStyle}
            />
          </label>

          <div>
            <h2 style={{ fontSize: 26 }}>{t(T.products)}</h2>
            <div style={{ display: "grid", gap: 14 }}>
              {products.map((p, i) => (
                <div key={i} style={{ ...cardStyle, display: "grid", gap: 10 }}>
                  <input
                    aria-label={t(T.pName)}
                    placeholder={t(T.pName)}
                    maxLength={80}
                    value={p.name}
                    onChange={setProduct(i, "name")}
                    style={inputStyle}
                  />
                  <input
                    aria-label={t(T.pPrice)}
                    placeholder={t(T.pPrice)}
                    type="number"
                    min="0"
                    step="0.001"
                    dir="ltr"
                    value={p.price}
                    onChange={setProduct(i, "price")}
                    style={inputStyle}
                  />
                  <input
                    aria-label={t(T.pDesc)}
                    placeholder={t(T.pDesc)}
                    maxLength={300}
                    value={p.description}
                    onChange={setProduct(i, "description")}
                    style={inputStyle}
                  />
                  <ImageUploader
                    label={t(T.productPhoto)}
                    alt={p.name}
                    value={p.image}
                    onChange={(url) => {
                      setStatus("idle");
                      setProducts((list) => list.map((x, j) => (j === i ? { ...x, image: url } : x)));
                    }}
                  />
                  <div>
                    <button type="button" onClick={() => removeProduct(i)} style={ghostBtn}>
                      {t(T.remove)}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p>
              <button type="button" onClick={addProduct} style={ghostBtn}>
                + {t(T.add)}
              </button>
            </p>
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

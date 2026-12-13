import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import api, { imgSrc } from "../api";
import PageShell from "../components/PageShell";
import { cardStyle } from "../components/formStyles";
import { waUrl, waAppUrl } from "../whatsapp";

const T = {
  loading: ["Loading…", "جارٍ التحميل…"],
  notFound: ["This shop does not exist.", "هذا المتجر غير موجود."],
  failed: ["Could not load the shop. Please try again.", "تعذّر تحميل المتجر. حاول مرة أخرى."],
  back: ["Back to all shops", "العودة إلى كل المتاجر"],
  about: ["About this shop", "عن المتجر"],
  noDesc: ["The seller has not added a description yet.", "لم يضف البائع وصفًا بعد."],
  products: ["Products", "المنتجات"],
  noProducts: ["No products have been added yet.", "لم تُضف منتجات بعد."],
  wa: ["Chat on WhatsApp", "تواصل عبر واتساب"],
  waApp: ["Open in the WhatsApp app", "افتح في تطبيق واتساب"],
  waHint: ["Link not opening? Try the app link:", "الرابط لا يفتح؟ جرّب فتحه من التطبيق:"],
  omr: ["OMR", "ر.ع"],
  cats: {
    "Home cooking": "أطعمة بيتية",
    Desserts: "حلويات",
    "Handmade crafts": "حرف يدوية",
    Perfumes: "عطور",
    Skincare: "عناية بالبشرة",
    "Home decor": "ديكور منزلي",
  },
};

export default function StorePage() {
  const { id } = useParams();
  const ar = useSelector((s) => s.ui.lang === "ar");
  const t = (pair) => pair[ar ? 1 : 0];
  const [shop, setShop] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | notFound | failed

  useEffect(() => {
    setStatus("loading");
    api
      .get(`/businesses/${id}`)
      .then((r) => {
        setShop(r.data);
        setStatus("ready");
      })
      .catch((e) => setStatus(e.response?.status === 404 ? "notFound" : "failed"));
  }, [id]);

  const wa = shop && waUrl(shop.whatsapp);
  const waApp = shop && waAppUrl(shop.whatsapp);

  return (
    <PageShell title={shop?.name}>
      <p>
        <Link to="/">← {t(T.back)}</Link>
      </p>

      {status === "loading" && <p role="status">{t(T.loading)}</p>}
      {status === "notFound" && <p role="alert">{t(T.notFound)}</p>}
      {status === "failed" && <p role="alert">{t(T.failed)}</p>}

      {status === "ready" && (
        <>
          {shop.image && (
            <img
              src={imgSrc(shop.image)}
              alt={shop.name}
              style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 16, marginBottom: 20 }}
            />
          )}
          <h1 style={{ fontSize: "clamp(34px,6vw,64px)" }}>{shop.name}</h1>
          <p className="sub" style={{ marginBottom: 24 }}>
            {ar ? T.cats[shop.category] || shop.category : shop.category}
          </p>

          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{ background: "#25D366", color: "#fff" }}
            >
              {t(T.wa)}
            </a>
          )}
          {waApp && (
            <p style={{ marginTop: 10, fontSize: 14 }}>
              {t(T.waHint)} <a href={waApp}>{t(T.waApp)}</a>
            </p>
          )}

          <h2 style={{ marginTop: 48, fontSize: 28 }}>{t(T.about)}</h2>
          <p style={{ maxWidth: "60ch", whiteSpace: "pre-line" }}>
            {shop.description || t(T.noDesc)}
          </p>

          <h2 style={{ marginTop: 48, fontSize: 28 }}>{t(T.products)}</h2>
          {(!shop.products || shop.products.length === 0) && <p>{t(T.noProducts)}</p>}
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
            {(shop.products || []).map((p) => (
              <div key={p._id || p.name} style={cardStyle}>
                {p.image && (
                  <img
                    src={imgSrc(p.image)}
                    alt={p.name}
                    style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 10, marginBottom: 10 }}
                  />
                )}
                <b style={{ fontSize: 18 }}>{p.name}</b>
                {p.price != null && (
                  <div>
                    {p.price} {t(T.omr)}
                  </div>
                )}
                {p.description && <p style={{ margin: "8px 0 0", opacity: 0.85 }}>{p.description}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
}

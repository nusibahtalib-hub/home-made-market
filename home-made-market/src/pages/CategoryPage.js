import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api";
import PageShell from "../components/PageShell";
import { CATS } from "../categories";

const T = {
  back: ["Back to all categories", "العودة إلى كل الفئات"],
  loading: ["Loading…", "جارٍ التحميل…"],
  notFound: ["This category does not exist.", "هذه الفئة غير موجودة."],
  failed: ["Could not load the shops. Please try again.", "تعذّر تحميل المتاجر. حاول مرة أخرى."],
  empty: ["No shops in this category yet.", "لا توجد متاجر في هذه الفئة بعد."],
  openShop: ["Be the first: open your shop", "كن الأول: افتح متجرك"],
  count: ["shops", "متجر"],
};

export default function CategoryPage() {
  const { name } = useParams(); // React Router already decodes it
  const ar = useSelector((s) => s.ui.lang === "ar");
  const t = (pair) => pair[ar ? 1 : 0];
  const cat = CATS.find((c) => c[0] === name);
  const [shops, setShops] = useState([]);
  const [status, setStatus] = useState(cat ? "loading" : "notFound"); // loading | ready | notFound | failed

  useEffect(() => {
    if (!cat) {
      setStatus("notFound");
      return;
    }
    setStatus("loading");
    api
      .get("/businesses", { params: { category: cat[0] } })
      .then((r) => {
        setShops(Array.isArray(r.data) ? r.data : []);
        setStatus("ready");
      })
      .catch(() => setStatus("failed"));
  }, [name]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <PageShell title={cat ? (ar ? cat[1] : cat[0]) : undefined}>
      <p>
        <Link to="/#shop">← {t(T.back)}</Link>
      </p>

      {status === "notFound" && <p role="alert">{t(T.notFound)}</p>}
      {status === "loading" && <p role="status">{t(T.loading)}</p>}
      {status === "failed" && <p role="alert">{t(T.failed)}</p>}

      {cat && status !== "notFound" && (
        <>
          <h1 style={{ fontSize: "clamp(34px,6vw,64px)" }}>{ar ? cat[1] : cat[0]}</h1>
          <p className="sub">{ar ? cat[3] : cat[2]}</p>
        </>
      )}

      {status === "ready" && shops.length === 0 && (
        <p>
          {t(T.empty)} <Link to="/#sell">{t(T.openShop)}</Link>
        </p>
      )}

      {status === "ready" && shops.length > 0 && (
        <div className="grid">
          {shops.map((shop) => (
            <Link
              className="cat"
              key={shop._id}
              to={`/store/${shop._id}`}
              style={{ "--c": cat[4] }}
            >
              <b>{shop.name}</b>
              <small>{ar ? cat[1] : cat[0]}</small>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
}

import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { toggleLang, toggleMenu, closeMenu, setQuery } from "./store";
import axios from "axios";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { setSession } from "./store/authSlice";
import { CATS } from "./categories";
import "./Home.css";

import nusaibahImg from "./assets/nusaibah.jpg";
import nawrasImg from "./assets/nawras.jpg";

const API_URL = "http://localhost:5000/api/businesses";

/* Distance in km between two coordinates (Haversine formula) */
function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* Reads coordinates from a business, supporting several common shapes:
   { latitude, longitude } | { location: { lat, lng } } | GeoJSON { location: { coordinates: [lng, lat] } } */
function getCoords(b) {
  if (b.latitude != null && b.longitude != null) {
    return [Number(b.latitude), Number(b.longitude)];
  }
  if (b.location) {
    if (b.location.lat != null && b.location.lng != null) {
      return [Number(b.location.lat), Number(b.location.lng)];
    }
    if (Array.isArray(b.location.coordinates) && b.location.coordinates.length === 2) {
      return [Number(b.location.coordinates[1]), Number(b.location.coordinates[0])];
    }
  }
  return null;
}

/* Builds a wa.me link from a stored number. Local 8-digit Omani numbers get the 968 prefix. */
function waUrl(number) {
  let d = String(number || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 8) d = "968" + d;
  return d ? `https://wa.me/${d}` : null;
}

const waStyle = {
  display: "inline-block",
  marginTop: 10,
  padding: "8px 14px",
  borderRadius: 8,
  background: "#25D366",
  color: "#fff",
  fontWeight: 700,
  fontSize: 14,
  textDecoration: "none",
};

/* Every text is a pair: [English, Arabic] */
const C = {
  skip: ["Skip to content", "تخطَّ إلى المحتوى"],
  logo: ["Home Made Market", "سوق صُنع في البيت"],
  nav: [
    ["Home", "الرئيسية", "#"],
    ["About us", "من نحن", "#about"],
    ["Shop", "تسوّق", "#shop"],
    ["How it works", "كيف يعمل", "#how"],
    ["Our team", "فريقنا", "#team"],
    ["Sell with us", "بع معنا", "#sell"],
  ],
  menu: ["Menu", "القائمة"],
  langBtn: ["العربية", "English"],
  h1: ["Oman’s home businesses, in one market.", "مشاريع عُمان المنزلية في سوق واحد."],
  lead: [
    "Food, desserts, crafts, perfumes, skincare and home decor, made by your neighbours. Preview their products and chat with the seller on WhatsApp.",
    "أطعمة وحلويات وحرف وعطور ومنتجات عناية بالبشرة وديكور منزلي، من صُنع جيرانك. تصفّح لمحة عن منتجاتهم وتواصل مع البائع عبر واتساب.",
  ],
  search: ["Search halwa, oud, soap…", "ابحث عن حلوى، عود، صابون…"],
  browse: ["Browse", "تصفّح"],

  /* Location-based service */
  nearbyBtn: ["Find nearby businesses", "ابحث عن مشاريع قريبة"],
  nearbyT: ["Businesses near you", "مشاريع قريبة منك"],
  nearbySub: ["Sorted from the closest to the farthest.", "مرتبة من الأقرب إلى الأبعد."],
  locating: ["Finding your location…", "جارٍ تحديد موقعك…"],
  locDenied: [
    "Location access was denied. Please allow location in your browser settings and try again.",
    "تم رفض الوصول إلى الموقع. فضلاً اسمح بالموقع من إعدادات المتصفح وحاول مرة أخرى.",
  ],
  locUnsupported: [
    "Your browser does not support location.",
    "متصفحك لا يدعم تحديد الموقع.",
  ],
  locError: [
    "We could not get your location. Please try again.",
    "تعذّر تحديد موقعك. حاول مرة أخرى.",
  ],
  noNearby: [
    "No businesses with a saved location were found.",
    "لم نجد مشاريع لها موقع محفوظ.",
  ],
  km: ["km", "كم"],
  waBtn: ["Chat on WhatsApp", "تواصل عبر واتساب"],

  /* Open-your-shop form */
  formT: ["Open your shop", "افتح متجرك"],
  formSub: [
    "Tell us about your home business. Customers will reach you directly on WhatsApp.",
    "أخبرنا عن مشروعك المنزلي. سيتواصل معك العملاء مباشرة عبر واتساب.",
  ],
  fName: ["Business name", "اسم المشروع"],
  fCategory: ["Category", "الفئة"],
  fWhatsapp: ["WhatsApp number", "رقم واتساب"],
  fWhatsappHint: ["Example: 96891234567", "مثال: 96891234567"],
  fLocBtn: ["Use my current location", "استخدم موقعي الحالي"],
  fLocSet: ["Location saved", "تم حفظ الموقع"],
  fLocHint: [
    "Optional. Lets nearby customers find you.",
    "اختياري. يساعد العملاء القريبين على إيجادك.",
  ],
  fSubmit: ["Open my shop", "افتح متجري"],
  fSaving: ["Saving…", "جارٍ الحفظ…"],
  fSuccess: ["Your shop was created. Welcome!", "تم إنشاء متجرك. أهلاً بك!"],
  fError: [
    "Something went wrong. Please check the details and try again.",
    "حدث خطأ. تحقق من البيانات وحاول مرة أخرى.",
  ],
  fEmail: ["Email (for seller login)", "البريد الإلكتروني (لتسجيل دخول البائع)"],
  fPassword: ["Password", "كلمة المرور"],
  fPasswordHint: ["At least 8 characters", "8 أحرف على الأقل"],
  fDuplicate: [
    "This email is already registered. Please log in instead.",
    "هذا البريد مسجّل مسبقًا. سجّل دخولك بدلًا من ذلك.",
  ],
  loginLink: ["Seller login", "دخول البائعين"],
  dashLink: ["My shop", "متجري"],
  fClose: ["Close", "إغلاق"],

  aboutT: ["Our story", "قصتنا"],
  aboutSub: ["Who we are, who we serve and why this website exists.", "من نحن، ولمن نخدم، ولماذا وُجد هذا الموقع."],
  aboutP: [
    [
      "Home Made Market is an online marketplace in Oman that connects customers with home-based businesses. Across the country, talented people cook, craft and create in their own kitchens and living rooms, but few have an easy way to reach buyers beyond their own circle. Customers, meanwhile, want authentic local products and often do not know where to find them.",
      "سوق صُنع في البيت منصة إلكترونية في سلطنة عُمان تربط العملاء بالمشاريع المنزلية. في كل أنحاء البلاد يطبخ أصحاب المواهب ويصنعون ويبدعون في مطابخهم وغرف معيشتهم، لكن قلّة منهم لديها وسيلة سهلة للوصول إلى مشترين خارج دائرتهم. وفي المقابل، يبحث العملاء عن منتجات محلية أصيلة ولا يعرفون أين يجدونها.",
    ],
    [
      "We bring the two together in one simple place, so sellers can grow and customers can support local entrepreneurs with every order.",
      "نجمع الطرفين في مكان واحد وبسيط، ليتمكن البائعون من النمو ويدعم العملاء رواد الأعمال المحليين مع كل طلب.",
    ],
  ],
  pillars: [
    [
      ["Our purpose", "هدفنا"],
      [
        "Help home entrepreneurs grow, and make buying local easy, in line with Oman Vision 2040.",
        "مساعدة رواد الأعمال من المنزل على النمو، وتسهيل الشراء من المنتج المحلي، بما يتوافق مع رؤية عُمان 2040.",
      ],
    ],
    [
      ["Products and services", "المنتجات والخدمات"],
      [
        "Food, desserts, handmade crafts, perfumes, skincare and home decor, plus a showcase page for each seller with a direct WhatsApp link.",
        "أطعمة وحلويات وحرف يدوية وعطور ومنتجات عناية بالبشرة وديكور منزلي، إضافة إلى صفحة عرض لكل بائع مع رابط واتساب مباشر.",
      ],
    ],
    [
      ["Who we serve", "لمن نخدم"],
      [
        "Customers who value authentic local products, such as families, young professionals and gift buyers. Sellers who run small businesses from home, including students, parents and retirees.",
        "عملاء يقدّرون المنتجات المحلية الأصيلة، مثل الأسر والشباب العاملين ومشتري الهدايا. وبائعون يديرون مشاريع صغيرة من المنزل، منهم الطلبة والأمهات والمتقاعدون.",
      ],
    ],
  ],
  needs: [
    [
      ["How the website serves customers", "كيف يخدم الموقع العملاء"],
      [
        ["Browse by category or search in Arabic or English", "تصفّح حسب الفئة أو ابحث بالعربية أو الإنجليزية"],
        ["See which home business made each product", "اعرف أي مشروع منزلي صنع كل منتج"],
        ["Message the seller on WhatsApp in one tap", "راسل البائع عبر واتساب بضغطة واحدة"],
      ],
    ],
    [
      ["How the website serves sellers", "كيف يخدم الموقع البائعين"],
      [
        ["Showcase your products online without renting a storefront", "اعرض منتجاتك إلكترونيًا دون استئجار محل"],
        ["Get customers sent straight to your WhatsApp", "اجعل العملاء يصلون إلى واتساب الخاص بك مباشرة"],
        ["Reach customers across Oman, not just nearby", "صِل إلى عملاء في كل عُمان وليس في محيطك فقط"],
      ],
    ],
  ],

  shopT: ["Shop by what you love", "تسوّق حسب ما تحب"],
  shopSub: ["Each shop is run by a person or family from their own home.", "كل متجر يديره شخص أو أسرة من منزلهم."],
  noResults: ["No categories match your search.", "لا توجد فئات مطابقة لبحثك."],
  cats: CATS,

  howT: ["Getting started is simple", "البداية سهلة"],
  howSub: ["Three steps from browsing to talking with the seller.", "ثلاث خطوات من التصفح إلى التواصل مع البائع."],
  steps: [
    ["Find a shop", "اختر متجرًا", "Browse by category, or search for a product or maker.", "تصفح حسب الفئة أو ابحث عن منتج أو صاحب مشروع."],
    ["See a preview", "شاهد لمحة", "Look through the seller’s photos and product highlights.", "تصفّح صور البائع وأبرز منتجاته."],
    [
      "Chat on WhatsApp",
      "تواصل عبر واتساب",
      "Tap the link to message the seller, then agree on your order, payment and delivery with them directly.",
      "اضغط الرابط لمراسلة البائع، ثم اتفقا مباشرة على الطلب والدفع والتوصيل.",
    ],
  ],

  teamT: ["Meet our team", "تعرّف على فريقنا"],
  teamSub: [
    "The founders behind Home Made Market, working to support every seller and every order.",
    "المؤسسان وراء سوق صُنع في البيت، يعملان على دعم كل بائع وكل طلب.",
  ],
  team: [
    {
      img: nusaibahImg,
      name: ["Nusaibah AlMusheifri", "نسيبة المشيفري"],
      role: ["Co-Founder and Customer Experience Lead", "شريكة مؤسسة ومسؤولة تجربة العملاء"],
      text: [
        "Shapes how the website looks and feels, keeps it easy to use in Arabic and English, and helps customers find the right seller.",
        "تصمّم مظهر الموقع وتجربة استخدامه، وتحرص على سهولته بالعربية والإنجليزية، وتساعد العملاء في الوصول إلى البائع المناسب.",
      ],
    },
    {
      img: nawrasImg,
      name: ["Nawras AlBalushi", "نورس البلوشي"],
      role: ["Co-Founder and Marketplace Manager", "شريكة مؤسسة ومديرة السوق"],
      text: [
        "Welcomes new home businesses, helps them set up their showcase page and WhatsApp link, and keeps product previews accurate and high quality.",
        "ترحّب بالمشاريع المنزلية الجديدة، وتساعدها على إعداد صفحة العرض ورابط واتساب، وتحرص على دقة لمحات المنتجات وجودتها.",
      ],
    },
  ],

  sellT: ["Run a business from home? Open your shop.", "لديك مشروع من المنزل؟ افتح متجرك."],
  sellP: [
    "Showcase a preview of your products and let customers reach you directly on WhatsApp, without renting a storefront.",
    "اعرض لمحة عن منتجاتك ودع العملاء يتواصلون معك مباشرة عبر واتساب دون الحاجة لمحل.",
  ],
  sellBtn: ["Open your shop", "افتح متجرك"],

  visionT: ["Oman Vision 2040", "رؤية عُمان 2040"],
  visionP: [
    "Home Made Market supports entrepreneurship, small businesses and a more diverse economy by giving local families a way to sell and customers a way to buy local.",
    "يدعم سوق صُنع في البيت ريادة الأعمال والمشاريع الصغيرة وتنويع الاقتصاد، بمنح الأسر المحلية طريقة للبيع، والعملاء طريقة للشراء من المنتج المحلي.",
  ],
  footer: [
    "Home Made Market, Oman. Created by Nusaibah AlMusheifri and Nawras AlBalushi.",
    "سوق صُنع في البيت، سلطنة عُمان. من تأسيس نسيبة المشيفري ونورس البلوشي.",
  ],
};

/* Inline styles for the open-your-shop form */
const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: 6,
  padding: "10px 12px",
  border: "1px solid #ccc",
  borderRadius: 8,
  font: "inherit",
};
const btnStyle = {
  padding: "10px 18px",
  border: 0,
  borderRadius: 8,
  background: "#0B4F3C",
  color: "#fff",
  font: "inherit",
  fontWeight: 700,
  cursor: "pointer",
};

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const loggedIn = useSelector((state) => Boolean(state.auth.token));
  const ar = useSelector((state) => state.ui.lang === "ar");
  const open = useSelector((state) => state.ui.menuOpen);
  const query = useSelector((state) => state.search.query);
  const t = (pair) => pair[ar ? 1 : 0];

  /* Businesses from the backend */
  const [businesses, setBusinesses] = useState([]);

  /* Location state: "idle" | "loading" | "ready" | "denied" | "unsupported" | "error" */
  const [locStatus, setLocStatus] = useState("idle");
  const [userPos, setUserPos] = useState(null);

  /* Open-your-shop form state. formStatus: "idle" | "saving" | "success" | "error" */
  const [shopOpen, setShopOpen] = useState(false);
  const emptyForm = { name: "", category: C.cats[0][0], whatsapp: "", email: "", password: "", latitude: "", longitude: "" };
  const [form, setForm] = useState(emptyForm);
  const [formStatus, setFormStatus] = useState("idle");
  const [duplicateEmail, setDuplicateEmail] = useState(false);

  useEffect(() => {
    axios
      .get(API_URL)
      .then((res) => setBusinesses(Array.isArray(res.data) ? res.data : []))
      .catch(() => setBusinesses([]));
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 50);
  }, [location.hash]);

  useEffect(() => {
    document.documentElement.lang = ar ? "ar" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.title = t(C.logo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ar]);

  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocStatus("unsupported");
      return;
    }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setLocStatus("ready");
        setTimeout(() => {
          const el = document.getElementById("nearby");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }, 100);
      },
      (err) => setLocStatus(err.code === 1 ? "denied" : "error"),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  /* Close the form with the Escape key */
  useEffect(() => {
    if (!shopOpen) return;
    const onKey = (e) => e.key === "Escape" && setShopOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shopOpen]);

  const openShopForm = (e) => {
    e.preventDefault();
    setFormStatus("idle");
    setShopOpen(true);
  };

  const setField = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
  };

  const fillFormLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        })),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submitShop = (e) => {
    e.preventDefault();
    setFormStatus("saving");
    setDuplicateEmail(false);
    const payload = {
      name: form.name.trim(),
      category: form.category,
      whatsapp: form.whatsapp.replace(/\D/g, ""),
      email: form.email.trim(),
      password: form.password,
    };
    if (form.latitude !== "" && form.longitude !== "") {
      payload.latitude = Number(form.latitude);
      payload.longitude = Number(form.longitude);
    }
    axios
      .post(API_URL, payload)
      .then((res) => {
        setForm(emptyForm);
        /* The new seller is logged in straight away and lands on their dashboard */
        dispatch(setSession(res.data));
        setShopOpen(false);
        navigate("/seller/dashboard");
      })
      .catch((err) => {
        if (err.response?.status === 409) setDuplicateEmail(true);
        setFormStatus("error");
      });
  };

  /* Businesses that have coordinates, sorted by distance from the user */
  const nearby = userPos
    ? businesses
        .map((b) => {
          const c = getCoords(b);
          return c ? { ...b, distance: distanceKm(userPos[0], userPos[1], c[0], c[1]) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.distance - b.distance)
    : [];

  const waButton = (b) => {
    const url = waUrl(b.whatsapp);
    if (!url) return null;
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" style={waStyle}>
        {t(C.waBtn)}
      </a>
    );
  };

  const locMessage = {
    loading: C.locating,
    denied: C.locDenied,
    unsupported: C.locUnsupported,
    error: C.locError,
  }[locStatus];

  const q = query.trim().toLowerCase();
  const cats = C.cats.filter((c) => !q || c.slice(0, 4).join(" ").toLowerCase().includes(q));
  const goShop = () => document.getElementById("shop").scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <a className="skip" href="#about">{t(C.skip)}</a>

      <header className="top wrap dark">
        <a className="logo" href="#">{t(C.logo)}</a>
        <nav id="nav" className={open ? "open" : ""} onClick={() => dispatch(closeMenu())}>
          {C.nav.map((n) => (
            <a key={n[2]} href={n[2]}>{t(n)}</a>
          ))}
        </nav>
        <span className="tools">
          <Link className="lang" to={loggedIn ? "/seller/dashboard" : "/seller/login"} style={{ textDecoration: "none" }}>
            {t(loggedIn ? C.dashLink : C.loginLink)}
          </Link>
          <button className="lang" type="button" onClick={() => dispatch(toggleLang())}>{t(C.langBtn)}</button>
          <button
            className="lang menu"
            type="button"
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => dispatch(toggleMenu())}
          >
            {t(C.menu)}
          </button>
        </span>
      </header>

      <div className="dark">
        <section className="hero wrap">
          <div>
            <h1>{t(C.h1)}</h1>
            <p className="lead">{t(C.lead)}</p>
            <div className="search">
              <input
                type="search"
                aria-label="Search"
                placeholder={t(C.search)}
                value={query}
                onChange={(e) => dispatch(setQuery(e.target.value))}
                onKeyDown={(e) => e.key === "Enter" && goShop()}
              />
              <button type="button" onClick={goShop}>{t(C.browse)}</button>
              <button type="button" onClick={getUserLocation} disabled={locStatus === "loading"}>
                {t(C.nearbyBtn)}
              </button>
            </div>
            {locMessage && (
              <p className="lead" role="status" style={{ marginTop: 12 }}>
                {t(locMessage)}
              </p>
            )}
          </div>
          <div className="doors" aria-hidden="true">
            <div className="door d1"></div>
            <div className="door d2"></div>
            <div className="door d3"></div>
          </div>
        </section>
      </div>

      <main>
        <section className="sec wrap" id="about">
          <h2>{t(C.aboutT)}</h2>
          <p className="sub">{t(C.aboutSub)}</p>
          <div className="about">
            <div>
              {C.aboutP.map((p, i) => (
                <p key={i}>{t(p)}</p>
              ))}
            </div>
            <div className="pillars">
              {C.pillars.map((p, i) => (
                <div className="pill" key={i}>
                  <h3>{t(p[0])}</h3>
                  <p>{t(p[1])}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="needs">
            {C.needs.map((n, i) => (
              <div className="need" key={i}>
                <h3>{t(n[0])}</h3>
                <ul>
                  {n[1].map((li, j) => (
                    <li key={j}>{t(li)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {locStatus === "ready" && (
          <section className="sec wrap" id="nearby" style={{ paddingTop: 20 }}>
            <h2>{t(C.nearbyT)}</h2>
            <p className="sub">{t(C.nearbySub)}</p>
            <div className="grid">
              {nearby.length === 0 && <p className="sub">{t(C.noNearby)}</p>}
              {nearby.map((b) => (
                <div className="cat" key={b._id || b.name} style={{ "--c": "#0B4F3C" }}>
                  <b>
                    <Link to={`/store/${b._id}`} style={{ textDecoration: "none" }}>{b.name}</Link>
                  </b>
                  <small>
                    {b.category ? `${b.category} · ` : ""}
                    {b.distance.toFixed(1)} {t(C.km)}
                  </small>
                  {waButton(b)}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="sec wrap" id="shop" style={{ paddingTop: 20 }}>
          <h2>{t(C.shopT)}</h2>
          <p className="sub">{t(C.shopSub)}</p>
          <div className="grid">
            {cats.length === 0 && <p className="sub">{t(C.noResults)}</p>}
            {cats.map((c) => (
              <Link className="cat" to={`/category/${encodeURIComponent(c[0])}`} key={c[0]} style={{ "--c": c[4] }}>
                <b>{ar ? c[1] : c[0]}</b>
                <small>{ar ? c[3] : c[2]}</small>
              </Link>
            ))}
          </div>

          {businesses.length > 0 && (
            <div className="grid" style={{ marginTop: 24 }}>
              {businesses.map((item) => (
                <div className="cat" key={item._id || item.name} style={{ "--c": "#0B4F3C" }}>
                  <b>
                    <Link to={`/store/${item._id}`} style={{ textDecoration: "none" }}>{item.name}</Link>
                  </b>
                  <small>{item.category}</small>
                  {waButton(item)}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="sec wrap" id="how" style={{ paddingTop: 20 }}>
          <h2>{t(C.howT)}</h2>
          <p className="sub">{t(C.howSub)}</p>
          <div className="steps">
            {C.steps.map((s, i) => (
              <div className="step" key={i}>
                <h3>{ar ? s[1] : s[0]}</h3>
                <p>{ar ? s[3] : s[2]}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="sec wrap" id="team">
          <h2>{t(C.teamT)}</h2>
          <p className="sub">{t(C.teamSub)}</p>
          <div className="team">
            {C.team.map((m, i) => (
              <article className="person" key={i}>
                <div className="photo">
                  <img src={m.img} alt={m.name[0]} />
                </div>
                <h3>{t(m.name)}</h3>
                <span className="role">{t(m.role)}</span>
                <p>{t(m.text)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="dark" id="sell">
          <div className="seller wrap">
            <div>
              <h2>{t(C.sellT)}</h2>
              <p>{t(C.sellP)}</p>
              <a className="btn" href="#sell" onClick={openShopForm}>{t(C.sellBtn)}</a>
            </div>
            <div className="doors" aria-hidden="true" style={{ justifyContent: "flex-end" }}>
              <div className="door d3" style={{ height: 200 }}></div>
              <div className="door d2" style={{ height: 260 }}></div>
            </div>
          </div>
        </section>

        <section className="vision wrap">
          <strong>{t(C.visionT)}</strong>
          <p>{t(C.visionP)}</p>
        </section>
      </main>

      <footer className="wrap">{t(C.footer)}</footer>

      {shopOpen && (
        <div
          onClick={() => setShopOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shop-form-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              color: "#222",
              borderRadius: 14,
              padding: 24,
              width: "100%",
              maxWidth: 460,
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <h2 id="shop-form-title" style={{ marginTop: 0 }}>{t(C.formT)}</h2>
            <p style={{ marginTop: 0 }}>{t(C.formSub)}</p>

            {formStatus === "success" ? (
              <>
                <p role="status" style={{ color: "#0B4F3C", fontWeight: 700 }}>{t(C.fSuccess)}</p>
                <button type="button" onClick={() => setShopOpen(false)} style={btnStyle}>
                  {t(C.fClose)}
                </button>
              </>
            ) : (
              <form onSubmit={submitShop} style={{ display: "grid", gap: 14 }}>
                <label>
                  {t(C.fName)}
                  <input
                    required
                    value={form.name}
                    onChange={setField("name")}
                    style={inputStyle}
                  />
                </label>

                <label>
                  {t(C.fCategory)}
                  <select value={form.category} onChange={setField("category")} style={inputStyle}>
                    {C.cats.map((c) => (
                      <option key={c[0]} value={c[0]}>
                        {ar ? c[1] : c[0]}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  {t(C.fWhatsapp)}
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    placeholder={t(C.fWhatsappHint)}
                    value={form.whatsapp}
                    onChange={setField("whatsapp")}
                    style={inputStyle}
                  />
                </label>

                <label>
                  {t(C.fEmail)}
                  <input
                    required
                    type="email"
                    dir="ltr"
                    autoComplete="email"
                    value={form.email}
                    onChange={setField("email")}
                    style={inputStyle}
                  />
                </label>

                <label>
                  {t(C.fPassword)}
                  <input
                    required
                    type="password"
                    dir="ltr"
                    minLength={8}
                    autoComplete="new-password"
                    placeholder={t(C.fPasswordHint)}
                    value={form.password}
                    onChange={setField("password")}
                    style={inputStyle}
                  />
                </label>

                <div>
                  <button type="button" onClick={fillFormLocation} style={{ ...btnStyle, background: "#eee", color: "#222" }}>
                    {form.latitude ? `✓ ${t(C.fLocSet)}` : t(C.fLocBtn)}
                  </button>
                  <small style={{ display: "block", marginTop: 4 }}>{t(C.fLocHint)}</small>
                </div>

                {formStatus === "error" && (
                  <p role="alert" style={{ color: "#B3202A", margin: 0 }}>{t(duplicateEmail ? C.fDuplicate : C.fError)}</p>
                )}

                <div style={{ display: "flex", gap: 10 }}>
                  <button type="submit" disabled={formStatus === "saving"} style={btnStyle}>
                    {formStatus === "saving" ? t(C.fSaving) : t(C.fSubmit)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShopOpen(false)}
                    style={{ ...btnStyle, background: "#eee", color: "#222" }}
                  >
                    {t(C.fClose)}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toggleLang } from "../store";
import "../Home.css";

/* Header + container shared by the store, login and dashboard pages */
export default function PageShell({ title, children }) {
  const dispatch = useDispatch();
  const ar = useSelector((s) => s.ui.lang === "ar");

  useEffect(() => {
    document.documentElement.lang = ar ? "ar" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.title = title || (ar ? "سوق صُنع في البيت" : "Home Made Market");
  }, [ar, title]);

  return (
    <>
      <header className="top wrap dark">
        <Link className="logo" to="/">
          {ar ? "سوق صُنع في البيت" : "Home Made Market"}
        </Link>
        <span className="tools">
          <button className="lang" type="button" onClick={() => dispatch(toggleLang())}>
            {ar ? "English" : "العربية"}
          </button>
        </span>
      </header>
      <main className="sec wrap" style={{ minHeight: "60vh" }}>
        {children}
      </main>
    </>
  );
}

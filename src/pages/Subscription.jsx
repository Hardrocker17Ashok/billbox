import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  ArrowLeft, BadgeCheck, CalendarDays, Check, Clock3, Crown,
  MessageCircle, RefreshCw, ShieldCheck, Sparkles
} from "lucide-react";
import { auth, db } from "../firebase";
import PageLoader from "../components/PageLoader";
import "./Subscription.css";

const SUPPORT_WHATSAPP = "917597201594";

const PLANS = [
  {
    id: "free",
    name: { en: "Free Trial", hi: "फ्री ट्रायल" },
    price: 0,
    duration: { en: "3 days", hi: "3 दिन" },
    description: {
      en: "Explore BillBox before choosing a plan.",
      hi: "प्लान चुनने से पहले BillBox इस्तेमाल करके देखें।"
    },
    features: {
      en: ["All billing features", "Unlimited bills during trial", "No per-bill charge"],
      hi: ["सभी बिलिंग सुविधाएँ", "ट्रायल में अनलिमिटेड बिल", "प्रति बिल कोई शुल्क नहीं"]
    }
  },
  {
    id: "monthly",
    name: { en: "Monthly", hi: "मासिक" },
    originalPrice: 399,
    discount: 25,
    price: 299,
    duration: { en: "30 days", hi: "30 दिन" },
    description: {
      en: "Flexible billing for your jewellery shop.",
      hi: "आपकी ज्वेलरी शॉप के लिए आसान मासिक प्लान।"
    },
    features: {
      en: ["Unlimited bills", "Customer & bill history", "Dashboard and reports"],
      hi: ["अनलिमिटेड बिल", "ग्राहक और बिल हिस्ट्री", "डैशबोर्ड और रिपोर्ट"]
    }
  },
  {
    id: "quarterly",
    name: { en: "Quarterly", hi: "त्रैमासिक" },
    originalPrice: 1199,
    discount: 42,
    price: 699,
    duration: { en: "90 days", hi: "90 दिन" },
    description: {
      en: "A convenient option for regular usage.",
      hi: "नियमित उपयोग के लिए सुविधाजनक प्लान।"
    },
    features: {
      en: ["Unlimited bills", "Customer & bill history", "Dashboard and reports", "Inventory access / manage limited stock"],
      hi: ["अनलिमिटेड बिल", "ग्राहक और बिल हिस्ट्री", "डैशबोर्ड और रिपोर्ट", "इन्वेंटरी एक्सेस / सीमित स्टॉक मैनेज करें"]
    },
    popular: true
  },
  {
    id: "yearly",
    name: { en: "Yearly", hi: "वार्षिक" },
    originalPrice: 4800,
    discount: 48,
    price: 2499,
    duration: { en: "365 days", hi: "365 दिन" },
    description: {
      en: "Best value for long-term use.",
      hi: "लंबे समय के उपयोग के लिए सबसे किफायती।"
    },
    features: {
      en: ["Unlimited bills", "Customer & bill history", "Dashboard and reports", "Inventory access / manage full stock", "Multiple shop branch access"],
      hi: ["अनलिमिटेड बिल", "ग्राहक और बिल हिस्ट्री", "डैशबोर्ड और रिपोर्ट", "इन्वेंटरी एक्सेस / पूरा स्टॉक मैनेज करें", "एक से अधिक शॉप ब्रांच का एक्सेस"]
    }
  },
  {
    id: "custom",
    name: { en: "Custom Plan", hi: "कस्टम प्लान" },
    duration: { en: "Custom duration", hi: "कस्टम अवधि" },
    description: {
      en: "A subscription designed around your business requirements, preferred duration and usage.",
      hi: "आपके बिजनेस की जरूरत, पसंदीदा अवधि और उपयोग के अनुसार तैयार किया गया प्लान।"
    },
    features: {
      en: ["Flexible subscription duration", "Personalised plan and pricing", "Dedicated assistance from BillBox support"],
      hi: ["आपकी जरूरत के अनुसार लचीली अवधि", "आपके लिए खास प्लान और कीमत", "BillBox सपोर्ट से विशेष सहायता"]
    },
    custom: true
  }
];

const TEXT = {
  en: {
    page: "SUBSCRIPTION",
    title: "Subscription & Billing",
    subtitle: "Manage your plan and keep your jewellery billing running smoothly.",
    dashboard: "Dashboard",
    planEyebrow: "YOUR CURRENT PLAN",
    started: "Started on",
    validUntil: "Valid until",
    active: "Active",
    expired: "Expired",
    pending: "Pending",
    notActive: "No active plan",
    daysLeft: "days remaining",
    choose: "Choose your plan",
    chooseDesc: "All paid plans include unlimited bills. No per-bill fee.",
    popular: "MOST POPULAR",
    current: "CURRENT PLAN",
    renew: "Contact for Renewal",
    trial: "Request Free Trial",
    activate: "Contact to Activate",
    customAction: "Discuss Custom Plan",
    helpTitle: "Need help with activation or renewal?",
    helpText: "Contact BillBox support on WhatsApp. Our team will guide you.",
    support: "WhatsApp Support",
    loading: "Loading subscription...",
    noLogin: "Please log in to view your subscription.",
    loadError: "Subscription details could not be loaded. Please try again.",
    missing: "Subscription record was not found for this shop.",
    owner: "Owner",
    shop: "Shop",
    email: "Registered email",
    uid: "Shop UID",
    footnote: "Plan activation and renewal are confirmed by the BillBox team. This page does not collect payment or change your subscription automatically."
  },
  hi: {
    page: "सब्सक्रिप्शन",
    title: "सब्सक्रिप्शन और बिलिंग",
    subtitle: "अपना प्लान मैनेज करें और अपनी ज्वेलरी बिलिंग जारी रखें।",
    dashboard: "डैशबोर्ड",
    planEyebrow: "आपका वर्तमान प्लान",
    started: "शुरू होने की तारीख",
    validUntil: "मान्य तारीख",
    active: "चालू",
    expired: "समाप्त",
    pending: "पेंडिंग",
    notActive: "कोई एक्टिव प्लान नहीं",
    daysLeft: "दिन बाकी",
    choose: "अपना प्लान चुनें",
    chooseDesc: "सभी पेड प्लान में अनलिमिटेड बिल। प्रति बिल कोई शुल्क नहीं।",
    popular: "सबसे लोकप्रिय",
    current: "वर्तमान प्लान",
    renew: "रिन्यूअल के लिए संपर्क करें",
    trial: "फ्री ट्रायल के लिए अनुरोध करें",
    activate: "एक्टिवेट करने के लिए संपर्क करें",
    customAction: "कस्टम प्लान के लिए बात करें",
    helpTitle: "एक्टिवेशन या रिन्यूअल में मदद चाहिए?",
    helpText: "WhatsApp पर BillBox सपोर्ट से संपर्क करें। हमारी टीम आपकी मदद करेगी।",
    support: "WhatsApp सपोर्ट",
    loading: "सब्सक्रिप्शन लोड हो रहा है...",
    noLogin: "सब्सक्रिप्शन देखने के लिए पहले लॉगिन करें।",
    loadError: "सब्सक्रिप्शन की जानकारी लोड नहीं हो सकी। दोबारा प्रयास करें।",
    missing: "इस दुकान का सब्सक्रिप्शन रिकॉर्ड नहीं मिला।",
    owner: "मालिक",
    shop: "दुकान",
    email: "रजिस्टर्ड ईमेल",
    uid: "शॉप UID",
    footnote: "प्लान का एक्टिवेशन और रिन्यूअल BillBox टीम द्वारा कन्फर्म किया जाता है। इस पेज से पेमेंट या प्लान अपने आप अपडेट नहीं होता।"
  }
};

const toDate = (value) => {
  if (!value) return null;
  const date = typeof value?.toDate === "function" ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value, language) => {
  const date = toDate(value);
  return date
    ? date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit", month: "short", year: "numeric"
    })
    : "—";
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export default function Subscription() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    shopName: "BillBox", ownerName: "", logoUrl: "", language: "en", theme: "dark"
  });
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const language = profile.language === "hi" ? "hi" : "en";
  const theme = profile.theme === "light" ? "light" : "dark";
  const t = TEXT[language];

  const loadData = useCallback(async (currentUser = auth.currentUser) => {
    if (!currentUser) {
      setUser(null);
      setError(TEXT.en.noLogin);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [shopSnap, subscriptionSnap] = await Promise.all([
        getDoc(doc(db, "shops", currentUser.uid)),
        getDoc(doc(db, "subscriptions", currentUser.uid))
      ]);

      if (shopSnap.exists()) {
        const shop = shopSnap.data();
        setProfile({
          shopName: shop.shopName || "BillBox",
          ownerName: shop.ownerName || "",
          logoUrl: shop.logoUrl || "",
          language: shop.language === "hi" ? "hi" : "en",
          theme: shop.theme === "light" ? "light" : "dark"
        });
      }

      setSubscription(
        subscriptionSnap.exists()
          ? { id: subscriptionSnap.id, ...subscriptionSnap.data() }
          : null
      );

      if (!subscriptionSnap.exists()) setError("SUBSCRIPTION_NOT_FOUND");
    } catch (err) {
      console.error("Subscription page load error:", err);
      setError(err?.code === "permission-denied" ? "PERMISSION_DENIED" : "LOAD_FAILED");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) loadData(currentUser);
      else {
        setSubscription(null);
        setError(TEXT.en.noLogin);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [loadData]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  }, [theme]);

  const endDate = toDate(subscription?.endAt);
  const startDate = toDate(subscription?.startAt);
  const isActive =
    String(subscription?.status || "").toLowerCase() === "active" &&
    !!endDate &&
    endDate.getTime() > Date.now();

  const statusText = isActive
    ? t.active
    : String(subscription?.status || "").toLowerCase() === "pending"
      ? t.pending
      : endDate && endDate.getTime() <= Date.now()
        ? t.expired
        : t.notActive;

  const daysLeft = isActive
    ? Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / 86400000))
    : 0;

  const errorText = useMemo(() => {
    if (error === "PERMISSION_DENIED") {
      return language === "hi"
        ? "Firestore Rules दुकान को अपना subscription पढ़ने की अनुमति नहीं दे रहे हैं।"
        : "Firestore Rules are not allowing this shop to read its own subscription.";
    }
    if (error === "SUBSCRIPTION_NOT_FOUND") return t.missing;
    if (error === "LOAD_FAILED") return t.loadError;
    return error;
  }, [error, language, t]);

  const contactWhatsApp = (plan = null) => {
    const message = [
      "Hello BillBox Support,",
      plan
        ? plan.custom
          ? "I am interested in a Custom BillBox subscription plan. Please discuss the available duration and a plan tailored to my business requirements."
          : `I want to activate/renew the ${plan.name.en} plan (${money(plan.price)} for ${plan.duration.en}).`
        : "I need help with my subscription.",
      `${t.shop}: ${profile.shopName || subscription?.shopName || "My Shop"}`,
      `${t.owner}: ${profile.ownerName || subscription?.ownerName || "Shop Owner"}`,
      `${t.email}: ${user?.email || "Not available"}`,
      `${t.uid}: ${user?.uid || "Not available"}`,
      `Current plan: ${subscription?.planName || "No plan assigned"}`,
      `Current status: ${subscription?.status || "Not available"}`,
      `Valid until: ${formatDate(subscription?.endAt, "en")}`
    ].join("\n");

    window.open(
      `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (loading) {
    return <PageLoader loading={true} message={t.loading} fullScreen={true} />;
  }

  if (!user) {
    return (
      <div className={`new-bill-page bill-theme-${theme}`} data-theme={theme}>
        <div className="bill-profile-error">
          <h2>{t.noLogin}</h2>
          <button className="print-bill" onClick={() => navigate("/login")}>
            {language === "hi" ? "लॉगिन करें" : "Log in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`new-bill-page bill-theme-${theme} bb-subscription-page`}
      data-theme={theme}
      data-language={language}
    >
      <header className="sales-header">
        <div className="sales-brand">
          {profile.logoUrl ? (
            <img
              src={profile.logoUrl}
              alt={profile.shopName}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="sales-brand-fallback">
              {String(profile.shopName || "B").trim().charAt(0).toUpperCase()}
            </div>
          )}
          <div className="bb-subscription-brand-copy">
            <span>{profile.shopName}</span>
            <strong>
              {language === "hi"
                ? "सब्सक्रिप्शन और बिलिंग"
                : "SUBSCRIPTION & BILLING"}
            </strong>
          </div>
        </div>
        <button
          type="button"
          className="sales-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={16} /> {t.dashboard}
        </button>
      </header>

      <main className="bill-container bb-subscription-container">
        <div className="page-heading bb-subscription-page-heading">
          <div>
            <span>{t.page}</span>
            <h2>{t.title}</h2>
            <p>{t.subtitle}</p>
          </div>
          <div className="bill-date">
            <span>{language === "hi" ? "आज की तारीख" : "TODAY"}</span>
            <strong>
              {new Date().toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN")}
            </strong>
          </div>
        </div>

        {error && (
          <div className="bb-subscription-error" role="alert">
            <ShieldCheck size={19} />
            <div>
              <strong>{language === "hi" ? "सब्सक्रिप्शन जानकारी" : "Subscription information"}</strong>
              <p>{errorText}</p>
              <button type="button" onClick={() => loadData(user)} disabled={loading}>
                <RefreshCw size={14} /> {language === "hi" ? "दोबारा प्रयास करें" : "Try again"}
              </button>
            </div>
          </div>
        )}

        <section className="section-card bb-current-plan">
          <div className="bb-current-plan-icon"><Crown size={23} /></div>
          <div className="bb-current-plan-details">
            <span className="bb-subscription-eyebrow">{t.planEyebrow}</span>
            <h2>{subscription?.planName || (language === "hi" ? "कोई प्लान नहीं" : "No Plan Assigned")}</h2>
            <p>
              {isActive
                ? `${daysLeft} ${t.daysLeft}`
                : (language === "hi"
                  ? "नीचे उपलब्ध प्लान देखें या हमारी टीम से संपर्क करें।"
                  : "Choose a plan below or contact our team to activate your subscription.")}
            </p>
          </div>
          <div className={`bb-subscription-status ${isActive ? "active" : "inactive"}`}>
            <span /> {statusText}
          </div>
          <div className="bb-current-plan-dates">
            <div><CalendarDays size={15} /><span>{t.started}</span><strong>{formatDate(startDate, language)}</strong></div>
            <div><Clock3 size={15} /><span>{t.validUntil}</span><strong>{formatDate(endDate, language)}</strong></div>
          </div>
        </section>

        <section className="bb-plan-section">
          <div className="bb-plan-section-heading">
            <div>
              <span className="bb-subscription-eyebrow"><Sparkles size={13} /> BILLBOX PLANS</span>
              <h2>{t.choose}</h2>
              <p>{t.chooseDesc}</p>
            </div>
          </div>

          <div className="bb-plan-grid">
            {PLANS.map((plan) => {
              const isCurrent = subscription?.planId === plan.id && isActive;
              return (
                <article
                  className={`section-card bb-plan-card ${plan.popular ? "popular" : ""} ${plan.custom ? "custom" : ""} ${isCurrent ? "current" : ""}`}
                  key={plan.id}
                >
                  {plan.popular && <div className="bb-plan-popular">{t.popular}</div>}
                  {isCurrent && <div className="bb-plan-current"><BadgeCheck size={13} /> {t.current}</div>}
                  <div className="bb-plan-name">
                    {plan.custom && <Sparkles size={16} />}
                    {plan.name[language]}
                  </div>
                  {plan.custom ? (
                    <div className="bb-plan-price bb-plan-custom-price">
                      {language === "hi" ? "आपके लिए खास प्लान" : "A plan made for you"}
                    </div>
                  ) : plan.discount ? (
                    <div className="bb-plan-offer">
                      <span className="bb-plan-discount">{plan.discount}% OFF</span>
                      <div className="bb-plan-price-row">
                        <del className="bb-plan-original-price">{money(plan.originalPrice)}</del>
                        <div className="bb-plan-price">
                          {money(plan.price)} <small>/ {plan.duration[language]}</small>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bb-plan-price">
                      {money(plan.price)} <small>/ {plan.duration[language]}</small>
                    </div>
                  )}
                  <p className="bb-plan-description">{plan.description[language]}</p>
                  <ul>
                    {plan.features[language].map((feature) => (
                      <li key={feature}><Check size={15} /> {feature}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="print-bill bb-plan-action"
                    onClick={() => contactWhatsApp(plan)}
                  >
                    <MessageCircle size={16} />
                    {plan.custom ? t.customAction : isCurrent ? t.renew : plan.price === 0 ? t.trial : t.activate}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section-card bb-subscription-help">
          <div className="bb-subscription-help-icon"><MessageCircle size={20} /></div>
          <div>
            <h3>{t.helpTitle}</h3>
            <p>{t.helpText}</p>
          </div>
          <button type="button" className="sales-back" onClick={() => contactWhatsApp()}>
            <MessageCircle size={16} /> {t.support}
          </button>
        </section>

        <p className="bb-subscription-footnote">{t.footnote}</p>
      </main>
    </div>
  );
}

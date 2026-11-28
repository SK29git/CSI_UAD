import React, { useState } from "react";

export default function MobileLocationsTab({
  group = "BMW",
  customerFirstName = "Ahmed",
  lang = "en",
}) {
  const [locMode, setLocMode] = useState("sales"); // 'sales' | 'service' | 'bodyshop'
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const brandName = isBMW ? "BMW" : "Geely";
  const greetingName = customerFirstName || "Ahmed";

  const locations = [
    {
      id: "szr",
      branch: "Sheikh Zayed Road",
      branchAr: "شارع الشيخ زايد",
      city: "Dubai",
      cityAr: "دبي",
      mapUrl: "https://maps.google.com/?q=AGMC+Sheikh+Zayed+Road+Dubai",
    },
    {
      id: "motorcity",
      branch: "Motor City",
      branchAr: "موتور سيتي",
      city: "Dubai",
      cityAr: "دبي",
      mapUrl: "https://maps.google.com/?q=AGMC+Motor+City+Dubai",
    },
    {
      id: "deira",
      branch: "Deira",
      branchAr: "ديرة",
      city: "Dubai",
      cityAr: "دبي",
      mapUrl: "https://maps.google.com/?q=AGMC+Deira+Dubai",
    },
    {
      id: "sharjah",
      branch: "Sharjah",
      branchAr: "الشارقة",
      city: "Sharjah",
      cityAr: "الشارقة",
      mapUrl: "https://maps.google.com/?q=AGMC+Sharjah",
    },
    {
      id: "rak",
      branch: "Ras Al Khaimah",
      branchAr: "رأس الخيمة",
      city: "Ras Al Khaimah",
      cityAr: "رأس الخيمة",
      mapUrl: "https://maps.google.com/?q=AGMC+Ras+Al+Khaimah",
    },
    {
      id: "fujairah",
      branch: "Fujairah",
      branchAr: "الفجيرة",
      city: "Fujairah",
      cityAr: "الفجيرة",
      mapUrl: "https://maps.google.com/?q=AGMC+Fujairah",
    },
  ];

  return (
    <div
      style={{
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        marginTop: "6px",
      }}
    >
      <style>{`
        .loc-seg {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          background: #f6f6f6;
          border-radius: 12px;
          padding: 4px;
          margin-top: 20px;
          gap: 3px;
        }
        .loc-seg button {
          height: 42px;
          border: 0;
          border-radius: 9px;
          background: none;
          font-size: 13.5px;
          font-weight: 500;
          cursor: pointer;
          color: #4b5560;
          font-family: inherit;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 0 4px;
          line-height: 1.2;
          transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
        }
        .loc-seg button[aria-pressed="true"] {
          background: #ffffff;
          color: #111418;
          font-weight: 600;
          box-shadow: 0 1px 3px rgba(0,0,0,0.08);
        }
        .loc-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 16px;
        }
        .loc-card {
          border: 1px solid #e3e6ea;
          border-radius: 14px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          background: #ffffff;
        }
        .loc-card-top {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }
        .loc-card-disc {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: #f6f6f6;
          border: 1px solid #e6e6e6;
          display: grid;
          place-items: center;
          flex: none;
        }
        .loc-card b {
          font-size: 15.5px;
          font-weight: 600;
          display: block;
          color: #111418;
          line-height: 1.25;
        }
        .loc-card .loc-city {
          font-size: 13px;
          color: #4b5560;
          margin-top: 2px;
        }
        .loc-card .loc-hours {
          font-size: 13px;
          color: #4b5560;
          margin-top: 2px;
        }
        .loc-card-actions {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
        }
        .loc-card-actions a {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 44px;
          border: 1px solid #cfd3d8;
          border-radius: 10px;
          text-decoration: none;
          color: #111418;
          font-size: 14px;
          font-weight: 500;
          background: #ffffff;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease;
        }
        .loc-card-actions a:hover {
          background: #f6f6f6;
          border-color: #b0b6be;
        }
        .loc-disclaimer {
          font-size: 12px;
          color: #6b737c;
          text-align: center;
          margin-top: 20px;
          margin-bottom: 8px;
          line-height: 1.4;
        }
      `}</style>

      {/* Heading & Greeting */}
      <h1
        style={{
          fontSize: "22px",
          fontWeight: 650,
          letterSpacing: "-0.01em",
          lineHeight: 1.2,
          margin: "0 0 4px",
          color: "#111418",
        }}
      >
        {lang === "ar" ? "فروعنا ومواقعنا" : "Find us"}
      </h1>
      <p
        style={{
          fontSize: "14.5px",
          color: "#4b5560",
          margin: 0,
          lineHeight: 1.4,
        }}
      >
        {lang === "ar"
          ? `عزيزي ${greetingName}، هل تزورنا لصالات العرض أم مراكز الخدمة أم ورشة الهيكل؟`
          : `Dear ${greetingName}, are you visiting for sales, service or body-shop?`}
      </p>

      {/* Segmented Control */}
      <div className="loc-seg" role="tablist">
        <button
          type="button"
          role="tab"
          aria-pressed={locMode === "sales"}
          onClick={() => setLocMode("sales")}
        >
          {lang === "ar" ? "صالات العرض" : "Sales showrooms"}
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={locMode === "service"}
          onClick={() => setLocMode("service")}
        >
          {lang === "ar" ? "مراكز الخدمة" : "Service centres"}
        </button>
        <button
          type="button"
          role="tab"
          aria-pressed={locMode === "bodyshop"}
          onClick={() => setLocMode("bodyshop")}
        >
          {lang === "ar" ? "ورشة الهيكل" : "Body-Shop"}
        </button>
      </div>

      {/* Locations List */}
      <div className="loc-list">
        {locations.map((loc) => (
          <div key={loc.id} className="loc-card">
            <div className="loc-card-top">
              <div className="loc-card-disc">
                <svg
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="#111418"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b>
                  {lang === "ar" ? loc.branchAr : loc.branch}
                </b>
                <div className="loc-city">
                  {lang === "ar" ? loc.cityAr : loc.city}
                </div>
                <div className="loc-hours">
                  {locMode === "sales"
                    ? lang === "ar"
                      ? "أوقات المعرض: [ساعات العمل]"
                      : "Showroom hours: [Opening hours]"
                    : locMode === "service"
                    ? lang === "ar"
                      ? "أوقات مركز الخدمة: [ساعات العمل]"
                      : "Service hours: [Opening hours]"
                    : lang === "ar"
                    ? "أوقات ورشة الهيكل: [ساعات العمل]"
                    : "Body-Shop hours: [Opening hours]"}
                </div>
              </div>
            </div>

            <div className="loc-card-actions">
              <a
                href={loc.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="3 11 22 2 13 21 11 13 3 11" />
                </svg>
                <span>{lang === "ar" ? "الاتجاهات" : "Directions"}</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Note / Disclaimer */}
      <p className="loc-disclaimer">
        {lang === "ar"
          ? "عرض جميع الفروع والمواقع حالياً."
          : `Showing all ${
              locMode === "sales"
                ? "sales showroom"
                : locMode === "service"
                ? "service centre"
                : "body-shop"
            } locations.`}
      </p>
    </div>
  );
}

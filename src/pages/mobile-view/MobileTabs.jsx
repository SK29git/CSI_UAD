import React from "react";

export default function MobileTabs({ activeTab, onSelectTab, lang = "en" }) {
  const tabs = [
    {
      id: "sales",
      label: lang === "ar" ? "المبيعات" : "Sales",
    },
    {
      id: "service",
      label: lang === "ar" ? "الصيانة" : "Service",
    },
    {
      id: "feedback",
      label: lang === "ar" ? "الملاحظات" : "Feedback",
    },
    {
      id: "locations",
      label: lang === "ar" ? "الفروع" : "Locations",
    },
  ];

  return (
    <nav
      className="tabs"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
        gap: "8px",
        padding: "12px 14px",
        background: "#f4f4f4",
        borderTop: "1px solid #e3e6ea",
        borderBottom: "1px solid #e3e6ea",
        position: "sticky",
        top: 0,
        zIndex: 20,
      }}
    >
      {tabs.map((tab) => {
        const isActive =
          activeTab === tab.id ||
          (tab.id === "feedback" && activeTab === "survey");

        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectTab(tab.id)}
            style={{
              height: "44px",
              border: isActive ? "1px solid #111418" : "1px solid #dcdfe3",
              borderRadius: "12px",
              background: isActive ? "#111418" : "#ffffff",
              fontSize: "14px",
              fontWeight: isActive ? 500 : 400,
              color: isActive ? "#ffffff" : "#111418",
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
              transition: "all 0.15s ease",
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}

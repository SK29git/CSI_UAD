import React, { useState, useEffect } from "react";
import { useSearchParams, useParams, useNavigate } from "react-router-dom";
import MobileHeader from "./MobileHeader";
import MobileTabs from "./MobileTabs";
import MobileServiceTab from "./MobileServiceTab";
import MobileSalesTab from "./MobileSalesTab";
import MobileSurveyTab from "./MobileSurveyTab";
import MobileLocationsTab from "./MobileLocationsTab";
import { findServiceCustomer } from "../../utils/api";

export default function MobileViewPage({ defaultTab = "service" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParams = useParams();
  const navigate = useNavigate();

  // Tab resolution
  const pathTab = routeParams.tab || defaultTab;
  const paramTab = searchParams.get("tab");
  const initialTab = paramTab || pathTab || "service";
  const [activeTab, setActiveTab] = useState(initialTab);

  // Group resolution: ?group=BMW or ?group=Geely
  const rawGroup = searchParams.get("group") || "Geely";
  const group = rawGroup.toUpperCase() === "BMW" ? "BMW" : "Geely";

  // Language state: 'en' | 'ar'
  const [lang, setLang] = useState(searchParams.get("lang") || "en");

  // Customer resolution from query params
  const paramPhone = searchParams.get("phone") || searchParams.get("mobile") || "0543408597";
  const paramPlate = searchParams.get("plate") || searchParams.get("licensePlate") || "26578-20-AD";
  const [customer, setCustomer] = useState(null);
  const [customerFirstName, setCustomerFirstName] = useState("Ahmed");

  // Auto-fetch customer profile by phone if available
  useEffect(() => {
    if (!paramPhone) return;
    async function loadCustomer() {
      try {
        const res = await findServiceCustomer(paramPhone);
        if (res && res.data) {
          const raw = res.data.result
            ? (Array.isArray(res.data.result) ? res.data.result[0] : res.data.result)
            : (res.data.customer || res.data);
          setCustomer(raw);
          const fName =
            raw?.customerDetail?.individual?.givenName ||
            raw?.firstName ||
            (raw?.name ? raw.name.trim().split(/\s+/)[0] : "") ||
            "";
          if (fName) setCustomerFirstName(fName);
        }
      } catch (e) {
        console.warn("loadCustomer error:", e);
      }
    }
    loadCustomer();
  }, [paramPhone]);

  // Keep activeTab in sync with route / query
  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    // Update URL query parameter without losing other params
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", tabId);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen bg-[#F9FAFB] text-black font-sans flex flex-col justify-between py-3 px-2 sm:px-4"
    >
      <div className="w-full max-w-md mx-auto bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
        {/* Main Content Area */}
        <div className="space-y-3.5">
          {/* Header with dynamic AGMC | BMW or Geely Logo & Language Toggle */}
          <MobileHeader group={group} lang={lang} setLang={setLang} />

          {/* Sticky 4-Tab Bar */}
          <MobileTabs activeTab={activeTab} onSelectTab={handleSelectTab} lang={lang} />

          {/* Tab Views */}
          <div className="pt-1">
            {activeTab === "service" && (
              <MobileServiceTab
                group={group}
                customer={customer}
                customerFirstName={customerFirstName}
                customerPhone={paramPhone}
                customerPlate={paramPlate}
                lang={lang}
              />
            )}

            {activeTab === "sales" && (
              <MobileSalesTab
                group={group}
                customer={customer}
                customerFirstName={customerFirstName}
                customerPhone={paramPhone}
                lang={lang}
              />
            )}

            {activeTab === "survey" && (
              <MobileSurveyTab
                group={group}
                customer={customer}
                customerFirstName={customerFirstName}
                customerPhone={paramPhone}
                lang={lang}
              />
            )}

            {activeTab === "locations" && (
              <MobileLocationsTab
                group={group}
                customerFirstName={customerFirstName}
                lang={lang}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-gray-100 text-center">
          <p className="text-[10px] text-gray-400 font-medium">
            {lang === "ar" ? "مشغل بواسطة CS Infocomm" : "Powered by CS Infocomm"}
          </p>
        </div>
      </div>
    </div>
  );
}

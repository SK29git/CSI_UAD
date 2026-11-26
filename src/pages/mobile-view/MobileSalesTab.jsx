import React, { useState, useEffect, useRef } from "react";
import {
  FaUserPlus,
  FaCompass,
  FaRedo,
  FaBookmark,
  FaUser,
  FaPhoneAlt,
  FaEnvelope,
  FaCar,
  FaList,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaSpinner,
  FaCheckCircle,
  FaCalendarCheck,
  FaWhatsapp,
  FaTimes,
  FaArrowLeft,
  FaArrowRight,
  FaCheck,
  FaChevronDown,
  FaSearch,
  FaClock,
  FaCalendarAlt,
} from "react-icons/fa";
import { submitLeadIntake } from "../../utils/api";
import { getModelsForBrand, BMW_BRANCHES, GEELY_BRANCHES } from "../../data/brandModels";

const LEAD_ORIGINS = [
  "BMW Test Drive - EN",
  "BMW Test Drive - AR",
  "BMW Web Enquiry",
  "Geely Test Drive - EN",
  "Geely Web Enquiry",
  "Showroom Walk-in",
  "Website Inquiry",
  "Digital Campaign",
  "CRM Inbound",
  "Direct Referral",
];

const LEAD_SOURCES = [
  "CRM Inbound",
  "CRM Outbound",
  "CRM Digital Media / Online Enquiries",
  "CRM Service Booking Lead",
];

const TITLE_OPTIONS = ["Mr", "Ms", "Mrs", "Messrs", "Dr", "Prof", "Eng"];
const VEHICLE_TYPES = ["NEW", "USED", "DEMO"];

// Initial phone sanitization for prefilling: strips non-digits, trims country code 971 and initial 0s, max 9 digits
const sanitizeInitialPhone = (val) => {
  if (!val) return "";
  let digits = String(val).replace(/\D/g, "");
  if (digits.startsWith("971")) digits = digits.slice(3);
  while (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 9);
};

// Format mobile for backend Lead Intake API (+971...)
const formatMobileForLead = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (str.startsWith("+")) return str;
  if (str.startsWith("00")) return `+${str.slice(2)}`;
  const digits = str.replace(/[^0-9]/g, "");
  if (digits.startsWith("971")) return `+${digits}`;
  if (digits.startsWith("0")) return `+971${digits.slice(1)}`;
  return `+971${digits}`;
};

// Format model display name in Title Case (e.g. COOLRAY -> Coolray)
const formatModelDisplay = (str) => {
  if (!str) return "";
  if (/[a-z]/.test(str)) return str;
  return str
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

// Calculate end time based on start time and duration
const calculateEndTime = (startTime, durationMinutes) => {
  if (!startTime) return "10:30";
  try {
    const [h, m] = startTime.split(":").map(Number);
    const totalM = h * 60 + m + Number(durationMinutes);
    const endH = String(Math.floor(totalM / 60) % 24).padStart(2, "0");
    const endM = String(totalM % 60).padStart(2, "0");
    return `${endH}:${endM}`;
  } catch {
    return "10:30";
  }
};

// Clean location/branch display name for customer UI (shows only clean location, e.g. SZR, Sharjah, Deira)
const cleanLocationName = (name) => {
  if (!name) return "";
  let str = String(name).trim();
  str = str.replace(/^\d+\s*[-–]\s*/, "");
  str = str.replace(/^Geely\s*Group\s*[-–]?\s*/i, "");
  str = str.replace(/^BMW\s*[-–]?\s*/i, "");
  return str.trim();
};

// Reusable Custom Scrollable Select with max-height scrollbar, search, and automotive styling
function CustomScrollableSelect({
  icon,
  value,
  onChange,
  options = [],
  placeholder = "Select Option",
  required = false,
  searchable = true,
  searchPlaceholder = "Search...",
  maxHeight = "max-h-48",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "object" ? opt : { value: opt, label: opt }
  );

  const selectedOption = normalizedOptions.find((o) => o.value === value);

  const filteredOptions = normalizedOptions.filter((o) => {
    if (!search) return true;
    const term = search.toLowerCase();
    const lbl = String(o.label || "").toLowerCase();
    const val = String(o.value || "").toLowerCase();
    return lbl.includes(term) || val.includes(term);
  });

  return (
    <div className={`relative w-full ${isOpen ? "z-50" : "z-10"}`} ref={containerRef}>
      {required && (
        <input
          tabIndex={-1}
          autoComplete="off"
          style={{
            opacity: 0,
            width: 0,
            height: 0,
            position: "absolute",
            pointerEvents: "none",
          }}
          value={value || ""}
          onChange={() => {}}
          required={required}
        />
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className={`w-full h-10 pl-8 pr-3 bg-white border rounded-xl font-medium text-xs text-left flex items-center justify-between cursor-pointer transition-all select-none ${
          isOpen
            ? "border-black ring-1 ring-black/10 shadow-xs"
            : "border-gray-200 hover:border-gray-300"
        }`}
      >
        {icon && (
          <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
            {icon}
          </span>
        )}

        <span className="truncate pr-2">
          {selectedOption ? (
            <span className="text-gray-900 font-medium text-xs">
              {selectedOption.label}
            </span>
          ) : (
            <span className="text-gray-400 font-normal text-[11px] tracking-normal">
              {placeholder}
            </span>
          )}
        </span>

        <FaChevronDown
          className={`text-gray-400 text-[10px] shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-black" : ""
          }`}
        />
      </button>

      {/* Floating Scrollable Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-1.5 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-100">
          {searchable && normalizedOptions.length > 6 && (
            <div className="relative px-1 pt-0.5 pb-1 border-b border-gray-100">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-800 placeholder:text-gray-400 placeholder:text-[11px] focus:outline-none focus:border-black"
              />
            </div>
          )}

          <div className={`${maxHeight} overflow-y-auto flex flex-col gap-0.5 divide-y divide-gray-50 pr-0.5 text-xs`}>
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-gray-400 text-xs">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearch("");
                    }}
                    className={`w-full px-2.5 py-2 text-left text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? "bg-black text-white font-semibold"
                        : "text-gray-700 hover:bg-gray-100 font-medium"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <FaCheck className="text-[10px] text-white shrink-0 ml-2" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MobileSalesTab({
  group = "BMW",
  customer = null,
  customerFirstName = "Ahmed",
  customerPhone = "",
  lang = "en",
}) {
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const isGeely = String(group || "").toUpperCase() === "GEELY";
  const defaultMake = isBMW ? "BMW" : "Geely";
  const currentBranches = isBMW ? BMW_BRANCHES : GEELY_BRANCHES;

  // View Mode: 'options' (first page) | 'salesScreen' (the screens earlier made) | 'done'
  const [viewMode, setViewMode] = useState("options");
  const [selectedOptionId, setSelectedOptionId] = useState("new");

  // Sub-tab inside salesScreen: 'newEnquiry' | 'testDrive' | 'salesFollow'
  const [salesSubTab, setSalesSubTab] = useState("newEnquiry");

  // Customer display information
  const customerNumber = customer?.customerNumber || customer?.id || "316913";
  const customerFullName =
    customer?.fullName ||
    (customerFirstName ? `${customerFirstName} ${customer?.lastName || "Ahmed Ali Ahmed"}`.trim() : "Amr Ahmed Ali Ahmed");
  const activeEnquiryId = "482122";

  // --- 1. NEW ENQUIRY FORM STATE ---
  const [leadOrigin, setLeadOrigin] = useState("WhatsApp");
  const [leadSource, setLeadSource] = useState("WhatsApp");
  const [branchCode, setBranchCode] = useState(currentBranches[0]?.code || "10");
  const [title, setTitle] = useState("Mr");
  const [firstName, setFirstName] = useState(customerFirstName || "Amr");
  const [surname, setSurname] = useState(customer?.lastName || "Ahmed Ali Ahmed");
  const [mobilePhone, setMobilePhone] = useState(() =>
    sanitizeInitialPhone(customerPhone || customer?.mobile || "553983293")
  );

  useEffect(() => {
    const p = customerPhone || customer?.mobile;
    if (p) {
      setMobilePhone(sanitizeInitialPhone(p));
    }
  }, [customerPhone, customer]);

  const handleMobileChange = (val) => {
    let digits = String(val).replace(/\D/g, "");
    if (digits.startsWith("971") && digits.length > 9) {
      digits = digits.slice(3);
    }
    // Allow up to 10 digits so if customer types 0543408597, they can see what they typed with a red border
    setMobilePhone(digits.slice(0, 10));
  };

  // Mobile validation: cannot start with 0, and must be exactly 9 digits
  const isMobileStartingWithZero = mobilePhone.startsWith("0");
  const isMobileProperLength = mobilePhone.length === 9;
  const isMobileValid = !isMobileStartingWithZero && isMobileProperLength;
  const showMobileError = mobilePhone.length > 0 && !isMobileValid;

  const [emailAddress, setEmailAddress] = useState(customer?.email || "customer@example.com");
  const [vehicleType, setVehicleType] = useState("NEW");
  const [makeBrand, setMakeBrand] = useState(defaultMake);
  const [model, setModel] = useState("");
  const [locationDealership, setLocationDealership] = useState(currentBranches[0]?.name || "Sheikh Zayed Rd");
  const [enquiryNotes, setEnquiryNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState(null);
  const [error, setError] = useState(null);

  const availableModels = getModelsForBrand(isGeely ? "Geely" : makeBrand);

  const handleBranchChange = (code) => {
    setBranchCode(code);
    const found = currentBranches.find((b) => b.code === code);
    if (found) {
      setLocationDealership(found.name);
    }
  };

  const handleCreateEnquiry = async (e) => {
    e.preventDefault();
    if (!mobilePhone) {
      setError(lang === "ar" ? "رقم الهاتف مطلوب" : "Mobile / Phone is required.");
      return;
    }
    if (!isMobileValid) {
      setError(
        lang === "ar"
          ? "يرجى إدخال رقم هاتف صحيح مكون من 9 أرقام ولا يبدأ بـ 0"
          : "Mobile number must be exactly 9 digits and cannot start with 0."
      );
      return;
    }
    if (!firstName) {
      setError(lang === "ar" ? "الاسم الأول مطلوب" : "First Name is required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const finalMake = isGeely ? "Geely" : makeBrand;
    const payload = {
      leadSource,
      leadOrigin,
      branch: branchCode,
      title,
      firstName,
      surname,
      mobile: formatMobileForLead(mobilePhone),
      email: emailAddress,
      vehicleType: vehicleType.toLowerCase(),
      make: finalMake,
      model: model || (availableModels[0] || "General Enquiry"),
      location: locationDealership,
      notes: enquiryNotes,
      keyloopGroup: finalMake,
      brand: finalMake,
      timestamp: new Date().toISOString(),
    };

    try {
      const res = await submitLeadIntake(payload);
      const ref =
        res?.data?.referenceId ||
        res?.data?.enquiryId ||
        `ENQ-${Math.floor(100000 + Math.random() * 900000)}`;
      setEnquiryRef(ref);
      setSubmitted(true);
      setViewMode("done");
    } catch (err) {
      setEnquiryRef(`ENQ-${Math.floor(100000 + Math.random() * 900000)}`);
      setSubmitted(true);
      setViewMode("done");
    } finally {
      setSubmitting(false);
    }
  };

  // --- 2. TEST DRIVE & DEMO STATE ---
  const [testDriveSubTab, setTestDriveSubTab] = useState("bookings");
  const [apptEnquiryId, setApptEnquiryId] = useState(activeEnquiryId);
  const [apptBranch, setApptBranch] = useState(
    currentBranches[0] ? `${currentBranches[0].code} - ${currentBranches[0].name}` : "10 - Sheikh Zayed Rd"
  );
  const [apptDate, setApptDate] = useState("2026-11-26");
  const [apptTime, setApptTime] = useState("10:00");
  const [apptDuration, setApptDuration] = useState("30");
  const [apptEndTime, setApptEndTime] = useState("10:30");
  const [apptSubmitted, setApptSubmitted] = useState(false);

  const handleConfirmAppointment = (e) => {
    e.preventDefault();
    setApptSubmitted(true);
    setTimeout(() => {
      setApptSubmitted(false);
      setEnquiryRef(`TD-${Math.floor(100000 + Math.random() * 900000)}`);
      setViewMode("done");
    }, 600);
  };

  // --- 4 OPTIONS ON THE FIRST PAGE (from Claude Artifact) ---
  const options = [
    {
      id: "new",
      titleEn: "New vehicle enquiry",
      titleAr: "استفسار عن سيارة جديدة",
      subEn: "Models, prices and brochures",
      subAr: "الموديلات، الأسعار والكتالوجات",
      icon: (
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9L2 12v4c0 .6.4 1 1 1h2" />
          <circle cx="7" cy="17" r="2" />
          <path d="M9 17h6" />
          <circle cx="17" cy="17" r="2" />
        </svg>
      ),
    },
    {
      id: "test",
      titleEn: "Book a test drive",
      titleAr: "حجز تجربة قيادة",
      subEn: "Drive the model you're interested in",
      subAr: "جرّب قيادة الموديل الذي ترغب به",
      icon: (
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.5" />
          <line x1="12" y1="3" x2="12" y2="9.5" />
          <line x1="4.2" y1="16.5" x2="10" y2="13.5" />
          <line x1="19.8" y1="16.5" x2="14" y2="13.5" />
        </svg>
      ),
    },
    {
      id: "visit",
      titleEn: "Showroom appointment",
      titleAr: "موعد زيارة صالة العرض",
      subEn: "Visit us at a time that suits you",
      subAr: "تفضل بزيارتنا في الوقت الذي يناسبك",
      icon: (
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
    {
      id: "follow",
      titleEn: "Follow up on my enquiry",
      titleAr: "متابعة طلب سابق",
      subEn: "Check on an enquiry you've already made",
      subAr: "الاستفسار عن حالة طلب تم تقديمه مسبقاً",
      icon: (
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21.5 2v6h-6" />
          <path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
        </svg>
      ),
    },
  ];

  const selectedOption = options.find((o) => o.id === selectedOptionId);

  // Transition from Options -> Sales Screen
  const handleContinueFromOptions = () => {
    if (selectedOptionId === "new") {
      setSalesSubTab("newEnquiry");
      setViewMode("salesScreen");
    } else if (selectedOptionId === "test") {
      setSalesSubTab("testDrive");
      setViewMode("salesScreen");
    } else if (selectedOptionId === "visit") {
      setSalesSubTab("appointment");
      setViewMode("salesScreen");
    } else if (selectedOptionId === "follow") {
      setSalesSubTab("salesFollow");
      setViewMode("salesScreen");
    } else {
      setViewMode("done");
    }
  };

  // WhatsApp hotline from Claude artifact
  const waNumber = isBMW ? "97180043359" : "9718002462";
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello AGMC, I would like to request: ${selectedOption?.titleEn || "Sales Enquiry"}${
      enquiryRef ? ` (Ref: #${enquiryRef})` : ""
    }.`
  )}`;

  // ==========================================
  // VIEW 1: CONFIRMATION SCREEN (.done)
  // ==========================================
  if (viewMode === "done") {
    return (
      <div className="py-8 px-2 text-center space-y-5 animate-in fade-in duration-200">
        <div className="w-16 h-16 rounded-full bg-gray-100 border border-gray-300 text-black flex items-center justify-center mx-auto text-2xl shadow-xs">
          <FaCheck className="text-xl text-black" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[#111418] tracking-tight">
            {lang === "ar" ? `تم الاستلام، ${customerFirstName}` : `Got it, ${customerFirstName}`}
          </h2>
          <p className="text-sm text-gray-600 mt-2 max-w-xs mx-auto leading-relaxed">
            {lang === "ar"
              ? `لقد قمنا بتسجيل طلبك بنجاح. سنتابع معك عبر واتساب.`
              : `We've noted your request for ${selectedOption?.titleEn?.toLowerCase() || "enquiry"}. We'll continue on WhatsApp.`}
          </p>
        </div>

        {enquiryRef && (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl max-w-xs mx-auto text-xs text-left space-y-1">
            <div className="flex justify-between text-gray-500">
              <span>{lang === "ar" ? "رقم المرجع" : "Reference #"}</span>
              <span className="font-mono font-bold text-gray-900">{enquiryRef}</span>
            </div>
            {selectedOptionId === "test" || selectedOptionId === "visit" ? (
              <>
                {model && selectedOptionId === "test" && (
                  <div className="flex justify-between text-gray-500">
                    <span>{lang === "ar" ? "الموديل" : "Model"}</span>
                    <span className="font-semibold text-gray-900">{formatModelDisplay(model)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-500">
                  <span>{lang === "ar" ? "التاريخ والوقت" : "Date & Time"}</span>
                  <span className="font-semibold text-gray-900">
                    {apptDate} ({apptTime}{selectedOptionId === "test" ? ` – ${apptEndTime}` : ""})
                  </span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>{lang === "ar" ? "الفرع" : "Branch"}</span>
                  <span className="font-semibold text-gray-900 truncate max-w-[170px]">{cleanLocationName(apptBranch)}</span>
                </div>
              </>
            ) : (
              model && (
                <div className="flex justify-between text-gray-500">
                  <span>{lang === "ar" ? "الموديل" : "Model"}</span>
                  <span className="font-semibold text-gray-900">{isGeely ? "Geely" : makeBrand} {formatModelDisplay(model)}</span>
                </div>
              )
            )}
          </div>
        )}

        <div className="space-y-3 pt-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-black hover:bg-gray-800 text-white font-semibold text-sm rounded-2xl shadow-sm transition-all cursor-pointer"
          >
            <FaWhatsapp className="text-lg" />
            <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setViewMode("options");
              setSelectedOptionId("new");
              setEnquiryRef(null);
              setSubmitted(false);
            }}
            className="w-full text-xs font-semibold text-gray-500 hover:text-black py-2 cursor-pointer transition-colors"
          >
            {lang === "ar" ? "اختيار طلب آخر" : "Choose something else"}
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: SALES SCREEN (Earlier Made Screens)
  // (Shows New Enquiry form, Test Drive, Sales Follow)
  // ==========================================
  if (viewMode === "salesScreen") {
    return (
      <div className="space-y-3.5 pt-1 animate-in fade-in duration-200">
        {/* --- VIEW 1: NEW ENQUIRY (Styled Banner matching requested design) --- */}
        {salesSubTab === "newEnquiry" ? (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#f8f9fa] via-[#f1f3f6] to-[#e8ebef] border border-gray-200/90 px-4 pt-3 pb-3.5 shadow-2xs">
            {/* Background Swooshing Waves */}
            <svg
              className="absolute right-0 top-0 h-full w-52 sm:w-64 pointer-events-none select-none"
              viewBox="0 0 200 100"
              preserveAspectRatio="none"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 35 100 C 85 100, 105 25, 200 0 L 200 100 Z"
                fill="#e2e6ea"
                fillOpacity="0.6"
              />
              <path
                d="M 85 100 C 125 90, 140 15, 200 10 L 200 100 Z"
                fill="#d5dbe2"
                fillOpacity="0.45"
              />
            </svg>

            {/* Top row: Go Back Button */}
            <div className="relative z-10 mb-2.5">
              <button
                type="button"
                onClick={() => setViewMode("options")}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-gray-200 bg-white hover:bg-gray-50 active:scale-95 text-xs font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer select-none"
              >
                <FaArrowLeft className="text-[10px] text-gray-700" />
                <span>Go Back</span>
              </button>
            </div>

            {/* Bottom row: Icon + Divider + Title/Subtitle on Left, Car Graphic on Right */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center">
                {/* Black Avatar Circle */}
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-xs shadow-xs shrink-0">
                  <FaUserPlus />
                </div>

                {/* Vertical Divider Line */}
                <div className="h-7 w-[1.5px] bg-gray-300 mx-2.5 shrink-0" />

                {/* Title & Subtitle */}
                <div>
                  <h2 className="font-bold text-sm sm:text-base text-gray-950 leading-tight">
                    {lang === "ar" ? "طلب استفسار جديد" : "New Enquiry"}
                  </h2>
                  <p className="text-[11px] text-gray-400 font-normal leading-tight mt-0.5">
                    {lang === "ar" ? "طلب استفسار جديد" : "Create new enquiry"}
                  </p>
                </div>
              </div>

              {/* Front-Facing Car Graphic */}
              <div className="shrink-0 flex items-center">
                <svg
                  viewBox="0 0 160 85"
                  className="w-24 sm:w-32 h-auto drop-shadow-xs"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Tires */}
                  <rect x="18" y="58" width="9" height="18" rx="3" fill="#2d3748" />
                  <rect x="133" y="58" width="9" height="18" rx="3" fill="#2d3748" />

                  {/* Side Wing Mirrors */}
                  <path d="M25 35 C19 34, 13 36, 11 39 C10 42, 13 44, 18 44 C21 44, 24 41, 27 38 Z" fill="#4a5568" />
                  <path d="M135 35 C141 34, 147 36, 149 39 C150 42, 147 44, 142 44 C139 44, 136 41, 133 38 Z" fill="#4a5568" />
                  <path d="M23 38 L27 41" stroke="#2d3748" strokeWidth="2" strokeLinecap="round" />
                  <path d="M137 38 L133 41" stroke="#2d3748" strokeWidth="2" strokeLinecap="round" />

                  {/* Roof & Pillars */}
                  <path d="M42 29 C45 13, 53 9, 80 9 C107 9, 115 13, 118 29 Z" fill="#2d3748" />
                  {/* Windshield */}
                  <path d="M45 27 C47 15, 54 12, 80 12 C106 12, 113 15, 115 27 C100 28, 60 28, 45 27 Z" fill="#1a202c" />
                  {/* Rearview mirror */}
                  <rect x="76" y="13" width="8" height="4" rx="1" fill="#718096" />

                  {/* Main Body */}
                  <path
                    d="M22 43 C22 34, 34 30, 44 30 C54 30, 68 29, 80 29 C92 29, 106 30, 116 30 C126 30, 138 34, 138 43 C141 49, 141 61, 138 69 C136 73, 130 75, 124 75 L36 75 C30 75, 24 73, 22 69 C19 61, 19 49, 22 43 Z"
                    fill="#4a5568"
                  />

                  {/* Hood Highlight Lines */}
                  <path d="M53 30 C55 39, 57 47, 55 52" stroke="#718096" strokeWidth="1.2" strokeLinecap="round" />
                  <path d="M107 30 C105 39, 103 47, 105 52" stroke="#718096" strokeWidth="1.2" strokeLinecap="round" />

                  {/* Left Headlight */}
                  <path d="M25 43 C33 42, 43 45, 47 49 C41 51, 31 50, 25 47 C23 45, 23 44, 25 43 Z" fill="#edf2f7" stroke="#2d3748" strokeWidth="1" />
                  <path d="M29 44 C35 44, 41 46, 44 48" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />

                  {/* Right Headlight */}
                  <path d="M135 43 C127 42, 117 45, 113 49 C119 51, 129 50, 135 47 C137 45, 137 44, 135 43 Z" fill="#edf2f7" stroke="#2d3748" strokeWidth="1" />
                  <path d="M131 44 C125 44, 119 46, 116 48" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />

                  {/* Center Grille */}
                  <path
                    d="M58 50 C58 49, 60 48, 62 48 L98 48 C100 48, 102 49, 102 50 L99 64 C98 66, 96 67, 94 67 L66 67 C64 67, 62 66, 61 64 Z"
                    fill="#1a202c"
                    stroke="#cbd5e0"
                    strokeWidth="1.2"
                  />
                  <line x1="64" y1="52" x2="96" y2="52" stroke="#4a5568" strokeWidth="1" />
                  <line x1="63" y1="56" x2="97" y2="56" stroke="#4a5568" strokeWidth="1" />
                  <line x1="64" y1="60" x2="96" y2="60" stroke="#4a5568" strokeWidth="1" />

                  {/* Left & Right Bumper Air Inlets */}
                  <path d="M27 58 C33 58, 41 59, 45 62 C43 66, 35 67, 27 66 C26 63, 26 60, 27 58 Z" fill="#1a202c" />
                  <path d="M133 58 C127 58, 119 59, 115 62 C117 66, 125 67, 133 66 C134 63, 134 60, 133 58 Z" fill="#1a202c" />

                  {/* Lower Splitter / Lip */}
                  <path d="M51 70 L109 70 C113 70, 115 73, 111 74 L49 74 C45 73, 47 70, 51 70 Z" fill="#2d3748" />
                </svg>
              </div>
            </div>
          </div>
        ) : (
          /* Back Button for other sub-tabs */
          <div>
            <button
              type="button"
              onClick={() => setViewMode("options")}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-xs font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer select-none"
            >
              <FaArrowLeft className="text-[11px] text-gray-600" />
              <span>Go Back</span>
            </button>
          </div>
        )}

        {/* --- VIEW 1: NEW ENQUIRY (Image 1) --- */}
        {salesSubTab === "newEnquiry" && (
          <div className="space-y-3.5 pt-1">

            {error && (
              <div className="p-3 bg-gray-100 border border-gray-300 text-gray-900 text-xs rounded-xl font-medium">
                {error}
              </div>
            )}

            {/* Detailed New Enquiry Form */}
            <form onSubmit={handleCreateEnquiry} className="space-y-3 text-xs">
              {/* Row 1: Location & Title (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "الموقع *" : "Location *"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaMapMarkerAlt className="text-xs" />
                    </span>
                    <select
                      value={branchCode}
                      onChange={(e) => handleBranchChange(e.target.value)}
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black cursor-pointer text-xs"
                    >
                      {currentBranches.map((b) => (
                        <option key={b.code} value={b.code}>
                          {cleanLocationName(b.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "اللقب" : "Title"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaUser className="text-xs" />
                    </span>
                    <select
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black cursor-pointer text-xs"
                    >
                      {TITLE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Row 2: First Name & Last Name (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "الاسم الأول *" : "First Name *"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaUser className="text-xs" />
                    </span>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First Name"
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "اسم العائلة *" : "Last Name *"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaUser className="text-xs" />
                    </span>
                    <input
                      type="text"
                      required
                      value={surname}
                      onChange={(e) => setSurname(e.target.value)}
                      placeholder={lang === "ar" ? "اسم العائلة" : "Last Name"}
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: Mobile & Email (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "رقم الهاتف *" : "Mobile / Phone *"}
                  </label>
                  <div className="relative">
                    <span
                      className={`absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none transition-colors ${
                        showMobileError ? "text-red-500" : "text-gray-500"
                      }`}
                    >
                      <FaPhoneAlt className="text-xs" />
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={mobilePhone}
                      onChange={(e) => handleMobileChange(e.target.value)}
                      placeholder="543408597"
                      className={`w-full h-10 pl-8 pr-3 bg-white border rounded-xl font-medium text-xs focus:outline-none transition-all ${
                        showMobileError
                          ? "border-red-500 text-red-900 focus:border-red-500 focus:ring-1 focus:ring-red-500/20"
                          : "border-gray-200 text-gray-800 focus:border-black"
                      }`}
                    />
                  </div>
                  {showMobileError && (
                    <p className="text-[10px] text-red-600 mt-1 font-medium leading-tight">
                      {isMobileStartingWithZero
                        ? (lang === "ar" ? "لا يمكن أن يبدأ رقم الهاتف بـ 0 (أدخل 9 أرقام بدون 0)" : "Cannot start with 0 (e.g. 543408597)")
                        : (lang === "ar" ? "يجب أن يتكون رقم الهاتف من 9 أرقام" : "Must be exactly 9 digits")}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "البريد الإلكتروني *" : "Email Address *"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaEnvelope className="text-xs" />
                    </span>
                    <input
                      type="email"
                      required
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder="customer@example.com"
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Row 4: Vehicle Type & Model (When Geely, Make/Brand is hidden, clean 2-column grid) */}
              <div className={`grid gap-2.5 relative z-20 ${isGeely ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "نوع المركبة" : "Vehicle Type (New/Used)"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaCar className="text-xs" />
                    </span>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black cursor-pointer text-xs"
                    >
                      {VEHICLE_TYPES.map((vt) => (
                        <option key={vt} value={vt}>
                          {vt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!isGeely && (
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                      {lang === "ar" ? "الماركة *" : "Make / Brand *"}
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                        <FaCar className="text-xs" />
                      </span>
                      <select
                        value={makeBrand}
                        onChange={(e) => {
                          setMakeBrand(e.target.value);
                          setModel("");
                        }}
                        className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black cursor-pointer text-xs"
                      >
                        <option value="BMW">BMW</option>
                        <option value="Geely">Geely</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "الموديل *" : "Model *"}
                  </label>
                  <CustomScrollableSelect
                    icon={<FaList className="text-xs" />}
                    value={model}
                    onChange={(val) => setModel(val)}
                    placeholder={lang === "ar" ? "اختر الموديل" : "Select Model"}
                    searchPlaceholder={lang === "ar" ? "بحث عن الموديل..." : "Search model..."}
                    options={availableModels.map((m) => ({
                      value: m,
                      label: formatModelDisplay(m),
                    }))}
                    required
                    searchable={true}
                    maxHeight="max-h-52"
                  />
                </div>
              </div>

              {/* Enquiry Notes with Counter */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-semibold text-gray-700">
                    {lang === "ar" ? "ملاحظات الاستفسار" : "Enquiry Notes"}
                  </label>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {enquiryNotes.length}/500
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={enquiryNotes}
                  onChange={(e) => setEnquiryNotes(e.target.value)}
                  placeholder="Enter enquiry notes..."
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 focus:outline-none focus:border-black resize-none"
                />
              </div>

              {/* Submit Button (SOLID BLACK, disabled when mobile validation is not proper) */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || !isMobileValid}
                  className={`w-full h-11 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                    submitting || !isMobileValid
                      ? "bg-gray-400 cursor-not-allowed opacity-60 pointer-events-none"
                      : "bg-black hover:bg-gray-800 cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  {submitting ? (
                    <>
                      <FaSpinner className="animate-spin text-sm" />
                      <span>{lang === "ar" ? "جاري الإنشاء..." : "Creating Enquiry..."}</span>
                    </>
                  ) : (
                    <>
                      <FaPaperPlane className="text-xs" />
                      <span>{lang === "ar" ? "إنشاء طلب الاستفسار" : "Create Enquiry"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* --- SUB-TAB 2: TEST DRIVE (Book Test Drive) --- */}
        {salesSubTab === "testDrive" && (
          <div className="space-y-3.5 pt-1">
            {/* Header: Book Test Drive (Clean, no Demo Vehicle, no GEELY badge, no subtitle) */}
            <div className="bg-white border-b border-gray-100 pb-2.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-black text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <FaCar className="text-sm" />
              </div>
              <h3 className="font-bold text-gray-950 text-sm leading-tight">
                {lang === "ar" ? "حجز تجربة قيادة" : "Book Test Drive"}
              </h3>
            </div>

            {/* Test Drive Booking Form */}
            <form onSubmit={handleConfirmAppointment} className="space-y-3 text-xs">
              {/* Row 1: Model & Branch (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5 relative z-30">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "الموديل *" : "Model *"}
                  </label>
                  <CustomScrollableSelect
                    icon={<FaList className="text-xs" />}
                    value={model}
                    onChange={(val) => setModel(val)}
                    placeholder={lang === "ar" ? "اختر الموديل" : "Select Model"}
                    searchPlaceholder={lang === "ar" ? "بحث عن الموديل..." : "Search model..."}
                    options={availableModels.map((m) => ({
                      value: m,
                      label: formatModelDisplay(m),
                    }))}
                    required
                    searchable={true}
                    maxHeight="max-h-52"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    {lang === "ar" ? "الفرع *" : "Branch *"}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                      <FaMapMarkerAlt className="text-xs" />
                    </span>
                    <select
                      value={apptBranch}
                      onChange={(e) => setApptBranch(e.target.value)}
                      className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black cursor-pointer shadow-2xs truncate"
                    >
                      {currentBranches.map((b) => (
                        <option key={b.code} value={`${b.code} - ${b.name}`}>
                          {cleanLocationName(b.name)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Date & Start Time (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                    <FaCalendarAlt className="text-gray-400 text-xs" /> {lang === "ar" ? "التاريخ *" : "Date *"}
                  </label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                    <FaClock className="text-gray-400 text-xs" /> {lang === "ar" ? "وقت البدء *" : "Start Time *"}
                  </label>
                  <input
                    type="time"
                    required
                    value={apptTime}
                    onChange={(e) => {
                      const newTime = e.target.value;
                      setApptTime(newTime);
                      setApptEndTime(calculateEndTime(newTime, apptDuration));
                    }}
                    className="w-full h-10 px-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black shadow-2xs"
                  />
                </div>
              </div>

              {/* Slot Duration Chips */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-gray-700 flex items-center gap-1.5">
                    <FaClock className="text-gray-400 text-xs" /> {lang === "ar" ? "المدة والوقت المحسوب" : "Duration & Calculated Slot"}
                  </label>
                  <span className="font-mono text-gray-900 font-bold text-xs">
                    {apptTime} – {apptEndTime}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {["30", "45", "60"].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => {
                        setApptDuration(dur);
                        setApptEndTime(calculateEndTime(apptTime, dur));
                      }}
                      className={`h-9 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer text-center border ${
                        apptDuration === dur
                          ? "bg-black text-white border-black shadow-2xs"
                          : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200 font-medium"
                      }`}
                    >
                      {dur} {lang === "ar" ? "دقيقة" : "mins"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer Action Buttons */}
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setViewMode("options")}
                  className="px-5 h-11 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={apptSubmitted}
                  className="flex-1 h-11 bg-black hover:bg-gray-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {apptSubmitted ? (
                    <>
                      <FaSpinner className="animate-spin text-sm" />
                      <span>{lang === "ar" ? "جاري التأكيد..." : "Booking Test Drive..."}</span>
                    </>
                  ) : (
                    <>
                      <FaCheckCircle className="text-xs text-white" />
                      <span>{lang === "ar" ? "تأكيد حجز تجربة القيادة" : "Confirm Test Drive Booking"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* --- SUB-TAB 3: SALES FOLLOW (Image 3) --- */}
        {salesSubTab === "salesFollow" && (
          <div className="space-y-3 pt-1">
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs text-gray-950">Sales Follow</h3>
                <span className="px-2 py-0.5 bg-gray-200 text-gray-900 font-bold text-[10px] rounded">
                  {makeBrand}
                </span>
              </div>
              <p className="text-[11px] text-gray-500">
                Customer: <strong className="text-gray-900">{customerFullName}</strong> (#{customerNumber})
              </p>
            </div>

            {/* Section Header (Customer Vehicles & Contracts) */}
            <div className="flex items-center justify-between pt-1">
              <h4 className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                <FaCar className="text-gray-600" />
                <span>Customer Vehicles & Contracts (1)</span>
              </h4>
            </div>

            {/* Vehicle Card matching Image 3 */}
            <div className="p-3.5 bg-white border border-gray-200 rounded-2xl shadow-2xs space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase">VEHICLE / MODEL</span>
                  <div className="font-bold text-sm text-gray-950 flex items-center gap-1.5 mt-0.5">
                    <FaCar className="text-gray-700" />
                    <span>G45</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-gray-100 text-gray-900 border border-gray-300 rounded font-mono text-[11px] font-bold">
                  18871-DD-DXB
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-gray-100">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">VIN / CHASSIS</span>
                  <p className="font-mono text-[11px] font-semibold text-gray-800">WBX31GP05S9Y73320</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">MILEAGE</span>
                  <p className="font-semibold text-gray-900">9,138 KM</p>
                </div>
              </div>

              <div className="space-y-1 pt-1 border-t border-gray-100 text-xs">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold">WARRANTY STATUS</span>
                  <div className="mt-0.5 inline-block px-2 py-0.5 bg-gray-100 text-gray-900 border border-gray-300 rounded text-[10px] font-bold">
                    ACTIVE (BMW EXTENDED WARRANTY 5Y/200,000 KM)
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold text-gray-700">70 Packages</span>
                  <span className="text-[10px] text-gray-500 font-medium">Exp: 2026-03-06</span>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  className="py-1.5 px-4 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>Follow-Up</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- SUB-TAB 4: SHOWROOM APPOINTMENT (INLINE VIEW - NO MODAL) --- */}
        {salesSubTab === "appointment" && (
          <div className="space-y-3.5 pt-1">
            {/* Header: Book Showroom Appointment (Clean, customer-facing) */}
            <div className="bg-white border-b border-gray-100 pb-2.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-black text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <FaCalendarCheck className="text-sm" />
              </div>
              <h3 className="font-bold text-gray-950 text-sm leading-tight">
                {lang === "ar" ? "حجز موعد صالة العرض" : "Book Showroom Appointment"}
              </h3>
            </div>

            {/* Appointment Form */}
            <form onSubmit={handleConfirmAppointment} className="space-y-3 text-xs">
              {/* Branch */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  {lang === "ar" ? "الفرع *" : "Branch *"}
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-500">
                    <FaMapMarkerAlt className="text-xs" />
                  </span>
                  <select
                    value={apptBranch}
                    onChange={(e) => setApptBranch(e.target.value)}
                    className="w-full h-10 pl-8 pr-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black cursor-pointer shadow-2xs truncate"
                  >
                    {currentBranches.map((b) => (
                      <option key={b.code} value={`${b.code} - ${b.name}`}>
                        {cleanLocationName(b.name)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Requested Time (2-column grid) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                    <FaCalendarAlt className="text-gray-400 text-xs" /> {lang === "ar" ? "تاريخ الموعد *" : "Appointment Date *"}
                  </label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black cursor-pointer shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                    <FaClock className="text-gray-400 text-xs" /> {lang === "ar" ? "الوقت المطلوب *" : "Requested Time *"}
                  </label>
                  <input
                    type="time"
                    required
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-800 text-xs focus:outline-none focus:border-black cursor-pointer shadow-2xs"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setViewMode("options")}
                  className="px-5 h-11 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  {lang === "ar" ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={apptSubmitted}
                  className="flex-1 h-11 bg-black hover:bg-gray-800 active:scale-[0.99] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {apptSubmitted ? (
                    <>
                      <FaSpinner className="animate-spin text-sm" />
                      <span>{lang === "ar" ? "جاري التأكيد..." : "Booking Appointment..."}</span>
                    </>
                  ) : (
                    <>
                      <FaCheckCircle className="text-xs text-white" />
                      <span>{lang === "ar" ? "تأكيد موعد صالة العرض" : "Confirm Showroom Appointment"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW 3: FIRST PAGE ("How can we help you today?")
  // (Shows the 4 cards from Claude artifact)
  // ==========================================
  return (
    <div className="space-y-4 !mt-2">
      {/* Title & Greeting matching Claude artifact */}
      <div>
        <h2
          style={{
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            fontSize: "20px",
            fontWeight: "700",
            lineHeight: "1.25",
            letterSpacing: "-0.01em",
            color: "#111418",
          }}
        >
          {lang === "ar" ? "كيف يمكننا مساعدتك اليوم؟" : "How can we help you today?"}
        </h2>
        <p
          style={{
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            fontSize: "14px",
            fontWeight: "400",
            lineHeight: "1.4",
            color: "#4b5560",
            marginTop: "4px",
          }}
        >
          {lang === "ar"
            ? `عزيزي ${customerFirstName}، اختر ما تبحث عنه.`
            : `Dear ${customerFirstName}, choose what you're looking for.`}
        </p>
      </div>

      {/* 4 Radio-style Cards */}
      <div className="space-y-2.5 pt-1">
        {options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOptionId(opt.id)}
              aria-pressed={isSelected}
              className={`opt ${isSelected ? "selected" : ""}`}
            >
              <div className="opt-disc">
                {opt.icon}
              </div>
              <div className="opt-txt">
                <b className="opt-title truncate">
                  {lang === "ar" ? opt.titleAr : opt.titleEn}
                </b>
                <span className="opt-sub truncate">
                  {lang === "ar" ? opt.subAr : opt.subEn}
                </span>
              </div>

              {/* Checkmark Mark - Matching Claude Artifact */}
              <div className="opt-mark">
                {isSelected && (
                  <span
                    style={{
                      display: "block",
                      width: "5px",
                      height: "10px",
                      border: "solid #ffffff",
                      borderWidth: "0 2px 2px 0",
                      transform: "rotate(45deg)",
                      marginBottom: "2px",
                    }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* FIXED BOTTOM FOOTER - Matching Claude Artifact */}
      <div className="fixed-cta-footer">
        <button
          type="button"
          disabled={!selectedOptionId}
          onClick={handleContinueFromOptions}
          className="cta"
          style={{
            width: "100%",
            height: "54px",
            border: 0,
            borderRadius: "12px",
            background: selectedOptionId ? "#111418" : "#c9cdd2",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "16px",
            cursor: selectedOptionId ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            transition: "background 0.15s ease",
          }}
        >
          {lang === "ar" ? "متابعة" : "Continue"}
        </button>
      </div>
    </div>
  );
}

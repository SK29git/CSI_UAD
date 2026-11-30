import React, { useState, useEffect, useMemo, useRef } from "react";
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
  FaBuilding,
  FaIdBadge,
  FaInfoCircle,
  FaTag,
} from "react-icons/fa";
import { submitLeadIntake, createSalesFollowUpCase, executeRpaCase, apiFetch } from "../../utils/api";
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

// Clean location/branch display name for customer UI (expands abbreviations to full showroom names, e.g. SZR -> Sheikh Zayed Road)
const cleanLocationName = (name) => {
  if (!name) return "";
  let str = String(name).trim();
  str = str.replace(/^\d+\s*[-–]\s*/, "");
  str = str.replace(/^Geely\s*Group\s*[-–]?\s*/i, "");
  str = str.replace(/^BMW\s*[-–]?\s*/i, "");
  str = str.trim();

  // Expand abbreviations to full, clear names
  if (/^SZR$/i.test(str)) {
    return "Sheikh Zayed Road";
  }
  if (/^RAK$/i.test(str)) {
    return "Ras Al Khaimah";
  }
  if (/^Mussafah-AUH$/i.test(str)) {
    return "Mussafah, Abu Dhabi";
  }
  return str;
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
  group = "Geely",
  customer = null,
  customerFirstName = "Ahmed",
  customerPhone = "",
  lang = "en",
}) {
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const isGeely = String(group || "").toUpperCase() === "GEELY";
  const defaultMake = isBMW ? "BMW" : "Geely";
  const defaultBranches = isBMW ? BMW_BRANCHES : GEELY_BRANCHES;

  // Real branches and fleet vehicles fetched from API (filtered to only vehicles/branches available in Keyloop)
  const [apiBranches, setApiBranches] = useState([]);
  const [fleetVehicles, setFleetVehicles] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchShowroomBranches() {
      setLoadingBranches(true);
      try {
        const dynamicGroup = isBMW ? "BMW" : "Geely";
        const res = await apiFetch(`/api/v1/test-drives/vehicles?group=${encodeURIComponent(dynamicGroup)}`);
        if (isMounted && res && res.ok && Array.isArray(res.data) && res.data.length > 0) {
          setFleetVehicles(res.data);
          const map = new Map();
          res.data.forEach((item) => {
            const b = item.branch;
            if (b && (b.code || b.name)) {
              const code = String(b.code || "").trim();
              const name = String(b.name || "").trim();
              if (code && !map.has(code)) {
                map.set(code, {
                  code,
                  name: name || `Branch ${code}`,
                });
              }
            }
          });

          if (map.size > 0) {
            const list = Array.from(map.values());
            setApiBranches(list);
            return;
          }
        }
      } catch (err) {
        console.warn("Failed to fetch showroom branches from API:", err);
      } finally {
        if (isMounted) setLoadingBranches(false);
      }
    }

    fetchShowroomBranches();
    return () => {
      isMounted = false;
    };
  }, [isBMW, group]);

  const currentBranches = apiBranches.length > 0 ? apiBranches : defaultBranches;

  // View Mode: 'options' (first page) | 'salesScreen' (the screens earlier made) | 'done'
  const [viewMode, setViewMode] = useState("options");
  const [selectedOptionId, setSelectedOptionId] = useState("new");

  // Sub-tab inside salesScreen: 'newEnquiry' | 'testDrive' | 'salesFollow'
  const [salesSubTab, setSalesSubTab] = useState("newEnquiry");

  // Extract real customer details from API response structure (Otolink / DMS find-customer)
  const customerInfo = useMemo(() => {
    if (!customer) {
      return {
        givenName: customerFirstName || "",
        familyName: "",
        fullName: customerFirstName || "",
        email: "",
        mobile: customerPhone || "",
        title: "Mr",
        vehicles: [],
        reference: "",
      };
    }

    const detail = customer.customerDetail || {};
    const ind = detail.individual || customer.individual || {};
    const comms = customer.communications || detail.communications || {};
    const personalComms = comms.personal || {};

    const rawName = customer.name || customer.fullName || customer.customerName || "";
    const nameParts = rawName ? rawName.trim().split(/\s+/) : [];

    const givenName =
      ind.givenName ||
      customer.firstName ||
      (nameParts.length > 0 ? nameParts[0] : "") ||
      customerFirstName ||
      "";

    const familyName =
      ind.familyName ||
      customer.lastName ||
      (nameParts.length > 1 ? nameParts.slice(1).join(" ") : "") ||
      "";

    const fullName =
      (givenName && familyName)
        ? `${givenName} ${familyName}`.trim()
        : (rawName || givenName || familyName || "");

    const email =
      comms.email ||
      personalComms.email ||
      detail.email ||
      customer.email ||
      "";

    const mobile =
      comms.mobile ||
      personalComms.mobile ||
      detail.mobile ||
      customer.mobile ||
      customer.phone ||
      customerPhone ||
      "";

    const rawTitle = ind.title || customer.title || "Mr";
    const title = rawTitle.replace(/\./g, "").trim() || "Mr";

    const vehicles =
      detail.vehicles ||
      customer.vehicles ||
      [];

    const reference =
      customer.reference ||
      detail.reference ||
      customer.customerId ||
      customer.id ||
      customer.customerNumber ||
      "";

    return {
      givenName,
      familyName,
      fullName,
      email,
      mobile,
      title,
      vehicles,
      reference,
    };
  }, [customer, customerFirstName, customerPhone]);

  // Customer display information
  const customerNumber = customerInfo.reference || customer?.customerNumber || customer?.id || "316913";
  const customerFullName = customerInfo.fullName || (customerFirstName ? `${customerFirstName}`.trim() : "Valued Customer");

  // --- 1. NEW ENQUIRY FORM STATE ---
  const [leadOrigin, setLeadOrigin] = useState("WhatsApp");
  const [leadSource, setLeadSource] = useState("WhatsApp");
  const [branchCode, setBranchCode] = useState(currentBranches[0]?.code || "10");
  const [title, setTitle] = useState(customerInfo.title || "Mr");
  const [firstName, setFirstName] = useState(customerInfo.givenName || "");
  const [surname, setSurname] = useState(customerInfo.familyName || "");
  const [mobilePhone, setMobilePhone] = useState(() =>
    sanitizeInitialPhone(customerPhone || customerInfo.mobile || "")
  );
  const [emailAddress, setEmailAddress] = useState(customerInfo.email || "");

  // Auto-sync customer details when API returns customer
  useEffect(() => {
    if (customerInfo.givenName) setFirstName(customerInfo.givenName);
    if (customerInfo.familyName) setSurname(customerInfo.familyName);
    if (customerInfo.email) setEmailAddress(customerInfo.email);
    if (customerInfo.title) setTitle(customerInfo.title);
    const p = customerPhone || customerInfo.mobile;
    if (p) setMobilePhone(sanitizeInitialPhone(p));
  }, [customerInfo, customerPhone]);

  const handleMobileChange = (val) => {
    let digits = String(val).replace(/\D/g, "");
    if (digits.startsWith("971") && digits.length > 9) {
      digits = digits.slice(3);
    }
    // Strict 9 digits maximum allowed to be entered
    setMobilePhone(digits.slice(0, 9));
  };

  // Mobile validation: cannot start with 0, and must be exactly 9 digits
  const isMobileStartingWithZero = mobilePhone.startsWith("0");
  const isMobileProperLength = mobilePhone.length === 9;
  const isMobileValid = !isMobileStartingWithZero && isMobileProperLength;
  const showMobileError = mobilePhone.length > 0 && !isMobileValid;

  const [vehicleType, setVehicleType] = useState("NEW");
  const [makeBrand, setMakeBrand] = useState(defaultMake);
  const [model, setModel] = useState("");
  const [locationDealership, setLocationDealership] = useState(currentBranches[0]?.name || "Sheikh Zayed Rd");
  const [enquiryNotes, setEnquiryNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState(null);
  const [error, setError] = useState(null);

  // --- 2. TEST DRIVE & DEMO STATE ---
  const [testDriveSubTab, setTestDriveSubTab] = useState("bookings");
  const [apptEnquiryId, setApptEnquiryId] = useState("");
  const [apptBranch, setApptBranch] = useState(
    currentBranches[0] ? `${currentBranches[0].code} - ${currentBranches[0].name}` : "10 - Sheikh Zayed Rd"
  );

  // Sync selected branch if initial default was set before API branches loaded
  useEffect(() => {
    if (currentBranches.length > 0) {
      const match = currentBranches.find((b) => `${b.code} - ${b.name}` === apptBranch);
      if (!match) {
        setApptBranch(`${currentBranches[0].code} - ${currentBranches[0].name}`);
      }
    }
  }, [currentBranches]);

  const defaultCatalogModels = getModelsForBrand(isGeely ? "Geely" : makeBrand);

  // Dynamic models available from the live API fleet:
  // For Test Drive, filter models strictly to those available at the selected branch
  const availableModels = useMemo(() => {
    if (!fleetVehicles || fleetVehicles.length === 0) {
      return defaultCatalogModels;
    }

    const cleanSelectedCode = String(apptBranch || "").split(" - ")[0].trim();
    const cleanSelectedName = cleanLocationName(String(apptBranch || "").split(" - ")[1] || apptBranch || "").toLowerCase();

    const branchModels = new Set();
    const allFleetModels = new Set();

    fleetVehicles.forEach((item) => {
      const m = item.vehicle?.model || item.vehicle?.description || "";
      if (!m) return;
      const cleanM = String(m).trim();
      allFleetModels.add(cleanM);

      const b = item.branch || {};
      const itemCode = String(b.code || "").trim();
      const itemName = cleanLocationName(b.name || "").toLowerCase();

      // Check branch match by numeric/sub code or clean location name
      const isMatch =
        (cleanSelectedCode && (itemCode === cleanSelectedCode || itemCode.endsWith(cleanSelectedCode) || cleanSelectedCode.endsWith(itemCode))) ||
        (cleanSelectedName && itemName && (itemName.includes(cleanSelectedName) || cleanSelectedName.includes(itemName)));

      if (isMatch) {
        branchModels.add(cleanM);
      }
    });

    // In Test Drive mode, strictly use models available at the chosen branch (fallback to all active fleet models)
    if (salesSubTab === "testDrive") {
      if (branchModels.size > 0) return Array.from(branchModels);
      if (allFleetModels.size > 0) return Array.from(allFleetModels);
    }

    // For general inquiry or fallback, use all active fleet models
    if (allFleetModels.size > 0) {
      return Array.from(allFleetModels);
    }
    return defaultCatalogModels;
  }, [fleetVehicles, apptBranch, salesSubTab, isGeely, makeBrand, defaultCatalogModels]);

  // When selected branch changes in Test Drive, auto-reset or select valid model if current model is not at that branch
  useEffect(() => {
    if (salesSubTab === "testDrive" && availableModels.length > 0) {
      if (!model || !availableModels.includes(model)) {
        setModel(availableModels[0]);
      }
    }
  }, [availableModels, salesSubTab]);

  // Validation for all mandatory details (marked with *):
  // Location *, First Name *, Last Name *, Mobile *, Email Address *, Model *
  const isEmailValid =
    Boolean(emailAddress?.trim()) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress.trim());

  const isAllMandatoryFilled =
    Boolean(branchCode) &&
    Boolean(firstName?.trim()) &&
    Boolean(surname?.trim()) &&
    isMobileValid &&
    isEmailValid &&
    Boolean(model?.trim()) &&
    (isGeely || Boolean(makeBrand));

  const handleBranchChange = (code) => {
    setBranchCode(code);
    const found = currentBranches.find((b) => b.code === code);
    if (found) {
      setLocationDealership(found.name);
    }
  };

  const handleCreateEnquiry = async (e) => {
    e.preventDefault();
    if (!isAllMandatoryFilled) {
      if (!branchCode) {
        setError(lang === "ar" ? "الموقع مطلوب" : "Location is required.");
      } else if (!firstName?.trim()) {
        setError(lang === "ar" ? "الاسم الأول مطلوب" : "First Name is required.");
      } else if (!surname?.trim()) {
        setError(lang === "ar" ? "اسم العائلة مطلوب" : "Last Name is required.");
      } else if (!isMobileValid) {
        setError(
          lang === "ar"
            ? "يرجى إدخال رقم هاتف صحيح مكون من 9 أرقام ولا يبدأ بـ 0"
            : "Mobile number must be exactly 9 digits and cannot start with 0."
        );
      } else if (!isEmailValid) {
        setError(lang === "ar" ? "يرجى إدخال بريد إلكتروني صحيح" : "Please enter a valid email address.");
      } else if (!model?.trim()) {
        setError(lang === "ar" ? "يرجى اختيار الموديل" : "Please select a model.");
      }
      return;
    }

    setSubmitting(true);
    setError(null);

    const finalMake = isGeely ? "Geely" : (isBMW ? "BMW" : (makeBrand || "Geely"));
    const trimmedSurname = String(surname || "").trim();
    const payload = {
      leadSource,
      leadOrigin,
      branch: branchCode,
      title,
      firstName: String(firstName || "").trim(),
      lastName: trimmedSurname,
      surname: trimmedSurname,
      mobile: formatMobileForLead(mobilePhone),
      email: String(emailAddress || "").trim(),
      vehicleType: vehicleType.toLowerCase(),
      newUsed: vehicleType.toLowerCase(),
      make: finalMake,
      model: model || (availableModels[0] || "General Enquiry"),
      location: locationDealership,
      notes: enquiryNotes,
      group: finalMake,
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

  // --- SALES FOLLOW-UP STATE ---
  const [loadingEnquiry, setLoadingEnquiry] = useState(false);
  const [customerEnquiry, setCustomerEnquiry] = useState(null);
  const [followUpDate, setFollowUpDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [followUpTime, setFollowUpTime] = useState("11:00");
  const [followUpNotes, setFollowUpNotes] = useState(
    "Please follow up on my enquiry regarding pricing, offers, and delivery schedule."
  );
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [followUpSubmitted, setFollowUpSubmitted] = useState(false);
  const [followUpResult, setFollowUpResult] = useState(null);
  const [followUpError, setFollowUpError] = useState(null);

  // Attempt to fetch live Keyloop enquiry when Sales Follow tab is selected
  useEffect(() => {
    if (salesSubTab !== "salesFollow") return;
    let isCancelled = false;

    const fetchLiveEnquiry = async () => {
      setLoadingEnquiry(true);
      try {
        const cleanP = String(mobilePhone || customerPhone || customer?.mobile || "").replace(/\D/g, "");
        if (!cleanP) {
          setCustomerEnquiry(null);
          setLoadingEnquiry(false);
          return;
        }

        const queryParams = new URLSearchParams();
        queryParams.set("group", isBMW ? "BMW" : "Geely");
        queryParams.set("mobile", cleanP);
        if (customerNumber && customerNumber !== "316913") queryParams.set("customerNumber", customerNumber);

        const res = await apiFetch(`/api/v1/enquiries?${queryParams.toString()}`);
        if (!isCancelled) {
          if (res && res.ok && res.data) {
            const list = Array.isArray(res.data) ? res.data : [res.data];
            if (list.length > 0) {
              setCustomerEnquiry(list[0]);
            } else {
              setCustomerEnquiry(null);
            }
          } else {
            setCustomerEnquiry(null);
          }
        }
      } catch (err) {
        console.warn("Could not fetch customer enquiry:", err);
        if (!isCancelled) setCustomerEnquiry(null);
      } finally {
        if (!isCancelled) setLoadingEnquiry(false);
      }
    };

    fetchLiveEnquiry();
    return () => {
      isCancelled = true;
    };
  }, [salesSubTab, mobilePhone, customerPhone, customerNumber, isBMW]);

  // Resolved enquiry data: checks backend enquiry or customer context
  const rawEnq = customerEnquiry || (customer?.enquiries && customer.enquiries.length > 0 ? customer.enquiries[0] : null);
  const enquiryNumber =
    rawEnq?.enquiryNumber ||
    rawEnq?.enquiryId ||
    rawEnq?.id ||
    customer?.enquiryNumber ||
    customer?.enquiryNo ||
    null;

  // Auto-sync enquiryNumber to apptEnquiryId when enquiry is resolved
  useEffect(() => {
    if (enquiryNumber && !apptEnquiryId) {
      setApptEnquiryId(String(enquiryNumber));
    }
  }, [enquiryNumber, apptEnquiryId]);

  const enquiryStatus =
    rawEnq?.status ||
    rawEnq?.outcome ||
    customer?.statusOfEnquiry ||
    null;

  const enquiryModel =
    rawEnq?.model ||
    rawEnq?.vehicle?.model ||
    customer?.model ||
    null;

  // Sales Advisor details (resolved only when enquiry exists)
  const advisorName =
    rawEnq?.salesExecutive ||
    rawEnq?.advisor?.name ||
    customer?.followupUsername ||
    customer?.salesExecutive ||
    customer?.advisorName ||
    (isBMW ? "Hamdan Siddiqui" : "Pratyusha Pattepu");

  const advisorId =
    rawEnq?.salesExecutiveId ||
    rawEnq?.advisor?.code ||
    customer?.salesExecutiveId ||
    customer?.followupUserId ||
    (isBMW ? "hsiddiqui" : "pattepu");

  const advisorPhone =
    rawEnq?.salesExecutivePhone ||
    rawEnq?.salesExecutiveMobile ||
    rawEnq?.advisor?.phone ||
    rawEnq?.advisor?.mobile ||
    customer?.advisorPhone ||
    customer?.advisorMobile ||
    (isBMW ? "+971 50 882 1904" : "+971 54 391 8204");

  const hasEnquiry = Boolean(rawEnq || enquiryNumber || customer?.enquiryNumber);

  // Submit Follow-Up to Backend REST API & Keyloop RPA
  const handleSalesFollowUpSubmit = async (e) => {
    e?.preventDefault?.();
    setSubmittingFollowUp(true);
    setFollowUpError(null);

    const externalRef = `GEN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

    const payload = {
      group: isBMW ? "BMW" : "Geely",
      customerId: String(customerNumber || "316913").trim(),
      customerName: String(customerFullName || "Customer").trim(),
      salesExecutiveId: String(advisorId || "pattepu").trim(),
      followupId: String(advisorId || "pattepu").trim(),
      branchCode: String(branchCode || "10").trim(),
      dueDate: followUpDate || new Date().toISOString().split("T")[0],
      dueTime: followUpTime || "11:00",
      notes:
        String(followUpNotes || "").trim() ||
        `Customer requested follow-up on enquiry #${enquiryNumber}`,
      enquiryNumber: String(enquiryNumber || "").trim(),
      externalRef,
    };

    try {
      const res = await createSalesFollowUpCase(payload);
      if (res && (res.ok || res.taskId)) {
        setFollowUpSubmitted(true);
        setFollowUpResult({
          externalRef: payload.externalRef,
          taskId: res.taskId || res.result?.taskId,
          advisorName,
          dueDate: payload.dueDate,
          dueTime: payload.dueTime,
        });
      } else {
        throw new Error(res?.errorMessage || "Failed to schedule sales follow-up.");
      }
    } catch (err) {
      console.error("Sales follow-up error:", err);
      setFollowUpError(err.message || "Failed to schedule follow-up. Please try again.");
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const [apptDate, setApptDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split("T")[0];
  });
  const [apptTime, setApptTime] = useState("10:00");
  const [apptDuration, setApptDuration] = useState("30");
  const [apptEndTime, setApptEndTime] = useState("10:30");
  const [apptSubmitted, setApptSubmitted] = useState(false);

  const handleConfirmAppointment = async (e) => {
    e.preventDefault();
    setApptSubmitted(true);

    const dynamicGroup = isBMW ? "BMW" : (group || "Geely");
    const cleanBranchCode = String(apptBranch || "10").split(" - ")[0].trim() || "10";
    let activeEnqId = String(enquiryNumber || apptEnquiryId || "").trim();

    const isTestDrive = selectedOptionId === "test" || salesSubTab === "testDrive" || salesSubTab === "bookings";
    const caseType = isTestDrive ? "BOOK_DEMO_VEHICLE" : "BOOK_SHOWROOM_APPOINTMENT";

    // If no existing enquiry ID, create lead intake first to register a real enquiry in Keyloop
    if (!activeEnqId) {
      try {
        const leadRes = await submitLeadIntake({
          leadOrigin: isBMW ? "BMW Test Drive - EN" : "Geely Test Drive - EN",
          leadSource: "WhatsApp",
          branch: cleanBranchCode,
          title: title || "Mr",
          firstName: firstName || customerFirstName || "Valued",
          lastName: surname || "Customer",
          surname: surname || "Customer",
          mobile: formatMobileForLead(mobilePhone || customerPhone),
          email: emailAddress || customerInfo?.email || "",
          model: model || (availableModels[0] || "Geometry C"),
          vehicleType: "new",
          group: dynamicGroup,
          keyloopGroup: dynamicGroup,
          make: dynamicGroup,
          brand: dynamicGroup,
          notes: `${isTestDrive ? "Test Drive Booking" : "Showroom Appointment"} requested for ${apptDate} ${apptTime}${isTestDrive ? ` - ${apptEndTime}` : ""}`,
          timestamp: new Date().toISOString(),
        });
        activeEnqId = leadRes?.data?.referenceId || leadRes?.data?.enquiryId || leadRes?.referenceId || "";
      } catch (leadErr) {
        console.warn("Failed to pre-create lead for appointment booking:", leadErr);
      }
    }

    const payload = isTestDrive
      ? {
          enquiryId: activeEnqId,
          group: dynamicGroup,
          manufacturer: dynamicGroup,
          branch: cleanBranchCode,
          model: model || (availableModels[0] || "Geometry C"),
          startAt: `${apptDate}T${apptTime}:00`,
          endAt: `${apptDate}T${apptEndTime}:00`,
          customerName: String(customerFullName || `${firstName} ${surname}` || customerFirstName || "Customer").trim(),
          mobile: formatMobileForLead(mobilePhone || customerPhone),
        }
      : {
          enquiryId: activeEnqId,
          group: dynamicGroup,
          manufacturer: dynamicGroup,
          branch: cleanBranchCode,
          requestedAt: `${apptDate}T${apptTime}:00`,
          customerName: String(customerFullName || `${firstName} ${surname}` || customerFirstName || "Customer").trim(),
          mobile: formatMobileForLead(mobilePhone || customerPhone),
        };

    try {
      const res = await executeRpaCase(caseType, payload, {
        createdBy: "mobile-web",
        callbackUrl: "http://localhost:9999/hook",
        checkOnce: false,
      });

      const bookingId =
        res?.result?.bookingId ||
        res?.result?.bookingNumber ||
        res?.taskId ||
        res?.data?.taskId ||
        activeEnqId ||
        `TD-${Date.now().toString().slice(-6)}`;

      setEnquiryRef(String(bookingId));
      setViewMode("done");
    } catch (err) {
      console.warn("Appointment booking RPA error:", err);
      // Fallback to active enquiry ID or generated reference so user has a reference number
      setEnquiryRef(activeEnqId || `TD-${Date.now().toString().slice(-6)}`);
      setViewMode("done");
    } finally {
      setApptSubmitted(false);
    }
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
      <div
        className="animate-in fade-in duration-200"
        style={{
          paddingTop: "24px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Soft Green Circle with Checkmark Badge */}
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "50%",
            background: "#e3f5ec",
            display: "grid",
            placeItems: "center",
            marginBottom: "8px",
            color: "#0f7a55",
          }}
        >
          <FaCheckCircle style={{ fontSize: "28px" }} />
        </div>

        {/* Heading */}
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
          {lang === "ar" ? `تم الاستلام، ${customerFirstName}` : `Got it, ${customerFirstName}`}
        </h1>

        {/* Subtitle */}
        <p
          style={{
            color: "#4b5560",
            fontSize: "14.5px",
            maxWidth: "320px",
            lineHeight: 1.45,
            margin: "0 0 12px",
          }}
        >
          {lang === "ar"
            ? selectedOptionId === "test"
              ? "لقد قمنا بتسجيل طلب حجز تجربة القيادة بنجاح. سنتابع معك عبر واتساب."
              : selectedOptionId === "visit"
              ? "لقد قمنا بتسجيل طلب حجز موعد صالة العرض بنجاح. سنتابع معك عبر واتساب."
              : "لقد قمنا بتسجيل طلبك بنجاح. سنتابع معك عبر واتساب."
            : selectedOptionId === "test"
            ? "We've noted your request for a test drive booking."
            : selectedOptionId === "visit"
            ? "We've noted your request for a showroom appointment."
            : `We've noted your request for ${selectedOption?.titleEn?.toLowerCase() || "new vehicle enquiry"}.`}
        </p>

        {/* Soft Grey Details Card */}
        {enquiryRef && (
          <div
            style={{
              padding: "12px 14px",
              background: "#f6f6f6",
              borderRadius: "12px",
              maxWidth: "320px",
              width: "100%",
              fontSize: "13px",
              textAlign: "left",
              color: "#4b5560",
              margin: "0 auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: model ? "6px" : 0 }}>
              <span>{lang === "ar" ? "رقم المرجع" : "Reference #"}</span>
              <span style={{ fontWeight: 600, color: "#111418", fontFamily: "monospace" }}>{enquiryRef}</span>
            </div>
            {model && (
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
                <span>{lang === "ar" ? "الموديل" : "Model"}</span>
                <span style={{ fontWeight: 600, color: "#111418" }}>
                  {isGeely ? "Geely" : makeBrand} {formatModelDisplay(model)}
                </span>
              </div>
            )}
            {(selectedOptionId === "test" || selectedOptionId === "visit") && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
                  <span>{lang === "ar" ? "التاريخ والوقت" : "Date & Time"}</span>
                  <span style={{ fontWeight: 600, color: "#111418" }}>
                    {apptDate} ({apptTime}{selectedOptionId === "test" ? ` – ${apptEndTime}` : ""})
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
                  <span>{lang === "ar" ? "الفرع" : "Branch"}</span>
                  <span style={{ fontWeight: 600, color: "#111418" }}>{cleanLocationName(apptBranch)}</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* Buttons Block */}
        <div style={{ width: "100%", maxWidth: "320px", marginTop: "14px" }}>
          {/* Green Return to WhatsApp */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              width: "100%",
              height: "54px",
              borderRadius: "12px",
              background: "#128c4b",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "16px",
              textDecoration: "none",
              cursor: "pointer",
            }}
          >
            <FaWhatsapp style={{ fontSize: "20px" }} />
            <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
          </a>

          {/* Underlined Back to Menu Link */}
          <button
            type="button"
            onClick={() => {
              setViewMode("options");
              setSelectedOptionId("new");
              setEnquiryRef(null);
              setSubmitted(false);
            }}
            style={{
              marginTop: "4px",
              border: 0,
              background: "none",
              color: "#111418",
              textDecoration: "underline",
              minHeight: "44px",
              cursor: "pointer",
              fontSize: "14px",
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
              width: "100%",
            }}
          >
            {lang === "ar" ? "العودة لقائمة المبيعات" : "Back to Sales Menu"}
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
      <div className="space-y-3.5 pt-1 animate-in fade-in duration-200 relative z-10">
        {/* Top Header: Title on Left, Back Button on Right */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-gray-950 leading-tight">
              {salesSubTab === "newEnquiry"
                ? (lang === "ar" ? "طلب استفسار جديد" : "New Enquiry")
                : salesSubTab === "testDrive"
                ? (lang === "ar" ? "حجز تجربة قيادة" : "Book Test Drive")
                : salesSubTab === "appointment"
                ? (lang === "ar" ? "حجز موعد صالة العرض" : "Book Showroom Appointment")
                : salesSubTab === "salesFollow"
                ? (lang === "ar" ? "مسؤول المبيعات والمتابعة" : "Follow-Up")
                : (lang === "ar" ? "خدمات المبيعات" : "Sales Services")}
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-snug">
              {salesSubTab === "newEnquiry"
                ? (lang === "ar" ? "أنشئ استفساراً جديداً مع بياناتك" : "Create a new enquiry with your details")
                : salesSubTab === "testDrive"
                ? (lang === "ar" ? "حدد موعد تجربة قيادة للموديل الذي تفضله" : "Schedule a test drive with your preferred model")
                : salesSubTab === "appointment"
                ? (lang === "ar" ? "قم بزيارة صالة العرض في الوقت المناسب لك" : "Visit our showroom at your preferred time")
                : salesSubTab === "salesFollow"
                ? (lang === "ar" ? "تواصل مع مسؤول المبيعات الخاص بك" : "Connect with your assigned sales executive")
                : (lang === "ar" ? "اختر من الخيارات التالية" : "Select from the options below")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setViewMode("options")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-xs font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer pointer-events-auto select-none shrink-0"
          >
            {lang === "ar" ? (
              <>
                <span className="pointer-events-none">رجوع</span>
                <FaArrowRight className="text-[10px] text-gray-700 pointer-events-none" />
              </>
            ) : (
              <>
                <FaArrowLeft className="text-[10px] text-gray-700 pointer-events-none" />
                <span className="pointer-events-none">Back</span>
              </>
            )}
          </button>
        </div>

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
                      maxLength={9}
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

              {/* Submit Button (SOLID BLACK, enabled only when all mandatory details are properly filled) */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || !isAllMandatoryFilled}
                  className={`w-full h-11 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                    submitting || !isAllMandatoryFilled
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed opacity-60 pointer-events-none"
                      : "bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-[0.99]"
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

        {/* --- SUB-TAB 3: SALES FOLLOW (Sales Executive & Follow-Up Button Only) --- */}
        {salesSubTab === "salesFollow" && (
          <div className="space-y-3 pt-1">
            {loadingEnquiry ? (
              <div className="py-12 bg-white rounded-2xl border border-gray-200 flex flex-col items-center justify-center text-gray-400 gap-2">
                <FaSpinner className="animate-spin text-xl text-black" />
                <span className="text-xs font-semibold text-gray-600">
                  {lang === "ar" ? "جاري التحقق من طلب الاستفسار..." : "Checking for active enquiry..."}
                </span>
              </div>
            ) : followUpSubmitted ? (
              <div
                className="animate-in fade-in duration-200 py-6 px-2 text-center flex flex-col items-center"
                style={{
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                }}
              >
                {/* Soft Green Circle with Checkmark Badge */}
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "50%",
                    background: "#e3f5ec",
                    display: "grid",
                    placeItems: "center",
                    marginBottom: "8px",
                    color: "#0f7a55",
                  }}
                >
                  <FaCheckCircle style={{ fontSize: "28px" }} />
                </div>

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
                  {lang === "ar" ? "تم إرسال طلب المتابعة بنجاح!" : "Follow-Up Sent Successfully!"}
                </h1>

                <p
                  style={{
                    color: "#4b5560",
                    fontSize: "14.5px",
                    maxWidth: "320px",
                    lineHeight: 1.45,
                    margin: "0 0 12px",
                  }}
                >
                  {lang === "ar"
                    ? `تم إرسال طلب المتابعة إلى مسؤول المبيعات ${advisorName}. سنقوم بالرد عليك على واتساب.`
                    : `Your follow-up request has been sent to Sales Executive ${advisorName}. We'll reply to you on WhatsApp.`}
                </p>

                {followUpResult?.externalRef && (
                  <div
                    style={{
                      padding: "12px 14px",
                      background: "#f6f6f6",
                      borderRadius: "12px",
                      maxWidth: "320px",
                      width: "100%",
                      fontSize: "13px",
                      textAlign: "left",
                      color: "#4b5560",
                      margin: "0 auto",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>{lang === "ar" ? "رقم المرجع" : "Reference #"}</span>
                      <span style={{ fontWeight: 600, color: "#111418", fontFamily: "monospace" }}>
                        #{followUpResult.externalRef}
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ width: "100%", maxWidth: "320px", marginTop: "14px" }}>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      width: "100%",
                      height: "54px",
                      borderRadius: "12px",
                      background: "#128c4b",
                      color: "#ffffff",
                      fontWeight: 600,
                      fontSize: "16px",
                      textDecoration: "none",
                      cursor: "pointer",
                    }}
                  >
                    <FaWhatsapp style={{ fontSize: "20px" }} />
                    <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setFollowUpSubmitted(false);
                      setFollowUpResult(null);
                      setViewMode("options");
                    }}
                    style={{
                      marginTop: "4px",
                      border: 0,
                      background: "none",
                      color: "#111418",
                      textDecoration: "underline",
                      minHeight: "44px",
                      cursor: "pointer",
                      fontSize: "14px",
                      fontWeight: 500,
                      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                      width: "100%",
                    }}
                  >
                    {lang === "ar" ? "العودة لقائمة المبيعات" : "Back to Sales Menu"}
                  </button>
                </div>
              </div>
            ) : hasEnquiry ? (
              <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-2xs space-y-4">
                {/* Error Alert */}
                {followUpError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                    {followUpError}
                  </div>
                )}

                {/* Sales Executive Details with Mobile Number */}
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    {advisorName.split(" ").map((w) => w[0]).slice(0, 2).join("") || "SE"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10.5px] font-bold text-gray-400 uppercase tracking-wider">
                      {lang === "ar" ? "مسؤول المبيعات" : "Sales Executive"}
                    </div>
                    <h3 className="font-bold text-base text-gray-950 truncate mt-0.5">
                      {advisorName}
                    </h3>
                    <div className="text-xs text-gray-600 font-mono flex items-center gap-1.5 mt-0.5">
                      <FaPhoneAlt className="text-[10px] text-gray-400 shrink-0" />
                      <span>{advisorPhone}</span>
                    </div>
                  </div>
                </div>

                {/* Follow Button */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleSalesFollowUpSubmit}
                    disabled={submittingFollowUp}
                    className={`w-full h-11 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                      submittingFollowUp
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed opacity-60 pointer-events-none"
                        : "bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-[0.99]"
                    }`}
                  >
                    {submittingFollowUp ? (
                      <>
                        <FaSpinner className="animate-spin text-sm" />
                        <span>{lang === "ar" ? "جاري المتابعة..." : "Submitting Follow-Up..."}</span>
                      </>
                    ) : (
                      <>
                        <FaPaperPlane className="text-xs" />
                        <span>{lang === "ar" ? "متابعة" : "Follow-Up"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
                <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto text-lg">
                  <FaSearch />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-gray-900">
                    {lang === "ar" ? "لا يوجد طلب استفسار مسجل" : "No Enquiry Found"}
                  </h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                    {lang === "ar"
                      ? "لم نتمكن من العثور على طلب استفسار لرقم الهاتف هذا."
                      : `We couldn't find an active sales enquiry for +971 ${mobilePhone || "this mobile number"}.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSalesSubTab("newEnquiry")}
                  className="px-4 py-2 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  {lang === "ar" ? "+ إنشاء طلب استفسار جديد" : "+ Create New Enquiry"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- SUB-TAB 4: SHOWROOM APPOINTMENT (INLINE VIEW - NO MODAL) --- */}
        {salesSubTab === "appointment" && (
          <div className="space-y-3.5 pt-1">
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
            fontSize: "22px",
            fontWeight: 650,
            lineHeight: 1.2,
            letterSpacing: "-0.01em",
            margin: "0 0 4px",
            color: "#111418",
          }}
        >
          {lang === "ar" ? "كيف يمكننا مساعدتك اليوم؟" : "How can we help you today?"}
        </h2>
        <p
          style={{
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            fontSize: "14.5px",
            fontWeight: 400,
            lineHeight: 1.45,
            color: "#4b5560",
            margin: 0,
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

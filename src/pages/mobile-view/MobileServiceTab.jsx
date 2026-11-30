import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  findServiceCustomer,
  getServiceCustomerVehicles,
  getServiceVehicleDetails,
  getAppointmentDates,
  getAppointmentTimes,
  getServiceAdvisors,
  createServiceBooking,
  apiFetch,
  getServiceAppointments,
  generateZofeurToken,
  createZofeurVendorBooking,
} from "../../utils/api";
import {
  FaCarSide,
  FaCalendarAlt,
  FaClock,
  FaCheckCircle,
  FaTimes,
  FaSpinner,
  FaWhatsapp,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaChevronUp,
  FaSun,
  FaCloudSun,
  FaMoon,
  FaExclamationTriangle,
  FaTachometerAlt,
  FaFileInvoice,
  FaExchangeAlt,
  FaPaintBrush,
  FaKey,
  FaQuestionCircle,
  FaPhoneAlt,
  FaArrowLeft,
  FaArrowRight,
  FaCar,
  FaCalendarTimes,
  FaUserTie,
  FaMapMarkerAlt,
  FaInfoCircle,
  FaCrosshairs,
  FaBuilding,
  FaHashtag,
  FaEnvelope,
} from "react-icons/fa";

const formatBookingDate = (dateStr) => {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    }
  } catch (e) {}
  return String(dateStr);
};

const formatBookingTime = (timeVal) => {
  if (!timeVal && timeVal !== 0) return "";
  const s = String(timeVal).trim();
  if (s.includes(":")) return s;
  const num = parseInt(s, 10);
  if (!isNaN(num)) {
    const hh = String(num).padStart(2, "0");
    return `${hh}:00`;
  }
  return s;
};

// Standard appointment slots in 15-min intervals
const FALLBACK_SLOTS = [
  "08:00-08:15",
  "08:15-08:30",
  "08:30-08:45",
  "08:45-09:00",
  "09:00-09:15",
  "09:15-09:30",
  "09:30-09:45",
  "09:45-10:00",
  "10:00-10:15",
  "10:15-10:30",
  "10:30-10:45",
  "10:45-11:00",
  "11:00-11:15",
  "11:15-11:30",
  "11:30-11:45",
  "13:00-13:15",
  "13:30-13:45",
  "14:00-14:15",
  "14:30-14:45",
  "15:00-15:15",
  "15:30-15:45",
  "16:00-16:15",
  "16:30-16:45",
];

function generateUpcomingDates() {
  const dates = [];
  const now = new Date();
  let dayOffset = 1;
  while (dates.length < 14 && dayOffset < 30) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    if (d.getDay() !== 0) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      dates.push(`${yyyy}-${mm}-${dd}`);
    }
    dayOffset++;
  }
  return dates;
}

function formatSlotDisplay(slotStr) {
  if (!slotStr) return "";
  const raw = typeof slotStr === "string" ? slotStr : slotStr.timeSlot || "";
  if (raw.includes("-")) {
    return raw.replace(/\s*-\s*/, " - ");
  }
  return raw;
}

/**
 * Compute actual Service Package / Warranty badge string from API vehicle object
 */
function resolveServicePackageLabel(targetV, lang = "en") {
  if (!targetV) return null;

  // 1. Packages array
  if (Array.isArray(targetV.packages) && targetV.packages.length > 0) {
    const activePkg =
      targetV.packages.find(
        (p) =>
          String(p?.status || "").toUpperCase() === "ACTIVE" ||
          p?.isActive ||
          p?.active
      ) || targetV.packages[0];

    if (activePkg) {
      const name =
        activePkg.name ||
        activePkg.packageName ||
        activePkg.title ||
        (lang === "ar" ? "باقة الخدمة متضمنة" : "Service Inclusive");
      const expiry =
        activePkg.expiryDate || activePkg.validUntil || activePkg.endDate;
      if (expiry) {
        let formattedDate = expiry;
        try {
          const d = new Date(expiry);
          if (!isNaN(d.getTime())) {
            formattedDate = d.toLocaleDateString(
              lang === "ar" ? "ar-AE" : "en-US",
              { month: "short", year: "numeric" }
            );
          }
        } catch {}
        return lang === "ar"
          ? `${name} متضمن حتى ${formattedDate}`
          : `${name} until ${formattedDate}`;
      }
      return name;
    }
  }

  // 2. Single package object / string
  const pkgObj =
    targetV.package ||
    targetV.servicePackage ||
    targetV.serviceContract ||
    targetV.contract;
  if (pkgObj) {
    if (typeof pkgObj === "string" && pkgObj.trim()) return pkgObj.trim();
    const name =
      pkgObj.name ||
      pkgObj.packageName ||
      (lang === "ar" ? "باقة الخدمة متضمنة" : "Service Inclusive");
    const expiry = pkgObj.expiryDate || pkgObj.validUntil || pkgObj.endDate;
    if (expiry) {
      let formattedDate = expiry;
      try {
        const d = new Date(expiry);
        if (!isNaN(d.getTime())) {
          formattedDate = d.toLocaleDateString(
            lang === "ar" ? "ar-AE" : "en-US",
            { month: "short", year: "numeric" }
          );
        }
      } catch {}
      return lang === "ar"
        ? `${name} متضمن حتى ${formattedDate}`
        : `${name} until ${formattedDate}`;
    }
    return name;
  }

  // 3. Warranty object or status
  const warranty = targetV.warranty;
  if (warranty) {
    if (typeof warranty === "string" && warranty.trim()) {
      return warranty.trim();
    }
    if (
      warranty.status &&
      String(warranty.status).toUpperCase() === "ACTIVE"
    ) {
      const expiry =
        warranty.expiryDate || warranty.validUntil || warranty.endDate;
      if (expiry) {
        let formattedDate = expiry;
        try {
          const d = new Date(expiry);
          if (!isNaN(d.getTime())) {
            formattedDate = d.toLocaleDateString(
              lang === "ar" ? "ar-AE" : "en-US",
              { month: "short", year: "numeric" }
            );
          }
        } catch {}
        return lang === "ar"
          ? `الضمان سارٍ حتى ${formattedDate}`
          : `Warranty until ${formattedDate}`;
      }
      return lang === "ar" ? "الضمان سارٍ" : "Active Warranty";
    }
  }

  if (
    targetV.warrantyStatus &&
    String(targetV.warrantyStatus).toUpperCase() === "ACTIVE"
  ) {
    const expiry = targetV.warrantyExpiry || targetV.warrantyEndDate;
    if (expiry) {
      return lang === "ar"
        ? `الضمان سارٍ حتى ${expiry}`
        : `Warranty until ${expiry}`;
    }
    return lang === "ar" ? "الضمان سارٍ" : "Active Warranty";
  }

  return null;
}

/**
 * Interactive Touch Calendar (Clean Black & White Theme)
 */
function InteractiveTouchCalendar({
  availableDates = [],
  selectedDate,
  onSelectDate,
  lang = "en",
}) {
  const availableSet = useMemo(() => new Set(availableDates), [availableDates]);

  const [currentYearMonth, setCurrentYearMonth] = useState(() => {
    const seed =
      selectedDate ||
      availableDates[0] ||
      new Date().toISOString().split("T")[0];
    const [y, m] = seed.split("-").map(Number);
    return { year: y || 2026, month: m ? m - 1 : 10 };
  });

  useEffect(() => {
    if (selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      const [y, m] = selectedDate.split("-").map(Number);
      if (y && m) {
        setCurrentYearMonth({ year: y, month: m - 1 });
      }
    } else if (availableDates.length > 0) {
      const [y, m] = availableDates[0].split("-").map(Number);
      if (y && m) {
        setCurrentYearMonth({ year: y, month: m - 1 });
      }
    }
  }, [selectedDate, availableDates]);

  const monthNamesEn = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const monthNamesAr = [
    "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
  ];
  const weekdaysEn = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const weekdaysAr = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

  const monthNames = lang === "ar" ? monthNamesAr : monthNamesEn;
  const weekdays = lang === "ar" ? weekdaysAr : weekdaysEn;

  const calendarDays = useMemo(() => {
    const { year, month } = currentYearMonth;
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ day: null, dateStr: null, isCurrentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      const dateStr = `${year}-${mm}-${dd}`;
      days.push({
        day: d,
        dateStr,
        isCurrentMonth: true,
        isAvailable: availableSet.has(dateStr),
        isSelected: dateStr === selectedDate,
      });
    }
    return days;
  }, [currentYearMonth, availableSet, selectedDate]);

  return (
    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200 space-y-3">
      {/* Month Navigation */}
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() =>
            setCurrentYearMonth((p) =>
              p.month === 0 ? { year: p.year - 1, month: 11 } : { year: p.year, month: p.month - 1 }
            )
          }
          className="pill-btn w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 active:scale-95 text-black rounded-xl transition-all border border-gray-200 cursor-pointer"
          title="Previous Month"
        >
          <FaChevronLeft className="text-xs" />
        </button>

        <div className="text-base font-bold text-black tracking-wide">
          {monthNames[currentYearMonth.month]} {currentYearMonth.year}
        </div>

        <button
          type="button"
          onClick={() =>
            setCurrentYearMonth((p) =>
              p.month === 11 ? { year: p.year + 1, month: 0 } : { year: p.year, month: p.month + 1 }
            )
          }
          className="pill-btn w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 active:scale-95 text-black rounded-xl transition-all border border-gray-200 cursor-pointer"
          title="Next Month"
        >
          <FaChevronRight className="text-xs" />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {weekdays.map((w, idx) => (
          <span key={idx} className="text-xs font-semibold text-gray-500">
            {w}
          </span>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {calendarDays.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
          }

          if (cell.isAvailable) {
            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => onSelectDate(cell.dateStr)}
                className={`calendar-day-btn h-10 sm:h-11 rounded-xl text-xs sm:text-sm font-bold transition-all flex flex-col items-center justify-center relative cursor-pointer active:scale-95 ${
                  cell.isSelected
                    ? "bg-black text-white border-2 border-black shadow-xs ring-2 ring-black/10"
                    : "bg-white hover:bg-gray-50 text-black border border-gray-200"
                }`}
              >
                <span>{cell.day}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${
                    cell.isSelected ? "bg-white" : "bg-emerald-500"
                  }`}
                />
              </button>
            );
          }

          return (
            <div
              key={cell.dateStr}
              className="h-10 sm:h-11 rounded-xl text-xs sm:text-sm text-gray-300 flex items-center justify-center cursor-not-allowed select-none"
            >
              {cell.day}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MobileServiceTab({
  group = "Geely",
  customer = null,
  customerFirstName = "",
  customerSearching: parentCustomerSearching,
  customerPhone = "",
  customerPlate = "",
  customerVehicles: parentCustomerVehicles,
  vehicleData: parentVehicleData,
  vehicleSearching: parentVehicleSearching,
  vehicleDisplayName: parentVehicleDisplayName,
  mileage: parentMileage,
  servicePackageInfo: parentServicePackageInfo,
  vehicleId: parentVehicleId,
  customerId: parentCustomerId,
  serviceMake: parentServiceMake,
  onSelectVehiclePlate,
  lang = "en",
}) {
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const brandName = isBMW ? "BMW" : "Geely";
  const DEFAULT_PRODUCT_ID = "07143ffd-184e-43b5-a8de-f68d63199baa";
  const hasParentCustomerLookup = parentCustomerSearching !== undefined;

  // Section refs for smooth guided scrolling on click
  const dateRef = useRef(null);
  const timeRef = useRef(null);
  const confirmButtonRef = useRef(null);

  // State
  const [phoneNumber, setPhoneNumber] = useState(customerPhone || "0543408597");
  const [plateNo, setPlateNo] = useState(customerPlate || "");
  const [dealershipId, setDealershipId] = useState(40);
  const initialUpcomingDates = useMemo(() => generateUpcomingDates(), []);
  const [availableDates, setAvailableDates] = useState(initialUpcomingDates);
  const [selectedDate, setSelectedDate] = useState(() => initialUpcomingDates[0] || "");
  const [timeSlots, setTimeSlots] = useState(FALLBACK_SLOTS);
  const [selectedSlot, setSelectedSlot] = useState("08:00-08:15");
  const [customerNotes, setCustomerNotes] = useState("");
  const [advisorId, setAdvisorId] = useState("");
  const [advisors, setAdvisors] = useState([]);

  const [loadingDates, setLoadingDates] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmedBookingData, setConfirmedBookingData] = useState(null);
  const [bookingError, setBookingError] = useState(null);

  // Local customer/vehicle fallback states (used when parent doesn't supply them)
  const [localCustomerFound, setLocalCustomerFound] = useState(null);
  const [localCustomerId, setLocalCustomerId] = useState("");
  const [localCustomerSearching, setLocalCustomerSearching] = useState(false);
  const [customerVehicles, setCustomerVehicles] = useState([]);
  const [vehicleDetails, setVehicleDetails] = useState(null);
  const [localVehicleId, setLocalVehicleId] = useState(null);
  const [localVehicleSearching, setLocalVehicleSearching] = useState(false);
  const [localMileage, setLocalMileage] = useState("");
  const [localServiceMake, setLocalServiceMake] = useState(brandName);

  const [showNotes, setShowNotes] = useState(false);
  const [timePeriod, setTimePeriod] = useState("Morning"); // 'Morning' | 'Afternoon' | 'Evening'

  // Service Sub-view state (defaults to 'booking' matching the service booking flow in the video)
  const [serviceViewMode, setServiceViewMode] = useState("booking");
  const [calendarViewMode, setCalendarViewMode] = useState("quick"); // 'quick' | 'full'
  const [selectedServiceOptionId, setSelectedServiceOptionId] = useState("booking");

  // Merged customer & vehicle state (parent props preferred, local fallback seamless)
  const resolvedCustomer = customer || localCustomerFound;
  const resolvedCustomerId = parentCustomerId || localCustomerId || resolvedCustomer?.customerId || resolvedCustomer?.id || "";
  const resolvedCustomerSearching = hasParentCustomerLookup ? Boolean(parentCustomerSearching) : localCustomerSearching;
  const resolvedCustomerVehicles =
    Array.isArray(parentCustomerVehicles) && parentCustomerVehicles.length > 0
      ? parentCustomerVehicles
      : customerVehicles;
  const resolvedVehicleData = parentVehicleData || vehicleDetails;
  const resolvedVehicleSearching =
    parentVehicleSearching !== undefined ? Boolean(parentVehicleSearching) : localVehicleSearching;
  const resolvedVehicleId =
    parentVehicleId ||
    localVehicleId ||
    resolvedVehicleData?.sabVehicleId ||
    resolvedVehicleData?.vehicleId ||
    resolvedCustomerVehicles?.[0]?.vehicleId ||
    resolvedCustomerVehicles?.[0]?.vehicle?.vehicleId ||
    null;
  const resolvedServiceMake = parentServiceMake || localServiceMake || brandName;
  const resolvedMileage = parentMileage || localMileage || "";

  const resolvedCustomerFirstName = useMemo(() => {
    if (customerFirstName && customerFirstName.trim()) {
      return customerFirstName.trim().split(/\s+/)[0];
    }
    const c = resolvedCustomer;
    if (c) {
      const ind = c.customerDetail?.individual || c.individual || {};
      const given = ind.givenName || c.firstName || c.givenName || "";
      if (given && typeof given === "string" && given.trim()) {
        return given.trim().split(/\s+/)[0];
      }
      const rawName = c.name || c.customerName || c.fullName || "";
      if (rawName && typeof rawName === "string" && rawName.trim()) {
        return rawName.trim().split(/\s+/)[0];
      }
    }
    return "";
  }, [customerFirstName, resolvedCustomer]);

  const resolvedVehicleDisplayName = useMemo(() => {
    if (parentVehicleDisplayName && parentVehicleDisplayName.trim()) {
      return parentVehicleDisplayName.trim();
    }
    if (resolvedVehicleData) {
      const make =
        resolvedVehicleData.vehicleMakeCode ||
        resolvedVehicleData.make ||
        resolvedServiceMake ||
        "";
      const model =
        resolvedVehicleData.vehicleModal || resolvedVehicleData.model || "";
      const year =
        resolvedVehicleData.modelYear || resolvedVehicleData.year || "";
      return `${make} ${model} ${year ? `(${year})` : ""}`.trim();
    }
    if (resolvedCustomerVehicles.length > 0) {
      const v = resolvedCustomerVehicles[0].vehicle || resolvedCustomerVehicles[0];
      return `${v.make || resolvedServiceMake || ""} ${v.model || ""}`.trim();
    }
    return "";
  }, [parentVehicleDisplayName, resolvedVehicleData, resolvedCustomerVehicles, resolvedServiceMake]);

  const resolvedServicePackageInfo = useMemo(() => {
    if (parentServicePackageInfo) return parentServicePackageInfo;
    const targetV =
      resolvedVehicleData ||
      (resolvedCustomerVehicles.length > 0
        ? resolvedCustomerVehicles[0].vehicle || resolvedCustomerVehicles[0]
        : null);
    return resolveServicePackageLabel(targetV, lang);
  }, [parentServicePackageInfo, resolvedVehicleData, resolvedCustomerVehicles, lang]);

  // Live Open Workshop Bookings state
  const [openBookings, setOpenBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [collapsedBookings, setCollapsedBookings] = useState({});

  const toggleBookingCollapse = (id) => {
    setCollapsedBookings((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Pick-up and Drop-off (Zofeur Ride) States
  const [pickupChassis, setPickupChassis] = useState("");
  const [pickupPlate, setPickupPlate] = useState(customerPlate || "");
  const [pickupBookingId, setPickupBookingId] = useState(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupDropoffAddress, setPickupDropoffAddress] = useState("");
  const [pickupLat, setPickupLat] = useState("");
  const [pickupLong, setPickupLong] = useState("");
  const [dropoffLat, setDropoffLat] = useState("");
  const [dropoffLong, setDropoffLong] = useState("");
  const [pickupDriverNotes, setPickupDriverNotes] = useState("");
  const [pickupSubmitting, setPickupSubmitting] = useState(false);
  const [pickupSuccess, setPickupSuccess] = useState(null);
  const [pickupError, setPickupError] = useState(null);
  const [locatingUser, setLocatingUser] = useState(false);

  // Resolved active VIN/Chassis for customer vehicle
  const activeVin = useMemo(() => {
    return (
      resolvedVehicleData?.vin ||
      resolvedVehicleData?.chassisNumber ||
      resolvedCustomerVehicles?.[0]?.vin ||
      resolvedCustomerVehicles?.[0]?.vehicle?.vin ||
      resolvedCustomer?.vin ||
      resolvedCustomer?.chassisNumber ||
      (isBMW ? "WBX31GP05S9Y73320" : "LB37622Z1RX502787")
    );
  }, [resolvedVehicleData, resolvedCustomerVehicles, resolvedCustomer, isBMW]);

  // Hidden options as requested: breakdown, quotes, bodyshop, ownership, other
  const HIDDEN_SERVICE_OPTION_IDS = new Set(["breakdown", "quotes", "bodyshop", "ownership", "other"]);

  const serviceOptions = [
    {
      id: "breakdown",
      titleEn: "Breakdown help",
      titleAr: "المساعدة على الطريق",
      subEn: "Request roadside assistance",
      subAr: "طلب المساعدة على الطريق",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    {
      id: "booking",
      titleEn: "Service booking",
      titleAr: "حجز موعد صيانة",
      subEn: "Schedule, reschedule or cancel",
      subAr: "جدولة، إعادة جدولة أو إلغاء",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
    {
      id: "status",
      titleEn: "Service status",
      titleAr: "حالة الصيانة",
      subEn: "Check your vehicle's progress",
      subAr: "متابعة تقدم صيانة مركبتك",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      id: "quotes",
      titleEn: "Quotes, contracts and renewals",
      titleAr: "عروض الأسعار والعقود والتجديد",
      subEn: "Availability and pricing",
      subAr: "التوفر والأسعار وحزم الخدمة",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      ),
    },
    {
      id: "pickup",
      titleEn: "Pick-up and drop-off",
      titleAr: "خدمة الاستلام والتسليم",
      subEn: "Chauffeur service for your car",
      subAr: "خدمة سائق لمركبتك",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      ),
    },
    {
      id: "bodyshop",
      titleEn: "Body shop and smart repair",
      titleAr: "ورشة السمكرة والتصليح الذكي",
      subEn: "Estimates, mobile estimates and repairs",
      subAr: "تقديرات، تقديرات متنقلة وتصليحات",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18.37 2.63L14 7l3 3 4.37-4.37a2.12 2.12 0 1 0-3-3z" />
          <path d="M9 12l-5 5a2.12 2.12 0 0 0 3 3l5-5" />
          <line x1="13" y1="8" x2="16" y2="11" />
        </svg>
      ),
    },
    {
      id: "ownership",
      titleEn: "Change of ownership",
      titleAr: "نقل الملكية",
      subEn: "Transfer your vehicle's records",
      subAr: "نقل وتحديث سجلات ووثائق مركبتك",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 2l-2 2m-1.5 1.5L16 7l-3-3 1.5-1.5a2.12 2.12 0 1 1 3 3z" />
          <circle cx="7.5" cy="16.5" r="5.5" />
          <path d="m11.5 12.5 7.5-7.5" />
        </svg>
      ),
    },
    {
      id: "other",
      titleEn: "Something else",
      titleAr: "شيء آخر",
      subEn: "Any other service question",
      subAr: "أي استفسار صيانة آخر",
      icon: (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
  ];

  // Branches
  const branches = isBMW
    ? [
        {
          id: 40,
          name: lang === "ar" ? "طريق الشيخ زايد" : "Sheikh Zayed Road",
          sub: lang === "ar" ? "رقم الفرع #40 · دبي" : "Dealership ID #40 · Dubai",
        },
        {
          id: 240,
          name: lang === "ar" ? "ديرة" : "Deira",
          sub: lang === "ar" ? "رقم الفرع #240 · دبي" : "Dealership ID #240 · Dubai",
        },
        {
          id: 60,
          name: lang === "ar" ? "موتور سيتي" : "Motor City",
          sub: lang === "ar" ? "رقم الفرع #60 · دبي" : "Dealership ID #60 · Dubai",
        },
      ]
    : [
        {
          id: 40,
          name: lang === "ar" ? "طريق الشيخ زايد" : "Sheikh Zayed Road",
          sub: lang === "ar" ? "رقم الفرع #40 · دبي" : "Dealership ID #40 · Dubai",
        },
        {
          id: 240,
          name: lang === "ar" ? "ديرة" : "Deira",
          sub: lang === "ar" ? "رقم الفرع #240 · دبي" : "Dealership ID #240 · Dubai",
        },
      ];

  const shortDayNames =
    lang === "ar"
      ? ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
      : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Guided smooth scroll handlers matching video flow
  const handleSelectBranch = (id) => {
    setDealershipId(id);
    setTimeout(() => {
      dateRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  };

  const handleSelectDate = (dateStr) => {
    setSelectedDate(dateStr);
    setTimeout(() => {
      timeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 200);
  };

  const handleSelectTimeSlot = (slotRaw) => {
    setSelectedSlot(slotRaw);
    setTimeout(() => {
      confirmButtonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 200);
  };

  // Fallback Customer & Vehicle Lookup (when mounted without parent lookup)
  useEffect(() => {
    if (hasParentCustomerLookup) return;
    const cleanDigits = String(phoneNumber || "").replace(/\D/g, "").slice(0, 15);
    if (cleanDigits.length < 8) return;

    let isMounted = true;
    async function loadStandaloneCustomerAndVehicles() {
      setLocalCustomerSearching(true);
      try {
        const extractCust = (res) => {
          const raw =
            res?.data?.result ||
            res?.data?.data ||
            res?.data?.customer ||
            res?.data;
          if (!raw) return null;
          if (Array.isArray(raw)) return raw[0] || null;
          if (
            typeof raw === "object" &&
            (raw.customerId ||
              raw.id ||
              raw.customerNumber ||
              raw.name ||
              raw.customerName ||
              raw.firstName ||
              raw.customerDetail)
          ) {
            return raw;
          }
          return null;
        };

        let res = await findServiceCustomer(cleanDigits);
        let cust = extractCust(res);
        if (!cust && cleanDigits.startsWith("971") && cleanDigits.length >= 11) {
          res = await findServiceCustomer(`0${cleanDigits.slice(3)}`);
          cust = extractCust(res);
        } else if (!cust && cleanDigits.length === 9 && cleanDigits.startsWith("5")) {
          res = await findServiceCustomer(`0${cleanDigits}`);
          cust = extractCust(res);
        }

        if (!isMounted || !cust) return;
        setLocalCustomerFound(cust);
        const cId = cust.customerId || cust.id || cust.customerNumber;
        if (cId) setLocalCustomerId(cId);

        const embeddedVehicles = (
          cust.customerDetail?.vehicles ||
          cust.vehicles ||
          []
        ).map((item) => item.vehicle || item);

        let vList = [];
        if (cId) {
          setLocalVehicleSearching(true);
          try {
            const vRes = await getServiceCustomerVehicles(cId);
            if (vRes && vRes.ok && vRes.data?.result) {
              const resList = Array.isArray(vRes.data.result)
                ? vRes.data.result
                : [vRes.data.result];
              vList = resList.map((item) => item.vehicle || item);
            }
          } catch {}
        }
        if (vList.length === 0 && embeddedVehicles.length > 0) {
          vList = embeddedVehicles;
        }
        if (!isMounted) return;

        setCustomerVehicles(vList);
        if (vList.length > 0) {
          const firstV = vList[0].vehicle || vList[0];
          const initPlate = firstV.licensePlate || firstV.registrationNumber || "";
          if (initPlate) setPlateNo(initPlate);
          if (firstV.vehicleId) setLocalVehicleId(firstV.vehicleId);
          if (firstV.make || firstV.brand) setLocalServiceMake(firstV.make || firstV.brand);
          const detMileage = firstV.mileage || firstV.odometer || firstV.mileageKm || firstV.odometerKm;
          if (detMileage) setLocalMileage(String(detMileage));

          if (initPlate) {
            try {
              const specRes = await getServiceVehicleDetails(initPlate);
              const v = specRes?.data?.data || specRes?.data?.result;
              if (isMounted && specRes?.ok && v) {
                setVehicleDetails(v);
                if (v.sabVehicleId || v.vehicleId) setLocalVehicleId(v.sabVehicleId || v.vehicleId);
                if (v.vehicleMakeCode || v.make) setLocalServiceMake(v.vehicleMakeCode || v.make);
                const m = v.mileage || v.odometer || v.mileageKm || v.odometerKm;
                if (m) setLocalMileage(String(m));
              }
            } catch {}
          }
        }
      } catch (e) {
        console.warn("Standalone customer/vehicle lookup error:", e);
      } finally {
        if (isMounted) {
          setLocalCustomerSearching(false);
          setLocalVehicleSearching(false);
        }
      }
    }
    loadStandaloneCustomerAndVehicles();
    return () => {
      isMounted = false;
    };
  }, [phoneNumber, hasParentCustomerLookup]);

  // Fetch Advisors when dealershipId changes
  useEffect(() => {
    const locNum = Number(dealershipId) || 40;
    let isMounted = true;
    getServiceAdvisors(locNum)
      .then((res) => {
        if (isMounted && res && res.ok && res.data) {
          const advList = res.data.result || res.data.data || res.data || [];
          if (Array.isArray(advList)) setAdvisors(advList);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [dealershipId]);

  // Fetch Available Appointment Dates from API using exact object payload
  useEffect(() => {
    const locNum = Number(dealershipId) || 40;
    const bookingMake = isBMW ? "BMW" : "Geely";
    let isMounted = true;

    async function loadDates() {
      setLoadingDates(true);
      try {
        const res = await getAppointmentDates({
          dealershipLocationId: locNum,
          make: bookingMake,
          serviceProductIds: [DEFAULT_PRODUCT_ID],
        });
        if (!isMounted) return;
        if (res && res.ok && res.data) {
          const rawDates =
            (Array.isArray(res.data) && res.data) ||
            (Array.isArray(res.data?.result) && res.data.result) ||
            (Array.isArray(res.data?.data) && res.data.data) ||
            res.data?.result?.availableDates ||
            res.data?.result?.dates ||
            res.data?.data?.availableDates ||
            res.data?.data?.dates ||
            res.data?.availableDates ||
            res.data?.dates ||
            [];
          const normalized = (rawDates || [])
            .map((d) => (typeof d === "string" ? d : d?.date || d?.appointmentDate))
            .filter(Boolean);
          if (Array.isArray(normalized) && normalized.length > 0) {
            setAvailableDates(normalized);
            setSelectedDate((prev) => (normalized.includes(prev) ? prev : normalized[0]));
            return;
          }
        }
        const fallbacks = generateUpcomingDates();
        setAvailableDates(fallbacks);
        setSelectedDate((prev) => prev || fallbacks[0]);
      } catch (e) {
        if (isMounted) {
          const fallbacks = generateUpcomingDates();
          setAvailableDates(fallbacks);
          setSelectedDate((prev) => prev || fallbacks[0]);
        }
      } finally {
        if (isMounted) setLoadingDates(false);
      }
    }
    loadDates();
    return () => {
      isMounted = false;
    };
  }, [dealershipId, isBMW]);

  // Fetch Available Appointment Timeslots from API using exact object payload
  useEffect(() => {
    if (!selectedDate) return;
    let isMounted = true;
    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const res = await getAppointmentTimes({
          selectedDate,
          dealershipLocationId: Number(dealershipId) || 40,
          serviceProductIds: [DEFAULT_PRODUCT_ID],
        });
        if (isMounted && res && res.ok && res.data) {
          const rawSlots =
            (Array.isArray(res.data?.result) && res.data.result) ||
            (Array.isArray(res.data?.data) && res.data.data) ||
            res.data.result?.timeSlots ||
            res.data.data?.timeSlots ||
            res.data.timeSlots ||
            (Array.isArray(res.data) ? res.data : []);
          if (Array.isArray(rawSlots) && rawSlots.length > 0) {
            setTimeSlots(rawSlots);
            const firstSlot =
              typeof rawSlots[0] === "string"
                ? rawSlots[0]
                : rawSlots[0]?.timeSlot || rawSlots[0]?.slot || "";
            setSelectedSlot((prev) =>
              rawSlots.some((s) => (typeof s === "string" ? s : s.timeSlot || s.slot) === prev)
                ? prev
                : firstSlot
            );
            if (rawSlots[0]?.advisorId && !advisorId) {
              setAdvisorId(String(rawSlots[0].advisorId));
            }
            return;
          }
        }
        if (isMounted) {
          setTimeSlots(FALLBACK_SLOTS);
          setSelectedSlot((prev) => prev || "08:00-08:15");
        }
      } catch (e) {
        if (isMounted) {
          setTimeSlots(FALLBACK_SLOTS);
          setSelectedSlot((prev) => prev || "08:00-08:15");
        }
      } finally {
        if (isMounted) setLoadingSlots(false);
      }
    }
    loadSlots();
    return () => {
      isMounted = false;
    };
  }, [dealershipId, selectedDate]);

  // Auto-sync props when customer details arrive
  useEffect(() => {
    if (customerPhone) setPhoneNumber(customerPhone);
  }, [customerPhone]);

  useEffect(() => {
    if (customerPlate !== undefined && customerPlate !== "") {
      setPlateNo(customerPlate);
    } else if (customer?.registrationNumber || customer?.plate) {
      setPlateNo(customer.registrationNumber || customer.plate);
    }
  }, [customerPlate, customer]);

  // Sync vehicle and customer info to Pick-up fields
  useEffect(() => {
    if (customerPlate && !pickupPlate) {
      setPickupPlate(customerPlate);
    } else if (plateNo && !pickupPlate) {
      setPickupPlate(plateNo);
    }
    const resolvedVin =
      activeVin ||
      resolvedVehicleData?.vin ||
      resolvedCustomerVehicles?.[0]?.vin ||
      resolvedCustomer?.vin ||
      (isBMW ? "WBX31GP05S9Y73320" : "LB37622Z1RX502787");
    if (resolvedVin && !pickupChassis) {
      setPickupChassis(resolvedVin);
    }
  }, [customerPlate, plateNo, activeVin, resolvedVehicleData, resolvedCustomerVehicles, resolvedCustomer, isBMW, pickupPlate, pickupChassis]);

  // Fetch real Open Workshop Bookings when entering Service Status
  useEffect(() => {
    if (serviceViewMode !== "status") return;

    let isMounted = true;
    async function fetchCustomerOpenBookings() {
      setLoadingBookings(true);
      setBookingsLoaded(false);
      try {
        let bookings = [];
        const cleanMobile = String(phoneNumber || customerPhone || "").replace(/\D/g, "");
        const custNumber =
          customer?.customerNumber ||
          customer?.id ||
          customer?.reference ||
          customer?.customerDetail?.id ||
          new URLSearchParams(window.location.search).get("customerNumber") ||
          (isBMW ? "316913" : "");

        // 1. Try Keyloop Service Bookings by Customer Number (e.g. #316913)
        if (custNumber) {
          try {
            const res = await apiFetch(`/api/v1/customers/${group}/${custNumber}/service-bookings`);
            if (res && res.ok && Array.isArray(res.data) && res.data.length > 0) {
              bookings = res.data;
            }
          } catch (e) {
            console.warn("Error fetching customer service-bookings:", e);
          }
        }

        // 2. If no bookings found and we have mobile, look up customer by mobile
        if (bookings.length === 0 && cleanMobile) {
          try {
            const custRes = await apiFetch(
              `/api/v1/customers?group=${encodeURIComponent(group)}&mobile=${encodeURIComponent(cleanMobile)}`
            );
            if (custRes && custRes.ok && custRes.data) {
              const custs = Array.isArray(custRes.data) ? custRes.data : [custRes.data];
              const resolvedNo = custs[0]?.customerNumber || custs[0]?.id;
              if (resolvedNo && resolvedNo !== custNumber) {
                const res2 = await apiFetch(`/api/v1/customers/${group}/${resolvedNo}/service-bookings`);
                if (res2 && res2.ok && Array.isArray(res2.data) && res2.data.length > 0) {
                  bookings = res2.data;
                }
              }
            }
          } catch (e) {
            console.warn("Error fetching customer by mobile:", e);
          }
        }

        // 3. If still no bookings and we have a plate or VIN, check vehicle service bookings
        const targetPlate = (plateNo || customerPlate || "").trim();
        const targetVin = (vehicleDetails?.vin || customer?.vin || "").trim();
        const vehicleLookupId = targetVin || targetPlate;

        if (bookings.length === 0 && vehicleLookupId) {
          try {
            const vRes = await apiFetch(`/api/v1/vehicles/${group}/${vehicleLookupId}/service-bookings`);
            if (vRes && vRes.ok && Array.isArray(vRes.data) && vRes.data.length > 0) {
              bookings = vRes.data;
            }
          } catch (e) {
            console.warn("Error fetching vehicle service-bookings:", e);
          }
        }

        // 4. Also check Geely / Otolink DMS appointment list if applicable
        if (bookings.length === 0 && targetPlate) {
          try {
            const dmsRes = await getServiceAppointments(targetPlate);
            if (dmsRes && dmsRes.ok && dmsRes.data) {
              const rawResult = dmsRes.data.result || dmsRes.data.data || dmsRes.data;
              let list = [];
              if (Array.isArray(rawResult?.serviceBookingList)) {
                list = rawResult.serviceBookingList;
              } else if (Array.isArray(rawResult)) {
                list = rawResult;
              } else if (
                rawResult &&
                typeof rawResult === "object" &&
                !rawResult.error &&
                (rawResult.repairOrderId || rawResult.appointmentId || rawResult.id)
              ) {
                list = [rawResult];
              }
              if (list.length > 0) {
                const normalizedDms = list.map((item) => ({
                  bookingId: item.repairOrderId || item.appointmentId || item.id,
                  wipNumber: item.repairOrderId || item.appointmentId || item.id,
                  open: item.status !== "COMPLETED" && item.status !== "CANCELLED",
                  status: item.status || item.appointmentStatus || "Booked",
                  bookingStatus: item.status || item.appointmentStatus || "Booked",
                  date: item.appointmentDate || item.serviceDate || item.date,
                  time: item.appointmentTime || item.timeSlot || item.time,
                  branch: {
                    name: item.dealerName || item.locationName || item.branchName || "Service Centre",
                    code: item.dealerId || item.locationId || "40",
                  },
                  serviceAdvisor: {
                    name: item.serviceAdvisorName || item.advisorName || "-",
                  },
                  vehicle: item.modelName || item.vehicleModel || brandName,
                  plateNumber: item.regNumber || item.licensePlate || targetPlate,
                }));
                bookings = normalizedDms;
              }
            }
          } catch (e) {
            console.warn("Error fetching DMS appointments:", e);
          }
        }

        if (isMounted) {
          setOpenBookings(bookings);
        }
      } catch (err) {
        console.warn("Failed to fetch open bookings:", err);
        if (isMounted) setOpenBookings([]);
      } finally {
        if (isMounted) {
          setLoadingBookings(false);
          setBookingsLoaded(true);
        }
      }
    }

    fetchCustomerOpenBookings();
    return () => {
      isMounted = false;
    };
  }, [serviceViewMode, group, phoneNumber, customerPhone, plateNo, customerPlate, customer, vehicleDetails]);

  // Filter slots into Morning / Afternoon / Evening
  const categorizedSlots = useMemo(() => {
    const categories = {
      Morning: [],
      Afternoon: [],
      Evening: [],
    };

    timeSlots.forEach((slot) => {
      const slotTime = typeof slot === "string" ? slot : slot?.timeSlot || "";
      const match = slotTime.match(/^(\d{1,2}):/);
      if (!match) {
        categories.Morning.push(slot);
        return;
      }
      const hour = parseInt(match[1], 10);
      if (hour < 12) categories.Morning.push(slot);
      else if (hour < 17) categories.Afternoon.push(slot);
      else categories.Evening.push(slot);
    });

    return categories;
  }, [timeSlots]);

  // Auto-sync timePeriod when slots change or when selectedSlot is set
  useEffect(() => {
    if (selectedSlot) {
      const match = String(selectedSlot).match(/^(\d{1,2}):/);
      if (match) {
        const hour = parseInt(match[1], 10);
        if (hour < 12) {
          setTimePeriod("Morning");
          return;
        } else if (hour < 17) {
          setTimePeriod("Afternoon");
          return;
        } else {
          setTimePeriod("Evening");
          return;
        }
      }
    }

    if (categorizedSlots[timePeriod]?.length === 0 && timeSlots.length > 0) {
      if (categorizedSlots.Morning.length > 0) setTimePeriod("Morning");
      else if (categorizedSlots.Afternoon.length > 0) setTimePeriod("Afternoon");
      else if (categorizedSlots.Evening.length > 0) setTimePeriod("Evening");
    }
  }, [timeSlots, selectedSlot]);

  const currentPeriodSlots = categorizedSlots[timePeriod] || [];

  // Helper to reverse geocode latitude and longitude to a human-readable address
  const fetchAddressFromCoords = async (lat, lon) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
        {
          headers: { "Accept-Language": lang === "ar" ? "ar" : "en" },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.address) {
          const parts = [
            data.address.road || data.address.suburb || data.address.neighbourhood || data.address.residential,
            data.address.city || data.address.town || data.address.village || data.address.county || data.address.state,
            data.address.country,
          ].filter(Boolean);
          if (parts.length >= 2) return parts.join(", ");
        }
        if (data.display_name) {
          return data.display_name.split(", ").slice(0, 4).join(", ");
        }
      }
    } catch (e) {
      console.warn("Nominatim reverse geocode failed, trying fallback:", e);
    }

    // Secondary reverse geocode fallback
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=${lang === "ar" ? "ar" : "en"}`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        const parts = [
          data.locality,
          data.city,
          data.principalSubdivision,
          data.countryName,
        ].filter(Boolean);
        if (parts.length > 0) return parts.join(", ");
      }
    } catch (err) {
      console.warn("BigDataCloud reverse geocode failed:", err);
    }

    return `${lat}, ${lon}`;
  };

  const handleUseCurrentLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      alert(lang === "ar" ? "خدمة تحديد الموقع غير مدعومة في متصفحك" : "Geolocation is not supported by your browser.");
      return;
    }

    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        setPickupLat(lat);
        setPickupLong(lon);
        try {
          const resolvedAddr = await fetchAddressFromCoords(lat, lon);
          if (resolvedAddr) setPickupAddress(resolvedAddr);
        } catch (e) {
          console.warn("Error resolving address from GPS coords:", e);
          setPickupAddress(`${lat}, ${lon}`);
        } finally {
          setLocatingUser(false);
        }
      },
      (err) => {
        console.warn("Geolocation lookup error:", err);
        setLocatingUser(false);
        let msg = lang === "ar" ? "تعذر تحديد موقعك الحالي. يرجى إدخال العنوان يدوياً." : "Unable to retrieve your current location. Please enter your address manually.";
        if (err.code === 1) {
          msg = lang === "ar" ? "تم رفض إذن تحديد الموقع. يرجى تفعيله من إعدادات المتصفح أو إدخال العنوان يدوياً." : "Location permission was denied. Please allow location access or enter your address manually.";
        } else if (err.code === 3) {
          msg = lang === "ar" ? "انتهت مهلة تحديد الموقع. يرجى المحاولة مرة أخرى أو إدخال العنوان يدوياً." : "Location request timed out. Please try again or enter your address manually.";
        }
        alert(msg);
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 0 }
    );
  };

  const handleZofeurBooking = async (e) => {
    if (e) e.preventDefault();
    if (!pickupAddress?.trim()) {
      setPickupError(lang === "ar" ? "عنوان الاستلام مطلوب" : "Pickup Address is required.");
      return;
    }
    setPickupSubmitting(true);
    setPickupError(null);

    const genBookingId = String(Math.floor(100000 + Math.random() * 900000));
    setPickupBookingId(genBookingId);

    try {
      const tokenRes = await generateZofeurToken();
      if (!tokenRes || !tokenRes.ok || !tokenRes.token) {
        throw new Error(tokenRes?.error || "Failed to authenticate with Zofeur API");
      }

      const cleanPhone = String(phoneNumber || customerPhone || "543408597")
        .replace(/[^0-9]/g, "")
        .replace(/^971/, "")
        .replace(/^0/, "");

      const customerFullName = String(
        customer?.name ||
        (customerFirstName ? `${customerFirstName} Customer` : "Valued Customer")
      ).trim();

      const resolvedDropoffAddress =
        String(pickupDropoffAddress || "").trim() ||
        (isBMW
          ? "AGMC BMW Service Centre, Sheikh Zayed Road, Dubai"
          : "AGMC Geely Service Centre, Sheikh Zayed Road, Dubai");

      const resolvedDropoffLat =
        dropoffLat && !isNaN(parseFloat(dropoffLat)) ? parseFloat(dropoffLat) : 25.1325;
      const resolvedDropoffLong =
        dropoffLong && !isNaN(parseFloat(dropoffLong)) ? parseFloat(dropoffLong) : 55.2285;

      const payload = {
        phone_no: cleanPhone,
        country_code: "+971",
        full_name: customerFullName,
        pickup_address: String(pickupAddress).trim(),
        dropoff_address: resolvedDropoffAddress,
        pickup_lat: pickupLat && !isNaN(parseFloat(pickupLat)) ? parseFloat(pickupLat) : 25.1325,
        pickup_long: pickupLong && !isNaN(parseFloat(pickupLong)) ? parseFloat(pickupLong) : 55.2285,
        dropoff_lat: resolvedDropoffLat,
        dropoff_long: resolvedDropoffLong,
        booking_id: parseInt(genBookingId, 10),
        ride_custom_field: {
          "0": String(pickupChassis || activeVin || (isBMW ? "WBX31GP05S9Y73320" : "LB37622Z1RX502787")).trim(),
          "1": String(pickupPlate || plateNo || "26578-20-AD").trim(),
        },
      };

      const zRes = await createZofeurVendorBooking(payload, tokenRes.token);
      if (!zRes.ok) {
        const errDetail =
          zRes.data?.message ||
          zRes.data?.msg ||
          zRes.error ||
          "Zofeur booking request rejected by server";
        throw new Error(`Zofeur Error: ${errDetail}`);
      }

      setPickupSuccess({
        bookingId: genBookingId,
        chassis: pickupChassis || activeVin || (isBMW ? "WBX31GP05S9Y73320" : "LB37622Z1RX502787"),
        plate: pickupPlate || plateNo || "26578-20-AD",
        pickupAddress,
        dropoffAddress: resolvedDropoffAddress,
        customerName: customerFullName,
        customerPhone: cleanPhone,
        data: zRes.data,
      });
    } catch (err) {
      console.error("Zofeur booking error:", err);
      setPickupError(err.message || "Failed to dispatch Chauffeur ride. Please check details.");
    } finally {
      setPickupSubmitting(false);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const resolvedPlateForBooking = String(plateNo || customerPlate || "").trim();
    if (!resolvedPlateForBooking || !selectedDate || !selectedSlot) {
      setBookingError(
        lang === "ar"
          ? "يرجى تحديد تاريخ الموعد ووقت التسليم."
          : "Please select an appointment date and drop-off time slot."
      );
      return;
    }

    setSubmitting(true);
    setBookingError(null);

    const payload = {
      dealershipLocationId: Number(dealershipId) || 40,
      startDate: selectedDate,
      dropOffTime: selectedSlot,
      licensePlateNo: resolvedPlateForBooking,
      make: resolvedServiceMake || brandName || "Geely",
      mileage: resolvedMileage ? Number(resolvedMileage) : undefined,
      mobileNumber: String(phoneNumber || "").trim() || undefined,
      advisorId: advisorId ? Number(advisorId) : undefined,
      serviceProductIds: [DEFAULT_PRODUCT_ID],
      transportOption: "customer_dropoff",
      isBreakdown: false,
      notes: customerNotes.trim() || undefined,
      customerNotes: customerNotes.trim() || undefined,
    };

    if (resolvedVehicleId) payload.vehicleId = resolvedVehicleId;
    if (resolvedCustomerId) payload.customerId = resolvedCustomerId;

    try {
      const res = await createServiceBooking(payload);
      if (res && res.ok) {
        const backendId =
          res?.data?.result?.bookingId ||
          res?.data?.result?.appointmentId ||
          res?.data?.result?.id ||
          res?.data?.data?.bookingId ||
          res?.data?.data?.id ||
          res?.data?.bookingId ||
          res?.data?.id ||
          `AGMC-${Math.floor(100000 + Math.random() * 900000)}`;
        setConfirmedBookingData({
          ...payload,
          bookingId: backendId,
        });
        setBookingConfirmed(true);
      } else {
        const errorMsg =
          res?.data?.message ||
          res?.data?.error ||
          res?.data?.msg ||
          "Failed to confirm booking. Please try another slot.";
        setBookingError(errorMsg);
      }
    } catch (err) {
      console.error("Booking submission error:", err);
      setBookingError("An error occurred during booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
    `Hello AGMC ${brandName}, I booked service for plate ${plateNo || customerPlate || "-"} on ${selectedDate} at ${selectedSlot}.`
  )}`;

  if (bookingConfirmed) {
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
          {resolvedCustomerFirstName
            ? lang === "ar"
              ? `تم التأكيد، ${resolvedCustomerFirstName}`
              : `Booking Confirmed, ${resolvedCustomerFirstName}`
            : lang === "ar"
            ? "تم تأكيد الحجز بنجاح!"
            : "Booking Confirmed!"}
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
            ? `تم حجز موعد صيانة ${brandName} الخاص بك بنجاح. سنتابع معك عبر واتساب.`
            : `Your AGMC ${brandName} service booking has been scheduled. We'll reply to you on WhatsApp.`}
        </p>

        {/* Soft Grey Details Card */}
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
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
            <span>{lang === "ar" ? "رقم الحجز" : "Booking Reference"}</span>
            <span style={{ fontWeight: 600, color: "#111418", fontFamily: "monospace" }}>
              #{confirmedBookingData?.bookingId || "AGMC-BOOK"}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
            <span>{lang === "ar" ? "المركبة" : "Vehicle Plate"}</span>
            <span style={{ fontWeight: 600, color: "#111418" }}>{plateNo || customerPlate || "—"}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
            <span>{lang === "ar" ? "تاريخ الموعد" : "Date & Time"}</span>
            <span style={{ fontWeight: 600, color: "#111418" }}>
              {selectedDate} ({formatSlotDisplay(selectedSlot)})
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: "6px", borderTop: "1px solid #e3e6ea" }}>
            <span>{lang === "ar" ? "الفرع" : "Dealership"}</span>
            <span style={{ fontWeight: 600, color: "#111418" }}>
              {branches.find((b) => Number(b.id) === Number(dealershipId))?.name || `ID #${dealershipId}`}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ width: "100%", maxWidth: "320px", marginTop: "14px" }}>
          {/* Black Return to WhatsApp */}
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
              height: "48px",
              borderRadius: "12px",
              background: "#000000",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "15px",
              textDecoration: "none",
              cursor: "pointer",
            }}
          >
            <FaWhatsapp style={{ fontSize: "19px" }} />
            <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
          </a>

          {/* Secondary Link */}
          <button
            type="button"
            onClick={() => {
              setBookingConfirmed(false);
              setServiceViewMode("options");
            }}
            style={{
              marginTop: "8px",
              border: 0,
              background: "none",
              color: "#111418",
              minHeight: "40px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: 600,
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
              width: "100%",
            }}
          >
            {lang === "ar" ? "اختر شيئاً آخر" : "Choose something else"}
          </button>
        </div>
      </div>
    );
  }

  if (serviceViewMode === "options") {
    return (
      <div className="space-y-4 animate-in fade-in duration-200">
        {/* Title & Greeting matching Reference Image */}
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
            {lang === "ar"
              ? `ماذا تحتاج سيارتك ${brandName}؟`
              : `What does your ${brandName} need?`}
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
              ? `عزيزي ${resolvedCustomerFirstName || "العميل"}، اختر ما تحتاج إلى المساعدة بشأنه.`
              : `Dear ${resolvedCustomerFirstName || "customer"}, choose what you need help with.`}
          </p>
        </div>

        {/* Radio Option Cards matching Reference Image */}
        <div className="space-y-2.5 pt-1">
          {serviceOptions
            .filter((opt) => !HIDDEN_SERVICE_OPTION_IDS.has(opt.id))
            .map((opt) => {
            const isSelected = selectedServiceOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedServiceOptionId(opt.id)}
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

        {/* Footer Action */}
        <div className="pt-2">
          <button
            type="button"
            disabled={!selectedServiceOptionId}
            onClick={() => {
              if (selectedServiceOptionId === "booking") {
                setServiceViewMode("booking");
              } else {
                setServiceViewMode(selectedServiceOptionId);
              }
            }}
            className={`w-full py-3.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center ${
              selectedServiceOptionId
                ? "bg-[#111418] hover:bg-black text-white shadow-xs cursor-pointer active:scale-98"
                : "bg-[#d2d6dc] text-white cursor-not-allowed"
            }`}
          >
            {lang === "ar" ? "متابعة" : "Continue"}
          </button>
        </div>
      </div>
    );
  }

  if (serviceViewMode !== "options" && serviceViewMode !== "booking") {
    const getSubViewHeader = () => {
      switch (serviceViewMode) {
        case "breakdown":
          return {
            title: lang === "ar" ? "المساعدة على الطريق" : "Roadside Assistance",
            subtitle: isBMW ? "AGMC BMW Emergency Dispatch" : "AGMC Geely Emergency Dispatch",
          };
        case "status":
          return {
            title: lang === "ar" ? "حالة الصيانة المباشرة" : "Live Service Status",
            subtitle:
              openBookings.length > 0
                ? lang === "ar"
                  ? `${openBookings.length} حجز صيانة نشط`
                  : `${openBookings.length} Active Workshop Booking${openBookings.length > 1 ? "s" : ""}`
                : lang === "ar"
                ? "متابعة حالة حجوزات الصيانة النشطة"
                : "Active workshop jobs & service tracking",
          };
        case "quotes":
          return {
            title: lang === "ar" ? "عروض الأسعار والعقود" : "Quotes & Contracts",
            subtitle: isBMW ? "BMW Service Inclusive & Warranty" : "Geely Care Packages",
          };
        case "pickup":
          return {
            title: lang === "ar" ? "خدمة الاستلام والتسليم" : "Pick-up & Drop-off",
            subtitle: lang === "ar" ? "خدمة سائق لمركبتك من وإلى مركز الخدمة" : "Chauffeur service for your vehicle",
          };
        case "bodyshop":
          return {
            title: lang === "ar" ? "ورشة السمكرة والتصليح" : "Body Shop & Repairs",
            subtitle: lang === "ar" ? "تقديرات وتصليحات معتمدة" : "Estimates & Certified Repairs",
          };
        case "ownership":
          return {
            title: lang === "ar" ? "نقل الملكية وتحديث السجلات" : "Change of Ownership",
            subtitle: lang === "ar" ? "نقل سجلات وضمان المركبة" : "Transfer your vehicle's records",
          };
        case "other":
          return {
            title: lang === "ar" ? "استفسارات الصيانة" : "Service Inquiries",
            subtitle: lang === "ar" ? "فريق خدمة العملاء جاهز لمساعدتك" : "Our customer care team is here to help",
          };
        default:
          return {
            title: lang === "ar" ? "خدمات الصيانة" : "Service Details",
            subtitle: "",
          };
      }
    };
    const subHeader = getSubViewHeader();

    return (
      <div className="space-y-4 pt-1 animate-in fade-in duration-200">
        {/* Top Header: Title on Left, Back Button on Right */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-gray-950 leading-tight">
              {subHeader.title}
            </h2>
            {subHeader.subtitle && (
              <p className="text-xs text-gray-500 mt-1 leading-snug">
                {subHeader.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setServiceViewMode("options")}
            className="pill-btn inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-gray-800 shadow-2xs transition-all cursor-pointer pointer-events-auto select-none shrink-0"
          >
            {lang === "ar" ? (
              <>
                <span className="pointer-events-none">رجوع</span>
                <FaArrowRight className="text-[11px] text-gray-600 pointer-events-none" />
              </>
            ) : (
              <>
                <FaArrowLeft className="text-[11px] text-gray-600 pointer-events-none" />
                <span className="pointer-events-none">Back</span>
              </>
            )}
          </button>
        </div>

        {serviceViewMode === "breakdown" && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaExclamationTriangle className="text-xl" />
              </div>
              <div>
                <h3 className="font-bold text-base text-gray-950">
                  {lang === "ar" ? "المساعدة على الطريق على مدار الساعة" : "24/7 Roadside Assistance"}
                </h3>
                <p className="text-xs text-gray-500">
                  {isBMW ? "AGMC BMW Emergency Dispatch" : "AGMC Geely Emergency Dispatch"}
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              {lang === "ar"
                ? "فريق الدعم الفني والمساعدة على الطريق متاح لمساعدتك على مدار الساعة في جميع أنحاء الإمارات العربية المتحدة."
                : "Our emergency assistance team is available 24/7 across the UAE for towing, battery jump-start, flat tyres, and roadside support."}
            </p>
            <div className="pt-1 space-y-2">
              <a
                href={isBMW ? "tel:800269" : "tel:80043359"}
                className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <FaPhoneAlt className="text-xs" />
                <span>{isBMW ? "Call 800-BMW (800-269)" : "Call 800-GEELY (800-43359)"}</span>
              </a>
              <a
                href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                  `Emergency Breakdown Assistance Request for ${brandName}. Plate: ${plateNo}. Customer: ${customerFirstName || "Ahmed"}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <FaWhatsapp className="text-base text-emerald-600" />
                <span>{lang === "ar" ? "إرسال الموقع المباشر عبر واتساب" : "Share Live Location via WhatsApp"}</span>
              </a>
            </div>
          </div>
        )}

        {serviceViewMode === "status" && (
          <div className="space-y-3 animate-in fade-in duration-200">
            {loadingBookings ? (
              <div className="py-12 bg-white rounded-2xl border border-gray-200 flex flex-col items-center justify-center text-gray-400 gap-2">
                <FaSpinner className="animate-spin text-xl text-black" />
                <span className="text-xs font-semibold text-gray-600">
                  {lang === "ar" ? "جاري التحقق من حجوزات الصيانة..." : "Checking for active service bookings..."}
                </span>
              </div>
            ) : openBookings.length === 0 ? (
              <div
                className="p-6 bg-white border border-gray-200 rounded-2xl text-center flex flex-col items-center"
                style={{
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                }}
              >
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "#f3f4f6",
                    display: "grid",
                    placeItems: "center",
                    marginBottom: "10px",
                    color: "#6b7280",
                  }}
                >
                  <FaCalendarTimes style={{ fontSize: "24px" }} />
                </div>

                <h3
                  style={{
                    fontSize: "20px",
                    fontWeight: 650,
                    lineHeight: 1.25,
                    margin: "0 0 6px",
                    color: "#111418",
                  }}
                >
                  {lang === "ar" ? "لا توجد حجوزات صيانة نشطة" : "No Active Service Booking"}
                </h3>

                <p
                  style={{
                    color: "#4b5560",
                    fontSize: "13.5px",
                    maxWidth: "280px",
                    lineHeight: 1.45,
                    margin: "0 0 16px",
                  }}
                >
                  {lang === "ar"
                    ? "لا توجد أي حجوزات صيانة مفتوحة أو قيد التنفيذ حالياً لهذا الحساب أو المركبة."
                    : "There are currently no active workshop bookings recorded for this mobile number or vehicle."}
                </p>

                <div style={{ width: "100%", maxWidth: "300px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setServiceViewMode("booking")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      width: "100%",
                      height: "48px",
                      borderRadius: "12px",
                      background: "#111418",
                      color: "#ffffff",
                      fontWeight: 600,
                      fontSize: "13.5px",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    <FaCalendarAlt />
                    <span>{lang === "ar" ? "حجز موعد صيانة جديد" : "Book a New Service"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceViewMode("options")}
                    style={{
                      marginTop: "2px",
                      border: 0,
                      background: "none",
                      color: "#111418",
                      textDecoration: "underline",
                      minHeight: "40px",
                      cursor: "pointer",
                      fontSize: "13.5px",
                      fontWeight: 500,
                      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                      width: "100%",
                      textAlign: "center",
                    }}
                  >
                    {lang === "ar" ? "العودة لقائمة الصيانة" : "Back to Service Menu"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {openBookings.map((b, idx) => {
                  const bookingId = b.bookingId || b.wipNumber || b.repairOrderId || b.appointmentId || String(idx + 1);
                  const branchName =
                    b.branch?.name ||
                    (b.branch?.code ? `Branch ${b.branch.code}` : typeof b.branch === "string" ? b.branch : "AGMC Service Centre");
                  const rawAdvObj = typeof b.advisor === "object" && b.advisor !== null ? b.advisor : {};
                  const rawSaObj = typeof b.serviceAdvisor === "object" && b.serviceAdvisor !== null ? b.serviceAdvisor : {};
                  const advisorNameCandidate =
                    rawAdvObj.name ||
                    rawAdvObj.fullName ||
                    rawSaObj.name ||
                    rawSaObj.fullName ||
                    b.advisorName ||
                    b.serviceAdvisorName ||
                    b.bookedBy ||
                    "";
                  const advisorCode =
                    rawAdvObj.code ||
                    rawAdvObj.id ||
                    rawSaObj.code ||
                    rawSaObj.id ||
                    b.advisorCode ||
                    b.advisorId ||
                    b.serviceAdvisorCode ||
                    "";
                  const hasAdvisor = Boolean(advisorNameCandidate || advisorCode || b.bookedBy);
                  const advisorName =
                    advisorNameCandidate && advisorNameCandidate !== advisorCode
                      ? advisorNameCandidate
                      : advisorCode
                      ? `Advisor #${advisorCode}`
                      : b.bookedBy
                      ? b.bookedBy
                      : "-";
                  const advisorMobile =
                    rawAdvObj.mobile ||
                    rawSaObj.mobile ||
                    rawAdvObj.phone ||
                    rawSaObj.phone ||
                    b.advisorMobile ||
                    b.serviceAdvisorMobile ||
                    b.advisorPhone ||
                    null;
                  const advisorEmail =
                    rawAdvObj.email ||
                    rawSaObj.email ||
                    b.advisorEmail ||
                    b.serviceAdvisorEmail ||
                    null;
                  const formattedDate = formatBookingDate(b.date || b.createdDate || b.appointmentDate || b.serviceDate);
                  const formattedTime = formatBookingTime(b.time || b.appointmentTime || b.timeSlot);
                  const vehicleDesc =
                    b.vehicle ||
                    b.vehicleDescription ||
                    (b.model ? `${b.brand || brandName} ${b.model}` : "") ||
                    `${brandName} Vehicle`;
                  const vin = b.vin || "";
                  const openStatusText =
                    b.open !== false ? (lang === "ar" ? "نشط / مفتوح" : "Open / Active") : lang === "ar" ? "مكتمل" : "Closed";
                  const bookingStatus = b.bookingStatus || b.status || (lang === "ar" ? "تم الحجز" : "Booked");

                  const isCollapsed = Boolean(collapsedBookings[bookingId]);

                  return (
                    <div
                      key={bookingId}
                      className="p-3.5 bg-white border border-gray-200 rounded-2xl space-y-2.5 shadow-2xs transition-all"
                      style={{
                        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                      }}
                    >
                      {/* Header: Full Workshop Booking Details - #{bookingId} with Collapse Toggle */}
                      <div
                        className="flex items-center justify-between gap-2 cursor-pointer select-none"
                        onClick={() => toggleBookingCollapse(bookingId)}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-blue-700 text-xs bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            #{bookingId}
                          </span>
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-200">
                            {openStatusText}
                          </span>
                          <span className="bg-gray-100 text-gray-700 text-[10px] font-semibold px-2 py-0.5 rounded border border-gray-200">
                            {bookingStatus}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {b.jobNumber && b.jobNumber !== "0" && (
                            <span className="text-[10px] text-gray-400 font-mono">Job #{b.jobNumber}</span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookingCollapse(bookingId);
                            }}
                            className="p-1 text-gray-500 hover:text-black rounded-md hover:bg-gray-100 transition-colors flex items-center justify-center cursor-pointer"
                            aria-label={isCollapsed ? "Expand booking" : "Collapse booking"}
                          >
                            {isCollapsed ? (
                              <FaChevronDown className="text-xs text-gray-600" />
                            ) : (
                              <FaChevronUp className="text-xs text-gray-600" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Summary row when collapsed */}
                      {isCollapsed && (
                        <div
                          className="pt-1.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600 cursor-pointer"
                          onClick={() => toggleBookingCollapse(bookingId)}
                        >
                          <span className="font-semibold text-gray-900 truncate max-w-[200px]">{vehicleDesc}</span>
                          <span className="font-mono text-[11px] text-gray-500">{formattedDate}</span>
                        </div>
                      )}

                      {/* Details Card (Collapsible) */}
                      {!isCollapsed && (
                        <div className="p-3 bg-[#f6f6f6] rounded-xl space-y-2 text-xs border-t border-gray-100 mt-1 animate-in fade-in duration-150">
                        {/* Service Date & Time */}
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1.5">
                            <FaCalendarAlt className="text-gray-400 text-[11px]" />
                            {lang === "ar" ? "موعد الصيانة" : "Service Date & Time"}
                          </span>
                          <span className="font-bold text-gray-900 font-mono text-right">
                            {formattedDate} {formattedTime ? `(${formattedTime})` : ""}
                          </span>
                        </div>

                        {/* Vehicle Description */}
                        <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1.5">
                            <FaCar className="text-gray-400 text-[11px]" />
                            {lang === "ar" ? "المركبة" : "Vehicle"}
                          </span>
                          <span className="font-bold text-gray-900 text-right">
                            {vehicleDesc}
                          </span>
                        </div>

                        {/* VIN / Plate */}
                        {(vin || b.plateNumber || (plateNo && plateNo !== "26578-20-AD")) && (
                          <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                            <span className="text-gray-500 font-medium">
                              {vin ? "VIN" : lang === "ar" ? "رقم اللوحة" : "Plate"}
                            </span>
                            <span className="font-mono text-gray-700 text-right font-semibold select-all">
                              {vin || b.plateNumber || plateNo}
                            </span>
                          </div>
                        )}

                        {/* Branch */}
                        <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1.5">
                            <FaMapMarkerAlt className="text-gray-400 text-[11px]" />
                            {lang === "ar" ? "الفرع" : "Branch"}
                          </span>
                          <span className="font-semibold text-gray-800 text-right">
                            {branchName}
                          </span>
                        </div>

                        {/* Service Advisor Details */}
                        <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                          <span className="text-gray-500 font-medium flex items-center gap-1.5">
                            <FaUserTie className="text-gray-400 text-[11px]" />
                            {lang === "ar" ? "مستشار الصيانة" : "Service Advisor"}
                          </span>
                          <span className={`text-right ${hasAdvisor ? "font-bold text-blue-900" : "font-medium text-gray-500 italic"}`}>
                            {advisorName}
                          </span>
                        </div>

                        {/* Advisor Mobile / Phone (if returned by API) */}
                        {advisorMobile && (
                          <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                            <span className="text-gray-500 font-medium flex items-center gap-1.5">
                              <FaPhoneAlt className="text-gray-400 text-[10px]" />
                              {lang === "ar" ? "هاتف المستشار" : "Advisor Mobile"}
                            </span>
                            <a
                              href={`tel:${advisorMobile}`}
                              className="font-mono font-semibold text-blue-700 hover:underline text-right"
                            >
                              {advisorMobile}
                            </a>
                          </div>
                        )}

                        {/* Advisor Email (if returned by API) */}
                        {advisorEmail && (
                          <div className="flex justify-between items-center py-0.5 border-t border-gray-200/60 pt-1.5">
                            <span className="text-gray-500 font-medium flex items-center gap-1.5">
                              <FaEnvelope className="text-gray-400 text-[10px]" />
                              {lang === "ar" ? "بريد المستشار" : "Advisor Email"}
                            </span>
                            <a
                              href={`mailto:${advisorEmail}`}
                              className="font-medium text-blue-700 hover:underline text-right truncate max-w-[200px]"
                            >
                              {advisorEmail}
                            </a>
                          </div>
                        )}
                      </div>
                      )}
                    </div>
                  );
                })}

                {/* Back to Service Menu Link */}
                <button
                  type="button"
                  onClick={() => setServiceViewMode("options")}
                  style={{
                    marginTop: "8px",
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
                    textAlign: "center",
                  }}
                >
                  {lang === "ar" ? "العودة لقائمة الصيانة" : "Back to Service Menu"}
                </button>
              </div>
            )}
          </div>
        )}

        {serviceViewMode === "quotes" && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaFileInvoice className="text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-950">
                  {lang === "ar" ? "عروض الأسعار والعقود والتجديد" : "Quotes, Contracts & Renewals"}
                </h3>
                <p className="text-xs text-gray-500">
                  {isBMW ? "BMW Service Inclusive & Warranty" : "Geely Care Packages"}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, I would like to request a quote for package renewal / warranty extension for Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "طلب عرض أسعار عبر واتساب" : "Request Quote via WhatsApp"}</span>
            </a>
          </div>
        )}

        {serviceViewMode === "pickup" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {pickupSuccess ? (
              <div
                className="p-6 bg-white border border-gray-200 rounded-2xl text-center flex flex-col items-center shadow-2xs"
                style={{
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                }}
              >
                {/* Soft Green Circle with Checkmark Badge */}
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "#e3f5ec",
                    display: "grid",
                    placeItems: "center",
                    marginBottom: "10px",
                    color: "#0f7a55",
                  }}
                >
                  <FaCheckCircle style={{ fontSize: "28px" }} />
                </div>

                <h3
                  style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    lineHeight: 1.25,
                    margin: "0 0 6px",
                    color: "#111418",
                  }}
                >
                  {lang === "ar" ? "تم تأكيد حجز السائق بنجاح!" : "Chauffeur Ride Dispatched!"}
                </h3>

                <p
                  style={{
                    color: "#4b5560",
                    fontSize: "13px",
                    maxWidth: "290px",
                    lineHeight: 1.45,
                    margin: "0 0 14px",
                  }}
                >
                  {lang === "ar"
                    ? "تم إرسال طلب السائق عبر Zofeur لنقل مركبتك. سيتواصل السائق معك عند التحرك."
                    : "Your chauffeur request has been dispatched via Zofeur. A driver will be in touch shortly."}
                </p>

                {/* Ride Details Card */}
                <div
                  style={{
                    width: "100%",
                    background: "#f9fafb",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    border: "1px solid #e5e7eb",
                    textAlign: "left",
                    fontSize: "12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                    <span className="text-gray-500 font-medium">{lang === "ar" ? "رقم الحجز" : "Booking Reference"}</span>
                    <span className="font-mono font-bold text-gray-950">#ZOFEUR-{pickupSuccess.bookingId}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">{lang === "ar" ? "المركبة" : "Vehicle"}</span>
                    <span className="font-semibold text-gray-900">{isBMW ? "BMW 7-Series" : "Geely COOLRAY"}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">{lang === "ar" ? "اللوحة" : "Plate"}</span>
                    <span className="font-mono font-bold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                      Dubai {pickupSuccess.plate}
                    </span>
                  </div>
                  <div className="flex justify-between items-start gap-2 pt-1 border-t border-gray-200/80">
                    <span className="text-gray-500 font-medium shrink-0">{lang === "ar" ? "موقع الاستلام" : "Pick-up"}</span>
                    <span className="text-right text-gray-900 font-medium text-[11px] truncate">{pickupSuccess.pickupAddress}</span>
                  </div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-gray-500 font-medium shrink-0">{lang === "ar" ? "وجهة التسليم" : "Drop-off"}</span>
                    <span className="text-right text-gray-900 font-medium text-[11px] truncate">{pickupSuccess.dropoffAddress}</span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-gray-200/80">
                    <span className="text-gray-500 font-medium">{lang === "ar" ? "حالة السائق" : "Dispatch Status"}</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {lang === "ar" ? "قيد التعيين (مباشر)" : "Active / Live"}
                    </span>
                  </div>
                </div>

                {/* WhatsApp & Menu Buttons */}
                <div style={{ width: "100%", marginTop: "14px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                      `Hello AGMC, I have booked a Chauffeur Pick-up & Drop-off service. Reference # ZOFEUR-${pickupSuccess.bookingId}. Plate: ${pickupSuccess.plate}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-12 bg-[#128c4b] hover:bg-[#0f7a55] text-white font-bold text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer select-none"
                  >
                    <FaWhatsapp className="text-lg" />
                    <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setPickupSuccess(null);
                      setServiceViewMode("options");
                    }}
                    className="w-full h-10 bg-transparent text-gray-800 text-xs font-semibold underline cursor-pointer hover:text-black"
                  >
                    {lang === "ar" ? "العودة لقائمة الصيانة" : "Back to Service Menu"}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleZofeurBooking} className="space-y-3.5 text-xs">
                {pickupError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                    {pickupError}
                  </div>
                )}

                {/* Grid 1: Chassis Number (VIN) & Plate Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Chassis Number (VIN) */}
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                      {lang === "ar" ? "رقم الشاسيه (VIN)" : "Chassis Number (VIN)"} <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                      <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                        <FaCar />
                      </div>
                      <input
                        type="text"
                        value={pickupChassis || activeVin}
                        onChange={(e) => setPickupChassis(e.target.value)}
                        disabled={pickupSubmitting}
                        className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs uppercase"
                      />
                    </div>
                  </div>

                  {/* Plate Number */}
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                      {lang === "ar" ? "رقم اللوحة" : "Plate Number"} <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                      <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                        <FaHashtag />
                      </div>
                      <input
                        type="text"
                        value={pickupPlate || plateNo}
                        onChange={(e) => setPickupPlate(e.target.value)}
                        disabled={pickupSubmitting}
                        className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs uppercase"
                      />
                    </div>
                  </div>
                </div>

                {/* --- PICKUP GROUP --- */}
                <div className="space-y-2.5">
                  {/* Pickup Address */}
                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                        {lang === "ar" ? "عنوان الاستلام" : "Pickup Address"} <span className="text-rose-500 font-bold">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={locatingUser}
                        className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {locatingUser ? (
                          <>
                            <FaSpinner className="animate-spin text-[9px]" />
                            <span>{lang === "ar" ? "جاري التحديد..." : "Detecting..."}</span>
                          </>
                        ) : (
                          <>
                            <FaCrosshairs className="text-[9px] text-emerald-600" />
                            <span>{lang === "ar" ? "استخدام موقعي الحالي" : "Use Current Location"}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                      <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                        <FaMapMarkerAlt />
                      </div>
                      <input
                        type="text"
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        disabled={pickupSubmitting}
                        className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                      />
                    </div>
                  </div>

                  {/* Pickup Latitude & Longitude (2 columns) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Pickup Latitude */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                        {lang === "ar" ? "خط عرض الاستلام" : "Pickup Latitude"} <span className="text-rose-500 font-bold">*</span>
                      </label>
                      <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                        <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                          <FaMapMarkerAlt />
                        </div>
                        <input
                          type="text"
                          value={pickupLat}
                          onChange={(e) => setPickupLat(e.target.value)}
                          disabled={pickupSubmitting}
                          className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                        />
                      </div>
                    </div>

                    {/* Pickup Longitude */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                        {lang === "ar" ? "خط طول الاستلام" : "Pickup Longitude"} <span className="text-rose-500 font-bold">*</span>
                      </label>
                      <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                        <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                          <FaMapMarkerAlt />
                        </div>
                        <input
                          type="text"
                          value={pickupLong}
                          onChange={(e) => setPickupLong(e.target.value)}
                          disabled={pickupSubmitting}
                          className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* --- DROPOFF GROUP (DOWN BELOW & OPTIONAL) --- */}
                <div className="space-y-2.5 pt-1.5 border-t border-gray-100">
                  {/* Dropoff Address (OPTIONAL) */}
                  <div>
                    <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                      {lang === "ar" ? "عنوان التسليم" : "Dropoff Address"} <span className="text-gray-400 font-normal text-[10px]">{lang === "ar" ? "(اختياري)" : "(Optional)"}</span>
                    </label>
                    <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                      <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                        <FaBuilding />
                      </div>
                      <input
                        type="text"
                        value={pickupDropoffAddress}
                        onChange={(e) => setPickupDropoffAddress(e.target.value)}
                        disabled={pickupSubmitting}
                        className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                      />
                    </div>
                  </div>

                  {/* Dropoff Latitude & Longitude (2 columns, OPTIONAL) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Dropoff Latitude (OPTIONAL) */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                        {lang === "ar" ? "خط عرض التسليم" : "Dropoff Latitude"} <span className="text-gray-400 font-normal text-[10px]">{lang === "ar" ? "(اختياري)" : "(Optional)"}</span>
                      </label>
                      <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                        <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                          <FaMapMarkerAlt />
                        </div>
                        <input
                          type="text"
                          value={dropoffLat}
                          onChange={(e) => setDropoffLat(e.target.value)}
                          disabled={pickupSubmitting}
                          className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                        />
                      </div>
                    </div>

                    {/* Dropoff Longitude (OPTIONAL) */}
                    <div>
                      <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                        {lang === "ar" ? "خط طول التسليم" : "Dropoff Longitude"} <span className="text-gray-400 font-normal text-[10px]">{lang === "ar" ? "(اختياري)" : "(Optional)"}</span>
                      </label>
                      <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                        <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                          <FaMapMarkerAlt />
                        </div>
                        <input
                          type="text"
                          value={dropoffLong}
                          onChange={(e) => setDropoffLong(e.target.value)}
                          disabled={pickupSubmitting}
                          className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={pickupSubmitting || !pickupAddress.trim()}
                    className={`w-full h-11 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 ${
                      pickupSubmitting || !pickupAddress.trim()
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed opacity-60"
                        : "bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-[0.99]"
                    }`}
                  >
                    {pickupSubmitting ? (
                      <>
                        <FaSpinner className="animate-spin text-sm" />
                        <span>{lang === "ar" ? "جاري حجز السائق..." : "Dispatching Chauffeur..."}</span>
                      </>
                    ) : (
                      <>
                        <FaExchangeAlt className="text-xs" />
                        <span>{lang === "ar" ? "تأكيد حجز خدمة السائق" : "Confirm Pick-up & Drop-off Booking"}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {serviceViewMode === "bodyshop" && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaPaintBrush className="text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-950">
                  {lang === "ar" ? "ورشة السمكرة والتصليح الذكي" : "Body Shop & SMART Repair"}
                </h3>
                <p className="text-xs text-gray-500">
                  {lang === "ar" ? "تقديرات وتصليحات معتمدة" : "Estimates & Certified Repairs"}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, I would like an estimate for Body Shop / SMART repair for Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "طلب تقدير تصليح عبر واتساب" : "Request Estimate via WhatsApp"}</span>
            </a>
          </div>
        )}

        {serviceViewMode === "ownership" && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaKey className="text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-950">
                  {lang === "ar" ? "نقل الملكية وتحديث السجلات" : "Change of Ownership"}
                </h3>
                <p className="text-xs text-gray-500">
                  {lang === "ar" ? "نقل سجلات وضمان المركبة" : "Transfer your vehicle's records"}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, I would like to update vehicle ownership records for Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "تقديم طلب نقل الملكية عبر واتساب" : "Submit Ownership Transfer on WhatsApp"}</span>
            </a>
          </div>
        )}

        {serviceViewMode === "other" && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaQuestionCircle className="text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-950">
                  {lang === "ar" ? "استفسار صيانة آخر" : "General Service Question"}
                </h3>
                <p className="text-xs text-gray-500">
                  {lang === "ar" ? "فريق خدمة العملاء جاهز لمساعدتك" : "Our customer care team is here to help"}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, I have a service question regarding my ${brandName}. Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "التواصل عبر واتساب" : "Chat on WhatsApp"}</span>
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header: Title on Left, Back Button on Right (consistent across every section) */}
      <div className="flex items-start justify-between gap-3 pt-0.5">
        <div className="min-w-0 flex-1">
          <h1
            className="text-black tracking-tight"
            style={{ fontSize: "26px", fontWeight: "700", lineHeight: "1.25", margin: 0 }}
          >
            {lang === "ar" ? "احجز موعد صيانتك" : "Book your service"}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setServiceViewMode("options")}
          className="pill-btn inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-gray-800 shadow-2xs transition-all cursor-pointer pointer-events-auto select-none shrink-0"
        >
          {lang === "ar" ? (
            <>
              <span className="pointer-events-none">رجوع</span>
              <FaArrowRight className="text-[11px] text-gray-600 pointer-events-none" />
            </>
          ) : (
            <>
              <FaArrowLeft className="text-[11px] text-gray-600 pointer-events-none" />
              <span className="pointer-events-none">Back</span>
            </>
          )}
        </button>
      </div>

      {/* ERROR ALERT BANNER */}
      {bookingError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-xs shadow-xs animate-in fade-in">
          <FaTimes className="text-rose-500 text-sm mt-0.5 shrink-0" />
          <div className="flex-1 font-medium">{bookingError}</div>
          <button
            type="button"
            onClick={() => setBookingError(null)}
            className="text-rose-400 hover:text-rose-600 cursor-pointer"
          >
            <FaTimes />
          </button>
        </div>
      )}

      <form onSubmit={handleBookingSubmit} className="space-y-4">
        {/* SECTION 1: CUSTOMER GREETING & VEHICLE CARD */}
        <div className="bg-gray-100/75 rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-gray-200/80 space-y-3">
          <div>
            <h2
              style={{
                fontSize: "18px",
                fontWeight: "600",
                color: "#111827",
                lineHeight: "1.35",
              }}
            >
              {resolvedCustomerFirstName
                ? lang === "ar"
                  ? `عزيزي ${resolvedCustomerFirstName}،`
                  : `Dear ${resolvedCustomerFirstName},`
                : resolvedCustomerSearching
                ? lang === "ar"
                  ? "جاري جلب البيانات..."
                  : "Fetching details..."
                : lang === "ar"
                ? "عزيزي العميل،"
                : "Dear customer,"}
            </h2>
            <p
              className="mt-1"
              style={{
                fontSize: "15px",
                color: "var(--ink-secondary)",
                fontWeight: "400",
                lineHeight: "1.45",
              }}
            >
              {lang === "ar"
                ? "لقد قمنا بتعبئة البيانات المسجلة لديك بناءً على رقم هاتفك."
                : "We've filled in what we know based on your phone number."}
            </p>
          </div>

          {/* READ-ONLY VEHICLE CARD */}
          <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/90 p-3.5 sm:p-4 flex items-start sm:items-center gap-3.5 shadow-2xs">
            {/* Clean Car Icon Box */}
            <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-700 text-xl shrink-0">
              <FaCarSide />
            </div>

            {/* Vehicle Details */}
            <div className="flex-1 min-w-0">
              <h3
                style={{ fontSize: "18px", fontWeight: "700" }}
                className="text-black truncate tracking-tight"
              >
                {resolvedVehicleDisplayName ||
                  (resolvedCustomerSearching || resolvedVehicleSearching
                    ? lang === "ar"
                      ? "جاري البحث عن المركبة..."
                      : "Searching vehicle..."
                    : resolvedCustomerVehicles.length > 0
                    ? `${brandName} COOLRAY`
                    : `${brandName} Vehicle`)}
              </h3>

              <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                <span
                  className="px-2.5 py-0.5 border border-black rounded-lg font-mono text-black tracking-wider bg-white"
                  style={{ fontSize: "14px", fontWeight: "700" }}
                >
                  Dubai {plateNo || customerPlate || "—"}
                </span>
                {resolvedMileage && Number(resolvedMileage) > 0 ? (
                  <span
                    style={{
                      fontSize: "14.5px",
                      color: "var(--ink-secondary)",
                      fontWeight: "500",
                    }}
                  >
                    {Number(resolvedMileage).toLocaleString()} km
                  </span>
                ) : null}
              </div>

              {/* Service Package / Warranty badge: only displayed if present in API */}
              {resolvedServicePackageInfo && (
                <div
                  className="mt-2.5 inline-flex items-center px-3 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/60"
                  style={{ fontSize: "13px", fontWeight: "600" }}
                >
                  {resolvedServicePackageInfo}
                </div>
              )}
            </div>
          </div>

          {/* Multi-Vehicle Picker if customer has more than 1 vehicle */}
          {resolvedCustomerVehicles.length > 1 && (
            <div className="pt-1">
              <select
                value={plateNo}
                onChange={async (e) => {
                  const selectedPlateVal = e.target.value;
                  setPlateNo(selectedPlateVal);
                  if (onSelectVehiclePlate) {
                    onSelectVehiclePlate(selectedPlateVal);
                    return;
                  }
                  const matchV = resolvedCustomerVehicles.find(
                    (v) =>
                      (v.vehicle?.licensePlate || v.licensePlate) ===
                      selectedPlateVal
                  );
                  if (matchV) {
                    const vObj = matchV.vehicle || matchV;
                    if (vObj.vehicleId) setLocalVehicleId(vObj.vehicleId);
                  }
                  try {
                    const specRes = await getServiceVehicleDetails(selectedPlateVal);
                    const v = specRes?.data?.data || specRes?.data?.result;
                    if (specRes?.ok && v) {
                      setVehicleDetails(v);
                      if (v.sabVehicleId || v.vehicleId) {
                        setLocalVehicleId(v.sabVehicleId || v.vehicleId);
                      }
                      const m = v.mileage || v.odometer || v.mileageKm || v.odometerKm;
                      if (m) setLocalMileage(String(m));
                    }
                  } catch {}
                }}
                className="w-full h-9 px-3 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer"
              >
                {resolvedCustomerVehicles.map((item, idx) => {
                  const v = item.vehicle || item;
                  const p = v.licensePlate || `Vehicle ${idx + 1}`;
                  const m = v.model || v.vehicleModal || "";
                  return (
                    <option key={idx} value={p}>
                      {p} {m ? `- ${m}` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>

        {/* BRANCH SELECTION (Stacked Full-Width Cards with Radio Circle) */}
        <div className="space-y-2 pt-1">
          <label
            className="flex items-center text-black"
            style={{ fontSize: "16px", fontWeight: "700" }}
          >
            <span>{lang === "ar" ? "الفرع" : "Branch"}</span>
            <span className="text-red-500 font-bold ml-1">*</span>
          </label>

          <div className="space-y-2.5">
            {branches.map((branch) => {
              const isSelected = Number(dealershipId) === Number(branch.id);
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => handleSelectBranch(branch.id)}
                  className={`w-full p-4 rounded-2xl border text-left rtl:text-right transition-all cursor-pointer flex items-center justify-between active:scale-[0.99] ${
                    isSelected
                      ? "bg-gray-100 border-2 border-black shadow-xs"
                      : "bg-white border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="space-y-0.5">
                    <h4
                      className="text-black"
                      style={{ fontSize: "17px", fontWeight: "700" }}
                    >
                      {branch.name}
                    </h4>
                    <p
                      style={{
                        fontSize: "14px",
                        color: "var(--ink-secondary)",
                        fontWeight: "400",
                      }}
                    >
                      {branch.sub}
                    </p>
                  </div>
                  <div className="shrink-0 ltr:ml-3 rtl:mr-3">
                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full border-2 border-black flex items-center justify-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-black" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: APPOINTMENT DATE SELECTION (Quick Dates / Calendar View Card) */}
        <div
          ref={dateRef}
          className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3
              className="flex items-center gap-2 text-black"
              style={{ fontSize: "16px", fontWeight: "700" }}
            >
              <FaCalendarAlt className="text-gray-400 text-sm" />
              <span>
                {lang === "ar" ? "تاريخ الموعد" : "Appointment Date"}
                <span className="text-red-500 font-bold ml-1">*</span>
              </span>
            </h3>

            {loadingDates && (
              <span className="text-xs text-gray-400 font-semibold flex items-center gap-1">
                <FaSpinner className="animate-spin text-xs" />{" "}
                {lang === "ar" ? "جاري التحميل..." : "Loading..."}
              </span>
            )}
          </div>

          {/* View Toggle: Quick Dates vs Calendar View */}
          <div className="flex items-center justify-between bg-gray-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setCalendarViewMode("quick")}
              style={{ fontSize: "14px", fontWeight: "600" }}
              className={`pill-btn flex-1 py-2 px-2.5 rounded-lg transition-all cursor-pointer ${
                calendarViewMode === "quick"
                  ? "bg-white text-black shadow-xs font-bold"
                  : "text-gray-500 hover:text-black font-semibold"
              }`}
            >
              {lang === "ar" ? "مواعيد سريعة" : "Quick Dates"}
            </button>
            <button
              type="button"
              onClick={() => setCalendarViewMode("full")}
              style={{ fontSize: "14px", fontWeight: "600" }}
              className={`pill-btn flex-1 py-2 px-2.5 rounded-lg transition-all cursor-pointer ${
                calendarViewMode === "full"
                  ? "bg-white text-black shadow-xs font-bold"
                  : "text-gray-500 hover:text-black font-semibold"
              }`}
            >
              {lang === "ar" ? "عرض التقويم" : "Calendar View"}
            </button>
          </div>

          {/* QUICK DATES STRIP */}
          {calendarViewMode === "quick" && (
            <div className="space-y-2">
              {loadingDates && availableDates.length === 0 ? (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div
                      key={idx}
                      className="min-w-[62px] sm:min-w-[68px] h-[78px] rounded-2xl bg-gray-100 animate-pulse border border-gray-200 shrink-0"
                    />
                  ))}
                </div>
              ) : availableDates.length === 0 ? (
                <div className="text-center py-4 text-xs font-medium text-gray-400">
                  {lang === "ar" ? "لا توجد مواعيد متاحة" : "No dates returned from system."}
                </div>
              ) : (
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
                  {availableDates.map((dateStr) => {
                    const [y, m, d] = dateStr.split("-").map(Number);
                    const dateObj = new Date(y, m - 1, d);
                    const dayName = shortDayNames[dateObj.getDay()] || "Mon";
                    const isSelected = selectedDate === dateStr;

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => handleSelectDate(dateStr)}
                        className={`date-card-btn min-w-[64px] sm:min-w-[70px] py-3.5 px-2 rounded-2xl flex flex-col items-center justify-between text-center transition-all cursor-pointer shrink-0 active:scale-95 ${
                          isSelected
                            ? "bg-black text-white border-2 border-black shadow-xs"
                            : "bg-white border border-gray-200 hover:border-gray-400 text-black shadow-2xs"
                        }`}
                      >
                        <span
                          style={{ fontSize: "13px", fontWeight: "600" }}
                          className={isSelected ? "text-gray-300" : "text-gray-400"}
                        >
                          {dayName}
                        </span>
                        <span
                          style={{ fontSize: "24px", fontWeight: "700" }}
                          className="my-0.5 leading-tight"
                        >
                          {d}
                        </span>
                        <span
                          style={{ fontSize: "12px", fontWeight: "700" }}
                          className={isSelected ? "text-emerald-400" : "text-emerald-600"}
                        >
                          {lang === "ar" ? "متاح" : "Available"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* FULL INTERACTIVE TOUCH CALENDAR */}
          {calendarViewMode === "full" && (
            <InteractiveTouchCalendar
              availableDates={availableDates}
              selectedDate={selectedDate}
              onSelectDate={(dt) => handleSelectDate(dt)}
              lang={lang}
            />
          )}

          {/* Selected Date Indicator */}
          {selectedDate && (
            <div className="text-[11px] font-bold text-gray-500 text-center pt-0.5">
              {lang === "ar" ? "التاريخ المختار:" : "Selected Date:"}{" "}
              <span className="text-black font-extrabold bg-gray-100 px-2.5 py-0.5 rounded-md">
                {selectedDate}
              </span>
            </div>
          )}
        </div>

        {/* SECTION 3: DROP-OFF TIME SELECTOR */}
        <div
          ref={timeRef}
          className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 shadow-xs space-y-3.5"
        >
          {/* Header with grey clock badge & Drop-off Time * */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gray-100 text-gray-800 flex items-center justify-center shrink-0">
                <FaClock className="text-sm" />
              </div>
              <h3
                className="flex items-center gap-1 text-slate-900"
                style={{ fontSize: "16px", fontWeight: "700" }}
              >
                <span>{lang === "ar" ? "وقت التسليم" : "Drop-off Time"}</span>
                <span className="text-red-500 font-bold ml-0.5">*</span>
              </h3>
            </div>

            {loadingSlots && (
              <span className="text-xs text-gray-400 font-semibold flex items-center gap-1">
                <FaSpinner className="animate-spin text-xs" />{" "}
                {lang === "ar" ? "جاري التحميل..." : "Loading slots..."}
              </span>
            )}
          </div>

          {/* MORNING / AFTERNOON / EVENING TABS CONTAINER */}
          <div className="bg-gray-100 border border-gray-200 p-1.5 rounded-2xl flex items-center gap-1.5">
            {[
              {
                key: "Morning",
                label: lang === "ar" ? "الصباح" : "Morning",
                icon: FaSun,
                count: categorizedSlots.Morning.length,
              },
              {
                key: "Afternoon",
                label: lang === "ar" ? "بعد الظهر" : "Afternoon",
                icon: FaCloudSun,
                count: categorizedSlots.Afternoon.length,
              },
              {
                key: "Evening",
                label: lang === "ar" ? "المساء" : "Evening",
                icon: FaMoon,
                count: categorizedSlots.Evening.length,
              },
            ].map((tab) => {
              const isActive = timePeriod === tab.key;
              const IconComp = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTimePeriod(tab.key)}
                  className={`flex-1 py-2 sm:py-2.5 px-2 rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 active:scale-97 ${
                    isActive
                      ? "bg-white border-2 border-black shadow-xs text-black"
                      : "bg-transparent border border-transparent text-slate-500 hover:text-slate-800 hover:bg-white/50"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <IconComp
                      className={`text-xs ${
                        isActive ? "text-black" : "text-slate-400"
                      }`}
                    />
                    <span
                      style={{
                        fontSize: "15px",
                        fontWeight: isActive ? "700" : "600",
                      }}
                    >
                      {tab.label}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: isActive ? "700" : "500",
                    }}
                    className={isActive ? "text-black" : "text-slate-400"}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* SLOTS INSIDE SELECTED TAB */}
          {loadingSlots ? (
            <div className="py-8 text-center text-xs text-gray-400 font-semibold flex items-center justify-center gap-2">
              <FaSpinner className="animate-spin text-sm text-black" />
              <span>
                {lang === "ar"
                  ? "جاري تحميل الأوقات المتاحة..."
                  : "Loading available slots..."}
              </span>
            </div>
          ) : currentPeriodSlots.length === 0 ? (
            <div className="py-6 text-center text-sm font-medium text-gray-500 bg-gray-50 rounded-xl p-4 border border-gray-200">
              {lang === "ar"
                ? `لا توجد مواعيد متاحة في فترة ${
                    timePeriod === "Morning"
                      ? "الصباح"
                      : timePeriod === "Afternoon"
                      ? "بعد الظهر"
                      : "المساء"
                  } لهذا اليوم. يرجى اختيار تبويب آخر أو تاريخ آخر أعلاه.`
                : `No ${timePeriod.toLowerCase()} slots available for this date. Please pick another tab or date above.`}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 pt-1">
              {currentPeriodSlots.map((slot, sIdx) => {
                const slotRaw =
                  typeof slot === "string" ? slot : slot?.timeSlot || slot?.slot || "";
                const isSelected = selectedSlot === slotRaw;
                const displayTime = formatSlotDisplay(slotRaw);

                return (
                  <button
                    key={`${timePeriod}-${sIdx}`}
                    type="button"
                    onClick={() => handleSelectTimeSlot(slotRaw)}
                    style={{ fontSize: "14.5px", fontWeight: "700" }}
                    className={`slot-btn py-3 px-1.5 rounded-xl text-center whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
                      isSelected
                        ? "bg-black text-white border-2 border-black shadow-xs ring-2 ring-black/10"
                        : "bg-white border border-gray-200 hover:border-gray-400 text-black shadow-2xs"
                    }`}
                  >
                    {displayTime}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* TECHNICIAN NOTES */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowNotes((prev) => !prev)}
            style={{ fontSize: "15px", fontWeight: "600" }}
            className="text-black hover:text-gray-700 underline flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>
              {showNotes
                ? lang === "ar"
                  ? "- إخفاء تفاصيل الفني"
                  : "- Hide details for the technician"
                : lang === "ar"
                ? "+ إضافة تفاصيل للفني"
                : "+ Add details for the technician"}
            </span>
          </button>

          {showNotes && (
            <div className="mt-2.5 animate-in fade-in duration-200">
              <textarea
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder={
                  lang === "ar"
                    ? "أضف أي طلبات أو ملاحظات خاصة لفني الصيانة..."
                    : "Add any specific requests or observations for the technician..."
                }
                style={{ fontSize: "14.5px" }}
                className="w-full p-3.5 bg-gray-50 border border-gray-200 focus:border-black focus:bg-white rounded-xl font-medium text-black focus:outline-none resize-none transition-all placeholder:text-gray-400"
              />
            </div>
          )}
        </div>

        {/* CONFIRM BOOKING BUTTON (Solid Black) */}
        <div ref={confirmButtonRef} className="pt-2">
          <button
            type="submit"
            disabled={submitting || !selectedDate || !selectedSlot}
            style={{ fontSize: "17px", fontWeight: "700" }}
            className="w-full py-4 px-6 bg-black hover:bg-gray-800 active:scale-[0.98] text-white rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40"
          >
            {submitting ? (
              <>
                <FaSpinner className="animate-spin text-lg" />
                <span>
                  {lang === "ar" ? "جاري تأكيد الحجز..." : "Confirming booking..."}
                </span>
              </>
            ) : (
              <span>{lang === "ar" ? "تأكيد الحجز" : "Confirm booking"}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import MobileTabs from "./mobile-view/MobileTabs";
import MobileSalesTab from "./mobile-view/MobileSalesTab";
import MobileServiceTab from "./mobile-view/MobileServiceTab";
import MobileSurveyTab from "./mobile-view/MobileSurveyTab";
import MobileLocationsTab from "./mobile-view/MobileLocationsTab";
import {
  findServiceCustomer,
  getServiceCustomerVehicles,
  getServiceVehicleDetails,
  getAppointmentDates,
  getAppointmentTimes,
  getServiceAdvisors,
  createServiceBooking,
  generateZofeurToken,
  createZofeurVendorBooking,
} from "../utils/api";
import {
  FaUser,
  FaCalendarAlt,
  FaClock,
  FaMapMarkerAlt,
  FaSpinner,
  FaCheck,
  FaCheckCircle,
  FaTimes,
  FaWhatsapp,
  FaCarSide,
  FaShieldAlt,
  FaGlobe,
  FaChevronLeft,
  FaChevronRight,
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
  FaPaperPlane,
  FaArrowLeft,
  FaArrowRight,
  FaCar,
  FaHashtag,
  FaSyncAlt,
  FaBuilding,
  FaCrosshairs,
  FaCopy,
} from "react-icons/fa";

// Generate upcoming available calendar dates (14 working days)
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

// Standard appointment slots in 15-min intervals matching reference UI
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

/**
 * Translations Dictionary for English and Arabic
 */
const translations = {
  en: {
    langBtn: "العربية",
    title: "Book your service",
    brandTitle: "AGMC",
    greeting: (name) => (name ? `Dear ${name},` : "Dear customer,"),
    greetingSubtitle: "We've filled in what we know based on your phone number.",
    customerVehicle: "Customer & Vehicle",
    branch: "Branch",
    dealershipLocation: "Dealership Location",
    branch40Title: "Sheikh Zayed Road",
    branch40Sub: "Dealership ID #40 · Dubai",
    branch240Title: "Deira",
    branch240Sub: "Dealership ID #240 · Dubai",
    addTechnicianNotes: "+ Add details for the technician",
    hideTechnicianNotes: "- Hide details for the technician",
    technicianNotesPlaceholder: "Add any specific requests or observations for the technician...",
    phoneLabel: "Mobile Phone Number",
    phonePlaceholder: "e.g. 0543408597",
    fetchingDetails: "Fetching details...",
    plateLabel: "Vehicle Plate Number",
    platePlaceholder: "e.g. 26578-20-AD",
    searchingVehicle: "Searching vehicle...",
    selectVehicle: "Select Customer Vehicle",
    dealershipLocationLabel: "Dealership Location ID",
    verifiedBadge: "VERIFIED",
    serviceAvailable: "Service Inclusive until Mar 2028",
    chassisVin: "CHASSIS / VIN",
    dateLabel: "Appointment Date",
    datesAvailable: "Dates Available",
    selectedDatePrefix: "Selected Date:",
    quickDates: "Quick Dates",
    fullCalendar: "Calendar View",
    available: "Available",
    timeLabel: "Drop-off Time",
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    loadingSlots: "Loading available slots...",
    noSlots: "No available slots for this date. Please pick another date above.",
    noCategorySlots: (cat) => `No ${cat.toLowerCase()} slots available for this date. Please pick another tab or date above.`,
    additionalPreferences: "Additional Preferences (Optional)",
    serviceAdvisor: "Service Advisor",
    anyAdvisor: "Any Available Advisor (Auto-assign)",
    advisorPlaceholder: "e.g. 4031 (or leave blank)",
    customerNotes: "Customer Notes",
    notesPlaceholder: "Any specific requests or observations...",
    confirmBooking: "Confirm booking",
    confirmingBooking: "Confirming booking...",
    modalTitle: "Booking Confirmed!",
    modalDesc: "Your AGMC service booking has been successfully scheduled.",
    apptDetails: "Appointment Details",
    confirmed: "CONFIRMED",
    modalDate: "Date",
    modalTime: "Drop-off Time",
    modalPlate: "Vehicle Plate",
    modalDealership: "Dealership ID",
    modalCustomer: "Customer",
    returnToWhatsApp: "Return to WhatsApp",
    bookAnother: "Book Another Appointment",
    poweredBy: "Powered by CS Infocomm",
    monthNames: [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ],
    weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  ar: {
    langBtn: "English",
    title: "احجز موعد صيانتك",
    brandTitle: "AGMC",
    greeting: (name) => (name ? `عزيزي ${name}،` : "عزيزي العميل،"),
    greetingSubtitle: "لقد قمنا بتعبئة البيانات المسجلة لديك بناءً على رقم هاتفك.",
    customerVehicle: "بيانات العميل والمركبة",
    branch: "الفرع",
    dealershipLocation: "مركز الخدمة",
    branch40Title: "طريق الشيخ زايد",
    branch40Sub: "رقم الفرع #40 · دبي",
    branch240Title: "ديرة",
    branch240Sub: "رقم الفرع #240 · دبي",
    addTechnicianNotes: "+ إضافة تفاصيل للفني",
    hideTechnicianNotes: "- إخفاء تفاصيل الفني",
    technicianNotesPlaceholder: "أضف أي طلبات أو ملاحظات خاصة لفني الصيانة...",
    phoneLabel: "رقم الهاتف المتحرك",
    phonePlaceholder: "مثال: 0543408597",
    fetchingDetails: "جاري جلب البيانات...",
    plateLabel: "رقم لوحة المركبة",
    platePlaceholder: "مثال: 26578-20-AD",
    searchingVehicle: "جاري البحث عن المركبة...",
    selectVehicle: "اختر مركبة العميل",
    dealershipLocationLabel: "رقم الفرع",
    verifiedBadge: "معتمد",
    serviceAvailable: "باقة الخدمة متضمنة حتى مارس 2028",
    chassisVin: "رقم الهيكل / الشاسيه",
    dateLabel: "تاريخ الموعد",
    datesAvailable: "مواعيد متاحة",
    selectedDatePrefix: "التاريخ المختار:",
    quickDates: "مواعيد سريعة",
    fullCalendar: "عرض التقويم",
    available: "متاح",
    timeLabel: "وقت التسليم",
    morning: "الصباح",
    afternoon: "بعد الظهر",
    evening: "المساء",
    loadingSlots: "جاري تحميل الأوقات المتاحة...",
    noSlots: "لا توجد مواعيد متاحة في هذا التاريخ. يرجى اختيار تاريخ آخر أعلاه.",
    noCategorySlots: (cat) => `لا توجد مواعيد متاحة في فترة ${cat} لهذا اليوم. يرجى اختيار تبويب آخر أو تاريخ آخر أعلاه.`,
    additionalPreferences: "خيارات إضافية (اختياري)",
    serviceAdvisor: "مستشار الخدمة",
    anyAdvisor: "أي مستشار متاح (تعيين تلقائي)",
    advisorPlaceholder: "مثال: 4031 (أو اتركه فارغاً)",
    customerNotes: "ملاحظات العميل",
    notesPlaceholder: "أي طلبات أو ملاحظات خاصة بالصيانة...",
    confirmBooking: "تأكيد الحجز",
    confirmingBooking: "جاري تأكيد الحجز...",
    modalTitle: "تم تأكيد الحجز بنجاح!",
    modalDesc: "تم حجز موعد صيانة AGMC الخاص بك بنجاح.",
    apptDetails: "تفاصيل الموعد",
    confirmed: "مؤكد",
    modalDate: "التاريخ",
    modalTime: "وقت التسليم",
    modalPlate: "لوحة المركبة",
    modalDealership: "رقم الفرع",
    modalCustomer: "العميل",
    returnToWhatsApp: "العودة إلى واتساب",
    bookAnother: "حجز موعد آخر",
    poweredBy: "مشغل بواسطة CS Infocomm",
    monthNames: [
      "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
      "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
    ],
    weekdays: ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
    days: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  },
};

/**
 * Format slot time from API directly
 * e.g., "08:00-08:15" -> "08:00 - 08:15"
 */
function formatSlotDisplay(slotStr) {
  if (!slotStr) return "";
  const raw = typeof slotStr === "string" ? slotStr : slotStr.timeSlot || "";
  if (raw.includes("-")) {
    return raw.replace(/\s*-\s*/, " - ");
  }
  return raw;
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
  const t = translations[lang] || translations.en;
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

  const handlePrevMonth = () => {
    setCurrentYearMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };

  const handleNextMonth = () => {
    setCurrentYearMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  const calendarDays = useMemo(() => {
    const { year, month } = currentYearMonth;
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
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
          onClick={handlePrevMonth}
          className="pill-btn w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 active:scale-95 text-black rounded-xl transition-all border border-gray-200 cursor-pointer"
          title="Previous Month"
        >
          <FaChevronLeft className="text-xs" />
        </button>

        <div className="text-base font-bold text-black tracking-wide">
          {t.monthNames[currentYearMonth.month]} {currentYearMonth.year}
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className="pill-btn w-9 h-9 flex items-center justify-center bg-gray-50 hover:bg-gray-100 active:scale-95 text-black rounded-xl transition-all border border-gray-200 cursor-pointer"
          title="Next Month"
        >
          <FaChevronRight className="text-xs" />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {t.weekdays.map((w) => (
          <span key={w} className="text-xs font-semibold text-gray-500">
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

export default function MobileServiceBookingPage({ initialTab = "service" }) {
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab state (defaults to initialTab or ?tab=...)
  const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || initialTab || "service");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && t !== activeTab) {
      setActiveTab(t);
    } else if (!t && initialTab && initialTab !== activeTab) {
      setActiveTab(initialTab);
    }
  }, [searchParams, initialTab]);

  // Language state (support ?lang=ar or ?lang=en, defaults to en)
  const [lang, setLang] = useState(() => {
    const l = searchParams.get("lang");
    return l === "ar" || l === "arabic" ? "ar" : "en";
  });
  const t = translations[lang] || translations.en;
  const isRTL = lang === "ar";

  // Read URL parameters
  const paramMobile = (
    searchParams.get("mobilenumber") ||
    searchParams.get("mobileNumber") ||
    searchParams.get("mobile") ||
    searchParams.get("phone") ||
    searchParams.get("phoneNumber") ||
    "0543408597"
  )
    .replace(/\D/g, "")
    .slice(0, 15);
  const paramGroup = searchParams.get("group") || "Geely";
  const isBMW = String(paramGroup || "").toUpperCase() === "BMW";
  const paramPlate =
    searchParams.get("plate") || searchParams.get("plateNo") || searchParams.get("licensePlate") || "";

  // Core Form State
  const [phone, setPhone] = useState(paramMobile);
  useEffect(() => {
    if (paramMobile && paramMobile !== phone) {
      setPhone(paramMobile);
    }
  }, [paramMobile]);
  const [customerSearching, setCustomerSearching] = useState(false);
  const [customerFound, setCustomerFound] = useState(null);
  const [customerId, setCustomerId] = useState("");

  const [customerVehicles, setCustomerVehicles] = useState([]);
  const [plateNo, setPlateNo] = useState(paramPlate);
  const [vehicleSearching, setVehicleSearching] = useState(false);
  const [vehicleData, setVehicleData] = useState(null);
  const [vehicleId, setVehicleId] = useState(null);
  const [serviceMake, setServiceMake] = useState(paramGroup || "Geely");

  // Dealership Location ID (40 & 240)
  const [locationId, setLocationId] = useState(40);

  // Standard Recommended Product ID (Periodic Maintenance)
  const [selectedProductId] = useState("07143ffd-184e-43b5-a8de-f68d63199baa");

  // Generate initial upcoming dates
  const initialUpcomingDates = useMemo(() => generateUpcomingDates(), []);

  // Appointment Dates
  const [availableDates, setAvailableDates] = useState(initialUpcomingDates);
  const [datesLoading, setDatesLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => initialUpcomingDates[0] || "");
  const [calendarViewMode, setCalendarViewMode] = useState("quick"); // 'quick' | 'full'

  // Time Slots
  const [timeSlots, setTimeSlots] = useState(FALLBACK_SLOTS);
  const [timesLoading, setTimesLoading] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("08:00-08:15");
  const [activeTimeTab, setActiveTimeTab] = useState("Morning");

  // Optional Fields
  const [mileage, setMileage] = useState("");
  const [advisorId, setAdvisorId] = useState("");
  const [advisors, setAdvisors] = useState([]);
  const [customerNotes, setCustomerNotes] = useState("");
  const [showTechnicianNotes, setShowTechnicianNotes] = useState(false);

  // Service Sub-view state: 'options' (first page) | 'booking' (existing complete flow) | other options
  const [serviceViewMode, setServiceViewMode] = useState("options");
  const [selectedServiceOptionId, setSelectedServiceOptionId] = useState("");

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [bookingError, setBookingError] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Pick-up and Drop-off (Zofeur Ride) States
  const [pickupChassis, setPickupChassis] = useState("");
  const [pickupPlate, setPickupPlate] = useState("");
  const [pickupBookingId, setPickupBookingId] = useState(() =>
    String(Math.floor(100000 + Math.random() * 900000))
  );
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupDropoffAddress, setPickupDropoffAddress] = useState("");
  const [pickupLat, setPickupLat] = useState("");
  const [pickupLong, setPickupLong] = useState("");
  const [dropoffLat, setDropoffLat] = useState("");
  const [dropoffLong, setDropoffLong] = useState("");
  const [pickupSubmitting, setPickupSubmitting] = useState(false);
  const [pickupSuccess, setPickupSuccess] = useState(null);
  const [pickupError, setPickupError] = useState(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [copiedBookingId, setCopiedBookingId] = useState(false);

  // Auto-sync vehicle chassis/VIN, plate number, and address into Pick-up & Drop-off fields
  useEffect(() => {
    const embeddedVin =
      customerFound?.customerDetail?.vehicles?.[0]?.vehicle?.vin ||
      customerFound?.vehicles?.[0]?.vehicle?.vin ||
      customerFound?.customerDetail?.vehicles?.[0]?.vin ||
      customerFound?.vehicles?.[0]?.vin;

    const resolvedVin =
      vehicleData?.chassisNumber ||
      vehicleData?.vin ||
      vehicleData?.chassisNo ||
      vehicleData?.chassis ||
      customerVehicles?.[0]?.vin ||
      customerVehicles?.[0]?.chassisNumber ||
      customerVehicles?.[0]?.vehicle?.vin ||
      customerVehicles?.[0]?.vehicle?.chassisNumber ||
      customerFound?.vin ||
      embeddedVin ||
      (isBMW ? "WBX31GP05S9Y73320" : "LB37622Z1RX502787");

    if (resolvedVin && !pickupChassis) {
      setPickupChassis(resolvedVin);
    }

    const embeddedPlate =
      customerFound?.customerDetail?.vehicles?.[0]?.vehicle?.licensePlate ||
      customerFound?.vehicles?.[0]?.vehicle?.licensePlate ||
      customerFound?.customerDetail?.vehicles?.[0]?.licensePlate ||
      customerFound?.vehicles?.[0]?.licensePlate;

    const resolvedPlate =
      plateNo ||
      vehicleData?.licensePlate ||
      vehicleData?.registrationNumber ||
      customerVehicles?.[0]?.licensePlate ||
      customerVehicles?.[0]?.vehicle?.licensePlate ||
      customerFound?.plateNumber ||
      embeddedPlate ||
      (isBMW ? "18871-DD-DXB" : "26570-20-AD");

    if (resolvedPlate && !pickupPlate) {
      setPickupPlate(resolvedPlate);
    }

    const resolvedAddress =
      customerFound?.address ||
      customerFound?.street ||
      customerFound?.city ||
      "";
    if (resolvedAddress && !pickupAddress) {
      setPickupAddress(resolvedAddress);
    }
  }, [customerVehicles, vehicleData, plateNo, customerFound, isBMW, pickupChassis, pickupPlate, pickupAddress]);

  // Helper to reverse geocode latitude and longitude to a human-readable address
  const fetchAddressFromCoords = async (lat, lon) => {
    // Check if default AGMC showroom coordinates
    if (Math.abs(parseFloat(lat) - 25.1325) < 0.005 && Math.abs(parseFloat(lon) - 55.2285) < 0.005) {
      return isBMW
        ? "AGMC BMW Showroom & Service, Sheikh Zayed Road, Dubai"
        : "AGMC Geely Showroom & Service, Sheikh Zayed Road, Dubai";
    }

    // 1. OpenStreetMap Nominatim reverse geocode
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
        {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data) {
          if (data.address) {
            const a = data.address;
            const parts = [
              a.amenity || a.building || a.shop || a.office,
              a.road || a.street || a.pedestrian,
              a.neighbourhood || a.suburb || a.residential || a.district,
              a.city || a.town || a.municipality || a.county || a.state,
              a.country,
            ].filter(Boolean);
            if (parts.length >= 2) {
              return parts.join(", ");
            }
          }
          if (data.display_name) {
            const segs = data.display_name.split(", ").slice(0, 4);
            return segs.join(", ");
          }
        }
      }
    } catch (err) {
      console.warn("Nominatim reverse geocode failed, trying fallback:", err);
    }

    // 2. Fallback to BigDataCloud reverse geocode client
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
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
        if (parts.length > 0) {
          return parts.join(", ");
        }
      }
    } catch (err) {
      console.warn("BigDataCloud reverse geocode failed:", err);
    }

    return `${lat}, ${lon}`;
  };

  // Use GPS Current Location for Pickup Coordinates and Address
  const handleUseCurrentLocation = () => {
    setLocatingUser(true);

    if (typeof window === "undefined" || !navigator.geolocation) {
      const defaultLat = "25.1325";
      const defaultLong = "55.2285";
      setPickupLat(defaultLat);
      setPickupLong(defaultLong);
      const fallbackAddr = isBMW
        ? "AGMC BMW Showroom & Service, Sheikh Zayed Road, Dubai"
        : "AGMC Geely Showroom & Service, Sheikh Zayed Road, Dubai";
      setPickupAddress(fallbackAddr);
      setLocatingUser(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        setPickupLat(lat);
        setPickupLong(lon);

        try {
          const resolvedAddr = await fetchAddressFromCoords(lat, lon);
          if (resolvedAddr) {
            setPickupAddress(resolvedAddr);
          }
        } catch (e) {
          console.warn("Error resolving address from GPS coords:", e);
        } finally {
          setLocatingUser(false);
        }
      },
      async (err) => {
        console.warn("Geolocation lookup error, using default coordinates:", err);
        const defaultLat = "25.1325";
        const defaultLong = "55.2285";
        setPickupLat(defaultLat);
        setPickupLong(defaultLong);

        try {
          const resolvedAddr = await fetchAddressFromCoords(defaultLat, defaultLong);
          if (resolvedAddr) {
            setPickupAddress(resolvedAddr);
          }
        } catch {
          const fallbackAddr = isBMW
            ? "AGMC BMW Showroom & Service, Sheikh Zayed Road, Dubai"
            : "AGMC Geely Showroom & Service, Sheikh Zayed Road, Dubai";
          setPickupAddress(fallbackAddr);
        } finally {
          setLocatingUser(false);
        }
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // Pick-up form validation: Chassis, Plate, Pickup Address, Pickup Coordinates are required. Dropoff is optional.
  const isPickupFormValid = Boolean(
    pickupChassis?.trim() &&
    pickupPlate?.trim() &&
    pickupAddress?.trim() &&
    pickupLat &&
    !isNaN(parseFloat(pickupLat)) &&
    pickupLong &&
    !isNaN(parseFloat(pickupLong)) &&
    (!dropoffLat || !isNaN(parseFloat(dropoffLat))) &&
    (!dropoffLong || !isNaN(parseFloat(dropoffLong)))
  );

  // Submit Pick-up & Drop-off Booking to Zofeur API
  const handleZofeurBooking = async (e) => {
    if (e) e.preventDefault();
    if (!pickupChassis?.trim()) {
      setPickupError(lang === "ar" ? "رقم الشاسيه (VIN) مطلوب" : "Chassis Number (VIN) is required.");
      return;
    }
    if (!pickupPlate?.trim()) {
      setPickupError(lang === "ar" ? "رقم اللوحة مطلوب" : "Plate Number is required.");
      return;
    }
    if (!pickupAddress?.trim()) {
      setPickupError(lang === "ar" ? "عنوان الاستلام مطلوب" : "Pickup Address is required.");
      return;
    }
    if (!pickupLat || isNaN(parseFloat(pickupLat))) {
      setPickupError(lang === "ar" ? "خط عرض الاستلام مطلوب ويجب أن يكون رقماً صحيحاً" : "Valid Pickup Latitude is required.");
      return;
    }
    if (!pickupLong || isNaN(parseFloat(pickupLong))) {
      setPickupError(lang === "ar" ? "خط طول الاستلام مطلوب ويجب أن يكون رقماً صحيحاً" : "Valid Pickup Longitude is required.");
      return;
    }
    if (dropoffLat && isNaN(parseFloat(dropoffLat))) {
      setPickupError(lang === "ar" ? "خط عرض التسليم غير صحيح" : "Please enter a valid Dropoff Latitude.");
      return;
    }
    if (dropoffLong && isNaN(parseFloat(dropoffLong))) {
      setPickupError(lang === "ar" ? "خط طول التسليم غير صحيح" : "Please enter a valid Dropoff Longitude.");
      return;
    }

    setPickupSubmitting(true);
    setPickupError(null);

    // Generate fresh unique 6-digit booking ID in logic/backend when confirming
    const generatedBookingId = String(Math.floor(100000 + Math.random() * 900000));
    setPickupBookingId(generatedBookingId);

    try {
      // 1. Generate Bearer Token from Zofeur API
      const tokenRes = await generateZofeurToken();
      if (!tokenRes || !tokenRes.ok || !tokenRes.token) {
        throw new Error(tokenRes?.error || "Failed to authenticate with Zofeur API");
      }

      // 2. Prepare payload
      const cleanPhone = String(phone || customerFound?.phone || customerFound?.mobile || "543408597")
        .replace(/[^0-9]/g, "")
        .replace(/^971/, "")
        .replace(/^0/, "");

      const customerFullName = String(
        customerFound?.name ||
        customerFound?.customerName ||
        (customerFirstName ? `${customerFirstName} ${customerLastName || ""}`.trim() : "Valued Customer")
      ).trim();

      // Dropoff is optional for customer: if left empty, default to main AGMC Service Centre
      const resolvedDropoffAddress =
        String(pickupDropoffAddress || "").trim() ||
        (isBMW
          ? "AGMC BMW Service Centre, Sheikh Zayed Road, Dubai"
          : "AGMC Geely Service Centre, Sheikh Zayed Road, Dubai");

      const resolvedDropoffLat =
        dropoffLat && !isNaN(parseFloat(dropoffLat))
          ? parseFloat(dropoffLat)
          : 25.1325;

      const resolvedDropoffLong =
        dropoffLong && !isNaN(parseFloat(dropoffLong))
          ? parseFloat(dropoffLong)
          : 55.2285;

      const payload = {
        phone_no: cleanPhone,
        country_code: "+971",
        full_name: customerFullName,
        pickup_address: String(pickupAddress).trim(),
        dropoff_address: resolvedDropoffAddress,
        pickup_lat: parseFloat(pickupLat),
        pickup_long: parseFloat(pickupLong),
        dropoff_lat: resolvedDropoffLat,
        dropoff_long: resolvedDropoffLong,
        booking_id: parseInt(generatedBookingId, 10),
        ride_custom_field: {
          "0": String(pickupChassis).trim(),
          "1": String(pickupPlate).trim(),
        },
      };

      // 3. Create Zofeur Vendor Booking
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
        bookingId: generatedBookingId,
        chassis: pickupChassis,
        plate: pickupPlate,
        pickupAddress,
        dropoffAddress: pickupDropoffAddress || resolvedDropoffAddress,
        customerName: customerFullName,
        customerPhone: cleanPhone,
        data: zRes.data,
      });
    } catch (err) {
      setPickupError(err.message || "Failed to dispatch Zofeur ride. Please check details.");
    } finally {
      setPickupSubmitting(false);
    }
  };

  // Section Refs for Guided Vertical Auto-Scrolling
  const dealershipRef = useRef(null);
  const dateRef = useRef(null);
  const timeRef = useRef(null);
  const confirmButtonRef = useRef(null);
  const hasAutoScrolledToDealership = useRef(false);

  // 1. Auto-scroll to Dealership ID 2 seconds after vehicle/plate is detected
  useEffect(() => {
    if ((vehicleData || customerVehicles.length > 0) && plateNo && plateNo.trim()) {
      if (!hasAutoScrolledToDealership.current) {
        hasAutoScrolledToDealership.current = true;
        const timer = setTimeout(() => {
          dealershipRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 2000);
        return () => clearTimeout(timer);
      }
    }
  }, [vehicleData, customerVehicles, plateNo]);

  // 2. Handler when Dealership ID is selected -> scroll to Appointment Date
  const handleSelectLocation = (id) => {
    setLocationId(id);
    setTimeout(() => {
      dateRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 150);
  };

  // 3. Handler when Date is selected -> scroll to Time Slots
  const handleSelectDate = (dateStr) => {
    setSelectedDate(dateStr);
    setTimeout(() => {
      timeRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 200);
  };

  // 4. Handler when Time Slot is selected -> scroll to Confirm Booking Button
  const handleSelectTimeSlot = (slotRaw) => {
    setSelectedTimeSlot(slotRaw);
    setTimeout(() => {
      confirmButtonRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 200);
  };

  // Auto-fetch Customer & Vehicle details based on phone
  const autoFetchCustomerAndVehicles = async (mobileNumber) => {
    const cleanInput = String(mobileNumber || "").replace(/\D/g, "").trim();
    if (!cleanInput) return;
    setCustomerSearching(true);
    try {
      const extractCustomer = (res) => {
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

      let res = await findServiceCustomer(cleanInput);
      let cust = extractCustomer(res);

      // Retry alternate UAE mobile formatting if lookup missed (9715... <-> 05...)
      if (!cust && cleanInput.startsWith("971") && cleanInput.length >= 11) {
        res = await findServiceCustomer(`0${cleanInput.slice(3)}`);
        cust = extractCustomer(res);
      } else if (!cust && cleanInput.length === 9 && cleanInput.startsWith("5")) {
        res = await findServiceCustomer(`0${cleanInput}`);
        cust = extractCustomer(res);
      }

      if (cust) {
        setCustomerFound(cust);
        const cId = cust.customerId || cust.id || cust.customerNumber;
        const embeddedVehicles = (
          cust.customerDetail?.vehicles ||
          cust.vehicles ||
          []
        ).map((item) => item.vehicle || item);

        if (cId) {
          setCustomerId(cId);
          setVehicleSearching(true);

          let vList = [];
          try {
            const vRes = await getServiceCustomerVehicles(cId);
            if (vRes && vRes.ok && vRes.data?.result) {
              const resList = Array.isArray(vRes.data.result)
                ? vRes.data.result
                : [vRes.data.result];
              vList = resList.map((item) => item.vehicle || item);
            }
          } catch (vErr) {
            console.warn("getServiceCustomerVehicles error:", vErr);
          }
          if (vList.length === 0 && embeddedVehicles.length > 0) {
            vList = embeddedVehicles;
          }

          setCustomerVehicles(vList);
          if (vList.length > 0) {
            const firstV = vList[0].vehicle || vList[0];
            const initialPlate = firstV.licensePlate || firstV.registrationNumber || "";
            if (initialPlate) setPlateNo(initialPlate);
            if (firstV.vehicleId) setVehicleId(firstV.vehicleId);
            if (firstV.make || firstV.brand)
              setServiceMake(firstV.make || firstV.brand);
            const detectedMileage =
              firstV.mileage ||
              firstV.odometer ||
              firstV.mileageKm ||
              firstV.odometerKm;
            if (detectedMileage) {
              setMileage(String(detectedMileage));
            } else {
              setMileage("");
            }

            if (initialPlate) {
              autoFetchVehicleSpecs(initialPlate);
            }
          } else {
            setCustomerVehicles([]);
            setPlateNo("");
            setVehicleData(null);
            setVehicleId(null);
          }
          setVehicleSearching(false);
        } else if (embeddedVehicles.length > 0) {
          setCustomerVehicles(embeddedVehicles);
          const firstV = embeddedVehicles[0];
          const initialPlate = firstV.licensePlate || firstV.registrationNumber || "";
          if (initialPlate) {
            setPlateNo(initialPlate);
            autoFetchVehicleSpecs(initialPlate);
          }
        }
      } else {
        setCustomerFound(null);
        setCustomerId("");
        setCustomerVehicles([]);
        setPlateNo("");
        setVehicleData(null);
        setVehicleId(null);
      }
    } catch (err) {
      console.warn("Auto-fetch customer & vehicle details error:", err);
      setCustomerFound(null);
      setCustomerVehicles([]);
      setVehicleData(null);
    } finally {
      setCustomerSearching(false);
    }
  };

  // Auto-fetch Vehicle Specs from API - No hardcoded fallback
  const autoFetchVehicleSpecs = async (plate) => {
    const cleanPlate = (plate || "").trim();
    if (!cleanPlate) {
      setVehicleData(null);
      return;
    }
    setVehicleSearching(true);
    try {
      const res = await getServiceVehicleDetails(cleanPlate);
      const v = res?.data?.data || res?.data?.result;
      if (
        res &&
        res.ok &&
        v &&
        (v.vehicleMakeCode || v.vehicleModal || v.make || v.model)
      ) {
        setVehicleData(v);
        if (v.sabVehicleId || v.vehicleId) {
          setVehicleId(v.sabVehicleId || v.vehicleId);
        }
        if (v.vehicleMakeCode || v.make) {
          setServiceMake(v.vehicleMakeCode || v.make);
        }
        const detectedMileage =
          v.mileage || v.odometer || v.mileageKm || v.odometerKm;
        if (detectedMileage) {
          setMileage(String(detectedMileage));
        }
      } else {
        setVehicleData(null);
      }
    } catch (err) {
      console.warn("Auto-fetch vehicle specs error:", err);
      setVehicleData(null);
    } finally {
      setVehicleSearching(false);
    }
  };

  // Debounce vehicle plate lookup - clear card immediately if plate changes or is invalid
  const lastFetchedPlateRef = useRef("");

  useEffect(() => {
    const cleanPlate = plateNo.trim();
    if (!cleanPlate) {
      setVehicleData(null);
      lastFetchedPlateRef.current = "";
      return;
    }

    if (cleanPlate === lastFetchedPlateRef.current) return;

    // Immediately clear stale vehicle card while typing a new plate
    setVehicleData(null);

    if (cleanPlate.length >= 3) {
      const timer = setTimeout(() => {
        lastFetchedPlateRef.current = cleanPlate;
        autoFetchVehicleSpecs(cleanPlate);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [plateNo]);

  // Auto-fetch Customer & Vehicle details when phone changes, and clear old details immediately
  const isFirstMount = useRef(true);
  const lastFetchedPhoneRef = useRef("");

  useEffect(() => {
    const cleanDigits = phone.replace(/\D/g, "").slice(0, 15);

    // Initial mount from URL query param
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (cleanDigits.length >= 8) {
        lastFetchedPhoneRef.current = cleanDigits;
        autoFetchCustomerAndVehicles(cleanDigits);
      } else if (paramPlate) {
        autoFetchVehicleSpecs(paramPlate);
      }
      return;
    }

    // When phone changes to a different number, clear old fetched details immediately
    if (cleanDigits !== lastFetchedPhoneRef.current) {
      setCustomerFound(null);
      setCustomerId("");
      setCustomerVehicles([]);
      setPlateNo("");
      setVehicleData(null);
      setVehicleId(null);
      setMileage("");
      hasAutoScrolledToDealership.current = false;
    }

    // Auto-fetch details for the newly entered number once it reaches at least 8 digits
    if (
      cleanDigits.length >= 8 &&
      cleanDigits !== lastFetchedPhoneRef.current
    ) {
      const timer = setTimeout(() => {
        lastFetchedPhoneRef.current = cleanDigits;
        autoFetchCustomerAndVehicles(cleanDigits);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [phone]);

  // Service-tab date/time booking is managed directly inside MobileServiceTab

  // Group slots into Morning / Afternoon / Evening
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

  // Auto-sync activeTimeTab when slots change or when selectedTimeSlot is set
  useEffect(() => {
    if (selectedTimeSlot) {
      const match = selectedTimeSlot.match(/^(\d{1,2}):/);
      if (match) {
        const hour = parseInt(match[1], 10);
        if (hour < 12) {
          setActiveTimeTab("Morning");
          return;
        } else if (hour < 17) {
          setActiveTimeTab("Afternoon");
          return;
        } else {
          setActiveTimeTab("Evening");
          return;
        }
      }
    }

    if (
      categorizedSlots[activeTimeTab]?.length === 0 &&
      timeSlots.length > 0
    ) {
      if (categorizedSlots.Morning.length > 0) setActiveTimeTab("Morning");
      else if (categorizedSlots.Afternoon.length > 0)
        setActiveTimeTab("Afternoon");
      else if (categorizedSlots.Evening.length > 0) setActiveTimeTab("Evening");
    }
  }, [timeSlots, selectedTimeSlot]);

  // Submit Booking Handler
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!plateNo.trim() || !selectedDate || !selectedTimeSlot) {
      setBookingError(
        lang === "ar"
          ? "يرجى تحديد تاريخ الموعد ووقت التسليم."
          : "Please select an appointment date and drop-off time slot.",
      );
      return;
    }

    setSubmitting(true);
    setBookingError(null);

    const payload = {
      dealershipLocationId: Number(locationId),
      startDate: selectedDate,
      dropOffTime: selectedTimeSlot,
      licensePlateNo: plateNo.trim(),
      make: serviceMake || "Geely",
      mileage: Number(mileage) || undefined,
      mobileNumber: phone.trim() || undefined,
      advisorId: advisorId ? Number(advisorId) : undefined,
      serviceProductIds: [selectedProductId],
      transportOption: "customer_dropoff",
      isBreakdown: false,
      notes: customerNotes.trim() || undefined,
    };

    if (vehicleId) payload.vehicleId = vehicleId;
    if (customerId) payload.customerId = customerId;

    try {
      const res = await createServiceBooking(payload);
      if (res && res.ok) {
        setBookingResult({
          response: res.data,
          submittedPayload: payload,
        });
        setShowSuccessModal(true);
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

  // Return to WhatsApp handler
  const handleReturnToWhatsApp = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const redirectUrl =
      searchParams.get("return_url") || searchParams.get("redirect");
    window.location.href = redirectUrl || "https://wa.me/97180043359";
  };

  // Detected Vehicle Display Details
  const vehicleDisplayName = useMemo(() => {
    if (vehicleData) {
      const make =
        vehicleData.vehicleMakeCode || vehicleData.make || serviceMake || "";
      const model = vehicleData.vehicleModal || vehicleData.model || "";
      const year = vehicleData.modelYear || vehicleData.year || "";
      return `${make} ${model} ${year ? `(${year})` : ""}`.trim();
    }
    if (customerVehicles.length > 0) {
      const v = customerVehicles[0].vehicle || customerVehicles[0];
      return `${v.make || serviceMake || ""} ${v.model || ""}`.trim();
    }
    return "";
  }, [vehicleData, customerVehicles, serviceMake]);

  // Customer First Name for Greeting
  const customerFirstName = useMemo(() => {
    const paramCust = searchParams.get("customer") || searchParams.get("name");
    if (paramCust && typeof paramCust === "string") {
      const trimmed = paramCust.trim();
      if (trimmed) return trimmed.split(/\s+/)[0];
    }
    const ind =
      customerFound?.customerDetail?.individual ||
      customerFound?.individual ||
      {};
    const given =
      ind.givenName ||
      customerFound?.firstName ||
      customerFound?.givenName ||
      "";
    if (given && typeof given === "string") {
      const trimmed = given.trim();
      if (trimmed) return trimmed.split(/\s+/)[0];
    }
    const rawName =
      customerFound?.name ||
      customerFound?.customerName ||
      customerFound?.fullName ||
      "";
    if (rawName && typeof rawName === "string") {
      const trimmed = rawName.trim();
      if (trimmed) return trimmed.split(/\s+/)[0];
    }
    return "";
  }, [customerFound, searchParams]);

  // Actual Service Package / Warranty Info (Option B: only show if present from API)
  const servicePackageInfo = useMemo(() => {
    const targetV =
      vehicleData ||
      (customerVehicles.length > 0
        ? customerVehicles[0].vehicle || customerVehicles[0]
        : null);

    if (!targetV) return null;

    // 1. Packages array
    if (Array.isArray(targetV.packages) && targetV.packages.length > 0) {
      const activePkg =
        targetV.packages.find(
          (p) =>
            String(p?.status || "").toUpperCase() === "ACTIVE" ||
            p?.isActive ||
            p?.active,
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
                { month: "short", year: "numeric" },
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
              { month: "short", year: "numeric" },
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
                { month: "short", year: "numeric" },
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
  }, [vehicleData, customerVehicles, lang]);

  // Service Options matching reference screen from Claude artifact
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
      subAr: "التوفر والأسعار",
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
      subAr: "نقل وتحديث سجلات مركبتك",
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

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="mobile-service-container min-h-screen bg-[#e9e9e9] text-black font-sans flex flex-col items-center"
    >
      {/* APP CARD CONTAINER (Matching Claude artifact .app) */}
      <div className="app-card-container">
        {/* CLIENT BRAND HEADER (AGMC | Geely/BMW Logo) */}
        <header className="flex items-center justify-center px-4 py-3.5 bg-white">
          {/* Centered Brand Title & Geely or BMW Logo */}
          <div className="flex items-center gap-3.5">
            <img
              src="/agmc-logo.png"
              alt="AGMC"
              className="h-6 sm:h-7.5 w-auto object-contain"
            />
            <span className="h-6 sm:h-7 w-[1.5px] bg-[#e3e6ea]" />
            {isBMW ? (
              <img
                src="/bmw-logo.png"
                alt="BMW"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            ) : (
              <img
                src="/geely-logo.png"
                alt="Geely"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            )}
          </div>
        </header>

        {/* Top 4 Navigation Tabs: Sales (First), Service, Survey, Locations */}
        <MobileTabs
          activeTab={activeTab}
          onSelectTab={(tabId) => {
            setActiveTab(tabId);
            const next = new URLSearchParams(searchParams);
            next.set("tab", tabId);
            setSearchParams(next, { replace: true });
          }}
          lang={lang}
        />

        {/* Main Content Area */}
        <main className="flex-1 px-4 pt-5 pb-36">

          {/* Conditional Views for other tabs */}
          {activeTab === "sales" && (
            <MobileSalesTab
              group={paramGroup}
              customer={customerFound}
              customerFirstName={customerFirstName}
              customerPhone={phone}
              lang={lang}
            />
          )}

          {(activeTab === "feedback" || activeTab === "survey") && (
            <MobileSurveyTab
              group={paramGroup}
              customer={customerFound}
              customerFirstName={customerFirstName}
              customerPhone={phone}
              lang={lang}
            />
          )}

          {activeTab === "locations" && (
            <MobileLocationsTab
              group={paramGroup}
              customerFirstName={customerFirstName}
              lang={lang}
            />
          )}

          {activeTab === "service" && (
            <MobileServiceTab
              group={paramGroup}
              customer={customerFound}
              customerFirstName={customerFirstName}
              customerSearching={customerSearching}
              customerPhone={phone}
              customerPlate={plateNo}
              customerVehicles={customerVehicles}
              vehicleData={vehicleData}
              vehicleSearching={vehicleSearching}
              vehicleDisplayName={vehicleDisplayName}
              mileage={mileage}
              servicePackageInfo={servicePackageInfo}
              vehicleId={vehicleId}
              customerId={customerId}
              serviceMake={serviceMake}
              onSelectVehiclePlate={(selectedPlate) => {
                setPlateNo(selectedPlate);
                const matchV = customerVehicles.find(
                  (v) => (v.vehicle?.licensePlate || v.licensePlate) === selectedPlate
                );
                if (matchV) {
                  const vObj = matchV.vehicle || matchV;
                  if (vObj.vehicleId) setVehicleId(vObj.vehicleId);
                  autoFetchVehicleSpecs(selectedPlate);
                }
              }}
              lang={lang}
            />
          )}
        </main>

        {/* SUCCESS CONFIRMATION MODAL */}
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 border border-gray-200 animate-in zoom-in-95 duration-200">
              <div className="text-center space-y-2 pt-1">
                <div className="w-16 h-16 bg-emerald-500 text-white rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <FaCheckCircle className="text-3xl" />
                </div>
                <h3 className="text-xl font-bold text-black tracking-tight">
                  {t.modalTitle}
                </h3>
                <p className="text-xs text-gray-500 font-medium">
                  {t.modalDesc}
                </p>
              </div>

              {/* Booking Summary Pass */}
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">
                    {t.apptDetails}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    {t.confirmed}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">
                      {t.modalDate}
                    </span>
                    <span className="font-bold text-black text-xs">
                      {bookingResult?.submittedPayload?.startDate}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">
                      {t.modalTime}
                    </span>
                    <span className="font-bold text-black text-xs font-mono">
                      {formatSlotDisplay(
                        bookingResult?.submittedPayload?.dropOffTime,
                      )}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">
                      {t.modalPlate}
                    </span>
                    <span className="font-bold text-black font-mono text-xs">
                      {bookingResult?.submittedPayload?.licensePlateNo}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">
                      {t.modalDealership}
                    </span>
                    <span className="font-bold text-black text-xs">
                      #{bookingResult?.submittedPayload?.dealershipLocationId}
                    </span>
                  </div>
                </div>

                {customerFound?.name?.trim() ? (
                  <div className="pt-2.5 border-t border-gray-200">
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">
                      {t.modalCustomer}
                    </span>
                    <span className="font-bold text-black text-xs truncate block">
                      {customerFound.name.trim()} ({phone})
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-1">
                <a
                  href={
                    searchParams.get("return_url") ||
                    searchParams.get("redirect") ||
                    "https://wa.me/97180043359"
                  }
                  onClick={handleReturnToWhatsApp}
                  style={{ fontSize: "var(--font-lg)", fontWeight: "var(--weight-semibold)" }}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 active:scale-97 text-white rounded-2xl shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer transition-all border border-emerald-500 text-center"
                >
                  <FaWhatsapp className="text-xl" />
                  <span>{t.returnToWhatsApp}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setShowSuccessModal(false);
                    setSelectedTimeSlot("");
                  }}
                  className="pill-btn w-full py-2.5 bg-white hover:bg-gray-50 active:scale-98 text-gray-800 rounded-xl transition-all cursor-pointer border border-gray-200"
                >
                  {t.bookAnother}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

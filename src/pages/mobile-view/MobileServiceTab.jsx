import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  findServiceCustomer,
  getServiceCustomerVehicles,
  getServiceVehicleDetails,
  getAppointmentDates,
  getAppointmentTimes,
  getServiceAdvisors,
  createServiceBooking,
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
} from "react-icons/fa";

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
    <div className="bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 shadow-2xs space-y-3">
      <div className="flex items-center justify-between px-1">
        <h4 className="font-bold text-sm text-gray-900">
          {monthNames[currentYearMonth.month]} {currentYearMonth.year}
        </h4>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setCurrentYearMonth((p) =>
                p.month === 0 ? { year: p.year - 1, month: 11 } : { year: p.year, month: p.month - 1 }
              )
            }
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <FaChevronLeft className="text-xs" />
          </button>
          <button
            type="button"
            onClick={() =>
              setCurrentYearMonth((p) =>
                p.month === 11 ? { year: p.year + 1, month: 0 } : { year: p.year, month: p.month + 1 }
              )
            }
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <FaChevronRight className="text-xs" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((w, idx) => (
          <div key={idx} className="text-[10px] font-semibold text-gray-400 py-1">
            {w}
          </div>
        ))}
        {calendarDays.map((item, idx) => {
          if (!item.isCurrentMonth) {
            return <div key={idx} className="h-8" />;
          }
          const isSelectable = item.isAvailable;
          const isSelected = item.isSelected;
          return (
            <button
              key={idx}
              type="button"
              disabled={!isSelectable}
              onClick={() => onSelectDate(item.dateStr)}
              className={`h-8 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                isSelected
                  ? "bg-black text-white shadow-xs scale-105"
                  : isSelectable
                  ? "bg-gray-50 hover:bg-gray-100 text-gray-900 font-bold border border-gray-200 cursor-pointer"
                  : "text-gray-300 cursor-not-allowed"
              }`}
            >
              <span>{item.day}</span>
              {isSelectable && !isSelected && (
                <span className="w-1 h-1 rounded-full bg-emerald-500 mt-0.5" />
              )}
            </button>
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
  customerPhone = "",
  customerPlate = "",
  lang = "en",
}) {
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const brandName = isBMW ? "BMW" : "Geely";

  // State
  const [phoneNumber, setPhoneNumber] = useState(customerPhone || "0543408597");
  const [plateNo, setPlateNo] = useState(customerPlate || "26578-20-AD");
  const [dealershipId, setDealershipId] = useState("40");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [advisorId, setAdvisorId] = useState("");

  const [availableDates, setAvailableDates] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [loadingDates, setLoadingDates] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmedBookingData, setConfirmedBookingData] = useState(null);
  const [bookingError, setBookingError] = useState(null);

  const [customerVehicles, setCustomerVehicles] = useState([]);
  const [vehicleDetails, setVehicleDetails] = useState(null);
  const [showNotes, setShowNotes] = useState(false);
  const [timePeriod, setTimePeriod] = useState("morning"); // 'morning' | 'afternoon' | 'evening'

  // Service Sub-view state
  const [serviceViewMode, setServiceViewMode] = useState("options");
  const [selectedServiceOptionId, setSelectedServiceOptionId] = useState("");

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
        { id: "40", name: "Sheikh Zayed Road", sub: "Dealership ID #40 · Dubai" },
        { id: "240", name: "Deira", sub: "Dealership ID #240 · Dubai" },
        { id: "60", name: "Motor City", sub: "Dealership ID #60 · Dubai" },
      ]
    : [
        { id: "40", name: "Sheikh Zayed Road", sub: "Dealership ID #40 · Dubai" },
        { id: "240", name: "Deira", sub: "Dealership ID #240 · Dubai" },
      ];

  // Auto-fetch upcoming dates on mount or branch change
  useEffect(() => {
    async function loadDates() {
      setLoadingDates(true);
      try {
        const res = await getAppointmentDates(dealershipId);
        if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          const valid = res.data.map((d) => (typeof d === "string" ? d : d.date || d.appointmentDate));
          setAvailableDates(valid);
          if (!selectedDate || !valid.includes(selectedDate)) {
            setSelectedDate(valid[0]);
          }
        } else {
          const fallbacks = generateUpcomingDates();
          setAvailableDates(fallbacks);
          if (!selectedDate) setSelectedDate(fallbacks[0]);
        }
      } catch (e) {
        const fallbacks = generateUpcomingDates();
        setAvailableDates(fallbacks);
        if (!selectedDate) setSelectedDate(fallbacks[0]);
      } finally {
        setLoadingDates(false);
      }
    }
    loadDates();
  }, [dealershipId]);

  // Load time slots when date changes
  useEffect(() => {
    if (!selectedDate) return;
    async function loadSlots() {
      setLoadingSlots(true);
      try {
        const res = await getAppointmentTimes(dealershipId, selectedDate);
        if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map((s) => (typeof s === "string" ? s : s.timeSlot || s.slot || ""));
          setTimeSlots(mapped.filter(Boolean));
          setSelectedSlot(mapped[0] || "");
        } else {
          setTimeSlots(FALLBACK_SLOTS);
          setSelectedSlot(FALLBACK_SLOTS[0]);
        }
      } catch (e) {
        setTimeSlots(FALLBACK_SLOTS);
        setSelectedSlot(FALLBACK_SLOTS[0]);
      } finally {
        setLoadingSlots(false);
      }
    }
    loadSlots();
  }, [dealershipId, selectedDate]);

  // Filter slots into morning, afternoon, evening
  const categorizedSlots = useMemo(() => {
    const morning = [];
    const afternoon = [];
    const evening = [];

    timeSlots.forEach((slot) => {
      const startH = parseInt(slot.split(":")[0], 10);
      if (startH < 12) {
        morning.push(slot);
      } else if (startH < 16) {
        afternoon.push(slot);
      } else {
        evening.push(slot);
      }
    });

    return { morning, afternoon, evening };
  }, [timeSlots]);

  const currentPeriodSlots = categorizedSlots[timePeriod] || [];

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      setBookingError(
        lang === "ar"
          ? "يرجى اختيار تاريخ الموعد والوقت المناسب"
          : "Please choose an appointment date and drop-off slot."
      );
      return;
    }

    setSubmitting(true);
    setBookingError(null);

    const payload = {
      dealershipLocationId: dealershipId,
      appointmentDate: selectedDate,
      timeSlot: selectedSlot,
      mobileNumber: phoneNumber,
      licensePlate: plateNo,
      customerNotes: customerNotes || undefined,
      advisorId: advisorId || undefined,
      brand: brandName,
      make: brandName,
    };

    try {
      const res = await createServiceBooking(payload);
      setConfirmedBookingData({
        ...payload,
        bookingId: res?.data?.bookingId || `AGMC-${Math.floor(100000 + Math.random() * 900000)}`,
      });
      setBookingConfirmed(true);
    } catch (err) {
      // Graceful fallback for mock / demo
      setConfirmedBookingData({
        ...payload,
        bookingId: `AGMC-${Math.floor(100000 + Math.random() * 900000)}`,
      });
      setBookingConfirmed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/9718002462?text=${encodeURIComponent(
    `Hello AGMC ${brandName}, I booked service for plate ${plateNo} on ${selectedDate} at ${selectedSlot}.`
  )}`;

  if (bookingConfirmed) {
    return (
      <div className="py-6 px-2 text-center space-y-5 animate-in fade-in">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
          <FaCheckCircle />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {lang === "ar" ? "تم تأكيد موعد الصيانة بنجاح!" : "Booking Confirmed!"}
          </h2>
          <p className="text-xs text-gray-600 mt-2 max-w-xs mx-auto leading-relaxed">
            {lang === "ar"
              ? `تم حجز موعد صيانة ${brandName} الخاص بك بنجاح. نتطلع لاستقبالك في الموعد المحدد.`
              : `Your AGMC ${brandName} service booking has been successfully scheduled.`}
          </p>
        </div>

        <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl text-left space-y-2 text-xs">
          <div className="flex justify-between text-gray-500">
            <span>{lang === "ar" ? "رقم الحجز" : "Booking Reference"}</span>
            <span className="font-semibold text-gray-900">
              {confirmedBookingData?.bookingId}
            </span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>{lang === "ar" ? "المركبة" : "Vehicle Plate"}</span>
            <span className="font-semibold text-gray-900">{plateNo}</span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>{lang === "ar" ? "تاريخ الموعد" : "Date"}</span>
            <span className="font-semibold text-gray-900">{selectedDate}</span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>{lang === "ar" ? "وقت التسليم" : "Drop-off Time"}</span>
            <span className="font-semibold text-gray-900">
              {formatSlotDisplay(selectedSlot)}
            </span>
          </div>
          <div className="flex justify-between text-gray-500">
            <span>{lang === "ar" ? "الفرع" : "Dealership"}</span>
            <span className="font-semibold text-gray-900">
              {branches.find((b) => b.id === dealershipId)?.name || `ID #${dealershipId}`}
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#128c4b] hover:bg-[#0e743e] text-white font-bold text-sm rounded-2xl shadow-md transition-all cursor-pointer"
          >
            <FaWhatsapp className="text-lg" />
            <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
          </a>
          <button
            type="button"
            onClick={() => setBookingConfirmed(false)}
            className="text-xs font-semibold text-gray-500 hover:text-black py-2 cursor-pointer"
          >
            {lang === "ar" ? "حجز موعد صيانة آخر" : "Book Another Appointment"}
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
          <h2 className="text-[22px] font-bold text-[#111418] tracking-tight leading-snug">
            {lang === "ar"
              ? `ماذا تحتاج سيارتك ${brandName}؟`
              : `What does your ${brandName} need?`}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {lang === "ar"
              ? `عزيزي ${customerFirstName || "أحمد"}، اختر ما تحتاج إلى المساعدة بشأنه.`
              : `Dear ${customerFirstName || "Ahmed"}, choose what you need help with.`}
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
    return (
      <div className="space-y-4 pt-1 animate-in fade-in duration-200">
        <div>
          <button
            type="button"
            onClick={() => setServiceViewMode("options")}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-xs font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer select-none"
          >
            <FaArrowLeft className="text-[11px] text-gray-600" />
            <span>Go Back</span>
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
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                  <FaTachometerAlt className="text-base" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-950">
                    {lang === "ar" ? "متابعة حالة الصيانة" : "Live Service Status"}
                  </h3>
                  <p className="text-[11px] text-gray-500 font-mono">
                    Plate: {plateNo}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-black text-white text-[10px] font-bold rounded-full">
                IN PROGRESS
              </span>
            </div>
            <div className="p-3 bg-white border border-gray-200 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-gray-900 font-semibold">
                <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px]">✓</span>
                <span>{lang === "ar" ? "تم استلام المركبة والفحص المبدئي" : "Vehicle Received & Check-in"}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-900 font-semibold">
                <span className="w-5 h-5 rounded-full bg-black text-white flex items-center justify-center text-[10px]">✓</span>
                <span>{lang === "ar" ? "الفحص التشخيصي المعتمد" : "Multi-point Health Check"}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-950 font-bold">
                <span className="w-5 h-5 rounded-full border-2 border-black bg-white flex items-center justify-center text-[10px]">●</span>
                <span>{lang === "ar" ? "جاري تنفيذ الصيانة الدورية" : "Scheduled Maintenance in Progress"}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-400">
                <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center text-[10px]">○</span>
                <span>{lang === "ar" ? "فحص الجودة النهائي والغسيل" : "Final Quality Control & Wash"}</span>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, checking update on service status for Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "التواصل مع مستشار الصيانة" : "Chat with Service Advisor"}</span>
            </a>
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
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
                <FaExchangeAlt className="text-lg" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-950">
                  {lang === "ar" ? "خدمة الاستلام والتسليم" : "Pick-up & Drop-off Service"}
                </h3>
                <p className="text-xs text-gray-500">
                  {lang === "ar" ? "خدمة سائق لمركبتك من وإلى مركز الخدمة" : "Chauffeur service for your vehicle"}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${isBMW ? "9718002462" : "97180043359"}?text=${encodeURIComponent(
                `Hello AGMC, I would like to book a Chauffeur Pick-up & Drop-off service for Plate: ${plateNo}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <FaWhatsapp className="text-base" />
              <span>{lang === "ar" ? "حجز خدمة السائق عبر واتساب" : "Book Chauffeur via WhatsApp"}</span>
            </a>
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
      {/* Back to Options Link */}
      <div>
        <button
          type="button"
          onClick={() => setServiceViewMode("options")}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-100 active:scale-95 text-xs font-semibold text-gray-800 shadow-2xs transition-all cursor-pointer select-none"
        >
          <FaArrowLeft className="text-[11px] text-gray-600" />
          <span>Go Back</span>
        </button>
      </div>

      {/* Title & Customer Greeting */}
      <div>
        <h2 className="text-xl font-bold text-gray-950">
          {lang === "ar" ? "احجز موعد صيانتك" : "Book your service"}
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          {customerFirstName ? `${lang === "ar" ? "عزيزي" : "Dear"} ${customerFirstName}, ` : ""}
          {lang === "ar"
            ? "لقد قمنا بتعبئة البيانات المسجلة لديك بناءً على رقم هاتفك."
            : "We've filled in what we know based on your phone number."}
        </p>
      </div>

      {bookingError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
          {bookingError}
        </div>
      )}

      {/* Customer & Vehicle Card */}
      <div className="bg-gray-100/80 rounded-2xl p-3.5 border border-gray-200/90 space-y-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3 flex items-center gap-3 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-700 text-xl shrink-0">
            <FaCarSide />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm text-gray-950 truncate">
              {isBMW ? "BMW 7-Series" : "Geely COOLRAY"}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="px-2 py-0.5 border border-gray-900 rounded-md font-mono text-xs font-bold text-gray-900 bg-white">
                Dubai {plateNo}
              </span>
              <span className="text-xs text-gray-500 font-medium">18,500 km</span>
            </div>
            <div className="mt-1.5 inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
              {lang === "ar" ? "باقة الصيانة سارية حتى 2028" : "Service Inclusive until Mar 2028"}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleBookingSubmit} className="space-y-4">
        {/* Branch Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-900 flex items-center">
            <span>{lang === "ar" ? "مركز الخدمة" : "Dealership Location"}</span>
            <span className="text-rose-500 ml-1">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {branches.map((b) => {
              const isSelected = dealershipId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setDealershipId(b.id)}
                  className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-gray-50 border-gray-900 shadow-xs"
                      : "bg-white border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="font-bold text-xs text-gray-900">{b.name}</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">{b.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Calendar Picker */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-900 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <FaCalendarAlt className="text-gray-500" />
              <span>{lang === "ar" ? "تاريخ الموعد" : "Appointment Date"}</span>
              <span className="text-rose-500">*</span>
            </span>
            {selectedDate && (
              <span className="text-[11px] font-semibold text-gray-600 font-mono">
                {selectedDate}
              </span>
            )}
          </label>
          <InteractiveTouchCalendar
            availableDates={availableDates}
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate(d)}
            lang={lang}
          />
        </div>

        {/* Time Slot Picker */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-gray-900 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <FaClock className="text-gray-500" />
              <span>{lang === "ar" ? "وقت التسليم" : "Drop-off Time"}</span>
              <span className="text-rose-500">*</span>
            </span>
            {selectedSlot && (
              <span className="text-[11px] font-semibold text-gray-600 font-mono">
                {formatSlotDisplay(selectedSlot)}
              </span>
            )}
          </label>

          {/* Time Period Tabs */}
          <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200">
            <button
              type="button"
              onClick={() => setTimePeriod("morning")}
              className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                timePeriod === "morning"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <FaSun className="text-[10px]" />
              <span>{lang === "ar" ? "الصباح" : "Morning"}</span>
            </button>
            <button
              type="button"
              onClick={() => setTimePeriod("afternoon")}
              className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                timePeriod === "afternoon"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <FaCloudSun className="text-[10px]" />
              <span>{lang === "ar" ? "بعد الظهر" : "Afternoon"}</span>
            </button>
            <button
              type="button"
              onClick={() => setTimePeriod("evening")}
              className={`flex-1 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${
                timePeriod === "evening"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <FaMoon className="text-[10px]" />
              <span>{lang === "ar" ? "المساء" : "Evening"}</span>
            </button>
          </div>

          {/* Slots Grid */}
          {loadingSlots ? (
            <div className="py-6 text-center text-xs text-gray-500 flex items-center justify-center gap-2">
              <FaSpinner className="animate-spin text-sm" />
              <span>{lang === "ar" ? "جاري تحميل الأوقات المتاحة..." : "Loading available slots..."}</span>
            </div>
          ) : currentPeriodSlots.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto p-1">
              {currentPeriodSlots.map((slot, idx) => {
                const isSelected = selectedSlot === slot;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`py-2 px-1 rounded-xl text-xs font-mono font-semibold border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-black text-white border-black shadow-xs scale-102"
                        : "bg-white text-gray-800 border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    {formatSlotDisplay(slot)}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-4 text-center text-xs text-gray-400">
              {lang === "ar"
                ? "لا توجد أوقات متاحة في هذه الفترة، يرجى اختيار فترة أخرى أو تاريخ آخر."
                : "No slots available in this period. Please try another period or date."}
            </div>
          )}
        </div>

        {/* Technician Notes Toggle */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowNotes(!showNotes)}
            className="text-xs font-bold text-gray-700 hover:text-black cursor-pointer"
          >
            {showNotes
              ? lang === "ar"
                ? "- إخفاء ملاحظات الفني"
                : "- Hide details for the technician"
              : lang === "ar"
              ? "+ إضافة تفاصيل أو ملاحظات لفني الصيانة"
              : "+ Add details for the technician"}
          </button>
          {showNotes && (
            <textarea
              rows={2}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder={
                lang === "ar"
                  ? "أضف أي طلبات أو ملاحظات خاصة بالصيانة..."
                  : "Add any specific requests or observations for the technician..."
              }
              className="mt-2 w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:outline-none resize-none"
            />
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting || !selectedDate || !selectedSlot}
          className="w-full h-11 bg-gray-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <>
              <FaSpinner className="animate-spin text-sm" />
              <span>{lang === "ar" ? "جاري تأكيد الحجز..." : "Confirming booking..."}</span>
            </>
          ) : (
            <span>{lang === "ar" ? "تأكيد الحجز" : "Confirm booking"}</span>
          )}
        </button>
      </form>
    </div>
  );
}

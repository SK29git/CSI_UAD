import React, { useState, useEffect } from "react";
import { useCustomer } from "../context/CustomerContext";
import {
  createServiceRequestNotes,
  createDirectServiceRequestNotes,
  generateZofeurToken,
  createZofeurVendorBooking
} from "../utils/api";
import { WHO_PROMPTED_OPTIONS } from "./SalesCreateTaskView";
import {
  FaWrench,
  FaFileAlt,
  FaPaperPlane,
  FaSpinner,
  FaExclamationCircle,
  FaBuilding,
  FaUserCheck,
  FaIdCard,
  FaCodeBranch,
  FaListUl,
  FaCar,
  FaCarSide,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaHashtag,
  FaSyncAlt,
  FaCheckCircle,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaBullhorn,
} from "react-icons/fa";

export const SERVICE_REQUEST_REFERENCES = [
  { type: "IPE", label: "Inbound Parts Enq." },
  { type: "CMO", label: "Inbound other service Enq." },
  { type: "CMQ", label: "Inbound Quote - No Booking" },
  { type: "CALL0001", label: "Connected Drive" },
  { type: "CALL0002", label: "Service Contract" },
  { type: "CDRN", label: "CD Motorshow Renewal" },
  { type: "Z0000142", label: "A/C System Heath Check" },
  { type: "Z0000149", label: "Zofeur Pick Up / Drop Off" },
  { type: "DSCi", label: "DSCi Campaigns" },
];

export const INEOS_SERVICE_REQUEST_REFERENCES = [
  { type: "IPE", label: "Inbound Parts Enq." },
  { type: "CMO", label: "Inbound other service Enq." },
  { type: "CMQ", label: "Inbound Quote - No Booking" },
  { type: "ES3", label: "Recovery AGMC" },
  { type: "ES5", label: "Service mobile inprogress" },
  { type: "ES9", label: "Recovery AAA" },
  { type: "CALL0001", label: "Connected Drive" },
  { type: "CALL0002", label: "Service Contract" },
  { type: "CDRN", label: "CD Motorshow Renewal" },
  { type: "Z0000142", label: "A/C System Heath Check" },
];

export const BREAKDOWN_REFERENCES = [
  { type: "ES5", label: "Send BMW Technician" },
  { type: "ES9", label: "Recovery 3rd Party" },
  { type: "ES3", label: "Recovery AGMC" },
];

export const ZOFEUR_REFERENCES = [
  { type: "Z0000149", label: "Zofeur Pick Up / Drop Off" },
];

export default function CreateServiceView({ mode = "other_request" }) {
  const isZofeur = mode === "zofeur";
  const isBreakdown = mode === "breakdown";
  const title = isZofeur ? "Zofeur" : isBreakdown ? "Breakdown" : "Other Request";
  const {
    customer,
    currentGroup,
    group: contextGroup,
    getFormattedName,
    selectedVin,
    vehicleDetails,
    vehicles,
    currentMobile,
    showToast,
  } = useCustomer();

  // Prefilled customer details
  const group =
    contextGroup ||
    currentGroup ||
    customer?.keyloopGroup ||
    customer?.group ||
    new URLSearchParams(window.location.search).get("group") ||
    "BMW";

  const isIneos = String(group).trim().toUpperCase() === "INEOS";
  const isGeely = String(group).trim().toUpperCase().includes("GEELY");
  const activeReferences = isZofeur
    ? ZOFEUR_REFERENCES
    : isBreakdown
      ? BREAKDOWN_REFERENCES
      : isIneos || isGeely
        ? INEOS_SERVICE_REQUEST_REFERENCES
        : SERVICE_REQUEST_REFERENCES;

  const customerId =
    customer?.customerNumber || customer?.id || customer?.customerId || "";

  // Properly retrieve customer name using getFormattedName() or fallback fields
  const formattedName = getFormattedName ? getFormattedName() : "";
  const customerName =
    formattedName && formattedName !== "N/A" && formattedName !== "Unknown"
      ? formattedName
      : customer?.fullName ||
        [customer?.firstName, customer?.surname].filter(Boolean).join(" ") ||
        customer?.name ||
        customer?.customerName ||
        "";

  const rawBranchCode =
    customer?.branchCode || customer?.branch || customer?.branch_code || "10";
  const branchCode =
    isIneos && (String(rawBranchCode).trim() === "210" || String(rawBranchCode).trim() === "410")
      ? "10"
      : rawBranchCode;

  const advisorId =
    customer?.salesExecutiveId ||
    customer?.advisorId ||
    customer?.serviceAdvisorId ||
    null;

  // Editable fields state
  const [selectedReferences, setSelectedReferences] = useState(() => {
    if (isZofeur) return ["Z0000149"];
    return [];
  });
  const [notes, setNotes] = useState("");
  const [whoPrompted, setWhoPrompted] = useState("CALLCENT");

  const toggleReference = (type) => {
    setSelectedReferences((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  // Helper to extract clean mobile without country prefix
  const getCleanMobile = () => {
    const raw =
      currentMobile ||
      customer?.mobileRaw ||
      customer?.mobile ||
      customer?.mobilePhone ||
      customer?.phone ||
      new URLSearchParams(window.location.search).get("mobile") ||
      "";
    const digits = String(raw).replace(/\D/g, "");
    if (digits.startsWith("971")) return digits.slice(3);
    if (digits.startsWith("0")) return digits.slice(1);
    return digits;
  };

  // Helper to generate fresh random 6-digit booking ID for Zofeur
  const generateNewBookingId = () => Math.floor(100000 + Math.random() * 900000);

  // For breakdown mode: toggle to enable/disable Zofeur Pick Up / Drop Off
  const [breakdownZofeurEnabled, setBreakdownZofeurEnabled] = useState(false);
  const shouldIncludeZofeur = isZofeur || (isBreakdown && breakdownZofeurEnabled);

  // Breakdown & Zofeur fields
  const [zofeurCountryCode, setZofeurCountryCode] = useState("+971");
  const [zofeurPhoneNo, setZofeurPhoneNo] = useState(getCleanMobile);
  const [zofeurChassis, setZofeurChassis] = useState(() => {
    return selectedVin || vehicleDetails?.vin || vehicles?.[0]?.vin || customer?.vin || "";
  });
  const [zofeurPlate, setZofeurPlate] = useState(() => {
    return vehicleDetails?.registrationNumber || vehicles?.[0]?.registrationNumber || customer?.plateNumber || customer?.licensePlate || "";
  });
  const [zofeurBookingId, setZofeurBookingId] = useState(generateNewBookingId);

  // Address fields for Zofeur
  const [zofeurPickupAddress, setZofeurPickupAddress] = useState(() => {
    return customer?.address || customer?.street || "";
  });
  const [zofeurDropoffAddress, setZofeurDropoffAddress] = useState("");

  // Latitudes and longitudes - kept blank for agent to input
  const [zofeurPickupLat, setZofeurPickupLat] = useState("");
  const [zofeurPickupLong, setZofeurPickupLong] = useState("");
  const [zofeurDropoffLat, setZofeurDropoffLat] = useState("");
  const [zofeurDropoffLong, setZofeurDropoffLong] = useState("");

  // Copy feedback state for toast ride ID
  const [copiedField, setCopiedField] = useState(null);

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    try {
      navigator.clipboard.writeText(String(text));
      setCopiedField(fieldName);
      setTimeout(() => {
        setCopiedField(null);
      }, 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  // Keep fields synced when customer/vehicle loads
  useEffect(() => {
    const cleanPhone = getCleanMobile();
    if (cleanPhone) {
      setZofeurPhoneNo(cleanPhone);
    }
    const vin = selectedVin || vehicleDetails?.vin || vehicles?.[0]?.vin || customer?.vin || "";
    if (vin) {
      setZofeurChassis(vin);
    }
    const plate = vehicleDetails?.registrationNumber || vehicles?.[0]?.registrationNumber || customer?.plateNumber || customer?.licensePlate || "";
    if (plate) {
      setZofeurPlate(plate);
    }
    const addr = customer?.address || customer?.street || "";
    if (addr && !zofeurPickupAddress) {
      setZofeurPickupAddress(addr);
    }
  }, [customer, currentMobile, selectedVin, vehicleDetails, vehicles]);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);

    if (!isZofeur && selectedReferences.length === 0) {
      setToast({
        isError: true,
        message: "Please select at least one Reference.",
      });
      return;
    }

    if (!isZofeur && !notes.trim()) {
      setToast({
        isError: true,
        message: "Please enter notes for the service request.",
      });
      return;
    }

    if (shouldIncludeZofeur) {
      if (!String(zofeurPhoneNo).trim()) {
        setToast({
          isError: true,
          message: "Phone number is required for Zofeur ride booking.",
        });
        return;
      }
      if (!String(zofeurChassis).trim()) {
        setToast({
          isError: true,
          message: "Chassis number (VIN) is required for Zofeur ride booking.",
        });
        return;
      }
      if (!String(zofeurPlate).trim()) {
        setToast({
          isError: true,
          message: "License plate number is required for Zofeur ride booking.",
        });
        return;
      }
      if (!String(zofeurPickupAddress).trim()) {
        setToast({
          isError: true,
          message: "Pickup address is required for Zofeur ride booking.",
        });
        return;
      }
      if (!String(zofeurDropoffAddress).trim()) {
        setToast({
          isError: true,
          message: "Dropoff address is required for Zofeur ride booking.",
        });
        return;
      }
      if (!String(zofeurPickupLat).trim() || isNaN(parseFloat(zofeurPickupLat))) {
        setToast({
          isError: true,
          message: "Please enter a valid Pickup Latitude.",
        });
        return;
      }
      if (!String(zofeurPickupLong).trim() || isNaN(parseFloat(zofeurPickupLong))) {
        setToast({
          isError: true,
          message: "Please enter a valid Pickup Longitude.",
        });
        return;
      }
      if (!String(zofeurDropoffLat).trim() || isNaN(parseFloat(zofeurDropoffLat))) {
        setToast({
          isError: true,
          message: "Please enter a valid Dropoff Latitude.",
        });
        return;
      }
      if (!String(zofeurDropoffLong).trim() || isNaN(parseFloat(zofeurDropoffLong))) {
        setToast({
          isError: true,
          message: "Please enter a valid Dropoff Longitude.",
        });
        return;
      }
      if (!zofeurBookingId) {
        setToast({
          isError: true,
          message: "A unique booking ID is required.",
        });
        return;
      }
    }

    if (isBreakdown && !shouldIncludeZofeur) {
      if (!String(zofeurPhoneNo).trim()) {
        setToast({
          isError: true,
          message: "Phone number is required for breakdown recovery.",
        });
        return;
      }
      if (!String(zofeurChassis).trim()) {
        setToast({
          isError: true,
          message: "Chassis number (VIN) is required for breakdown recovery.",
        });
        return;
      }
      if (!String(zofeurPlate).trim()) {
        setToast({
          isError: true,
          message: "License plate number is required for breakdown recovery.",
        });
        return;
      }
    }

    setIsSubmitting(true);
    setIsProcessing(true);

    try {
      // 1. Submit Keyloop Service Request Notes (optional/informational if in zofeur mode)
      const primaryEventType = selectedReferences[0] || (isZofeur ? "Z0000149" : isBreakdown ? "ES5" : "IPE");
      const additionalEventTypes = selectedReferences.slice(1);

      const notesPromise = (async () => {
        if (isZofeur && !customerId) {
          return { ok: true };
        }
        try {
          const formattedNotes = isZofeur
            ? `[Zofeur Booking #${zofeurBookingId}] Plate: ${zofeurPlate || "N/A"} | VIN: ${zofeurChassis || "N/A"} | Pickup: ${zofeurPickupAddress} | Dropoff: ${zofeurDropoffAddress}`
            : isBreakdown 
              ? (breakdownZofeurEnabled
                  ? `[Breakdown + Zofeur Booking #${zofeurBookingId}] Plate: ${zofeurPlate || "N/A"} | VIN: ${zofeurChassis || "N/A"} | Mobile: ${zofeurPhoneNo || "N/A"} | Pickup: ${zofeurPickupAddress} | Dropoff: ${zofeurDropoffAddress}. ${notes.trim()}`
                  : `[Breakdown] Plate: ${zofeurPlate || "N/A"} | VIN: ${zofeurChassis || "N/A"} | Mobile: ${zofeurPhoneNo || "N/A"}. ${notes.trim()}`)
              : notes.trim();

          const commonPayload = {
            group: group,
            customerId: customerId,
            customerName: customerName,
            eventType: primaryEventType,
            eventTypes: additionalEventTypes,
            branchCode: branchCode,
            salesExecutiveId: advisorId || (isIneos ? "kunnath" : "pattepu"),
            notes: formattedNotes,
          };

          const rpaNotesPayload = isIneos
            ? {
                group: group,
                customerId: customerId,
                customerName: customerName,
                eventTypes: selectedReferences,
                branchCode: branchCode,
                salesExecutiveId: advisorId || "kunnath",
                whoPrompted: whoPrompted || "CALLCENT",
                notes: formattedNotes,
              }
            : commonPayload;

          if (isBreakdown || !isZofeur) {
            if (isIneos) {
              // For Ineos: only trigger Keyloop Intake RPA API (skip POST /api/v1/service-request-notes)
              const intakeData = await createServiceRequestNotes(rpaNotesPayload);
              const refId = intakeData?.taskId || `GEN-${Date.now().toString().slice(-6)}`;
              return {
                ok: true,
                reference: refId,
                taskId: intakeData?.taskId || null,
                directData: null,
                intakeData,
              };
            }

            // For BMW / other groups: trigger BOTH APIs together on submit:
            // 1. Direct v1 REST API: POST /api/v1/service-request-notes
            // 2. Keyloop Intake RPA API: POST /api/intake/cases (caseType: 'CREATE_SERVICE_REQUEST_NOTES')
            const [directRes, intakeRes] = await Promise.allSettled([
              createDirectServiceRequestNotes(commonPayload),
              createServiceRequestNotes(rpaNotesPayload),
            ]);

            const directData = directRes.status === "fulfilled" ? directRes.value : null;
            const intakeData = intakeRes.status === "fulfilled" ? intakeRes.value : null;

            if (!directData && !intakeData) {
              const err = directRes.reason || intakeRes.reason || new Error("Failed to submit service request notes.");
              throw err;
            }

            const refId = directData?.reference || intakeData?.taskId || `GEN-${Date.now().toString().slice(-6)}`;
            const rpaTaskId = intakeData?.taskId || null;

            return {
              ok: true,
              reference: refId,
              taskId: rpaTaskId,
              directData,
              intakeData,
            };
          }

          return await createServiceRequestNotes({
            ...commonPayload,
            notes: `[Zofeur Booking #${zofeurBookingId}] Plate: ${zofeurPlate || "N/A"} | VIN: ${zofeurChassis || "N/A"} | Pickup: ${zofeurPickupAddress} | Dropoff: ${zofeurDropoffAddress}`,
          });
        } catch (err) {
          if (isZofeur) {
            console.warn("Keyloop service notes submission skipped/failed for Zofeur booking:", err);
            return { ok: true, optionalError: err };
          }
          throw err;
        }
      })();

      // 2. Submit Zofeur Recovery / Ride Dispatch if mode is zofeur OR (isBreakdown && breakdownZofeurEnabled)
      let zofeurPromise = Promise.resolve(null);
      if (shouldIncludeZofeur) {
        zofeurPromise = (async () => {
          // A. Generate Bearer Token via POST https://api.zofeur.app/api/v1/auth/generate-token
          const tokenRes = await generateZofeurToken();
          if (!tokenRes || !tokenRes.ok || !tokenRes.token) {
            throw new Error(tokenRes?.error || "Failed to generate Zofeur auth token");
          }

          // B. Create Vendor Booking via POST https://api.zofeur.app/api/v1/booking/vendor/AGMC%20Call%20Center/create
          const payload = {
            phone_no: String(zofeurPhoneNo).trim(),
            country_code: String(zofeurCountryCode).trim() || "+971",
            full_name: String(customerName || customer?.name || customer?.fullName || "Customer").trim(),
            pickup_address: String(zofeurPickupAddress).trim(),
            dropoff_address: String(zofeurDropoffAddress).trim(),
            pickup_lat: parseFloat(zofeurPickupLat),
            pickup_long: parseFloat(zofeurPickupLong),
            dropoff_lat: parseFloat(zofeurDropoffLat),
            dropoff_long: parseFloat(zofeurDropoffLong),
            booking_id: parseInt(zofeurBookingId, 10),
            ride_custom_field: {
              "0": String(zofeurChassis).trim(),
              "1": String(zofeurPlate).trim(),
            },
          };

          const zRes = await createZofeurVendorBooking(payload, tokenRes.token);
          if (!zRes.ok) {
            const errDetail =
              zRes.data?.message ||
              zRes.data?.msg ||
              zRes.error ||
              "Zofeur booking request rejected";
            throw new Error(`Zofeur Error: ${errDetail}`);
          }
          return zRes;
        })();
      }

      // Execute APIs in parallel
      const [notesResult, zofeurResult] = await Promise.all([
        notesPromise,
        zofeurPromise,
      ]);

      const isNotesError = notesResult && notesResult.ok === false;
      if (isNotesError) {
        throw new Error(
          notesResult?.error ||
            notesResult?.errorMessage ||
            "Failed to submit service request notes to Keyloop.",
        );
      }

      // Extract rideid from Zofeur 200 response if zofeur mode
      const rawRideId =
        zofeurResult?.data?.data?.rideid ??
        zofeurResult?.data?.rideid ??
        zofeurResult?.data?.data?.ride_id ??
        zofeurResult?.data?.ride_id ??
        zofeurResult?.data?.data?.rideId ??
        zofeurResult?.data?.rideId ??
        zofeurResult?.data?.data?.id ??
        zofeurResult?.data?.id ??
        null;

      // Succeeded
      const ref = notesResult?.reference || notesResult?.data?.reference || null;
      const rpaTaskId = notesResult?.taskId || null;

      setToast({
        isError: false,
        message: isZofeur
          ? (rawRideId
              ? "Zofeur ride created successfully!"
              : `Zofeur ride booking #${zofeurBookingId} created successfully!`)
          : isBreakdown
            ? (breakdownZofeurEnabled && rawRideId
                ? `Breakdown request & Zofeur ride #${rawRideId} dispatched successfully!`
                : "Breakdown service request submitted successfully!")
            : "Service request notes submitted successfully!",
        reference: ref,
        taskId: rpaTaskId,
        rideId: rawRideId,
        bookingId: shouldIncludeZofeur ? zofeurBookingId : null,
      });

      setNotes("");
      if (!isZofeur) {
        setSelectedReferences([]);
      }
      // Immediately regenerate a new unique booking ID for the next submission
      setZofeurBookingId(generateNewBookingId());

      setTimeout(() => {
        setIsProcessing(false);
        setIsSubmitting(false);
      }, 1500);
    } catch (err) {
      console.error("Error submitting service request:", err);
      setIsSubmitting(false);
      setIsProcessing(false);
      setToast({
        isError: true,
        message: err?.message || "An unexpected error occurred while submitting.",
      });
    }
  };

  return (
    <div className="bg-white rounded-xl p-2.5 sm:p-4 shadow-xs border border-slate-200/90 flex flex-col gap-3 text-xs transition-all w-full">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center text-xs shadow-xs shrink-0">
            {isZofeur ? <FaCarSide /> : <FaWrench />}
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 leading-tight">
              {title}
            </h2>
            <p className="text-[10px] text-gray-400 font-medium">
              {isZofeur
                ? `Dispatch Zofeur driver & ride for `
                : `Create ${title.toLowerCase()} notes for `}
              <span className="font-semibold text-gray-700">
                {customerName ||
                  (customerId ? `Customer #${customerId}` : "Customer")}
              </span>
            </p>
          </div>
        </div>

        {/* Right Action / Group Badge */}
        {isZofeur ? (
          <a
            href="https://b2b.zofeur.app/admin/signin"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-blue-600 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
            title="Open Zofeur Portal in a new tab"
          >
            <span>Zofeur</span>
            <FaExternalLinkAlt className="text-[10px]" />
          </a>
        ) : (
          <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
            <span className="text-[10px] text-gray-500 font-medium">
              Group : <span className="font-bold text-gray-700">{group}</span> |{" "}
              <span className="font-bold text-gray-700">
                {customerId ? `Customer #${customerId}` : "Service"}
              </span>
            </span>
            <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 shadow-2xs shrink-0">
              <FaCar className="text-[10px]" />
            </div>
          </div>
        )}
      </div>

      {/* Inline Toast Banner (Matching Complaint View) */}
      {toast && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl flex items-center justify-between gap-2.5 shadow-xs border animate-fadeIn ${
            toast.isError
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-2xs shrink-0 ${
                toast.isError ? "bg-rose-500" : "bg-emerald-600"
              }`}
            >
              {toast.isError ? "✕" : "✓"}
            </div>
            <div>
              <h4 className="font-bold text-xs leading-tight">{toast.message}</h4>
              {!toast.isError && (toast.reference || toast.taskId || toast.rideId || toast.bookingId) && (
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  {toast.reference && (
                    <div className="text-[11px] text-emerald-800 font-medium flex items-center gap-1.5">
                      <span>Task ID / Reference:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-950 bg-emerald-100/90 px-1.5 py-0.5 rounded border border-emerald-300">
                        <span>{toast.reference}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.reference, "reference")}
                          className="hover:text-emerald-700 text-emerald-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "reference" ? "Copied!" : "Copy Task ID"}
                        >
                          {copiedField === "reference" ? (
                            <FaCheck className="text-[10px] text-emerald-700" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                      {copiedField === "reference" && (
                        <span className="text-[10px] font-bold text-emerald-700">Copied!</span>
                      )}
                    </div>
                  )}

                  {toast.taskId && toast.taskId !== toast.reference && (
                    <div className="text-[11px] text-blue-900 font-medium flex items-center gap-1.5">
                      <span>RPA Task ID:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-950 bg-blue-100/90 px-1.5 py-0.5 rounded border border-blue-300">
                        <span>{toast.taskId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.taskId, "taskId")}
                          className="hover:text-blue-700 text-blue-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "taskId" ? "Copied!" : "Copy Task ID"}
                        >
                          {copiedField === "taskId" ? (
                            <FaCheck className="text-[10px] text-blue-700" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                      {copiedField === "taskId" && (
                        <span className="text-[10px] font-bold text-blue-700">Copied!</span>
                      )}
                    </div>
                  )}

                  {toast.rideId && (
                    <div className="text-[11px] text-indigo-900 font-medium flex items-center gap-1.5">
                      <span>Zofeur Ride ID:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-indigo-950 bg-indigo-100/90 px-1.5 py-0.5 rounded border border-indigo-300">
                        <span>{toast.rideId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.rideId, "rideId")}
                          className="hover:text-indigo-700 text-indigo-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "rideId" ? "Copied!" : "Copy Ride ID"}
                        >
                          {copiedField === "rideId" ? (
                            <FaCheck className="text-[10px] text-indigo-700" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                      {copiedField === "rideId" && (
                        <span className="text-[10px] font-bold text-indigo-700">Copied!</span>
                      )}
                    </div>
                  )}

                  {toast.bookingId && (
                    <div className="text-[11px] text-blue-900 font-medium flex items-center gap-1.5">
                      <span>Booking ID:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-950 bg-blue-100/90 px-1.5 py-0.5 rounded border border-blue-300">
                        <span>#{toast.bookingId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.bookingId, "bookingId")}
                          className="hover:text-blue-700 text-blue-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "bookingId" ? "Copied!" : "Copy Booking ID"}
                        >
                          {copiedField === "bookingId" ? (
                            <FaCheck className="text-[10px] text-emerald-600" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                      {copiedField === "bookingId" && (
                        <span className="text-[10px] font-bold text-blue-700">Copied!</span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-600 text-xs font-bold p-1 rounded cursor-pointer self-start"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Form: 3x3 Grid Layout */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* For Zofeur: ONLY Customer Name (no Customer ID, Group, or Branch) */}
          {isZofeur ? (
            <>
              {/* 1. Customer Full Name */}
              <div className="col-span-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Customer Full Name
                </label>
                <div className="w-full h-8 px-2 bg-slate-50 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaUserCheck />
                  </div>
                  <input
                    type="text"
                    value={customerName}
                    disabled
                    readOnly
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* 2. Mobile Number */}
              <div className="col-span-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Mobile Number <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaPhoneAlt />
                  </div>
                  <span className="text-xs font-semibold text-gray-400 mr-1 select-none">+971</span>
                  <input
                    type="text"
                    value={zofeurPhoneNo}
                    onChange={(e) => setZofeurPhoneNo(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="e.g. 504321353"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 3. Chassis Number (VIN) */}
              <div className="col-span-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Chassis Number (VIN) <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaCar />
                  </div>
                  <input
                    type="text"
                    value={zofeurChassis}
                    onChange={(e) => setZofeurChassis(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter chassis / VIN..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs uppercase"
                  />
                </div>
              </div>

              {/* 4. Plate Number */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Plate Number <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaHashtag />
                  </div>
                  <input
                    type="text"
                    value={zofeurPlate}
                    onChange={(e) => setZofeurPlate(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter plate number..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs uppercase"
                  />
                </div>
              </div>

              {/* 5. Booking ID */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    Booking ID <span className="text-rose-500 font-bold">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setZofeurBookingId(generateNewBookingId())}
                    disabled={isSubmitting}
                    title="Generate new unique booking ID"
                    className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-0.5 cursor-pointer"
                  >
                    <FaSyncAlt className="text-[9px]" /> New
                  </button>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaHashtag />
                  </div>
                  <input
                    type="number"
                    value={zofeurBookingId}
                    onChange={(e) => setZofeurBookingId(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="e.g. 170552"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 6. Pickup Address */}
              <div className="col-span-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Pickup Address <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={zofeurPickupAddress}
                    onChange={(e) => setZofeurPickupAddress(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter pickup address / landmark..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 7. Dropoff Address */}
              <div className="col-span-1 sm:col-span-2">
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Dropoff Address <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                    <FaBuilding />
                  </div>
                  <input
                    type="text"
                    value={zofeurDropoffAddress}
                    onChange={(e) => setZofeurDropoffAddress(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter dropoff destination / workshop..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 8. Pickup Latitude */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Pickup Latitude <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={zofeurPickupLat}
                    onChange={(e) => setZofeurPickupLat(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter pickup latitude..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 9. Pickup Longitude */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Pickup Longitude <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={zofeurPickupLong}
                    onChange={(e) => setZofeurPickupLong(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter pickup longitude..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 10. Dropoff Latitude */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Dropoff Latitude <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={zofeurDropoffLat}
                    onChange={(e) => setZofeurDropoffLat(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter dropoff latitude..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                  />
                </div>
              </div>

              {/* 11. Dropoff Longitude */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Dropoff Longitude <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={zofeurDropoffLong}
                    onChange={(e) => setZofeurDropoffLong(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Enter dropoff longitude..."
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Other Request & Breakdown standard header fields */}
              {/* 1. Customer Name */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Customer Name
                </label>
                <div className="w-full h-8 px-2 bg-slate-50 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaUserCheck />
                  </div>
                  <input
                    type="text"
                    value={customerName}
                    disabled
                    readOnly
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* 2. Customer ID */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Customer ID
                </label>
                <div className="w-full h-8 px-2 bg-slate-50 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaIdCard />
                  </div>
                  <input
                    type="text"
                    value={customerId}
                    disabled
                    readOnly
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs font-mono cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* 3. Group */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Group
                </label>
                <div className="w-full h-8 px-2 bg-slate-50 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaBuilding />
                  </div>
                  <input
                    type="text"
                    value={group}
                    disabled
                    readOnly
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* 4. Branch Code */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Branch Code
                </label>
                <div className="w-full h-8 px-2 bg-slate-50 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaCodeBranch />
                  </div>
                  <input
                    type="text"
                    value={branchCode}
                    disabled
                    readOnly
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs font-mono cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* 5. Who Prompted (Ineos Other Request) */}
              {isIneos && !isBreakdown && (
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Who Prompted <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaBullhorn />
                    </div>
                    <select
                      value={whoPrompted}
                      onChange={(e) => setWhoPrompted(e.target.value)}
                      disabled={isSubmitting}
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer"
                    >
                      {WHO_PROMPTED_OPTIONS.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.description}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Breakdown specific fields in the same grid */}
              {isBreakdown && (
                <div className="col-span-1 sm:col-span-2 lg:col-span-1">
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Mobile Number <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaPhoneAlt />
                    </div>
                    <span className="text-xs font-semibold text-gray-400 mr-1 select-none">+971</span>
                    <input
                      type="text"
                      value={zofeurPhoneNo}
                      onChange={(e) => setZofeurPhoneNo(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 504321353"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Reference Selection - Multi-Select Checkboxes (Hidden for Zofeur) */}
        {!isZofeur && (
          <div className="w-full bg-slate-50/60 p-3 rounded-xl border border-slate-200/90 flex flex-col gap-2">
            <div className="flex items-center justify-between flex-wrap gap-2 pb-1.5 border-b border-slate-200/60">
              <label className="text-[11px] font-bold text-gray-800 flex items-center gap-1.5">
                <FaListUl className="text-blue-500 text-[11px]" />
                <span>Reference Types</span>
                <span className="text-rose-500 font-bold">*</span>
                <span className="text-[10px] font-normal text-gray-500">
                  (Select one or multiple)
                </span>
              </label>

              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${
                    selectedReferences.length > 0
                      ? "bg-blue-100 text-blue-800 border-blue-200"
                      : "bg-gray-100 text-gray-500 border-gray-200"
                  }`}
                >
                  {selectedReferences.length} Selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      selectedReferences.length ===
                      activeReferences.length
                    ) {
                      setSelectedReferences([]);
                    } else {
                      setSelectedReferences(
                        activeReferences.map((r) => r.type),
                      );
                    }
                  }}
                  disabled={isSubmitting}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline disabled:opacity-50"
                >
                  {selectedReferences.length === activeReferences.length
                    ? "Deselect All"
                    : "Select All"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-0.5">
              {activeReferences.map((item) => {
                const isChecked = selectedReferences.includes(item.type);
                return (
                  <label
                    key={item.type}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer text-xs select-none ${
                      isChecked
                        ? "bg-blue-50/80 border-blue-400 text-blue-950 font-semibold shadow-2xs ring-1 ring-blue-300"
                        : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 text-gray-700 font-medium"
                    }`}
                  >
                    <input
                      type="checkbox"
                      value={item.type}
                      checked={isChecked}
                      onChange={() => toggleReference(item.type)}
                      disabled={isSubmitting}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-gray-300 cursor-pointer accent-blue-600 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="truncate block">{item.label}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Breakdown Zofeur Pick Up / Drop Off Dispatch Toggle Card */}
        {isBreakdown && (
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              breakdownZofeurEnabled
                ? "bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white border-blue-300 shadow-xs"
                : "bg-slate-50/70 border-slate-200/90"
            }`}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shadow-2xs shrink-0 transition-colors ${
                    breakdownZofeurEnabled
                      ? "bg-blue-600 text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  <FaCarSide />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-xs text-gray-900 leading-tight">
                      Zofeur Pick Up / Drop Off
                    </h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        breakdownZofeurEnabled
                          ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                          : "bg-slate-200 text-slate-600 border-slate-300"
                      }`}
                    >
                      {breakdownZofeurEnabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                    {breakdownZofeurEnabled
                      ? "Zofeur ride dispatch active. Enter pickup & dropoff coordinates below to book with Zofeur."
                      : "Enable this toggle if a Zofeur recovery ride needs to be dispatched for this breakdown."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setBreakdownZofeurEnabled(!breakdownZofeurEnabled)
                  }
                  disabled={isSubmitting}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                    breakdownZofeurEnabled
                      ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white"
                      : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-300"
                  }`}
                >
                  {breakdownZofeurEnabled ? (
                    <>
                      <FaCheck className="text-[10px]" />
                      <span>Zofeur Enabled (Click to Disable)</span>
                    </>
                  ) : (
                    <>
                      <FaCarSide className="text-xs text-blue-600" />
                      <span>Enable Zofeur Booking</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Expanded Zofeur Parameter Fields when enabled */}
            {breakdownZofeurEnabled && (
              <div className="mt-3 pt-3 border-t border-blue-200/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 animate-fadeIn">
                {/* 1. Chassis Number (VIN) */}
                <div className="col-span-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Chassis Number (VIN) <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaCar />
                    </div>
                    <input
                      type="text"
                      value={zofeurChassis}
                      onChange={(e) => setZofeurChassis(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Enter chassis / VIN..."
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs uppercase"
                    />
                  </div>
                </div>

                {/* 2. Plate Number */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Plate Number <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaHashtag />
                    </div>
                    <input
                      type="text"
                      value={zofeurPlate}
                      onChange={(e) => setZofeurPlate(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Enter plate number..."
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs uppercase"
                    />
                  </div>
                </div>

                {/* 3. Booking ID */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      Booking ID <span className="text-rose-500 font-bold">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZofeurBookingId(generateNewBookingId())
                      }
                      disabled={isSubmitting}
                      title="Generate new unique booking ID"
                      className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-0.5 cursor-pointer"
                    >
                      <FaSyncAlt className="text-[9px]" /> New
                    </button>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaHashtag />
                    </div>
                    <input
                      type="number"
                      value={zofeurBookingId}
                      onChange={(e) => setZofeurBookingId(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 170552"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 3. Pickup Address */}
                <div className="col-span-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Pickup Address <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                      <FaMapMarkerAlt />
                    </div>
                    <input
                      type="text"
                      value={zofeurPickupAddress}
                      onChange={(e) => setZofeurPickupAddress(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Enter pickup address / landmark..."
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 4. Dropoff Address */}
                <div className="col-span-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Dropoff Address <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                      <FaBuilding />
                    </div>
                    <input
                      type="text"
                      value={zofeurDropoffAddress}
                      onChange={(e) => setZofeurDropoffAddress(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="Enter dropoff destination / workshop..."
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-medium text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 5. Pickup Latitude */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Pickup Latitude <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                      <FaMapMarkerAlt />
                    </div>
                    <input
                      type="text"
                      value={zofeurPickupLat}
                      onChange={(e) => setZofeurPickupLat(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 25.2048"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 6. Pickup Longitude */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Pickup Longitude <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-rose-50/80 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0 text-[10px] mr-1.5">
                      <FaMapMarkerAlt />
                    </div>
                    <input
                      type="text"
                      value={zofeurPickupLong}
                      onChange={(e) => setZofeurPickupLong(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 55.2708"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 7. Dropoff Latitude */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Dropoff Latitude <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                      <FaMapMarkerAlt />
                    </div>
                    <input
                      type="text"
                      value={zofeurDropoffLat}
                      onChange={(e) => setZofeurDropoffLat(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 25.2285"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                    />
                  </div>
                </div>

                {/* 8. Dropoff Longitude */}
                <div>
                  <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                    Dropoff Longitude <span className="text-rose-500 font-bold">*</span>
                  </label>
                  <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                    <div className="w-5 h-5 rounded bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-500 shrink-0 text-[10px] mr-1.5">
                      <FaMapMarkerAlt />
                    </div>
                    <input
                      type="text"
                      value={zofeurDropoffLong}
                      onChange={(e) => setZofeurDropoffLong(e.target.value)}
                      disabled={isSubmitting}
                      placeholder="e.g. 55.3273"
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold font-mono text-gray-800 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notes Textarea (Hidden for Zofeur) */}
        {!isZofeur && (
          <div className="w-full">
            <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
              Notes <span className="text-rose-500 font-bold">*</span>
            </label>
            <div className="w-full bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs p-2 transition-all">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting}
                placeholder="Enter service request notes..."
                rows={2}
                className="w-full bg-transparent border-0 focus:outline-none text-gray-800 text-xs resize-y min-h-[50px]"
              />
            </div>
          </div>
        )}

        {/* Centered Processing Indicator */}
        {isProcessing && (
          <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-center gap-2 text-blue-800 text-xs font-semibold animate-pulse">
            <FaSpinner className="animate-spin text-blue-600 text-xs shrink-0" />
            <span>
              {isZofeur || (isBreakdown && breakdownZofeurEnabled)
                ? "Processing & dispatching Zofeur ride..."
                : isBreakdown
                  ? "Submitting breakdown request..."
                  : "Submitting service request..."}
            </span>
          </div>
        )}

        {/* Actions Bar (Submit to Center) */}
        <div className="flex items-center justify-center gap-3 pt-2 border-t border-gray-100">
          {!isZofeur && (
            <button
              type="button"
              onClick={() => {
                setNotes("");
                setWhoPrompted("CALLCENT");
                setSelectedReferences([]);
                setToast(null);
                if (isBreakdown) {
                  setBreakdownZofeurEnabled(false);
                  setZofeurPickupAddress("");
                  setZofeurDropoffAddress("");
                  setZofeurPickupLat("");
                  setZofeurPickupLong("");
                  setZofeurDropoffLat("");
                  setZofeurDropoffLong("");
                  setZofeurBookingId(generateNewBookingId());
                }
              }}
              disabled={
                isSubmitting ||
                (!notes &&
                  selectedReferences.length === 0 &&
                  !toast &&
                  !breakdownZofeurEnabled)
              }
              className="px-4 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear Form
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || isProcessing}
            className={`px-6 py-1.5 text-xs font-bold text-white rounded-lg flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
              isSubmitting || isProcessing
                ? "bg-blue-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 active:scale-98"
            }`}
          >
            {isSubmitting || isProcessing ? (
              <>
                <FaSpinner className="animate-spin text-xs" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <FaPaperPlane className="text-xs" />
                <span>
                  {isBreakdown && breakdownZofeurEnabled
                    ? "Submit Breakdown & Dispatch Zofeur"
                    : `Submit ${title}`}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

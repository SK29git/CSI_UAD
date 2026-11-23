import React, { useState, useEffect, useMemo } from "react";
import { useCustomer } from "../context/CustomerContext";
import { apiFetch } from "../utils/api";
import {
  FaCar,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationCircle,
  FaShieldAlt,
  FaFileAlt,
  FaHistory,
  FaRedo,
  FaExchangeAlt,
  FaBoxes,
  FaSearch,
  FaWrench,
  FaStickyNote,
  FaClipboardList,
  FaMapMarkerAlt,
  FaUserTie,
  FaPhoneAlt,
  FaEnvelope,
  FaPlusCircle,
  FaTimes,
} from "react-icons/fa";
import VehicleOwnershipTransferModal from "./VehicleOwnershipTransferModal";
import VehiclePackagesModal from "./VehiclePackagesModal";

export default function ServiceOverviewView() {
  const {
    customer,
    vehicles,
    selectedVin,
    vehicleDetails,
    vehiclesLoading,
    selectVehicleByVin,
    group: contextGroup,
  } = useCustomer();

  const group =
    contextGroup ||
    customer?.keyloopGroup ||
    new URLSearchParams(window.location.search).get("group") ||
    "";
  const customerNumber = customer?.customerNumber || "";

  // 1. Vehicle Summaries by Customer ID State: GET /api/v1/vehicles?group={group}&customerNumber={customerNumber}
  const [customerVehicleList, setCustomerVehicleList] = useState([]);
  const [vehicleListLoading, setVehicleListLoading] = useState(false);

  // 2. Vehicle Summary by Vehicle ID State: GET /api/v1/vehicles/{group}/{vin}
  const [vehicleSummaryData, setVehicleSummaryData] = useState(null);

  // 3. Service Intervals, Contracts, Bookings & Eligibility States
  const [nextServiceData, setNextServiceData] = useState(null);
  const [lastServiceData, setLastServiceData] = useState(null);
  const [warrantyData, setWarrantyData] = useState(null);
  const [contractData, setContractData] = useState(null);
  const [serviceEligibilityData, setServiceEligibilityData] = useState(null);
  const [tradeInEligibilityData, setTradeInEligibilityData] = useState(null);
  const [activeBooking, setActiveBooking] = useState(null);
  const [bookingBatteryId, setBookingBatteryId] = useState("");
  const [loadingOverviewApis, setLoadingOverviewApis] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isPackagesModalOpen, setIsPackagesModalOpen] = useState(false);
  const [isPackagesDrawerOpen, setIsPackagesDrawerOpen] = useState(false);
  const [packageInlineFilter, setPackageInlineFilter] = useState("");

  // Combined vehicle list prioritizing the direct API response
  const allVehicles =
    customerVehicleList.length > 0 ? customerVehicleList : vehicles || [];
  const currentVehicle =
    vehicleSummaryData ||
    allVehicles.find((v) => v.vin === selectedVin) ||
    vehicleDetails ||
    (allVehicles.length > 0 ? allVehicles[0] : null);
  const vin = selectedVin || currentVehicle?.vin || "";

  // Packages list from current vehicle or summary data
  const packagesList = useMemo(() => {
    if (currentVehicle?.packages && Array.isArray(currentVehicle.packages)) {
      return currentVehicle.packages;
    }
    if (
      vehicleSummaryData?.packages &&
      Array.isArray(vehicleSummaryData.packages)
    ) {
      return vehicleSummaryData.packages;
    }
    return [];
  }, [currentVehicle, vehicleSummaryData]);

  const drawerFilteredPackages = useMemo(() => {
    if (!packageInlineFilter.trim()) return packagesList;
    const term = packageInlineFilter.trim().toLowerCase();
    return packagesList.filter((p) => {
      const desc = (p.packageDescription || "").toLowerCase();
      const vehNo = String(p.vehicleNumber !== undefined && p.vehicleNumber !== null ? p.vehicleNumber : "").toLowerCase();
      const seqNo = String(p.sequenceNumber !== undefined && p.sequenceNumber !== null ? p.sequenceNumber : "").toLowerCase();
      const vin = String(p.vin || "").toLowerCase();
      const regDate = String(p.registrationDate || "").toLowerCase();

      return (
        desc.includes(term) ||
        vehNo.includes(term) ||
        seqNo.includes(term) ||
        vin.includes(term) ||
        regDate.includes(term)
      );
    });
  }, [packagesList, packageInlineFilter]);

  // Fetch Vehicle Summaries by Customer ID (GET /api/v1/vehicles?group={group}&customerNumber={customerNumber})
  const fetchCustomerVehicleSummaries = async () => {
    if (!customerNumber || !group) return;
    setVehicleListLoading(true);
    try {
      const res = await apiFetch(
        `/api/v1/vehicles?group=${encodeURIComponent(group)}&customerNumber=${encodeURIComponent(customerNumber)}`,
      );
      let list = [];
      if (res && res.ok && res.data) {
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray(res.data.vehicles)) {
          list = res.data.vehicles;
        } else if (Array.isArray(res.data.data)) {
          list = res.data.data;
        } else if (
          typeof res.data === "object" &&
          (res.data.vin || res.data.chassisNumber)
        ) {
          list = [res.data];
        }
      }
      setCustomerVehicleList(list);

      // If no vehicle is selected yet, automatically select the first vehicle from the customer's fleet
      if (list.length > 0 && !selectedVin) {
        const firstVin = list[0].vin || list[0].chassisNumber;
        if (firstVin) {
          selectVehicleByVin(firstVin);
        }
      }
    } catch (err) {
      console.warn("Failed to fetch customer vehicle summaries:", err);
      setCustomerVehicleList([]);
    } finally {
      setVehicleListLoading(false);
    }
  };

  // Fetch specific Vehicle Summary by VIN + service intervals & contracts
  const fetchOverviewData = async () => {
    if (!vin) return;
    setLoadingOverviewApis(true);

    // Reset data
    setNextServiceData(null);
    setLastServiceData(null);
    setWarrantyData(null);
    setContractData(null);
    setServiceEligibilityData(null);
    setTradeInEligibilityData(null);
    setActiveBooking(null);
    setBookingBatteryId("");

    // A. Vehicle Summary by Vehicle ID (VIN) API: GET /api/v1/vehicles/{group}/{vin}
    apiFetch(`/api/v1/vehicles/${group}/${vin}`)
      .then((res) => {
        if (res && res.ok && res.data && typeof res.data === "object") {
          setVehicleSummaryData(res.data);
        } else {
          setVehicleSummaryData(null);
        }
      })
      .catch((err) => {
        console.warn("Failed to fetch vehicle summary by VIN:", err);
        setVehicleSummaryData(null);
      });

    // B. Service Eligibility API: GET /api/v1/vehicles/{group}/{vin}/service-eligibility
    apiFetch(`/api/v1/vehicles/${group}/${vin}/service-eligibility`)
      .then((res) => {
        if (res && res.ok && res.data && typeof res.data === "object") {
          setServiceEligibilityData(res.data);
          const bId =
            res.data.batteryId ||
            res.data.batteryID ||
            res.data.battery_id ||
            "";
          if (bId) setBookingBatteryId(bId);
        } else {
          setServiceEligibilityData(null);
        }
      })
      .catch(() => {
        setServiceEligibilityData(null);
      });

    // C. Next Service Due API: GET /api/v1/vehicles/{group}/{vin}/next-service
    apiFetch(`/api/v1/vehicles/${group}/${vin}/next-service`)
      .then((res) => {
        if (res && res.ok && res.data) {
          setNextServiceData(res.data);
        } else {
          setNextServiceData(null);
        }
      })
      .catch(() => {
        setNextServiceData(null);
      });

    // D. Last Service Details API: GET /api/v1/vehicles/{group}/{vin}/last-service
    apiFetch(`/api/v1/vehicles/${group}/${vin}/last-service`)
      .then((res) => {
        if (res && res.ok && res.data) {
          setLastServiceData(res.data);
        } else {
          setLastServiceData(null);
        }
      })
      .catch(() => {
        setLastServiceData(null);
      });

    // E. Warranty Status API: GET /api/v1/vehicles/{group}/{vin}/warranty
    apiFetch(`/api/v1/vehicles/${group}/${vin}/warranty`)
      .then((res) => {
        if (
          res &&
          res.ok &&
          res.data &&
          typeof res.data === "object" &&
          Object.keys(res.data).length > 0
        ) {
          setWarrantyData(res.data);
        } else {
          setWarrantyData(null);
        }
      })
      .catch(() => {
        setWarrantyData(null);
      });

    // F. Service Contract API: GET /api/v1/vehicles/{group}/{vin}/service-contract
    apiFetch(`/api/v1/vehicles/${group}/${vin}/service-contract`)
      .then((res) => {
        if (
          res &&
          res.ok &&
          res.data &&
          typeof res.data === "object" &&
          Object.keys(res.data).length > 0
        ) {
          setContractData(res.data);
        } else {
          setContractData(null);
        }
      })
      .catch(() => {
        setContractData(null);
      })
      .finally(() => {
        setLoadingOverviewApis(false);
      });

    // G. Open Service Bookings API (to retrieve Active Booking & Battery ID)
    apiFetch(`/api/v1/vehicles/${group}/${vin}/service-bookings`)
      .then((res) => {
        let list = [];
        if (res && res.ok && res.data) {
          list = Array.isArray(res.data) ? res.data : [res.data];
        }
        if (list.length > 0) {
          setActiveBooking(list[0]);
          const match = list.find(
            (b) =>
              b.batteryId ||
              b.batteryID ||
              b.battery_id ||
              b.vehicle?.batteryId ||
              b.vehicle?.batteryID,
          );
          const bId =
            match?.batteryId ||
            match?.batteryID ||
            match?.battery_id ||
            match?.vehicle?.batteryId ||
            match?.vehicle?.batteryID ||
            list[0]?.batteryId ||
            "";
          if (bId) setBookingBatteryId(bId);
        } else if (customerNumber) {
          apiFetch(`/api/v1/customers/${group}/${customerNumber}/service-bookings`)
            .then((cRes) => {
              let cList = [];
              if (cRes && cRes.ok && cRes.data) {
                cList = Array.isArray(cRes.data) ? cRes.data : [cRes.data];
              }
              const cMatch = cList.find(
                (item) => (item.vin && vin && item.vin === vin) || item.batteryId || item.batteryID,
              );
              if (cMatch) {
                setActiveBooking(cMatch);
                const bId =
                  cMatch.batteryId ||
                  cMatch.batteryID ||
                  cMatch.battery_id ||
                  cMatch.vehicle?.batteryId ||
                  "";
                if (bId) setBookingBatteryId(bId);
              } else if (cList.length > 0) {
                setActiveBooking(cList[0]);
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (customerNumber) {
          apiFetch(`/api/v1/customers/${group}/${customerNumber}/service-bookings`)
            .then((cRes) => {
              let cList = [];
              if (cRes && cRes.ok && cRes.data) {
                cList = Array.isArray(cRes.data) ? cRes.data : [cRes.data];
              }
              const cMatch = cList.find(
                (item) => (item.vin && vin && item.vin === vin) || item.batteryId || item.batteryID,
              );
              if (cMatch) {
                setActiveBooking(cMatch);
                const bId =
                  cMatch.batteryId ||
                  cMatch.batteryID ||
                  cMatch.battery_id ||
                  cMatch.vehicle?.batteryId ||
                  "";
                if (bId) setBookingBatteryId(bId);
              } else if (cList.length > 0) {
                setActiveBooking(cList[0]);
              }
            })
            .catch(() => {});
        }
      });

    // H. Trade-In Eligibility API: GET /api/v1/vehicles/{group}/{vin}/trade-in-eligibility
    apiFetch(`/api/v1/vehicles/${group}/${vin}/trade-in-eligibility`)
      .then((res) => {
        if (
          res &&
          res.ok &&
          res.data &&
          typeof res.data === "object" &&
          (res.data.eligible !== undefined || res.data.vin)
        ) {
          setTradeInEligibilityData(res.data);
        } else {
          setTradeInEligibilityData(null);
        }
      })
      .catch((err) => {
        console.warn("Failed to fetch trade-in eligibility:", err);
        setTradeInEligibilityData(null);
      });
  };

  useEffect(() => {
    fetchCustomerVehicleSummaries();
  }, [group, customerNumber]);

  useEffect(() => {
    fetchOverviewData();
  }, [group, vin]);

  const handleRefreshAll = () => {
    fetchCustomerVehicleSummaries();
    fetchOverviewData();
  };

  const isGlobalLoading =
    (vehiclesLoading || vehicleListLoading) && !currentVehicle;

  if (isGlobalLoading) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-xs border border-gray-100 flex items-center justify-center min-h-[300px]">
        <div className="flex items-center gap-2 text-blue-600 font-bold text-sm">
          <svg
            className="animate-spin h-5 w-5 text-blue-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          Loading vehicle summaries for customer...
        </div>
      </div>
    );
  }

  if (!currentVehicle) {
    return (
      <div className="bg-white rounded-xl p-6 shadow-xs border border-gray-100 text-center text-xs text-gray-500 font-medium">
        No vehicle summaries found for customer #{customerNumber || "N/A"}.
      </div>
    );
  }

  const registrationNumber =
    currentVehicle?.registrationNumber ||
    currentVehicle?.plateNumber ||
    currentVehicle?.plate ||
    "";
  const registrationDate = currentVehicle?.registrationDate || "";
  const brand = currentVehicle?.brand || currentVehicle?.make || "";
  const model = currentVehicle?.model || "";
  const variant = currentVehicle?.variant || "";
  const description =
    currentVehicle?.description ||
    currentVehicle?.vehicle ||
    `${brand} ${model} ${variant}`.trim();
  const modelYear = currentVehicle?.modelYear || currentVehicle?.year || "";
  const fuelType = currentVehicle?.fuelType || "";
  const colour = currentVehicle?.colour || currentVehicle?.color || "";
  const mileageKm =
    currentVehicle?.mileageKm !== undefined
      ? currentVehicle.mileageKm
      : currentVehicle?.mileage !== undefined
        ? currentVehicle.mileage
        : currentVehicle?.odometerKm;
  const deliveryDate = currentVehicle?.deliveryDate || "";
  const stockProgress = currentVehicle?.stockProgress || "";
  const eligibility = currentVehicle?.eligibility || "";
  const batteryId =
    bookingBatteryId ||
    currentVehicle?.batteryId ||
    currentVehicle?.batteryID ||
    currentVehicle?.battery_id ||
    "";
  const vehicleContracts =
    currentVehicle?.contracts ||
    currentVehicle?.insuranceContracts ||
    (Array.isArray(currentVehicle?.insurance)
      ? currentVehicle.insurance
      : null);

  const isWarrantyActive = warrantyData?.status === "ACTIVE";
  const isServiceContractActive = contractData?.status === "ACTIVE";

  // Fallbacks: if nextServiceData or lastServiceData standalone endpoint is empty, use values from Vehicle Summary API
  const nextServiceDate =
    nextServiceData?.nextServiceDate ||
    currentVehicle?.nextServiceDate ||
    currentVehicle?.nextServiceDue;
  const hasNextService = Boolean(
    nextServiceDate ||
    (nextServiceData &&
      (nextServiceData.nextServiceOdometerKm !== undefined ||
        nextServiceData.dueMileageKm !== undefined)),
  );

  const lastServiceDate =
    lastServiceData?.lastServiceDate || currentVehicle?.lastServiceDate;
  const lastServiceOdometer =
    lastServiceData?.lastServiceOdometerKm !== undefined &&
    lastServiceData?.lastServiceOdometerKm !== null
      ? lastServiceData.lastServiceOdometerKm
      : lastServiceData?.lastServiceMileageKm !== undefined &&
          lastServiceData?.lastServiceMileageKm !== null
        ? lastServiceData.lastServiceMileageKm
        : lastServiceData?.mileageKm !== undefined &&
            lastServiceData?.mileageKm !== null
          ? lastServiceData.mileageKm
          : currentVehicle?.lastServiceOdometerKm !== undefined
            ? currentVehicle.lastServiceOdometerKm
            : null;

  const hasLastService = Boolean(
    lastServiceDate ||
    lastServiceOdometer !== null ||
    (lastServiceData &&
      (lastServiceData.serviceType || lastServiceData.branch)),
  );

  const hasWarranty = Boolean(
    warrantyData &&
    typeof warrantyData === "object" &&
    (warrantyData.status ||
      warrantyData.provider ||
      warrantyData.expiryDate ||
      warrantyData.contractType),
  );
  const hasContract = Boolean(
    contractData &&
    typeof contractData === "object" &&
    (contractData.status ||
      contractData.provider ||
      contractData.expiryDate ||
      contractData.contractType),
  );
  const hasInsurance = Boolean(
    vehicleContracts &&
    (Array.isArray(vehicleContracts)
      ? vehicleContracts.length > 0
      : Object.keys(vehicleContracts).length > 0),
  );

  return (
    <div className="flex flex-col xl:flex-row gap-3 sm:gap-4 items-start w-full">
      {/* Center Main Overview Column */}
      <div className="flex-1 w-full min-w-0 flex flex-col gap-4 text-xs font-sans">
        {/* Primary Vehicle Summary Card */}
        <div className="bg-white rounded-xl p-4 sm:p-5 shadow-xs border border-gray-100 flex flex-col gap-4">
        {/* Header & Multi-Vehicle Selector */}
        <div className="flex flex-wrap items-center justify-between pb-3 border-b border-gray-100 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <FaCar className="text-base" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-gray-900 text-base leading-tight">
                  {brand || ""}{" "}
                  {description || `${model || ""} ${variant || ""}`.trim()}
                </h2>
                {allVehicles.length > 1 && (
                  <span className="bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-blue-200">
                    {allVehicles.length} Vehicles in Fleet
                  </span>
                )}
              </div>
              <span className="text-[10px] text-gray-400 font-mono">
                Keyloop Group: {group}{" "}
                {customerNumber ? `| Customer #${customerNumber}` : ""}{" "}
                {vin ? `| VIN: ${vin}` : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTransferModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 hover:text-blue-800 border border-blue-200 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
              title="Transfer / Link Vehicle Ownership to Existing or New Customer"
            >
              <FaExchangeAlt className="text-[11px]" />
              <span className="hidden sm:inline">Transfer Ownership</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPackagesDrawerOpen(!isPackagesDrawerOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer border ${
                isPackagesDrawerOpen
                  ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                  : "bg-purple-50 hover:bg-purple-100 text-purple-700 hover:text-purple-800 border border-purple-200"
              }`}
              title="Toggle Vehicle Packages Right Sidebar"
            >
              <FaCar className="text-[11px]" />
              <span className="hidden sm:inline">Packages</span>
              {packagesList.length > 0 && (
                <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ml-0.5 ${
                  isPackagesDrawerOpen
                    ? "bg-purple-800 text-white"
                    : "bg-purple-200/80 text-purple-900"
                }`}>
                  {packagesList.length}
                </span>
              )}
            </button>

            <button
              onClick={handleRefreshAll}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-600 cursor-pointer transition-colors"
              title="Refresh Vehicle Summaries"
            >
              <FaRedo
                className={`text-xs ${loadingOverviewApis || vehicleListLoading ? "animate-spin text-blue-600" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Multi-Vehicle Tabs (Glossy Modern Tabs with Primary Vehicle First - Replaces Dropdown) */}
        {allVehicles.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-100 no-scrollbar">
            <span className="text-[10px] font-extrabold uppercase text-gray-400 shrink-0 flex items-center gap-1 mr-1">
              <FaCar className="text-blue-600 text-xs" />
              <span>Vehicles ({allVehicles.length}):</span>
            </span>
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200/90 flex-wrap sm:flex-nowrap">
              {allVehicles.map((v, idx) => {
                const vVin = v.vin || v.chassisNumber;
                const isSelected = vVin === vin;
                const vPlate = v.registrationNumber || v.plateNumber || v.plate;
                const vTitle =
                  v.description ||
                  `${v.brand || ""} ${v.model || ""}`.trim() ||
                  "Vehicle";
                const vOdo = v.mileageKm !== undefined ? v.mileageKm : v.mileage;
                const isPrimary = idx === 0;

                return (
                  <button
                    key={vVin || idx}
                    type="button"
                    onClick={() => selectVehicleByVin(vVin)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap overflow-hidden select-none active:scale-[0.98] ${
                      isSelected
                        ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-400/50 border border-white/30 before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/25 before:to-transparent before:pointer-events-none"
                        : "bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200/90 hover:border-slate-300 shadow-2xs"
                    }`}
                    title={`Select Vehicle ${idx + 1}${isPrimary ? ' (Primary)' : ''}: ${vTitle}`}
                  >
                    <FaCar
                      className={`text-xs shrink-0 ${isSelected ? "text-blue-100" : "text-blue-600"}`}
                    />
                    <span>Vehicle {idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 1. Open Booking Summary Card (Change 29) with Battery ID (Change 28) */}
        {activeBooking ? (
          <div className="bg-gradient-to-r from-blue-50/90 to-indigo-50/80 p-4 rounded-xl border border-blue-200 flex flex-col gap-2.5 shadow-2xs">
            <div className="flex items-center justify-between text-blue-900 font-bold text-xs flex-wrap gap-1 border-b border-blue-100 pb-2">
              <span className="flex items-center gap-2">
                <FaWrench className="text-blue-600" />
                <span>Open Workshop Booking #{activeBooking.bookingId || activeBooking.jobNumber || activeBooking.wipNumber || 'Active'}</span>
              </span>
              <span className="bg-blue-600 text-white font-bold text-[10px] px-2 py-0.5 rounded uppercase tracking-wide">
                {activeBooking.status || 'Booked'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div>
                <span className="text-gray-500 block text-[10px] font-semibold uppercase">Booking Date & Time</span>
                <span className="font-bold text-gray-900 flex items-center gap-1">
                  <FaCalendarAlt className="text-blue-500 text-[10px]" />
                  {activeBooking.date || activeBooking.createdDate || 'Scheduled'} {activeBooking.time ? `at ${activeBooking.time}:00` : ''}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] font-semibold uppercase">Service Branch</span>
                <span className="font-bold text-gray-900 flex items-center gap-1 truncate" title={activeBooking.branch?.name || (typeof activeBooking.branch === 'string' ? activeBooking.branch : 'AGMC Service Centre')}>
                  <FaMapMarkerAlt className="text-blue-500 text-[10px] shrink-0" />
                  <span className="truncate">{activeBooking.branch?.name || (typeof activeBooking.branch === 'string' ? activeBooking.branch : 'AGMC Service Centre')}</span>
                </span>
              </div>
              <div>
                <span className="text-gray-500 block text-[10px] font-semibold uppercase">Service Advisor</span>
                {(() => {
                  const advObj = (typeof activeBooking.advisor === 'object' && activeBooking.advisor !== null)
                    ? activeBooking.advisor
                    : (typeof activeBooking.serviceAdvisor === 'object' && activeBooking.serviceAdvisor !== null)
                      ? activeBooking.serviceAdvisor
                      : {};
                  const advName = advObj.name || (typeof activeBooking.advisor === 'string' ? activeBooking.advisor : '') || activeBooking.bookedBy || '-';
                  const advMobile = advObj.mobile || activeBooking.advisorMobile || activeBooking.serviceAdvisorMobile || null;
                  const advEmail = advObj.email || activeBooking.advisorEmail || activeBooking.serviceAdvisorEmail || null;

                  return (
                    <>
                      <span className="font-bold text-gray-900 flex items-center gap-1 truncate" title={advName}>
                        <FaUserTie className="text-blue-500 text-[10px] shrink-0" />
                        <span className="truncate">{advName}</span>
                      </span>
                      <div className="flex flex-col gap-0.5 mt-0.5 text-[10px] text-gray-600">
                        <span className="flex items-center gap-1 text-gray-500 truncate" title={`Mobile: ${advMobile || '-'}`}>
                          <FaPhoneAlt className="text-gray-400 text-[8.5px] shrink-0" />
                          <span className="font-mono text-gray-700">{advMobile || '-'}</span>
                        </span>
                        <span className="flex items-center gap-1 text-gray-500 truncate" title={`Email: ${advEmail || '-'}`}>
                          <FaEnvelope className="text-gray-400 text-[8.5px] shrink-0" />
                          <span className="text-gray-700 truncate">{advEmail || '-'}</span>
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
              <div>
                <span className="text-blue-900 block text-[10px] font-bold uppercase">Battery ID</span>
                <span className="font-mono font-bold text-blue-800 bg-white px-2 py-0.5 rounded border border-blue-300 inline-block text-[11px]">
                  {batteryId || activeBooking.batteryId || activeBooking.batteryID || 'N/A'}
                </span>
              </div>
            </div>
            {(activeBooking.serviceType || activeBooking.description || activeBooking.odometerKm) && (
              <div className="pt-2 border-t border-blue-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600">
                <span className="flex items-center gap-1">
                  <span className="text-gray-400">Service Type:</span>
                  <span className="font-semibold text-gray-800">{activeBooking.serviceType || activeBooking.description || 'Periodic Maintenance / Inspection'}</span>
                </span>
                {activeBooking.odometerKm && (
                  <span className="flex items-center gap-1 font-mono">
                    <span className="text-gray-400">Booking Mileage:</span>
                    <span className="font-bold text-gray-900">{Number(activeBooking.odometerKm).toLocaleString()} KM</span>
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-50/80 p-3 rounded-xl border border-gray-200 flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <FaWrench className="text-gray-400 text-sm" />
              <div>
                <span className="font-bold text-gray-800 text-xs">Open Workshop Booking Summary:</span>
                <span className="ml-1 text-gray-600">No active workshop bookings currently scheduled.</span>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-gray-200/80 text-gray-600 px-2 py-0.5 rounded uppercase">
              No Open Bookings
            </span>
          </div>
        )}

        {/* 2. Next & Last Service Banner Grid */}
        {(hasNextService || hasLastService) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Next Service Due Box */}
            {hasNextService && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50/60 p-3.5 rounded-xl border border-blue-100 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-blue-900 font-bold text-xs">
                  <span className="flex items-center gap-1.5">
                    <FaCalendarAlt className="text-blue-600" /> Next Service Due
                  </span>
                  {nextServiceDate && (
                    <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded font-mono">
                      {nextServiceDate}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  {nextServiceData?.nextServiceOdometerKm !== undefined &&
                    nextServiceData?.nextServiceOdometerKm !== null && (
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Due Odometer:
                        </span>
                        <span className="font-extrabold text-gray-900">
                          {nextServiceData.nextServiceOdometerKm.toLocaleString()}{" "}
                          KM
                        </span>
                      </div>
                    )}
                  {nextServiceData?.dueMileageKm !== undefined &&
                    nextServiceData?.dueMileageKm !== null && (
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Interval Limit:
                        </span>
                        <span className="font-extrabold text-gray-900">
                          {nextServiceData.dueMileageKm.toLocaleString()} KM
                        </span>
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* Last Service Details Box */}
            {hasLastService && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50/60 p-3.5 rounded-xl border border-emerald-100 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-emerald-900 font-bold text-xs">
                  <span className="flex items-center gap-1.5">
                    <FaHistory className="text-emerald-600" /> Last Service
                    Details
                  </span>
                  {lastServiceDate && (
                    <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded font-mono">
                      {lastServiceDate}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                  {lastServiceOdometer !== null && (
                    <div>
                      <span className="text-gray-500 block text-[10px]">
                        Service Odometer:
                      </span>
                      <span className="font-extrabold text-gray-900">
                        {Number(lastServiceOdometer).toLocaleString()} KM
                      </span>
                    </div>
                  )}
                  {lastServiceData?.serviceType && (
                    <div>
                      <span className="text-gray-500 block text-[10px]">
                        Service Type:
                      </span>
                      <span
                        className="font-bold text-gray-900 truncate block"
                        title={lastServiceData.serviceType}
                      >
                        {lastServiceData.serviceType}
                      </span>
                    </div>
                  )}
                  {lastServiceData?.branch && (
                    <div>
                      <span className="text-gray-500 block text-[10px]">
                        Service Branch:
                      </span>
                      <span
                        className="font-bold text-gray-900 truncate block"
                        title={lastServiceData.branch}
                      >
                        {lastServiceData.branch}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Trade-In Eligibility Card - Hidden if response is not available */}
        {tradeInEligibilityData && (
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-2xs flex flex-col gap-3">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between pb-2.5 border-b border-gray-100 gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold border border-indigo-200 shadow-2xs">
                  <FaExchangeAlt />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-xs sm:text-sm leading-tight">
                    Trade-In Eligibility
                  </h3>
                  
                </div>
              </div>
              <div>
                <span
                  className={`font-bold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 border shadow-2xs ${
                    tradeInEligibilityData.eligible
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                      : "bg-amber-100 text-amber-800 border-amber-300"
                  }`}
                >
                  {tradeInEligibilityData.eligible ? (
                    <FaCheckCircle className="text-[10px]" />
                  ) : (
                    <FaExclamationCircle className="text-[10px]" />
                  )}
                  {tradeInEligibilityData.eligible ? "Eligible" : "Not Eligible"}
                </span>
              </div>
            </div>

            {/* Grid of Exact Values */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              {/* 1. VIN */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  VIN
                </span>
                <span
                  className="font-mono font-bold text-gray-900 text-xs truncate block"
                  title={tradeInEligibilityData.vin || vin}
                >
                  {tradeInEligibilityData.vin || vin || "-"}
                </span>
              </div>

              {/* 2. Keyloop Group */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Group
                </span>
                <span className="font-bold text-gray-900 text-xs">
                  {tradeInEligibilityData.keyloopGroup || group || "-"}
                </span>
              </div>

              {/* 3. Current Mileage */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Mileage
                </span>
                <span className="font-bold text-gray-900 text-xs">
                  {tradeInEligibilityData.mileageKm !== undefined &&
                  tradeInEligibilityData.mileageKm !== null
                    ? `${Number(tradeInEligibilityData.mileageKm).toLocaleString()} KM`
                    : "-"}
                </span>
              </div>

              {/* 4. Registration Date */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Registration Date
                </span>
                <span className="font-bold text-gray-900 text-xs flex items-center gap-1">
                  <FaCalendarAlt className="text-blue-500 text-[10px]" />
                  {tradeInEligibilityData.registrationDate
                    ? String(tradeInEligibilityData.registrationDate).split("T")[0]
                    : "-"}
                </span>
              </div>

              {/* 5. Vehicle Age */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Vehicle Age
                </span>
                <span className="font-bold text-gray-900 text-xs">
                  {tradeInEligibilityData.vehicleAgeYears !== undefined &&
                  tradeInEligibilityData.vehicleAgeYears !== null
                    ? `${tradeInEligibilityData.vehicleAgeYears} Years`
                    : "-"}
                </span>
              </div>

              {/* 6. Min Age Required */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Min Vehicle Age                 </span>
                <span className="font-bold text-gray-900 text-xs">
                  {tradeInEligibilityData.minVehicleAgeYears !== undefined &&
                  tradeInEligibilityData.minVehicleAgeYears !== null
                    ? `${tradeInEligibilityData.minVehicleAgeYears} Years`
                    : "-"}
                </span>
              </div>

              {/* 7. Odometer Threshold */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Odometer Threshold
                </span>
                <span className="font-bold text-gray-900 text-xs">
                  {tradeInEligibilityData.odometerThresholdKm !== undefined &&
                  tradeInEligibilityData.odometerThresholdKm !== null
                    ? `${Number(tradeInEligibilityData.odometerThresholdKm).toLocaleString()} KM`
                    : "-"}
                </span>
              </div>

              {/* 8. Eligibility Flag */}
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">
                  Eligibility
                </span>
                <span
                  className={`font-mono font-bold text-xs ${
                    tradeInEligibilityData.eligible
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {String(tradeInEligibilityData.eligible)}
                </span>
              </div>
            </div>

            {/* Reason Box */}
            {tradeInEligibilityData.reason && (
              <div
                className={`p-2.5 sm:p-3 rounded-lg border flex items-start gap-2.5 text-xs ${
                  tradeInEligibilityData.eligible
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                    : "bg-amber-50/70 border-amber-200 text-amber-950"
                }`}
              >
                <span className="font-bold text-[10px] uppercase tracking-wide shrink-0 mt-0.5 px-1.5 py-0.5 rounded bg-white/80 border border-current">
                  Reason
                </span>
                <p className="font-semibold text-xs leading-relaxed">
                  {tradeInEligibilityData.reason}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 3. Modern DMS-Structured Vehicle Specifications (Tabbed & Organized) */}
        <div className="pt-2">
          {/* 2 Primary DMS Panels: Vehicle Identity & Vehicle Definition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">

            {/* PANEL 1: Vehicle Identity */}
            <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-2xs">
              <div className="bg-gradient-to-r from-blue-50/90 to-gray-50 border-b border-gray-200 px-3 py-1.5 flex items-center justify-between">
                <span className="font-bold text-blue-950 text-xs tracking-wide">Vehicle Identity</span>
              </div>
              <div className="divide-y divide-gray-100">
                {[
                  { label: 'Registration number:', value: currentVehicle?.registrationNumber },
                  { label: 'Registration date:', value: currentVehicle?.registrationDate ? String(currentVehicle.registrationDate).split('T')[0] : null },
                  { label: 'VIN:', value: currentVehicle?.vin || vin, mono: true, bold: true },
                  { label: 'Vehicle number:', value: currentVehicle?.vehicleNumber ? `#${currentVehicle.vehicleNumber}` : null, mono: true, bold: true },
                  { label: 'Model analysis code:', value: currentVehicle?.modelAnalysisCode },
                  { label: 'Engine number:', value: currentVehicle?.engineNumber, mono: true },
                  { label: 'Battery ID:', value: currentVehicle?.batteryIdentificationNumber || batteryId, red: true },
                  { label: 'Service Eligibility:', value: serviceEligibilityData?.eligibility || serviceEligibilityData?.status || currentVehicle?.eligibility || null, badge: true },
                  { label: 'Mileage:', value: currentVehicle?.mileageKm != null ? `${Number(currentVehicle.mileageKm).toLocaleString()} KM` : (currentVehicle?.lastOdometer ? `${currentVehicle.lastOdometer} KM` : null), bold: true },
                  { label: 'Last odometer reading:', value: currentVehicle?.lastOdometer ? `${currentVehicle.lastOdometer} Kilometres` : (currentVehicle?.mileageKm != null ? `${Number(currentVehicle.mileageKm).toLocaleString()} Kilometres` : null), bold: true },
                ].map(({ label, value, mono, bold, red, badge }) => (
                  <div key={label} className="flex items-center justify-between px-3 py-1.5 gap-2 hover:bg-gray-50/60 transition-colors">
                    <span className={`font-medium text-[11px] w-48 shrink-0 ${red ? 'text-red-600 font-bold' : 'text-gray-600'}`}>{label}</span>
                    <div className="flex-1 flex justify-end">
                      {badge && value ? (
                        (() => {
                          const valStr = String(value).trim();
                          const upper = valStr.toUpperCase();
                          const isEligible = upper.includes("ELIGIB") && !upper.includes("NOT") && !upper.includes("INELIGIB");
                          return (
                            <span className={`font-bold px-2 py-0.5 rounded border inline-block text-[11px] ${
                              isEligible
                                ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                                : "text-amber-700 bg-amber-50 border-amber-200"
                            }`}>
                              {valStr}
                            </span>
                          );
                        })()
                      ) : (
                        <span className={`text-[11px] truncate max-w-full ${mono ? 'font-mono' : ''} ${bold ? 'font-bold' : 'font-semibold'} ${red ? 'text-red-600 font-bold bg-red-50 border border-red-200 px-2 py-0.5 rounded text-[11px]' : 'text-gray-900'}`}>
                          {value || '-'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* PANEL 2: Vehicle Definition */}
            <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-2xs">
              <div className="bg-gradient-to-r from-blue-50/90 to-gray-50 border-b border-gray-200 px-3 py-1.5 flex items-center justify-between">
                <span className="font-bold text-blue-950 text-xs tracking-wide">Vehicle Definition</span>
              </div>
              <div className="divide-y divide-gray-100">
                {[
                  { label: 'Manufacturer:', value: currentVehicle?.brand || currentVehicle?.manufacturerCode, bold: true },
                  { label: 'Model:', value: currentVehicle?.model, bold: true },
                  { label: 'Variant:', value: currentVehicle?.variant },
                  { label: 'Sub-variant:', value: currentVehicle?.subVariantCode },
                  { label: 'Model year:', value: currentVehicle?.modelYear, bold: true },
                  { label: 'Description:', value: currentVehicle?.description },
                  { label: 'Colour:', value: currentVehicle?.colourDescription || currentVehicle?.colour || currentVehicle?.colourCode },
                ].map(({ label, value, bold }) => (
                  <div key={label} className="flex items-center justify-between px-3 py-1.5 gap-2 hover:bg-gray-50/60 transition-colors">
                    <span className="text-gray-600 font-medium text-[11px] w-36 shrink-0">{label}</span>
                    <span className={`text-[11px] truncate text-right flex-1 text-gray-900 ${bold ? 'font-bold' : 'font-semibold'}`} title={String(value || '')}>
                      {value || '-'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 2 Bottom Panels: Owners & Customer Detail */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">

            {/* PANEL 3: Owners */}
            <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-2xs">
              <div className="bg-gradient-to-r from-blue-50/90 to-gray-50 border-b border-gray-200 px-3 py-1.5 flex items-center justify-between">
                <span className="font-bold text-blue-950 text-xs tracking-wide">Owners</span>
              </div>
              <div className="p-2 sm:p-2.5">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Linked Owner Customers</div>
                <div className="border border-gray-200 rounded overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-blue-50/60 text-blue-950 border-b border-gray-200 font-bold">
                      <tr>
                        <th className="py-1 px-2.5 w-1/3">Link Type</th>
                        <th className="py-1 px-2.5 w-1/2">Customer</th>
                        <th className="py-1 px-2.5">Company</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {currentVehicle?.salesCustomer && (
                        <tr className="hover:bg-gray-50/60 text-gray-800">
                          <td className="py-1 px-2.5 flex items-center gap-1.5 text-gray-600">
                            <span>🔗</span> Sales customer
                          </td>
                          <td className="py-1 px-2.5 font-semibold text-gray-900">
                            {customer?.fullName || currentVehicle.salesCustomer}
                          </td>
                          <td className="py-1 px-2.5 text-gray-400">-</td>
                        </tr>
                      )}
                      {currentVehicle?.aftersalesCustomer && (
                        <tr className="hover:bg-gray-50/60 text-gray-800">
                          <td className="py-1 px-2.5 flex items-center gap-1.5 text-gray-600">
                            <span>🔗</span> Aftersales customer
                          </td>
                          <td className="py-1 px-2.5 font-semibold">
                            {customer?.fullName || currentVehicle.aftersalesCustomer}
                          </td>
                          <td className="py-1 px-2.5 text-gray-400">-</td>
                        </tr>
                      )}
                      {currentVehicle?.driveCustomer && (
                        <tr className="hover:bg-gray-50/60 text-gray-800">
                          <td className="py-1 px-2.5 flex items-center gap-1.5 text-gray-600">
                            <span>🔗</span> Driver customer
                          </td>
                          <td className="py-1 px-2.5 font-semibold">
                            {customer?.fullName || currentVehicle.driveCustomer}
                          </td>
                          <td className="py-1 px-2.5 text-gray-400">-</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* PANEL 4: Customer Detail */}
            <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-2xs">
              <div className="bg-gradient-to-r from-blue-50/90 to-gray-50 border-b border-gray-200 px-3 py-1.5 flex items-center justify-between">
                <span className="font-bold text-blue-950 text-xs tracking-wide">Customer Detail</span>
              </div>
              <div className="p-2 sm:p-2.5 divide-y divide-gray-100">
                <div className="flex items-center justify-between py-1.5 gap-2">
                  <span className="text-gray-600 font-medium text-[11px] w-28 shrink-0">Title:</span>
                  <span className="font-semibold text-gray-900 text-[11px] text-right flex-1">{customer?.salutation || '-'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 gap-2">
                  <span className="text-gray-600 font-medium text-[11px] w-28 shrink-0">First name:</span>
                  <span className="font-semibold text-gray-900 text-[11px] text-right flex-1">{customer?.firstName || '-'}</span>
                  <span className="text-gray-400 text-[10px] ml-2">Initials: <strong className="text-gray-800">{customer?.initials || '-'}</strong></span>
                </div>
                <div className="flex items-center justify-between py-1.5 gap-2">
                  <span className="text-gray-600 font-medium text-[11px] w-28 shrink-0">Middle name:</span>
                  <span className="font-semibold text-gray-900 text-[11px] text-right flex-1">{customer?.middleName || '-'}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 gap-2">
                  <span className="text-gray-600 font-medium text-[11px] w-28 shrink-0">Surname:</span>
                  <span className="font-bold text-gray-900 text-[11px] text-right flex-1">{customer?.surname || '-'}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* 5. Warranty Details Section (Change 27) & Service Contract Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-100 text-xs">
          {/* Dedicated Warranty Details Card (Change 27) */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold border border-blue-200">
                  <FaShieldAlt />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-xs leading-tight">Warranty Details</h3>
                  <p className="text-[10px] text-gray-500">Official manufacturer and extended warranty coverage</p>
                </div>
              </div>
              <span className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                isWarrantyActive || serviceEligibilityData?.warrantyStatus === 'ACTIVE'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}>
                <FaCheckCircle className="text-[9px]" />
                {warrantyData?.status || serviceEligibilityData?.warrantyStatus || (hasWarranty ? 'ACTIVE' : 'ACTIVE FACTORY')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Warranty Provider</span>
                <span className="font-bold text-gray-900 text-xs">
                  {warrantyData?.provider || currentVehicle?.warrantyProvider || brand || 'AGMC / Keyloop DMS'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Contract Code / Type</span>
                <span className="font-mono font-bold text-gray-900 text-xs">
                  {warrantyData?.contractType || serviceEligibilityData?.warrantyCoverage || 'Manufacturer Standard (BSI)'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Expiry Date</span>
                <span className="font-bold text-gray-900 text-xs">
                  {warrantyData?.expiryDate || serviceEligibilityData?.warrantyExpiryDate || currentVehicle?.warrantyExpiryDate || 'Standard Term'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Coverage Status</span>
                <span className="font-semibold text-emerald-700 text-xs block">
                  {serviceEligibilityData?.warrantyCoverage || warrantyData?.coverage || 'Full Mechanical & Electrical'}
                </span>
              </div>
            </div>
          </div>

          {/* Service Contract Information */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-purple-50 text-purple-600 flex items-center justify-center text-xs font-bold border border-purple-200">
                  <FaFileAlt />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-xs leading-tight">Service Contract Information</h3>
                  <p className="text-[10px] text-gray-500">Service package package maintenance and inclusive plans</p>
                </div>
              </div>
              <span className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                isServiceContractActive || serviceEligibilityData?.serviceContractStatus === 'ACTIVE'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-purple-50 text-purple-800 border-purple-200'
              }`}>
                <FaCheckCircle className="text-[9px]" />
                {contractData?.status || serviceEligibilityData?.serviceContractStatus || (hasContract ? 'ACTIVE' : 'STANDARD')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Provider</span>
                <span className="font-bold text-gray-900 text-xs">
                  {contractData?.provider || 'AGMC Service Contract'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Contract Code / Package</span>
                <span className="font-mono font-bold text-gray-900 text-xs">
                  {contractData?.contractType || serviceEligibilityData?.serviceContractType || 'Service Inclusive Standard'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Expiry Date</span>
                <span className="font-bold text-gray-900 text-xs">
                  {contractData?.expiryDate || serviceEligibilityData?.serviceContractExpiryDate || 'Periodic Maintenance'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Package Status</span>
                <span className="font-semibold text-purple-700 text-xs block">
                  {contractData?.status || serviceEligibilityData?.serviceContractStatus || 'Active Coverage'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 6. Vehicle Notes / Workshop Notes Section (Change 30) */}
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center text-xs font-bold border border-amber-200">
                <FaStickyNote />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-xs leading-tight">Vehicle Notes / Workshop Notes</h3>
                <p className="text-[10px] text-gray-500">Service remarks, workshop special instructions, and vehicle comments</p>
              </div>
            </div>
            
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
            {/* Workshop Notes Card */}
            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1">
                <FaWrench className="text-blue-500 text-[10px]" /> Workshop Notes 
              </span>
              <p className="text-xs text-gray-800 leading-relaxed font-medium">
                {currentVehicle?.workshopNotes ||
                  vehicleSummaryData?.workshopNotes ||
                  activeBooking?.workshopNotes ||
                  activeBooking?.instructions ||
                  currentVehicle?.specialInstructions ||
                  "No workshop notes recorded."}
              </p>
            </div>

            {/* Vehicle Remarks & Customer Notes Card */}
            <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-200 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase flex items-center gap-1">
                <FaClipboardList className="text-amber-500 text-[10px]" /> Vehicle Notes
              </span>
              <p className="text-xs text-gray-800 leading-relaxed font-medium">
                {currentVehicle?.vehicleNotes ||
                  currentVehicle?.notes ||
                  vehicleSummaryData?.vehicleNotes ||
                  vehicleSummaryData?.notes ||
                  customer?.notes ||
                  "No adverse vehicle remarks or open alerts recorded in Keyloop Autoline."}
              </p>
            </div>
          </div>
        </div>

        {/* 7. Vehicle Insurance / Policy Contracts from Vehicle Summary API */}
        {hasInsurance && (
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-2xs flex flex-col gap-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <span className="font-bold text-gray-900 flex items-center gap-1.5 text-xs">
                <FaFileAlt className="text-emerald-600" /> Vehicle Insurance / Policy Contracts
              </span>
              <span className="font-bold text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-[11px]">
              {Array.isArray(vehicleContracts) ? (
                vehicleContracts.map((c, cIdx) => (
                  <div
                    key={cIdx}
                    className="p-2.5 bg-slate-50 rounded-lg border border-gray-200 space-y-1"
                  >
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-medium">
                        {c.provider || c.insuranceCompany || "Policy"}:
                      </span>
                      <span className="font-bold text-gray-900">
                        {c.contractNumber ||
                          c.policyNumber ||
                          c.number ||
                          `Policy #${cIdx + 1}`}
                      </span>
                    </div>
                    {c.type && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">Type:</span>
                        <span className="font-mono text-gray-700">
                          {c.type}
                        </span>
                      </div>
                    )}
                    {c.expiryDate && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400">Expires:</span>
                        <span className="font-semibold text-gray-800">
                          {c.expiryDate}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-2 bg-slate-50 rounded border border-gray-200">
                  <span className="font-semibold text-gray-800">
                    {String(vehicleContracts)}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* RIGHT SIDEBAR: Vehicle Packages (Inline Layout Column, No Z-index Modal Backdrop) */}
      {isPackagesDrawerOpen && (
        <aside className="w-full xl:w-[440px] 2xl:w-[480px] shrink-0 sticky top-2 sm:top-5 z-10 transition-all duration-300 bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white px-4 py-3.5 flex items-center justify-between border-b border-blue-900/40 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                <FaCar className="text-sm" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-sm tracking-wide truncate">
                    Vehicle Packages
                  </h3>
                  <span className="bg-blue-500/30 text-blue-200 border border-blue-400/30 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                    {packagesList.length} Total
                  </span>
                </div>
                <p className="text-[10px] text-blue-200/80 truncate font-mono">
                  {description || makeModel || 'Vehicle'} {vin ? `• ${vin}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsPackagesDrawerOpen(false)}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Close Packages Sidebar"
            >
              <FaTimes className="text-xs" />
            </button>
          </div>

          {/* Quick Search */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 shrink-0">
            {/* Search Bar */}
            <div className="relative">
              <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
              <input
                type="text"
                value={packageInlineFilter}
                onChange={(e) => setPackageInlineFilter(e.target.value)}
                placeholder="Search packages by keyword, VIN, date, code..."
                className="w-full pl-7 pr-7 py-1.5 bg-white border border-gray-300 focus:border-blue-500 rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:outline-none transition shadow-2xs font-medium"
              />
              {packageInlineFilter && (
                <button
                  type="button"
                  onClick={() => setPackageInlineFilter('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 font-bold text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Packages List */}
          <div className="max-h-[calc(100vh-280px)] overflow-y-auto p-3 space-y-2 bg-slate-50/50">
            {drawerFilteredPackages.length === 0 ? (
              <div className="p-6 text-center flex flex-col items-center justify-center text-gray-400">
                <FaCar className="text-2xl mb-1.5 text-gray-300" />
                <p className="text-xs font-semibold text-gray-600">No packages found</p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {packageInlineFilter ? `No results matching "${packageInlineFilter}"` : 'No package options installed on this vehicle'}
                </p>
              </div>
            ) : (
              drawerFilteredPackages.map((pkg, idx) => {
                const desc = pkg.packageDescription || 'Package Option';
                const isRemovable = desc.includes('(Removable)');
                const isWarranty =
                  desc.toLowerCase().includes('warranty') ||
                  desc.toLowerCase().includes('warr') ||
                  desc.toLowerCase().includes('bsi') ||
                  desc.toLowerCase().includes('insurance') ||
                  desc.toLowerCase().includes('service');
                const cleanDesc = desc.replace(/\s*\(Removable\)\s*/i, '').trim();

                return (
                  <div 
                    key={idx}
                    className="p-3 bg-white rounded-xl border border-slate-200/90 hover:border-blue-300 hover:shadow-xs transition flex flex-col gap-2"
                  >
                    {/* Title & Badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-gray-900 text-[11px] leading-snug">
                          {cleanDesc}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                        {pkg.vehicleNumber && (
                          <span 
                            className="font-mono text-[9px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200"
                            title="Vehicle Number"
                          >
                            Veh #{pkg.vehicleNumber}
                          </span>
                        )}
                        {(pkg.sequenceNumber !== undefined && pkg.sequenceNumber !== null && pkg.sequenceNumber !== '') && (
                          <span 
                            className="font-mono text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200"
                            title="Sequence Number"
                          >
                            Seq #{pkg.sequenceNumber}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Metadata: Registration Date & VIN */}
                    {(pkg.registrationDate || pkg.vin) && (
                      <div className="flex items-center justify-between gap-2 text-[10px] text-gray-500 font-medium px-2 py-1 bg-slate-50/90 rounded-lg border border-slate-100">
                        {pkg.registrationDate ? (
                          <span className="flex items-center gap-1">
                            <FaCalendarAlt className="text-gray-400 text-[9px]" />
                            <span className="text-gray-400">Reg:</span>
                            <strong className="text-gray-800 font-semibold">{pkg.registrationDate}</strong>
                          </span>
                        ) : <span />}
                        {pkg.vin && (
                          <span className="font-mono text-[9px] text-gray-500 truncate max-w-[170px]" title={`VIN: ${pkg.vin}`}>
                            VIN: {pkg.vin}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Tags */}
                    <div className="flex items-center gap-1 flex-wrap pt-0.5">
                      {isRemovable && (
                        <span className="text-[9px] bg-amber-50 text-amber-800 font-extrabold px-1.5 py-0.2 rounded border border-amber-200">
                          Removable
                        </span>
                      )}
                      {isWarranty && (
                        <span className="text-[9px] bg-purple-50 text-purple-800 font-extrabold px-1.5 py-0.2 rounded border border-purple-200">
                          BSI / Warranty / Service
                        </span>
                      )}
                      <span className="text-[9px] text-gray-500 bg-gray-50 px-1.5 py-0.2 rounded border border-gray-100 font-medium">
                        Factory Equipment
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
            <span className="text-gray-500 text-[10px] font-medium">
              Showing {drawerFilteredPackages.length} of {packagesList.length} packages
            </span>
            <button
              type="button"
              onClick={() => setIsPackagesDrawerOpen(false)}
              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors cursor-pointer text-xs"
            >
              Close
            </button>
          </div>
        </aside>
      )}

      {/* Vehicle Packages Breakdown Modal */}
      <VehiclePackagesModal
        isOpen={isPackagesModalOpen}
        onClose={() => setIsPackagesModalOpen(false)}
        vehicle={currentVehicle}
      />

      {/* Vehicle Ownership Transfer / Link Modal */}
      <VehicleOwnershipTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        initialVin={vin}
        initialGroup={group}
        onSuccess={() => {
          handleRefreshAll();
        }}
      />
    </div>
  );
}

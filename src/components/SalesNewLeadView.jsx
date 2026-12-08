import React, { useState, useEffect, useRef } from "react";
import { useCustomer, isExistingCustomer } from "../context/CustomerContext";
import {
  apiFetch,
  submitLeadIntake,
  executeRpaCase,
  convertProspectToCustomer,
  createComplaintCase,
  getRpaCaseStatus,
  fetchEnquiryDetails,
  isValidUuid,
} from "../utils/api";
import {
  FaUserPlus,
  FaUserCheck,
  FaExclamationTriangle,
  FaPaperPlane,
  FaSpinner,
  FaSearch,
  FaBell,
  FaCheckCircle,
  FaStar,
  FaInfoCircle,
  FaRedo,
  FaClock,
  FaChevronDown,
  FaCheck,
  FaTh,
  FaBullhorn,
  FaBuilding,
  FaUser,
  FaEnvelope,
  FaPhoneAlt,
  FaCar,
  FaList,
  FaMapMarkerAlt,
  FaRegFileAlt,
  FaTasks,
} from "react-icons/fa";
import SalesCreateTaskView from "./SalesCreateTaskView";
import { getFullMobileNumber, isFullMobileNumber } from "../utils/phoneUtils";
import {
  BRAND_OPTIONS,
  getModelsForBrand,
  GEELY_BRANCHES,
  BMW_BRANCHES,
  INEOS_BRANCHES,
  getBranchesForGroup,
} from "../data/brandModels";

/**
 * CustomSelect - Compact dropdown that ALWAYS opens downwards with medium scrollbar height
 */
function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = "-- Select --",
  searchable = true,
  searchPlaceholder = "Search...",
  required = false,
  icon = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "object" ? opt : { value: opt, label: opt },
  );

  const selectedOption =
    normalizedOptions.find((o) => o.value === value) ||
    (value ? { value, label: value } : null);

  const filteredOptions = normalizedOptions.filter((o) =>
    (o.label || o.value || "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div
      className={`relative w-full ${isOpen ? "z-50" : "z-10"}`}
      ref={containerRef}
    >
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className={`w-full h-8 px-2 bg-white border rounded-lg font-semibold text-gray-800 text-left flex items-center justify-between cursor-pointer shadow-2xs text-xs transition-all ${
          isOpen
            ? "border-blue-500 ring-2 ring-blue-100"
            : "border-slate-200/90 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center min-w-0 flex-1">
          {icon && (
            <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
              {icon}
            </div>
          )}
          <span className="truncate">
            {selectedOption ? (
              selectedOption.label
            ) : (
              <span className="text-gray-400 font-normal">{placeholder}</span>
            )}
          </span>
        </div>
        <FaChevronDown
          className={`text-gray-400 text-[9px] shrink-0 ml-1 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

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

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 flex flex-col gap-1 animate-in fade-in slide-in-from-top-1">
          {searchable && normalizedOptions.length > 8 && (
            <div className="relative p-1">
              <FaSearch className="absolute left-3 top-3 text-gray-400 text-[10px]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full pl-7 pr-2 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div className="max-h-48 overflow-y-auto flex flex-col gap-0.5 pr-0.5 divide-y divide-gray-50 text-xs">
            {filteredOptions.length === 0 ? (
              <div className="p-2.5 text-center text-gray-400 text-xs">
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
                    }}
                    className={`w-full px-2.5 py-2 text-left text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? "bg-blue-600 text-white font-bold"
                        : "text-gray-800 hover:bg-blue-50 hover:text-blue-700 font-medium"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <FaCheck className="text-[10px] shrink-0 ml-1.5 text-white" />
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

const LEAD_SOURCES = [
  "CRM Inbound",
  "CRM Outbound",
  "CRM Digital Media / Online Enquiries",
  "CRM Service Booking Lead",
];

const LEAD_ORIGINS = [
  "BMW Test Drive - EN",
  "BMW Test Drive - AR",
  "BMW Web Enquiry",
  "Geely Test Drive - EN",
  "Geely Web Enquiry",
  "MINI Test Drive",
  "Motorrad Test Drive",
  "Showroom Walk-in",
  "Website Inquiry",
  "Digital Campaign",
  "Call Center Inbound",
  "Direct Referral",
];

const TITLE_OPTIONS = ["Mr", "Ms", "Mrs", "Messrs", "Dr", "Prof", "Eng"];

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

export default function SalesNewLeadView({ 
  onNavigateToEnquiries, 
  initialInnerTab = "enquiry",
  mode = "sales" 
}) {
  const isService = mode === "service";
  const { 
    customer, 
    currentMobile, 
    group: contextGroup,
    setEnquiries,
    setEnquiryNumber 
  } = useCustomer();
  const hasCustomer = isExistingCustomer(customer);
  const group =
    contextGroup ||
    customer?.keyloopGroup ||
    new URLSearchParams(window.location.search).get("group") ||
    "";
  const customerNumber = customer?.customerNumber || "";
  const vin =
    customer?.vin || (customer?.vehicles && customer?.vehicles[0]?.vin) || "";

  const [innerTab, setInnerTab] = useState(initialInnerTab || "enquiry"); // "enquiry" | "salesTask"
  const [activeTab, setActiveTab] = useState("lead"); // "lead" | "complaint"

  useEffect(() => {
    if (initialInnerTab) {
      setInnerTab(initialInnerTab);
    }
  }, [initialInnerTab]);

  const navigateToEnquiriesTab = (newEnquiryObj) => {
    sessionStorage.setItem("last_enquiry_created_time", String(Date.now()));
    if (typeof onNavigateToEnquiries === "function") {
      onNavigateToEnquiries(newEnquiryObj);
    }
    window.dispatchEvent(
      new CustomEvent("switchSalesTab", { detail: "Enquiries" }),
    );
  };

  // ----------------------------------------------------
  // 1. LEAD STATE & HANDLERS
  // ----------------------------------------------------
  const resolveMake = (val) => {
    if (!val) return "BMW";
    const norm = String(val).trim().toUpperCase();
    if (BRAND_OPTIONS.some((b) => b.code === norm)) return norm;
    if (norm === "GEELY") return "GEELY";
    if (norm === "ROLLS-ROYCE" || norm === "ROLLS_ROYCE") return "ROLLS";
    if (norm === "BMW_I" || norm === "BMW I") return "BMWI";
    if (norm === "BMW_MOTORRAD" || norm === "MOTORRAD") return "BMWMOTO";
    return norm;
  };

  const initialMake = resolveMake(group || customer?.keyloopGroup || "BMW");
  const [make, setMake] = useState(initialMake);
  const [model, setModel] = useState(() => customer?.model || "");

  // Determine branch list dynamically based on group / make
  const getBranches = () => {
    const mk = String(make || "").toUpperCase();
    if (mk === "INEOS") {
      return INEOS_BRANCHES;
    }
    if (["GEELY", "GALAXY", "RIDDARA"].includes(mk)) {
      return GEELY_BRANCHES;
    }
    const grp = String(group || customer?.keyloopGroup || "").toUpperCase();
    if (grp.includes("INEOS")) {
      return INEOS_BRANCHES;
    }
    if (grp.includes("GEELY")) {
      return GEELY_BRANCHES;
    }
    return BMW_BRANCHES;
  };

  const currentBranches = getBranches();

  const [title, setTitle] = useState(() =>
    customer?.salutation ? customer.salutation.replace(/\.$/, "").trim() : "Mr",
  );
  const [firstname, setFirstname] = useState(() => customer?.firstName || "");
  const [surname, setSurname] = useState(() => customer?.surname || "");
  const [email, setEmail] = useState(
    () => customer?.email || customer?.emailRaw || "",
  );
  const [mobile, setMobile] = useState(
    () => getFullMobileNumber(customer) || currentMobile || "",
  );
  const [origin, setOrigin] = useState(
    group ? `${group} Test Drive - EN` : "Test Drive - EN",
  );
  const [source, setSource] = useState(() => {
    if (isService) return "CRM Service Booking Lead";
    return LEAD_SOURCES[0];
  });

  useEffect(() => {
    if (isService) {
      setSource("CRM Service Booking Lead");
    }
  }, [isService]);
  const [branch, setBranch] = useState(() => {
    if (
      customer?.branchCode &&
      currentBranches.some((b) => b.code === customer.branchCode)
    ) {
      return customer.branchCode;
    }
    return currentBranches[0]?.code || "10";
  });
  const [newused, setNewused] = useState("NEW");
  const [dealershipLocation, setDealershipLocation] = useState(() => {
    const brObj = currentBranches.find(
      (b) => b.code === (customer?.branchCode || "10"),
    );
    return brObj ? brObj.name : currentBranches[0]?.name || "Sheikh Zayed Rd";
  });
  const [notes, setNotes] = useState("");
  const [submittingLead, setSubmittingLead] = useState(false);
  const [leadResponseToast, setLeadResponseToast] = useState(null);

  const currentModels = getModelsForBrand(make);
  const originOptions = Array.from(new Set([origin, ...LEAD_ORIGINS])).filter(
    Boolean,
  );
  const titleOptions = Array.from(new Set([title, ...TITLE_OPTIONS])).filter(
    Boolean,
  );

  useEffect(() => {
    if (customer && customer.customerNumber) {
      if (customer?.salutation) {
        const cleanSal = customer?.salutation?.replace(/\.$/, "").trim();
        setTitle(cleanSal || customer?.salutation);
      }
      setFirstname(customer?.firstName || "");
      setSurname(customer?.surname || "");
      setEmail(customer?.email || customer?.emailRaw || "");
      const fullMobile = getFullMobileNumber(customer, currentMobile);
      if (fullMobile) {
        setMobile(fullMobile);
      } else if (customer?.mobile && isFullMobileNumber(customer.mobile)) {
        setMobile(customer.mobile);
      } else if (isFullMobileNumber(currentMobile)) {
        setMobile(currentMobile);
      }
      if (customer?.branchCode) {
        const rawBr = String(customer.branchCode).trim();
        const safeBr = (rawBr === "210" || rawBr === "410") ? "10" : rawBr;
        setBranch(currentBranches.some((b) => b.code === safeBr) ? safeBr : "10");
      }
      if (customer?.keyloopGroup) {
        const detectedMake = resolveMake(customer.keyloopGroup);
        setMake(detectedMake);
        const models = getModelsForBrand(detectedMake);
        if (customer?.model && models.includes(customer.model)) {
          setModel(customer.model);
        }
      }
    } else {
      // Clean state for New Customer / Prospect intake
      setTitle("Mr");
      setFirstname("");
      setSurname("");
      setEmail("");
      setMobile(currentMobile || "");
      setModel("");
      setNotes("");
    }
  }, [customer, currentMobile]);

  useEffect(() => {
    if (group && group !== make) {
      const resolved = resolveMake(group);
      setMake(resolved);
      setModel("");
    }
  }, [group]);

  // Keep branch valid if switching between Geely & BMW
  useEffect(() => {
    if (!currentBranches.some((b) => b.code === branch)) {
      setBranch(currentBranches[0]?.code || "10");
    }
  }, [currentBranches, branch]);

  const handleMakeChange = (newMake) => {
    setMake(newMake);
    setModel("");
    setOrigin(`${newMake} Test Drive - EN`);
    setNotes("");
  };

  const handleModelChange = (newModel) => {
    setModel(newModel);
    if (!notes || notes.startsWith("Model : '")) {
      setNotes(newModel ? `Model : '${newModel}'` : "");
    }
  };

  const handleBranchChange = (newBranch) => {
    setBranch(newBranch);
    const brObj = currentBranches.find((b) => b.code === newBranch);
    const brName = brObj ? brObj.name : "Sheikh Zayed Rd";
    setDealershipLocation(brName);
    if (model) {
      setNotes(`Location : ${brName}, Model : '${model}'`);
    }
  };

  // ----------------------------------------------------
  // ASSIGNED SALESPERSON POLLING STATE & TIMERS
  // ----------------------------------------------------
  const [salespersonPollState, setSalespersonPollState] = useState(null);
  const [isManualChecking, setIsManualChecking] = useState(false);
  const pollingTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);
  const pollStateRef = useRef(null);

  useEffect(() => {
    pollStateRef.current = salespersonPollState;
  }, [salespersonPollState]);

  useEffect(() => {
    return () => {
      if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  const formatMinutesSeconds = (totalSeconds) => {
    if (totalSeconds <= 0) return "0s";
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs < 10 ? "0" : ""}${secs}s`;
    }
    return `${secs}s`;
  };

  const performSalespersonCheck = async (currentState) => {
    if (!currentState) return null;
    const {
      taskId,
      enquiryId,
      group: targetGroup,
      customerNumber: targetCustNo,
      mobile: targetMobile,
    } = currentState;
    let resolvedEnqId = enquiryId;

    // 1. Check RPA task status if taskId exists and is a valid UUID
    if (taskId && isValidUuid(taskId)) {
      try {
        const taskData = await getRpaCaseStatus(taskId);
        if (taskData) {
          const resObj = taskData.result || {};
          const directName =
            resObj.salesperson ||
            resObj.salesPerson ||
            resObj.salesExecutive ||
            resObj.assignedTo ||
            resObj.advisor?.name;
          const directCode =
            resObj.salesExecutiveId ||
            resObj.salespersonId ||
            resObj.advisor?.code ||
            taskData.salesExecutiveId ||
            "";
          const hasValidName =
            directName &&
            typeof directName === "string" &&
            directName.trim() &&
            directName.toLowerCase() !== "null" &&
            directName !== "N/A";
          const hasValidCode =
            directCode &&
            typeof directCode === "string" &&
            directCode.trim() &&
            directCode.toLowerCase() !== "null";
          if (hasValidName || hasValidCode) {
            return {
              salesperson: {
                name: hasValidName ? directName.trim() : directCode.trim(),
                code: String(directCode || "").trim(),
                email: resObj.advisor?.email || resObj.email || "",
                branch: resObj.branch || "",
              },
              enquiryId:
                resObj.enquiryId || resObj.enquiryNumber || resolvedEnqId,
            };
          }

          if (!resolvedEnqId && (resObj.enquiryId || resObj.enquiryNumber)) {
            resolvedEnqId = String(
              resObj.enquiryId || resObj.enquiryNumber,
            ).trim();
          }
        }
      } catch (err) {
        console.warn("RPA task check warning:", err);
      }
    }

    // 2. Query Keyloop Enquiry Endpoint if enquiryId is known
    if (
      resolvedEnqId &&
      resolvedEnqId !== "CONVERTED" &&
      resolvedEnqId !== "CREATED" &&
      resolvedEnqId !== taskId
    ) {
      try {
        const enqData = await fetchEnquiryDetails(
          targetGroup || "BMW",
          resolvedEnqId,
        );
        if (enqData) {
          const adv = enqData.advisor || {};
          const advName =
            adv.name ||
            enqData.salesExecutive ||
            (adv.code ? `Advisor: ${adv.code}` : "");
          if (
            advName &&
            advName !== "N/A" &&
            advName.toLowerCase() !== "null" &&
            advName.trim()
          ) {
            return {
              salesperson: {
                name: advName,
                code: String(adv.code || enqData.salesExecutiveId || "").trim(),
                email: adv.email || "",
                branch:
                  enqData.branchName ||
                  (enqData.branchCode ? `Branch ${enqData.branchCode}` : ""),
              },
              enquiryId: resolvedEnqId,
            };
          }
        }
      } catch (err) {
        console.warn("Keyloop enquiry check warning:", err);
      }
    }

    // 3. Fallback: Query enquiries list by mobile or customerNumber
    if (targetMobile || targetCustNo) {
      try {
        const params = new URLSearchParams();
        params.set("group", targetGroup || "BMW");
        if (targetCustNo) params.set("customerNumber", targetCustNo);
        else if (targetMobile)
          params.set("mobile", targetMobile.replace(/[^0-9]/g, ""));
        const searchRes = await apiFetch(
          `/api/v1/enquiries?${params.toString()}`,
        );
        if (searchRes && searchRes.ok && searchRes.data) {
          const list = Array.isArray(searchRes.data)
            ? searchRes.data
            : [searchRes.data];
          if (list.length > 0) {
            const newest = list[0];
            const adv = newest.advisor || {};
            const advName = adv.name || newest.salesExecutive;
            if (
              advName &&
              advName !== "N/A" &&
              advName.toLowerCase() !== "null" &&
              advName.trim()
            ) {
              return {
                salesperson: {
                  name: advName,
                  code: String(
                    adv.code || newest.salesExecutiveId || "",
                  ).trim(),
                  email: adv.email || "",
                  branch: newest.branchName || "",
                },
                enquiryId:
                  newest.enquiryNumber || newest.enquiryId || resolvedEnqId,
              };
            }
          }
        }
      } catch (err) {
        console.warn("Fallback enquiry search warning:", err);
      }
    }

    return { salesperson: null, enquiryId: resolvedEnqId };
  };

  const applyResolvedSalespersonToEnquiries = (taskId, res) => {
    if (!res) return;
    const resolvedEnqId = res.enquiryId ? String(res.enquiryId).trim() : "";
    const resolvedCode = res.salesperson?.code ? String(res.salesperson.code).trim() : "";
    const resolvedName = res.salesperson?.name ? String(res.salesperson.name).trim() : "";

    if (resolvedEnqId && resolvedEnqId !== "CONVERTED" && resolvedEnqId !== "CREATED" && resolvedEnqId !== taskId && setEnquiryNumber) {
      setEnquiryNumber(resolvedEnqId);
    }

    if (setEnquiries && (resolvedEnqId || resolvedCode || resolvedName)) {
      setEnquiries((prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((e) => {
          const matchesTask = taskId && e.taskId === taskId;
          const matchesEnq = resolvedEnqId && (String(e.enquiryNumber) === resolvedEnqId || String(e.enquiryId) === resolvedEnqId);
          if (!matchesTask && !matchesEnq && !e.isNew) return e;
          return {
            ...e,
            ...(resolvedEnqId && resolvedEnqId !== "CONVERTED" && resolvedEnqId !== "CREATED"
              ? { enquiryNumber: resolvedEnqId, enquiryId: resolvedEnqId }
              : {}),
            ...(resolvedCode ? { salesExecutiveId: resolvedCode } : {}),
            ...(resolvedName || resolvedCode
              ? {
                  advisor: {
                    ...(e.advisor || {}),
                    name: resolvedName || e.advisor?.name || resolvedCode,
                    code: resolvedCode || e.advisor?.code || "",
                    email: res.salesperson?.email || e.advisor?.email || "",
                  },
                }
              : {}),
          };
        });
      });
    }
  };

  const startSalespersonPolling = ({
    taskId,
    enquiryId,
    group: tGroup,
    customerNumber: tCustNo,
    mobile: tMobile,
    branchLabel: tBranch,
  }) => {
    if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);

    const initialState = {
      status: "POLLING_IMMEDIATE",
      taskId: taskId ? String(taskId) : "",
      enquiryId: enquiryId ? String(enquiryId) : "",
      group: tGroup || group || "BMW",
      customerNumber: tCustNo ? String(tCustNo) : "",
      mobile: tMobile || "",
      branch: tBranch || "",
      salesperson: null,
      elapsedSeconds: 0,
      nextCheckSeconds: 240,
      lastCheckedAt: new Date().toLocaleTimeString(),
    };

    setSalespersonPollState(initialState);
    pollStateRef.current = initialState;

    // Immediate check
    performSalespersonCheck(initialState).then((res) => {
      if (res?.salesperson) {
        applyResolvedSalespersonToEnquiries(initialState.taskId, res);
        setSalespersonPollState((prev) =>
          prev
            ? {
                ...prev,
                status: "ASSIGNED",
                salesperson: res.salesperson,
                enquiryId: res.enquiryId || prev.enquiryId,
              }
            : null,
        );
        return;
      }
      if (res?.enquiryId && !initialState.enquiryId) {
        applyResolvedSalespersonToEnquiries(initialState.taskId, res);
        setSalespersonPollState((prev) =>
          prev ? { ...prev, enquiryId: res.enquiryId } : null,
        );
      }
    });

    let currentElapsed = 0;
    pollingTimerRef.current = setInterval(async () => {
      currentElapsed += 1;
      const cur = pollStateRef.current;
      if (!cur || cur.status === "ASSIGNED") {
        clearInterval(pollingTimerRef.current);
        return;
      }

      setSalespersonPollState((prev) =>
        prev ? { ...prev, elapsedSeconds: currentElapsed } : null,
      );

      // Poll check every 3 seconds
      if (currentElapsed % 3 === 0) {
        const checkResult = await performSalespersonCheck(cur);
        if (checkResult?.salesperson) {
          clearInterval(pollingTimerRef.current);
          applyResolvedSalespersonToEnquiries(cur.taskId, checkResult);
          setSalespersonPollState((prev) =>
            prev
              ? {
                  ...prev,
                  status: "ASSIGNED",
                  salesperson: checkResult.salesperson,
                  enquiryId: checkResult.enquiryId || prev.enquiryId,
                }
              : null,
          );
          return;
        }
        if (checkResult?.enquiryId && !cur.enquiryId) {
          applyResolvedSalespersonToEnquiries(cur.taskId, checkResult);
          setSalespersonPollState((prev) =>
            prev ? { ...prev, enquiryId: checkResult.enquiryId } : null,
          );
        }
      }

      // If reached 60 seconds without salesperson, transition to Phase 2 (Waiting for 5 min)
      if (currentElapsed >= 60) {
        clearInterval(pollingTimerRef.current);
        startFiveMinuteCountdown();
      }
    }, 1000);
  };

  const startFiveMinuteCountdown = () => {
    setSalespersonPollState((prev) =>
      prev
        ? {
            ...prev,
            status: "WAITING_5MIN",
            nextCheckSeconds: 240,
          }
        : null,
    );

    let remainingSeconds = 240;
    countdownTimerRef.current = setInterval(async () => {
      remainingSeconds -= 1;
      const cur = pollStateRef.current;
      if (!cur || cur.status === "ASSIGNED") {
        clearInterval(countdownTimerRef.current);
        return;
      }

      setSalespersonPollState((prev) =>
        prev ? { ...prev, nextCheckSeconds: remainingSeconds } : null,
      );

      if (remainingSeconds <= 0) {
        clearInterval(countdownTimerRef.current);
        // At 5 minutes: trigger automatic 5-min verification check
        setSalespersonPollState((prev) =>
          prev ? { ...prev, status: "POLLING_5MIN" } : null,
        );
        const finalCheck = await performSalespersonCheck(cur);
        if (finalCheck?.salesperson) {
          setSalespersonPollState((prev) =>
            prev
              ? {
                  ...prev,
                  status: "ASSIGNED",
                  salesperson: finalCheck.salesperson,
                  enquiryId: finalCheck.enquiryId || prev.enquiryId,
                }
              : null,
          );
        } else {
          setSalespersonPollState((prev) =>
            prev
              ? {
                  ...prev,
                  status: "WAITING_5MIN",
                  nextCheckSeconds: 300,
                  lastCheckedAt: new Date().toLocaleTimeString(),
                }
              : null,
          );
        }
      }
    }, 1000);
  };

  const handleManualCheckNow = async () => {
    const cur = pollStateRef.current;
    if (!cur) return;
    setIsManualChecking(true);
    try {
      const res = await performSalespersonCheck(cur);
      if (res?.salesperson) {
        if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        setSalespersonPollState((prev) =>
          prev
            ? {
                ...prev,
                status: "ASSIGNED",
                salesperson: res.salesperson,
                enquiryId: res.enquiryId || prev.enquiryId,
              }
            : null,
        );
      } else {
        setSalespersonPollState((prev) =>
          prev
            ? {
                ...prev,
                lastCheckedAt: new Date().toLocaleTimeString(),
                enquiryId: res?.enquiryId || prev.enquiryId,
              }
            : null,
        );
      }
    } finally {
      setIsManualChecking(false);
    }
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();
    setSubmittingLead(true);
    setLeadResponseToast(null);

    const dynamicGroup = group || customer?.keyloopGroup || "BMW";
    const formattedMobile = formatMobileForLead(mobile);
    const brObj = currentBranches.find((b) => b.code === branch);
    const branchLabel = brObj
      ? `${brObj.code} - ${brObj.name}`
      : `${branch} - ${dealershipLocation || "Sheikh Zayed Rd"}`;
    const fullName =
      `${firstname} ${surname}`.trim() ||
      customer?.fullName ||
      "Valued Prospect";

    // If active profile is a Prospect with a prospect ID, use RPA Case: CONVERT_PROSPECT_TO_ENQUIRY (Item 4 in RPA collection)
    const prospectId =
      customer?.prospectNumber ||
      (customer?.isProspect ? customer?.customerNumber || customer?.id : null);
    if (prospectId) {
      const isIneosGroup = String(dynamicGroup).toUpperCase() === "INEOS";
      const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];
      const nextMonthStr = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];

      const rpaPayload = isIneosGroup
        ? {
            group: "INEOS",
            prospectId: String(prospectId),
            customerName: fullName,
            branch: branchLabel,
            titleCode: (title || customer?.salutation || "Mr").replace(/\.$/, ""),
            area: customer?.location?.area || "Dubai",
            city: customer?.location?.city || "Dubai",
            country: customer?.nationality || "United Arab Emirates",
            sourceOfInformation: customer?.sourceOfInformation || "EMI",
            dob: customer?.dateOfBirth || customer?.dob || "",
            personalId:
              customer?.personalId ||
              String(Math.floor(1000000000 + Math.random() * 9000000000)),
            dataVerified: customer?.dataVerified || "DV 11/2026",
            vehicleType: (newused || "new").toLowerCase(),
            manufacturer: make || "INEOS",
            model: model || "Station Wagon",
            purchaseType: "Private",
            dateRequired: nextMonthStr,
            vehicleDescription:
              notes?.trim() || `${make || "INEOS"} ${model || "Station Wagon"}`.trim(),
            notes: notes?.trim() || "Customer interested",
            salesExecutiveId: customer?.salesExecutiveId || "pattepu",
            dueDate: tomorrowStr,
            dueTime: "11:00",
          }
        : {
            prospectId: String(prospectId),
            customerName: fullName,
            group: dynamicGroup,
            branch: branchLabel,
            titleCode: title || customer?.salutation || "Mr.",
            area: customer?.location?.area || "Dubai",
            city: customer?.location?.city || "Dubai",
            country: customer?.nationality || "United Arab Emirates",
            postcode: "",
            source: isService ? "CRM Service Booking Lead" : (source || customer?.leadSource || "Inbound"),
            dob: customer?.dateOfBirth || "",
            vehicleType: (newused || "new").toLowerCase(),
            manufacturer: make || "BMW",
            model: model || "",
            purchaseType: "",
            dateRequired: "",
          };

      try {
        const result = await executeRpaCase(
          "CONVERT_PROSPECT_TO_ENQUIRY",
          rpaPayload,
          {
            createdBy: "genesys",
          },
        );

        const enqId =
          result?.result?.enquiryId ||
          result?.result?.enquiryNumber ||
          result?.taskId ||
          "CONVERTED";
        const displayEnqId =
          enqId !== "CONVERTED" && enqId !== result?.taskId
            ? String(enqId)
            : `ENQ-${Date.now().toString().slice(-6)}`;

        const newEnquiryObj = {
          enquiryNumber: displayEnqId,
          enquiryId: String(enqId),
          taskId: result?.taskId,
          isNew: true,
          status: "OPEN",
          outcome: "OPEN",
          make: make.trim() || dynamicGroup,
          model: model.trim() || "Vehicle Enquiry",
          brand: make.trim() || dynamicGroup,
          customer: {
            name: fullName,
            mobile: formattedMobile,
            customerNumber: String(prospectId),
          },
          advisor: {
            name: "Assignment in progress",
          },
          branchName: branchLabel,
          createdDate: new Date().toISOString().split("T")[0],
          notes: notes || "",
        };

        if (setEnquiries) {
          setEnquiries((prev) => [
            newEnquiryObj,
            ...(Array.isArray(prev)
              ? prev.filter((e) => String(e.enquiryNumber || e.enquiryId) !== displayEnqId)
              : []),
          ]);
        }
        if (setEnquiryNumber) {
          setEnquiryNumber(displayEnqId);
        }

        startSalespersonPolling({
          taskId: result?.taskId,
          enquiryId:
            enqId !== "CONVERTED" && enqId !== result?.taskId
              ? String(enqId)
              : "",
          group: dynamicGroup,
          customerNumber: prospectId,
          mobile: formattedMobile,
          branchLabel,
        });

        navigateToEnquiriesTab(newEnquiryObj);
        setSubmittingLead(false);
        return;
      } catch (err) {
        console.warn(
          "Prospect to Enquiry RPA failed, falling back to Lead Intake API:",
          err,
        );
      }
    }

    // Default flow: New Lead Intake submission (for brand-new unassigned web prospects)
    const computedLocation =
      dealershipLocation.trim() || "Sheikh Zayed Road Dubai";

    const payload = {
      firstName: firstname.trim(),
      lastName: surname.trim(),
      email: email.trim(),
      mobile: formattedMobile,
      make: make.trim(),
      model: model.trim(),
      newUsed: (newused || "new").toLowerCase(),
      location: computedLocation,
      title: title || "",
      leadOrigin: origin || "",
      leadSource: isService ? "CRM Service Booking Lead" : (source || LEAD_SOURCES[0]),
      branch: branch || "10",
      notes: notes || "",
    };

    try {
      const res = await submitLeadIntake(payload);

      if (res && res.ok && res.data) {
        const refId = res.data.referenceId || "AGMC-SUCCESS";
        const enqId = res.data.enquiryId || res.data.enquiryNumber || refId;

        const newEnquiryObj = {
          enquiryNumber: String(enqId),
          enquiryId: String(enqId),
          referenceId: refId,
          taskId: isValidUuid(res.data.taskId) ? res.data.taskId : null,
          isNew: true,
          status: "OPEN",
          outcome: "OPEN",
          make: make.trim() || dynamicGroup,
          model: model.trim() || "New Lead Enquiry",
          brand: make.trim() || dynamicGroup,
          customer: {
            name: `${firstname} ${surname}`.trim() || "New Customer",
            mobile: formattedMobile,
            customerNumber: "",
          },
          advisor: {
            name: "Assignment in progress",
          },
          branchName: branchLabel,
          createdDate: new Date().toISOString().split("T")[0],
          notes: notes || "",
        };

        if (setEnquiries) {
          setEnquiries((prev) => [
            newEnquiryObj,
            ...(Array.isArray(prev)
              ? prev.filter((e) => String(e.enquiryNumber || e.enquiryId) !== String(enqId))
              : []),
          ]);
        }
        if (setEnquiryNumber) {
          setEnquiryNumber(String(enqId));
        }

        startSalespersonPolling({
          taskId: isValidUuid(res.data.taskId) ? res.data.taskId : null,
          referenceId: refId,
          enquiryId: res.data.enquiryId || res.data.enquiryNumber || "",
          group: dynamicGroup,
          customerNumber: null,
          mobile: formattedMobile,
          branchLabel,
        });

        navigateToEnquiriesTab(newEnquiryObj);
      }
    } catch (err) {
      console.error("Failed to submit enquiry:", err);
      setLeadResponseToast({
        isError: true,
        referenceId: "FAILED",
        status: "ERROR",
        message:
          err.message ||
          "Failed to submit enquiry. Please check required fields.",
      });
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleSaveExistingCustomerEnquiry = async (e) => {
    e.preventDefault();
    const custNo = customerNumber || customer?.customerNumber || customer?.id;
    if (!custNo) {
      setLeadResponseToast({
        isError: true,
        referenceId: "FAILED",
        status: "ERROR",
        message:
          "No existing customer number found. Please select a customer or switch to Prospect mode.",
      });
      return;
    }

    setSubmittingLead(true);
    setLeadResponseToast(null);

    const dynamicGroup = group || customer?.keyloopGroup || "BMW";
    const formattedMobile = formatMobileForLead(mobile);
    const brObj = currentBranches.find((b) => b.code === branch);
    const branchLabel = brObj
      ? `${brObj.code} - ${brObj.name}`
      : `${branch} - ${dealershipLocation}`;
    const fullName =
      `${firstname} ${surname}`.trim() ||
      customer?.fullName ||
      customer?.name ||
      "Valued Customer";

    const isIneosGroup = String(dynamicGroup).toUpperCase() === "INEOS";
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    const nextMonthStr = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];

    const payload = isIneosGroup
      ? {
          group: "INEOS",
          customerId: String(custNo),
          customerName: fullName,
          branch: branchLabel,
          vehicleType: (newused || "new").toLowerCase(),
          manufacturer: make || "INEOS",
          model: model || "Station Wagon",
          purchaseType: "Private",
          dateRequired: nextMonthStr,
          vehicleDescription:
            notes?.trim() || `${make || "INEOS"} ${model || "Station Wagon"}`.trim(),
          notes: notes?.trim() || "Customer interested",
          salesExecutiveId: customer?.salesExecutiveId || "pattepu",
          dueDate: tomorrowStr,
          dueTime: "11:00",
        }
      : {
          group: dynamicGroup,
          customerId: String(custNo),
          customerName: fullName,
          branch: branchLabel,
          vehicleType: (newused || "new").toLowerCase(),
          manufacturer: make,
          model: model,
        };

    try {
      const result = await executeRpaCase(
        "CONVERT_PROSPECT_TO_ENQUIRY",
        payload,
        {
          createdBy: "genesys",
        },
      );

      const enqId =
        result?.result?.enquiryId ||
        result?.result?.enquiryNumber ||
        result?.taskId ||
        "CREATED";

      const displayEnqId =
        enqId !== "CREATED" && enqId !== result?.taskId
          ? String(enqId)
          : `ENQ-${Date.now().toString().slice(-6)}`;

      const newEnquiryObj = {
        enquiryNumber: displayEnqId,
        enquiryId: String(enqId),
        taskId: result?.taskId,
        isNew: true,
        status: "OPEN",
        outcome: "OPEN",
        make: make.trim() || dynamicGroup,
        model: model.trim() || "Vehicle Enquiry",
        brand: make.trim() || dynamicGroup,
        customer: {
          name: fullName,
          mobile: formattedMobile,
          customerNumber: String(custNo),
        },
        advisor: {
          name: "Assignment in progress",
        },
        branchName: branchLabel,
        createdDate: new Date().toISOString().split("T")[0],
        notes: notes || "",
      };

      if (setEnquiries) {
        setEnquiries((prev) => [
          newEnquiryObj,
          ...(Array.isArray(prev)
            ? prev.filter((e) => String(e.enquiryNumber || e.enquiryId) !== displayEnqId)
            : []),
        ]);
      }
      if (setEnquiryNumber) {
        setEnquiryNumber(displayEnqId);
      }

      startSalespersonPolling({
        taskId: result?.taskId,
        enquiryId:
          enqId !== "CREATED" && enqId !== result?.taskId ? String(enqId) : "",
        group: dynamicGroup,
        customerNumber: custNo,
        mobile: formattedMobile,
        branchLabel,
      });

      navigateToEnquiriesTab(newEnquiryObj);
    } catch (err) {
      console.warn(
        "Existing customer enquiry RPA error, falling back to Lead Intake:",
        err,
      );
      try {
        const computedLocation =
          dealershipLocation.trim() || "Sheikh Zayed Road Dubai";
        const intakeRes = await submitLeadIntake({
          firstName: firstname.trim(),
          lastName: surname.trim(),
          email: email.trim(),
          mobile: formattedMobile,
          make: make.trim(),
          model: model.trim(),
          newUsed: (newused || "new").toLowerCase(),
          location: computedLocation,
          title: title || "",
          leadOrigin: origin || "",
          leadSource: isService ? "CRM Service Booking Lead" : (source || LEAD_SOURCES[0]),
          branch: branch || "10",
          notes: `Existing Customer #${custNo}. ${notes || ""}`,
        });

        if (intakeRes && intakeRes.ok && intakeRes.data) {
          const refId = intakeRes.data.referenceId || "AGMC-SUCCESS";
          const fallbackEnqId =
            intakeRes.data.enquiryId || intakeRes.data.enquiryNumber || refId;

          const fallbackEnquiryObj = {
            enquiryNumber: String(fallbackEnqId),
            enquiryId: String(fallbackEnqId),
            referenceId: refId,
            taskId: isValidUuid(intakeRes.data.taskId)
              ? intakeRes.data.taskId
              : null,
            isNew: true,
            status: "OPEN",
            outcome: "OPEN",
            make: make.trim() || dynamicGroup,
            model: model.trim() || "Vehicle Enquiry",
            brand: make.trim() || dynamicGroup,
            customer: {
              name: fullName,
              mobile: formattedMobile,
              customerNumber: String(custNo),
            },
            advisor: {
              name: "Assignment in progress",
            },
            branchName: branchLabel,
            createdDate: new Date().toISOString().split("T")[0],
            notes: `Existing Customer #${custNo}. ${notes || ""}`,
          };

          if (setEnquiries) {
            setEnquiries((prev) => [
              fallbackEnquiryObj,
              ...(Array.isArray(prev)
                ? prev.filter((e) => String(e.enquiryNumber || e.enquiryId) !== String(fallbackEnqId))
                : []),
            ]);
          }
          if (setEnquiryNumber) {
            setEnquiryNumber(String(fallbackEnqId));
          }

          startSalespersonPolling({
            taskId: isValidUuid(intakeRes.data.taskId)
              ? intakeRes.data.taskId
              : null,
            referenceId: refId,
            enquiryId:
              intakeRes.data.enquiryId || intakeRes.data.enquiryNumber || "",
            group: dynamicGroup,
            customerNumber: custNo,
            mobile: formattedMobile,
            branchLabel,
          });

          navigateToEnquiriesTab(fallbackEnquiryObj);
        }
      } catch (fallbackErr) {
        setLeadResponseToast({
          isError: true,
          referenceId: "FAILED",
          status: "ERROR",
          message:
            err.message ||
            fallbackErr.message ||
            "Failed to create enquiry for existing customer.",
        });
      }
    } finally {
      setSubmittingLead(false);
    }
  };

  const [convertingProspect, setConvertingProspect] = useState(false);

  const handleConvertProspectToCustomer = async () => {
    const prospectId =
      customer?.prospectNumber ||
      (customer?.isProspect ? customer?.customerNumber || customer?.id : null);
    if (!prospectId) return;

    setConvertingProspect(true);
    setLeadResponseToast(null);
    const dynamicGroup = group || customer?.keyloopGroup || "BMW";
    const formattedMobile = formatMobileForLead(mobile);
    const fullName =
      `${firstname} ${surname}`.trim() ||
      customer?.fullName ||
      "Prospect Customer";

    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();

    const payload = {
      group: dynamicGroup,
      prospectId: String(prospectId),
      customerName: fullName,
      branch: String(branch || "10").split(" - ")[0].trim(),
      titleCode: (title || customer?.salutation || "Mr.").replace(/\.$/, ""),
      area: customer?.location?.area || "Dubai",
      city: customer?.location?.city || "Dubai",
      country: customer?.nationality || "United Arab Emirates",
      personalId: customer?.personalId || "",
      dob: customer?.dateOfBirth || customer?.dob || "",
      dataVerified: customer?.dataVerified || `DV ${mm}/${yyyy}`,
    };

    try {
      const result = await convertProspectToCustomer(payload, {
        createdBy: "genesys",
      });
      setLeadResponseToast({
        isError: false,
        message: "Prospect converted to Customer successfully via Keyloop RPA!",
        taskId: result?.taskId || null,
        status: result?.status || "QUEUED",
        enquiryId: result?.result?.customerId || prospectId,
      });
    } catch (err) {
      setLeadResponseToast({
        isError: true,
        message: err?.message || "Failed to convert prospect to customer.",
      });
    } finally {
      setConvertingProspect(false);
    }
  };

  const handleSubmitEnquiry = (e) => {
    if (hasCustomer) {
      return handleSaveExistingCustomerEnquiry(e);
    }
    return handleSaveLead(e);
  };

  // ----------------------------------------------------
  // 2. COMPLAINT STATE & HANDLERS (Postman 6. Complaints)
  // ----------------------------------------------------
  const [complaintCategory, setComplaintCategory] = useState(
    "Sales / Dealership Experience",
  );
  const [complaintDescription, setComplaintDescription] = useState("");
  const [complaintVin, setComplaintVin] = useState(vin);
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [complaintToast, setComplaintToast] = useState(null);

  const [customerComplaints, setCustomerComplaints] = useState([]);
  const [loadingComplaints, setLoadingComplaints] = useState(false);
  const [searchComplaintRef, setSearchComplaintRef] = useState("");
  const [selectedComplaintRef, setSelectedComplaintRef] = useState("");
  const [complaintActionResult, setComplaintActionResult] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSubTab, setActionSubTab] = useState("monitor"); // 'monitor' | 'ack' | 'satisfaction'

  const renderSafeVal = (val, fallback = "N/A") => {
    if (val === null || val === undefined || val === "") return fallback;
    if (typeof val === "object") {
      if (val.name) return val.name;
      if (val.description) return val.description;
      if (val.title) return val.title;
      return fallback;
    }
    return String(val);
  };

  const fetchCustomerComplaints = async () => {
    if (!customerNumber) {
      setCustomerComplaints([]);
      return;
    }
    setLoadingComplaints(true);
    try {
      const res = await apiFetch(
        `/api/v1/complaints?group=${group}&customerNumber=${customerNumber}&status=all`,
      );
      if (res && res.ok && Array.isArray(res.data)) {
        setCustomerComplaints(res.data);
      } else {
        setCustomerComplaints([]);
      }
    } catch (err) {
      console.warn("Failed to fetch customer complaints:", err);
      setCustomerComplaints([]);
    } finally {
      setLoadingComplaints(false);
    }
  };

  useEffect(() => {
    if (activeTab === "complaint") {
      fetchCustomerComplaints();
    }
  }, [activeTab, group, customerNumber]);

  const handleCreateComplaint = async (e) => {
    e.preventDefault();
    if (!complaintDescription.trim()) return;

    setSubmittingComplaint(true);
    setComplaintToast(null);

    const payload = {
      company: group || "Geely",
      customerId: customerNumber || "123456",
      customerName: customer?.fullName || "Customer",
      customerPhone: customer?.mobile || currentMobile || "",
      customerEmail: customer?.email || "",
      complaint: complaintDescription,
      category: complaintCategory || "Service Delay",
      complaintPriority: "Normal",
      department: "Sales",
      source: "Customer Call",
      complaintGroup: "Customer",
    };

    try {
      const res = await createComplaintCase(payload);

      if (res && res.ok) {
        const newRef = res.ticketNumber || res.referenceId || "AGMC-CREATED";
        setSelectedComplaintRef(newRef);
        setComplaintToast({
          ok: true,
          message: `Complaint Ticket created successfully! Ref #${res.referenceId}${res.ticketNumber ? ` | CXPulse #${res.ticketNumber}` : ""}`,
        });
        setComplaintDescription("");
        fetchCustomerComplaints();
        // Automatically fetch and show acknowledgement for the newly created complaint
        handleTriggerComplaintAction("ack", newRef);
      } else {
        setComplaintToast({
          ok: false,
          message: res?.errorMessage || "Failed to create complaint ticket",
        });
      }
    } catch (err) {
      setComplaintToast({
        ok: false,
        message: err.message || "Failed to submit complaint ticket",
      });
    } finally {
      setSubmittingComplaint(false);
    }
  };

  const handleTriggerComplaintAction = async (actionType, targetRef) => {
    const ref = targetRef || selectedComplaintRef || searchComplaintRef;
    if (!ref) return;

    setSelectedComplaintRef(ref);
    setActionSubTab(actionType || "monitor");
    setActionLoading(true);
    setComplaintActionResult(null);

    try {
      const endpoint = `/api/v1/complaints/${group}/${ref}`;
      const res = await apiFetch(endpoint);

      if (res && res.ok) {
        setComplaintActionResult({
          action: actionType,
          ref,
          data: res.data || res,
          ok: true,
        });
      } else {
        setComplaintActionResult({
          action: actionType,
          ref,
          error:
            res?.statusText || "No data returned for this complaint reference",
          ok: false,
        });
      }
    } catch (err) {
      setComplaintActionResult({
        action: actionType,
        ref,
        error: err.message || "Failed to execute complaint action",
        ok: false,
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleLookupComplaintSubmit = (e) => {
    e.preventDefault();
    if (searchComplaintRef.trim()) {
      handleTriggerComplaintAction("monitor", searchComplaintRef.trim());
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Top Two Tabs Inside New Enquiry */}
      <div className={`rounded-xl px-3.5 py-2 shadow-xs border flex items-center justify-between gap-2 flex-wrap ${
        isService
          ? "bg-gradient-to-r from-teal-50/70 via-emerald-50/40 to-white border-teal-200/90"
          : "bg-white border-slate-200/90"
      }`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInnerTab("enquiry")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              innerTab === "enquiry"
                ? isService
                  ? "bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-xs"
                  : "bg-blue-600 text-white shadow-xs"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80"
            }`}
          >
            <FaUserPlus className="text-xs" />
            <span>New Enquiry</span>
          </button>

          {!isService && (
            <button
              type="button"
              onClick={() => setInnerTab("salesTask")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                innerTab === "salesTask"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80"
              }`}
            >
              <FaTasks className="text-xs" />
              <span>Create Sales Task</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] text-gray-500 font-medium">
            Target Brand: <span className="font-bold text-gray-800">{group || "BMW"}</span>
          </span>
        </div>
      </div>

      {innerTab === "salesTask" ? (
        <SalesCreateTaskView />
      ) : (
        <div className={`rounded-2xl p-4 sm:p-5 shadow-sm border flex flex-col gap-3 text-xs transition-all relative overflow-hidden ${
          isService
            ? "bg-white border-teal-200/90 before:absolute before:top-0 before:left-0 before:right-0 before:h-1 before:bg-gradient-to-r before:from-teal-600 before:via-emerald-600 before:to-cyan-500"
            : "bg-white border-slate-200/90"
        }`}>
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
        {/* Left: Icon, Title, Subtitle & Switch Tab Pill */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeTab === "lead" ? (
            <>
              <div className={`w-8 h-8 rounded-xl text-white flex items-center justify-center text-xs shadow-xs shrink-0 ${
                isService ? "bg-gradient-to-br from-teal-600 to-emerald-700 shadow-teal-500/20" : "bg-blue-600"
              }`}>
                <FaUserPlus />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 leading-tight">
                  New Enquiry
                </h2>
                <p className="text-[10px] text-gray-400 font-medium">
                  {hasCustomer
                    ? `Create new enquiry for Customer #${customerNumber}`
                    : "Capture customer details to create a new enquiry"}
                </p>
              </div>

              {!isService && (
                <button
                  type="button"
                  onClick={() => setActiveTab("complaint")}
                  className="ml-0 sm:ml-1.5 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center gap-1 border border-slate-200/80 cursor-pointer shadow-2xs transition-all"
                >
                  <FaExclamationTriangle className="text-slate-500 text-[9px]" />
                  <span>Sales Complaints & Tickets</span>
                </button>
              )}
            </>
          ) : (
            <>
              <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center text-xs shadow-xs shrink-0">
                <FaExclamationTriangle />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-extrabold text-gray-900 leading-tight">
                  Sales Complaints & Tickets
                </h2>
                <p className="text-[10px] text-gray-400 font-medium">
                  Manage and track customer complaints and inquiries
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("lead")}
                className="ml-0 sm:ml-1.5 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center gap-1 border border-slate-200/80 cursor-pointer shadow-2xs transition-all"
              >
                <FaUserPlus className="text-blue-600 text-[9px]" />
                <span>New Enquiry</span>
              </button>
            </>
          )}
        </div>

        {/* Right: Group / Customer badge and Circular Car Icon */}
        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
          <span className="text-[10px] text-gray-500 font-medium">
            Group :{" "}
            <span className="font-bold text-gray-700">{group || "BMW"}</span> |{" "}
            <span className="font-bold text-gray-700">
              {hasCustomer ? `Customer #${customerNumber}` : "New Enquiry"}
            </span>
            {salespersonPollState?.salesperson?.name && (
              <>
                {" "}
                | Salesperson:{" "}
                <span className="font-bold text-blue-700">
                  {salespersonPollState.salesperson.name}
                </span>
              </>
            )}
          </span>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isService
              ? "bg-teal-50 border border-teal-200/90 text-teal-600"
              : "bg-blue-50 border border-blue-100 text-blue-500"
          }`}>
            <FaCar className="text-[10px]" />
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* TAB 1: CREATE NEW ENQUIRY (EXISTING CUSTOMER) / NEW LEAD             */}
      {/* ------------------------------------------------------------------- */}
      {activeTab === "lead" && (
        <div className="flex flex-col gap-2">
          {/* Error Notice Only - No intrusive polling bars or success banners */}
          {leadResponseToast && leadResponseToast.isError && (
            <div className="p-2.5 rounded-lg flex items-center justify-between shadow-xs border animate-fade-in bg-rose-50 border-rose-200 text-rose-900">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shadow-xs text-white bg-rose-500">
                  ✕
                </div>
                <div>
                  <h4 className="font-semibold text-xs text-rose-950">
                    {leadResponseToast.message}
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLeadResponseToast(null)}
                className="text-gray-400 hover:text-gray-600 text-xs px-1.5 py-0.5 rounded cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          <form onSubmit={handleSubmitEnquiry} className="space-y-1.5 text-xs">
            {/* Unified Continuous Grid: 3 columns on xl/lg, 2 columns on md/sm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-1.5">
              {/* 1. Lead Origin */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Lead Origin <span className="text-rose-500 font-bold">*</span>
                </label>
                <CustomSelect
                  icon={<FaTh className="text-blue-500 text-[10px]" />}
                  value={origin}
                  onChange={(val) => setOrigin(val)}
                  options={originOptions.map((o) => ({ value: o, label: o }))}
                  placeholder="Select Lead Origin"
                  searchPlaceholder="Search origin..."
                  required
                />
              </div>

              {/* 2. Lead Source */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Lead Source <span className="text-rose-500 font-bold">*</span>
                </label>
                {isService ? (
                  <div className="w-full h-8 px-2 bg-slate-100 border border-slate-200/90 rounded-lg shadow-2xs flex items-center transition-all cursor-not-allowed select-none">
                    <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                      <FaBullhorn />
                    </div>
                    <input
                      type="text"
                      value="CRM Service Booking Lead"
                      readOnly
                      disabled
                      className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-700 text-xs cursor-not-allowed select-none"
                    />
                  </div>
                ) : (
                  <CustomSelect
                    icon={<FaBullhorn className="text-blue-500 text-[10px]" />}
                    value={source}
                    onChange={(val) => setSource(val)}
                    options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
                    placeholder="Select Lead Source"
                    searchPlaceholder="Search source..."
                    required
                  />
                )}
              </div>

              {/* 3. Branch Code */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Branch Code <span className="text-rose-500 font-bold">*</span>
                </label>
                <CustomSelect
                  icon={<FaBuilding className="text-blue-500 text-[10px]" />}
                  value={branch}
                  onChange={(val) => handleBranchChange(val)}
                  options={currentBranches.map((b) => ({
                    value: b.code,
                    label: `${b.code} - ${b.name}`,
                  }))}
                  placeholder="-- Select Branch --"
                  searchPlaceholder="Search branch..."
                  required
                />
              </div>

              {/* 4. Title */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Title
                </label>
                <CustomSelect
                  icon={<FaUser className="text-blue-500 text-[10px]" />}
                  value={title}
                  onChange={(val) => setTitle(val)}
                  options={titleOptions.map((t) => ({ value: t, label: t }))}
                  placeholder="Select Title"
                />
              </div>

              {/* 5. First Name */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  First Name <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaUser />
                  </div>
                  <input
                    type="text"
                    value={firstname}
                    onChange={(e) => setFirstname(e.target.value)}
                    required
                    placeholder="Enter first name"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* 6. Surname */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Surname <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-xs mr-1.5">
                    <FaUser />
                  </div>
                  <input
                    type="text"
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    required
                    placeholder="Enter surname"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* 7. Mobile / Phone */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Mobile / Phone{" "}
                  <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaPhoneAlt />
                  </div>
                  <input
                    type="text"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required
                    placeholder="544444551"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* 8. Email Address */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Email Address{" "}
                  <span className="text-rose-500 font-bold">*</span>
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaEnvelope />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter email address"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* 9. Vehicle Type (New/Used) */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Vehicle Type (New/Used)
                </label>
                <CustomSelect
                  icon={<FaCar className="text-blue-500 text-[10px]" />}
                  value={newused}
                  onChange={(val) => setNewused(val)}
                  options={[
                    { value: "NEW", label: "NEW" },
                    { value: "USED", label: "USED" },
                  ]}
                  placeholder="Select Vehicle Type"
                />
              </div>

              {/* 10. Make / Brand */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Make / Brand{" "}
                  <span className="text-rose-500 font-bold">*</span>
                </label>
                <CustomSelect
                  icon={<FaCar className="text-blue-500 text-[10px]" />}
                  value={make}
                  onChange={(val) => handleMakeChange(val)}
                  options={BRAND_OPTIONS.map((b) => ({
                    value: b.code,
                    label: b.label,
                  }))}
                  placeholder="-- Select Brand --"
                  searchPlaceholder="Search brand..."
                  required
                />
              </div>

              {/* 11. Model */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Model <span className="text-rose-500 font-bold">*</span>
                </label>
                <CustomSelect
                  icon={<FaList className="text-blue-500 text-[10px]" />}
                  value={model}
                  onChange={(val) => handleModelChange(val)}
                  options={currentModels.map((m) => ({ value: m, label: m }))}
                  placeholder={`-- Select Model (${currentModels.length} available) --`}
                  searchPlaceholder="Search model..."
                  required
                />
              </div>

              {/* 12. Location (Dealership) */}
              <div>
                <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  Location (Dealership)
                </label>
                <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                  <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                    <FaMapMarkerAlt />
                  </div>
                  <input
                    type="text"
                    value={dealershipLocation}
                    onChange={(e) => setDealershipLocation(e.target.value)}
                    placeholder="e.g. Sheikh Zayed Rd"
                    className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                  />
                </div>
              </div>
            </div>

            {/* ROW: Enquiry Notes & Submit Button */}
            <div className="flex flex-col sm:flex-row items-end gap-2 pt-0.5">
              <div className="flex-1 w-full">
                <label className="text-[10px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                  <FaRegFileAlt className="text-blue-500 text-[10px]" />
                  <span>Enquiry Notes</span>
                </label>
                <div className="relative w-full bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs transition-all px-2 py-1">
                  <textarea
                    rows={1}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter enquiry notes..."
                    className="w-full bg-transparent border-0 focus:outline-none text-xs font-semibold text-gray-800 pr-12 py-0.5 leading-snug resize-none placeholder:text-gray-400 h-6.5"
                  />
                  <div className="absolute right-2 top-1.5 text-[9px] font-semibold text-gray-400 select-none">
                    {(notes || "").length}/500
                  </div>
                </div>
              </div>

              {(customer?.isProspect || customer?.prospectNumber) && (
                <button
                  type="button"
                  onClick={handleConvertProspectToCustomer}
                  disabled={convertingProspect || submittingLead}
                  className="h-9 px-4 font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-50 shrink-0 text-white bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"
                  title="Convert this Prospect directly to a Keyloop Customer (CONVERT_PROSPECT_TO_CUSTOMER)"
                >
                  {convertingProspect ? (
                    <>
                      <FaSpinner className="animate-spin text-xs" />
                      <span>Converting...</span>
                    </>
                  ) : (
                    <>
                      <FaUserCheck className="text-xs" />
                      <span>Convert to Customer</span>
                    </>
                  )}
                </button>
              )}

              {/* Form Submit Button */}
              <button
                type="submit"
                disabled={submittingLead}
                className={`h-9 px-5 font-bold text-xs rounded-xl shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.98] disabled:opacity-50 shrink-0 text-white ${
                  isService
                    ? "bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 hover:from-teal-700 hover:to-emerald-700 shadow-teal-500/20"
                    : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"
                }`}
              >
                {submittingLead ? (
                  <>
                    <FaSpinner className="animate-spin text-xs" />
                    <span>
                      {hasCustomer
                        ? "Creating Enquiry..."
                        : "Submitting Enquiry..."}
                    </span>
                  </>
                ) : (
                  <>
                    <FaPaperPlane className="text-xs" />
                    <span>
                      {hasCustomer ? `Create Enquiry ` : "Create Enquiry"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ------------------------------------------------------------------- */}
      {/* TAB 2: COMPLAINT TICKET MANAGEMENT (POSTMAN 6. COMPLAINTS)           */}
      {/* ------------------------------------------------------------------- */}
      {activeTab === "complaint" && (
        <div className="flex flex-col gap-4">
          {/* Create Complaint Ticket Form */}
          <div className="p-4 bg-amber-50/50 border border-amber-200/70 rounded-xl space-y-3">
            <h3 className="font-extrabold text-amber-950 text-xs flex items-center gap-2">
              <FaExclamationTriangle className="text-amber-600 text-sm" />{" "}
              Create Complaint Ticket
            </h3>

            {complaintToast && (
              <div
                className={`p-3 rounded-lg text-xs font-bold ${
                  complaintToast.ok
                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                    : "bg-rose-100 text-rose-900 border border-rose-300"
                }`}
              >
                {complaintToast.message}
              </div>
            )}

            <form
              onSubmit={handleCreateComplaint}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-gray-700 block mb-1">
                    Complaint Category
                  </label>
                  <select
                    value={complaintCategory}
                    onChange={(e) => setComplaintCategory(e.target.value)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg font-semibold text-gray-800 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Sales / Dealership Experience">
                      Sales / Dealership Experience
                    </option>
                    <option value="Vehicle Delivery Delay">
                      Vehicle Delivery Delay
                    </option>
                    <option value="Issue after last visit">
                      Issue after last visit
                    </option>
                    <option value="Pricing / Invoice Query">
                      Pricing / Invoice Query
                    </option>
                    <option value="Staff Communication">
                      Staff Communication
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-gray-700 block mb-1">
                    Vehicle VIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={complaintVin}
                    onChange={(e) => setComplaintVin(e.target.value)}
                    placeholder="e.g. WBA31HC04SFT82888"
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg font-mono font-semibold text-gray-800 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-700 block mb-1">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={complaintDescription}
                  onChange={(e) => setComplaintDescription(e.target.value)}
                  placeholder="Provide detailed description of the complaint issue..."
                  required
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={submittingComplaint || !complaintDescription.trim()}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submittingComplaint ? (
                    <FaSpinner className="animate-spin text-xs" />
                  ) : (
                    <FaPaperPlane className="text-xs" />
                  )}
                  <span>Submit Complaint Ticket</span>
                </button>
              </div>
            </form>
          </div>

          {/* Customer Active Complaints Table */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-extrabold text-gray-900 text-xs flex items-center gap-1.5">
                <FaExclamationTriangle className="text-amber-600" /> Customer
                Active Complaint Tickets ({customerComplaints.length})
              </h3>
              <div className="flex items-center gap-2">
                <form
                  onSubmit={handleLookupComplaintSubmit}
                  className="flex items-center gap-1.5"
                >
                  <div className="relative">
                    <FaSearch className="absolute left-2.5 top-2.5 text-gray-400 text-[10px]" />
                    <input
                      type="text"
                      value={searchComplaintRef}
                      onChange={(e) => setSearchComplaintRef(e.target.value)}
                      placeholder="Ref # (e.g. AGMC-1)..."
                      className="pl-7 pr-2 py-1 bg-white border border-gray-200 rounded-lg text-xs w-36 focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!searchComplaintRef.trim() || actionLoading}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1"
                  >
                    {actionLoading ? (
                      <FaSpinner className="animate-spin text-xs" />
                    ) : (
                      "Lookup"
                    )}
                  </button>
                </form>
                <button
                  onClick={fetchCustomerComplaints}
                  className="p-1 text-gray-500 hover:text-gray-800 cursor-pointer"
                  title="Refresh Complaints"
                >
                  <FaRedo
                    className={`text-xs ${loadingComplaints ? "animate-spin" : ""}`}
                  />
                </button>
              </div>
            </div>

            {loadingComplaints ? (
              <div className="py-8 flex flex-col items-center justify-center text-gray-400 gap-2">
                <FaSpinner className="animate-spin text-xl text-amber-600" />
                <span className="text-xs font-medium">
                  Loading customer complaints...
                </span>
              </div>
            ) : customerComplaints.length === 0 ? (
              <div className="p-6 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 space-y-1">
                <FaInfoCircle className="mx-auto text-xl text-gray-300 mb-1" />
                <p className="font-bold text-gray-700 text-xs">
                  No active complaint tickets found for Customer #
                  {customerNumber || "N/A"}.
                </p>
                <p className="text-[11px] text-gray-400">
                  You can use the form above to submit a new complaint ticket or
                  lookup an existing reference ID.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-gray-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-400 font-bold uppercase text-[9px] border-b border-gray-100">
                    <tr>
                      <th className="py-2.5 px-3">Complaint Ref #</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium text-gray-700 text-[11px]">
                    {customerComplaints.map((item, idx) => {
                      const refId =
                        item.complaintId ||
                        item.id ||
                        item.complaintReference ||
                        `AGMC-${idx + 1}`;
                      const isSelected = selectedComplaintRef === refId;
                      return (
                        <tr
                          key={idx}
                          className={`hover:bg-amber-50/40 transition-colors ${isSelected ? "bg-amber-50/60 font-semibold" : ""}`}
                        >
                          <td className="py-3 px-3 font-mono font-bold text-amber-700">
                            {renderSafeVal(refId)}
                          </td>
                          <td className="py-3 px-3 font-bold text-gray-900">
                            {renderSafeVal(item.category)}
                          </td>
                          <td
                            className="py-3 px-3 text-gray-800 max-w-xs truncate"
                            title={item.description}
                          >
                            {renderSafeVal(item.description)}
                          </td>
                          <td className="py-3 px-3 font-mono text-gray-600">
                            {renderSafeVal(
                              item.openDate || item.createdDate || item.date,
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 uppercase">
                              {renderSafeVal(item.status || "OPEN")}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  setSelectedComplaintRef(refId);
                                  handleTriggerComplaintAction(
                                    "monitor",
                                    refId,
                                  );
                                }}
                                className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                title="Monitor Complaint Status"
                              >
                                Status
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedComplaintRef(refId);
                                  handleTriggerComplaintAction("ack", refId);
                                }}
                                className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                title="Customer Acknowledgement"
                              >
                                Ack
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedComplaintRef(refId);
                                  handleTriggerComplaintAction(
                                    "satisfaction",
                                    refId,
                                  );
                                }}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                title="Satisfaction & Resolution Survey"
                              >
                                Survey
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Action Result Details Box (shown DOWN BELOW the table when a complaint is inspected or looked up) */}
          {complaintActionResult && (
            <div
              className={`p-4 rounded-xl text-xs space-y-3 animate-fade-in ${
                complaintActionResult.ok
                  ? "bg-amber-50/70 border border-amber-200 text-amber-950"
                  : "bg-rose-50/80 border border-rose-200 text-rose-900"
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
                <div className="flex items-center gap-2">
                  <FaCheckCircle
                    className={
                      complaintActionResult.ok
                        ? "text-amber-600"
                        : "text-rose-600"
                    }
                  />
                  <h4 className="font-extrabold text-sm text-gray-900">
                    Complaint Ticket #{complaintActionResult.ref}
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      (complaintActionResult.data?.complaint?.status ||
                        complaintActionResult.data?.status) === "CLOSED"
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-amber-100 text-amber-900 border border-amber-300"
                    }`}
                  >
                    {complaintActionResult.data?.complaint?.status ||
                      complaintActionResult.data?.status ||
                      "OPEN"}
                  </span>
                </div>
                <button
                  onClick={() => setComplaintActionResult(null)}
                  className="text-gray-400 hover:text-gray-700 text-sm font-bold cursor-pointer p-1"
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {complaintActionResult.error ? (
                <p className="text-xs font-medium text-rose-700">
                  {complaintActionResult.error}
                </p>
              ) : (
                <>
                  {/* 3 Operational Action Tabs (matching Postman 6. Complaints APIs) */}
                  <div className="flex items-center gap-1.5 border-b border-amber-200/50 pb-2">
                    <button
                      onClick={() => setActionSubTab("monitor")}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                        actionSubTab === "monitor"
                          ? "bg-amber-600 text-white shadow-2xs"
                          : "bg-white text-gray-700 hover:bg-amber-100/60 border border-amber-200"
                      }`}
                    >
                      <FaClock className="text-xs" /> Monitor Status
                    </button>
                    <button
                      onClick={() => setActionSubTab("ack")}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                        actionSubTab === "ack"
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-white text-gray-700 hover:bg-blue-50 border border-gray-200"
                      }`}
                    >
                      <FaBell className="text-xs" /> Customer Acknowledgement
                    </button>
                    <button
                      onClick={() => setActionSubTab("satisfaction")}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                        actionSubTab === "satisfaction"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "bg-white text-gray-700 hover:bg-emerald-50 border border-gray-200"
                      }`}
                    >
                      <FaStar className="text-xs" /> Satisfaction & Closure
                    </button>
                  </div>

                  {/* TAB 1: MONITOR STATUS */}
                  {actionSubTab === "monitor" && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-[11px]">
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Category:
                        </span>
                        <strong>
                          {complaintActionResult.data?.complaint?.category ||
                            complaintActionResult.data?.category ||
                            "Sales Experience"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Department:
                        </span>
                        <strong>
                          {complaintActionResult.data?.complaint?.department ||
                            complaintActionResult.data?.department ||
                            "Sales"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Branch / Location:
                        </span>
                        <strong>
                          {complaintActionResult.data?.complaint?.location ||
                            "Branch 10"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Raised Date:
                        </span>
                        <strong>
                          {(
                            complaintActionResult.data?.complaint?.raisedDate ||
                            complaintActionResult.data?.createdAt ||
                            ""
                          ).slice(0, 10) || "Today"}
                        </strong>
                      </div>
                      <div className="col-span-2 sm:col-span-4 bg-white p-2.5 rounded-lg border border-amber-200/80">
                        <span className="text-gray-500 block text-[10px] mb-0.5">
                          Description:
                        </span>
                        <p className="text-gray-800 font-medium">
                          {complaintActionResult.data?.complaint?.description ||
                            complaintActionResult.data?.description ||
                            "No description provided"}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: SEND ACKNOWLEDGEMENT */}
                  {actionSubTab === "ack" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-[11px]">
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Customer:
                        </span>
                        <strong>
                          {complaintActionResult.data?.customerName ||
                            customer?.fullName ||
                            "Customer Record"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Mobile:
                        </span>
                        <strong className="font-mono">
                          {complaintActionResult.data?.mobile ||
                            customer?.mobile ||
                            "N/A"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Email:
                        </span>
                        <strong>
                          {complaintActionResult.data?.email ||
                            customer?.email ||
                            "N/A"}
                        </strong>
                      </div>
                      <div className="col-span-2 sm:col-span-3 bg-white p-2.5 rounded-lg border border-blue-200">
                        <span className="text-blue-700 block text-[10px] font-bold uppercase mb-0.5">
                          Acknowledgement Status:
                        </span>
                        <p className="text-gray-700">
                          {complaintActionResult.data?.messageStatus
                            ? `Status: ${complaintActionResult.data.messageStatus}`
                            : "Complaint ticket acknowledged and logged to customer communication profile."}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: TRIGGER SATISFACTION FORM */}
                  {actionSubTab === "satisfaction" && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1 text-[11px]">
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Resolution State:
                        </span>
                        <strong className="text-amber-800">
                          {(complaintActionResult.data?.complaint?.open ?? true)
                            ? "In Progress (Open)"
                            : "Resolved & Closed"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Closure Date:
                        </span>
                        <strong>
                          {complaintActionResult.data?.complaint?.closedDate ||
                            complaintActionResult.data?.closedAt ||
                            "Active / Open"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-500 block text-[10px]">
                          Satisfaction Survey:
                        </span>
                        <span className="inline-block bg-emerald-100 text-emerald-900 font-bold px-2 py-0.5 rounded text-[10px]">
                          {(complaintActionResult.data?.complaint?.open ?? true)
                            ? "Eligible on resolution"
                            : "Dispatched"}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
        </div>
      )}
    </div>
  );
}

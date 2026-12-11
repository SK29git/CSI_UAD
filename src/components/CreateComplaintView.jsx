import React, { useState, useEffect } from "react";
import { useCustomer } from "../context/CustomerContext";
import { createComplaintCase, createComplaintRpaCase } from "../utils/api";
import {
  COMPLAINT_BRANCHES,
  COMPLAINT_DEPARTMENTS,
  COMPLAINT_SOURCES,
  COMPLAINT_PRIORITIES,
  INEOS_COMPLAINT_BRANCHES,
  INEOS_COMPLAINT_DEPARTMENTS,
  INEOS_COMPLAINT_SOURCES,
  INEOS_COMPLAINT_PRIORITIES,
  INEOS_COMPLAINT_GROUPS,
  INEOS_GROUPS_BY_DEPARTMENT,
  INEOS_COMPLAINT_CATEGORIES_BY_GROUP,
  GEELY_COMPLAINT_BRANCHES,
  GEELY_COMPLAINT_DEPARTMENTS,
  GEELY_COMPLAINT_SOURCES,
  GEELY_COMPLAINT_PRIORITIES,
  GEELY_GROUPS_BY_DEPARTMENT,
  GEELY_ALL_CATEGORIES,
  GEELY_CATEGORIES_BY_DEPT_GROUP,
  getGroupsForDepartment,
  getCategoriesForDepartmentAndGroup,
} from "../data/complaintHierarchy";
import { getUsersByDepartment } from "../data/departmentUsers";
import {
  FaPlusCircle,
  FaPaperPlane,
  FaSpinner,
  FaUser,
  FaBuilding,
  FaLayerGroup,
  FaBriefcase,
  FaPhoneAlt,
  FaEnvelope,
  FaFlag,
  FaClipboardList,
  FaTag,
  FaUserCheck,
  FaAlignLeft,
  FaCar,
  FaCheckCircle,
  FaShieldAlt,
  FaMapMarkerAlt,
  FaCopy,
  FaCheck,
  FaUserTie,
} from "react-icons/fa";

export default function CreateComplaintView({ onComplaintSuccess }) {
  const {
    customer,
    getFormattedName,
    agentId,
    group: contextGroup,
    currentMobile,
  } = useCustomer();

  const customerNameFormatted = getFormattedName();
  const initialCustomerNo =
    customer?.customerNumber || customer?.id || "123456";
  const initialCustomerName =
    customerNameFormatted &&
    customerNameFormatted !== "Walk-in Customer" &&
    customerNameFormatted !== "Unknown"
      ? customerNameFormatted
      : customer?.name || customer?.customerName || "Ahmed Ali";
  const initialGroup =
    contextGroup ||
    customer?.keyloopGroup ||
    new URLSearchParams(window.location.search).get("group") ||
    "Geely";
  const initialPhone = customer?.mobile || currentMobile || "971454378907";
  const initialEmail = customer?.email || "ahmedali@agmc.com";

  // Match initial branch with customer's branch code if available
  const initialIsIneos = String(initialGroup || "").toUpperCase() === "INEOS";
  const initialIsGeely = String(initialGroup || "").toUpperCase().includes("GEELY");
  const initialBranchList = initialIsIneos
    ? INEOS_COMPLAINT_BRANCHES
    : initialIsGeely
      ? GEELY_COMPLAINT_BRANCHES
      : COMPLAINT_BRANCHES;
  const initialBranchCode =
    initialIsIneos && ["210", "410"].includes(String(customer?.branchCode || "").trim())
      ? "10"
      : String(customer?.branchCode || "").trim();
  const initialBranch =
    (initialBranchCode &&
      initialBranchList.find((b) => b.startsWith(initialBranchCode))) ||
    initialBranchList[0];

  // FORM FIELDS MATCHING POST /api/v1/complaints & EXCEL HIERARCHY
  const [group, setGroup] = useState(initialGroup);
  const [customerId, setCustomerId] = useState(initialCustomerNo);
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialPhone);
  const [customerEmail, setCustomerEmail] = useState(initialEmail);
  const [branch, setBranch] = useState(initialBranch);

  // Cascading classification state
  const [department, setDepartment] = useState(COMPLAINT_DEPARTMENTS[0]); // "Service"
  const initialGroups = getGroupsForDepartment(COMPLAINT_DEPARTMENTS[0]);
  const [complaintGroup, setComplaintGroup] = useState(
    initialGroups[0] || "Process",
  );
  const initialCategories = getCategoriesForDepartmentAndGroup(
    COMPLAINT_DEPARTMENTS[0],
    initialGroups[0] || "Process",
  );
  const [category, setCategory] = useState(
    initialCategories[0] || "Service Delay",
  );

  // Assign User state (derived from Excel/CSV by Department)
  const [assignedUserId, setAssignedUserId] = useState(() => {
    const initialUsers = getUsersByDepartment(COMPLAINT_DEPARTMENTS[0]);
    return initialUsers[0]?.id || "";
  });

  const [source, setSource] = useState(COMPLAINT_SOURCES[0]); // "Customer Call"
  const [complaintPriority, setComplaintPriority] = useState(
    COMPLAINT_PRIORITIES[0],
  ); // "Urgent"
  const [complaint, setComplaint] = useState(
    "Car not ready on the promised date",
  );
  // Helper: Generate Complaint reference strictly from Date(Day,Month,Year) + last 4 letters of customer's last name (e.g. 10112026INGH)
  const generateComplaintReference = (name) => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = String(now.getFullYear());
    const datePart = `${day}${month}${year}`;

    const words = String(name || "").trim().split(/\s+/).filter(Boolean);
    const lastWord = words.length > 0 ? words[words.length - 1].replace(/[^a-zA-Z0-9]/g, "").toUpperCase() : "";
    const cleanFullName = String(name || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

    let suffix = "CUST";
    if (lastWord.length >= 4) {
      suffix = lastWord.slice(-4);
    } else if (cleanFullName.length >= 4) {
      suffix = cleanFullName.slice(-4);
    } else if (cleanFullName.length > 0) {
      suffix = cleanFullName.padStart(4, "X");
    }

    return `${datePart}${suffix}`;
  };

  const [externalRef, setExternalRef] = useState("");

  const isIneosGroup = String(group || "").toUpperCase() === "INEOS";
  const isGeelyGroup = String(group || "").toUpperCase().includes("GEELY");

  const resolveGroupsFor = (ineos, geely, dept) => {
    if (ineos) return INEOS_GROUPS_BY_DEPARTMENT[dept] || INEOS_COMPLAINT_GROUPS;
    if (geely) return GEELY_GROUPS_BY_DEPARTMENT[dept] || [];
    return getGroupsForDepartment(dept);
  };

  const resolveCategoriesFor = (ineos, geely, dept, cmpGroup) => {
    if (ineos && INEOS_COMPLAINT_CATEGORIES_BY_GROUP[cmpGroup]) {
      return INEOS_COMPLAINT_CATEGORIES_BY_GROUP[cmpGroup];
    }
    if (geely) {
      if (!cmpGroup) return GEELY_ALL_CATEGORIES;
      return GEELY_CATEGORIES_BY_DEPT_GROUP[dept]?.[cmpGroup] || GEELY_ALL_CATEGORIES;
    }
    return getCategoriesForDepartmentAndGroup(dept, cmpGroup);
  };

  // Cascading change handlers
  const handleDepartmentChange = (newDept) => {
    setDepartment(newDept);
    const groups = resolveGroupsFor(isIneosGroup, isGeelyGroup, newDept);
    const nextGroup = isIneosGroup && groups.includes("Complaint General")
      ? "Complaint General"
      : (groups[0] || "");
    setComplaintGroup(nextGroup);
    const cats = resolveCategoriesFor(isIneosGroup, isGeelyGroup, newDept, nextGroup);
    setCategory(cats[0] || "");

    // Update assigned user dropdown according to the newly selected department
    const deptUsers = getUsersByDepartment(newDept);
    setAssignedUserId(deptUsers[0]?.id || "");
  };

  const handleGroupChange = (newGroup) => {
    setComplaintGroup(newGroup);
    const cats = resolveCategoriesFor(isIneosGroup, isGeelyGroup, department, newGroup);
    setCategory(cats[0] || "");
  };

  const availableBranches = isIneosGroup
    ? INEOS_COMPLAINT_BRANCHES
    : isGeelyGroup
      ? GEELY_COMPLAINT_BRANCHES
      : COMPLAINT_BRANCHES;
  const availableDepartments = isIneosGroup
    ? INEOS_COMPLAINT_DEPARTMENTS
    : isGeelyGroup
      ? GEELY_COMPLAINT_DEPARTMENTS
      : COMPLAINT_DEPARTMENTS;
  const availableGroups = resolveGroupsFor(isIneosGroup, isGeelyGroup, department);
  const availableCategories = resolveCategoriesFor(isIneosGroup, isGeelyGroup, department, complaintGroup);
  const availableUsers = getUsersByDepartment(department);
  const selectedUser =
    availableUsers.find((u) => u.id === assignedUserId) ||
    availableUsers[0] ||
    null;

  // TOAST & SUBMIT STATE
  const [submitting, setSubmitting] = useState(false);
  const [isSuccessCreated, setIsSuccessCreated] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(String(text).trim());
    setCopiedField(fieldName);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  // Sync state when active customer changes
  useEffect(() => {
    if (customer) {
      const cId = customer?.customerNumber || customer?.id || "";
      if (cId) {
        setCustomerId(cId);
      }
      const formatted = getFormattedName();
      let cName = "";
      if (
        formatted &&
        formatted !== "Walk-in Customer" &&
        formatted !== "Unknown"
      ) {
        cName = formatted;
        setCustomerName(formatted);
      } else if (customer?.name || customer?.customerName) {
        cName = customer?.name || customer?.customerName;
        setCustomerName(cName);
      }
      if (customer?.mobile || currentMobile) {
        setCustomerPhone(customer?.mobile || currentMobile);
      }
      if (customer?.email) {
        setCustomerEmail(customer?.email);
      }
      if (customer?.keyloopGroup) {
        setGroup(customer.keyloopGroup);
      }
      if (customer?.branchCode) {
        const custGrpUpper = String(customer?.keyloopGroup || group || "").toUpperCase();
        const custIsIneos = custGrpUpper === "INEOS";
        const custIsGeely = custGrpUpper.includes("GEELY");
        const bList = custIsIneos
          ? INEOS_COMPLAINT_BRANCHES
          : custIsGeely
            ? GEELY_COMPLAINT_BRANCHES
            : COMPLAINT_BRANCHES;
        const rawCode = String(customer.branchCode).trim();
        const bCode = custIsIneos && (rawCode === "210" || rawCode === "410") ? "10" : rawCode;
        const matchingBranch = bList.find((b) => b.startsWith(bCode));
        if (matchingBranch) setBranch(matchingBranch);
      }
    }
  }, [customer, currentMobile]);

  useEffect(() => {
    if (contextGroup) {
      setGroup(contextGroup);
    }
  }, [contextGroup]);

  const availableSources = isIneosGroup
    ? INEOS_COMPLAINT_SOURCES
    : isGeelyGroup
      ? GEELY_COMPLAINT_SOURCES
      : COMPLAINT_SOURCES;
  const availablePriorities = isIneosGroup
    ? INEOS_COMPLAINT_PRIORITIES
    : isGeelyGroup
      ? GEELY_COMPLAINT_PRIORITIES
      : COMPLAINT_PRIORITIES;

  useEffect(() => {
    if (!availableBranches.includes(branch)) {
      const code = String(branch || "").split(" - ")[0].trim();
      const normalizedCode = isIneosGroup && (code === "210" || code === "410") ? "10" : code;
      const matched = availableBranches.find((b) => b.startsWith(normalizedCode));
      setBranch(matched || availableBranches[0]);
    }
    if (!availableDepartments.includes(department)) {
      setDepartment(availableDepartments[0]);
    }
    if (!availableSources.includes(source)) {
      setSource(availableSources[0]);
    }
    if (!availablePriorities.includes(complaintPriority)) {
      setComplaintPriority(isIneosGroup ? "Medium" : availablePriorities[0]);
    }
    if (!isGeelyGroup && !availableGroups.includes(complaintGroup)) {
      setComplaintGroup(
        isIneosGroup && availableGroups.includes("Complaint General")
          ? "Complaint General"
          : (availableGroups[0] || "")
      );
    } else if (isGeelyGroup && complaintGroup !== "" && !availableGroups.includes(complaintGroup)) {
      setComplaintGroup(availableGroups[0] || "");
    }
    if (!availableCategories.includes(category) && availableCategories.length > 0) {
      setCategory(availableCategories[0]);
    }
  }, [group, isIneosGroup, availableBranches, availableDepartments, availableSources, availablePriorities, availableGroups, availableCategories, branch, department, source, complaintPriority, complaintGroup, category]);

  const brandGroups = ["Geely", "BMW", "MINI", "Rolls-Royce", "INEOS"];

  const complaintTemplates = [
    "Car not ready on the promised date",
    "the work is taking too much time.",
    "Advisor did not call back as promised.",
    "Vehicle repair delayed without advance notification.",
    "Invoice amount differs from initial cost estimate.",
    "Quality of repair unsatisfactory upon vehicle collection.",
    "Delay in spare parts procurement from central warehouse.",
    "Staff behavior during customer reception was unprofessional.",
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!complaint.trim() || !customerId.trim() || !customerName.trim()) {
      setToast({
        isError: true,
        message:
          "Please fill in Customer ID, Customer Name, and Complaint description.",
      });
      return;
    }

    setSubmitting(true);
    setToast(null);

    const generatedRef = generateComplaintReference(customerName);

    const details = {
      company: group || "Geely",
      customerId: String(customerId || "").trim(),
      customerName: String(customerName || "").trim(),
      customerPhone: String(customerPhone || "").trim(),
      customerEmail: String(customerEmail || "").trim(),
      branch: branch || COMPLAINT_BRANCHES[0],
      complaint: String(complaint || "").trim(),
      category: category || availableCategories[0] || "Service Delay",
      complaintPriority: complaintPriority || "Urgent",
      department: department || "Service",
      source: source || "Customer Call",
      complaintGroup: complaintGroup || availableGroups[0] || "Process",
      externalRef: String(externalRef || "").trim() || generatedRef,
      assignedTo: selectedUser?.name || "",
      teamAgentId: selectedUser?.id || "",
    };

    try {
      const rpaDetails = {
        group: group || "BMW",
        customerId: details.customerId,
        customerName: details.customerName,
        branch: String(details.branch || "10").split(" - ")[0].trim(),
        department: details.department,
        source: details.source,
        complaintPriority: details.complaintPriority,
        complaintGroup: details.complaintGroup,
        category: details.category,
        complaint: details.complaint,
        externalReference: details.externalRef,
        dateReceived: new Date().toISOString().split("T")[0],
        registrationNumber:
          customer?.registrationNumber ||
          customer?.plateNo ||
          customer?.plateNumber ||
          "",
        salesExecutiveId: "kunnath",
      };

      const [restSettled, rpaSettled] = await Promise.allSettled([
        createComplaintCase(details),
        createComplaintRpaCase(rpaDetails),
      ]);

      const res = restSettled.status === "fulfilled" ? restSettled.value : null;
      const rpaRes = rpaSettled.status === "fulfilled" ? rpaSettled.value : null;
      const rpaOk = Boolean(rpaRes && (rpaRes.ok || rpaRes.taskId));

      if (rpaOk) {
        setIsSuccessCreated(true);
        const returnedRef =
          res?.referenceId || res?.data?.referenceId || details.externalRef;
        const keyloopStatus =
          res?.keyloopStatus ||
          res?.data?.keyloop?.status ||
          (rpaRes?.taskId ? `RPA ${rpaRes.status || "QUEUED"}` : null);
        const cxTicketId =
          res?.cxTicketId ||
          res?.ticketNumber ||
          res?.data?.ticketNumber ||
          res?.data?.cxTicketId ||
          res?.data?.cxpulse?.ticketNumber ||
          res?.data?.cxpulse?.reference ||
          res?.data?.cxpulse?.ticketId ||
          (typeof res?.cxpulseDetail === "object"
            ? res?.cxpulseDetail?.ticketNumber ||
              res?.cxpulseDetail?.ticketId ||
              res?.cxpulseDetail?.id
            : null) ||
          res?.data?.cxpulse?.detail?.ticketNumber ||
          rpaRes?.taskId ||
          `CX-${returnedRef}`;

        // Show success toast notification with API returned referenceId, CX ticket ID and status
        setToast({
          isError: false,
          message: "Complaint created successfully!",
          reference: returnedRef,
          cxTicketId,
          keyloopStatus,
          assignedTo: selectedUser?.name || null,
        });
        if (typeof onComplaintSuccess === "function") {
          onComplaintSuccess({
            res,
            details,
            returnedRef,
            cxTicketId,
            keyloopStatus,
          });
        }
        // Clear complaint description and externalRef
        setComplaint("");
        setExternalRef("");
        // Keep "Created" state with check tick for 5 seconds
        setTimeout(() => {
          setIsSuccessCreated(false);
        }, 5000);
      } else {
        setIsSuccessCreated(false);
        const rpaErr =
          rpaSettled.status === "rejected"
            ? rpaSettled.reason?.data?.message ||
              rpaSettled.reason?.data?.errorMessage ||
              rpaSettled.reason?.message
            : null;
        const restErr =
          restSettled.status === "rejected"
            ? restSettled.reason?.data?.message ||
              restSettled.reason?.data?.errorMessage ||
              restSettled.reason?.message
            : null;
        setToast({
          isError: true,
          message:
            rpaErr ||
            rpaRes?.errorMessage ||
            res?.errorMessage ||
            restErr ||
            "Failed to create complaint ticket",
        });
      }
    } catch (err) {
      console.error("Create Complaint error:", err);
      setToast({
        isError: true,
        message: err.message || "Failed to submit complaint ticket",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 text-xs w-full">
      {/* TOAST MESSAGE (Success & Error notifications - kept until next ticket is created) */}
      {toast && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-2.5 shadow-xs border animate-fade-in ${
            toast.isError
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] text-white shadow-2xs shrink-0 ${
                toast.isError ? "bg-rose-500" : "bg-emerald-600"
              }`}
            >
              {toast.isError ? "✕" : "✓"}
            </div>
            <div>
              <h4 className="font-bold text-xs">{toast.message}</h4>
              {!toast.isError && (toast.reference || toast.cxTicketId) && (
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  {toast.reference && (
                    <div className="text-[11px] text-emerald-800 font-medium flex items-center gap-1.5">
                      <span>Complaint Reference:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-950 bg-emerald-100/90 px-1.5 py-0.5 rounded border border-emerald-300">
                        <span>{toast.reference}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.reference, "reference")}
                          className="hover:text-emerald-700 text-emerald-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "reference" ? "Copied!" : "Copy Complaint Reference"}
                        >
                          {copiedField === "reference" ? (
                            <FaCheck className="text-[10px] text-emerald-700" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                    </div>
                  )}
                  {toast.cxTicketId && (
                    <div className="text-[11px] text-blue-900 font-medium flex items-center gap-1.5">
                      <span>CX Ticket ID:</span>
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-950 bg-blue-100/90 px-1.5 py-0.5 rounded border border-blue-300">
                        <span>{toast.cxTicketId}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(toast.cxTicketId, "cxTicketId")}
                          className="hover:text-blue-700 text-blue-600 transition-colors p-0.5 rounded cursor-pointer"
                          title={copiedField === "cxTicketId" ? "Copied!" : "Copy CX Ticket ID"}
                        >
                          {copiedField === "cxTicketId" ? (
                            <FaCheck className="text-[10px] text-emerald-600" />
                          ) : (
                            <FaCopy className="text-[10px]" />
                          )}
                        </button>
                      </span>
                    </div>
                  )}
                  {toast.keyloopStatus && (
                    <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                      Keyloop: {toast.keyloopStatus}
                    </span>
                  )}
                  {toast.assignedTo && (
                    <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                      Assigned To: {toast.assignedTo}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-700 font-bold p-1 cursor-pointer shrink-0"
            title="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}

      {/* MAIN COMPLAINT FORM CARD */}
      <div className="bg-white rounded-xl shadow-xs border border-gray-200 overflow-hidden">
        {/* Header Bar matching New Enquiry */}
        <div className="bg-slate-50/80 px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
              <FaPlusCircle />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-xs leading-tight">
                Create Customer Complaint
              </h2>
              <p className="text-[10px] text-gray-400">
                Register an escalation for{" "}
                <span className="font-semibold text-gray-700">
                  {customerName}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
            <span className="text-[10px] text-gray-500 font-medium">
              Company: <span className="font-bold text-gray-800">{group}</span>{" "}
              |{" "}
              <span className="font-bold text-gray-800">
                Customer #{customerId}
              </span>
            </span>
            <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 shadow-2xs shrink-0">
              <FaCar className="text-[10px]" />
            </div>
          </div>
        </div>

        {/* Form Body with Clean 3-Column Grid */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {/* 1. Company / Brand */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Company / Brand{" "}
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaLayerGroup />
                </div>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer"
                >
                  {brandGroups.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                  {!brandGroups.includes(group) && (
                    <option value={group}>{group}</option>
                  )}
                </select>
              </div>
            </div>

            {/* 2. Customer ID */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Customer ID <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaUser />
                </div>
                <input
                  type="text"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  placeholder="e.g. 123456"
                  required
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs font-mono placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* 3. Customer Name */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Customer Name <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaUserCheck />
                </div>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ahmed Ali"
                  required
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* 4. Customer Phone */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Customer Phone{" "}
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaPhoneAlt />
                </div>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 971454378907"
                  required
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs font-mono placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* 5. Customer Email */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Customer Email
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaEnvelope />
                </div>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="e.g. ahmedali@agmc.com"
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* 6. Branch (From Official AGMC Classification) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Branch <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaBuilding />
                </div>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer truncate"
                >
                  {availableBranches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 7. Department (Cascading root) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Department <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaBriefcase />
                </div>
                <select
                  value={department}
                  onChange={(e) => handleDepartmentChange(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer"
                >
                  {availableDepartments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 8. Assign User (Filtered strictly by selected Department) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Assign User <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaUserTie />
                </div>
                <select
                  value={assignedUserId}
                  onChange={(e) => setAssignedUserId(e.target.value)}
                  required
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer truncate"
                >
                  {availableUsers.length > 0 ? (
                    availableUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.roleName || u.role})
                      </option>
                    ))
                  ) : (
                    <option value="">No users for {department}</option>
                  )}
                </select>
              </div>
            </div>

            {/* 8. Complaint Group (Cascading level 2) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Complaint Group{" "}
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaClipboardList />
                </div>
                <select
                  value={complaintGroup}
                  onChange={(e) => handleGroupChange(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer"
                >
                  {isGeelyGroup && availableGroups.length === 0 && (
                    <option value="">No Group (All Categories)</option>
                  )}
                  {availableGroups.map((cg) => (
                    <option key={cg} value={cg}>
                      {cg}
                    </option>
                  ))}
                  {isGeelyGroup && availableGroups.length > 0 && (
                    <option value="">-- Blank (All Categories) --</option>
                  )}
                </select>
              </div>
            </div>

            {/* 9. Category (Cascading level 3) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Category <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaTag />
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer truncate"
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 10. Complaint Source */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Complaint Source{" "}
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaPhoneAlt />
                </div>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer truncate"
                >
                  {availableSources.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 11. Priority */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                Priority <span className="text-rose-500 font-bold">*</span>
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaFlag />
                </div>
                <select
                  value={complaintPriority}
                  onChange={(e) => setComplaintPriority(e.target.value)}
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs cursor-pointer"
                >
                  {availablePriorities.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 12. External Reference (Editable by Agent) */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 mb-0.5 flex items-center gap-1">
                External Reference
              </label>
              <div className="w-full h-8 px-2 bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs flex items-center transition-all">
                <div className="w-5 h-5 rounded bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-500 shrink-0 text-[10px] mr-1.5">
                  <FaTag />
                </div>
                <input
                  type="text"
                  value={externalRef}
                  onChange={(e) => setExternalRef(e.target.value)}
                  placeholder="Enter external reference (optional)"
                  className="w-full h-full bg-transparent border-0 focus:outline-none font-semibold text-gray-800 text-xs font-mono placeholder:text-gray-400 placeholder:font-sans"
                />
              </div>
            </div>
          </div>

          {/* 12. Complaint Description (Textarea + Quick Templates Dropdown) */}
          <div className="pt-0.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
              <label className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                <FaAlignLeft className="text-blue-500 text-[10px]" />
                <span>Complaint Description</span>
                <span className="text-rose-500 font-bold">*</span>
              </label>

              {/* Quick Template Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-gray-400">
                  Template:
                </span>
                <select
                  onChange={(e) => {
                    if (e.target.value) setComplaint(e.target.value);
                  }}
                  defaultValue=""
                  className="h-6 px-2 bg-white border border-slate-200/90 rounded-md text-[11px] font-medium text-gray-700 focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                >
                  <option value="" disabled>
                    -- Select Quick Template --
                  </option>
                  {complaintTemplates.map((tmpl, idx) => (
                    <option key={idx} value={tmpl}>
                      {tmpl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative w-full bg-white border border-slate-200/90 hover:border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100/70 rounded-lg shadow-2xs transition-all p-2">
              <textarea
                rows={3}
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder="Enter detailed description of customer complaint..."
                required
                className="w-full bg-transparent border-0 focus:outline-none text-xs font-semibold text-gray-800 leading-relaxed resize-none placeholder:text-gray-400"
              />
              <div className="text-right text-[10px] text-gray-400 select-none pt-0.5">
                {complaint.length} characters
              </div>
            </div>
          </div>

          {/* Form Submit Action Row */}
          <div className="pt-1 flex items-center justify-end border-t border-gray-100">
            <button
              type="submit"
              disabled={submitting || isSuccessCreated}
              className={`h-8.5 px-5 font-bold text-xs rounded-lg shadow-xs transition-all flex items-center gap-1.5 ${
                isSuccessCreated
                  ? "bg-emerald-600 text-white cursor-default"
                  : submitting
                  ? "bg-blue-500 text-white cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-[0.98]"
              }`}
            >
              {submitting ? (
                <>
                  <FaSpinner className="animate-spin text-xs" />
                  <span>Processing...</span>
                </>
              ) : isSuccessCreated ? (
                <>
                  <FaCheckCircle className="text-xs text-white" />
                  <span>Created</span>
                </>
              ) : (
                <>
                  <FaPaperPlane className="text-xs" />
                  <span>Create Complaint Ticket</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

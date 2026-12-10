/**
 * Robust API Fetch Helper
 * Handles local proxy, Vercel edge proxy, and direct fallback to https://ccaas.agmcgroup.ae
 */
export const API_BASE_URL = "https://ccaas.agmcgroup.ae";

export async function apiFetch(path, options = {}) {
  const isGet = !options.method || String(options.method).toUpperCase() === "GET";
  const normalizedPath = isGet
    ? String(path)
        .replace(/([?&]group=)ineos(?=&|$)/gi, "$1Ineos")
        .replace(/(\/api\/v1\/(?:customers|vehicles|enquiries|complaints|test-drives|test-drives\/customer)\/)ineos(?=\/|$|\?)/gi, "$1Ineos")
    : path;

  const relativeUrl = normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`;
  const directUrl = normalizedPath.startsWith("http")
    ? normalizedPath
    : `${API_BASE_URL}${relativeUrl}`;

  // 1. Try relative endpoint (uses Vite local proxy or Vercel rewrite)
  try {
    const res = await fetch(relativeUrl, options);
    const contentType = res.headers.get("content-type") || "";

    let data = null;
    if (contentType.includes("application/json")) {
      try {
        data = await res.json();
      } catch {
        data = null;
      }
    } else {
      try {
        const text = await res.text();
        // If it's an HTML fallback page from Vite/SPA, don't treat it as a valid API response
        if (!text.includes("<!DOCTYPE html>") && !text.includes("<html")) {
          data = { message: text };
        }
      } catch {
        data = null;
      }
    }

    // If we received an actual response from the proxy/server
    if (data !== null || contentType.includes("application/json")) {
      if (res.ok) {
        return { ok: true, data, status: res.status };
      }
      return { 
        ok: false, 
        status: res.status, 
        data, 
        error: data?.message || `Request failed with status ${res.status}` 
      };
    }

    if (res.ok) {
      return { ok: true, data: null, status: res.status };
    }
  } catch (err) {
    // Only logged if relative fetch threw a network exception (e.g. offline)
    console.warn(`Relative fetch to ${relativeUrl} error:`, err?.message || err);
  }

  // 2. Direct fetch fallback (only for non-localhost or server environments)
  // When running on localhost in browser, direct fetch to ccaas.agmcgroup.ae is blocked by CORS.
  if (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
    return { ok: false, status: 404, error: "Endpoint returned not found or unreachable via local proxy" };
  }

  try {
    const directRes = await fetch(directUrl, options);
    const contentType = directRes.headers.get("content-type") || "";

    let data = null;
    if (contentType.includes("application/json")) {
      try {
        data = await directRes.json();
      } catch {
        data = null;
      }
    }
    if (directRes.ok) {
      return { ok: true, data, status: directRes.status };
    }
    return { 
      ok: false, 
      status: directRes.status, 
      data, 
      error: data?.message || `Direct request failed with status ${directRes.status}` 
    };
  } catch (err) {
    return { ok: false, error: err.message || "Network request failed" };
  }
}

/**
 * Lead Intake Authentication Helper
 * Obtains and caches JWT Bearer token from /api/v1/lead-intake/token
 * (Default token expiry is 18000s / 5 hours)
 */
export async function getLeadIntakeToken(forceRefresh = false) {
  const CACHE_KEY = "ccaas_lead_intake_token";
  const EXPIRY_KEY = "ccaas_lead_intake_token_expiry";

  if (!forceRefresh) {
    try {
      const cachedToken = localStorage.getItem(CACHE_KEY);
      const cachedExpiry = localStorage.getItem(EXPIRY_KEY);
      if (
        cachedToken &&
        cachedExpiry &&
        Date.now() < parseInt(cachedExpiry, 10) - 60000
      ) {
        return cachedToken;
      }
    } catch {
      // localStorage may fail in some environments
    }
  }

  const endpoint = "/api/v1/lead-intake/token";
  const directUrl = `${API_BASE_URL}${endpoint}`;
  const credentials = {
    username: "Genesys",
    password: "okICXPfBMO9aoqxiCNaqe58GQeGPdpzK",
  };

  let tokenData = null;

  // Try relative proxy first
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    if (res.ok) {
      tokenData = await res.json();
    }
  } catch (err) {
    console.warn(
      "Relative lead-intake token fetch failed, falling back to direct URL:",
      err,
    );
  }

  // Fallback to direct URL if needed
  if (!tokenData || !tokenData.token) {
    const res = await fetch(directUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      throw new Error(`Failed to obtain lead intake token: ${res.statusText}`);
    }
    tokenData = await res.json();
  }

  if (tokenData && tokenData.token) {
    try {
      const expiresInMs = (tokenData.expiresInSeconds || 18000) * 1000;
      localStorage.setItem(CACHE_KEY, tokenData.token);
      localStorage.setItem(EXPIRY_KEY, String(Date.now() + expiresInMs));
    } catch {
      // ignore storage write errors
    }
    return tokenData.token;
  }

  throw new Error("Invalid token response from CCaaS server");
}

/**
 * Submits a new sales lead to CCaaS Lead Intake API (/api/v1/lead-intake)
 * Automatically attaches Bearer token and retries on 401 Unauthorized
 */
export async function submitLeadIntake(payload) {
  let token = await getLeadIntakeToken();
  const endpoint = "/api/v1/lead-intake";
  const directUrl = `${API_BASE_URL}${endpoint}`;

  const normalizedPayload = {
    ...payload,
    lastName: payload.lastName || payload.surname || "",
    surname: payload.surname || payload.lastName || "",
  };

  const sendRequest = async (authToken, url) => {
    return await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(normalizedPayload),
    });
  };

  let res;
  try {
    res = await sendRequest(token, endpoint);
  } catch {
    res = await sendRequest(token, directUrl);
  }

  // 401 Unauthorized token expired -> force refresh and retry once
  if (res.status === 401) {
    token = await getLeadIntakeToken(true);
    try {
      res = await sendRequest(token, endpoint);
    } catch {
      res = await sendRequest(token, directUrl);
    }
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    let errMsg = data?.message;
    if (data?.errors) {
      errMsg = Object.entries(data.errors)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
    }
    const error = new Error(
      errMsg || `Submission failed with status ${res.status}`,
    );
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return { ok: true, data, status: res.status };
}

/**
 * Keyloop RPA Intake Integration
 * Handles asynchronous RPA case submission and task status polling
 * Compatible with all brand groups (BMW, GEELY, MINI, etc.)
 */
export const RPA_API_KEY =
  "d2c00eecad3637ef2ae729208ab12236103fe0afe399f6a84d3ec55b51644187";

export const DEFAULT_RPA_CALLBACK_URL = "http://localhost:9999/hook";

/**
 * Submits an RPA case to POST /api/intake/cases
 * @param {string} caseType - e.g. 'CREATE_CUSTOMER', 'RESCHEDULE_DEMO_VEHICLE', 'CANCEL_DEMO_VEHICLE', 'CONVERT_PROSPECT_TO_ENQUIRY', 'BOOK_DEMO_VEHICLE'
 * @param {object} details - Case payload details (group, branch, customerId, etc.)
 * @param {object} options - Optional parameters (callbackUrl, createdBy)
 */
export async function submitRpaCase(caseType, details, options = {}) {
  const endpoint = "/api/intake/cases";
  const directUrl = `${API_BASE_URL}${endpoint}`;
  const normalizedDetails = { ...(details || {}) };
  if (
    normalizedDetails.group &&
    String(normalizedDetails.group).trim().toUpperCase() === "INEOS"
  ) {
    normalizedDetails.group = "Ineos";
  }

  const normalizeShortBranch = (val) => {
    const raw = String(val || "").trim();
    if (!raw) return raw;
    const code = raw.split(" - ")[0].trim();
    if (code === "210" || code === "410") return "10";
    return code;
  };

  if (normalizedDetails.group === "Ineos") {
    if (normalizedDetails.branch !== undefined && normalizedDetails.branch !== "") {
      normalizedDetails.branch = normalizeShortBranch(normalizedDetails.branch);
    }
    if (normalizedDetails.branchCode !== undefined && normalizedDetails.branchCode !== "") {
      normalizedDetails.branchCode = normalizeShortBranch(normalizedDetails.branchCode);
    }
  } else {
    if (normalizedDetails.branch !== undefined && normalizedDetails.branch !== "") {
      const code = String(normalizedDetails.branch).split(" - ")[0].trim();
      if (code === "210" || code === "410") {
        normalizedDetails.branch = "10";
      }
    }
    if (normalizedDetails.branchCode !== undefined && normalizedDetails.branchCode !== "") {
      const code = String(normalizedDetails.branchCode).split(" - ")[0].trim();
      if (code === "210" || code === "410") {
        normalizedDetails.branchCode = "10";
      }
    }
  }

  const payload = {
    caseType,
    callbackUrl:
      options.callbackUrl !== undefined
        ? options.callbackUrl
        : DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    details: normalizedDetails,
  };

  const send = async (url) => {
    return await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": RPA_API_KEY,
      },
      body: JSON.stringify(payload),
    });
  };

  let res;
  try {
    res = await send(endpoint);
  } catch (err) {
    res = await send(directUrl);
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      data?.errorMessage ||
      data?.message ||
      data?.error ||
      `RPA submission refused (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data; // { taskId, status }
}

export function isValidUuid(str) {
  if (!str || typeof str !== "string") return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    str.trim()
  );
}

/**
 * Fetches the current status of an RPA case at GET /api/intake/cases/:taskId (Single status check)
 * @param {string} taskId - RPA task ID returned by submitRpaCase (must be a valid UUID)
 */
export async function getRpaCaseStatus(taskId) {
  if (!taskId || !isValidUuid(taskId)) return null;
  const endpoint = `/api/intake/cases/${taskId}`;
  const directUrl = `${API_BASE_URL}${endpoint}`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: "GET",
      headers: { "X-Api-Key": RPA_API_KEY },
    });
  } catch {
    try {
      res = await fetch(directUrl, {
        method: "GET",
        headers: { "X-Api-Key": RPA_API_KEY },
      });
    } catch {
      return null;
    }
  }

  if (!res || !res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Polls the status of an RPA case at GET /api/intake/cases/:taskId until COMPLETED or FAILED
 * @param {string} taskId - RPA task ID returned by submitRpaCase
 * @param {number} maxWaitMs - Maximum time to wait before timing out (default 10s)
 * @param {number} intervalMs - Poll interval (default 3s)
 * @param {function} onProgress - Callback receiving (status, taskData)
 */
export async function pollRpaCaseStatus(
  taskId,
  maxWaitMs = 10000,
  intervalMs = 3000,
  onProgress = null,
) {
  if (!taskId || !isValidUuid(taskId)) {
    return { ok: false, error: "Invalid or non-UUID taskId", taskId };
  }

  const startTime = Date.now();

  while (Date.now() - startTime < maxWaitMs) {
    const data = await getRpaCaseStatus(taskId);
    if (data) {
      const status = (data?.status || "").toUpperCase();

      if (onProgress) {
        try {
          onProgress(status, data);
        } catch (e) {
          console.warn("onProgress error:", e);
        }
      }

      if (status === "COMPLETED" || status === "SUCCESS") {
        return {
          ok: true,
          status: "COMPLETED",
          result: data.result || data,
          taskId,
        };
      }

      if (status === "FAILED" || status === "ERROR") {
        const errMsg =
          data.errorMessage ||
          data.errorCode ||
          "RPA task execution failed in Keyloop";
        const err = new Error(errMsg);
        err.errorCode = data.errorCode;
        err.data = data;
        throw err;
      }
    }

    // Task is still QUEUED or CLAIMED (running)
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  return { ok: true, status: "QUEUED", taskId };
}

/**
 * Executes an RPA case: submits case to Keyloop broker and checks status once
 * Avoids continuous polling loop that spams the server with dozens of requests
 * @param {string} caseType - Case type identifier
 * @param {object} details - Case payload details
 * @param {object} options - Options (createdBy, onProgress, checkOnce)
 */
export async function executeRpaCase(caseType, details, options = {}) {
  // 1. Submit case to Keyloop intake queue
  const submission = await submitRpaCase(caseType, details, options);
  if (!submission?.taskId) {
    return { ok: true, data: submission, taskId: null };
  }

  if (options.onProgress) {
    options.onProgress(submission.status || "QUEUED", submission);
  }

  // 2. Perform at most ONE single check after 1.5s in case the bot completed immediately
  if (options.checkOnce !== false) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    try {
      const check = await getRpaCaseStatus(submission.taskId);
      if (check) {
        const status = (check.status || "").toUpperCase();
        if (options.onProgress) {
          options.onProgress(status, check);
        }

        if (status === "COMPLETED" || status === "SUCCESS") {
          return {
            ok: true,
            status: "COMPLETED",
            result: check.result || check,
            taskId: submission.taskId,
          };
        }

        if (status === "FAILED" || status === "ERROR") {
          const errMsg =
            check.errorMessage ||
            check.errorCode ||
            "RPA task execution failed in Keyloop";
          const err = new Error(errMsg);
          err.errorCode = check.errorCode;
          err.data = check;
          throw err;
        }

        return {
          ok: true,
          status,
          result: check.result || null,
          taskId: submission.taskId,
        };
      }
    } catch (err) {
      if (err.errorCode || err.message?.includes("failed in Keyloop")) {
        throw err;
      }
    }
  }

  // 3. Return accepted / queued task immediately without spamming the backend
  return {
    ok: true,
    status: submission.status || "QUEUED",
    result: null,
    taskId: submission.taskId,
  };
}

export const COMPLAINT_API_KEY =
  "appuaaf5f0f304ff2ec2r63e5055c484fd739325cfb0cd3c3456ce8b55357e5b";

/**
 * Fetches Customer Complaints from CCaaS API:
 * GET /api/v1/complaints/{group}/customers/{customerNumber}?status={status}
 * If status is not passed or blank -> all records returned
 * If status = 'open' -> open records returned
 * If status = 'closed' -> closed records returned
 * @param {string} group - e.g. "BMW"
 * @param {string} customerNumber - e.g. "178760"
 * @param {string} status - "" | "open" | "closed"
 */
export async function getCustomerComplaintsByStatus(group = "BMW", customerNumber, status = "") {
  if (!customerNumber) return { ok: true, data: [] };

  const cleanGroup = encodeURIComponent(group || "BMW");
  const cleanCust = encodeURIComponent(customerNumber);
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const endpoint = `/api/v1/complaints/${cleanGroup}/customers/${cleanCust}${query}`;
  const directUrl = `${API_BASE_URL}${endpoint}`;

  const headers = {
    "Content-Type": "application/json",
    "X-Api-Key": COMPLAINT_API_KEY,
  };

  let res;
  try {
    res = await fetch(endpoint, {
      method: "GET",
      headers,
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(`Proxy status ${res.status}`);
    }
  } catch (err) {
    console.warn(`Relative fetch to ${endpoint} failed, trying direct URL:`, err);
    try {
      res = await fetch(directUrl, {
        method: "GET",
        headers,
      });
    } catch (directErr) {
      console.error(`Direct fetch to ${directUrl} failed:`, directErr);
      return { ok: false, error: directErr.message, data: [] };
    }
  }

  try {
    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("application/json")) {
      const data = await res.json();
      return { ok: true, data: Array.isArray(data) ? data : [], status: res.status };
    }
    return { ok: false, data: [], status: res?.status };
  } catch (err) {
    return { ok: false, error: err.message, data: [] };
  }
}

/**
 * Creates a Customer Complaint ticket via CCaaS Complaints API (POST /api/v1/complaints)
 * Integrates simultaneously with CXPulse CRM and Keyloop DMS.
 * @param {object} details - { company, customerId, customerName, customerPhone, customerEmail, complaint, category, complaintPriority, department, source, complaintGroup, externalRef }
 */
export async function createComplaintCase(details, options = {}) {
  // Format phone number to international 971 standard if UAE local format
  let cleanPhone = String(details.customerPhone || details.mobile || "").replace(/[^\d]/g, "");
  if (cleanPhone.startsWith("05") && cleanPhone.length === 10) {
    cleanPhone = "971" + cleanPhone.slice(1);
  } else if (cleanPhone.startsWith("5") && cleanPhone.length === 9) {
    cleanPhone = "971" + cleanPhone;
  }

  const uniqueRef =
    details.externalRef && String(details.externalRef).trim() !== ""
      ? String(details.externalRef).trim()
      : `GENESYS-${Date.now().toString().slice(-5)}${Math.floor(100 + Math.random() * 900)}`;

  const payload = {
    company: details.company || details.group || "Geely",
    customerId: String(details.customerId || "").trim(),
    customerName: String(details.customerName || "").trim(),
    customerPhone: cleanPhone || "971501234567",
    customerEmail: String(details.customerEmail || details.email || "").trim(),
    complaint: String(details.complaint || details.description || "").trim(),
    category: details.category || "Service Delay",
    complaintPriority: details.complaintPriority || details.priority || "Normal",
    department: details.department || "Service",
    source: details.source || "Customer Call",
    complaintGroup: details.complaintGroup || "Customer",
    externalRef: uniqueRef,
    ...(details.branch ? { branch: details.branch } : {}),
    ...(details.assignedTo ? { assignedTo: String(details.assignedTo).trim() } : {}),
    ...(details.teamAgentId ? { teamAgentId: String(details.teamAgentId).trim() } : {}),
  };

  const headers = {
    "Content-Type": "application/json",
    "X-Api-Key": COMPLAINT_API_KEY,
  };

  const endpoint = "/api/v1/complaints";
  const directUrl = `${API_BASE_URL}${endpoint}`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.warn("Relative fetch to /api/v1/complaints failed, trying direct URL:", err);
    res = await fetch(directUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      errorMessage: data?.message || data?.error || data?.detail || `HTTP ${res.status}`,
      data,
    };
  }

  // Parse CXPulse ticket details if present
  let cxpulseDetail = null;
  if (data?.cxpulse?.detail) {
    try {
      cxpulseDetail =
        typeof data.cxpulse.detail === "string"
          ? JSON.parse(data.cxpulse.detail)
          : data.cxpulse.detail;
    } catch {}
  }

  const ticketNumber =
    cxpulseDetail?.ticketNumber ||
    cxpulseDetail?.ticketId ||
    cxpulseDetail?.id ||
    cxpulseDetail?.ticket_number ||
    data?.cxpulse?.ticketNumber ||
    data?.cxpulse?.ticketId ||
    data?.cxpulse?.reference ||
    data?.cxpulse?.id ||
    data?.cxTicketId ||
    data?.ticketId ||
    data?.ticketNumber ||
    null;
  const keyloopRef = data?.keyloop?.reference || null;

  // If assignment details provided and complaint reference/id exists, sync assignment via PUT
  const targetComplaintId = ticketNumber || data?.complaintId || data?.id || data?.referenceId;
  if (targetComplaintId && (details.assignedTo || details.teamAgentId)) {
    try {
      await fetch(`${API_BASE_URL}/api/v1/complaints/${payload.company}/${targetComplaintId}/assignment`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          teamAgentId: String(details.teamAgentId || "").trim(),
          assignedTo: String(details.assignedTo || "").trim(),
        }),
      });
    } catch (assignErr) {
      console.warn("Assignment sync warning:", assignErr);
    }
  }

  return {
    ok: true,
    status: res.status,
    data,
    referenceId: data?.referenceId || uniqueRef,
    company: data?.company || payload.company,
    ticketNumber,
    cxTicketId: ticketNumber,
    keyloopRef,
    keyloopStatus: data?.keyloop?.status || null,
    cxpulseStatus: data?.cxpulse?.status || null,
    cxpulseDetail,
  };
}

/**
 * Submits a Customer Complaint via Keyloop RPA Intake (caseType: 'CREATE_COMPLAINT')
 * POST /api/intake/cases
 * @param {object} details - { group, customerId, customerName, branch, department, source, complaintPriority, complaintGroup, category, complaint, externalReference, dateReceived, registrationNumber, salesExecutiveId }
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function createComplaintRpaCase(details, options = {}) {
  const payloadDetails = {
    group: details.group || details.company || "BMW",
    customerId: String(details.customerId || "").trim(),
    customerName: String(details.customerName || "").trim(),
    branch: String(details.branch || "10").trim(),
    department: details.department || "Service",
    source: details.source || "Customer Call",
    complaintPriority: details.complaintPriority || details.priority || "Medium",
    complaintGroup: details.complaintGroup || "Complaint General",
    category: details.category || "Attitude & Customer approach",
    complaint: String(details.complaint || details.description || "").trim(),
    externalReference: String(details.externalReference || details.externalRef || "").trim(),
    dateReceived: details.dateReceived || new Date().toISOString().split("T")[0],
    registrationNumber: String(details.registrationNumber || "").trim(),
    salesExecutiveId: details.salesExecutiveId || "kunnath",
  };
  return await executeRpaCase("CREATE_COMPLAINT", payloadDetails, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Converts a Prospect directly to a Customer via Keyloop RPA Intake (caseType: 'CONVERT_PROSPECT_TO_CUSTOMER')
 * POST /api/intake/cases
 * @param {object} details - { group, prospectId, customerName, branch, titleCode, area, city, country, personalId, dob, dataVerified }
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function convertProspectToCustomer(details, options = {}) {
  return await executeRpaCase("CONVERT_PROSPECT_TO_CUSTOMER", details, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Links / Transfers vehicle ownership to a customer (existing or new)
 * Case Type: 'LINK_VEHICLE_TO_CUSTOMER' via POST /api/intake/cases
 * @param {object} details - Case payload details matching CCaaS intake schema
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function linkVehicleToCustomer(details, options = {}) {
  return await executeRpaCase("LINK_VEHICLE_TO_CUSTOMER", details, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Submits Customer Data Verification Case via Keyloop RPA Intake
 * Case Type: 'CUSTOMER_DATA_VERIFICATION' via POST /api/intake/cases
 * @param {object} details - { group, customerId, customerName, documentsVerified, trackEmiratesIdVerification, trackMulkiyaVerification }
 * @param {object} options - Optional parameters (createdBy, callbackUrl)
 */
export async function submitCustomerDataVerification(details, options = {}) {
  const isIneos =
    details?.group &&
    String(details.group).trim().toUpperCase() === "INEOS";
  const payloadDetails = {
    ...(details || {}),
    ...(isIneos && !details?.dataVerified ? { dataVerified: "DU 11/2026" } : {}),
  };
  return await submitRpaCase("CUSTOMER_DATA_VERIFICATION", payloadDetails, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Links a Brand New vehicle to a customer via Keyloop RPA Broker
 * Case Type: 'LINK_NEW_VEHICLE_TO_CUSTOMER' via POST /api/intake/cases
 * @param {object} details - Case payload details matching CCaaS intake schema
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function linkNewVehicleToCustomer(details, options = {}) {
  return await executeRpaCase("LINK_NEW_VEHICLE_TO_CUSTOMER", details, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Fetches an Enquiry by Group and Enquiry Number from Keyloop
 * GET /api/v1/enquiries/:group/:enquiryNumber
 * @param {string} group - 'BMW' | 'MINI' | 'ROLLS-ROYCE' | 'GEELY'
 * @param {string|number} enquiryNumber - Keyloop Enquiry Number
 */
export async function fetchEnquiryDetails(group = "BMW", enquiryNumber) {
  if (!enquiryNumber) return null;
  const endpoint = `/api/v1/enquiries/${encodeURIComponent(group)}/${encodeURIComponent(String(enquiryNumber).trim())}`;
  try {
    const res = await apiFetch(endpoint);
    if (res && res.ok && res.data) {
      return Array.isArray(res.data) ? res.data[0] : res.data;
    }
  } catch (err) {
    console.warn("fetchEnquiryDetails failed:", err);
  }
  return null;
}

/**
 * Updates Customer & Data Verification via RPA Intake (caseType: 'UPDATE_CUSTOMER')
 * POST /api/intake/cases
 * @param {object} details - Case payload details matching CCaaS intake schema
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function updateCustomerCase(details, options = {}) {
  return await executeRpaCase("UPDATE_CUSTOMER", details, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

export const SALES_FOLLOW_UP_API_KEY =
  "appuaaf5f0f304ff2ec2r63e5055c484fd739325cfb0cd3c3456ce8b55357e5b";

/**
 * Creates a Sales Follow-Up via direct v1 REST API
 * POST /api/v1/sales-follow-ups
 * @param {object} details - { group, customerId, customerName, salesExecutiveId, followupId, dueDate, dueTime, branchCode, notes, externalRef }
 * @param {object} options - Optional parameters (createdBy)
 */
export async function createDirectSalesFollowUp(details, options = {}) {
  const endpoint = "/api/v1/sales-follow-ups";
  const directUrl = `${API_BASE_URL}${endpoint}`;

  const salesExecutiveId =
    String(details.salesExecutiveId || details.followupId || "").trim() ||
    "pattepu";

  const payload = {
    group: details.group || "BMW",
    customerId: String(details.customerId || "").trim(),
    customerName: String(details.customerName || "").trim(),
    salesExecutiveId: salesExecutiveId,
    dueDate: details.dueDate || new Date().toISOString().split("T")[0],
    dueTime: details.dueTime || "11:00",
    branchCode: String(details.branchCode || "").trim() || "10",
    notes:
      String(details.notes || "").trim() ||
      "please do a follow up on this customer",
    createdBy: options.createdBy || "genesys",
    externalRef:
      details.externalRef ||
      `GEN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`,
  };

  const send = async (url) => {
    return await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": SALES_FOLLOW_UP_API_KEY,
      },
      body: JSON.stringify(payload),
    });
  };

  let res;
  try {
    res = await send(endpoint);
  } catch (err) {
    res = await send(directUrl);
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    let errMsg =
      data?.errorMessage ||
      data?.message ||
      data?.error ||
      `Sales follow-up direct API failed with status ${res.status}`;
    if (data?.errors) {
      errMsg = Object.entries(data.errors)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" | ");
    }
    const error = new Error(errMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return { ok: true, data, status: res.status, externalRef: payload.externalRef };
}

/**
 * Creates a Sales / Advisor Follow-Up Case via BOTH Direct v1 REST API and Keyloop RPA Intake
 * 1. POST /api/v1/sales-follow-ups (Direct REST)
 * 2. POST /api/intake/cases with caseType: 'CREATE_SALES_FOLLOW_UP' (Keyloop RPA)
 * @param {object} details - { group, customerId, customerName, salesExecutiveId, followupId, dueDate, dueTime, branchCode, notes, externalRef }
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function createSalesFollowUpCase(details, options = {}) {
  const externalRef =
    details.externalRef ||
    `GEN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

  const salesExecutiveId =
    String(details.salesExecutiveId || details.followupId || "").trim() ||
    "pattepu";

  const enrichedDetails = {
    ...details,
    salesExecutiveId,
    followupId: salesExecutiveId,
    externalRef,
  };

  // Trigger both Direct REST and Keyloop RPA intake simultaneously
  const [directResult, rpaResult] = await Promise.allSettled([
    createDirectSalesFollowUp(enrichedDetails, options),
    executeRpaCase("CREATE_SALES_FOLLOW_UP", enrichedDetails, {
      callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
      createdBy: options.createdBy || "genesys",
      ...options,
    }),
  ]);

  const directSuccess =
    directResult.status === "fulfilled" && directResult.value?.ok;
  const rpaSuccess =
    rpaResult.status === "fulfilled" &&
    (rpaResult.value?.ok || rpaResult.value?.taskId);

  if (!directSuccess && !rpaSuccess) {
    const directErr =
      directResult.reason?.message || "Direct API call failed";
    const rpaErr =
      rpaResult.reason?.message || "RPA intake case failed";
    throw new Error(`Failed to submit follow-up: ${directErr} | ${rpaErr}`);
  }

  const directVal =
    directResult.status === "fulfilled" ? directResult.value : null;
  const rpaVal =
    rpaResult.status === "fulfilled" ? rpaResult.value : null;

  return {
    ok: true,
    directResult: directVal,
    rpaResult: rpaVal,
    taskId: rpaVal?.taskId || null,
    externalRef,
    status: rpaVal?.status || "SUCCESS",
    data: directVal?.data || rpaVal?.data,
  };
}

/**
 * Creates a Service Follow-Up Case via Keyloop RPA Intake (caseType: 'CREATE_SERVICE_FOLLOW_UP')
 * POST /api/intake/cases
 * @param {object} details - { group, customerId, customerName, salesExecutiveId, followupId, dueDate, dueTime, branchCode, notes }
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function createServiceFollowUpCase(details, options = {}) {
  const isIneos = String(details.group || "").trim().toUpperCase() === "INEOS";
  const salesExecutiveId =
    String(details.salesExecutiveId || details.followupId || "").trim() ||
    (isIneos ? "kunnath" : "pattepu");

  const payloadDetails = {
    group: details.group || "BMW",
    customerId: String(details.customerId || "").trim(),
    customerName: String(details.customerName || "").trim(),
    salesExecutiveId,
    dueDate: details.dueDate || new Date().toISOString().split("T")[0],
    dueTime: details.dueTime || "11:00",
    branchCode: String(details.branchCode || "10").trim(),
    notes: String(details.notes || "").trim() || "Customer requesting service follow up",
  };

  return await executeRpaCase("CREATE_SERVICE_FOLLOW_UP", payloadDetails, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

export const SERVICE_REQUEST_NOTES_API_KEY =
  "appuaaf5f0f304ff2ec2r63e5055c484fd739325cfb0cd3c3456ce8b55357e5b";

/**
 * Creates Service Request Notes via direct v1 REST API (Used for Other Request & Breakdown)
 * POST /api/v1/service-request-notes
 * @param {object} details - { group, customerId, customerName, eventType, eventTypes, branchCode, salesExecutiveId, notes, externalRef }
 * @param {object} options - Optional parameters (createdBy, callbackUrl)
 */
export async function createDirectServiceRequestNotes(details, options = {}) {
  const endpoint = "/api/v1/service-request-notes";
  const directUrl = `${API_BASE_URL}${endpoint}`;

  const payload = {
    group: details.group,
    customerId: String(details.customerId || "").trim(),
    customerName: String(details.customerName || "").trim(),
    eventType: details.eventType,
    eventTypes: Array.isArray(details.eventTypes) ? details.eventTypes : [],
    branchCode: String(details.branchCode || "").trim(),
    salesExecutiveId: details.salesExecutiveId || "pattepu",
    notes: String(details.notes || "").trim(),
    callbackUrl: options.callbackUrl || "http://localhost:9999/hook",
    createdBy: options.createdBy || "genesys",
    externalRef:
      details.externalRef ||
      `GEN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`,
  };

  const send = async (url) => {
    return await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": SERVICE_REQUEST_NOTES_API_KEY,
      },
      body: JSON.stringify(payload),
    });
  };

  let res;
  try {
    res = await send(endpoint);
  } catch (err) {
    res = await send(directUrl);
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      data?.message ||
      data?.error ||
      `Service request notes submission failed with status ${res.status}`;
    const error = new Error(errMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return {
    ok: true,
    data,
    status: res.status,
    reference: payload.externalRef,
    taskId: data?.taskId || null,
  };
}

/**
 * Creates Service Request Notes via Keyloop RPA Intake (caseType: 'CREATE_SERVICE_REQUEST_NOTES')
 * POST /api/intake/cases
 * @param {object} details - { group, customerId, customerName, eventType, branchCode, notes, salesExecutiveId }
 * @param {object} options - Optional parameters (createdBy, callbackUrl, onProgress)
 */
export async function createServiceRequestNotes(details, options = {}) {
  const payloadDetails = {
    ...details,
    whoPrompted: details?.whoPrompted || "CALLCENT",
    salesExecutiveId: details?.salesExecutiveId || null,
  };
  return await executeRpaCase("CREATE_SERVICE_REQUEST_NOTES", payloadDetails, {
    callbackUrl: options.callbackUrl || DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    ...options,
  });
}

/**
 * Creates a Sales Task via Keyloop RPA Intake (caseType: 'CREATE_SALES_TASK')
 * POST /api/intake/cases
 * @param {object} details - { group, customerId, customerName, callScript, vehicleType, manufacturer, model, branchCode, eventType, whoPrompted, notes, salesExecutiveId, dueDate, dueTime }
 * @param {object} options - Optional parameters
 */
export async function createSalesTaskCase(details, options = {}) {
  const endpoint = "/api/intake/cases";
  const directUrl = `${API_BASE_URL}${endpoint}`;
  const normalizedDetails = { ...(details || {}) };
  if (
    normalizedDetails.group &&
    String(normalizedDetails.group).trim().toUpperCase() === "INEOS"
  ) {
    normalizedDetails.group = "Ineos";
  }
  if (normalizedDetails.branchCode !== undefined && normalizedDetails.branchCode !== "") {
    const code = String(normalizedDetails.branchCode).split(" - ")[0].trim();
    normalizedDetails.branchCode = code === "210" || code === "410" ? "10" : code;
  }
  const payload = {
    caseType: "CREATE_SALES_TASK",
    callbackUrl:
      options.callbackUrl !== undefined
        ? options.callbackUrl
        : DEFAULT_RPA_CALLBACK_URL,
    createdBy: options.createdBy || "genesys",
    details: normalizedDetails,
  };

  const send = async (url) => {
    return await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": RPA_API_KEY,
      },
      body: JSON.stringify(payload),
    });
  };

  let res;
  try {
    res = await send(endpoint);
  } catch (err) {
    res = await send(directUrl);
  }

  const contentType = res.headers.get("content-type") || "";
  let data = null;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const errMsg =
      data?.errorMessage ||
      data?.message ||
      data?.error ||
      `Failed to create sales task (${res.status})`;
    const err = new Error(errMsg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return { ok: true, status: res.status, data };
}

/* ========================================================================== */
/* AGMC SMS GATEWAY SERVICE (POST https://agmcutil.agmcgroup.ae/api/v1/sms/send)*/
/* ========================================================================== */

export const SMS_API_BASE_URL = "https://agmcutil.agmcgroup.ae";
export const SMS_API_KEY = "sgw_xJp-uS1wWvLsyi_R0F8z4LCTY22lXlnhEEVkmMtIsxo";

/**
 * Sends an SMS text message to a customer via the AGMC SMS Gateway
 * @param {object} params - { senderId, recipient, message, reference }
 */
export async function sendCustomerSmsMessage({
  senderId = "AGMC",
  recipient,
  message,
  reference,
}) {
  if (!recipient || String(recipient).trim() === "") {
    return { ok: false, error: "Recipient mobile number is required" };
  }
  if (!message || String(message).trim() === "") {
    return { ok: false, error: "Message content cannot be empty" };
  }

  // Format recipient: clean non-digits. If starting with 05, format to 9715 standard
  let cleanRecipient = String(recipient).replace(/[^\d]/g, "");
  if (cleanRecipient.startsWith("05") && cleanRecipient.length === 10) {
    cleanRecipient = "971" + cleanRecipient.slice(1);
  } else if (cleanRecipient.startsWith("5") && cleanRecipient.length === 9) {
    cleanRecipient = "971" + cleanRecipient;
  }

  // Ensure unique reference so the gateway never returns duplicate: true
  const uniqueReference =
    reference && String(reference).trim() !== ""
      ? String(reference).trim()
      : `GEN-${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;

  const bodyPayload = {
    senderId: senderId || "AGMC",
    recipient: cleanRecipient,
    message: String(message).trim(),
    reference: uniqueReference,
  };

  const headers = {
    "Content-Type": "application/json",
    "X-API-Key": SMS_API_KEY,
  };

  // 1. Try local proxy first (/sms-gateway/api/v1/sms/send)
  try {
    const res = await fetch("/sms-gateway/api/v1/sms/send", {
      method: "POST",
      headers,
      body: JSON.stringify(bodyPayload),
    });
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await res.json();
      if (res.ok) {
        return {
          ok: true,
          data,
          status: res.status,
          reference: uniqueReference,
          recipient: cleanRecipient,
        };
      } else {
        return {
          ok: false,
          error: data?.message || data?.error || `HTTP ${res.status}`,
          status: res.status,
          data,
        };
      }
    }
  } catch (err) {
    console.warn(
      "Relative fetch to /sms-gateway failed, attempting direct fetch:",
      err,
    );
  }

  // 2. Direct fetch fallback to https://agmcutil.agmcgroup.ae/api/v1/sms/send
  try {
    const directRes = await fetch(`${SMS_API_BASE_URL}/api/v1/sms/send`, {
      method: "POST",
      headers,
      body: JSON.stringify(bodyPayload),
    });
    const data = await directRes.json();
    if (directRes.ok) {
      return {
        ok: true,
        data,
        status: directRes.status,
        reference: uniqueReference,
        recipient: cleanRecipient,
      };
    }
    return {
      ok: false,
      error: data?.message || data?.error || `HTTP ${directRes.status}`,
      status: directRes.status,
      data,
    };
  } catch (err) {
    console.error("Direct SMS send error:", err);
    return {
      ok: false,
      error: err.message || "Failed to connect to AGMC SMS Gateway",
    };
  }
}

/* ========================================================================== */
/* AGMC UNIVERSAL SERVICE BOOKING FLOW APIS (MULTI-BRAND: BMW, MINI, GEELY)  */
/* Source: AGMC Omnichannel DMS / Service Booking Gateway                     */
/* ========================================================================== */

export const OTOLINK_API_BASE_URL = "https://mt-otolink-api-stage.otolink.app";
export const OTOLINK_API_KEY = "oak_5a8d97e50b797a5e666584f6a01add4020740e5582c0aedb";
export const OTOLINK_API_SECRET = "oas_MvJM3MwA_xNjkTtILJnnI01boUOi9MUos2SKcXUECzI1aaVM";
export const OTOLINK_TOKEN_TENANT_ID = "OTeuromoto901072";
export const SERVICE_ENGINE_TENANT_ID = "OTagmcgeel713061";
export const GEELY_TENANT_ID = SERVICE_ENGINE_TENANT_ID;
export const OTOLINK_AUTH_TOKEN = "778c2f355c8687a75d0d16955ca2bd72";

/**
 * 1. Generate Otolink / Service Gateway Token
 * Endpoint: GET /api/leads/generate-token/{tenantId}
 * Requires headers: x-api-key, x-api-secret
 * Caches token in localStorage for 1 hour
 */
export async function getOtolinkToken(forceRefresh = false) {
  const CACHE_KEY = "otolink_auth_token_v2";
  const EXPIRY_KEY = "otolink_auth_token_expiry_v2";

  if (!forceRefresh) {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      const expiry = localStorage.getItem(EXPIRY_KEY);
      if (cached && expiry && Date.now() < parseInt(expiry, 10)) {
        return cached;
      }
    } catch {
      // localStorage may fail in some environments
    }
  }

  // Priority to Geely Service Engine tenant ID (OTagmcgeel713061)
  const tenants = [SERVICE_ENGINE_TENANT_ID, OTOLINK_TOKEN_TENANT_ID];
  const basicAuth = typeof btoa !== "undefined"
    ? btoa(`${OTOLINK_API_KEY}:${OTOLINK_API_SECRET}`)
    : (typeof Buffer !== "undefined" ? Buffer.from(`${OTOLINK_API_KEY}:${OTOLINK_API_SECRET}`).toString("base64") : "");

  const headers = {
    Authorization: `Basic ${basicAuth}`,
    "x-api-key": OTOLINK_API_KEY,
    "x-api-secret": OTOLINK_API_SECRET,
    "Content-Type": "application/json",
  };

  for (const tenant of tenants) {
    const urls = [
      `/api/leads/generate-token/${encodeURIComponent(tenant)}`,
      `/otolink-api/api/leads/generate-token/${encodeURIComponent(tenant)}`,
    ];
    if (
      typeof window === "undefined" ||
      (window.location.hostname !== "localhost" &&
        window.location.hostname !== "127.0.0.1")
    ) {
      urls.push(
        `${OTOLINK_API_BASE_URL}/api/leads/generate-token/${encodeURIComponent(tenant)}`,
      );
    }

    for (const url of urls) {
      try {
        const res = await fetch(url, { method: "GET", headers });
        if (res.ok) {
          const json = await res.json();
          const token = json?.token || json?.result?.token;
          if (token) {
            try {
              localStorage.setItem(CACHE_KEY, token);
              localStorage.setItem(EXPIRY_KEY, String(Date.now() + 3600 * 1000));
            } catch {}
            return token;
          }
        }
      } catch (err) {
        // try next endpoint/tenant
      }
    }
  }

  return OTOLINK_AUTH_TOKEN;
}

export const getServiceEngineToken = getOtolinkToken;
export const getGeelyServiceToken = getOtolinkToken;

/**
 * Service API Fetch Helper with automatic token injection & 401 retry
 * Routes to Otolink Service Gateway (https://mt-otolink-api-stage.otolink.app)
 */
export async function serviceApiFetch(path, options = {}, useBearer = false) {
  return await otolinkServiceFetch(path, options);
}
export const geelyApiFetch = serviceApiFetch;

/**
 * 2. Find Customer across brands (GET /api/service/find-customer?phone={phone})
 */
export async function findServiceCustomer(phone) {
  if (!phone) return { ok: false, error: "Phone number is required" };
  const cleanPhone = String(phone).replace(/[^\d+]/g, "");
  return await serviceApiFetch(
    `/api/service/find-customer?phone=${encodeURIComponent(cleanPhone)}`,
  );
}
export const findGeelyCustomer = findServiceCustomer;

/**
 * 3. Get Customer Details (GET /api/service/getCustomerDetail?customerId={customerId})
 * Requires Bearer token
 */
export async function getServiceCustomerDetail(customerId) {
  if (!customerId) return { ok: false, error: "Customer ID is required" };
  return await serviceApiFetch(
    `/api/service/getCustomerDetail?customerId=${encodeURIComponent(customerId)}`,
    {},
    true,
  );
}
export const getGeelyCustomerDetail = getServiceCustomerDetail;

/**
 * 4. Get Customer Vehicles (GET /api/service/customer-vehicle?customerId={customerId})
 */
export async function getServiceCustomerVehicles(customerId) {
  if (!customerId) return { ok: false, error: "Customer ID is required" };
  return await serviceApiFetch(
    `/api/service/customer-vehicle?customerId=${encodeURIComponent(customerId)}`,
  );
}
export const getGeelyCustomerVehicles = getServiceCustomerVehicles;

/**
 * 5. Get Vehicle Details (GET /api/service/vehicle-details?vehicleNumber={vehicleNumber})
 * Requires Bearer token
 */
export async function getServiceVehicleDetails(vehicleNumber) {
  if (!vehicleNumber)
    return { ok: false, error: "Vehicle plate/number is required" };
  return await serviceApiFetch(
    `/api/service/vehicle-details?vehicleNumber=${encodeURIComponent(vehicleNumber)}`,
    {},
    true,
  );
}
export const getGeelyVehicleDetails = getServiceVehicleDetails;

/**
 * 6. Get Service Locations (GET /api/service-locations?type=workshop)
 */
export async function getServiceLocations(type = "workshop") {
  return await serviceApiFetch(
    `/api/service-locations?type=${encodeURIComponent(type)}`,
  );
}
export const getGeelyServiceLocations = getServiceLocations;

/**
 * 7. Get Recommended Services Catalogue (GET /api/service/recommended-services?type=workshop)
 */
export async function getServiceRecommendedServices(type = "workshop") {
  return await serviceApiFetch(
    `/api/service/recommended-services?type=${encodeURIComponent(type)}`,
  );
}
export const getGeelyRecommendedServices = getServiceRecommendedServices;

/**
 * 8. Get Advisor List (GET /api/service/advisors?dealershipLocationId={id})
 */
export async function getServiceAdvisors(dealershipLocationId) {
  return await serviceApiFetch(
    `/api/service/advisors?dealershipLocationId=${encodeURIComponent(dealershipLocationId)}`,
  );
}
export const getGeelyAdvisors = getServiceAdvisors;

/**
 * Otolink Service API Fetch Helper (Handles dynamic token injection, stage endpoint & proxy)
 */
export async function otolinkServiceFetch(path, options = {}) {
  const relativePath = path.startsWith("/") ? path : `/${path}`;
  const directProxyUrl = relativePath;
  const prefixedProxyUrl = `/otolink-api${relativePath}`;
  const directUrl = `${OTOLINK_API_BASE_URL}${relativePath}`;

  let token = await getOtolinkToken();

  const getHeaders = (authToken) => {
    const formattedAuth = !authToken
      ? ""
      : authToken.startsWith("Bearer ")
        ? authToken
        : `Bearer ${authToken}`;
    return {
      Authorization: formattedAuth,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
  };

  // 1. Try direct relative proxy (/api/service/...)
  try {
    const res = await fetch(directProxyUrl, {
      ...options,
      headers: getHeaders(token),
    });
    if (res.ok) {
      const data = await res.json();
      return { ok: true, data, status: res.status };
    }
    // If 401 Unauthorized, refresh token and retry once
    if (res.status === 401) {
      token = await getOtolinkToken(true);
      const retryRes = await fetch(directProxyUrl, {
        ...options,
        headers: getHeaders(token),
      });
      if (retryRes.ok) {
        const data = await retryRes.json();
        return { ok: true, data, status: retryRes.status };
      }
    }
  } catch (err) {
    console.warn("Direct proxy otolinkServiceFetch failed, trying prefixed proxy:", err);
  }

  // 2. Try prefixed proxy (/otolink-api/...)
  try {
    const res = await fetch(prefixedProxyUrl, {
      ...options,
      headers: getHeaders(token),
    });
    if (res.ok) {
      const data = await res.json();
      return { ok: true, data, status: res.status };
    }
  } catch (err) {
    console.warn("Prefixed proxy otolinkServiceFetch failed, trying direct URL:", err);
  }

  // 3. Direct fetch fallback to https://mt-otolink-api-stage.otolink.app (skip in localhost browser to prevent CORS hang)
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1")
  ) {
    return {
      ok: false,
      status: 404,
      error: "Otolink endpoint unreachable via local proxy",
    };
  }

  try {
    const res = await fetch(directUrl, {
      ...options,
      headers: getHeaders(token),
    });
    if (res.ok) {
      const data = await res.json();
      return { ok: true, data, status: res.status };
    }
    return { ok: false, status: res.status };
  } catch (err) {
    console.error("Direct otolinkServiceFetch error:", err);
    return { ok: false, error: err.message };
  }
}

/**
 * 9. Get Available Appointment Dates (POST /api/service/appointment-dates)
 * Supports dynamic make: 'BMW', 'MINI', 'Geely', 'Rolls-Royce', etc.
 */
export async function getAppointmentDates({
  dealershipLocationId = 40,
  make = "Geely",
  serviceProductIds = ["07143ffd-184e-43b5-a8de-f68d63199baa"],
}) {
  const pIds = Array.isArray(serviceProductIds) && serviceProductIds.length > 0
    ? serviceProductIds
    : ["07143ffd-184e-43b5-a8de-f68d63199baa"];

  return await otolinkServiceFetch("/api/service/appointment-dates", {
    method: "POST",
    body: JSON.stringify({
      dealershipLocationId: Number(dealershipLocationId) || 40,
      make: make || "Geely",
      serviceProductIds: pIds,
    }),
  });
}
export const getGeelyAppointmentDates = getAppointmentDates;

/**
 * 10. Get Available Appointment Timeslots (POST /api/service/appointment-time)
 */
export async function getAppointmentTimes({
  selectedDate,
  dealershipLocationId = 40,
  serviceProductIds = ["07143ffd-184e-43b5-a8de-f68d63199baa"],
}) {
  const pIds = Array.isArray(serviceProductIds) && serviceProductIds.length > 0
    ? serviceProductIds
    : ["07143ffd-184e-43b5-a8de-f68d63199baa"];

  return await otolinkServiceFetch("/api/service/appointment-time", {
    method: "POST",
    body: JSON.stringify({
      selectedDate: selectedDate || new Date().toISOString().split("T")[0],
      dealershipLocationId: Number(dealershipLocationId) || 40,
      serviceProductIds: pIds,
    }),
  });
}
export const getGeelyAppointmentTimes = getAppointmentTimes;

/**
 * 11. Create Service Booking (POST /api/service)
 */
export async function createServiceBooking(payload) {
  const pIds = Array.isArray(payload.serviceProductIds)
    ? payload.serviceProductIds
    : [payload.serviceProductIds].filter(Boolean);

  const bodyPayload = {
    advisorId: String(payload.advisorId || ""),
    customerNotes: String(payload.customerNotes || ""),
    dealershipLocationId: Number(payload.dealershipLocationId) || 40,
    dropOffTime: payload.dropOffTime, // e.g. "10:15-10:30"
    licensePlateNo: String(payload.licensePlateNo || "").trim(),
    mileage: Number(payload.mileage) || 0,
    mileageUnit: payload.mileageUnit || "KM",
    serviceProductIds: pIds,
    startDate: payload.startDate, // e.g. "2026-11-17"
    vehicleId: Number(payload.vehicleId) || 0,
    ...(payload.startDateTime ? { startDateTime: payload.startDateTime } : {}),
  };

  return await serviceApiFetch("/api/service", {
    method: "POST",
    body: JSON.stringify(bodyPayload),
  });
}
export const createGeelyServiceBooking = createServiceBooking;

/**
 * 12. Get Active Appointment List (GET /api/service/appointments?regNumber={plate})
 */
export async function getServiceAppointments(regNumber) {
  if (!regNumber)
    return { ok: false, error: "Plate/Registration number is required" };
  return await serviceApiFetch(
    `/api/service/appointments?regNumber=${encodeURIComponent(regNumber)}`,
  );
}
export const getGeelyAppointments = getServiceAppointments;

/**
 * 13. Get Service History (GET /api/service/history?vinNumber={vin}&page=1&pageSize=50)
 */
export async function getServiceHistory(vinNumber, page = 1, pageSize = 50) {
  if (!vinNumber) return { ok: false, error: "VIN number is required" };
  return await serviceApiFetch(
    `/api/service/history?vinNumber=${encodeURIComponent(vinNumber)}&page=${page}&pageSize=${pageSize}`,
  );
}
export const getGeelyServiceHistory = getServiceHistory;

/**
 * 14. Get Service History Details (GET /api/service/history-by-Id/{serviceHistoryId})
 */
export async function getServiceHistoryDetail(serviceHistoryId) {
  if (!serviceHistoryId)
    return { ok: false, error: "Service history ID is required" };
  return await serviceApiFetch(
    `/api/service/history-by-Id/${encodeURIComponent(serviceHistoryId)}`,
  );
}
export const getGeelyServiceHistoryDetail = getServiceHistoryDetail;

/**
 * 15. Delete / Cancel Appointment (DELETE /api/service/appointments?appointmentId={appointmentId})
 */
export async function deleteServiceAppointment(appointmentId) {
  if (!appointmentId) return { ok: false, error: "Appointment ID is required" };
  return await serviceApiFetch(
    `/api/service/appointments?appointmentId=${encodeURIComponent(appointmentId)}`,
    {
      method: "DELETE",
    },
  );
}
export const deleteGeelyAppointment = deleteServiceAppointment;

/**
 * 16. Get Events of a Customer (GET /api/v1/events?group={group}&customerNumber={customerNumber}&limit={limit})
 * Query params: group, customerNumber, limit, from, to, type, open
 */
export async function getCustomerEvents({
  group = "BMW",
  customerNumber,
  prospectNumber,
  limit = 20,
  from,
  to,
  type,
  open,
} = {}) {
  if (!customerNumber && !prospectNumber) {
    return { ok: false, error: "Customer or Prospect number is required" };
  }
  const q = new URLSearchParams();
  q.set("group", group || "BMW");
  if (customerNumber) q.set("customerNumber", String(customerNumber).trim());
  if (prospectNumber) q.set("prospectNumber", String(prospectNumber).trim());
  if (limit) q.set("limit", String(limit));
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  if (type) q.set("type", type);
  if (open !== undefined && open !== null && open !== "") q.set("open", String(open));

  const res = await apiFetch(`/api/v1/events?${q.toString()}`);
  
  // If customerNumber returned 404 (e.g. record is an unconverted prospect), auto-fallback to prospectNumber
  if (!res.ok && res.status === 404 && customerNumber && !prospectNumber) {
    const pq = new URLSearchParams(q);
    pq.delete("customerNumber");
    pq.set("prospectNumber", String(customerNumber).trim());
    const pres = await apiFetch(`/api/v1/events?${pq.toString()}`);
    if (pres.ok) {
      return pres;
    }
  }

  return res;
}

/**
 * 17. Get One Event (GET /api/v1/events?group={group}&eventNumber={eventNumber})
 * Query params: group, eventNumber
 */
export async function getEventByNumber({
  group = "BMW",
  eventNumber,
} = {}) {
  if (!eventNumber) {
    return { ok: false, error: "Event number is required" };
  }
  const q = new URLSearchParams();
  q.set("group", group || "BMW");
  q.set("eventNumber", String(eventNumber).trim());

  return await apiFetch(`/api/v1/events?${q.toString()}`);
}

/**
 * 18. Get Sales Executive Details (GET /api/v1/sales-executives?group={group}&userId={userId})
 * Query params: group, userId
 */
export async function getSalesExecutiveDetails({
  group = "BMW",
  userId,
} = {}) {
  if (!userId) {
    return { ok: false, error: "User ID is required" };
  }
  const q = new URLSearchParams();
  q.set("group", group || "BMW");
  q.set("userId", String(userId).trim());

  return await apiFetch(`/api/v1/sales-executives?${q.toString()}`);
}

/**
 * =========================================================================
 * 19. ZOFEUR RECOVERY & VENDOR RIDE DISPATCH APIS
 * =========================================================================
 */

/**
 * Generate Zofeur Auth Bearer Token (POST https://api.zofeur.app/api/v1/auth/generate-token)
 */
export async function generateZofeurToken() {
  const baseUrl =
    typeof window !== "undefined" && window.location.hostname === "localhost"
      ? "/zofeur-api"
      : "https://api.zofeur.app";

  try {
    const res = await fetch(`${baseUrl}/api/v1/auth/generate-token`, {
      method: "POST",
      headers: {
        accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "bmw@agmc.ae",
        password: "Agmc1234$",
      }),
    });

    const data = await res.json();
    if (res.ok && data && (data.success || data.status_code === 200) && data.data?.token) {
      return { ok: true, token: data.data.token, data };
    }
    return { ok: false, error: data?.message || "Failed to generate Zofeur token", data };
  } catch (err) {
    if (baseUrl !== "https://api.zofeur.app") {
      try {
        const directRes = await fetch(
          "https://api.zofeur.app/api/v1/auth/generate-token",
          {
            method: "POST",
            headers: {
              accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: "bmw@agmc.ae",
              password: "Agmc1234$",
            }),
          },
        );
        const directData = await directRes.json();
        if (
          directRes.ok &&
          directData &&
          (directData.success || directData.status_code === 200) &&
          directData.data?.token
        ) {
          return { ok: true, token: directData.data.token, data: directData };
        }
        return {
          ok: false,
          error: directData?.message || "Failed to generate Zofeur token",
          data: directData,
        };
      } catch (e) {
        return { ok: false, error: e.message || "Failed to generate Zofeur token" };
      }
    }
    return { ok: false, error: err.message || "Failed to generate Zofeur token" };
  }
}

/**
 * Create Zofeur Vendor Booking Ride (POST https://api.zofeur.app/api/v1/booking/vendor/AGMC%20Call%20Center/create)
 */
export async function createZofeurVendorBooking(payload, token) {
  const baseUrl =
    typeof window !== "undefined" && window.location.hostname === "localhost"
      ? "/zofeur-api"
      : "https://api.zofeur.app";

  try {
    const res = await fetch(
      `${baseUrl}/api/v1/booking/vendor/AGMC%20Call%20Center/create`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(payload),
      },
    );

    const data = await res.json();
    const isSuccess = res.ok && (data.success || data.status_code === 200);
    return { ok: isSuccess, status: res.status, data };
  } catch (err) {
    if (baseUrl !== "https://api.zofeur.app") {
      try {
        const directRes = await fetch(
          "https://api.zofeur.app/api/v1/booking/vendor/AGMC%20Call%20Center/create",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              accept: "application/json",
            },
            body: JSON.stringify(payload),
          },
        );
        const directData = await directRes.json();
        const isSuccess =
          directRes.ok && (directData.success || directData.status_code === 200);
        return { ok: isSuccess, status: directRes.status, data: directData };
      } catch (e) {
        return { ok: false, error: e.message || "Failed to create Zofeur booking" };
      }
    }
    return { ok: false, error: err.message || "Failed to create Zofeur booking" };
  }
}

/**
 * 15. Create CXPulse Ticket (POST https://cxpulse.agmcgroup.ae/api/integration/v1/tickets)
 */
export async function createCxPulseTicket({ subject, description, customerName, priority = "medium" }) {
  const isBrowser = typeof window !== "undefined";
  const isLocal = isBrowser && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  const apiKey = "sk-TqK7DAFxyt6jMTbY0jemlZtkjdzmPMAJnoQvLx6xqoA";
  const headers = {
    "X-API-Key": apiKey,
    "Content-Type": "application/json",
  };

  const body = JSON.stringify({
    subject: subject || "Customer Feedback",
    description: description || "Feedback from mobile view",
    customerName: customerName || "Customer",
    priority: priority || "medium",
  });

  const urls = isLocal
    ? ["/cxpulse-api/api/integration/v1/tickets", "https://cxpulse.agmcgroup.ae/api/integration/v1/tickets"]
    : ["https://cxpulse.agmcgroup.ae/api/integration/v1/tickets", "/cxpulse-api/api/integration/v1/tickets"];

  let lastError = null;
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers,
        body,
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok || res.status === 201) {
        return { ok: true, status: res.status, data };
      } else {
        lastError = data?.message || data?.error || `Ticket creation failed with status ${res.status}`;
      }
    } catch (err) {
      lastError = err.message || "Network error while connecting to CXPulse API";
    }
  }

  return { ok: false, error: lastError };
}



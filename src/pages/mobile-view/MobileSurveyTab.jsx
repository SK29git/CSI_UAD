import React, { useState } from "react";
import { FaCheckCircle, FaSpinner, FaWhatsapp } from "react-icons/fa";
import { apiFetch, createCxPulseTicket } from "../../utils/api";

export default function MobileSurveyTab({
  group = "Geely",
  customer = null,
  customerFirstName = "Ahmed",
  customerPhone = "",
  lang = "en",
}) {
  const isBMW = String(group || "").toUpperCase() === "BMW";
  const brandName = isBMW ? "BMW" : "Geely";

  // Resolved Customer Name: full name if available, else first name, else default
  const resolvedCustomerName =
    customer?.fullName ||
    customer?.name ||
    (customer?.firstName ? `${customer.firstName} ${customer?.surname || ""}`.trim() : "") ||
    customerFirstName ||
    "Ahmed";
  const greetingName = customerFirstName || resolvedCustomerName.split(" ")[0] || "Ahmed";

  const [selectedTeam, setSelectedTeam] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketDetails, setTicketDetails] = useState(null);
  const [error, setError] = useState(null);

  const teamChips = [
    { id: "Sales", labelEn: "Sales", labelAr: "المبيعات" },
    { id: "Service", labelEn: "Service", labelAr: "الصيانة" },
    { id: "Parts", labelEn: "Parts", labelAr: "قطع الغيار" },
    { id: "Body shop", labelEn: "Body shop", labelAr: "السمكرة والدهان" },
    { id: "Customer care", labelEn: "Customer care", labelAr: "خدمة العملاء" },
    { id: "Billing", labelEn: "Billing", labelAr: "الحسابات والفواتير" },
    { id: "Other", labelEn: "Other", labelAr: "أخرى" },
  ];

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!selectedTeam) return;

    setSubmitting(true);
    setError(null);

    const descriptionText = message.trim() || `Customer feedback regarding ${selectedTeam}`;

    // 1. Call CXPulse Tickets API
    try {
      const ticketRes = await createCxPulseTicket({
        subject: selectedTeam,
        description: descriptionText,
        customerName: resolvedCustomerName,
        priority: "medium",
      });

      if (ticketRes.ok) {
        setTicketDetails(ticketRes.data || null);
      } else {
        console.warn("CXPulse Ticket API error:", ticketRes.error);
      }

      // Also submit to legacy internal feedback endpoint in background
      apiFetch("/api/v1/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyloopGroup: brandName,
          surveyId: `MOBILE-FEEDBACK-2026`,
          surveyType: "Feedback",
          category: selectedTeam,
          comment: descriptionText,
          customerName: resolvedCustomerName,
          mobile: customerPhone || customer?.mobile || "0543408597",
          plateNumber: customer?.licensePlate || "26578-20-AD",
          timestamp: new Date().toISOString(),
        }),
      }).catch(() => {});

      setSubmitted(true);
    } catch (err) {
      console.error("Failed to submit ticket:", err);
      setError(
        lang === "ar"
          ? "حدث خطأ أثناء إرسال الملاحظات، يرجى المحاولة مرة أخرى."
          : "Failed to submit feedback. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const waNumber = isBMW ? "9718002462" : "97180043359";
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello AGMC ${brandName}, I submitted feedback for ${selectedTeam || "General"}${
      message ? `: "${message}"` : "."
    }`
  )}`;

  // ==========================================
  // CONFIRMATION VIEW (.done)
  // ==========================================
  if (submitted) {
    return (
      <div
        className="animate-in fade-in duration-200"
        style={{
          textAlign: "center",
          padding: "48px 22px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "10px",
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "50%",
            background: "#e3f5ec",
            display: "grid",
            placeItems: "center",
            marginBottom: "6px",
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
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar" ? "تم إرسال الملاحظات بنجاح" : "Feedback Submitted"}
        </h1>

        <p
          style={{
            color: "#4b5560",
            fontSize: "14.5px",
            maxWidth: "320px",
            lineHeight: 1.45,
            margin: "0",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar"
            ? `شكراً لك ${greetingName}، تم استلام ملاحظاتك وإرسالها إلى فريق ${
                teamChips.find((t) => t.id === selectedTeam)?.labelAr || selectedTeam
              }.`
            : `Thank you, ${greetingName}. Your feedback has been received and routed to our ${selectedTeam} team.`}
        </p>

        {/* Ticket Reference Badge if created */}
        {ticketDetails?.ticketNumber && (
          <div
            style={{
              padding: "6px 14px",
              background: "#eef4ff",
              border: "1px solid #c7d9fc",
              borderRadius: "20px",
              fontSize: "12.5px",
              color: "#1d4ed8",
              fontWeight: 600,
              marginTop: "4px",
            }}
          >
            {lang === "ar" ? `رقم التذكرة: ${ticketDetails.ticketNumber}` : `Ticket Ref: ${ticketDetails.ticketNumber}`}
          </div>
        )}

        {selectedTeam && (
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
              marginTop: "8px",
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: message ? "6px" : 0 }}>
              <span>{lang === "ar" ? "الفريق المعني" : "Assigned Team"}</span>
              <span style={{ fontWeight: 600, color: "#111418" }}>{selectedTeam}</span>
            </div>
            {message && (
              <div style={{ paddingTop: "6px", borderTop: "1px solid #e3e6ea", fontStyle: "italic", color: "#111418" }}>
                "{message}"
              </div>
            )}
          </div>
        )}

        <div style={{ width: "100%", maxWidth: "320px", marginTop: "14px" }}>
          {/* Green Return to WhatsApp Button */}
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
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            }}
          >
            <FaWhatsapp style={{ fontSize: "20px" }} />
            <span>{lang === "ar" ? "العودة إلى واتساب" : "Return to WhatsApp"}</span>
          </a>

          {/* Underlined Back to Feedback Menu */}
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setMessage("");
              setSelectedTeam("");
              setTicketDetails(null);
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
              textAlign: "center",
            }}
          >
            {lang === "ar" ? "العودة لقائمة الملاحظات" : "Back to Feedback Menu"}
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN FEEDBACK VIEW (Exact CSS from Artifact)
  // ==========================================
  const isReady = Boolean(selectedTeam);

  return (
    <div
      className="animate-in fade-in duration-200"
      style={{
        paddingTop: "22px",
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Title & Greeting matching Artifact exactly */}
      <div>
        <h1
          style={{
            fontSize: "22px",
            fontWeight: 650,
            letterSpacing: "-0.01em",
            lineHeight: 1.2,
            margin: "0 0 4px",
            color: "#111418",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar" ? "أخبرنا بما حدث" : "Tell us what happened"}
        </h1>
        <p
          className="lead"
          style={{
            fontSize: "14.5px",
            color: "#4b5560",
            lineHeight: 1.45,
            margin: 0,
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar"
            ? `عزيزي ${greetingName}، ملاحظاتك تصل مباشرة إلى الفريق المختص.`
            : `Dear ${greetingName}, your feedback goes straight to the right team.`}
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: "10px 14px",
            background: "#fff1f0",
            border: "1px solid #ffccc7",
            color: "#cf1322",
            fontSize: "13px",
            borderRadius: "10px",
            marginTop: "14px",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {error}
        </div>
      )}

      {/* SECTION 1: WHICH TEAM IS THIS FOR? (.field) */}
      <div className="field" style={{ marginTop: "22px" }}>
        <span
          className="label"
          style={{
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#4b5560",
            marginBottom: "10px",
            display: "block",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar" ? "لأي فريق هذه الملاحظة؟" : "WHICH TEAM IS THIS FOR?"}
        </span>
        <div className="chips" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {teamChips.map((chip) => {
            const isSelected = selectedTeam === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTeam(chip.id)}
                className="chip"
                style={{
                  minHeight: "44px",
                  padding: "0 16px",
                  border: isSelected ? "1px solid #111418" : "1px solid #cfd3d8",
                  borderRadius: "22px",
                  background: isSelected ? "#111418" : "#ffffff",
                  fontSize: "14px",
                  fontWeight: isSelected ? 600 : 400,
                  color: isSelected ? "#ffffff" : "#111418",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  userSelect: "none",
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
                  transition: "all 0.15s ease",
                }}
              >
                {lang === "ar" ? chip.labelAr : chip.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: YOUR MESSAGE (.field) */}
      <div className="field" style={{ marginTop: "22px" }}>
        <span
          className="label"
          style={{
            fontSize: "12px",
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#4b5560",
            marginBottom: "10px",
            display: "block",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar" ? "رسالتك" : "YOUR MESSAGE"}
        </span>
        <textarea
          rows={4}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            lang === "ar"
              ? "أخبرنا بتفاصيل تجربتك. اذكر رقم لوحة سيارتك أو رقم الحجز إن وُجد."
              : "Tell us in your own words. Include your car's plate number or a booking reference if it helps."
          }
          style={{
            width: "100%",
            boxSizing: "border-box",
            minHeight: "140px",
            border: "1px solid #cfd3d8",
            borderRadius: "14px",
            padding: "14px",
            fontSize: "16px",
            fontWeight: 400,
            lineHeight: 1.45,
            color: "#111418",
            resize: "vertical",
            outline: "none",
            background: "#ffffff",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
          onFocus={(e) => (e.target.style.borderColor = "#111418")}
          onBlur={(e) => (e.target.style.borderColor = "#cfd3d8")}
        />

        {/* Character Counter (.count) */}
        <div
          className="count"
          style={{
            fontSize: "12px",
            fontWeight: 400,
            color: "#6b737c",
            textAlign: "end",
            marginTop: "6px",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {message.length} / 1000
        </div>

        {/* WhatsApp Footnote Notice (.note) */}
        <div
          className="note"
          style={{
            marginTop: "14px",
            fontSize: "13px",
            fontWeight: 400,
            lineHeight: 1.45,
            color: "#4b5560",
            background: "#f6f6f6",
            borderRadius: "12px",
            padding: "12px 14px",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {lang === "ar"
            ? "سيقوم أحد أعضاء الفريق بالرد عليك هنا عبر واتساب."
            : "A member of the team will reply to you here on WhatsApp."}
        </div>
      </div>

      {/* FIXED FOOTER ACTION (Matching Claude Artifact) */}
      <div className="fixed-cta-footer">
        <div
          className="hint"
          style={{
            fontSize: "13px",
            fontWeight: 400,
            color: "#4b5560",
            marginBottom: "8px",
            minHeight: "19px",
            textAlign: "start",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {!selectedTeam
            ? lang === "ar"
              ? "اختر فريقاً للمتابعة."
              : "Choose a team to continue."
            : !message.trim()
            ? lang === "ar"
              ? "أضف رسالة قصيرة للمتابعة."
              : "Add a short message to continue."
            : ""}
        </div>
        <button
          type="button"
          disabled={!isReady || submitting}
          onClick={handleSubmit}
          className="cta"
          style={{
            width: "100%",
            height: "54px",
            border: 0,
            borderRadius: "12px",
            background: isReady && !submitting ? "#111418" : "#c9cdd2",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "16px",
            cursor: isReady && !submitting ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
            transition: "all 0.15s ease",
          }}
        >
          {submitting ? (
            <>
              <FaSpinner className="animate-spin text-sm" />
              <span>{lang === "ar" ? "جاري الإرسال..." : "Sending feedback..."}</span>
            </>
          ) : (
            <span>{lang === "ar" ? "إرسال الملاحظة" : "Send feedback"}</span>
          )}
        </button>
      </div>
    </div>
  );
}

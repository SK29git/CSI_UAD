import React from "react";

export default function MobileHeader({ group = "Geely" }) {
  const isBMW = String(group || "").toUpperCase() === "BMW";

  return (
    <div className="flex items-center justify-center pb-2 border-b border-gray-100">
      {/* Centered Brand Title & Logo Lockup (AGMC | Brand Logo) */}
      <div className="flex items-center gap-3 sm:gap-3.5">
        <img
          src="/agmc-logo.png"
          alt="AGMC"
          className="h-6 sm:h-7.5 w-auto object-contain"
        />
        <span className="h-6 sm:h-7 w-[1.5px] bg-gray-300" />
        {isBMW ? (
          <img
            src="/bmw-logo.png"
            alt="BMW"
            className="h-9 sm:h-11 w-auto object-contain"
          />
        ) : (
          <img
            src="/geely-logo.png"
            alt="Geely"
            className="h-9 sm:h-11 w-auto object-contain"
          />
        )}
      </div>
    </div>
  );
}
